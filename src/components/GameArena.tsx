import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CHARACTERS } from '../data/characters';
import { LEVELS } from '../data/levels';
import { createMiniGame } from '../game/engine';
import { InputState, MiniGameInstance } from '../game/engine/types';
import {
  CharacterId,
  HudSnapshot,
  PlayState,
  PlayerProfile,
} from '../types/game';
import { sfx } from '../utils/audio';
import { ParticlePool, ShakeController } from '../utils/particles';
import { CharacterAvatar } from './CharacterAvatar';
import { PlayerAvatarBadge } from './PlayerAvatarBadge';

interface GameArenaProps {
  levelId: number;
  profile: PlayerProfile;
  simonRescued: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onWinLevel: (levelId: number, score: number, durationSec: number) => void;
  onAttemptLevel: (levelId: number, score: number, durationSec: number) => void;
  onNextLevel: (nextId: number) => void;
  onExitToMap: () => void;
}

const LOGICAL_W = 420;
const LOGICAL_H = 620;

export const GameArena: React.FC<GameArenaProps> = ({
  levelId,
  profile,
  simonRescued,
  muted,
  onToggleMute,
  onWinLevel,
  onAttemptLevel,
  onNextLevel,
  onExitToMap,
}) => {
  const level = LEVELS.find((l) => l.id === levelId) || LEVELS[0];
  const [playState, setPlayState] = useState<PlayState>('playing');
  const [runSeed, setRunSeed] = useState(0);
  const [finalScore, setFinalScore] = useState(0);
  const [loseReason, setLoseReason] = useState('');
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    target: 10,
    progressLabel: level.goalText,
    hp: 4,
    maxHp: 4,
  });

  // Single dedicated NPC per level with calm delayed entrance + breathing room between lines
  const [npcDialogue, setNpcDialogue] = useState<{
    charId: CharacterId;
    role: 'enemy' | 'ally';
    fullQuote: string;
    speechKey: number;
  } | null>(null);
  const [npcVisible, setNpcVisible] = useState(false);
  const [revealedChars, setRevealedChars] = useState(0);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastQuoteRef = useRef<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playStateRef = useRef<PlayState>('playing');
  const profileRef = useRef(profile);
  const callbacksRef = useRef({ onWinLevel, onAttemptLevel });
  const activeTimeRef = useRef(0);

  useEffect(() => {
    playStateRef.current = playState;
    document.body.dataset.state =
      playState === 'playing'
        ? 'playing'
        : playState === 'paused'
        ? 'paused'
        : 'gameover';
  }, [playState]);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    callbacksRef.current = { onWinLevel, onAttemptLevel };
  }, [onWinLevel, onAttemptLevel]);

  const inputRef = useRef<InputState>({
    heldKeys: new Set(),
    justPressedKeys: new Set(),
    pointerDown: false,
    pointerJustPressed: false,
    pointerJustReleased: false,
    pointerX: LOGICAL_W / 2,
    pointerY: LOGICAL_H / 2,
    pointerPrevX: LOGICAL_W / 2,
    pointerPrevY: LOGICAL_H / 2,
    swipeDx: 0,
    swipeDy: 0,
    swipeDir: null,
    actionButtonJustPressed: false,
    actionButtonHeld: false,
    virtualMoveX: 0,
    virtualMoveY: 0,
  });

  const triggerNpcLine = useCallback(
    (_role?: 'enemy' | 'ally', customQuote?: string) => {
      const charId = level.npcId;
      const info = CHARACTERS[charId];
      let fullQuote = customQuote;
      if (!fullQuote) {
        const pool =
          info.quotes.length > 1
            ? info.quotes.filter((q) => q !== lastQuoteRef.current)
            : info.quotes;
        fullQuote = pool[Math.floor(Math.random() * pool.length)];
      }
      lastQuoteRef.current = fullQuote;
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);

      setRevealedChars(0);
      setNpcVisible(true);
      setNpcDialogue((prev) => ({
        charId,
        role: info.role === 'ally' ? 'ally' : 'enemy',
        fullQuote,
        speechKey: (prev?.speechKey ?? 0) + 1,
      }));
      sfx.npcSpeak();

      hideTimerRef.current = setTimeout(() => {
        setNpcVisible(false);
      }, 9000);
    },
    [level.npcId]
  );

  // Typewriter character-by-character text animation for NPC dialogue
  useEffect(() => {
    if (!npcDialogue || !npcVisible) return;
    if (revealedChars >= npcDialogue.fullQuote.length) return;
    const t = setTimeout(() => {
      setRevealedChars((c) => Math.min(npcDialogue.fullQuote.length, c + 1));
    }, 34);
    return () => clearTimeout(t);
  }, [npcDialogue, npcVisible, revealedChars]);

  useEffect(() => {
    setPlayState('playing');
    setLoseReason('');
    setFinalScore(0);
    setNpcDialogue(null);
    setNpcVisible(false);
    lastQuoteRef.current = null;
    activeTimeRef.current = 0;

    // Wait 2.8s before first NPC phrase, then cycle calmly every 16s (9s shown, 7s quiet pause)
    let iv: ReturnType<typeof setInterval> | null = null;
    const initialDelay = setTimeout(() => {
      if (playStateRef.current === 'playing') {
        triggerNpcLine();
      }
      iv = setInterval(() => {
        if (playStateRef.current !== 'playing') return;
        triggerNpcLine();
      }, 16000);
    }, 2800);

    return () => {
      clearTimeout(initialDelay);
      if (iv) clearInterval(iv);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [levelId, runSeed, triggerNpcLine]);

  // Main 60fps Canvas Loop (mounted per levelId / runSeed)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles = new ParticlePool(260);
    const shake = new ShakeController();
    let hitstopTimer = 0;

    const inp = inputRef.current;
    inp.heldKeys.clear();
    inp.justPressedKeys.clear();
    inp.pointerDown = false;
    inp.pointerJustPressed = false;
    inp.pointerJustReleased = false;
    inp.swipeDir = null;
    inp.actionButtonJustPressed = false;
    inp.actionButtonHeld = false;
    inp.virtualMoveX = 0;
    inp.virtualMoveY = 0;

    let lastHudEmit = 0;
    let game: MiniGameInstance;

    const engineCtx = {
      width: LOGICAL_W,
      height: LOGICAL_H,
      level,
      get profile() {
        return profileRef.current;
      },
      particles,
      shake,
      hitstop(duration: number) {
        hitstopTimer = Math.max(hitstopTimer, duration);
      },
      callbacks: {
        onHudUpdate(snap: HudSnapshot) {
          const now = performance.now();
          if (now - lastHudEmit > 80) {
            lastHudEmit = now;
            setHud(snap);
          }
        },
        onWin(score: number) {
          if (playStateRef.current !== 'playing') return;
          playStateRef.current = 'victory';
          setFinalScore(Math.round(score));
          setPlayState('victory');
          sfx.victory();
          callbacksRef.current.onWinLevel(
            level.id,
            score,
            activeTimeRef.current
          );
        },
        onLose(score: number, detail: string) {
          if (playStateRef.current !== 'playing') return;
          playStateRef.current = 'gameover';
          setFinalScore(Math.round(score));
          setLoseReason(detail);
          setPlayState('gameover');
          sfx.defeat();
          callbacksRef.current.onAttemptLevel(
            level.id,
            score,
            activeTimeRef.current
          );
        },
        onCameoTrigger: triggerNpcLine,
      },
    };

    game = createMiniGame(level.id, engineCtx);

    const toArenaCoords = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / Math.max(1, rect.width)) * LOGICAL_W;
      const y = ((clientY - rect.top) / Math.max(1, rect.height)) * LOGICAL_H;
      return { x, y };
    };

    let swipeStartX = 0;
    let swipeStartY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (playStateRef.current !== 'playing') return;
      const pt = toArenaCoords(e.clientX, e.clientY);
      inp.pointerDown = true;
      inp.pointerJustPressed = true;
      inp.pointerX = pt.x;
      inp.pointerY = pt.y;
      inp.pointerPrevX = pt.x;
      inp.pointerPrevY = pt.y;
      swipeStartX = pt.x;
      swipeStartY = pt.y;
    };

    const onPointerMove = (e: PointerEvent) => {
      const pt = toArenaCoords(e.clientX, e.clientY);
      inp.pointerX = pt.x;
      inp.pointerY = pt.y;
      if (inp.pointerDown) {
        const dx = pt.x - swipeStartX;
        const dy = pt.y - swipeStartY;
        if (Math.hypot(dx, dy) > 26) {
          if (Math.abs(dx) > Math.abs(dy)) {
            inp.swipeDir = dx > 0 ? 'right' : 'left';
          } else {
            inp.swipeDir = dy > 0 ? 'down' : 'up';
          }
          swipeStartX = pt.x;
          swipeStartY = pt.y;
        }
      }
    };

    const onPointerUp = () => {
      inp.pointerDown = false;
      inp.pointerJustReleased = true;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        setPlayState((prev) =>
          prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev
        );
        return;
      }
      if (e.code === 'KeyM') {
        onToggleMute();
        return;
      }
      if (e.code === 'KeyR' && playStateRef.current !== 'playing') {
        setRunSeed((s) => s + 1);
        return;
      }
      if (
        ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
          e.code
        )
      ) {
        e.preventDefault();
      }
      if (!inp.heldKeys.has(e.code)) {
        inp.justPressedKeys.add(e.code);
      }
      inp.heldKeys.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      inp.heldKeys.delete(e.code);
    };

    const clearInputs = () => {
      inp.heldKeys.clear();
      inp.justPressedKeys.clear();
      inp.pointerDown = false;
      inp.actionButtonHeld = false;
      inp.virtualMoveX = 0;
      inp.virtualMoveY = 0;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    let raf = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (playStateRef.current === 'playing') {
        activeTimeRef.current += dt;
        if (hitstopTimer > 0) {
          hitstopTimer = Math.max(0, hitstopTimer - dt);
        } else {
          game.update(dt, inp, engineCtx);
        }
        particles.update(dt);
        shake.update(dt);
      }

      inp.justPressedKeys.clear();
      inp.pointerJustPressed = false;
      inp.pointerJustReleased = false;
      inp.swipeDir = null;
      inp.actionButtonJustPressed = false;
      inp.pointerPrevX = inp.pointerX;
      inp.pointerPrevY = inp.pointerY;

      ctx.save();
      ctx.fillStyle = level.themeBg;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

      const shakeOff = shake.getOffset(11);
      ctx.translate(shakeOff.x, shakeOff.y);
      game.render(ctx, engineCtx);
      particles.draw(ctx);
      ctx.restore();

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
    };
  }, [level, runSeed, onToggleMute, triggerNpcLine]);

  const setVirtualMove = (x: number, y: number) => {
    inputRef.current.virtualMoveX = x;
    inputRef.current.virtualMoveY = y;
  };

  const showDPad = [3, 8, 9, 10, 11, 12, 13, 17, 19, 20].includes(level.id);

  // Hide Benzi's true spoiler subtitle before Boss Mouse is defeated
  const npcSpeakerName = npcDialogue
    ? npcDialogue.charId === 'benzi' && !simonRescued
      ? 'Бензи (таинственный друг)'
      : CHARACTERS[npcDialogue.charId].name
    : '';

  return (
    <div className="relative w-full h-full bg-[#3a2521] flex flex-col items-center justify-between overflow-hidden select-none">
      {/* Top World-Matched HUD Strip */}
      <div className="w-full max-w-4xl px-3 pt-2.5 pb-1.5 flex items-center justify-between gap-2 z-20 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <PlayerAvatarBadge profile={profile} size={36} showBadge={false} />
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-[#fbe1b6] font-tabular truncate">
              Ур. {level.id} · {level.subtitle}
            </p>
            <p className="text-xs sm:text-sm font-extrabold text-[#fffaf2] truncate">
              {level.title}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-0.5 shrink-0" aria-label={`Здоровье: ${hud.hp}`}>
            {Array.from({ length: hud.maxHp }).map((_, i) => (
              <Heart
                key={i}
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${
                  i < hud.hp
                    ? 'text-[#ff838e] fill-[#ff838e]'
                    : 'text-[#62433c] fill-[#62433c]'
                }`}
              />
            ))}
          </div>
          <div className="px-2.5 py-1 rounded-xl bg-[#fffaf2] border border-[#e3cbb3] text-xs font-extrabold text-[#3c241d] font-tabular whitespace-nowrap shrink-0 shadow-sm">
            {hud.progressLabel}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Включить звук' : 'Выключить звук'}
            className="w-9 h-9 rounded-xl bg-[#fffaf2] border border-[#e3cbb3] text-[#5e3a2e] flex items-center justify-center hover:bg-[#fde7c5] cursor-pointer transition-colors shadow-sm"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setPlayState((p) => (p === 'playing' ? 'paused' : 'playing'));
            }}
            aria-label="Пауза"
            className="w-9 h-9 rounded-xl bg-[#fffaf2] border border-[#e3cbb3] text-[#5e3a2e] flex items-center justify-center hover:bg-[#fde7c5] cursor-pointer transition-colors shadow-sm"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Boss HP bar on Level 20 (visible across Phases 1, 2, 3; hidden once Phase 4 reunion starts) */}
      {level.id === 20 && hud.bossMaxHp && hud.bossPhase !== 4 && (
        <div className="w-full max-w-md px-4 mb-1 shrink-0">
          <div className="flex justify-between text-[11px] font-bold text-[#ffd2d6] mb-0.5 font-tabular">
            <span>{`БОСС МЫШЬ · ФАЗА ${hud.bossPhase ?? 1}`}</span>
            <span>
              {hud.bossHp}/{hud.bossMaxHp}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#543630] overflow-hidden border border-[#f59ea5]/45">
            <div
              className="h-full transition-all duration-150 bg-[#ef6b77]"
              style={{
                width: `${Math.max(
                  0,
                  Math.min(100, ((hud.bossHp ?? 0) / hud.bossMaxHp) * 100)
                )}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Main Arena + Animated Single NPC Dialogue */}
      <div className="relative flex-1 w-full max-w-4xl flex items-center justify-center gap-4 px-2 min-h-0">
        <div
          className="pointer-events-none absolute inset-0 opacity-22"
          style={{
            background: `radial-gradient(circle at 50% 50%, ${level.accentColor}44 0%, transparent 62%)`,
          }}
        />
        <div
          className="relative h-full max-h-[620px] aspect-[420/620] rounded-3xl border-2 border-[#e3cbb3]/40 shadow-2xl"
          style={{ backgroundColor: level.themeBg }}
        >
          <canvas
            ref={canvasRef}
            width={LOGICAL_W}
            height={LOGICAL_H}
            data-testid="game-canvas"
            className="w-full h-full block touch-none cursor-crosshair rounded-3xl"
          />

          {/* 1 Dedicated Animated NPC Dialogue Bubble per Level (calm delayed entrance & smooth fade) */}
          {npcDialogue && playState === 'playing' && (
            <div
              key={npcDialogue.speechKey}
              data-testid="npc-dialogue-box"
              className={`pointer-events-none absolute top-2 left-2 right-2 lg:left-full lg:right-auto lg:top-6 lg:ml-4 lg:w-64 flex items-start gap-2.5 transition-all duration-500 ${
                npcVisible
                  ? 'animate-npc-enter opacity-100 translate-y-0'
                  : 'opacity-0 -translate-y-1.5'
              }`}
            >
              <div className="animate-npc-hop shrink-0">
                <CharacterAvatar charId={npcDialogue.charId} size={46} />
              </div>
              <div
                className={`px-3 py-2 rounded-2xl border-2 text-xs max-w-[238px] shadow-lg ${
                  npcDialogue.role === 'ally'
                    ? 'bg-[#fffaf2]/96 border-[#85c299] text-[#3c241d]'
                    : 'bg-[#fffaf2]/96 border-[#e8a8b0] text-[#3c241d]'
                }`}
              >
                <span className="font-extrabold block text-[11px] text-[#9e5a16]">
                  {npcSpeakerName}
                </span>
                <span className="leading-snug block mt-0.5 min-h-[16px] text-[#4b3027]">
                  {npcDialogue.fullQuote.slice(0, revealedChars)}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Controls Bar */}
      <div className="w-full max-w-md px-3 py-2 shrink-0 flex flex-col items-center gap-1.5 z-20">
        <div className="w-full flex items-center justify-between gap-2">
          {showDPad ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Влево"
                onPointerDown={() => {
                  setVirtualMove(-1, 0);
                  inputRef.current.justPressedKeys.add('ArrowLeft');
                }}
                onPointerUp={() => setVirtualMove(0, 0)}
                onPointerLeave={() => setVirtualMove(0, 0)}
                className="w-11 h-10 rounded-xl bg-[#fffaf2] active:bg-[#f2b24c] text-[#3c241d] border border-[#e3cbb3] flex items-center justify-center shadow-sm"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Вверх"
                onPointerDown={() => {
                  setVirtualMove(0, -1);
                  inputRef.current.justPressedKeys.add('ArrowUp');
                }}
                onPointerUp={() => setVirtualMove(0, 0)}
                onPointerLeave={() => setVirtualMove(0, 0)}
                className="w-11 h-10 rounded-xl bg-[#fffaf2] active:bg-[#f2b24c] text-[#3c241d] border border-[#e3cbb3] flex items-center justify-center shadow-sm"
              >
                <ArrowUp className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Вниз"
                onPointerDown={() => {
                  setVirtualMove(0, 1);
                  inputRef.current.justPressedKeys.add('ArrowDown');
                }}
                onPointerUp={() => setVirtualMove(0, 0)}
                onPointerLeave={() => setVirtualMove(0, 0)}
                className="w-11 h-10 rounded-xl bg-[#fffaf2] active:bg-[#f2b24c] text-[#3c241d] border border-[#e3cbb3] flex items-center justify-center shadow-sm"
              >
                <ArrowDown className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Вправо"
                onPointerDown={() => {
                  setVirtualMove(1, 0);
                  inputRef.current.justPressedKeys.add('ArrowRight');
                }}
                onPointerUp={() => setVirtualMove(0, 0)}
                onPointerLeave={() => setVirtualMove(0, 0)}
                className="w-11 h-10 rounded-xl bg-[#fffaf2] active:bg-[#f2b24c] text-[#3c241d] border border-[#e3cbb3] flex items-center justify-center shadow-sm"
              >
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <p className="text-[11px] text-[#f5dfca] truncate">
              {level.controlsHint}
            </p>
          )}

          <button
            type="button"
            onPointerDown={() => {
              inputRef.current.actionButtonJustPressed = true;
              inputRef.current.actionButtonHeld = true;
            }}
            onPointerUp={() => {
              inputRef.current.actionButtonHeld = false;
            }}
            onPointerLeave={() => {
              inputRef.current.actionButtonHeld = false;
            }}
            className="px-4 h-10 rounded-xl bg-[#f2b24c] active:bg-[#f7be63] text-[#3c241d] font-extrabold text-xs whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
          >
            {level.id === 20 ? 'Прыжок / Отразить' : 'Действие'}
          </button>
        </div>
      </div>

      {/* Pause Modal */}
      {playState === 'paused' && (
        <div className="fixed inset-0 z-40 bg-[#2b1a16]/72 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#fffaf2] border-2 border-[#e3cbb3] rounded-3xl p-6 text-center space-y-4 shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-[#3c241d]">
              Пауза
            </h2>
            <p className="text-xs text-[#6d4f43]">{level.goalText}</p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setPlayState('playing')}
                className="w-full py-2.5 rounded-xl bg-[#f2b24c] hover:bg-[#f7be63] text-[#3c241d] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" /> Продолжить
              </button>
              <button
                type="button"
                onClick={() => setRunSeed((s) => s + 1)}
                className="w-full py-2.5 rounded-xl bg-[#fbf1e4] hover:bg-[#f5e3cc] border border-[#e3cbb3] text-[#3c241d] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> Заново
              </button>
              <button
                type="button"
                onClick={onExitToMap}
                className="w-full py-2.5 rounded-xl bg-[#f3e7d8] hover:bg-[#ead8c2] text-[#5e3f35] font-semibold text-sm cursor-pointer"
              >
                Вернуться на карту
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Simon Rescue Celebration Modal */}
      {playState === 'victory' &&
        (level.id === 20 ? (
          <div className="fixed inset-0 z-40 bg-[#2b1a16]/68 flex items-center justify-center p-4">
            <div className="w-full max-w-md animate-letter-unfold">
              {/* Unfolded Envelope Flap & Wax Seal */}
              <div className="relative mx-auto w-[92%] h-7 bg-[#fde7c5] border-x-2 border-t-2 border-[#e0a24a] rounded-t-2xl animate-flap-open flex items-center justify-center shadow-md">
                <div className="w-9 h-9 -mt-4 rounded-full bg-[#d24b5d] border-2 border-[#fffaf2] shadow-lg flex items-center justify-center">
                  <Heart className="w-4 h-4 text-[#fff2f3] fill-[#fff2f3]" />
                </div>
              </div>

              {/* Unfolded Parchment Letter */}
              <div className="relative rounded-2xl bg-gradient-to-b from-[#fffdf8] via-[#fff5e4] to-[#fde7c5] border-2 border-[#e0a24a] shadow-2xl px-6 pt-6 pb-5 text-center space-y-4 text-[#3c241d]">
                <div className="flex items-center justify-center gap-3">
                  <PlayerAvatarBadge profile={profile} size={60} showBadge={false} />
                  <div className="flex flex-col items-center">
                    <Sparkles className="w-5 h-5 text-[#c07419]" />
                    <Heart className="w-5 h-5 text-[#d24b5d] fill-[#d24b5d] -mt-0.5" />
                  </div>
                  <CharacterAvatar charId="simon" size={60} />
                </div>

                <div className="space-y-1">
                  <p className="text-[11px] uppercase tracking-[0.18em] font-extrabold text-[#9e5a16]">
                    Письмо от Симона
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#7c2231]">
                    Симон спасён!
                  </h2>
                </div>

                <div className="rounded-xl bg-white/80 border border-[#e3cbb3] px-4 py-4 shadow-inner">
                  <p className="font-display text-xl sm:text-2xl font-bold italic text-[#6d1f2d] leading-snug">
                    «Люблю тебя моя сладость. Моя самая красивая и очаровательная,
                    обожаю тебя всю. Целую любовь моя»
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={onExitToMap}
                    className="flex-1 py-3 px-4 rounded-xl bg-[#d24b5d] hover:bg-[#be3c4e] text-white font-extrabold text-sm shadow-md cursor-pointer transition-colors"
                  >
                    Вернуться на карту
                  </button>
                  <button
                    type="button"
                    data-start="true"
                    onClick={() => setRunSeed((s) => s + 1)}
                    className="flex-1 py-3 px-4 rounded-xl bg-[#fffaf2] hover:bg-[#fde7c5] border border-[#d6b38e] text-[#3c241d] font-bold text-sm cursor-pointer transition-colors"
                  >
                    Пройти ещё раз
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="fixed inset-0 z-40 bg-[#2b1a16]/72 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-[#fffaf2] border-2 border-[#e3cbb3] rounded-3xl p-6 text-center space-y-4 shadow-2xl">
              <h2 className="font-display text-3xl font-bold text-[#2f6e44]">
                Уровень {level.id} пройден!
              </h2>
              <p className="text-sm text-[#6d4f43]">{level.title}</p>

              <div className="grid grid-cols-2 gap-2 py-2.5 px-3 rounded-2xl bg-[#fbf1e4] border border-[#e3cbb3]">
                <div>
                  <p className="text-[11px] text-[#8f6e62]">Очки</p>
                  <p className="text-lg font-extrabold text-[#9e5a16] font-tabular">
                    {finalScore}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#8f6e62]">Здоровье</p>
                  <p className="text-lg font-extrabold text-[#367a4e] font-tabular">
                    {hud.hp}/{hud.maxHp}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  data-start="true"
                  onClick={() => onNextLevel(level.id + 1)}
                  className="w-full py-3 rounded-xl bg-[#f2b24c] hover:bg-[#f7be63] text-[#3c241d] font-extrabold text-sm cursor-pointer"
                >
                  Следующий уровень ({level.id + 1})
                </button>
                <button
                  type="button"
                  onClick={onExitToMap}
                  className="w-full py-2.5 rounded-xl bg-[#f3e7d8] hover:bg-[#ead8c2] text-[#4f342c] font-bold text-sm cursor-pointer"
                >
                  На карту мира
                </button>
              </div>
            </div>
          </div>
        ))}

      {/* Game Over Modal */}
      {playState === 'gameover' && (
        <div className="fixed inset-0 z-40 bg-[#2b1a16]/72 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#fffaf2] border-2 border-[#e8a8b0] rounded-3xl p-6 text-center space-y-4 shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-[#b83748]">
              Поражение
            </h2>
            <p className="text-sm text-[#6d4f43]">{loseReason}</p>
            <div className="py-2 px-3 rounded-2xl bg-[#fbf1e4] border border-[#e3cbb3]">
              <p className="text-[11px] text-[#8f6e62]">Результат</p>
              <p className="text-lg font-extrabold text-[#9e5a16] font-tabular">
                {finalScore}
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                data-start="true"
                onClick={() => setRunSeed((s) => s + 1)}
                className="w-full py-3 rounded-xl bg-[#f2b24c] hover:bg-[#f7be63] text-[#3c241d] font-extrabold text-sm cursor-pointer"
              >
                Попробовать снова
              </button>
              <button
                type="button"
                onClick={onExitToMap}
                className="w-full py-2.5 rounded-xl bg-[#f3e7d8] hover:bg-[#ead8c2] text-[#4f342c] font-bold text-sm cursor-pointer"
              >
                На карту мира
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
