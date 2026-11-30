import { sfx } from '../../utils/audio';
import {
  drawCharacterAvatarOnCanvas,
  drawPlayerAvatarOnCanvas,
} from '../../utils/avatarRenderer';
import {
  drawCartoonBomb,
  drawCrystalGem,
  drawCuteFruit,
  drawHeartShape,
} from './art';
import {
  circleRectIntersect,
  getMoveAxis,
  normalizeAngle,
  pointToSegmentDist,
} from './helpers';
import { MiniGameContext, MiniGameInstance } from './types';

// 6. FRUIT NINJA (with physical flying sliced fruit halves & warm sunlit dojo)
export function createFruitNinjaGame(ctx: MiniGameContext): MiniGameInstance {
  const targetFruits = 18;
  let slicedCount = 0;
  let score = 0;
  let combo = 0;
  let comboTimer = 0;
  let lives = 4;
  let spawnTimer = 0.2;
  let elapsed = 0;
  let done = false;

  const bladeTrail: { x: number; y: number; life: number }[] = [];
  const fruitsColors = ['#fb7185', '#fb923c', '#f43f5e', '#facc15', '#c084fc'];
  interface TossItem {
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    isBomb: boolean;
    kind: number;
    color: string;
    sliced: boolean;
  }
  interface SlicedHalf {
    x: number;
    y: number;
    vx: number;
    vy: number;
    rot: number;
    vrot: number;
    r: number;
    color: string;
    side: -1 | 1;
  }
  const items: TossItem[] = [];
  const halves: SlicedHalf[] = [];

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      comboTimer = Math.max(0, comboTimer - dt);
      if (comboTimer <= 0) combo = 0;

      const movedDist = Math.hypot(
        input.pointerX - input.pointerPrevX,
        input.pointerY - input.pointerPrevY
      );
      const isSwiping = input.pointerDown || movedDist > 4;

      if (isSwiping) {
        bladeTrail.push({ x: input.pointerX, y: input.pointerY, life: 0.2 });
      }
      for (let i = bladeTrail.length - 1; i >= 0; i--) {
        bladeTrail[i].life -= dt;
        if (bladeTrail[i].life <= 0) bladeTrail.splice(i, 1);
      }

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnTimer = 0.92 + Math.random() * 0.52;
        const waveCount = 2 + Math.floor(Math.random() * 2);
        for (let k = 0; k < waveCount; k++) {
          const isBomb = Math.random() < 0.14;
          const x = 68 + Math.random() * (g.width - 136);
          const vx = (g.width / 2 - x) * (0.28 + Math.random() * 0.4);
          const kind = Math.floor(Math.random() * fruitsColors.length);
          items.push({
            x,
            y: g.height + 24,
            vx,
            vy: -(615 + Math.random() * 145),
            r: isBomb ? 20 : 25,
            isBomb,
            kind,
            color: fruitsColors[kind],
            sliced: false,
          });
        }
      }

      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.vy += 640 * dt;
        it.x += it.vx * dt;
        it.y += it.vy * dt;

        if (!it.sliced && isSwiping && movedDist > 1.5) {
          const d = pointToSegmentDist(
            it.x,
            it.y,
            input.pointerPrevX,
            input.pointerPrevY,
            input.pointerX,
            input.pointerY
          );
          if (d <= it.r + (it.isBomb ? 4 : 18)) {
            it.sliced = true;
            if (it.isBomb) {
              lives--;
              combo = 0;
              sfx.hit();
              g.shake.add(0.65);
              g.hitstop(0.05);
              g.particles.burst(it.x, it.y, '#fb7185', 22, 230);
            } else {
              slicedCount++;
              combo++;
              comboTimer = 0.85;
              score += 25 + combo * 5;
              sfx.slice();
              g.particles.burst(it.x, it.y, it.color, 14, 190);
              for (const side of [-1, 1] as const) {
                halves.push({
                  x: it.x + side * 6,
                  y: it.y,
                  vx: it.vx + side * 95,
                  vy: it.vy - 40,
                  rot: 0,
                  vrot: side * 5.5,
                  r: it.r * 0.85,
                  color: it.color,
                  side,
                });
              }
            }
            items.splice(i, 1);
            continue;
          }
        }

        if (it.y > g.height + 50 && it.vy > 0) {
          items.splice(i, 1);
        }
      }

      for (let i = halves.length - 1; i >= 0; i--) {
        const h = halves[i];
        h.vy += 760 * dt;
        h.x += h.vx * dt;
        h.y += h.vy * dt;
        h.rot += h.vrot * dt;
        if (h.y > g.height + 40) halves.splice(i, 1);
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(score, 'Попала бомба!');
        return;
      }
      if (slicedCount >= targetFruits) {
        done = true;
        g.callbacks.onWin(score + lives * 100);
        return;
      }

      g.callbacks.onHudUpdate({
        score: slicedCount,
        target: targetFruits,
        progressLabel: `${slicedCount}/${targetFruits}`,
        hp: lives,
        maxHp: 4,
        combo: combo > 1 ? combo : undefined,
      });
    },
    render(c, g) {
      // Cozy warm sunlit wood-plank glow
      const bgGlow = c.createRadialGradient(
        g.width / 2,
        g.height * 0.4,
        20,
        g.width / 2,
        g.height * 0.4,
        250
      );
      bgGlow.addColorStop(0, 'rgba(251, 191, 36, 0.11)');
      bgGlow.addColorStop(1, 'transparent');
      c.fillStyle = bgGlow;
      c.fillRect(0, 0, g.width, g.height);

      c.strokeStyle = 'rgba(253, 224, 71, 0.06)';
      c.lineWidth = 2;
      for (let y = 80; y < g.height; y += 90) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(g.width, y);
        c.stroke();
      }

      for (const h of halves) {
        c.save();
        c.translate(h.x, h.y);
        c.rotate(h.rot);
        c.fillStyle = h.color;
        c.beginPath();
        c.arc(0, 0, h.r, h.side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, h.side < 0 ? Math.PI * 1.5 : Math.PI * 0.5);
        c.closePath();
        c.fill();
        c.fillStyle = 'rgba(255, 251, 235, 0.55)';
        c.beginPath();
        c.arc(0, 0, h.r * 0.7, h.side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, h.side < 0 ? Math.PI * 1.5 : Math.PI * 0.5);
        c.closePath();
        c.fill();
        c.restore();
      }

      for (const it of items) {
        if (it.isBomb) {
          drawCartoonBomb(c, it.x, it.y, it.r, elapsed);
        } else {
          drawCuteFruit(c, it.x, it.y, it.r, it.kind, it.color);
        }
      }

      if (bladeTrail.length > 1) {
        c.strokeStyle = '#fef08a';
        c.lineCap = 'round';
        for (let i = 1; i < bladeTrail.length; i++) {
          const p0 = bladeTrail[i - 1];
          const p1 = bladeTrail[i];
          c.lineWidth = Math.max(2, (p1.life / 0.2) * 9);
          c.beginPath();
          c.moveTo(p0.x, p0.y);
          c.lineTo(p1.x, p1.y);
          c.stroke();
        }
      }

      const ax =
        bladeTrail.length > 0
          ? bladeTrail[bladeTrail.length - 1].x
          : g.width / 2;
      const ay =
        bladeTrail.length > 0
          ? bladeTrail[bladeTrail.length - 1].y
          : g.height - 52;
      drawPlayerAvatarOnCanvas(c, ax, ay, 18, g.profile);
    },
  };
}

// 7. BRICK BREAKER / ARKANOID (sub-stepped ball collision + paddle English + warm beveled bricks)
export function createArkanoidGame(ctx: MiniGameContext): MiniGameInstance {
  let padW = 124;
  const padH = 15;
  let padX = ctx.width / 2 - padW / 2;
  let prevPadX = padX;
  const padY = ctx.height - 56;
  let expandTimer = 0;
  let lives = 4;
  let score = 0;
  let done = false;

  interface Ball {
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
  }
  const balls: Ball[] = [
    { x: ctx.width / 2, y: padY - 14, vx: 185, vy: -305, r: 9 },
  ];

  interface Brick {
    x: number;
    y: number;
    w: number;
    h: number;
    hp: number;
    color: string;
  }
  const bricks: Brick[] = [];
  const cols = 6;
  const rows = 3;
  const margin = 16;
  const gap = 8;
  const bw = (ctx.width - margin * 2 - gap * (cols - 1)) / cols;
  const colors = ['#fb7185', '#fb923c', '#fbbf24'];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      bricks.push({
        x: margin + c * (bw + gap),
        y: 74 + r * 34,
        w: bw,
        h: 24,
        hp: r === 0 && (c === 2 || c === 3) ? 2 : 1,
        color: colors[r],
      });
    }
  }
  const totalBricks = bricks.length;

  interface BonusDrop {
    x: number;
    y: number;
    kind: 'multi' | 'wide';
  }
  const drops: BonusDrop[] = [];

  return {
    update(dt, input, g) {
      if (done) return;
      if (expandTimer > 0) {
        expandTimer -= dt;
        if (expandTimer <= 0) padW = 124;
      }

      prevPadX = padX;
      const move = getMoveAxis(input);
      if (Math.abs(move.x) > 0.05) {
        padX += move.x * 480 * dt;
      } else if (
        input.pointerDown ||
        Math.abs(input.pointerX - input.pointerPrevX) > 0.5
      ) {
        padX = input.pointerX - padW / 2;
      }
      padX = Math.max(8, Math.min(g.width - padW - 8, padX));
      const padVx = (padX - prevPadX) / Math.max(0.008, dt);

      const subSteps = 3;
      const subDt = dt / subSteps;

      for (let bi = balls.length - 1; bi >= 0; bi--) {
        const b = balls[bi];
        let lost = false;
        for (let step = 0; step < subSteps; step++) {
          b.x += b.vx * subDt;
          b.y += b.vy * subDt;

          if (b.x - b.r < 0) {
            b.x = b.r;
            b.vx = Math.abs(b.vx);
            sfx.knock();
          }
          if (b.x + b.r > g.width) {
            b.x = g.width - b.r;
            b.vx = -Math.abs(b.vx);
            sfx.knock();
          }
          if (b.y - b.r < 0) {
            b.y = b.r;
            b.vy = Math.abs(b.vy);
            sfx.knock();
          }

          if (Math.abs(b.vy) < 130) {
            b.vy = (b.vy >= 0 ? 1 : -1) * 145;
          }

          if (
            b.vy > 0 &&
            circleRectIntersect(b.x, b.y, b.r, padX, padY, padW, padH)
          ) {
            const hitOffset = (b.x - (padX + padW / 2)) / (padW / 2);
            const speed = Math.min(440, Math.max(325, Math.hypot(b.vx, b.vy) * 1.01));
            const ang = Math.max(
              -1.08,
              Math.min(1.08, hitOffset * 0.96 + Math.max(-0.22, Math.min(0.22, padVx * 0.0005)))
            );
            b.vx = Math.sin(ang) * speed;
            b.vy = -Math.cos(ang) * speed;
            b.y = padY - b.r - 1;
            sfx.jump();
            g.particles.burst(b.x, padY, '#fde047', 6, 110, 3);
          }

          for (let k = bricks.length - 1; k >= 0; k--) {
            const br = bricks[k];
            if (circleRectIntersect(b.x, b.y, b.r, br.x, br.y, br.w, br.h)) {
              const overlapLeft = b.x + b.r - br.x;
              const overlapRight = br.x + br.w - (b.x - b.r);
              const overlapTop = b.y + b.r - br.y;
              const overlapBottom = br.y + br.h - (b.y - b.r);
              const minX = Math.min(overlapLeft, overlapRight);
              const minY = Math.min(overlapTop, overlapBottom);
              if (minX < minY) b.vx = -b.vx;
              else b.vy = -b.vy;

              br.hp--;
              sfx.pickup();
              g.particles.burst(
                br.x + br.w / 2,
                br.y + br.h / 2,
                br.color,
                10
              );
              if (br.hp <= 0) {
                score += 50;
                if (Math.random() < 0.34) {
                  drops.push({
                    x: br.x + br.w / 2,
                    y: br.y + br.h / 2,
                    kind: Math.random() < 0.5 ? 'multi' : 'wide',
                  });
                }
                bricks.splice(k, 1);
              }
              break;
            }
          }

          if (b.y - b.r > g.height) {
            lost = true;
            break;
          }
        }
        if (lost) {
          balls.splice(bi, 1);
        }
      }

      if (balls.length === 0) {
        lives--;
        sfx.hit();
        g.shake.add(0.45);
        if (lives <= 0) {
          done = true;
          g.callbacks.onLose(score, 'Все плазменные шары потеряны');
          return;
        }
        balls.push({
          x: padX + padW / 2,
          y: padY - 14,
          vx: 165,
          vy: -305,
          r: 9,
        });
      }

      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.y += 150 * dt;
        if (circleRectIntersect(d.x, d.y, 13, padX, padY, padW, padH)) {
          sfx.runeSuccess();
          if (d.kind === 'wide') {
            padW = 168;
            expandTimer = 9;
          } else if (balls.length < 4 && balls[0]) {
            balls.push({
              x: balls[0].x,
              y: balls[0].y,
              vx: -balls[0].vx,
              vy: balls[0].vy,
              r: 9,
            });
          }
          drops.splice(i, 1);
          continue;
        }
        if (d.y > g.height + 20) drops.splice(i, 1);
      }

      if (bricks.length === 0) {
        done = true;
        g.callbacks.onWin(score + lives * 150);
        return;
      }

      const destroyed = totalBricks - bricks.length;
      g.callbacks.onHudUpdate({
        score: destroyed,
        target: totalBricks,
        progressLabel: `${destroyed}/${totalBricks}`,
        hp: lives,
        maxHp: 4,
      });
    },
    render(c, g) {
      for (const br of bricks) {
        c.fillStyle = br.color;
        c.beginPath();
        c.roundRect(br.x, br.y, br.w, br.h, 6);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.28)';
        c.fillRect(br.x + 4, br.y + 3, br.w - 8, 4);
        if (br.hp > 1) {
          c.strokeStyle = '#fffbeb';
          c.lineWidth = 2;
          c.stroke();
        }
      }

      for (const d of drops) {
        c.fillStyle = d.kind === 'wide' ? '#6ee7b7' : '#fbbf24';
        c.beginPath();
        c.arc(d.x, d.y, 11, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#1c1917';
        c.font = 'bold 12px Manrope, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(d.kind === 'wide' ? 'W' : '+1', d.x, d.y);
      }

      c.fillStyle = '#d97706';
      c.beginPath();
      c.roundRect(padX, padY, padW, padH, 8);
      c.fill();
      c.strokeStyle = '#fde68a';
      c.lineWidth = 2;
      c.stroke();
      drawPlayerAvatarOnCanvas(c, padX + padW / 2, padY + padH / 2, 17, g.profile);

      for (const b of balls) {
        c.fillStyle = '#fde047';
        c.beginPath();
        c.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fffbeb';
        c.beginPath();
        c.arc(b.x - 2.5, b.y - 2.5, b.r * 0.4, 0, Math.PI * 2);
        c.fill();
      }
    },
  };
}

// 8. LASER LABYRINTH — Crystal Collector Chamber
export function createLaserLabyrinthGame(ctx: MiniGameContext): MiniGameInstance {
  const targetCrystals = 6;
  let collected = 0;
  let elapsed = 0;
  let px = ctx.width * 0.24;
  let py = ctx.height * 0.78;
  let lives = 4;
  let invuln = 0;
  let done = false;

  let rotAngle = 0;
  let sweepY = 180;
  let sweepState: 'idle' | 'warn' | 'fire' = 'idle';
  let sweepTimer = 2.2;

  const cx = ctx.width / 2;
  const cy = ctx.height * 0.5;

  const crystalSpots = [
    { x: 76, y: 120 },
    { x: ctx.width - 76, y: 120 },
    { x: 72, y: ctx.height * 0.5 },
    { x: ctx.width - 72, y: ctx.height * 0.5 },
    { x: 82, y: ctx.height - 105 },
    { x: ctx.width - 82, y: ctx.height - 105 },
    { x: ctx.width / 2, y: 112 },
  ];
  let crystalIdx = 1;
  let crystal = { ...crystalSpots[crystalIdx] };

  function pickNextCrystal() {
    let bestIdx = (crystalIdx + 1) % crystalSpots.length;
    for (let step = 1; step <= crystalSpots.length; step++) {
      const candidate = (crystalIdx + step) % crystalSpots.length;
      const sp = crystalSpots[candidate];
      if (Math.hypot(sp.x - px, sp.y - py) > 130) {
        bestIdx = candidate;
        break;
      }
    }
    crystalIdx = bestIdx;
    crystal = { ...crystalSpots[crystalIdx] };
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);

      const move = getMoveAxis(input);
      if (Math.hypot(move.x, move.y) > 0.05) {
        px += move.x * 295 * dt;
        py += move.y * 295 * dt;
      } else if (input.pointerDown) {
        const dx = input.pointerX - px;
        const dy = input.pointerY - py;
        const d = Math.hypot(dx, dy);
        if (d > 4) {
          const step = Math.min(d, 330 * dt);
          px += (dx / d) * step;
          py += (dy / d) * step;
        }
      }
      px = Math.max(26, Math.min(g.width - 26, px));
      py = Math.max(76, Math.min(g.height - 28, py));

      const distCenter = Math.hypot(px - cx, py - cy);
      if (distCenter < 42 && distCenter > 0.01) {
        px = cx + ((px - cx) / distCenter) * 42;
        py = cy + ((py - cy) / distCenter) * 42;
      }

      rotAngle += (0.42 + collected * 0.05) * dt;

      sweepTimer -= dt;
      if (sweepState === 'idle' && sweepTimer <= 0) {
        sweepState = 'warn';
        sweepTimer = 1.5;
        sweepY = 120 + Math.random() * (g.height - 220);
      } else if (sweepState === 'warn' && sweepTimer <= 0) {
        sweepState = 'fire';
        sweepTimer = 1.25;
        sfx.laser();
      } else if (sweepState === 'fire' && sweepTimer <= 0) {
        sweepState = 'idle';
        sweepTimer = 1.4;
      }

      if (Math.hypot(px - crystal.x, py - crystal.y) < 34) {
        collected++;
        sfx.pickup();
        g.particles.burst(crystal.x, crystal.y, '#7dd3fc', 18, 200, 4);
        g.particles.burst(crystal.x, crystal.y, '#fde047', 10, 140, 3);
        if (collected >= targetCrystals) {
          done = true;
          g.callbacks.onWin(1200 + lives * 150);
          return;
        }
        pickNextCrystal();
      }

      const beamLen = Math.max(g.width, g.height);
      if (elapsed > 1.8 && invuln <= 0) {
        let hit = false;
        const beamCount = collected >= 3 ? 2 : 1;
        for (let k = 0; k < beamCount; k++) {
          const a = rotAngle + k * (Math.PI / 2);
          const x1 = cx - Math.cos(a) * beamLen;
          const y1 = cy - Math.sin(a) * beamLen;
          const x2 = cx + Math.cos(a) * beamLen;
          const y2 = cy + Math.sin(a) * beamLen;
          if (pointToSegmentDist(px, py, x1, y1, x2, y2) < 13) {
            hit = true;
          }
        }
        if (sweepState === 'fire' && Math.abs(py - sweepY) < 13) {
          hit = true;
        }

        if (hit) {
          lives--;
          invuln = 1.25;
          sfx.hit();
          g.shake.add(0.45);
          g.particles.burst(px, py, '#fb7185', 16);
          if (lives <= 0) {
            done = true;
            g.callbacks.onLose(
              collected * 150,
              `Собрано кристаллов: ${collected} из ${targetCrystals}`
            );
            return;
          }
        }
      }

      g.callbacks.onHudUpdate({
        score: collected,
        target: targetCrystals,
        progressLabel: `${collected}/${targetCrystals}`,
        hp: lives,
        maxHp: 4,
      });
    },
    render(c, g) {
      c.strokeStyle = 'rgba(253, 186, 116, 0.1)';
      c.lineWidth = 1;
      for (let x = 24; x < g.width; x += 46) {
        c.beginPath();
        c.moveTo(x, 60);
        c.lineTo(x, g.height - 16);
        c.stroke();
      }
      for (let y = 76; y < g.height; y += 46) {
        c.beginPath();
        c.moveTo(16, y);
        c.lineTo(g.width - 16, y);
        c.stroke();
      }

      drawCrystalGem(c, crystal.x, crystal.y, 16, elapsed * 5);
      c.strokeStyle = 'rgba(253, 224, 71, 0.45)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(crystal.x, crystal.y, 24 + Math.sin(elapsed * 5) * 4, 0, Math.PI * 2);
      c.stroke();

      const beamLen = Math.max(g.width, g.height);
      const beamCount = collected >= 3 ? 2 : 1;
      for (let k = 0; k < beamCount; k++) {
        const a = rotAngle + k * (Math.PI / 2);
        const x1 = cx - Math.cos(a) * beamLen;
        const y1 = cy - Math.sin(a) * beamLen;
        const x2 = cx + Math.cos(a) * beamLen;
        const y2 = cy + Math.sin(a) * beamLen;

        if (elapsed <= 1.8) {
          c.strokeStyle = 'rgba(251, 191, 36, 0.65)';
          c.lineWidth = 3;
          c.setLineDash([8, 8]);
          c.beginPath();
          c.moveTo(x1, y1);
          c.lineTo(x2, y2);
          c.stroke();
          c.setLineDash([]);
        } else {
          c.strokeStyle = 'rgba(251, 113, 133, 0.35)';
          c.lineWidth = 12;
          c.beginPath();
          c.moveTo(x1, y1);
          c.lineTo(x2, y2);
          c.stroke();

          c.strokeStyle = '#fb7185';
          c.lineWidth = 5;
          c.beginPath();
          c.moveTo(x1, y1);
          c.lineTo(x2, y2);
          c.stroke();
        }
      }

      if (sweepState === 'warn') {
        c.strokeStyle = 'rgba(251, 191, 36, 0.72)';
        c.lineWidth = 3;
        c.setLineDash([10, 8]);
        c.beginPath();
        c.moveTo(12, sweepY);
        c.lineTo(g.width - 12, sweepY);
        c.stroke();
        c.setLineDash([]);
      } else if (sweepState === 'fire') {
        c.strokeStyle = 'rgba(251, 146, 60, 0.35)';
        c.lineWidth = 12;
        c.beginPath();
        c.moveTo(12, sweepY);
        c.lineTo(g.width - 12, sweepY);
        c.stroke();

        c.strokeStyle = '#fb923c';
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(12, sweepY);
        c.lineTo(g.width - 12, sweepY);
        c.stroke();
      }

      c.fillStyle = '#4c1d24';
      c.strokeStyle = '#fb7185';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(cx, cy, 22, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#fda4af';
      c.beginPath();
      c.arc(cx, cy, 9, 0, Math.PI * 2);
      c.fill();

      if (elapsed < 3.2) {
        c.fillStyle = 'rgba(38, 22, 26, 0.88)';
        c.beginPath();
        c.roundRect(g.width / 2 - 134, g.height - 52, 268, 30, 10);
        c.fill();
        c.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        c.lineWidth = 1.5;
        c.stroke();
        c.fillStyle = '#fef3c7';
        c.font = '700 12px Manrope, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('Собери сияющие кристаллы, берегись лучей', g.width / 2, g.height - 37);
      }

      drawPlayerAvatarOnCanvas(c, px, py, 18, g.profile, {
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });
    },
  };
}

// 9. HELIX JUMP (warm mahogany pillar + smooth bounce squash)
export function createHelixJumpGame(ctx: MiniGameContext): MiniGameInstance {
  const totalFloors = 10;
  let clearedFloors = 0;
  let towerAngle = 0;
  let ballY = 140;
  let ballVy = 0;
  let bounceTimer = 0;
  let lives = 4;
  let invuln = 0;
  let done = false;

  interface RingFloor {
    y: number;
    gapStart: number;
    gapSize: number;
    redStart: number;
    redSize: number;
    passed: boolean;
  }

  const floors: RingFloor[] = [];
  for (let i = 0; i < totalFloors; i++) {
    const gapStart = Math.random() * Math.PI * 2;
    const redStart = normalizeAngle(gapStart + 2.2 + Math.random() * 1.1);
    floors.push({
      y: 230 + i * 115,
      gapStart,
      gapSize: 1.35,
      redStart,
      redSize: 0.7,
      passed: false,
    });
  }

  const ballAngle = Math.PI / 2;

  return {
    update(dt, input, g) {
      if (done) return;
      invuln = Math.max(0, invuln - dt);
      bounceTimer = Math.max(0, bounceTimer - dt);

      const move = getMoveAxis(input);
      if (Math.abs(move.x) > 0.05) {
        towerAngle = normalizeAngle(towerAngle - move.x * 3.8 * dt);
      } else if (input.pointerDown) {
        towerAngle = normalizeAngle(
          towerAngle - (input.pointerX - input.pointerPrevX) * 0.017
        );
      }

      ballVy += 920 * dt;
      ballY += ballVy * dt;

      const cameraY = 165;
      if (ballY > cameraY) {
        const diff = ballY - cameraY;
        ballY = cameraY;
        for (const fl of floors) fl.y -= diff;
      }

      for (const fl of floors) {
        if (!fl.passed && fl.y < ballY - 12) {
          fl.passed = true;
          clearedFloors++;
          sfx.pickup();
          g.particles.burst(g.width / 2, ballY, '#fdba74', 10);
        }

        if (!fl.passed && ballVy > 0 && Math.abs(fl.y - (ballY + 14)) < 14) {
          const localAngle = normalizeAngle(ballAngle - towerAngle);
          const inGap = normalizeAngle(localAngle - fl.gapStart) < fl.gapSize;
          if (!inGap) {
            const inRed = normalizeAngle(localAngle - fl.redStart) < fl.redSize;
            if (inRed && invuln <= 0) {
              lives--;
              invuln = 1.0;
              sfx.hit();
              g.shake.add(0.45);
              if (lives <= 0) {
                done = true;
                g.callbacks.onLose(
                  clearedFloors * 100,
                  'Касание красного сектора башни'
                );
                return;
              }
            }
            ballVy = -395;
            ballY = fl.y - 16;
            bounceTimer = 0.14;
            sfx.knock();
          }
        }
      }

      if (clearedFloors >= totalFloors) {
        done = true;
        g.callbacks.onWin(totalFloors * 100 + lives * 100);
        return;
      }

      g.callbacks.onHudUpdate({
        score: clearedFloors,
        target: totalFloors,
        progressLabel: `${clearedFloors}/${totalFloors}`,
        hp: lives,
        maxHp: 4,
      });
    },
    render(c, g) {
      const cx = g.width / 2;
      const pillarGrad = c.createLinearGradient(cx - 26, 0, cx + 26, 0);
      pillarGrad.addColorStop(0, '#442b27');
      pillarGrad.addColorStop(0.5, '#784c42');
      pillarGrad.addColorStop(1, '#2b1b19');
      c.fillStyle = pillarGrad;
      c.fillRect(cx - 24, 0, 48, g.height);

      for (const fl of floors) {
        if (fl.y < -30 || fl.y > g.height + 30) continue;
        const rx = 128;
        const ry = 28;

        for (let seg = 0; seg < 24; seg++) {
          const a0 = (seg / 24) * Math.PI * 2;
          const a1 = ((seg + 1) / 24) * Math.PI * 2;
          const localMid = normalizeAngle((a0 + a1) / 2);
          const inGap = normalizeAngle(localMid - fl.gapStart) < fl.gapSize;
          if (inGap) continue;
          const inRed = normalizeAngle(localMid - fl.redStart) < fl.redSize;

          const worldA0 = a0 + towerAngle;
          const worldA1 = a1 + towerAngle;
          c.strokeStyle = inRed ? '#fb7185' : '#fbbf24';
          c.lineWidth = 14;
          c.beginPath();
          c.ellipse(cx, fl.y, rx, ry, 0, worldA0, worldA1);
          c.stroke();
        }
      }

      c.save();
      const squash = bounceTimer > 0 ? 1.15 : 1;
      c.translate(cx, ballY + 26);
      c.scale(squash, 2 - squash);
      drawPlayerAvatarOnCanvas(c, 0, 0, 17, g.profile, {
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });
      c.restore();
    },
  };
}

// 10. AIR HOCKEY DUEL — Sub-stepped elastic 2D physics, rounded rink corners, anti-pinning & smart AI
export function createAirHockeyGame(ctx: MiniGameContext): MiniGameInstance {
  const winGoals = 3;
  const loseGoals = 5;
  let playerGoals = 0;
  let enemyGoals = 0;
  let elapsed = 0;
  let done = false;
  let goalFlashTimer = 0;
  let goalFlashColor = '#6ee7b7';

  const pad = 12;
  const wallTop = 14;
  const wallBottom = ctx.height - 14;
  const wallLeft = pad;
  const wallRight = ctx.width - pad;
  const midY = ctx.height / 2;
  const cornerR = 28;
  const enemyGoalWidth = 196;
  const playerGoalWidth = 108;

  const malletR = 26;
  let px = ctx.width / 2;
  let py = ctx.height * 0.78;
  let pmx = 0;
  let pmy = 0;

  let ex = ctx.width / 2;
  let ey = ctx.height * 0.16;
  let emx = 0;
  let emy = 0;

  const puck = {
    x: ctx.width / 2,
    y: ctx.height / 2,
    vx: 60,
    vy: 150,
    r: 15,
  };
  const puckTrail: { x: number; y: number }[] = [];

  function resetPuck(towardPlayer: boolean) {
    puck.x = ctx.width / 2;
    puck.y = ctx.height / 2;
    puck.vx = (Math.random() - 0.5) * 90;
    puck.vy = towardPlayer ? 150 : -150;
    puckTrail.length = 0;
  }

  function resolveRoundedCorners() {
    const corners = [
      { cx: wallLeft + cornerR, cy: wallTop + cornerR, sx: -1, sy: -1 },
      { cx: wallRight - cornerR, cy: wallTop + cornerR, sx: 1, sy: -1 },
      { cx: wallLeft + cornerR, cy: wallBottom - cornerR, sx: -1, sy: 1 },
      { cx: wallRight - cornerR, cy: wallBottom - cornerR, sx: 1, sy: 1 },
    ];
    for (const cr of corners) {
      const inCornerQuad =
        (cr.sx < 0 ? puck.x < cr.cx : puck.x > cr.cx) &&
        (cr.sy < 0 ? puck.y < cr.cy : puck.y > cr.cy);
      if (inCornerQuad) {
        const dx = puck.x - cr.cx;
        const dy = puck.y - cr.cy;
        const dist = Math.hypot(dx, dy);
        const maxDist = cornerR - puck.r;
        if (dist > maxDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          puck.x = cr.cx + nx * maxDist;
          puck.y = cr.cy + ny * maxDist;
          const vn = puck.vx * nx + puck.vy * ny;
          if (vn > 0) {
            puck.vx -= 1.92 * vn * nx;
            puck.vy -= 1.92 * vn * ny;
            sfx.knock();
          }
        }
      }
    }
  }

  function collideMallet(
    mx: number,
    my: number,
    mvx: number,
    mvy: number,
    g: MiniGameContext
  ) {
    const dx = puck.x - mx;
    const dy = puck.y - my;
    const dist = Math.hypot(dx, dy);
    const minDist = malletR + puck.r;
    if (dist < minDist) {
      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : 1;

      const targetX = mx + nx * (minDist + 1.5);
      const targetY = my + ny * (minDist + 1.5);
      puck.x = Math.max(wallLeft + puck.r, Math.min(wallRight - puck.r, targetX));
      puck.y = Math.max(wallTop + puck.r, Math.min(wallBottom - puck.r, targetY));

      const rvx = puck.vx - mvx;
      const rvy = puck.vy - mvy;
      const relNormal = rvx * nx + rvy * ny;

      if (relNormal < 0) {
        const restitution = 0.92;
        const j = -(1 + restitution) * relNormal;
        puck.vx += j * nx;
        puck.vy += j * ny;
        const tx = -ny;
        const ty = nx;
        const relTang = rvx * tx + rvy * ty;
        puck.vx -= relTang * 0.08 * tx;
        puck.vy -= relTang * 0.08 * ty;
      } else {
        puck.vx += nx * 160 + mvx * 0.35;
        puck.vy += ny * 160 + mvy * 0.35;
      }

      const spd = Math.hypot(puck.vx, puck.vy);
      if (spd > 620) {
        puck.vx = (puck.vx / spd) * 620;
        puck.vy = (puck.vy / spd) * 620;
      } else if (spd < 235) {
        puck.vx = nx * 250;
        puck.vy = ny * 250;
      }

      sfx.knock();
      g.particles.burst(puck.x, puck.y, '#fde047', 7, 130, 3);
    }
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      goalFlashTimer = Math.max(0, goalFlashTimer - dt);

      const move = getMoveAxis(input);
      const prevPx = px;
      const prevPy = py;

      if (Math.hypot(move.x, move.y) > 0.05) {
        px += move.x * 470 * dt;
        py += move.y * 470 * dt;
      } else if (input.pointerDown) {
        const dx = input.pointerX - px;
        const dy = input.pointerY - py;
        const maxStep = 780 * dt;
        const d = Math.hypot(dx, dy);
        if (d > maxStep) {
          px += (dx / d) * maxStep;
          py += (dy / d) * maxStep;
        } else {
          px = input.pointerX;
          py = input.pointerY;
        }
      }
      px = Math.max(wallLeft + malletR, Math.min(wallRight - malletR, px));
      py = Math.max(midY + malletR, Math.min(wallBottom - malletR - 4, py));

      const rawPmx = (px - prevPx) / Math.max(0.008, dt);
      const rawPmy = (py - prevPy) / Math.max(0.008, dt);
      pmx += (Math.max(-680, Math.min(680, rawPmx)) - pmx) * Math.min(1, dt * 18);
      pmy += (Math.max(-680, Math.min(680, rawPmy)) - pmy) * Math.min(1, dt * 18);

      // Very slow, sleepy, clueless AI opponent
      const prevEx = ex;
      const prevEy = ey;
      const wanderX = g.width / 2 + Math.sin(elapsed * 0.9) * 68;
      const puckInCorner =
        puck.y < wallTop + 62 &&
        (puck.x < wallLeft + 62 || puck.x > wallRight - 62);

      let targetEx = wanderX;
      let targetEy = g.height * 0.14;
      if (puck.y < midY - 72 && puck.vy < -35 && !puckInCorner) {
        // Reacts late with a slight clumsy offset
        const clumsyOffset = Math.sin(elapsed * 1.4) * 42;
        targetEx = Math.max(
          wallLeft + malletR + 30,
          Math.min(wallRight - malletR - 30, puck.x + clumsyOffset)
        );
        targetEy = Math.max(wallTop + malletR + 14, Math.min(g.height * 0.24, puck.y - 28));
      }

      const aiSpeedX = 56;
      const aiSpeedY = 42;
      ex += Math.sign(targetEx - ex) * Math.min(Math.abs(targetEx - ex), aiSpeedX * dt);
      ey += Math.sign(targetEy - ey) * Math.min(Math.abs(targetEy - ey), aiSpeedY * dt);
      ex = Math.max(wallLeft + malletR, Math.min(wallRight - malletR, ex));
      ey = Math.max(wallTop + malletR + 4, Math.min(midY - malletR, ey));

      emx = ((ex - prevEx) / Math.max(0.008, dt)) * 0.35;
      emy = ((ey - prevEy) / Math.max(0.008, dt)) * 0.35;

      // 4x Physics sub-stepping prevents tunneling & corner pinching
      const subSteps = 4;
      const subDt = dt / subSteps;
      for (let s = 0; s < subSteps; s++) {
        puck.x += puck.vx * subDt;
        puck.y += puck.vy * subDt;

        // Side walls
        if (puck.x - puck.r < wallLeft) {
          puck.x = wallLeft + puck.r;
          puck.vx = Math.abs(puck.vx) * 0.96;
          sfx.knock();
        } else if (puck.x + puck.r > wallRight) {
          puck.x = wallRight - puck.r;
          puck.vx = -Math.abs(puck.vx) * 0.96;
          sfx.knock();
        }

        const inEnemyGoalX = Math.abs(puck.x - g.width / 2) < enemyGoalWidth / 2 - 4;
        const inPlayerGoalX = Math.abs(puck.x - g.width / 2) < playerGoalWidth / 2 - 4;

        // Top wall & Opponent Goal
        if (puck.y - puck.r < wallTop) {
          if (inEnemyGoalX) {
            playerGoals++;
            goalFlashTimer = 0.45;
            goalFlashColor = '#6ee7b7';
            sfx.runeSuccess();
            g.shake.add(0.4);
            g.particles.burst(puck.x, wallTop + 10, '#6ee7b7', 22);
            if (playerGoals >= winGoals) {
              done = true;
              g.callbacks.onWin(playerGoals * 300 - enemyGoals * 40);
              return;
            }
            resetPuck(true);
            break;
          } else {
            puck.y = wallTop + puck.r;
            puck.vy = Math.abs(puck.vy) * 0.96;
            sfx.knock();
          }
        }

        // Bottom wall & Player Goal
        if (puck.y + puck.r > wallBottom) {
          if (inPlayerGoalX) {
            enemyGoals++;
            goalFlashTimer = 0.45;
            goalFlashColor = '#fb7185';
            sfx.hit();
            g.shake.add(0.4);
            g.particles.burst(puck.x, wallBottom - 10, '#fb7185', 18);
            if (enemyGoals >= loseGoals) {
              done = true;
              g.callbacks.onLose(
                playerGoals * 150,
                `Соперник забил ${loseGoals} шайб`
              );
              return;
            }
            resetPuck(false);
            break;
          } else {
            puck.y = wallBottom - puck.r;
            puck.vy = -Math.abs(puck.vy) * 0.96;
            sfx.knock();
          }
        }

        resolveRoundedCorners();
        collideMallet(px, py, pmx, pmy, g);
        collideMallet(ex, ey, emx, emy, g);
      }

      // Prevent dead horizontal or stalled puck loops
      const puckSpd = Math.hypot(puck.vx, puck.vy);
      if (puckSpd < 145) {
        const boost = 195 / Math.max(1, puckSpd);
        puck.vx *= boost;
        puck.vy = (puck.vy === 0 ? (puck.y < midY ? 1 : -1) * 160 : puck.vy * boost);
      } else if (Math.abs(puck.vy) < 46) {
        puck.vy += (puck.y < midY ? 1 : -1) * 85;
      }

      // Very gentle table air-cushion friction
      puck.vx *= 1 - dt * 0.08;
      puck.vy *= 1 - dt * 0.08;

      puckTrail.unshift({ x: puck.x, y: puck.y });
      if (puckTrail.length > 7) puckTrail.pop();

      g.callbacks.onHudUpdate({
        score: playerGoals,
        target: winGoals,
        progressLabel: `${playerGoals} : ${enemyGoals}`,
        hp: Math.max(1, loseGoals - enemyGoals),
        maxHp: loseGoals,
      });
    },
    render(c, g) {
      // Warm cozy wooden air-hockey table surface
      c.fillStyle = '#2d2320';
      c.beginPath();
      c.roundRect(wallLeft, wallTop, wallRight - wallLeft, wallBottom - wallTop, cornerR);
      c.fill();

      c.strokeStyle = goalFlashTimer > 0 ? goalFlashColor : 'rgba(253, 224, 71, 0.32)';
      c.lineWidth = goalFlashTimer > 0 ? 5 : 3;
      c.beginPath();
      c.roundRect(wallLeft, wallTop, wallRight - wallLeft, wallBottom - wallTop, cornerR);
      c.stroke();

      c.strokeStyle = 'rgba(253, 186, 116, 0.24)';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(wallLeft, midY);
      c.lineTo(wallRight, midY);
      c.stroke();
      c.beginPath();
      c.arc(g.width / 2, midY, 54, 0, Math.PI * 2);
      c.stroke();

      drawHeartShape(c, g.width / 2, midY, 22, 'rgba(251, 113, 133, 0.25)', false);

      // Glowing Goal Posts
      c.fillStyle = '#fb7185';
      c.beginPath();
      c.roundRect(g.width / 2 - enemyGoalWidth / 2, wallTop - 4, enemyGoalWidth, 9, 4);
      c.fill();
      c.fillStyle = '#6ee7b7';
      c.beginPath();
      c.roundRect(g.width / 2 - playerGoalWidth / 2, wallBottom - 5, playerGoalWidth, 9, 4);
      c.fill();

      // Puck motion trail
      for (let i = puckTrail.length - 1; i >= 1; i--) {
        const pt = puckTrail[i];
        c.fillStyle = `rgba(251, 191, 36, ${((1 - i / puckTrail.length) * 0.22).toFixed(2)})`;
        c.beginPath();
        c.arc(pt.x, pt.y, puck.r * (1 - i * 0.08), 0, Math.PI * 2);
        c.fill();
      }

      // Golden Puck
      c.fillStyle = '#fbbf24';
      c.beginPath();
      c.arc(puck.x, puck.y, puck.r, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#fffbeb';
      c.lineWidth = 2.5;
      c.stroke();
      c.fillStyle = 'rgba(255, 255, 255, 0.35)';
      c.beginPath();
      c.arc(puck.x - 4, puck.y - 4, 4, 0, Math.PI * 2);
      c.fill();

      drawCharacterAvatarOnCanvas(c, ex, ey, malletR, g.level.enemyId, {
        ringColor: '#fb7185',
      });
      drawPlayerAvatarOnCanvas(c, px, py, malletR, g.profile);
    },
  };
}
