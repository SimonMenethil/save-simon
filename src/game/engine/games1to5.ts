import { sfx } from '../../utils/audio';
import {
  drawCharacterAvatarOnCanvas,
  drawPlayerAvatarOnCanvas,
} from '../../utils/avatarRenderer';
import { drawCrystalGem } from './art';
import {
  checkKnifeCollision,
  circleRectIntersect,
  getMoveAxis,
  isActionHeld,
  isActionPressed,
  normalizeAngle,
} from './helpers';
import { MiniGameContext, MiniGameInstance } from './types';

// 1. KNIFE HIT (5 knives, warm wood target & crisp physics)
export function createKnifeHitGame(ctx: MiniGameContext): MiniGameInstance {
  const targetKnives = 5;
  let knivesThrown = 0;
  let coreAngle = 0;
  let coreSpeed = 1.3;
  let speedTimer = 0;
  const stuckAngles: number[] = [0.5];
  const bonusAngles: { angle: number; collected: boolean }[] = [
    { angle: 2.3, collected: false },
    { angle: 4.3, collected: false },
  ];
  let flyingKnife: { y: number; active: boolean } = {
    y: ctx.height - 95,
    active: false,
  };
  let coreHitFlash = 0;
  let coreScale = 1;
  let lives = 4;
  let done = false;
  let bonusPoints = 0;
  const cx = ctx.width / 2;
  const cy = ctx.height * 0.34;
  const coreRadius = 62;

  return {
    update(dt, input, g) {
      if (done) return;
      speedTimer += dt;
      const wave = Math.sin(speedTimer * 1.1);
      const targetSpd =
        (wave > -0.45 ? 1 : -1) *
        (1.2 + Math.abs(Math.cos(speedTimer * 0.65)) * 0.85);
      coreSpeed += (targetSpd - coreSpeed) * Math.min(1, dt * 4);
      coreAngle = normalizeAngle(coreAngle + coreSpeed * dt);
      coreHitFlash = Math.max(0, coreHitFlash - dt);
      coreScale += (1 - coreScale) * Math.min(1, dt * 12);

      if (!flyingKnife.active && isActionPressed(input)) {
        flyingKnife.active = true;
        flyingKnife.y = g.height - 92;
        sfx.throwKnife();
      }

      if (flyingKnife.active) {
        flyingKnife.y -= 1300 * dt;
        if (flyingKnife.y <= cy + coreRadius + 12) {
          flyingKnife.active = false;
          const impactAngle = normalizeAngle(Math.PI / 2 - coreAngle);

          for (const b of bonusAngles) {
            if (
              !b.collected &&
              Math.abs(normalizeAngle(impactAngle - b.angle)) < 0.34
            ) {
              b.collected = true;
              bonusPoints += 50;
              sfx.pickup();
              g.particles.burst(cx, cy + coreRadius, '#fde047', 14);
            }
          }

          if (checkKnifeCollision(impactAngle, stuckAngles, 0.2)) {
            lives--;
            sfx.hit();
            g.shake.add(0.5);
            g.hitstop(0.045);
            g.particles.burst(cx, cy + coreRadius, '#fb7185', 16);
            if (lives <= 0) {
              done = true;
              g.callbacks.onLose(
                knivesThrown * 100 + bonusPoints,
                'Клинок задел другой клинок'
              );
              return;
            }
          } else {
            stuckAngles.push(impactAngle);
            knivesThrown++;
            coreHitFlash = 0.08;
            coreScale = 1.09;
            sfx.knock();
            g.shake.add(0.2);
            g.particles.burst(cx, cy + coreRadius, '#fbbf24', 12);
            if (knivesThrown >= targetKnives) {
              done = true;
              g.callbacks.onWin(knivesThrown * 150 + bonusPoints + lives * 50);
              return;
            }
          }
        }
      }

      g.callbacks.onHudUpdate({
        score: knivesThrown,
        target: targetKnives,
        progressLabel: `${knivesThrown}/${targetKnives}`,
        hp: lives,
        maxHp: 4,
      });
    },
    render(c, g) {
      // Warm candlelit halo
      const halo = c.createRadialGradient(cx, cy, 20, cx, cy, 175);
      halo.addColorStop(0, 'rgba(251, 191, 36, 0.16)');
      halo.addColorStop(1, 'transparent');
      c.fillStyle = halo;
      c.fillRect(0, 0, g.width, g.height);

      c.strokeStyle = 'rgba(253, 224, 71, 0.16)';
      c.lineWidth = 2;
      c.setLineDash([8, 8]);
      c.beginPath();
      c.arc(cx, cy, coreRadius + 75, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);

      for (const ang of stuckAngles) {
        const worldAng = ang + coreAngle;
        c.save();
        c.translate(cx, cy);
        c.rotate(worldAng);
        c.fillStyle = '#fef3c7';
        c.fillRect(-4, coreRadius - 4, 8, 42);
        c.fillStyle = '#d97706';
        c.fillRect(-9, coreRadius + 34, 18, 5);
        c.fillStyle = '#92400e';
        c.beginPath();
        c.roundRect(-6, coreRadius + 38, 12, 18, 4);
        c.fill();
        c.restore();
      }

      for (const b of bonusAngles) {
        if (b.collected) continue;
        const worldAng = b.angle + coreAngle;
        const bx = cx + Math.cos(worldAng) * (coreRadius + 18);
        const by = cy + Math.sin(worldAng) * (coreRadius + 18);
        drawCrystalGem(c, bx, by, 9, speedTimer * 4);
      }

      c.save();
      c.translate(cx, cy);
      c.scale(coreScale, coreScale);
      c.rotate(coreAngle);
      c.fillStyle = coreHitFlash > 0 ? '#fffbeb' : '#78350f';
      c.beginPath();
      c.arc(0, 0, coreRadius, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(251, 191, 36, 0.28)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 0, coreRadius - 8, 0, Math.PI * 2);
      c.stroke();
      c.lineWidth = 5;
      c.strokeStyle = '#fbbf24';
      c.beginPath();
      c.arc(0, 0, coreRadius, 0, Math.PI * 2);
      c.stroke();
      drawCharacterAvatarOnCanvas(c, 0, 0, coreRadius - 14, g.level.enemyId, {
        hitFlash: coreHitFlash > 0,
      });
      c.restore();

      const ky = flyingKnife.active ? flyingKnife.y : g.height - 92;
      c.save();
      c.translate(cx, ky);
      c.fillStyle = '#fffbeb';
      c.beginPath();
      c.moveTo(0, -34);
      c.lineTo(7, -8);
      c.lineTo(-7, -8);
      c.closePath();
      c.fill();
      c.fillStyle = '#f59e0b';
      c.fillRect(-9, -8, 18, 5);
      c.fillStyle = '#92400e';
      c.fillRect(-4, -3, 8, 17);
      drawPlayerAvatarOnCanvas(c, 0, 22, 18, g.profile);
      c.restore();
    },
  };
}

// 2. WALL KICKERS (warm sandstone towers + coyote wall grace)
export function createWallKickersGame(ctx: MiniGameContext): MiniGameInstance {
  const wallW = 36;
  const targetHeight = 800;
  let playerX = wallW + 18;
  let playerY = ctx.height * 0.72;
  let vx = 0;
  let vy = 0;
  let onWall: 'left' | 'right' | null = 'left';
  let lastWall: 'left' | 'right' = 'left';
  let wallGrace = 0;
  let jumpsLeft = 2;
  let spin = 0;
  let climbed = 0;
  let lives = 4;
  let invuln = 0;
  let done = false;
  let elapsed = 0;

  interface Hazard {
    y: number;
    side: 'left' | 'right' | 'laser';
    laserActiveTimer: number;
  }
  const hazards: Hazard[] = [];
  for (let i = 0; i < 12; i++) {
    const side: 'left' | 'right' | 'laser' =
      i % 4 === 3 ? 'laser' : i % 2 === 0 ? 'right' : 'left';
    hazards.push({
      y: ctx.height * 0.42 - i * 195,
      side,
      laserActiveTimer: i * 0.8,
    });
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      wallGrace = onWall ? 0.08 : Math.max(0, wallGrace - dt);

      if (isActionPressed(input) && (onWall || wallGrace > 0 || jumpsLeft > 0)) {
        if (onWall === 'left' || (wallGrace > 0 && lastWall === 'left')) {
          vx = 350;
          vy = -545;
          onWall = null;
          wallGrace = 0;
          jumpsLeft = 1;
        } else if (onWall === 'right' || (wallGrace > 0 && lastWall === 'right')) {
          vx = -350;
          vy = -545;
          onWall = null;
          wallGrace = 0;
          jumpsLeft = 1;
        } else if (jumpsLeft > 0) {
          vx = vx >= 0 ? -350 : 350;
          vy = -500;
          jumpsLeft--;
          spin = Math.PI * 2;
        }
        sfx.jump();
        g.particles.burst(playerX, playerY, '#fde047', 7, 130, 3);
      }

      if (onWall) {
        vy = 32;
        vx = 0;
      } else {
        vy += 1060 * dt;
        playerX += vx * dt;
      }

      playerY += vy * dt;
      if (spin > 0) spin = Math.max(0, spin - dt * 14);

      if (playerX <= wallW + 18) {
        playerX = wallW + 18;
        if (vx < 0) {
          onWall = 'left';
          lastWall = 'left';
          vx = 0;
          jumpsLeft = 2;
          sfx.knock();
        }
      } else if (playerX >= g.width - wallW - 18) {
        playerX = g.width - wallW - 18;
        if (vx > 0) {
          onWall = 'right';
          lastWall = 'right';
          vx = 0;
          jumpsLeft = 2;
          sfx.knock();
        }
      }

      const targetScreenY = g.height * 0.62;
      if (playerY < targetScreenY) {
        const diff = targetScreenY - playerY;
        playerY = targetScreenY;
        climbed += diff * 0.72;
        for (const h of hazards) {
          h.y += diff;
        }
      }

      let topY = hazards.reduce((m, h) => Math.min(m, h.y), 0);
      for (const h of hazards) {
        h.laserActiveTimer += dt;
        if (h.y > g.height + 60) {
          topY -= 195;
          h.y = topY;
        }

        if (invuln <= 0) {
          if (
            h.side === 'left' &&
            circleRectIntersect(playerX, playerY, 13, wallW, h.y - 12, 24, 24)
          ) {
            lives--;
            invuln = 1.1;
            vy = -300;
            sfx.hit();
            g.shake.add(0.45);
          } else if (
            h.side === 'right' &&
            circleRectIntersect(
              playerX,
              playerY,
              13,
              g.width - wallW - 24,
              h.y - 12,
              24,
              24
            )
          ) {
            lives--;
            invuln = 1.1;
            vy = -300;
            sfx.hit();
            g.shake.add(0.45);
          } else if (h.side === 'laser') {
            const isFiring = Math.sin(h.laserActiveTimer * 1.8) > 0.55;
            if (isFiring && Math.abs(playerY - h.y) < 13) {
              lives--;
              invuln = 1.1;
              sfx.laser();
              g.shake.add(0.5);
            }
          }
        }
      }

      if (playerY > g.height + 28) {
        lives--;
        if (lives > 0) {
          playerY = g.height * 0.55;
          playerX = wallW + 18;
          onWall = 'left';
          vy = 0;
          invuln = 1.1;
          sfx.hit();
        }
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(
          Math.round(climbed),
          `Подъём прерван на ${Math.round(climbed)} м`
        );
        return;
      }

      if (climbed >= targetHeight) {
        done = true;
        g.callbacks.onWin(targetHeight + lives * 100);
        return;
      }

      g.callbacks.onHudUpdate({
        score: Math.round(climbed),
        target: targetHeight,
        progressLabel: `${Math.round(climbed)}/${targetHeight} м`,
        hp: lives,
        maxHp: 4,
      });
    },
    render(c, g) {
      // Warm glowing clouds drifting softly
      c.fillStyle = 'rgba(253, 186, 116, 0.08)';
      for (let i = 0; i < 4; i++) {
        const cy = ((i * 170 + climbed * 0.4) % (g.height + 60)) - 30;
        c.beginPath();
        c.ellipse(g.width * (0.28 + (i % 2) * 0.44), cy, 64, 18, 0, 0, Math.PI * 2);
        c.fill();
      }

      // Warm sandstone castle walls
      c.fillStyle = '#47302d';
      c.fillRect(0, 0, wallW, g.height);
      c.fillRect(g.width - wallW, 0, wallW, g.height);
      c.fillStyle = '#fbbf24';
      c.fillRect(wallW - 3, 0, 3, g.height);
      c.fillRect(g.width - wallW, 0, 3, g.height);

      // Brick lines & warm lanterns
      c.strokeStyle = 'rgba(251, 191, 36, 0.14)';
      c.lineWidth = 1;
      for (let y = (climbed * 1.4) % 44; y < g.height; y += 44) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(wallW - 3, y);
        c.moveTo(g.width - wallW + 3, y);
        c.lineTo(g.width, y);
        c.stroke();
      }

      for (const h of hazards) {
        if (h.side === 'left') {
          c.fillStyle = '#fb7185';
          c.beginPath();
          c.moveTo(wallW, h.y - 12);
          c.lineTo(wallW + 24, h.y);
          c.lineTo(wallW, h.y + 12);
          c.closePath();
          c.fill();
        } else if (h.side === 'right') {
          c.fillStyle = '#fb7185';
          c.beginPath();
          c.moveTo(g.width - wallW, h.y - 12);
          c.lineTo(g.width - wallW - 24, h.y);
          c.lineTo(g.width - wallW, h.y + 12);
          c.closePath();
          c.fill();
        } else {
          const cycle = Math.sin(h.laserActiveTimer * 1.8);
          if (cycle > 0.55) {
            c.fillStyle = 'rgba(251, 113, 133, 0.32)';
            c.fillRect(wallW, h.y - 8, g.width - wallW * 2, 16);
            c.fillStyle = '#fb7185';
            c.fillRect(wallW, h.y - 3, g.width - wallW * 2, 6);
          } else if (cycle > -0.15) {
            c.strokeStyle = 'rgba(251, 191, 36, 0.65)';
            c.setLineDash([6, 6]);
            c.beginPath();
            c.moveTo(wallW, h.y);
            c.lineTo(g.width - wallW, h.y);
            c.stroke();
            c.setLineDash([]);
          }
        }
      }

      // Cozy subtle glow ring around player
      c.fillStyle = `rgba(253, 224, 71, ${(0.08 + Math.sin(elapsed * 4) * 0.03).toFixed(2)})`;
      c.beginPath();
      c.arc(playerX, playerY, 26, 0, Math.PI * 2);
      c.fill();

      drawPlayerAvatarOnCanvas(c, playerX, playerY, 18, g.profile, {
        rotation: spin,
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });
    },
  };
}

// 3. FLOOR IS LAVA (warm ember cavern + moving platform carry)
export function createFloorIsLavaGame(ctx: MiniGameContext): MiniGameInstance {
  const targetHeight = 700;
  let px = ctx.width / 2;
  let py = ctx.height - 130;
  let vx = 0;
  let vy = 0;
  let grounded = false;
  let standingPlat: Plat | null = null;
  let coyote = 0;
  let jumpBuffer = 0;
  let lavaY = ctx.height + 50;
  let climbed = 0;
  let lives = 4;
  let done = false;
  let elapsed = 0;

  interface Plat {
    x: number;
    y: number;
    w: number;
    type: 'solid' | 'moving' | 'crumble';
    dir: number;
    steppedTimer: number;
    broken: boolean;
  }

  const plats: Plat[] = [
    {
      x: ctx.width / 2 - 80,
      y: ctx.height - 95,
      w: 160,
      type: 'solid',
      dir: 0,
      steppedTimer: 0,
      broken: false,
    },
  ];
  for (let i = 1; i <= 14; i++) {
    const t: Plat['type'] =
      i % 5 === 0 ? 'crumble' : i % 3 === 0 ? 'moving' : 'solid';
    plats.push({
      x: 32 + Math.random() * (ctx.width - 165),
      y: ctx.height - 95 - i * 74,
      w: 114,
      type: t,
      dir: i % 2 === 0 ? 1 : -1,
      steppedTimer: 0,
      broken: false,
    });
  }

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      const move = getMoveAxis(input);
      vx = move.x * 320;
      if (isActionPressed(input)) jumpBuffer = 0.15;
      jumpBuffer = Math.max(0, jumpBuffer - dt);
      coyote = grounded ? 0.13 : Math.max(0, coyote - dt);

      if (jumpBuffer > 0 && coyote > 0) {
        vy = -618;
        grounded = false;
        standingPlat = null;
        coyote = 0;
        jumpBuffer = 0;
        sfx.jump();
        g.particles.burst(px, py + 16, '#fdba74', 6, 100, 3);
      }

      for (const p of plats) {
        if (p.type === 'moving') {
          const dx = p.dir * 75 * dt;
          p.x += dx;
          if (standingPlat === p && grounded) {
            px += dx;
          }
          if (p.x < 12) {
            p.x = 12;
            p.dir = 1;
          } else if (p.x + p.w > g.width - 12) {
            p.x = g.width - 12 - p.w;
            p.dir = -1;
          }
        }
      }

      vy += 1200 * dt;
      const prevY = py;
      px = Math.max(20, Math.min(g.width - 20, px + vx * dt));
      py += vy * dt;
      grounded = false;
      standingPlat = null;

      for (const p of plats) {
        if (p.broken) {
          p.steppedTimer += dt;
          if (p.steppedTimer > 2.0) {
            p.broken = false;
            p.steppedTimer = 0;
          }
          continue;
        }
        if (
          vy >= 0 &&
          prevY + 16 <= p.y + 10 &&
          py + 16 >= p.y &&
          px >= p.x - 12 &&
          px <= p.x + p.w + 12
        ) {
          py = p.y - 16;
          vy = 0;
          grounded = true;
          standingPlat = p;
          if (p.type === 'crumble') {
            p.steppedTimer += dt;
            if (p.steppedTimer > 0.65) {
              p.broken = true;
              sfx.hit();
              g.particles.burst(p.x + p.w / 2, p.y, '#fed7aa', 10);
            }
          }
        }
      }

      const threshold = g.height * 0.48;
      if (py < threshold) {
        const shift = threshold - py;
        py = threshold;
        climbed += shift * 0.72;
        lavaY += shift;
        for (const p of plats) p.y += shift;
      }

      let highestY = plats.reduce((m, p) => Math.min(m, p.y), g.height);
      for (const p of plats) {
        if (p.y > g.height + 40) {
          highestY -= 74;
          p.y = highestY;
          p.x = 24 + Math.random() * (g.width - 140);
          p.broken = false;
          p.steppedTimer = 0;
        }
      }

      const lavaSpeed =
        climbed < 120 ? 14 : 23 + Math.min(17, climbed * 0.02);
      lavaY -= lavaSpeed * dt;
      lavaY = Math.min(lavaY, g.height + 40);

      if (py + 16 >= lavaY) {
        lives--;
        sfx.hit();
        g.shake.add(0.5);
        if (lives <= 0) {
          done = true;
          g.callbacks.onLose(
            Math.round(climbed),
            `Поглотила лава на ${Math.round(climbed)} м`
          );
          return;
        }
        vy = -670;
        lavaY = g.height + 30;
      }

      if (climbed >= targetHeight) {
        done = true;
        g.callbacks.onWin(targetHeight + lives * 100);
        return;
      }

      g.callbacks.onHudUpdate({
        score: Math.round(climbed),
        target: targetHeight,
        progressLabel: `${Math.round(climbed)}/${targetHeight} м`,
        hp: lives,
        maxHp: 4,
      });
    },
    render(c, g) {
      // Warm drifting embers
      c.fillStyle = 'rgba(253, 186, 116, 0.35)';
      for (let i = 0; i < 10; i++) {
        const ex = (i * 53 + Math.sin(elapsed + i) * 14) % g.width;
        const ey = ((g.height - ((elapsed * 32 + i * 70) % g.height)) + g.height) % g.height;
        c.beginPath();
        c.arc(ex, ey, 2.2, 0, Math.PI * 2);
        c.fill();
      }

      for (const p of plats) {
        if (p.broken) continue;
        if (p.type === 'crumble') {
          c.fillStyle = p.steppedTimer > 0 ? '#fb7185' : '#d6d3d1';
        } else if (p.type === 'moving') {
          c.fillStyle = '#fdba74';
        } else {
          c.fillStyle = '#f59e0b';
        }
        c.beginPath();
        c.roundRect(p.x, p.y, p.w, 13, 6);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.28)';
        c.fillRect(p.x + 5, p.y + 2, p.w - 10, 3);
      }

      // Wavy glowing warm lava
      const grad = c.createLinearGradient(0, lavaY - 12, 0, g.height);
      grad.addColorStop(0, '#fde047');
      grad.addColorStop(0.16, '#fb923c');
      grad.addColorStop(0.55, '#ea580c');
      grad.addColorStop(1, '#7c2d12');
      c.fillStyle = grad;
      c.beginPath();
      c.moveTo(0, g.height + 40);
      for (let x = 0; x <= g.width; x += 24) {
        c.lineTo(x, lavaY + Math.sin(x * 0.04 + elapsed * 4) * 5);
      }
      c.lineTo(g.width, g.height + 40);
      c.closePath();
      c.fill();

      drawPlayerAvatarOnCanvas(c, px, py, 17, g.profile);
    },
  };
}

// 4. NYAN CAT / JETPACK JOYRIDE (warm sunset clouds & pastel rainbow)
export function createJetpackGame(ctx: MiniGameContext): MiniGameInstance {
  const targetDist = 650;
  const px = 110;
  let py = ctx.height * 0.5;
  let vy = 0;
  let dist = 0;
  let lives = 4;
  let invuln = 0;
  let done = false;
  let spawnTimer = 0.4;
  let elapsed = 0;

  const trail: { x: number; y: number }[] = [];
  interface Rocket {
    x: number;
    y: number;
    warnTimer: number;
    speed: number;
  }
  interface LaserBeam {
    x: number;
    y1: number;
    y2: number;
  }
  const rockets: Rocket[] = [];
  const lasers: LaserBeam[] = [];

  return {
    update(dt, input, g) {
      if (done) return;
      elapsed += dt;
      invuln = Math.max(0, invuln - dt);
      const thrust = isActionHeld(input);

      if (thrust) {
        vy -= 1150 * dt;
        if (Math.random() < 0.45) {
          g.particles.spawn(
            px - 18,
            py + 6,
            -180,
            (Math.random() - 0.5) * 70,
            '#fda4af',
            4,
            0.35,
            0
          );
        }
      } else {
        vy += 880 * dt;
      }

      vy = Math.max(-340, Math.min(350, vy));
      py += vy * dt;
      if (py < 36) {
        py = 36;
        vy = 0;
      }
      if (py > g.height - 36) {
        py = g.height - 36;
        vy = 0;
      }

      dist += 78 * dt;
      trail.unshift({ x: px - 14, y: py });
      if (trail.length > 26) trail.pop();
      for (let i = 1; i < trail.length; i++) {
        trail[i].x -= 250 * dt;
      }

      spawnTimer += dt;
      if (spawnTimer > 1.55) {
        spawnTimer = 0;
        if (Math.random() < 0.62) {
          rockets.push({
            x: g.width + 40,
            y: 65 + Math.random() * (g.height - 130),
            warnTimer: 0.95,
            speed: 325 + Math.min(115, dist * 0.15),
          });
        } else {
          const y1 = 70 + Math.random() * (g.height - 230);
          lasers.push({ x: g.width + 40, y1, y2: y1 + 95 });
        }
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        if (r.warnTimer > 0) {
          r.warnTimer -= dt;
        } else {
          r.x -= r.speed * dt;
        }
        if (invuln <= 0 && Math.hypot(r.x - px, r.y - py) < 22) {
          lives--;
          invuln = 1.1;
          rockets.splice(i, 1);
          sfx.hit();
          g.shake.add(0.5);
          g.particles.burst(px, py, '#fb7185', 18);
          continue;
        }
        if (r.x < -50) rockets.splice(i, 1);
      }

      for (let i = lasers.length - 1; i >= 0; i--) {
        const l = lasers[i];
        l.x -= 220 * dt;
        if (
          invuln <= 0 &&
          Math.abs(l.x - px) < 16 &&
          py >= l.y1 - 10 &&
          py <= l.y2 + 10
        ) {
          lives--;
          invuln = 1.1;
          sfx.laser();
          g.shake.add(0.5);
        }
        if (l.x < -40) lasers.splice(i, 1);
      }

      if (lives <= 0) {
        done = true;
        g.callbacks.onLose(Math.round(dist), `Сбит на ${Math.round(dist)} м`);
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
      // Soft peach sunset clouds
      c.fillStyle = 'rgba(253, 186, 116, 0.1)';
      for (let i = 0; i < 4; i++) {
        const cx = ((g.width - ((elapsed * 65 + i * 140) % (g.width + 140))) + 70);
        const cy = 90 + i * 130;
        c.beginPath();
        c.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
        c.fill();
      }

      const colors = [
        '#fb7185',
        '#fdba74',
        '#fde047',
        '#86efac',
        '#93c5fd',
        '#f0abfc',
      ];
      for (let ci = 0; ci < colors.length; ci++) {
        c.strokeStyle = colors[ci];
        c.lineWidth = 4;
        c.beginPath();
        for (let i = 0; i < trail.length; i++) {
          const pt = trail[i];
          const oy = (ci - 2.5) * 4.2;
          if (i === 0) c.moveTo(pt.x, pt.y + oy);
          else c.lineTo(pt.x, pt.y + oy);
        }
        c.stroke();
      }

      for (const l of lasers) {
        c.strokeStyle = 'rgba(251, 113, 133, 0.35)';
        c.lineWidth = 13;
        c.beginPath();
        c.moveTo(l.x, l.y1);
        c.lineTo(l.x, l.y2);
        c.stroke();
        c.strokeStyle = '#fb7185';
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(l.x, l.y1);
        c.lineTo(l.x, l.y2);
        c.stroke();
        c.fillStyle = '#fde047';
        c.beginPath();
        c.arc(l.x, l.y1, 7, 0, Math.PI * 2);
        c.arc(l.x, l.y2, 7, 0, Math.PI * 2);
        c.fill();
      }

      for (const r of rockets) {
        if (r.warnTimer > 0) {
          c.fillStyle =
            Math.floor(r.warnTimer * 12) % 2 === 0 ? '#fb7185' : '#fbbf24';
          c.beginPath();
          c.arc(g.width - 24, r.y, 14, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#fffbeb';
          c.font = 'bold 15px Manrope, sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText('!', g.width - 24, r.y);
        } else {
          // Flame plume
          c.fillStyle = '#fb923c';
          c.beginPath();
          c.ellipse(r.x + 18, r.y, 9, 5, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#fef3c7';
          c.beginPath();
          c.ellipse(r.x, r.y, 18, 8, 0, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#fb7185';
          c.beginPath();
          c.arc(r.x - 14, r.y, 6, 0, Math.PI * 2);
          c.fill();
        }
      }

      drawPlayerAvatarOnCanvas(c, px, py, 20, g.profile, {
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });
    },
  };
}

// 5. GEOMETRY DASH (warm sunset ridge + snappy coyote jump)
export function createGeometryDashGame(ctx: MiniGameContext): MiniGameInstance {
  const groundY = ctx.height * 0.74;
  const px = 110;
  let py = groundY - 20;
  let vy = 0;
  let rot = 0;
  let grounded = true;
  let coyote = 0;
  let jumpBuffer = 0;
  let progress = 0;
  const trackLength = 2400;
  const speed = 265;
  let lives = 4;
  let invuln = 0;
  let done = false;

  interface Obstacle {
    x: number;
    kind: 'spike' | 'doubleSpike' | 'pit';
  }
  const obstacles: Obstacle[] = [];
  let cursor = 540;
  while (cursor < trackLength - 240) {
    const r = Math.random();
    const kind: Obstacle['kind'] =
      r < 0.38 ? 'spike' : r < 0.72 ? 'doubleSpike' : 'pit';
    obstacles.push({ x: cursor, kind });
    cursor += 285 + Math.random() * 130;
  }

  return {
    update(dt, input, g) {
      if (done) return;
      invuln = Math.max(0, invuln - dt);
      progress += speed * dt;

      if (isActionPressed(input) || isActionHeld(input)) {
        jumpBuffer = 0.1;
      } else {
        jumpBuffer = Math.max(0, jumpBuffer - dt);
      }
      coyote = grounded ? 0.08 : Math.max(0, coyote - dt);

      if (jumpBuffer > 0 && coyote > 0) {
        vy = -635;
        grounded = false;
        coyote = 0;
        jumpBuffer = 0;
        sfx.jump();
        g.particles.burst(px, groundY, '#fdba74', 6, 120, 3);
      }

      vy += 1580 * dt;
      py += vy * dt;

      const overPit = obstacles.some(
        (o) => o.kind === 'pit' && Math.abs(o.x - progress) < 34
      );

      if (!overPit && py >= groundY - 20) {
        py = groundY - 20;
        vy = 0;
        grounded = true;
        rot = Math.round(rot / (Math.PI / 2)) * (Math.PI / 2);
      } else {
        grounded = false;
        rot += dt * 7.2;
      }

      if (py > g.height + 20) {
        lives--;
        sfx.hit();
        g.shake.add(0.5);
        py = groundY - 20;
        vy = -500;
        invuln = 1.1;
      }

      if (invuln <= 0) {
        for (const o of obstacles) {
          if (o.kind === 'pit') continue;
          const ox = px + (o.x - progress);
          const halfW = o.kind === 'doubleSpike' ? 22 : 11;
          if (Math.abs(ox - px) < halfW && py + 14 > groundY - 24) {
            lives--;
            invuln = 1.1;
            sfx.hit();
            g.shake.add(0.5);
            g.particles.burst(px, py, '#fb7185', 16);
            break;
          }
        }
      }

      if (lives <= 0) {
        done = true;
        const pct = Math.min(99, Math.round((progress / trackLength) * 100));
        g.callbacks.onLose(pct, `Столкновение на ${pct}% трассы`);
        return;
      }

      if (progress >= trackLength) {
        done = true;
        g.callbacks.onWin(1000 + lives * 100);
        return;
      }

      const pct = Math.min(100, Math.round((progress / trackLength) * 100));
      g.callbacks.onHudUpdate({
        score: pct,
        target: 100,
        progressLabel: `${pct}%`,
        hp: lives,
        maxHp: 4,
      });
    },
    render(c, g) {
      // Warm sunset hills silhouette
      c.fillStyle = 'rgba(251, 191, 36, 0.08)';
      const hillShift = -(progress * 0.25) % 160;
      for (let x = hillShift - 160; x < g.width + 160; x += 160) {
        c.beginPath();
        c.moveTo(x, groundY);
        c.quadraticCurveTo(x + 80, groundY - 88, x + 160, groundY);
        c.fill();
      }

      c.strokeStyle = 'rgba(253, 186, 116, 0.14)';
      c.lineWidth = 1;
      const offset = -(progress % 60);
      for (let x = offset; x < g.width; x += 60) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, groundY);
        c.stroke();
      }

      c.fillStyle = '#3b2322';
      c.fillRect(0, groundY, g.width, g.height - groundY);
      c.strokeStyle = '#fdba74';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(0, groundY);
      c.lineTo(g.width, groundY);
      c.stroke();

      for (const o of obstacles) {
        const sx = px + (o.x - progress);
        if (sx < -80 || sx > g.width + 80) continue;
        if (o.kind === 'pit') {
          c.fillStyle = '#190e10';
          c.fillRect(sx - 34, groundY - 2, 68, g.height - groundY + 10);
        } else {
          const count = o.kind === 'doubleSpike' ? 2 : 1;
          for (let k = 0; k < count; k++) {
            const bx = sx + (k - (count - 1) / 2) * 24;
            c.fillStyle = '#fb7185';
            c.beginPath();
            c.moveTo(bx - 12, groundY);
            c.lineTo(bx, groundY - 28);
            c.lineTo(bx + 12, groundY);
            c.closePath();
            c.fill();
            c.fillStyle = 'rgba(255,255,255,0.28)';
            c.beginPath();
            c.moveTo(bx - 4, groundY);
            c.lineTo(bx, groundY - 22);
            c.lineTo(bx + 2, groundY);
            c.closePath();
            c.fill();
          }
        }
      }

      drawPlayerAvatarOnCanvas(c, px, py, 20, g.profile, {
        rotation: rot,
        hitFlash: invuln > 0 && Math.floor(invuln * 14) % 2 === 0,
      });
    },
  };
}
