import React, { useEffect, useRef } from 'react';
import { Crown, Lock, Play, Star } from 'lucide-react';
import { LEVELS } from '../data/levels';
import { GameSaveData } from '../types/game';
import { CharacterAvatar } from './CharacterAvatar';
import { PlayerAvatarBadge } from './PlayerAvatarBadge';

interface VerticalWorldMapProps {
  saveData: GameSaveData;
  onSelectLevel: (levelId: number) => void;
}

export const VerticalWorldMap: React.FC<VerticalWorldMapProps> = ({
  saveData,
  onSelectLevel,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeNodeRef = useRef<HTMLButtonElement>(null);

  // Scroll smoothly to current highest unlocked level (bottom-to-top Clash Royale progression)
  useEffect(() => {
    const timer = setTimeout(() => {
      activeNodeRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 120);
    return () => clearTimeout(timer);
  }, [saveData.unlockedLevel]);

  const mapHeight = 2500;
  const completedCount = Object.values(saveData.levels).filter(
    (l) => l.completed
  ).length;

  // Compute node X/Y positions from bottom (level 1) to top (level 20)
  const nodes = LEVELS.map((lvl, idx) => {
    const t = idx / (LEVELS.length - 1);
    const y = mapHeight - 170 - t * (mapHeight - 340);
    const waveX = 50 + Math.sin(idx * 0.92) * 26; // percentage 24%..76%
    return { lvl, xPct: waveX, y };
  });

  // Build smooth SVG path connecting all 20 nodes
  const pathPoints = nodes
    .map((n, i) => `${i === 0 ? 'M' : 'L'} ${n.xPct * 4} ${n.y}`)
    .join(' ');

  return (
    <div className="relative w-full h-full flex flex-col bg-[#f7ecde]">
      {/* Compact warm parchment top status bar */}
      <header className="relative z-20 shrink-0 px-4 py-2.5 bg-[#fff9f0]/96 border-b border-[#e3cbb3] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <PlayerAvatarBadge profile={saveData.profile} size={40} />
          <div className="min-w-0">
            <p className="text-sm font-bold text-[#3c241d] truncate">
              {saveData.profile.nickname}
            </p>
            <p className="text-xs font-medium text-[#9e5a16] truncate">
              {saveData.profile.title}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs text-[#7d5d51]">Путь к Симону</p>
          <p className="text-sm font-extrabold text-[#9e5a16] font-tabular">
            {completedCount}/20 ур.
          </p>
        </div>
      </header>

      {/* Scrollable Bottom-to-Top World Map */}
      <div
        ref={scrollContainerRef}
        className="relative flex-1 overflow-y-auto overflow-x-hidden pb-20 custom-scroll"
      >
        <div
          className="relative w-full"
          style={{
            height: mapHeight,
            background:
              'linear-gradient(to top, #628455 0%, #778e59 24%, #9c744d 50%, #8c4b47 76%, #6a3238 100%)',
          }}
        >
          <div
            className="relative w-full max-w-2xl mx-auto"
            style={{ height: mapHeight }}
          >

          {/* Winding River, Bridges, Cobblestone Road & Environmental Props (SVG) */}
          <svg
            viewBox={`0 0 400 ${mapHeight}`}
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            {/* Decorative grass patches */}
            {Array.from({ length: 24 }).map((_, i) => (
              <ellipse
                key={`patch-${i}`}
                cx={(i * 97) % 380 + 10}
                cy={mapHeight - 100 - i * 100}
                rx="48"
                ry="18"
                fill="rgba(255,250,240,0.06)"
              />
            ))}

            {/* Winding Sunlit Stream cutting across middle & lower-mid sections */}
            <path
              d={`M -20 ${mapHeight * 0.68} Q 180 ${mapHeight * 0.63}, 240 ${mapHeight * 0.56} T 420 ${mapHeight * 0.45}`}
              fill="none"
              stroke="#4f8b83"
              strokeWidth="44"
              strokeLinecap="round"
              opacity="0.82"
            />
            <path
              d={`M -20 ${mapHeight * 0.68} Q 180 ${mapHeight * 0.63}, 240 ${mapHeight * 0.56} T 420 ${mapHeight * 0.45}`}
              fill="none"
              stroke="#b8ebe2"
              strokeWidth="10"
              strokeDasharray="16 24"
              opacity="0.45"
            />

            {/* Second upper river moat near boss citadel */}
            <path
              d={`M -20 ${mapHeight * 0.24} Q 200 ${mapHeight * 0.28}, 420 ${mapHeight * 0.21}`}
              fill="none"
              stroke="#467a74"
              strokeWidth="36"
              opacity="0.8"
            />

            {/* Road shadow */}
            <path
              d={pathPoints}
              fill="none"
              stroke="rgba(60,36,29,0.34)"
              strokeWidth="22"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Warm sandstone path */}
            <path
              d={pathPoints}
              fill="none"
              stroke="#f2c478"
              strokeWidth="12"
              strokeDasharray="14 10"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.92"
            />

            {/* Wooden Bridges across rivers */}
            <rect
              x="145"
              y={mapHeight * 0.60 - 16}
              width="78"
              height="36"
              rx="6"
              fill="#925732"
              stroke="#fde0a6"
              strokeWidth="2"
            />
            <rect
              x="160"
              y={mapHeight * 0.245 - 16}
              width="82"
              height="34"
              rx="6"
              fill="#925732"
              stroke="#fde0a6"
              strokeWidth="2"
            />

            {/* Trees & Environmental details */}
            {nodes.map((n, i) => {
              const treeX = n.xPct > 50 ? 45 : 355;
              return (
                <g key={`tree-${i}`} transform={`translate(${treeX}, ${n.y})`}>
                  <circle cx="0" cy="0" r="18" fill="rgba(45, 25, 20, 0.22)" />
                  <circle
                    cx="0"
                    cy="-4"
                    r="16"
                    fill={i > 14 ? '#a94833' : i > 9 ? '#ba7229' : '#4a7034'}
                  />
                  <circle
                    cx="-4"
                    cy="-8"
                    r="10"
                    fill={i > 14 ? '#cc6245' : i > 9 ? '#d8933d' : '#6b9448'}
                    opacity="0.82"
                  />
                </g>
              );
            })}
          </svg>

          {/* Top Boss Citadel Banner */}
          <div className="absolute top-4 inset-x-4 z-10 flex items-center justify-center">
            <div className="bg-[#fffaf2]/96 border-2 border-[#e3cbb3] rounded-2xl px-4 py-2.5 flex items-center gap-3 shadow-lg">
              <CharacterAvatar charId="simon" size={44} />
              <div>
                <p className="text-xs font-bold text-[#b84b59]">
                  Вершина Цитадели Мыши
                </p>
                <p className="text-sm font-bold text-[#3c241d]">
                  {saveData.simonRescued
                    ? 'Симон спасён! Победа любви'
                    : 'Уровень 20: Спаси Симона из клетки'}
                </p>
              </div>
              <Crown className="w-5 h-5 text-[#d2882c] shrink-0" />
            </div>
          </div>

          {/* 20 Interactive Level Nodes */}
          {nodes.map(({ lvl, xPct, y }) => {
            const isUnlocked = lvl.id <= saveData.unlockedLevel;
            const prog = saveData.levels[lvl.id];
            const isCompleted = Boolean(prog?.completed);
            const isCurrent = lvl.id === saveData.unlockedLevel;
            const isBoss = lvl.id === 20;

            return (
              <div
                key={lvl.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center"
                style={{ left: `${xPct}%`, top: y }}
              >
                <button
                  ref={isCurrent ? activeNodeRef : undefined}
                  type="button"
                  disabled={!isUnlocked}
                  onClick={() => isUnlocked && onSelectLevel(lvl.id)}
                  aria-label={`Уровень ${lvl.id}: ${lvl.title}`}
                  className={`relative group flex items-center justify-center rounded-full border-4 transition-transform cursor-pointer disabled:cursor-not-allowed ${
                    isBoss ? 'w-20 h-20' : 'w-16 h-16'
                  } ${
                    isCurrent
                      ? 'bg-[#f2b24c] border-[#fffaf2] text-[#3c241d] scale-110 shadow-lg'
                      : isCompleted
                      ? 'bg-[#548e66] border-[#eef7f0] text-[#fffaf2] hover:scale-105 shadow-md'
                      : isUnlocked
                      ? 'bg-[#f4c067] border-[#fff6e6] text-[#3c241d] hover:scale-105 shadow-md'
                      : 'bg-[#f0e3d3]/92 border-[#d4baa1] text-[#8f6e62]'
                  }`}
                >
                  {isUnlocked ? (
                    <div className="flex flex-col items-center leading-none">
                      <span className="text-lg font-extrabold font-tabular">
                        {lvl.id}
                      </span>
                      {isCurrent && <Play className="w-3.5 h-3.5 mt-0.5 fill-current" />}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center leading-none">
                      <Lock className="w-4 h-4 mb-0.5" />
                      <span className="text-[11px] font-bold font-tabular">
                        {lvl.id}
                      </span>
                    </div>
                  )}

                  {/* Player Avatar Pin sitting beside current active level */}
                  {isCurrent && (
                    <div className="absolute -left-11 top-1/2 -translate-y-1/2 pointer-events-none">
                      <PlayerAvatarBadge
                        profile={saveData.profile}
                        size={38}
                        showBadge={false}
                      />
                    </div>
                  )}
                </button>

                {/* Warm Cream Label card beneath node */}
                <div className="mt-1.5 px-2.5 py-1 rounded-xl bg-[#fffaf2]/96 border border-[#e3cbb3] text-center max-w-[205px] shadow-sm">
                  <p className="text-xs font-bold text-[#3c241d] leading-tight">
                    {lvl.title}
                  </p>
                  <div className="flex items-center justify-center gap-1 text-[11px] text-[#7d5d51]">
                    <span>{lvl.subtitle}</span>
                    {isCompleted && (
                      <span className="inline-flex items-center text-[#c07419]">
                        · <Star className="w-3 h-3 fill-[#f2b24c] text-[#c07419] ml-0.5" />
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        </div>
      </div>
    </div>
  );
};
