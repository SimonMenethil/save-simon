import { InputState } from './types';

export function normalizeAngle(a: number): number {
  let res = a % (Math.PI * 2);
  if (res < 0) res += Math.PI * 2;
  return res;
}

export function shortestAngleDiff(a: number, b: number): number {
  let diff = normalizeAngle(a) - normalizeAngle(b);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff);
}

export function checkKnifeCollision(
  newAngle: number,
  stuckAngles: number[],
  minAngleDiffRad = 0.24
): boolean {
  for (let i = 0; i < stuckAngles.length; i++) {
    if (shortestAngleDiff(newAngle, stuckAngles[i]) < minAngleDiffRad) {
      return true;
    }
  }
  return false;
}

export function computeStackSlice(
  prevX: number,
  prevWidth: number,
  currX: number,
  currWidth: number,
  tolerance = 5
): { aligned: boolean; nextX: number; nextWidth: number; cutPiece?: { x: number; w: number } } {
  const delta = currX - prevX;
  if (Math.abs(delta) <= tolerance) {
    return {
      aligned: true,
      nextX: prevX,
      nextWidth: prevWidth,
    };
  }
  const left = Math.max(prevX, currX);
  const right = Math.min(prevX + prevWidth, currX + currWidth);
  const overlap = right - left;
  if (overlap <= 0) {
    return { aligned: false, nextX: currX, nextWidth: 0 };
  }
  const cutX = delta > 0 ? right : currX;
  const cutW = currWidth - overlap;
  return {
    aligned: false,
    nextX: left,
    nextWidth: overlap,
    cutPiece: { x: cutX, w: cutW },
  };
}

export function circleRectIntersect(
  cx: number,
  cy: number,
  cr: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): boolean {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= cr * cr;
}

export function pointToSegmentDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
}

/**
 * Liang-Barsky segment-AABB intersection. Returns smallest t in [0, 1] where
 * segment (x1,y1)->(x2,y2) enters rect [rx, rx+rw] x [ry, ry+rh], or null.
 */
export function rayRectIntersect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): number | null {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let tMin = 0;
  let tMax = 1;

  const checks: [number, number][] = [
    [-dx, x1 - rx],
    [dx, rx + rw - x1],
    [-dy, y1 - ry],
    [dy, ry + rh - y1],
  ];

  for (let i = 0; i < 4; i++) {
    const p = checks[i][0];
    const q = checks[i][1];
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return null;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > tMax) return null;
        if (r > tMin) tMin = r;
      } else {
        if (r < tMin) return null;
        if (r < tMax) tMax = r;
      }
    }
  }
  return tMin >= 0 && tMin <= 1 ? tMin : null;
}

export function resolveCircleRect(
  cx: number,
  cy: number,
  cr: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): { x: number; y: number; collided: boolean } {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  const distSq = dx * dx + dy * dy;
  if (distSq >= cr * cr) {
    return { x: cx, y: cy, collided: false };
  }
  const dist = Math.sqrt(distSq);
  if (dist > 1e-5) {
    const push = cr - dist;
    return {
      x: cx + (dx / dist) * push,
      y: cy + (dy / dist) * push,
      collided: true,
    };
  }
  // Center is inside rect: push along shallowest axis
  const leftPen = cx - rx;
  const rightPen = rx + rw - cx;
  const topPen = cy - ry;
  const bottomPen = ry + rh - cy;
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
  if (minPen === topPen) return { x: cx, y: ry - cr, collided: true };
  if (minPen === bottomPen) return { x: cx, y: ry + rh + cr, collided: true };
  if (minPen === leftPen) return { x: rx - cr, y: cy, collided: true };
  return { x: rx + rw + cr, y: cy, collided: true };
}

export function isActionPressed(input: InputState): boolean {
  return (
    input.pointerJustPressed ||
    input.actionButtonJustPressed ||
    input.justPressedKeys.has('Space') ||
    input.justPressedKeys.has('Enter') ||
    input.justPressedKeys.has('ArrowUp') ||
    input.justPressedKeys.has('KeyW')
  );
}

export function isActionHeld(input: InputState): boolean {
  return (
    input.pointerDown ||
    input.actionButtonHeld ||
    input.heldKeys.has('Space') ||
    input.heldKeys.has('ArrowUp') ||
    input.heldKeys.has('KeyW')
  );
}

export function getMoveAxis(input: InputState): { x: number; y: number } {
  let x = input.virtualMoveX;
  let y = input.virtualMoveY;
  if (input.heldKeys.has('ArrowLeft') || input.heldKeys.has('KeyA')) x -= 1;
  if (input.heldKeys.has('ArrowRight') || input.heldKeys.has('KeyD')) x += 1;
  if (input.heldKeys.has('ArrowUp') || input.heldKeys.has('KeyW')) y -= 1;
  if (input.heldKeys.has('ArrowDown') || input.heldKeys.has('KeyS')) y += 1;
  const len = Math.hypot(x, y);
  if (len > 1) {
    x /= len;
    y /= len;
  }
  return { x, y };
}
