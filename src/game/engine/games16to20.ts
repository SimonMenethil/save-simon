import { sfx } from '../../utils/audio';
import {
  drawCharacterAvatarOnCanvas,
  drawPlayerAvatarOnCanvas,
} from '../../utils/avatarRenderer';
import {
  drawCuteCheeseWedge,
  drawCuteCoffeeCup,
  drawCuteGamepad,
  drawHeartShape,
  drawStarShape,
} from './art';
import {
  circleRectIntersect,
  getMoveAxis,
  isActionPressed,
  normalizeAngle,
  pointToSegmentDist,
  rayRectIntersect,
  resolveCircleRect,
  shortestAngleDiff,
} from './helpers';
import { MiniGameContext, MiniGameInstance } from './types';

// 16. GRAVITY GUY (warm rosewood corridor & golden rails)
export function createGravityGuyGame(ctx: MiniGameContext): MiniGameInstance {
  const targetDist = 650;
  const floorY = ctx.height - 64;
  const ceilY = 64;
  const px = 115;
  let py = floorY - 18;
  let vy = 0;
  let gravDir = 1;
  let dist = 0;
  let lives = 4;
  let invuln = 0;
  let done = false;

  interface Hazard {
    x: number;
    onCeiling: boolean;
    kind: 'spike' | 'gap';
  }
  const hazards: Hazard[] = [];
  let cursor = 520;
  while (cursor < targetDist * 4 + 400) {
    hazards.push({
      x: cursor,
      onCeiling: Math.random() < 0.5,
      kind: Math.random() < 0.7 ? 'spike' : 'gap',
    });
    cursor += 255 + Math.random() * 110;
  }

  return {
    update(dt, input, g) {
      if (done) return;
      invuln = Math.max(0, invuln - dt);
      dist += 74 * dt;

      if (isActionPressed(input)) {
        gravDir *= -1;
        sfx.jump();
        g.particles.burst(px, py, '#fbbf24', 8, 120, 3);
      }

      vy += gravDir * 1720 * dt;
      py += vy * dt;

      const worldX = dist * 4;
      const overFloorGap = hazards.some(
        (h) => !h.onCeiling && h.kind === 'gap' && Math.abs(h.x - worldX) < 32
      );
      const overCeilGap = hazards.some(
        (h) => h.onCeiling && h.kind === 'gap' && Math.abs(h.x - worldX) < 32
      );

      if (gravDir > 0 && !overFloorGap && py >= floorY - 18) {
        py = floorY - 18;
        vy = 0;
      } else if (gravDir < 0 && !overCeilGap && py <= ceilY + 18) {
        py = ceilY + 18;
        vy = 0;
      }

      if (py < 0 || py > g.height) {
        lives--;
        sfx.hit();
        g.shake.add(0.45);
        py = g.height / 2;
        vy = 0;
        invuln = 1.1;
      }

      if (invuln <= 0) {
        for (const h of hazards) {
          if (h.kind !== 'spike') continue;
          const sx = px + (h.x - worldX);
          const sy = h.onCeiling ? ceilY + 12 : floorY - 12;
          if (Math.hypot(sx - px, sy - py) < 21) {
            lives--;
            invuln = 1.1;
            sfx.hit();
            g.shake.add(0.45);
            g.particles.burst(px, py, '#fb7185', 14);
            break;
          }
        }
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(
          Math.round(dist),
          `Сбой гравитации на ${Math.round(dist)} м`
        );
        return;
      }
      if (dist >= targetDist) {
        done = true;
        g.callbacks.onWin(targetDist + lives * 100);
        return;
      }

      g.callbacks.onHudUpdate({
        score: Math.round(dist),
        target: targetDist,
        progressLabel: `${Math.round(dist)}/${targetDist} м`,
        hp: lives,
        maxHp: 4,
      });
    },
    render(c, g) {
      const worldX = dist * 4;
      // Warm golden fireflies drifting across corridor
      c.fillStyle = 'rgba(253, 224, 71, 0.34)';
      for (let i = 0; i < 16; i++) {
        const sx = (((i * 89 - worldX * 0.25) % g.width) + g.width) % g.width;
        const sy = ceilY + 28 + ((i * 53) % (floorY - ceilY - 56));
        c.beginPath();
        c.arc(sx, sy, 2, 0, Math.PI * 2);
        c.fill();
      }

      c.fillStyle = '#3a222b';
      c.fillRect(0, 0, g.width, ceilY);
      c.fillRect(0, floorY, g.width, g.height - floorY);
      c.strokeStyle = '#f59e0b';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(0, ceilY);
      c.lineTo(g.width, ceilY);
      c.moveTo(0, floorY);
      c.lineTo(g.width, floorY);
      c.stroke();

      for (const h of hazards) {
        const sx = px + (h.x - worldX);
        if (sx < -60 || sx > g.width + 60) continue;
        if (h.kind === 'gap') {
          c.fillStyle = '#1b1016';
          if (h.onCeiling) c.fillRect(sx - 34, 0, 68, ceilY + 3);
          else c.fillRect(sx - 34, floorY - 3, 68, g.height - floorY + 5);
        } else {
          c.fillStyle = '#fb7185';
          c.beginPath();
          if (h.onCeiling) {
            c.moveTo(sx - 12, ceilY);
            c.lineTo(sx, ceilY + 24);
            c.lineTo(sx + 12, ceilY);
          } else {
            c.moveTo(sx - 12, floorY);
            c.lineTo(sx, floorY - 24);
            c.lineTo(sx + 12, floorY);
          }
          c.closePath();
          c.fill();
        }
      }

      drawPlayerAvatarOnCanvas(c, px, py, 18, g.profile, {
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });
    },
  };
}

// 17. SPACE IMPACT / GALAGA (warm amber-rose nebula, twin gold blaster & fighter weave)
export function createSpaceGalagaGame(ctx: MiniGameContext): MiniGameInstance {
  const targetKills = 18;
  let kills = 0;
  let px = ctx.width / 2;
  const py = ctx.height - 62;
  let lives = 4;
  let invuln = 0;
  let fireCd = 0;
  let spawnTimer = 0.35;
  let elapsed = 0;
  let done = false;

  interface Bullet {
    x: number;
    y: number;
    vy: number;
    enemy?: boolean;
  }
  interface EnemyShip {
    x: number;
    y: number;
    vx: number;
    vy: number;
    hp: number;
    shootTimer: number;
    phase: number;
  }
  const bullets: Bullet[] = [];
  const enemies: EnemyShip[] = [];

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);

      const move = getMoveAxis(input);
      if (Math.abs(move.x) > 0.05) {
        px += move.x * 360 * dt;
      } else if (input.pointerDown) {
        px += (input.pointerX - px) * Math.min(1, dt * 16);
      }
      px = Math.max(26, Math.min(g.width - 26, px));

      fireCd -= dt;
      if (fireCd <= 0) {
        fireCd = 0.16;
        bullets.push({ x: px, y: py - 24, vy: -600 });
      }

      spawnTimer -= dt;
      if (spawnTimer <= 0 && enemies.length < 6) {
        spawnTimer = 0.85;
        enemies.push({
          x: 40 + Math.random() * (g.width - 80),
          y: -24,
          vx: (Math.random() - 0.5) * 90,
          vy: 66 + Math.random() * 42,
          hp: Math.random() < 0.25 ? 2 : 1,
          shootTimer: 1.7 + Math.random() * 1.1,
          phase: Math.random() * Math.PI * 2,
        });
      }

      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        e.x += (e.vx + Math.sin(elapsed * 2.5 + e.phase) * 32) * dt;
        e.y += e.vy * dt;
        if (e.x < 24) {
          e.x = 24;
          e.vx = Math.abs(e.vx);
        } else if (e.x > g.width - 24) {
          e.x = g.width - 24;
          e.vx = -Math.abs(e.vx);
        }
        e.shootTimer -= dt;
        if (e.shootTimer <= 0) {
          e.shootTimer = 2.4;
          bullets.push({ x: e.x, y: e.y + 16, vy: 210, enemy: true });
        }

        if (invuln <= 0 && Math.hypot(e.x - px, e.y - py) < 28) {
          lives--;
          invuln = 1.1;
          enemies.splice(i, 1);
          sfx.hit();
          g.shake.add(0.45);
          continue;
        }
        if (e.y > g.height + 30) enemies.splice(i, 1);
      }

      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.y += b.vy * dt;
        if (b.y < -20 || b.y > g.height + 20) {
          bullets.splice(i, 1);
          continue;
        }
        if (b.enemy) {
          if (invuln <= 0 && Math.hypot(b.x - px, b.y - py) < 18) {
            lives--;
            invuln = 1.1;
            bullets.splice(i, 1);
            sfx.hit();
            g.shake.add(0.42);
          }
        } else {
          for (let j = enemies.length - 1; j >= 0; j--) {
            const e = enemies[j];
            if (Math.hypot(b.x - e.x, b.y - e.y) < 24) {
              e.hp--;
              bullets.splice(i, 1);
              if (e.hp <= 0) {
                kills++;
                sfx.pickup();
                g.particles.burst(e.x, e.y, '#fbbf24', 14);
                enemies.splice(j, 1);
              }
              break;
            }
          }
        }
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(kills * 50, 'Корабль уничтожен армадой');
        return;
      }
      if (kills >= targetKills) {
        done = true;
        g.callbacks.onWin(kills * 70 + lives * 120);
        return;
      }

      g.callbacks.onHudUpdate({
        score: kills,
        target: targetKills,
        progressLabel: `${kills}/${targetKills}`,
        hp: lives,
        maxHp: 4,
      });
    },
    render(c, g) {
      // Warm amber nebula backdrop & stars
      const neb = c.createRadialGradient(
        g.width * 0.5,
        g.height * 0.35,
        20,
        g.width * 0.5,
        g.height * 0.35,
        g.width * 0.85
      );
      neb.addColorStop(0, 'rgba(217, 119, 6, 0.16)');
      neb.addColorStop(1, 'transparent');
      c.fillStyle = neb;
      c.fillRect(0, 0, g.width, g.height);

      for (let i = 0; i < 22; i++) {
        const sx = (i * 73) % g.width;
        const sy = ((i * 97 + elapsed * 45) % g.height + g.height) % g.height;
        c.fillStyle = i % 3 === 0 ? 'rgba(253, 224, 71, 0.45)' : 'rgba(254, 215, 170, 0.32)';
        c.beginPath();
        c.arc(sx, sy, (i % 2) + 1, 0, Math.PI * 2);
        c.fill();
      }

      // Cute warm saucer enemies
      for (const e of enemies) {
        c.fillStyle = e.hp > 1 ? '#fbbf24' : '#fb7185';
        c.beginPath();
        c.ellipse(e.x, e.y, 20, 10, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#fef3c7';
        c.beginPath();
        c.arc(e.x, e.y - 5, 9, Math.PI, 0);
        c.fill();
      }

      for (const b of bullets) {
        c.fillStyle = b.enemy ? '#fb7185' : '#fbbf24';
        c.beginPath();
        c.roundRect(b.x - 3, b.y - 8, 6, 16, 3);
        c.fill();
      }

      // Warm thruster flame
      const flameH = 9 + Math.sin(elapsed * 32) * 3;
      c.fillStyle = '#fb923c';
      c.beginPath();
      c.moveTo(px - 7, py + 18);
      c.lineTo(px, py + 18 + flameH);
      c.lineTo(px + 7, py + 18);
      c.closePath();
      c.fill();

      // Player Starfighter Wings in warm amber-bronze
      c.fillStyle = '#b45309';
      c.beginPath();
      c.moveTo(px, py - 28);
      c.lineTo(px - 26, py + 18);
      c.lineTo(px + 26, py + 18);
      c.closePath();
      c.fill();
      c.strokeStyle = '#fcd34d';
      c.lineWidth = 2;
      c.stroke();

      drawPlayerAvatarOnCanvas(c, px, py + 2, 16, g.profile, {
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });
    },
  };
}

// 18. POP THE LOCK (brushed warm brass/gold lock + soft unlock pulse)
export function createPopTheLockGame(ctx: MiniGameContext): MiniGameInstance {
  const targetLocks = 9;
  let unlocked = 0;
  let pointerAngle = -Math.PI / 2;
  let targetAngle = Math.PI / 4;
  let dir = 1;
  let speed = 1.9;
  let zoneWidth = 0.58;
  let lives = 4;
  let pulse = 0;
  let done = false;
  const cx = ctx.width / 2;
  const cy = ctx.height * 0.52;
  const ringR = Math.min(ctx.width, ctx.height) * 0.28;

  function placeNewTarget() {
    targetAngle = normalizeAngle(
      pointerAngle + dir * (1.35 + Math.random() * 2.3)
    );
  }

  return {
    update(dt, input, g) {
      if (done) return;
      pulse = Math.max(0, pulse - dt * 3.5);
      pointerAngle = normalizeAngle(pointerAngle + dir * speed * dt);

      if (isActionPressed(input)) {
        const diff = shortestAngleDiff(pointerAngle, targetAngle);
        if (diff <= zoneWidth * 0.72) {
          unlocked++;
          pulse = 1;
          dir *= -1;
          speed = Math.min(3.4, 1.9 + unlocked * 0.16);
          zoneWidth = Math.max(0.38, 0.58 - unlocked * 0.02);
          sfx.runeSuccess();
          g.shake.add(0.18);
          const tx = cx + Math.cos(targetAngle) * ringR;
          const ty = cy + Math.sin(targetAngle) * ringR;
          g.particles.burst(tx, ty, '#fbbf24', 14);
          if (unlocked >= targetLocks) {
            done = true;
            g.callbacks.onWin(targetLocks * 120 + lives * 100);
            return;
          }
          placeNewTarget();
        } else {
          lives--;
          sfx.error();
          g.shake.add(0.45);
          if (lives <= 0) {
            done = true;
            g.callbacks.onLose(unlocked * 100, 'Отмычка сломалась');
            return;
          }
        }
      }

      g.callbacks.onHudUpdate({
        score: unlocked,
        target: targetLocks,
        progressLabel: `${unlocked}/${targetLocks}`,
        hp: lives,
        maxHp: 4,
      });
    },
    render(c, g) {
      // Shackle
      c.strokeStyle = '#d6b48c';
      c.lineWidth = 18;
      c.beginPath();
      c.arc(cx, cy - ringR * 0.72, ringR * 0.48, Math.PI, 0);
      c.stroke();

      if (pulse > 0) {
        c.strokeStyle = `rgba(251, 191, 36, ${(pulse * 0.45).toFixed(2)})`;
        c.lineWidth = 8;
        c.beginPath();
        c.arc(cx, cy, ringR + (1 - pulse) * 24, 0, Math.PI * 2);
        c.stroke();
      }

      // Warm cocoa-bronze lock ring
      c.strokeStyle = '#382428';
      c.lineWidth = 28;
      c.beginPath();
      c.arc(cx, cy, ringR, 0, Math.PI * 2);
      c.stroke();

      // Golden target zone
      c.strokeStyle = '#fbbf24';
      c.lineWidth = 24;
      c.beginPath();
      c.arc(
        cx,
        cy,
        ringR,
        targetAngle - zoneWidth / 2,
        targetAngle + zoneWidth / 2
      );
      c.stroke();

      const tx = cx + Math.cos(targetAngle) * ringR;
      const ty = cy + Math.sin(targetAngle) * ringR;
      drawStarShape(c, tx, ty, 10, '#fef08a');

      const nx = cx + Math.cos(pointerAngle) * ringR;
      const ny = cy + Math.sin(pointerAngle) * ringR;
      c.strokeStyle = '#fb7185';
      c.lineWidth = 7;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(
        cx + Math.cos(pointerAngle) * (ringR - 22),
        cy + Math.sin(pointerAngle) * (ringR - 22)
      );
      c.lineTo(
        cx + Math.cos(pointerAngle) * (ringR + 22),
        cy + Math.sin(pointerAngle) * (ringR + 22)
      );
      c.stroke();

      drawPlayerAvatarOnCanvas(c, cx, cy, 34, g.profile);
      c.fillStyle = '#fffbeb';
      c.font = 'bold 13px Manrope, sans-serif';
      c.textAlign = 'center';
      c.fillText(`${targetLocks - unlocked}`, nx, ny - 24);
    },
  };
}

// 19. SUBWAY SURFERS (warm cobblestone 3-lane boulevard + jump shadow)
export function createSubwayRunnerGame(ctx: MiniGameContext): MiniGameInstance {
  const targetDist = 650;
  let dist = 0;
  let lane = 1;
  let visualX = ctx.width / 2;
  let jumpZ = 0;
  let jumpVz = 0;
  let lives = 4;
  let invuln = 0;
  let spawnTimer = 0.75;
  let done = false;

  const laneX = (l: number) => ctx.width * (0.24 + l * 0.26);

  interface Obstacle {
    lane: number;
    z: number;
    jumpable: boolean;
  }
  const obs: Obstacle[] = [];

  return {
    update(dt, input, g) {
      if (done) return;
      invuln = Math.max(0, invuln - dt);
      dist += 74 * dt;

      if (
        input.justPressedKeys.has('ArrowLeft') ||
        input.justPressedKeys.has('KeyA') ||
        input.swipeDir === 'left'
      ) {
        lane = Math.max(0, lane - 1);
        sfx.knock();
      }
      if (
        input.justPressedKeys.has('ArrowRight') ||
        input.justPressedKeys.has('KeyD') ||
        input.swipeDir === 'right'
      ) {
        lane = Math.min(2, lane + 1);
        sfx.knock();
      }
      if (
        jumpZ === 0 &&
        (isActionPressed(input) || input.swipeDir === 'up')
      ) {
        jumpVz = 525;
        sfx.jump();
      }

      if (jumpZ > 0 || jumpVz > 0) {
        jumpZ += jumpVz * dt;
        jumpVz -= 1300 * dt;
        if (jumpZ <= 0) {
          jumpZ = 0;
          jumpVz = 0;
        }
      }

      visualX += (laneX(lane) - visualX) * Math.min(1, dt * 18);

      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnTimer = 0.88;
        const l1 = Math.floor(Math.random() * 3);
        obs.push({ lane: l1, z: 0.05, jumpable: Math.random() < 0.55 });
        if (Math.random() < 0.35) {
          const l2 = (l1 + 1 + Math.floor(Math.random() * 2)) % 3;
          obs.push({ lane: l2, z: 0.05, jumpable: true });
        }
      }

      for (let i = obs.length - 1; i >= 0; i--) {
        const o = obs[i];
        o.z += 0.54 * dt;
        if (o.z >= 0.89 && o.z <= 0.97 && o.lane === lane) {
          if (o.jumpable && jumpZ > 30) {
            // jumped safely over low wooden crate
          } else if (invuln <= 0) {
            lives--;
            invuln = 1.1;
            sfx.hit();
            g.shake.add(0.5);
            g.particles.burst(visualX, g.height - 90, '#fb7185', 14);
            obs.splice(i, 1);
            continue;
          }
        }
        if (o.z > 1.08) obs.splice(i, 1);
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(
          Math.round(dist),
          `Столкновение на ${Math.round(dist)} м`
        );
        return;
      }
      if (dist >= targetDist) {
        done = true;
        g.callbacks.onWin(targetDist + lives * 120);
        return;
      }

      g.callbacks.onHudUpdate({
        score: Math.round(dist),
        target: targetDist,
        progressLabel: `${Math.round(dist)}/${targetDist} м`,
        hp: lives,
        maxHp: 4,
      });
    },
    render(c, g) {
      const horizonY = 90;
      const bottomY = g.height - 20;

      // Warm lantern sky glow
      const glow = c.createRadialGradient(g.width / 2, horizonY, 10, g.width / 2, horizonY, 210);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.24)');
      glow.addColorStop(1, 'transparent');
      c.fillStyle = glow;
      c.fillRect(0, 0, g.width, g.height);

      for (let l = 0; l < 3; l++) {
        const bx = laneX(l);
        const tx = g.width / 2 + (l - 1) * 44;
        c.strokeStyle = 'rgba(251, 191, 36, 0.34)';
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(tx, horizonY);
        c.lineTo(bx, bottomY);
        c.stroke();
      }

      const sorted = [...obs].sort((a, b) => a.z - b.z);
      for (const o of sorted) {
        const y = horizonY + (bottomY - 50 - horizonY) * o.z;
        const tx = g.width / 2 + (o.lane - 1) * 44;
        const bx = laneX(o.lane);
        const x = tx + (bx - tx) * o.z;
        const scale = 0.25 + o.z * 0.85;
        const w = 54 * scale;
        const h = (o.jumpable ? 24 : 52) * scale;
        c.fillStyle = o.jumpable ? '#f59e0b' : '#fb7185';
        c.beginPath();
        c.roundRect(x - w / 2, y - h, w, h, 7);
        c.fill();
        c.fillStyle = 'rgba(255, 250, 240, 0.22)';
        c.fillRect(x - w / 2 + 3, y - h + 2, Math.max(0, w - 6), 4 * scale);
      }

      // Ground shadow under jumper
      const groundY = g.height - 86;
      const shadowScale = Math.max(0.45, 1 - jumpZ / 160);
      c.fillStyle = 'rgba(28, 16, 20, 0.42)';
      c.beginPath();
      c.ellipse(visualX, groundY + 18, 20 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
      c.fill();

      const py = groundY - jumpZ;
      drawPlayerAvatarOnCanvas(c, visualX, py, 22, g.profile, {
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });
    },
  };
}

// 20. FINAL BOSS: SUMO BOSS MOUSE (LONGER 3-PHASE DUEL: SHIKO STOMP WAVES, THROWN JUNK, EYE LASERS + COVER WALLS) & SIMON FINALE
export function createFinalBossGame(ctx: MiniGameContext): MiniGameInstance {
  const bossMaxHp = 150;
  let bossHp = 150;
  let phase: 1 | 2 | 3 | 4 = 1;
  const maxLives = 6;
  let lives = 6;
  let invuln = 0;
  let bossHitFlash = 0;
  let elapsed = 0;
  let done = false;

  const playerR = 20;
  let px = ctx.width / 2;
  let py = ctx.height * 0.78;
  let reflectShieldTimer = 0;
  let reflectCooldown = 0;

  let bx = ctx.width / 2;
  let by = 160;
  let bossDir = 1;
  let walkCycle = 0;
  let stompJumpY = 0;
  let stompLegSide: -1 | 1 = 1;
  let bossSquashX = 1;
  let bossSquashY = 1;

  type BossAction =
    | 'patrol'
    | 'throw_windup'
    | 'stomp_windup'
    | 'stomp_slam'
    | 'laser_prepare'
    | 'laser_fire'
    | 'laser_recover';

  let bossAction: BossAction = 'patrol';
  let actionTimer = 1.25;
  let cycleStep = 0; // Choreographs: throw -> stomp -> throw -> laser(walls) -> repeat
  let queuedSecondWave = false;
  let secondWaveTimer = 0;
  let laserWallVariant = 0;
  let laserSweepTime = 0;
  let pendingThrowKind: 'coffee' | 'brawl' | 'cheese' | 'gamepad' = 'coffee';

  let finaleTimer = 0;
  let fireworkCd = 0;
  const bossFlyVx = 340;
  let bossFlyVy = -420;
  let bossSpin = 0;
  let bossScale = 1;

  let simonX = ctx.width / 2;
  let simonY = 38;

  interface BarShard {
    x: number;
    y: number;
    vx: number;
    vy: number;
    rot: number;
    vrot: number;
    len: number;
  }
  const cageShards: BarShard[] = [];

  interface HeartParticle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    size: number;
    color: string;
  }
  const hearts: HeartParticle[] = [];

  type ThrownKind = 'coffee' | 'brawl' | 'cheese' | 'gamepad' | 'reflected';
  interface Projectile {
    x: number;
    y: number;
    vx: number;
    vy: number;
    kind: ThrownKind;
    r: number;
    rot: number;
    vrot: number;
  }
  interface ShockwaveRing {
    cx: number;
    cy: number;
    r: number;
    maxR: number;
    speed: number;
    hitPlayer: boolean;
  }
  interface CoverWall {
    x: number;
    y: number;
    w: number;
    h: number;
    rise: number; // 0..1
    retracting: boolean;
    hitGlow: number;
  }
  interface ActiveBeam {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }

  const projectiles: Projectile[] = [];
  const shockwaves: ShockwaveRing[] = [];
  const coverWalls: CoverWall[] = [];
  let activeBeams: ActiveBeam[] = [];

  const throwCycle: Array<'coffee' | 'brawl' | 'cheese' | 'gamepad'> = [
    'coffee',
    'cheese',
    'brawl',
    'gamepad',
  ];
  let throwIdx = 0;

  let gCtx = ctx;
  function spawnHeartFirework(x: number, y: number) {
    sfx.firework();
    const palette = ['#fb7185', '#f43f5e', '#fbbf24', '#ec4899', '#f472b6'];
    gCtx.particles.burst(x, y, '#fbbf24', 14, 210, 4);
    gCtx.particles.burst(x, y, '#fb7185', 12, 180, 4);
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10 + (Math.random() - 0.5) * 0.3;
      const spd = 70 + Math.random() * 140;
      hearts.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        life: 1.3 + Math.random() * 0.6,
        maxLife: 1.9,
        size: 15 + Math.random() * 9,
        color: palette[i % palette.length],
      });
    }
  }

  function spawnCoverWalls(g: MiniGameContext) {
    coverWalls.length = 0;
    const variant = laserWallVariant % 2;
    laserWallVariant++;

    if (variant === 0) {
      coverWalls.push(
        { x: 36, y: 332, w: 96, h: 26, rise: 0.05, retracting: false, hitGlow: 0 },
        { x: 162, y: 300, w: 96, h: 26, rise: 0.05, retracting: false, hitGlow: 0 },
        { x: 288, y: 332, w: 96, h: 26, rise: 0.05, retracting: false, hitGlow: 0 }
      );
    } else {
      coverWalls.push(
        { x: 52, y: 318, w: 122, h: 26, rise: 0.05, retracting: false, hitGlow: 0 },
        { x: 246, y: 318, w: 122, h: 26, rise: 0.05, retracting: false, hitGlow: 0 }
      );
    }

    for (const w of coverWalls) {
      g.particles.burst(w.x + w.w / 2, w.y + w.h / 2, '#d6d3d1', 10, 110, 4);
    }
    sfx.knock();
  }

  function getEyePositions() {
    const drawY = by + stompJumpY;
    return {
      left: { x: bx - 10, y: drawY - 43 },
      right: { x: bx + 10, y: drawY - 43 },
    };
  }

  function computeLaserBeam(
    ox: number,
    oy: number,
    angle: number,
    maxLen: number
  ): { x2: number; y2: number; hitWall: CoverWall | null } {
    const tx = ox + Math.cos(angle) * maxLen;
    const ty = oy + Math.sin(angle) * maxLen;
    let bestT = 1;
    let hitWall: CoverWall | null = null;

    for (const w of coverWalls) {
      if (w.rise < 0.35) continue;
      const t = rayRectIntersect(ox, oy, tx, ty, w.x, w.y, w.w, w.h);
      if (t !== null && t < bestT) {
        bestT = t;
        hitWall = w;
      }
    }

    return {
      x2: ox + (tx - ox) * bestT,
      y2: oy + (ty - oy) * bestT,
      hitWall,
    };
  }

  function triggerStompShockwave(g: MiniGameContext) {
    bossSquashX = 1.26;
    bossSquashY = 0.74;
    stompJumpY = 0;
    sfx.hit();
    g.shake.add(0.45);
    g.particles.burst(bx - 24, by + 44, '#fde68a', 10, 140, 4);
    g.particles.burst(bx + 24, by + 44, '#fbbf24', 10, 140, 4);
    shockwaves.push({
      cx: bx,
      cy: by + 40,
      r: 32,
      maxR: g.height + 60,
      speed: phase === 1 ? 182 : phase === 2 ? 205 : 228,
      hitPlayer: false,
    });
  }

  function startFinale(g: MiniGameContext) {
    phase = 4;
    projectiles.length = 0;
    shockwaves.length = 0;
    coverWalls.length = 0;
    activeBeams = [];
    finaleTimer = 0;
    sfx.comicFlyOff();
    sfx.cageShatter();
    g.shake.add(0.55);

    const cageX = g.width / 2;
    const cageY = 38;
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? -1 : 1;
      cageShards.push({
        x: cageX + (i - 2.5) * 12,
        y: cageY,
        vx: side * (110 + Math.random() * 160) + (Math.random() - 0.5) * 70,
        vy: -(160 + Math.random() * 190),
        rot: 0,
        vrot: side * (6 + Math.random() * 7),
        len: 38,
      });
    }

    spawnHeartFirework(g.width / 2, g.height * 0.45);
    g.callbacks.onCameoTrigger?.('ally', 'Мышь повержен Симон свободен');
  }

  function drawSumoBossMouse(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    opts?: {
      scaleX?: number;
      scaleY?: number;
      hitFlash?: boolean;
      angry?: boolean;
      enragedPhase?: boolean;
      armRaise?: number;
      footLift?: number;
      stompSide?: -1 | 1;
      eyeCharge?: number;
      firingLasers?: boolean;
      walkPhase?: number;
    }
  ) {
    const sx = opts?.scaleX ?? 1;
    const sy = opts?.scaleY ?? 1;
    const armRaise = opts?.armRaise ?? 0;
    const footLift = opts?.footLift ?? 0;
    const stompSide = opts?.stompSide ?? 1;
    const walk = opts?.walkPhase ?? 0;
    const eyeCharge = opts?.eyeCharge ?? 0;
    const flash = opts?.hitFlash ?? false;
    const angry = opts?.angry ?? false;
    const enraged = opts?.enragedPhase ?? false;

    const skinLight = flash ? '#ffffff' : enraged ? '#f4b59c' : '#f3c6a5';
    const skinMid = flash ? '#fffbeb' : enraged ? '#df8a71' : '#dd9f7a';
    const skinEdge = angry ? '#c2414c' : '#8a523c';

    c.save();
    c.translate(x, y);
    c.scale(sx, sy);

    // Barefoot Sumo Legs & Shiko Stomp Lift
    const walkL = Math.max(0, Math.sin(walk)) * 6;
    const walkR = Math.max(0, -Math.sin(walk)) * 6;
    const liftL = stompSide < 0 ? footLift : 0;
    const liftR = stompSide > 0 ? footLift : 0;

    const drawSumoLeg = (side: -1 | 1, lift: number) => {
      const legX = side * 26 + side * lift * 0.45;
      const legY = 44 - lift;
      c.save();
      c.translate(legX, legY);
      c.rotate(side * -lift * 0.016);
      // Thick sumo thigh & calf
      c.fillStyle = skinMid;
      c.strokeStyle = skinEdge;
      c.lineWidth = 2.2;
      c.beginPath();
      c.ellipse(0, -10, 15, 16, side * 0.14, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Bare sumo foot with subtle toes contour
      c.fillStyle = skinLight;
      c.beginPath();
      c.ellipse(side * 2, 4, 15, 7.5, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    };
    drawSumoLeg(-1, walkL + liftL);
    drawSumoLeg(1, walkR + liftR);

    // Broad muscular sumo torso & big chubby belly (NO mouse tail or giant ears)
    const torsoGrad = c.createRadialGradient(-12, -8, 10, 0, 10, 56);
    torsoGrad.addColorStop(0, skinLight);
    torsoGrad.addColorStop(0.7, skinMid);
    torsoGrad.addColorStop(1, flash ? '#fde68a' : '#ba7b5c');
    c.fillStyle = torsoGrad;
    c.strokeStyle = skinEdge;
    c.lineWidth = 2.6;
    c.beginPath();
    // Pear-shaped sumo silhouette: broad shoulders tapering smoothly to heavy lower belly
    c.moveTo(-36, -24);
    c.bezierCurveTo(-56, -8, -56, 36, -26, 40);
    c.quadraticCurveTo(0, 45, 26, 40);
    c.bezierCurveTo(56, 36, 56, -8, 36, -24);
    c.quadraticCurveTo(0, -30, -36, -24);
    c.closePath();
    c.fill();
    c.stroke();

    // Pectoral & belly crease highlights
    c.strokeStyle = 'rgba(138, 82, 60, 0.36)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(-14, -10, 12, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
    c.beginPath();
    c.arc(14, -10, 12, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();
    // Navel above belt
    c.fillStyle = 'rgba(138, 82, 60, 0.55)';
    c.beginPath();
    c.arc(0, 11, 2.5, 0, Math.PI * 2);
    c.fill();

    // Ceremonial Sumo Mawashi Belt (rich crimson-terracotta + gold rope + sagari cords)
    c.fillStyle = flash ? '#ffffff' : '#b43242';
    c.strokeStyle = '#fbbf24';
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(-45, 16);
    c.quadraticCurveTo(0, 24, 45, 16);
    c.lineTo(40, 34);
    c.quadraticCurveTo(0, 44, -40, 34);
    c.closePath();
    c.fill();
    c.stroke();

    // Central mawashi apron flap
    c.fillStyle = flash ? '#fef3c7' : '#942433';
    c.beginPath();
    c.roundRect(-16, 22, 32, 21, 7);
    c.fill();
    c.stroke();

    // Hanging golden-cream sagari cords swaying horizontally with movement
    const sway = Math.sin(walk * 0.8) * 3;
    for (let sIdx = -2; sIdx <= 2; sIdx++) {
      const sxCord = sIdx * 10;
      c.strokeStyle = sIdx === 0 ? '#fde68a' : '#fef3c7';
      c.lineWidth = 3.2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(sxCord, 24);
      c.quadraticCurveTo(sxCord + sway * 0.5, 34, sxCord + sway, 43);
      c.stroke();
    }

    // Braided sumo waistband knot
    c.fillStyle = '#f59e0b';
    c.strokeStyle = '#78350f';
    c.lineWidth = 1.6;
    c.beginPath();
    c.ellipse(0, 21, 14, 5.5, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Thick bare Sumo Arms & Harite Slap Palms
    const armY = -10 - armRaise * 26;
    const armAng = armRaise * 0.92;
    for (const side of [-1, 1]) {
      c.save();
      c.translate(side * 46, armY);
      c.rotate(side * -armAng);
      // Muscular upper arm
      c.fillStyle = skinMid;
      c.strokeStyle = skinEdge;
      c.lineWidth = 2.2;
      c.beginPath();
      c.ellipse(side * 4, 8, 12, 18, side * -0.18, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      // Open Harite sumo palm
      c.fillStyle = skinLight;
      c.beginPath();
      c.arc(side * 6, 24, 9.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    }

    // Boss Mouse Head portrait anchored firmly on sumo shoulders
    drawCharacterAvatarOnCanvas(c, 0, -40, 27, 'boss_mouse', {
      ringColor: enraged ? '#ef4444' : angry ? '#f97316' : '#f59e0b',
      hitFlash: flash,
      angry,
      hideLabel: true,
    });

    // Glowing eye charge/laser flares aligned with head eye positions (-10,-43) and (+10,-43)
    if (eyeCharge > 0 || opts?.firingLasers) {
      const glowAlpha = opts?.firingLasers ? 1 : Math.min(1, eyeCharge);
      const orbR = opts?.firingLasers ? 6.5 : 3 + glowAlpha * 4.5;
      for (const ex of [-10, 10]) {
        const eg = c.createRadialGradient(ex, -43, 1, ex, -43, orbR * 2.4);
        eg.addColorStop(0, '#fef08a');
        eg.addColorStop(0.45, `rgba(244, 63, 94, ${0.85 * glowAlpha})`);
        eg.addColorStop(1, 'transparent');
        c.fillStyle = eg;
        c.beginPath();
        c.arc(ex, -43, orbR * 2.4, 0, Math.PI * 2);
        c.fill();

        c.fillStyle = '#fffbeb';
        c.beginPath();
        c.arc(ex, -43, orbR * 0.55, 0, Math.PI * 2);
        c.fill();
      }
    }

    c.restore();
  }

  return {
    update(dt, input, g) {
      gCtx = g;
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      bossHitFlash = Math.max(0, bossHitFlash - dt);
      reflectShieldTimer = Math.max(0, reflectShieldTimer - dt);
      reflectCooldown = Math.max(0, reflectCooldown - dt);

      bossSquashX += (1 - bossSquashX) * Math.min(1, dt * 10);
      bossSquashY += (1 - bossSquashY) * Math.min(1, dt * 10);

      if (phase === 4) {
        finaleTimer += dt;

        bx += bossFlyVx * dt;
        by += bossFlyVy * dt;
        bossFlyVy -= 180 * dt;
        bossSpin += 14 * dt;
        bossScale = Math.max(0.25, bossScale - dt * 0.45);
        if (Math.random() < 0.5 && finaleTimer < 1.2) {
          g.particles.spawn(bx, by, -80, 60, '#fde68a', 5, 0.35, 0);
        }

        for (const s of cageShards) {
          s.vy += 680 * dt;
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.rot += s.vrot * dt;
        }

        const meetY = g.height * 0.54;
        const targetGirlX = g.width / 2 - 32;
        const targetSimonX = g.width / 2 + 32;
        px += (targetGirlX - px) * Math.min(1, dt * 3.8);
        py += (meetY - py) * Math.min(1, dt * 3.8);
        simonX += (targetSimonX - simonX) * Math.min(1, dt * 3.8);
        simonY += (meetY - simonY) * Math.min(1, dt * 3.8);

        fireworkCd -= dt;
        if (fireworkCd <= 0) {
          fireworkCd = 0.48;
          spawnHeartFirework(
            70 + Math.random() * (g.width - 140),
            90 + Math.random() * (g.height * 0.55)
          );
        }

        for (let i = hearts.length - 1; i >= 0; i--) {
          const h = hearts[i];
          h.life -= dt;
          if (h.life <= 0) {
            hearts.splice(i, 1);
            continue;
          }
          h.vy += 110 * dt;
          h.x += h.vx * dt;
          h.y += h.vy * dt;
        }

        g.callbacks.onHudUpdate({
          score: bossMaxHp,
          target: bossMaxHp,
          progressLabel: 'Симон спасён',
          hp: lives,
          maxHp: maxLives,
          bossHp: 0,
          bossMaxHp,
          bossPhase: 4,
        });

        if (finaleTimer >= 2.75) {
          done = true;
          g.callbacks.onWin(7500 + lives * 350);
        }
        return;
      }

      // Player movement (WASD/Arrows/D-pad or drag pointer)
      const move = getMoveAxis(input);
      if (Math.hypot(move.x, move.y) > 0.05) {
        px += move.x * 335 * dt;
        py += move.y * 335 * dt;
      } else if (input.pointerDown) {
        const dx = input.pointerX - px;
        const dy = input.pointerY - py;
        const d = Math.hypot(dx, dy);
        if (d > 6) {
          const step = Math.min(d, 345 * dt);
          px += (dx / d) * step;
          py += (dy / d) * step;
        }
      }
      px = Math.max(26, Math.min(g.width - 26, px));
      py = Math.max(235, Math.min(g.height - 28, py));

      // Animate cover walls & resolve player-wall solid pushout
      for (let i = coverWalls.length - 1; i >= 0; i--) {
        const w = coverWalls[i];
        w.hitGlow = Math.max(0, w.hitGlow - dt * 4);
        if (w.retracting) {
          w.rise = Math.max(0, w.rise - dt * 2.4);
          if (w.rise <= 0) {
            coverWalls.splice(i, 1);
            continue;
          }
        } else {
          w.rise = Math.min(1, w.rise + dt * 2.5);
        }
        if (w.rise > 0.35) {
          const res = resolveCircleRect(px, py, playerR, w.x, w.y, w.w, w.h);
          if (res.collided) {
            px = Math.max(26, Math.min(g.width - 26, res.x));
            py = Math.max(235, Math.min(g.height - 28, res.y));
          }
        }
      }

      // Jump / Reflect action
      if (isActionPressed(input) && reflectCooldown <= 0) {
        reflectShieldTimer = 0.58;
        reflectCooldown = 0.22;
        sfx.slice();
      }

      // Queued second stomp wave in Phase 2 & Phase 3
      if (queuedSecondWave) {
        secondWaveTimer -= dt;
        if (secondWaveTimer <= 0) {
          queuedSecondWave = false;
          triggerStompShockwave(g);
        }
      }

      // Boss movement & choreographed attack state machine
      actionTimer -= dt;
      activeBeams = [];

      if (bossAction === 'patrol') {
        const spd = phase === 1 ? 86 : phase === 2 ? 116 : 140;
        bx += bossDir * spd * dt;
        walkCycle += spd * dt * 0.14;
        if (bx < 78) {
          bx = 78;
          bossDir = 1;
        } else if (bx > g.width - 78) {
          bx = g.width - 78;
          bossDir = -1;
        }
        stompJumpY = Math.sin(walkCycle) * 2;

        if (actionTimer <= 0) {
          const slot = cycleStep % 4;
          cycleStep++;
          if (slot === 1) {
            bossAction = 'stomp_windup';
            stompLegSide = stompLegSide === 1 ? -1 : 1;
            actionTimer = phase === 3 ? 0.72 : 0.84;
            sfx.knock();
          } else if (slot === 3) {
            bossAction = 'laser_prepare';
            actionTimer = phase === 3 ? 1.45 : 1.65;
            laserSweepTime = 0;
            spawnCoverWalls(g);
            sfx.laser();
          } else {
            bossAction = 'throw_windup';
            actionTimer = phase === 3 ? 0.34 : 0.4;
            pendingThrowKind = throwCycle[throwIdx % throwCycle.length];
            throwIdx++;
          }
        }
      } else if (bossAction === 'throw_windup') {
        stompJumpY = 0;
        if (actionTimer <= 0) {
          const count =
            phase === 3
              ? pendingThrowKind === 'brawl' || pendingThrowKind === 'coffee'
                ? 3
                : 2
              : phase === 2 && (pendingThrowKind === 'brawl' || pendingThrowKind === 'gamepad')
              ? 2
              : 1;
          const pSpd = phase === 1 ? 182 : phase === 2 ? 208 : 225;
          for (let k = 0; k < count; k++) {
            const ang =
              Math.atan2(py - (by + 12), px - bx) + (k - (count - 1) / 2) * 0.25;
            projectiles.push({
              x: bx + (k - (count - 1) / 2) * 14,
              y: by + 18,
              vx: Math.cos(ang) * pSpd,
              vy: Math.sin(ang) * pSpd,
              kind: pendingThrowKind,
              r: 15,
              rot: 0,
              vrot: (Math.random() < 0.5 ? -1 : 1) * 5.5,
            });
          }
          sfx.throwKnife();
          bossSquashX = 1.15;
          bossSquashY = 0.87;
          bossAction = 'patrol';
          actionTimer = phase === 1 ? 1.05 : phase === 2 ? 0.88 : 0.75;
        }
      } else if (bossAction === 'stomp_windup') {
        const dur = phase === 3 ? 0.72 : 0.84;
        const prog = Math.max(0, Math.min(1, 1 - actionTimer / dur));
        stompJumpY = -Math.sin(prog * Math.PI * 0.65) * 26;
        bossSquashX = 0.92;
        bossSquashY = 1.12;
        if (actionTimer <= 0) {
          triggerStompShockwave(g);
          if (phase >= 2) {
            queuedSecondWave = true;
            secondWaveTimer = phase === 3 ? 0.38 : 0.45;
          }
          bossAction = 'stomp_slam';
          actionTimer = 0.5;
        }
      } else if (bossAction === 'stomp_slam') {
        stompJumpY = 0;
        if (actionTimer <= 0) {
          bossAction = 'patrol';
          actionTimer = phase === 1 ? 1.0 : phase === 2 ? 0.85 : 0.72;
        }
      } else if (bossAction === 'laser_prepare') {
        bx += (g.width / 2 - bx) * Math.min(1, dt * 3.5);
        stompJumpY = 0;
        if (actionTimer <= 0) {
          bossAction = 'laser_fire';
          actionTimer = phase === 3 ? 2.3 : 2.0;
          laserSweepTime = 0;
          sfx.laser();
        }
      } else if (bossAction === 'laser_fire') {
        laserSweepTime += dt;
        const eyes = getEyePositions();
        const sweepAmp = phase === 1 ? 0.52 : phase === 2 ? 0.6 : 0.68;
        const sweepSpeed = phase === 3 ? 2.45 : 2.2;
        const sweepAngle =
          Math.PI * 0.5 + Math.sin(laserSweepTime * sweepSpeed) * sweepAmp;
        const beamSpread = 0.045;

        const leftBeam = computeLaserBeam(
          eyes.left.x,
          eyes.left.y,
          sweepAngle + beamSpread,
          720
        );
        const rightBeam = computeLaserBeam(
          eyes.right.x,
          eyes.right.y,
          sweepAngle - beamSpread,
          720
        );

        activeBeams = [
          { x1: eyes.left.x, y1: eyes.left.y, x2: leftBeam.x2, y2: leftBeam.y2 },
          { x1: eyes.right.x, y1: eyes.right.y, x2: rightBeam.x2, y2: rightBeam.y2 },
        ];

        for (const beamResult of [leftBeam, rightBeam]) {
          if (beamResult.hitWall) {
            beamResult.hitWall.hitGlow = 1;
            if (Math.random() < 0.45) {
              g.particles.spawn(
                beamResult.x2,
                beamResult.y2,
                (Math.random() - 0.5) * 140,
                -40 - Math.random() * 80,
                '#fbbf24',
                4,
                0.26,
                0
              );
            }
          }
        }

        if (invuln <= 0) {
          for (const beam of activeBeams) {
            const dist = pointToSegmentDist(px, py, beam.x1, beam.y1, beam.x2, beam.y2);
            if (dist < 17) {
              lives--;
              invuln = 1.35;
              sfx.hit();
              g.shake.add(0.48);
              g.particles.burst(px, py, '#fb7185', 16);
              break;
            }
          }
        }

        if (actionTimer <= 0) {
          activeBeams = [];
          for (const w of coverWalls) w.retracting = true;
          bossAction = 'laser_recover';
          actionTimer = 0.55;
        }
      } else if (bossAction === 'laser_recover') {
        if (actionTimer <= 0) {
          bossAction = 'patrol';
          actionTimer = phase === 1 ? 0.95 : phase === 2 ? 0.8 : 0.7;
        }
      }

      // Projectiles update (reflects + wall blocking)
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const pr = projectiles[i];
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.rot += pr.vrot * dt;

        if (pr.kind === 'reflected') {
          if (Math.hypot(pr.x - bx, pr.y - by) < 56) {
            bossHp = Math.max(0, bossHp - 10);
            bossHitFlash = 0.16;
            bossSquashX = 1.2;
            bossSquashY = 0.82;
            sfx.hit();
            g.shake.add(0.42);
            g.hitstop(0.035);
            g.particles.burst(bx, by, '#fbbf24', 18);
            projectiles.splice(i, 1);

            if (bossHp <= 100 && bossHp > 50 && phase === 1) {
              phase = 2;
              if (lives < maxLives) lives++;
              g.particles.burst(bx, by, '#fde68a', 26);
              g.callbacks.onCameoTrigger?.(
                'enemy',
                'посмотри на эти картинки бравл старс'
              );
            } else if (bossHp <= 50 && bossHp > 0 && phase < 3) {
              phase = 3;
              if (lives < maxLives) lives++;
              g.particles.burst(bx, by, '#fb7185', 30);
              g.callbacks.onCameoTrigger?.(
                'enemy',
                'я кофе досмерти напьюсь'
              );
            }

            if (bossHp <= 0) {
              startFinale(g);
              return;
            }
            continue;
          }
        } else {
          let blockedByWall = false;
          for (const w of coverWalls) {
            if (w.rise > 0.4 && circleRectIntersect(pr.x, pr.y, pr.r * 0.7, w.x, w.y, w.w, w.h)) {
              w.hitGlow = 0.7;
              g.particles.burst(pr.x, pr.y, '#fde68a', 7);
              projectiles.splice(i, 1);
              blockedByWall = true;
              break;
            }
          }
          if (blockedByWall) continue;

          const distToPlayer = Math.hypot(pr.x - px, pr.y - py);
          if (reflectShieldTimer > 0 && distToPlayer < 58) {
            pr.kind = 'reflected';
            const ang = Math.atan2(by - pr.y, bx - pr.x);
            pr.vx = Math.cos(ang) * 540;
            pr.vy = Math.sin(ang) * 540;
            sfx.runeSuccess();
            g.particles.burst(pr.x, pr.y, '#fbbf24', 12);
            continue;
          }
          if (invuln <= 0 && distToPlayer < 22) {
            lives--;
            invuln = 1.15;
            projectiles.splice(i, 1);
            sfx.hit();
            g.shake.add(0.45);
            g.particles.burst(px, py, '#fb7185', 14);
            continue;
          }
        }

        if (
          pr.x < -30 ||
          pr.x > g.width + 30 ||
          pr.y < -30 ||
          pr.y > g.height + 30
        ) {
          projectiles.splice(i, 1);
        }
      }

      // Radial floor stomp shockwaves update
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.r += sw.speed * dt;
        if (!sw.hitPlayer && invuln <= 0 && reflectShieldTimer <= 0) {
          const dist = Math.hypot(px - sw.cx, py - sw.cy);
          if (Math.abs(dist - sw.r) < 11) {
            sw.hitPlayer = true;
            lives--;
            invuln = 1.15;
            sfx.hit();
            g.shake.add(0.42);
            g.particles.burst(px, py, '#fb7185', 12);
          }
        }
        if (sw.r > sw.maxR) shockwaves.splice(i, 1);
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(
          (bossMaxHp - bossHp) * 35,
          `Босс-сумоист устоял Осталось ${bossHp} HP`
        );
        return;
      }

      g.callbacks.onHudUpdate({
        score: bossMaxHp - bossHp,
        target: bossMaxHp,
        progressLabel: `Босс ${Math.round((bossHp / bossMaxHp) * 100)}%`,
        hp: lives,
        maxHp: maxLives,
        bossHp,
        bossMaxHp,
        bossPhase: phase,
      });
    },
    render(c, g) {
      // Warm torchlit crimson-amber sumo hall floor
      const hallGlow = c.createRadialGradient(
        g.width / 2,
        155,
        20,
        g.width / 2,
        155,
        300
      );
      hallGlow.addColorStop(0, 'rgba(245, 158, 11, 0.16)');
      hallGlow.addColorStop(1, 'transparent');
      c.fillStyle = hallGlow;
      c.fillRect(0, 0, g.width, g.height);

      // Sumo Dohyo ring around boss patrol zone
      c.save();
      c.strokeStyle = 'rgba(253, 224, 166, 0.22)';
      c.lineWidth = 5;
      c.beginPath();
      c.ellipse(g.width / 2, 168, 175, 56, 0, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = 'rgba(217, 119, 6, 0.25)';
      c.lineWidth = 2;
      c.setLineDash([10, 8]);
      c.beginPath();
      c.ellipse(g.width / 2, 168, 166, 51, 0, 0, Math.PI * 2);
      c.stroke();
      c.restore();

      // Subtle floor lines for spatial depth
      c.strokeStyle = 'rgba(251, 191, 36, 0.06)';
      c.lineWidth = 1;
      for (let yLine = 240; yLine < g.height; yLine += 56) {
        c.beginPath();
        c.moveTo(14, yLine);
        c.lineTo(g.width - 14, yLine);
        c.stroke();
      }

      if (phase === 4) {
        const glow = c.createRadialGradient(
          g.width / 2,
          g.height * 0.54,
          10,
          g.width / 2,
          g.height * 0.54,
          190
        );
        glow.addColorStop(0, 'rgba(251, 113, 133, 0.35)');
        glow.addColorStop(1, 'transparent');
        c.fillStyle = glow;
        c.fillRect(0, 0, g.width, g.height);

        c.strokeStyle = '#fcd34d';
        c.lineWidth = 4;
        for (const s of cageShards) {
          c.save();
          c.translate(s.x, s.y);
          c.rotate(s.rot);
          c.beginPath();
          c.moveTo(0, -s.len / 2);
          c.lineTo(0, s.len / 2);
          c.stroke();
          c.restore();
        }

        if (bx < g.width + 100 && by > -100) {
          c.save();
          c.translate(bx, by);
          c.rotate(bossSpin);
          c.scale(bossScale, bossScale);
          drawSumoBossMouse(c, 0, 0, { angry: true });
          c.restore();
        }

        const hop = Math.abs(Math.sin(finaleTimer * 10)) * 7;
        drawPlayerAvatarOnCanvas(c, px, py - hop, 24, g.profile);
        drawCharacterAvatarOnCanvas(c, simonX, simonY - hop, 24, 'simon', {
          ringColor: '#fbbf24',
        });

        if (Math.abs(simonX - px) < 90) {
          drawHeartShape(c, (px + simonX) / 2, py - 42 - hop * 0.5, 24, '#fb7185');
        }

        for (const h of hearts) {
          c.globalAlpha = Math.max(0, h.life / h.maxLife);
          drawHeartShape(c, h.x, h.y, h.size, h.color);
        }
        c.globalAlpha = 1;
        return;
      }

      // Simon in warm brass cage at top
      const cageX = g.width / 2;
      const cageY = 38;
      const cageR = 19;
      drawCharacterAvatarOnCanvas(c, cageX, cageY, cageR, 'simon', {
        ringColor: '#fbbf24',
      });
      c.strokeStyle = '#f59e0b';
      c.lineWidth = 2.5;
      c.strokeRect(
        cageX - cageR - 5,
        cageY - cageR - 5,
        (cageR + 5) * 2,
        (cageR + 5) * 2
      );
      for (let b = -2; b <= 2; b++) {
        c.beginPath();
        c.moveTo(cageX + b * (cageR * 0.42), cageY - cageR - 5);
        c.lineTo(cageX + b * (cageR * 0.42), cageY + cageR + 5);
        c.stroke();
      }

      // Expanding floor stomp shockwaves (drawn under actors)
      for (const sw of shockwaves) {
        const fade = Math.max(0.15, 1 - sw.r / sw.maxR);
        c.save();
        c.strokeStyle = `rgba(251, 113, 133, ${0.85 * fade})`;
        c.lineWidth = 8;
        c.beginPath();
        c.arc(sw.cx, sw.cy, sw.r, 0, Math.PI * 2);
        c.stroke();

        c.strokeStyle = `rgba(253, 224, 71, ${0.65 * fade})`;
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(sw.cx, sw.cy, Math.max(4, sw.r - 4), 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }

      // Floor stomp warning ring during Shiko windup
      if (bossAction === 'stomp_windup') {
        const dur = phase === 3 ? 0.72 : 0.84;
        const prog = Math.max(0, Math.min(1, 1 - actionTimer / dur));
        c.save();
        c.strokeStyle = 'rgba(251, 191, 36, 0.85)';
        c.lineWidth = 3;
        c.setLineDash([8, 6]);
        c.beginPath();
        c.arc(bx, by + 40, 28 + prog * 48, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }

      // Boss ground drop shadow
      const shadowScale = Math.max(0.55, 1 + stompJumpY / 45);
      c.fillStyle = 'rgba(0, 0, 0, 0.36)';
      c.beginPath();
      c.ellipse(bx, by + 48, 54 * shadowScale, 14 * shadowScale, 0, 0, Math.PI * 2);
      c.fill();

      // Cover Walls (warm stone battlements rising from floor)
      for (const w of coverWalls) {
        const drawH = w.h * w.rise;
        const drawY = w.y + (w.h - drawH);

        c.fillStyle = 'rgba(0,0,0,0.45)';
        c.beginPath();
        c.roundRect(w.x - 3, w.y + w.h - 4, w.w + 6, 10, 5);
        c.fill();

        const wg = c.createLinearGradient(w.x, drawY, w.x, drawY + drawH);
        wg.addColorStop(0, w.hitGlow > 0.1 ? '#fef08a' : '#785a50');
        wg.addColorStop(0.28, '#4e3832');
        wg.addColorStop(1, '#2b1d1b');
        c.fillStyle = wg;
        c.strokeStyle = w.hitGlow > 0.1 ? '#fbbf24' : '#d6a377';
        c.lineWidth = 2.5;
        c.beginPath();
        c.roundRect(w.x, drawY, w.w, drawH, 7);
        c.fill();
        c.stroke();

        if (w.rise > 0.5) {
          c.strokeStyle = 'rgba(254, 243, 199, 0.2)';
          c.lineWidth = 1.5;
          c.beginPath();
          c.moveTo(w.x + w.w * 0.33, drawY + 4);
          c.lineTo(w.x + w.w * 0.33, drawY + drawH - 4);
          c.moveTo(w.x + w.w * 0.66, drawY + 4);
          c.lineTo(w.x + w.w * 0.66, drawY + drawH - 4);
          c.stroke();
        }

        if (w.hitGlow > 0.05) {
          c.fillStyle = `rgba(251, 191, 36, ${0.42 * w.hitGlow})`;
          c.fillRect(w.x + 2, drawY - 3, w.w - 4, 6);
        }
      }

      // Telegraph cue during laser prepare
      if (bossAction === 'laser_prepare') {
        const prepDur = phase === 3 ? 1.45 : 1.65;
        const chargeProg = Math.max(0, Math.min(1, 1 - actionTimer / prepDur));
        const eyes = getEyePositions();
        c.save();
        c.strokeStyle = `rgba(251, 113, 133, ${0.35 + chargeProg * 0.5})`;
        c.lineWidth = 2;
        c.setLineDash([7, 7]);
        for (const eye of [eyes.left, eyes.right]) {
          const preview = computeLaserBeam(eye.x, eye.y, Math.PI * 0.5, 650);
          c.beginPath();
          c.moveTo(eye.x, eye.y);
          c.lineTo(preview.x2, preview.y2);
          c.stroke();
        }
        c.restore();

        c.fillStyle = 'rgba(254, 243, 199, 0.92)';
        c.font = '800 13px Manrope, sans-serif';
        c.textAlign = 'center';
        c.fillText('ПРЯЧЬСЯ ЗА СТЕНУ', g.width / 2, 272);
      }

      // Draw Sumo Boss Mouse
      const stompDur = phase === 3 ? 0.72 : 0.84;
      const armRaise =
        bossAction === 'stomp_windup'
          ? Math.min(1, Math.max(0, (stompDur - actionTimer) / 0.45))
          : bossAction === 'throw_windup'
          ? 0.7
          : 0;
      const footLift =
        bossAction === 'stomp_windup'
          ? Math.min(1, Math.max(0, (stompDur - actionTimer) / 0.45)) * 22
          : 0;
      const prepDur = phase === 3 ? 1.45 : 1.65;
      const eyeCharge =
        bossAction === 'laser_prepare' ? 1 - actionTimer / prepDur : 0;

      drawSumoBossMouse(c, bx, by + stompJumpY, {
        scaleX: bossSquashX,
        scaleY: bossSquashY,
        hitFlash: bossHitFlash > 0,
        angry: phase >= 2 || bossAction === 'laser_fire',
        enragedPhase: phase === 3,
        armRaise,
        footLift,
        stompSide: stompLegSide,
        eyeCharge,
        firingLasers: bossAction === 'laser_fire',
        walkPhase: walkCycle,
      });

      // Held item preview during throw windup
      if (bossAction === 'throw_windup') {
        const hx = bx + 48;
        const hy = by - 24;
        if (pendingThrowKind === 'coffee') drawCuteCoffeeCup(c, hx, hy, 13, elapsed);
        else if (pendingThrowKind === 'cheese') drawCuteCheeseWedge(c, hx, hy, 13, elapsed * 3);
        else if (pendingThrowKind === 'gamepad') drawCuteGamepad(c, hx, hy, 14, elapsed * 3);
        else drawStarShape(c, hx, hy, 13, '#fb923c', '#3b1518');
      }

      // Active Twin Eye Laser Beams (clipped cleanly by cover walls!)
      for (const beam of activeBeams) {
        c.save();
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(244, 63, 94, 0.45)';
        c.lineWidth = 18;
        c.beginPath();
        c.moveTo(beam.x1, beam.y1);
        c.lineTo(beam.x2, beam.y2);
        c.stroke();
        c.strokeStyle = '#fb7185';
        c.lineWidth = 9;
        c.stroke();
        c.strokeStyle = '#fef9c3';
        c.lineWidth = 3.5;
        c.stroke();

        c.fillStyle = '#fef08a';
        c.beginPath();
        c.arc(beam.x2, beam.y2, 7 + Math.sin(elapsed * 30) * 2, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }

      // Thrown Projectiles ("всякое")
      for (const pr of projectiles) {
        if (pr.kind === 'reflected') {
          c.fillStyle = '#fbbf24';
          c.beginPath();
          c.arc(pr.x, pr.y, pr.r + 2, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = '#fef3c7';
          c.lineWidth = 2;
          c.stroke();
        } else if (pr.kind === 'coffee') {
          drawCuteCoffeeCup(c, pr.x, pr.y, pr.r, elapsed);
        } else if (pr.kind === 'cheese') {
          drawCuteCheeseWedge(c, pr.x, pr.y, pr.r, pr.rot);
        } else if (pr.kind === 'gamepad') {
          drawCuteGamepad(c, pr.x, pr.y, pr.r, pr.rot);
        } else {
          c.fillStyle = '#fb923c';
          c.beginPath();
          c.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
          c.fill();
          drawStarShape(c, pr.x, pr.y, pr.r * 0.65, '#3b1518');
        }
      }

      // Player jump-hop & golden reflect aura
      const jumpHop =
        reflectShieldTimer > 0
          ? Math.sin((reflectShieldTimer / 0.58) * Math.PI) * 14
          : 0;

      c.fillStyle = 'rgba(0,0,0,0.32)';
      c.beginPath();
      c.ellipse(px, py + 19, 16 - jumpHop * 0.3, 6, 0, 0, Math.PI * 2);
      c.fill();

      if (reflectShieldTimer > 0) {
        c.fillStyle = 'rgba(251, 191, 36, 0.16)';
        c.beginPath();
        c.arc(px, py - jumpHop, 46, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#fbbf24';
        c.lineWidth = 4;
        c.beginPath();
        c.arc(px, py - jumpHop, 44, 0, Math.PI * 2);
        c.stroke();
      }

      drawPlayerAvatarOnCanvas(c, px, py - jumpHop, playerR, g.profile, {
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });
    },
  };
}
