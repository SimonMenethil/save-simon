// Hand-drawn Canvas 2D illustration primitives (zero Unicode emojis!)

export function drawHeartShape(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  fill: string,
  highlight = true
) {
  c.save();
  c.translate(x, y);
  const s = size / 20;
  c.scale(s, s);
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(0, 8);
  c.bezierCurveTo(-12, -1, -13, -12, -5.5, -12);
  c.bezierCurveTo(-2, -12, 0, -8.5, 0, -6.5);
  c.bezierCurveTo(0, -8.5, 2, -12, 5.5, -12);
  c.bezierCurveTo(13, -12, 12, -1, 0, 8);
  c.closePath();
  c.fill();
  if (highlight) {
    c.fillStyle = 'rgba(255,255,255,0.38)';
    c.beginPath();
    c.ellipse(-4.5, -7, 2.3, 1.3, -0.5, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

export function drawStarShape(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  fill: string,
  stroke?: string
) {
  c.save();
  c.translate(x, y);
  c.fillStyle = fill;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : outerR * 0.46;
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (i === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = 1.6;
    c.stroke();
  }
  c.restore();
}

export function drawCrystalGem(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  pulse = 0
) {
  c.save();
  c.translate(x, y);
  // Soft glow halo
  const halo = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.1);
  halo.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
  halo.addColorStop(0.55, 'rgba(250, 204, 21, 0.22)');
  halo.addColorStop(1, 'transparent');
  c.fillStyle = halo;
  c.beginPath();
  c.arc(0, 0, r * 2.1, 0, Math.PI * 2);
  c.fill();

  const scale = 1 + Math.sin(pulse) * 0.08;
  c.scale(scale, scale);

  // Outer faceted crystal diamond
  c.fillStyle = '#38bdf8';
  c.strokeStyle = '#fef08a';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, -r * 1.15);
  c.lineTo(r * 0.88, 0);
  c.lineTo(0, r * 1.15);
  c.lineTo(-r * 0.88, 0);
  c.closePath();
  c.fill();
  c.stroke();

  // Inner bright facet
  c.fillStyle = '#e0f2fe';
  c.beginPath();
  c.moveTo(0, -r * 0.68);
  c.lineTo(r * 0.45, 0);
  c.lineTo(0, r * 0.68);
  c.lineTo(-r * 0.45, 0);
  c.closePath();
  c.fill();

  c.restore();
}

export function drawCuteCoffeeCup(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  time = 0
) {
  c.save();
  c.translate(x, y);
  const s = r / 15;
  c.scale(s, s);

  // Rising steam wisps
  c.strokeStyle = 'rgba(255, 247, 237, 0.65)';
  c.lineWidth = 1.6;
  c.lineCap = 'round';
  for (let i = -1; i <= 1; i += 2) {
    const drift = Math.sin(time * 5 + i) * 2;
    c.beginPath();
    c.moveTo(i * 4, -12);
    c.quadraticCurveTo(i * 4 + drift, -17, i * 3, -21);
    c.stroke();
  }

  // Cup handle
  c.strokeStyle = '#fde68a';
  c.lineWidth = 2.6;
  c.beginPath();
  c.arc(10, 0, 5, -Math.PI * 0.5, Math.PI * 0.5);
  c.stroke();

  // Cup body
  c.fillStyle = '#78350f';
  c.strokeStyle = '#fde68a';
  c.lineWidth = 1.8;
  c.beginPath();
  c.roundRect(-10, -8, 20, 20, [3, 3, 8, 8]);
  c.fill();
  c.stroke();

  // Warm sleeve & latte foam top
  c.fillStyle = '#d97706';
  c.fillRect(-9, -1, 18, 7);
  c.fillStyle = '#fef3c7';
  c.beginPath();
  c.ellipse(0, -8, 9.5, 3, 0, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

export function drawCartoonBomb(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  time = 0
) {
  c.save();
  c.translate(x, y);

  // Soft warning pulse halo
  c.strokeStyle = 'rgba(244, 63, 94, 0.42)';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(0, 0, r + 5, 0, Math.PI * 2);
  c.stroke();

  // Fuse
  c.strokeStyle = '#d97706';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(r * 0.4, -r * 0.78);
  c.quadraticCurveTo(r * 0.9, -r * 1.15, r * 0.7, -r * 1.35);
  c.stroke();

  // Spark on fuse
  const sparkR = 3.5 + Math.sin(time * 24) * 1.4;
  drawStarShape(c, r * 0.7, -r * 1.35, sparkR + 1.8, '#fbbf24');

  // Bomb sphere with shading
  const g = c.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
  g.addColorStop(0, '#475569');
  g.addColorStop(1, '#0f172a');
  c.fillStyle = g;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#fb7185';
  c.lineWidth = 2.4;
  c.stroke();

  // Warning X mark
  c.strokeStyle = '#fb7185';
  c.lineWidth = 2.6;
  c.lineCap = 'round';
  const xr = r * 0.34;
  c.beginPath();
  c.moveTo(-xr, -xr);
  c.lineTo(xr, xr);
  c.moveTo(xr, -xr);
  c.lineTo(-xr, xr);
  c.stroke();

  c.restore();
}

export function drawCuteFruit(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  kind: number,
  color: string
) {
  c.save();
  c.translate(x, y);

  // Warm fruit glow
  c.fillStyle = color;
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();

  // Subtle darker rim
  c.strokeStyle = 'rgba(255,255,255,0.32)';
  c.lineWidth = 2;
  c.stroke();

  // Watermelon / citrus inner pattern based on kind
  if (kind % 3 === 0) {
    // Berry / Apple leaf & shine
    c.fillStyle = '#4ade80';
    c.beginPath();
    c.ellipse(3, -r - 2, r * 0.34, r * 0.17, -0.45, 0, Math.PI * 2);
    c.fill();
  } else if (kind % 3 === 1) {
    // Citrus segments
    c.strokeStyle = 'rgba(255,255,255,0.45)';
    c.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a) * (r * 0.78), Math.sin(a) * (r * 0.78));
      c.stroke();
    }
  } else {
    // Watermelon rind + seeds
    c.strokeStyle = '#22c55e';
    c.lineWidth = 3.5;
    c.beginPath();
    c.arc(0, 0, r - 1.5, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#1e293b';
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      c.beginPath();
      c.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, 2, 0, Math.PI * 2);
      c.fill();
    }
  }

  // Glossy specular highlight
  c.fillStyle = 'rgba(255,255,255,0.34)';
  c.beginPath();
  c.ellipse(-r * 0.32, -r * 0.32, r * 0.28, r * 0.16, -0.6, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

export function drawCuteCheeseWedge(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot = 0
) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const s = r / 14;
  c.scale(s, s);

  // Wedge side
  c.fillStyle = '#d97706';
  c.beginPath();
  c.moveTo(-13, 3);
  c.lineTo(13, 3);
  c.lineTo(13, 11);
  c.lineTo(-13, 11);
  c.closePath();
  c.fill();

  // Top triangle
  c.fillStyle = '#fde047';
  c.strokeStyle = '#92400e';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-13, 3);
  c.lineTo(10, -10);
  c.lineTo(13, 3);
  c.closePath();
  c.fill();
  c.stroke();

  // Swiss holes
  c.fillStyle = '#b45309';
  c.beginPath();
  c.arc(-3, 7, 2.3, 0, Math.PI * 2);
  c.arc(6, 6.5, 1.8, 0, Math.PI * 2);
  c.arc(4, -1, 2.0, 0, Math.PI * 2);
  c.fill();

  c.restore();
}

export function drawCuteGamepad(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot = 0
) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const s = r / 15;
  c.scale(s, s);

  c.fillStyle = '#3f2e34';
  c.strokeStyle = '#fde68a';
  c.lineWidth = 1.8;
  c.beginPath();
  c.roundRect(-14, -9, 28, 18, 8);
  c.fill();
  c.stroke();

  // D-pad
  c.fillStyle = '#e7e5e4';
  c.fillRect(-10, -2, 7, 3);
  c.fillRect(-8, -4, 3, 7);

  // Buttons
  c.fillStyle = '#fb7185';
  c.beginPath();
  c.arc(8, -2, 2.2, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fbbf24';
  c.beginPath();
  c.arc(5, 2, 2.2, 0, Math.PI * 2);
  c.fill();

  c.restore();
}
