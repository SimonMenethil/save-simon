import { CHARACTERS } from '../data/characters';
import { CharacterId, PlayerProfile } from '../types/game';
import { FRAME_STYLES, PRESET_AVATARS } from './storage';

const charImgCache = new Map<CharacterId, HTMLImageElement | 'error'>();
let customPlayerImgUrl: string | null = null;
let customPlayerImg: HTMLImageElement | 'error' | null = null;

export function preloadCharacterImages(): void {
  if (typeof Image === 'undefined') return;
  (Object.keys(CHARACTERS) as CharacterId[]).forEach((id) => {
    if (charImgCache.has(id)) return;
    const info = CHARACTERS[id];
    const img = new Image();
    img.onload = () => {
      charImgCache.set(id, img);
    };
    img.onerror = () => {
      charImgCache.set(id, 'error');
    };
    img.src = `./img/${info.imageFile}`;
  });
}

export function getPlayerCustomImage(
  dataUrl: string | null
): HTMLImageElement | null {
  if (!dataUrl || typeof Image === 'undefined') {
    customPlayerImgUrl = null;
    customPlayerImg = null;
    return null;
  }
  if (dataUrl !== customPlayerImgUrl) {
    customPlayerImgUrl = dataUrl;
    const img = new Image();
    img.onload = () => {
      customPlayerImg = img;
    };
    img.onerror = () => {
      customPlayerImg = 'error';
    };
    img.src = dataUrl;
    customPlayerImg = img;
  }
  if (
    customPlayerImg &&
    customPlayerImg !== 'error' &&
    customPlayerImg.complete &&
    customPlayerImg.naturalWidth > 0
  ) {
    return customPlayerImg;
  }
  return null;
}

function drawPresetAvatarVector(
  ctx: CanvasRenderingContext2D,
  avatarId: string,
  r: number
) {
  const s = r / 28;
  ctx.save();
  ctx.scale(s, s);

  if (avatarId === 'fox_spirit') {
    // Ears
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.lineTo(-12, -18);
    ctx.lineTo(-2, -9);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, -2);
    ctx.lineTo(12, -18);
    ctx.lineTo(2, -9);
    ctx.closePath();
    ctx.fill();
    // Head
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.ellipse(0, 3, 15, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cream cheeks
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    ctx.ellipse(0, 8, 12, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eyes & nose
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(-6, 1, 2.2, 0, Math.PI * 2);
    ctx.arc(6, 1, 2.2, 0, Math.PI * 2);
    ctx.arc(0, 6.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(251,113,133,0.6)';
    ctx.beginPath();
    ctx.ellipse(-9.5, 5, 2.6, 1.4, 0, 0, Math.PI * 2);
    ctx.ellipse(9.5, 5, 2.6, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatarId === 'moon_cat') {
    ctx.fillStyle = '#6366f1';
    ctx.beginPath();
    ctx.moveTo(-13, -3);
    ctx.lineTo(-11, -18);
    ctx.lineTo(-1, -9);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(13, -3);
    ctx.lineTo(11, -18);
    ctx.lineTo(1, -9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#818cf8';
    ctx.beginPath();
    ctx.ellipse(0, 3, 14.5, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -5, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#818cf8';
    ctx.beginPath();
    ctx.arc(1.8, -5.5, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-6, 2.5, 2.3, 0, Math.PI * 2);
    ctx.arc(6, 2.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatarId === 'star_knight') {
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(14, -11);
    ctx.lineTo(13, 3);
    ctx.quadraticCurveTo(9, 14, 0, 18);
    ctx.quadraticCurveTo(-9, 14, -13, 3);
    ctx.lineTo(-14, -11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 === 0 ? 8.5 : 3.8;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (avatarId === 'rose_mage') {
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, 18);
    ctx.stroke();
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(0, -3, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(0, -3, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.arc(0, -3, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatarId === 'dragon_heart') {
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(-10, -8);
    ctx.lineTo(-14, -19);
    ctx.lineTo(-4, -12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(10, -8);
    ctx.lineTo(14, -19);
    ctx.lineTo(4, -12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.ellipse(0, 2, 15, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a5f3fc';
    ctx.beginPath();
    ctx.ellipse(0, 8, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-6, 0, 2.4, 0, Math.PI * 2);
    ctx.arc(6, 0, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // crown_girl
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, 9);
    ctx.lineTo(-16, -8);
    ctx.lineTo(-7, 0);
    ctx.lineTo(0, -13);
    ctx.lineTo(7, 0);
    ctx.lineTo(16, -8);
    ctx.lineTo(14, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-14, 9, 28, 5);
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(0, 1, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawPlayerAvatarOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  profile: PlayerProfile,
  opts?: { rotation?: number; scaleX?: number; scaleY?: number; hitFlash?: boolean }
): void {
  const frame = FRAME_STYLES[profile.frameStyle] || FRAME_STYLES.gold;
  const preset =
    PRESET_AVATARS.find((a) => a.id === profile.avatarId) || PRESET_AVATARS[0];
  const img = getPlayerCustomImage(profile.customAvatarDataUrl);

  ctx.save();
  ctx.translate(x, y);
  if (opts?.rotation) ctx.rotate(opts.rotation);
  if (opts?.scaleX || opts?.scaleY) {
    ctx.scale(opts.scaleX ?? 1, opts.scaleY ?? 1);
  }

  // Outer aura
  ctx.beginPath();
  ctx.arc(0, 0, radius + 3.5, 0, Math.PI * 2);
  ctx.fillStyle = opts?.hitFlash ? '#ffffff' : frame.ringHex;
  ctx.fill();

  // Clip circle
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();

  if (img) {
    const aspect = img.naturalWidth / img.naturalHeight;
    let dw = radius * 2;
    let dh = radius * 2;
    if (aspect > 1) dw = dh * aspect;
    else dh = dw / aspect;
    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  } else {
    const grad = ctx.createRadialGradient(
      -radius * 0.25,
      -radius * 0.25,
      radius * 0.1,
      0,
      0,
      radius
    );
    grad.addColorStop(0, '#ffffff38');
    grad.addColorStop(1, preset.bg);
    ctx.fillStyle = preset.bg;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.fillStyle = grad;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

    drawPresetAvatarVector(ctx, preset.id, radius);
  }

  if (opts?.hitFlash) {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  }
  ctx.restore();

  // Crisp inner highlight ring
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(2, radius * 0.14);
  ctx.strokeStyle = opts?.hitFlash ? '#ffffff' : frame.ringHex;
  ctx.stroke();

  ctx.restore();
}

export function drawCharacterAvatarOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  charId: CharacterId,
  opts?: { ringColor?: string; hitFlash?: boolean; angry?: boolean; hideLabel?: boolean }
): void {
  const info = CHARACTERS[charId];
  const cached = charImgCache.get(charId);
  const ring = opts?.hitFlash ? '#ffffff' : opts?.ringColor ?? info.accentColor;

  ctx.save();
  ctx.translate(x, y);

  // Outer ring
  ctx.beginPath();
  ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
  ctx.fillStyle = ring;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.clip();

  if (
    cached &&
    cached !== 'error' &&
    cached.complete &&
    cached.naturalWidth > 0
  ) {
    const aspect = cached.naturalWidth / cached.naturalHeight;
    let dw = radius * 2;
    let dh = radius * 2;
    if (aspect > 1) dw = dh * aspect;
    else dh = dw / aspect;
    ctx.drawImage(cached, -dw / 2, -dh / 2, dw, dh);
  } else {
    ctx.fillStyle = info.bgColor;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

    const g = ctx.createRadialGradient(0, -radius * 0.2, 2, 0, 0, radius);
    g.addColorStop(0, info.accentColor + '55');
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);

    ctx.fillStyle = info.accentColor;
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.85, radius * 0.72, radius * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    const headR = radius * (charId === 'boss_mouse' ? 0.52 : 0.44);
    if (charId === 'boss_mouse') {
      ctx.fillStyle = '#57534e';
      ctx.beginPath();
      ctx.arc(-headR * 0.85, -headR * 0.72, headR * 0.42, 0, Math.PI * 2);
      ctx.arc(headR * 0.85, -headR * 0.72, headR * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = info.skinColor;
    ctx.beginPath();
    ctx.arc(0, -radius * 0.04, headR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = info.hairColor;
    ctx.beginPath();
    ctx.arc(0, -radius * 0.14, headR * 1.02, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    const eyeY = -radius * 0.06;
    const eyeX = headR * 0.36;
    if (charId === 'simon') {
      ctx.lineWidth = Math.max(1.5, radius * 0.07);
      ctx.strokeStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-eyeX, eyeY + 2, headR * 0.16, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeX, eyeY + 2, headR * 0.16, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-eyeX, eyeY, Math.max(1.5, radius * 0.07), 0, Math.PI * 2);
      ctx.arc(eyeX, eyeY, Math.max(1.5, radius * 0.07), 0, Math.PI * 2);
      ctx.fill();
    }

    if (opts?.angry || info.role === 'enemy') {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1.5, radius * 0.06);
      ctx.beginPath();
      ctx.moveTo(-eyeX - 4, eyeY - 6);
      ctx.lineTo(-eyeX + 3, eyeY - 3);
      ctx.moveTo(eyeX + 4, eyeY - 6);
      ctx.lineTo(eyeX - 3, eyeY - 3);
      ctx.stroke();
    }

    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = Math.max(1.5, radius * 0.06);
    ctx.beginPath();
    if (info.role === 'enemy') {
      ctx.arc(0, radius * 0.18, headR * 0.24, Math.PI * 1.15, Math.PI * 1.85);
    } else {
      ctx.arc(0, radius * 0.08, headR * 0.25, 0.15 * Math.PI, 0.85 * Math.PI);
    }
    ctx.stroke();

    if (!opts?.hideLabel) {
      ctx.fillStyle = 'rgba(15,23,42,0.78)';
      ctx.fillRect(-radius, radius * 0.5, radius * 2, radius * 0.55);
      ctx.fillStyle = '#f8fafc';
      ctx.font = `700 ${Math.max(8, Math.round(radius * 0.34))}px Manrope, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(info.name.slice(0, 7), 0, radius * 0.72);
    }
  }

  if (opts?.hitFlash) {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(2, radius * 0.12);
  ctx.strokeStyle = ring;
  ctx.stroke();

  ctx.restore();
}
