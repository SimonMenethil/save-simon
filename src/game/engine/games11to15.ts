import { sfx } from '../../utils/audio';
import { drawPlayerAvatarOnCanvas } from '../../utils/avatarRenderer';
import { drawHeartShape, drawStarShape } from './art';
import {
  circleRectIntersect,
  computeStackSlice,
  getMoveAxis,
  isActionPressed,
} from './helpers';
import { MiniGameContext, MiniGameInstance } from './types';

// 11. METEOR SHOWER (warm sunset embers & beveled stone ground)
export function createMeteorShowerGame(ctx: MiniGameContext): MiniGameInstance {
  const surviveTarget = 20;
  let elapsed = 0;
  let px = ctx.width / 2;
  const floorY = ctx.height - 54;
  let lives = 4;
  let invuln = 0;
  let spawnTimer = 0.6;
  let done = false;

  interface Meteor {
    x: number;
    y: number;
    w: number;
    warnTime: number;
    falling: boolean;
    vy: number;
  }
  const meteors: Meteor[] = [];

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);

      const move = getMoveAxis(input);
      if (Math.abs(move.x) > 0.05) {
        px += move.x * 350 * dt;
      } else if (input.pointerDown) {
        const diff = input.pointerX - px;
        if (Math.abs(diff) > 4) {
          px += Math.sign(diff) * Math.min(Math.abs(diff) * 10, 360) * dt;
        }
      }
      px = Math.max(24, Math.min(g.width - 24, px));

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnTimer = Math.max(0.65, 1.25 - elapsed * 0.02);
        const w = 50 + Math.random() * 32;
        meteors.push({
          x: 16 + Math.random() * (g.width - w - 32),
          y: -60,
          w,
          warnTime: 1.15,
          falling: false,
          vy: 380 + elapsed * 5.5,
        });
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        if (!m.falling) {
          m.warnTime -= dt;
          if (m.warnTime <= 0) m.falling = true;
        } else {
          m.y += m.vy * dt;
          if (
            invuln <= 0 &&
            circleRectIntersect(px, floorY - 18, 13, m.x + 3, m.y + 3, m.w - 6, 38)
          ) {
            lives--;
            invuln = 1.1;
            sfx.hit();
            g.shake.add(0.5);
            g.particles.burst(px, floorY - 18, '#fb7185', 14);
          }
          if (m.y + 44 >= floorY) {
            sfx.knock();
            g.shake.add(0.18);
            g.particles.burst(m.x + m.w / 2, floorY, '#fb923c', 12);
            meteors.splice(i, 1);
          }
        }
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(
          Math.round(elapsed * 30),
          'Накрыло метеоритным блоком'
        );
        return;
      }
      if (elapsed >= surviveTarget) {
        done = true;
        g.callbacks.onWin(1000 + lives * 120);
        return;
      }

      const rem = Math.max(0, surviveTarget - elapsed);
      g.callbacks.onHudUpdate({
        score: Math.floor(elapsed),
        target: surviveTarget,
        progressLabel: `${Math.floor(elapsed)}/${surviveTarget} с`,
        hp: lives,
        maxHp: 4,
        timerText: `${rem.toFixed(1)}с`,
      });
    },
    render(c, g) {
      // Warm evening twilight backdrop
      const sky = c.createLinearGradient(0, 0, 0, floorY);
      sky.addColorStop(0, '#2a181c');
      sky.addColorStop(1, '#3d2224');
      c.fillStyle = sky;
      c.fillRect(0, 0, g.width, floorY);

      // Warm golden stars
      c.fillStyle = 'rgba(253, 230, 138, 0.42)';
      for (let i = 0; i < 18; i++) {
        c.beginPath();
        c.arc(
          (i * 83) % g.width,
          55 + ((i * 61) % (floorY - 90)),
          1.6 + (i % 2) * 0.5,
          0,
          Math.PI * 2
        );
        c.fill();
      }

      // Cozy terracotta stone ground
      c.fillStyle = '#332024';
      c.fillRect(0, floorY, g.width, g.height - floorY);
      c.fillStyle = '#fb923c';
      c.fillRect(0, floorY, g.width, 3);

      for (const m of meteors) {
        const warnAlpha = m.falling ? 0.22 : 0.1 + (1 - m.warnTime / 1.15) * 0.12;
        c.fillStyle = `rgba(251, 146, 60, ${warnAlpha.toFixed(2)})`;
        c.fillRect(m.x, 40, m.w, floorY - 40);
        c.strokeStyle = 'rgba(253, 186, 116, 0.52)';
        c.lineWidth = 1.5;
        c.setLineDash([6, 6]);
        c.strokeRect(m.x, 40, m.w, floorY - 40);
        c.setLineDash([]);

        if (!m.falling) {
          // Ground landing marker dot
          c.fillStyle = 'rgba(251, 146, 60, 0.6)';
          c.beginPath();
          c.ellipse(m.x + m.w / 2, floorY - 3, m.w * 0.36, 4, 0, 0, Math.PI * 2);
          c.fill();
        } else {
          // Warm glowing meteor with amber tail
          const cx = m.x + m.w / 2;
          const cy = m.y + 22;
          c.fillStyle = 'rgba(251, 191, 36, 0.35)';
          c.beginPath();
          c.moveTo(m.x + 6, m.y + 4);
          c.lineTo(cx, m.y - 38);
          c.lineTo(m.x + m.w - 6, m.y + 4);
          c.closePath();
          c.fill();

          c.fillStyle = '#fb923c';
          c.beginPath();
          c.roundRect(m.x - 2, m.y - 4, m.w + 4, 46, 14);
          c.fill();
          c.fillStyle = '#9a3412';
          c.beginPath();
          c.roundRect(m.x + 2, m.y + 2, m.w - 4, 38, 10);
          c.fill();
          c.fillStyle = 'rgba(253, 224, 71, 0.42)';
          c.beginPath();
          c.arc(cx - 8, cy - 4, 5, 0, Math.PI * 2);
          c.arc(cx + 9, cy + 5, 4, 0, Math.PI * 2);
          c.fill();
        }
      }

      drawPlayerAvatarOnCanvas(c, px, floorY - 19, 18, g.profile, {
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });
    },
  };
}

// 12. CROSSY ROAD (smooth hop interpolation + warm meadow/river palette)
export function createCrossyRoadGame(ctx: MiniGameContext): MiniGameInstance {
  const cols = 9;
  const rows = 10;
  const cellW = ctx.width / cols;
  const cellH = (ctx.height - 60) / rows;
  let col = 4;
  let row = rows - 1;
  let px = (col + 0.5) * cellW;
  let visualPy = 40 + (row + 0.5) * cellH;
  let hopTimer = 0;
  let lives = 4;
  let invuln = 0;
  let elapsed = 0;
  let done = false;

  interface Lane {
    row: number;
    kind: 'safe' | 'road' | 'river';
    speed: number;
    items: { x: number; w: number; color: string }[];
  }
  const lanes: Lane[] = [];
  for (let r = 0; r < rows; r++) {
    if (r === 0 || r === 4 || r === rows - 1) {
      lanes.push({ row: r, kind: 'safe', speed: 0, items: [] });
    } else if (r >= 5) {
      const spd = (r % 2 === 0 ? 1 : -1) * (82 + (r % 3) * 22);
      lanes.push({
        row: r,
        kind: 'road',
        speed: spd,
        items: [
          { x: 40, w: 54, color: '#fb7185' },
          { x: 250, w: 58, color: '#fbbf24' },
        ],
      });
    } else {
      const spd = (r % 2 === 0 ? 1 : -1) * (62 + (r % 2) * 20);
      lanes.push({
        row: r,
        kind: 'river',
        speed: spd,
        items: [
          { x: 15, w: 118, color: '#92400e' },
          { x: 215, w: 118, color: '#92400e' },
        ],
      });
    }
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      hopTimer = Math.max(0, hopTimer - dt);

      for (const l of lanes) {
        for (const it of l.items) {
          it.x += l.speed * dt;
          if (l.speed > 0 && it.x > g.width + 24) it.x = -it.w - 24;
          if (l.speed < 0 && it.x + it.w < -24) it.x = g.width + 24;
        }
      }

      let dRow = 0;
      let dCol = 0;
      if (
        input.justPressedKeys.has('ArrowUp') ||
        input.justPressedKeys.has('KeyW') ||
        input.swipeDir === 'up' ||
        input.actionButtonJustPressed
      ) {
        dRow = -1;
      } else if (
        input.justPressedKeys.has('ArrowDown') ||
        input.justPressedKeys.has('KeyS') ||
        input.swipeDir === 'down'
      ) {
        dRow = 1;
      } else if (
        input.justPressedKeys.has('ArrowLeft') ||
        input.justPressedKeys.has('KeyA') ||
        input.swipeDir === 'left'
      ) {
        dCol = -1;
      } else if (
        input.justPressedKeys.has('ArrowRight') ||
        input.justPressedKeys.has('KeyD') ||
        input.swipeDir === 'right'
      ) {
        dCol = 1;
      } else if (input.pointerJustPressed) {
        const py = 40 + (row + 0.5) * cellH;
        const dx = input.pointerX - px;
        const dy = input.pointerY - py;
        if (Math.abs(dy) >= Math.abs(dx)) dRow = dy < 0 ? -1 : 1;
        else dCol = dx < 0 ? -1 : 1;
      }

      if (dRow !== 0 || dCol !== 0) {
        row = Math.max(0, Math.min(rows - 1, row + dRow));
        if (dCol !== 0) {
          col = Math.max(0, Math.min(cols - 1, col + dCol));
          px = (col + 0.5) * cellW;
        }
        hopTimer = 0.16;
        sfx.jump();
      }

      const targetPy = 40 + (row + 0.5) * cellH;
      visualPy += (targetPy - visualPy) * Math.min(1, dt * 22);

      const currLane = lanes[row];
      if (currLane.kind === 'road' && invuln <= 0) {
        for (const car of currLane.items) {
          if (px > car.x - 6 && px < car.x + car.w + 6) {
            lives--;
            invuln = 1.1;
            row = Math.min(rows - 1, row + 1);
            sfx.hit();
            g.shake.add(0.45);
            break;
          }
        }
      } else if (currLane.kind === 'river') {
        let onLog = false;
        for (const log of currLane.items) {
          if (px >= log.x - 12 && px <= log.x + log.w + 12) {
            onLog = true;
            px += currLane.speed * dt;
            px = Math.max(16, Math.min(g.width - 16, px));
            col = Math.floor(px / cellW);
            break;
          }
        }
        if (!onLog && invuln <= 0) {
          lives--;
          invuln = 1.1;
          row = 4;
          px = (col + 0.5) * cellW;
          sfx.hit();
          g.shake.add(0.42);
        }
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(
          (rows - 1 - row) * 80,
          'Не удалось пересечь трассу и реку'
        );
        return;
      }

      if (row === 0) {
        done = true;
        g.callbacks.onWin(1000 + lives * 150);
        return;
      }

      const progress = rows - 1 - row;
      g.callbacks.onHudUpdate({
        score: progress,
        target: rows - 1,
        progressLabel: `${progress}/${rows - 1}`,
        hp: lives,
        maxHp: 4,
      });
    },
    render(c, g) {
      for (const l of lanes) {
        const y = 40 + l.row * cellH;
        c.fillStyle =
          l.kind === 'safe'
            ? '#365314'
            : l.kind === 'road'
            ? '#3b2f34'
            : '#0e7490';
        c.fillRect(0, y, g.width, cellH);

        if (l.kind === 'road') {
          c.strokeStyle = 'rgba(254, 243, 199, 0.24)';
          c.lineWidth = 2;
          c.setLineDash([12, 12]);
          c.beginPath();
          c.moveTo(0, y + cellH / 2);
          c.lineTo(g.width, y + cellH / 2);
          c.stroke();
          c.setLineDash([]);
        } else if (l.kind === 'river') {
          const drift = Math.sin(elapsed * 2 + l.row) * 8;
          c.strokeStyle = 'rgba(207, 250, 254, 0.3)';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(18 + drift, y + cellH * 0.35);
          c.lineTo(64 + drift, y + cellH * 0.35);
          c.moveTo(220 - drift, y + cellH * 0.68);
          c.lineTo(280 - drift, y + cellH * 0.68);
          c.stroke();
        } else {
          // Warm meadow flowers
          for (let f = 0; f < 5; f++) {
            c.fillStyle = f % 2 === 0 ? '#fde047' : '#fda4af';
            c.beginPath();
            c.arc(38 + f * 86, y + cellH * 0.5, 3.3, 0, Math.PI * 2);
            c.fill();
          }
        }

        for (const it of l.items) {
          if (l.kind === 'river') {
            c.fillStyle = '#78350f';
            c.beginPath();
            c.roundRect(it.x, y + 6, it.w, cellH - 12, 9);
            c.fill();
            c.fillStyle = '#b45309';
            c.beginPath();
            c.roundRect(it.x + 6, y + 9, it.w - 12, 8, 4);
            c.fill();
          } else {
            // Cozy vintage car with warm glow headlights
            c.fillStyle = '#1c1917';
            c.fillRect(it.x + 8, y + 3, 10, 4);
            c.fillRect(it.x + it.w - 18, y + 3, 10, 4);
            c.fillRect(it.x + 8, y + cellH - 7, 10, 4);
            c.fillRect(it.x + it.w - 18, y + cellH - 7, 10, 4);

            c.fillStyle = it.color;
            c.beginPath();
            c.roundRect(it.x, y + 6, it.w, cellH - 12, 9);
            c.fill();

            c.fillStyle = '#fef3c7';
            const wx = l.speed > 0 ? it.x + it.w - 18 : it.x + 7;
            c.beginPath();
            c.roundRect(wx, y + 10, 11, cellH - 20, 4);
            c.fill();
          }
        }
      }

      // Warm golden finish banner
      c.fillStyle = 'rgba(251, 191, 36, 0.25)';
      c.fillRect(0, 40, g.width, cellH);
      drawStarShape(c, g.width / 2, 40 + cellH / 2, 12, '#fde047');

      const hopArc = Math.sin((hopTimer / 0.16) * Math.PI) * 9;
      c.fillStyle = 'rgba(28, 25, 23, 0.28)';
      c.beginPath();
      c.ellipse(px, visualPy + 12, 13, 5, 0, 0, Math.PI * 2);
      c.fill();

      drawPlayerAvatarOnCanvas(
        c,
        px,
        visualPy - hopArc,
        Math.min(18, cellH * 0.4),
        g.profile,
        {
          hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
        }
      );
    },
  };
}

// 13. COLOR TRAP (warm pastel tiles with gentle drop fade)
export function createColorTrapGame(ctx: MiniGameContext): MiniGameInstance {
  const totalRounds = 5;
  let round = 1;
  let phase: 'announce' | 'drop' = 'announce';
  let timer = 3.0;
  let lives = 4;
  let done = false;

  const palette = [
    { name: 'КОРАЛЛ', hex: '#fb7185' },
    { name: 'ПЕРСИК', hex: '#fb923c' },
    { name: 'МЯТА', hex: '#34d399' },
    { name: 'МЁД', hex: '#fbbf24' },
  ];

  const gridCols = 4;
  const gridRows = 4;
  const tileSize = Math.min(
    (ctx.width - 48) / gridCols,
    (ctx.height - 150) / gridRows
  );
  const offsetX = (ctx.width - tileSize * gridCols) / 2;
  const offsetY = 108;

  let tiles: number[] = [];
  let targetColorIdx = 0;

  function setupRound() {
    tiles = Array.from(
      { length: gridCols * gridRows },
      (_, idx) => (idx + Math.floor(Math.random() * 4)) % 4
    );
    targetColorIdx = Math.floor(Math.random() * 4);
    for (let k = 0; k < 4; k++) {
      tiles[Math.floor(Math.random() * tiles.length)] = targetColorIdx;
    }
    phase = 'announce';
    timer = Math.max(2.3, 3.0 - round * 0.1);
  }
  setupRound();

  let px = ctx.width / 2;
  let py = offsetY + (tileSize * gridRows) / 2;

  return {
    update(dt, input, g) {
      if (done) return;
      const move = getMoveAxis(input);
      if (Math.hypot(move.x, move.y) > 0.05) {
        px += move.x * 340 * dt;
        py += move.y * 340 * dt;
      } else if (input.pointerDown) {
        const dx = input.pointerX - px;
        const dy = input.pointerY - py;
        const d = Math.hypot(dx, dy);
        if (d > 4) {
          const step = Math.min(d, 350 * dt);
          px += (dx / d) * step;
          py += (dy / d) * step;
        }
      }
      px = Math.max(
        offsetX + 16,
        Math.min(offsetX + tileSize * gridCols - 16, px)
      );
      py = Math.max(
        offsetY + 16,
        Math.min(offsetY + tileSize * gridRows - 16, py)
      );

      timer -= dt;
      if (phase === 'announce' && timer <= 0) {
        phase = 'drop';
        timer = 1.05;
        const tc = Math.max(
          0,
          Math.min(gridCols - 1, Math.floor((px - offsetX) / tileSize))
        );
        const tr = Math.max(
          0,
          Math.min(gridRows - 1, Math.floor((py - offsetY) / tileSize))
        );
        const tileColor = tiles[tr * gridCols + tc];
        if (tileColor !== targetColorIdx) {
          lives--;
          sfx.hit();
          g.shake.add(0.5);
          g.particles.burst(px, py, '#fb7185', 16);
          if (lives <= 0) {
            done = true;
            g.callbacks.onLose(round * 100, 'Плитка провалилась под ногами');
            return;
          }
        } else {
          sfx.runeSuccess();
          g.particles.burst(px, py, palette[targetColorIdx].hex, 14);
        }
      } else if (phase === 'drop' && timer <= 0) {
        if (round >= totalRounds) {
          done = true;
          g.callbacks.onWin(1000 + lives * 150);
          return;
        }
        round++;
        setupRound();
      }

      g.callbacks.onHudUpdate({
        score: round,
        target: totalRounds,
        progressLabel: `${round}/${totalRounds}`,
        hp: lives,
        maxHp: 4,
        timerText: `${Math.max(0, timer).toFixed(1)}с`,
      });
    },
    render(c, g) {
      const target = palette[targetColorIdx];
      c.fillStyle = target.hex;
      c.beginPath();
      c.roundRect(g.width / 2 - 125, 48, 250, 42, 14);
      c.fill();
      c.fillStyle = '#1c1215';
      c.font = '800 15px Manrope, sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(
        phase === 'announce' ? `ВСТАНЬ НА ${target.name}` : 'ПРОВЕРКА',
        g.width / 2,
        69
      );

      const dropShrink = phase === 'drop' ? Math.min(1, (1.05 - timer) * 2.4) : 0;

      for (let r = 0; r < gridRows; r++) {
        for (let col = 0; col < gridCols; col++) {
          const idx = tiles[r * gridCols + col];
          const x = offsetX + col * tileSize;
          const y = offsetY + r * tileSize;
          const cx = x + tileSize / 2;
          const cy = y + tileSize / 2;

          if (phase === 'drop' && idx !== targetColorIdx) {
            const s = Math.max(0.25, 1 - dropShrink * 0.75);
            const sz = (tileSize - 8) * s;
            c.fillStyle = 'rgba(43, 28, 32, 0.35)';
            c.beginPath();
            c.roundRect(cx - sz / 2, cy - sz / 2, sz, sz, 10);
            c.fill();
          } else {
            c.fillStyle = palette[idx].hex;
            c.beginPath();
            c.roundRect(x + 4, y + 4, tileSize - 8, tileSize - 8, 12);
            c.fill();
            c.fillStyle = 'rgba(255, 250, 240, 0.18)';
            c.beginPath();
            c.roundRect(x + 7, y + 6, tileSize - 14, 7, 4);
            c.fill();

            if (idx === 0) {
              drawHeartShape(c, cx, cy, 16, 'rgba(255,255,255,0.48)', false);
            } else if (idx === 1) {
              c.strokeStyle = 'rgba(255,255,255,0.48)';
              c.lineWidth = 2.5;
              c.beginPath();
              c.arc(cx, cy, 9, 0, Math.PI * 2);
              c.stroke();
            } else if (idx === 2) {
              c.fillStyle = 'rgba(255,255,255,0.45)';
              c.beginPath();
              c.moveTo(cx, cy - 10);
              c.lineTo(cx + 10, cy);
              c.lineTo(cx, cy + 10);
              c.lineTo(cx - 10, cy);
              c.closePath();
              c.fill();
            } else {
              drawStarShape(c, cx, cy, 10, 'rgba(255,255,255,0.52)');
            }
          }
        }
      }

      drawPlayerAvatarOnCanvas(c, px, py, 18, g.profile);
    },
  };
}

// 14. STACK TOWER (warm golden-peach-rose cohesive palette & tumbling cut pieces)
export function createStackTowerGame(ctx: MiniGameContext): MiniGameInstance {
  const targetFloors = 10;
  const blockH = 28;
  const baseY = ctx.height - 80;
  const warmPalette = [
    '#fbbf24',
    '#fb923c',
    '#fb7185',
    '#f472b6',
    '#fcd34d',
    '#fdba74',
    '#fda4af',
  ];

  interface Block {
    x: number;
    w: number;
    y: number;
    color: string;
  }
  interface FallingCut {
    x: number;
    y: number;
    w: number;
    vx: number;
    vy: number;
    rot: number;
    vrot: number;
    color: string;
  }
  const stack: Block[] = [
    { x: ctx.width / 2 - 95, w: 190, y: baseY, color: warmPalette[0] },
  ];
  const cuts: FallingCut[] = [];
  let curr = { x: 20, w: 190, dir: 1, speed: 170 };
  let done = false;
  let cameraShift = 0;

  return {
    update(dt, input, g) {
      if (done) return;
      curr.x += curr.dir * curr.speed * dt;
      if (curr.x < 12) {
        curr.x = 12;
        curr.dir = 1;
      } else if (curr.x + curr.w > g.width - 12) {
        curr.x = g.width - 12 - curr.w;
        curr.dir = -1;
      }

      for (let i = cuts.length - 1; i >= 0; i--) {
        cuts[i].vy += 900 * dt;
        cuts[i].x += cuts[i].vx * dt;
        cuts[i].y += cuts[i].vy * dt;
        cuts[i].rot += cuts[i].vrot * dt;
        if (cuts[i].y > g.height + 120) cuts.splice(i, 1);
      }

      if (isActionPressed(input)) {
        const prev = stack[stack.length - 1];
        const res = computeStackSlice(prev.x, prev.w, curr.x, curr.w, 12);
        if (res.nextWidth <= 8) {
          done = true;
          sfx.hit();
          g.shake.add(0.55);
          g.callbacks.onLose(
            stack.length * 50,
            'Плита промахнулась мимо башни'
          );
          return;
        }

        const color = warmPalette[stack.length % warmPalette.length];
        const nextY = prev.y - blockH;
        stack.push({
          x: res.nextX,
          w: res.nextWidth,
          y: nextY,
          color,
        });

        if (res.aligned) {
          sfx.runeSuccess();
          g.particles.burst(res.nextX + res.nextWidth / 2, nextY, '#fde047', 14);
        } else {
          sfx.knock();
          if (res.cutPiece) {
            const side = res.cutPiece.x < res.nextX ? -1 : 1;
            cuts.push({
              x: res.cutPiece.x,
              y: nextY,
              w: res.cutPiece.w,
              vx: side * 42,
              vy: 20,
              rot: 0,
              vrot: side * 2.5,
              color,
            });
            g.particles.burst(
              res.cutPiece.x + res.cutPiece.w / 2,
              nextY,
              '#fb923c',
              8
            );
          }
        }

        if (stack.length - 1 >= targetFloors) {
          done = true;
          g.callbacks.onWin(targetFloors * 120);
          return;
        }

        curr = {
          x: curr.dir > 0 ? 12 : g.width - 12 - res.nextWidth,
          w: res.nextWidth,
          dir: curr.dir * -1,
          speed: Math.min(280, 170 + stack.length * 10),
        };
      }

      const desiredShift = Math.max(0, (stack.length - 5) * blockH);
      cameraShift += (desiredShift - cameraShift) * Math.min(1, dt * 8);

      const built = stack.length - 1;
      g.callbacks.onHudUpdate({
        score: built,
        target: targetFloors,
        progressLabel: `${built}/${targetFloors}`,
        hp: 1,
        maxHp: 1,
      });
    },
    render(c, g) {
      c.save();
      c.translate(0, cameraShift);
      for (const b of stack) {
        c.fillStyle = b.color;
        c.beginPath();
        c.roundRect(b.x, b.y, b.w, blockH - 2, 6);
        c.fill();
        c.fillStyle = 'rgba(255, 250, 240, 0.28)';
        c.fillRect(b.x + 3, b.y + 2, Math.max(0, b.w - 6), 5);
      }
      for (const ct of cuts) {
        c.save();
        c.translate(ct.x + ct.w / 2, ct.y + (blockH - 2) / 2);
        c.rotate(ct.rot);
        c.fillStyle = ct.color;
        c.globalAlpha = 0.78;
        c.beginPath();
        c.roundRect(-ct.w / 2, -(blockH - 2) / 2, ct.w, blockH - 2, 5);
        c.fill();
        c.restore();
        c.globalAlpha = 1;
      }

      const top = stack[stack.length - 1];
      const currY = top.y - blockH;
      const color = warmPalette[stack.length % warmPalette.length];
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(curr.x, currY, curr.w, blockH - 2, 6);
      c.fill();
      c.fillStyle = 'rgba(255, 250, 240, 0.28)';
      c.fillRect(curr.x + 3, currY + 2, Math.max(0, curr.w - 6), 5);
      drawPlayerAvatarOnCanvas(c, curr.x + curr.w / 2, currY - 18, 16, g.profile);
      c.restore();
    },
  };
}

// 15. FLAPPY ROCKET (warm sunset clouds & brass pillars)
export function createFlappyRocketGame(ctx: MiniGameContext): MiniGameInstance {
  const targetGates = 10;
  let passedGates = 0;
  const px = 115;
  let py = ctx.height * 0.48;
  let vy = 0;
  let lives = 4;
  let invuln = 0;
  let elapsed = 0;
  let done = false;

  interface Gate {
    x: number;
    gapY: number;
    gapH: number;
    passed: boolean;
  }
  const gates: Gate[] = [];
  for (let i = 0; i < 4; i++) {
    gates.push({
      x: ctx.width + 130 + i * 235,
      gapY: 140 + Math.random() * (ctx.height - 280),
      gapH: 158,
      passed: false,
    });
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);

      if (isActionPressed(input)) {
        vy = -330;
        sfx.jump();
        g.particles.burst(px - 14, py + 8, '#fbbf24', 7, 120, 3);
      }
      vy += 830 * dt;
      py += vy * dt;

      if (py < 24) {
        py = 24;
        vy = 0;
      }
      if (py > g.height - 24) {
        py = g.height - 24;
        vy = -240;
      }

      for (const gt of gates) {
        gt.x -= 170 * dt;
        if (!gt.passed && gt.x < px) {
          gt.passed = true;
          passedGates++;
          sfx.pickup();
        }
        if (gt.x < -60) {
          const maxX = gates.reduce((m, x) => Math.max(m, x.x), g.width);
          gt.x = maxX + 235;
          gt.gapY = 135 + Math.random() * (ctx.height - 270);
          gt.passed = false;
        }

        if (invuln <= 0 && Math.abs(px - gt.x) < 25) {
          if (
            py - 13 < gt.gapY - gt.gapH / 2 ||
            py + 13 > gt.gapY + gt.gapH / 2
          ) {
            lives--;
            invuln = 1.1;
            sfx.hit();
            g.shake.add(0.45);
            g.particles.burst(px, py, '#fb7185', 14);
          }
        }
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(
          passedGates * 100,
          'Столкновение с энергетической колонной'
        );
        return;
      }
      if (passedGates >= targetGates) {
        done = true;
        g.callbacks.onWin(targetGates * 120 + lives * 100);
        return;
      }

      g.callbacks.onHudUpdate({
        score: passedGates,
        target: targetGates,
        progressLabel: `${passedGates}/${targetGates}`,
        hp: lives,
        maxHp: 4,
      });
    },
    render(c, g) {
      // Soft sunset glow & clouds
      c.fillStyle = 'rgba(253, 186, 116, 0.14)';
      for (let i = 0; i < 4; i++) {
        const cx = ((g.width + 120 - ((elapsed * 28 + i * 130) % (g.width + 160))));
        const cy = 95 + i * 115;
        c.beginPath();
        c.ellipse(cx, cy, 48, 18, 0, 0, Math.PI * 2);
        c.ellipse(cx - 22, cy + 4, 28, 13, 0, 0, Math.PI * 2);
        c.fill();
      }

      for (const gt of gates) {
        const topH = gt.gapY - gt.gapH / 2;
        const botY = gt.gapY + gt.gapH / 2;
        c.fillStyle = '#9a3412';
        c.beginPath();
        c.roundRect(gt.x - 18, -6, 36, topH + 6, 8);
        c.roundRect(gt.x - 18, botY, 36, g.height - botY + 6, 8);
        c.fill();

        c.fillStyle = '#fb923c';
        c.fillRect(gt.x - 11, -6, 7, Math.max(0, topH));
        c.fillRect(gt.x - 11, botY, 7, Math.max(0, g.height - botY));

        c.fillStyle = '#fbbf24';
        c.beginPath();
        c.roundRect(gt.x - 22, topH - 12, 44, 14, 6);
        c.roundRect(gt.x - 22, botY - 2, 44, 14, 6);
        c.fill();
      }

      drawPlayerAvatarOnCanvas(c, px, py, 19, g.profile, {
        rotation: Math.max(-0.42, Math.min(0.42, vy * 0.0012)),
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });
    },
  };
}
