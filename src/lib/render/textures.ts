/**
 * Procedural offscreen texture generators cached once per session.
 * Never allocates per video frame — keeps rendering under ~3ms per frame.
 */

let grainCanvasCache: HTMLCanvasElement | null = null;
let halftoneCanvasCache: HTMLCanvasElement | null = null;

function createOffscreen(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Deterministic PRNG so grain looks authentic and reproducible across preview and export */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getGrainTile(): HTMLCanvasElement {
  if (grainCanvasCache) return grainCanvasCache;
  const size = 256;
  const canvas = createOffscreen(size, size);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const rand = mulberry32(20260001);

  for (let i = 0; i < data.length; i += 4) {
    const v = rand() > 0.5 ? 255 : 0;
    const alpha = Math.floor(rand() * 58);
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = alpha;
  }

  ctx.putImageData(img, 0, 0);
  grainCanvasCache = canvas;
  return canvas;
}

export function getHalftoneTile(): HTMLCanvasElement {
  if (halftoneCanvasCache) return halftoneCanvasCache;
  const size = 24;
  const canvas = createOffscreen(size, size);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.arc(6, 6, 2.2, 0, Math.PI * 2);
  ctx.arc(18, 18, 2.2, 0, Math.PI * 2);
  ctx.fill();

  halftoneCanvasCache = canvas;
  return canvas;
}

export function drawBackgroundPattern(
  ctx: CanvasRenderingContext2D,
  pattern: string,
  color: string,
  opacity: number,
  w: number,
  h: number
): void {
  if (pattern === 'none' || opacity <= 0) return;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;

  const scale = Math.min(w, h) / 1080;

  if (pattern === 'grid') {
    const step = Math.round(54 * scale);
    ctx.lineWidth = Math.max(1, 1.5 * scale);
    ctx.beginPath();
    for (let x = 0; x <= w; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    for (let y = 0; y <= h; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  } else if (pattern === 'checker') {
    const step = Math.round(52 * scale);
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        if (((Math.floor(x / step) + Math.floor(y / step)) & 1) === 0) {
          ctx.fillRect(x, y, step, step);
        }
      }
    }
  } else if (pattern === 'dots') {
    const step = Math.round(28 * scale);
    const r = Math.max(1.5, 3 * scale);
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'scanlines') {
    const step = Math.max(4, Math.round(6 * scale));
    for (let y = 0; y < h; y += step) {
      ctx.fillRect(0, y, w, Math.max(1.5, 2 * scale));
    }
  } else if (pattern === 'diagonal') {
    const step = Math.round(36 * scale);
    ctx.lineWidth = Math.max(2, 6 * scale);
    ctx.beginPath();
    for (let i = -h; i < w + h; i += step) {
      ctx.moveTo(i, 0);
      ctx.lineTo(i - h, h);
    }
    ctx.stroke();
  } else if (pattern === 'starburst') {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const radius = Math.hypot(w, h);
    const rays = 24;
    for (let i = 0; i < rays; i++) {
      if (i % 2 !== 0) continue;
      const a0 = (i / rays) * Math.PI * 2;
      const a1 = ((i + 0.85) / rays) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'paper') {
    // Subtle photocopy speckles & crease line
    const rand = mulberry32(88123);
    const dots = 420;
    for (let i = 0; i < dots; i++) {
      const px = rand() * w;
      const py = rand() * h;
      const r = (0.6 + rand() * 1.8) * scale;
      ctx.fillRect(px, py, r, r);
    }
    ctx.lineWidth = Math.max(1, 1.5 * scale);
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();
  } else if (pattern === 'ink-wash') {
    // Soft calligraphic sumi ink washes and subtle ink droplets
    const rand = mulberry32(44091);
    const blooms = [
      { x: w * 0.18, y: h * 0.22, r: w * 0.42 },
      { x: w * 0.84, y: h * 0.72, r: w * 0.48 },
      { x: w * 0.52, y: h * 0.46, r: w * 0.36 },
    ];
    for (const b of blooms) {
      const grad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      grad.addColorStop(0, color);
      grad.addColorStop(0.55, color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.save();
      ctx.globalAlpha = opacity * 0.32;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (let i = 0; i < 65; i++) {
      const px = rand() * w;
      const py = rand() * h;
      const rad = (0.8 + rand() * 3.2) * scale;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'parchment') {
    // Laid rag paper fibers + double manuscript hairline border
    const rand = mulberry32(71923);
    ctx.lineWidth = Math.max(0.8, 1.1 * scale);
    for (let i = 0; i < 180; i++) {
      const x1 = rand() * w;
      const y1 = rand() * h;
      const len = (6 + rand() * 18) * scale;
      const ang = rand() * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(
        x1 + Math.cos(ang + 0.3) * len * 0.5,
        y1 + Math.sin(ang + 0.3) * len * 0.5,
        x1 + Math.cos(ang) * len,
        y1 + Math.sin(ang) * len
      );
      ctx.stroke();
    }
    const inset = Math.round(28 * scale);
    ctx.lineWidth = Math.max(1, 1.4 * scale);
    ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
    const inset2 = Math.round(36 * scale);
    ctx.lineWidth = Math.max(0.7, 0.8 * scale);
    ctx.strokeRect(inset2, inset2, w - inset2 * 2, h - inset2 * 2);
  } else if (pattern === 'gold-dust') {
    // Fine metallic leaf flecks + orbital hairline arcs
    const rand = mulberry32(99317);
    for (let i = 0; i < 160; i++) {
      const px = rand() * w;
      const py = rand() * h;
      const r = (0.7 + rand() * 2.6) * scale;
      ctx.save();
      ctx.globalAlpha = opacity * (0.25 + rand() * 0.75);
      ctx.beginPath();
      if (i % 4 === 0) {
        ctx.rect(px, py, r * 1.6, r * 1.1);
      } else {
        ctx.arc(px, py, r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = opacity * 0.45;
    ctx.lineWidth = Math.max(1, 1.2 * scale);
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.46, Math.min(w, h) * 0.36, -0.45, 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.46, Math.min(w, h) * 0.42, Math.PI - 0.65, Math.PI + 0.55);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
