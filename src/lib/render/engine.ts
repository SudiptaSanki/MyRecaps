import {
  RATIO_DIMENSIONS,
  type AspectRatio,
  type CardDoc,
  type CardLayer,
  type ImageLayer,
  type ImageTreatment,
  type IntroOutroConfig,
  type SceneAnimationStyle,
  type ShapeLayer,
  type TransitionStyle,
} from '@/types/recap';
import { drawBackgroundPattern, getGrainTile, getHalftoneTile } from './textures';
import { drawStickerVector } from './stickers';
import { drawTextLayer } from './text';
import { drawDataVizLayer } from './dataviz';
import { fontSpec } from './fonts';

export interface AssetCache {
  images: Map<string, HTMLImageElement | ImageBitmap>;
  treated: Map<string, HTMLCanvasElement>;
}

export function createAssetCache(): AssetCache {
  return {
    images: new Map(),
    treated: new Map(),
  };
}

/** Shared singleton cache for interactive preview so images never flicker on re-render */
export const sharedAssetCache = createAssetCache();

/** Loads an image with CORS support, waits for decode(), and stores it in cache */
export async function loadImageAsset(
  src: string,
  cache: AssetCache = sharedAssetCache
): Promise<HTMLImageElement | ImageBitmap | null> {
  if (!src || src.startsWith('procedural:')) return null;
  const existing = cache.images.get(src);
  if (existing) return existing;

  return new Promise((resolve) => {
    const img = new Image();
    // Only set crossOrigin for remote URLs; blob:/data: URLs don't need it
    if (src.startsWith('http://') || src.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    img.decoding = 'async';
    img.onload = async () => {
      try {
        if ('decode' in img) await img.decode().catch(() => undefined);
      } catch {
        // ignore decode rejection
      }
      cache.images.set(src, img);
      resolve(img);
    };
    img.onerror = () => {
      resolve(null);
    };
    img.src = src;
  });
}

/** Preloads every image referenced by a set of cards before preview or video encoding starts */
export async function preloadCardAssets(
  cards: CardDoc[],
  cache: AssetCache = sharedAssetCache
): Promise<void> {
  const urls = new Set<string>();
  for (const card of cards) {
    if (card.background.imageUrl) urls.add(card.background.imageUrl);
    for (const layer of card.layers) {
      if (layer.type === 'image' && layer.src) urls.add(layer.src);
    }
  }
  await Promise.all(Array.from(urls).map((u) => loadImageAsset(u, cache)));
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 0,
      parseInt(clean[1] + clean[1], 16) || 0,
      parseInt(clean[2] + clean[2], 16) || 0,
    ];
  }
  const n = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(n)) return [18, 18, 17];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Applies pixel-level image treatments (halftone, duotone, flash, pixelate, grayscale)
 * ONCE onto a cached offscreen canvas so Safari works identically and video stays fast.
 */
function getTreatedImage(
  img: HTMLImageElement | ImageBitmap,
  src: string,
  treatment: ImageTreatment,
  duotoneDark = '#121211',
  duotoneLight = '#D6FF38',
  cache: AssetCache = sharedAssetCache
): HTMLImageElement | ImageBitmap | HTMLCanvasElement {
  if (treatment === 'none') return img;
  const key = `${src}::${treatment}::${duotoneDark}::${duotoneLight}`;
  const cached = cache.treated.get(key);
  if (cached) return cached;

  const iw = 'naturalWidth' in img ? img.naturalWidth || img.width : img.width;
  const ih = 'naturalHeight' in img ? img.naturalHeight || img.height : img.height;
  if (!iw || !ih) return img;

  const maxDim = 640;
  const ratio = Math.min(1, maxDim / Math.max(iw, ih));
  const w = Math.max(16, Math.round(iw * ratio));
  const h = Math.max(16, Math.round(ih * ratio));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return img;

  if (treatment === 'pixelate') {
    const smallW = Math.max(12, Math.round(w / 10));
    const smallH = Math.max(12, Math.round(h / 10));
    const tiny = document.createElement('canvas');
    tiny.width = smallW;
    tiny.height = smallH;
    const tctx = tiny.getContext('2d');
    if (tctx) {
      tctx.drawImage(img, 0, 0, smallW, smallH);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tiny, 0, 0, w, h);
    }
    cache.treated.set(key, c);
    return c;
  }

  ctx.drawImage(img, 0, 0, w, h);
  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const [dr, dg, db] = parseHex(duotoneDark);
    const [lr, lg, lb] = parseHex(duotoneLight);

    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue;
      const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;

      if (treatment === 'grayscale') {
        const g = Math.round(Math.min(255, Math.max(0, (lum - 0.5) * 1.2 + 0.5) * 255));
        d[i] = g;
        d[i + 1] = g;
        d[i + 2] = g;
      } else if (treatment === 'flash') {
        // High-contrast Y2K disposable flash photography look
        const cLum = Math.min(1, Math.max(0, (lum - 0.44) * 1.45 + 0.52));
        d[i] = Math.min(255, Math.round((d[i] * 0.55 + cLum * 255 * 0.48) * 1.06));
        d[i + 1] = Math.min(255, Math.round((d[i + 1] * 0.55 + cLum * 255 * 0.47) * 1.04));
        d[i + 2] = Math.min(255, Math.round((d[i + 2] * 0.52 + cLum * 255 * 0.45) * 0.96));
      } else if (treatment === 'duotone') {
        const t = Math.min(1, Math.max(0, (lum - 0.5) * 1.25 + 0.5));
        d[i] = Math.round(dr + (lr - dr) * t);
        d[i + 1] = Math.round(dg + (lg - dg) * t);
        d[i + 2] = Math.round(db + (lb - db) * t);
      } else if (treatment === 'halftone') {
        const x = (i / 4) % w;
        const y = Math.floor(i / 4 / w);
        const gx = ((x % 6) - 2.5) / 3;
        const gy = ((y % 6) - 2.5) / 3;
        const dist = Math.hypot(gx, gy);
        const ink = lum < dist * 0.85 ? 0 : 1;
        d[i] = ink ? lr : dr;
        d[i + 1] = ink ? lg : dg;
        d[i + 2] = ink ? lb : db;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // If image was tainted by CORS, fall back cleanly to raw draw
  }

  cache.treated.set(key, c);
  return c;
}

/** Resolves effective layer geometry for the requested AspectRatio */
export function resolveLayerBox(
  layer: CardLayer,
  ratio: AspectRatio
): { x: number; y: number; w: number; h: number; fontSizeScale: number } {
  const ov = layer.ratioLayouts?.[ratio];
  if (ov) {
    return {
      x: ov.x,
      y: ov.y,
      w: ov.w,
      h: ov.h,
      fontSizeScale: ov.fontSizeScale ?? 1,
    };
  }
  return { x: layer.x, y: layer.y, w: layer.w, h: layer.h, fontSizeScale: 1 };
}

function drawClipPath(
  ctx: CanvasRenderingContext2D,
  shape: ImageLayer['clipShape'],
  w: number,
  h: number,
  radius: number
): void {
  ctx.beginPath();
  if (shape === 'circle') {
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (shape === 'arch') {
    const r = Math.min(w / 2, h * 0.45);
    ctx.moveTo(0, h);
    ctx.lineTo(0, r);
    ctx.arc(w / 2, r, w / 2, Math.PI, 0, false);
    ctx.lineTo(w, h);
    ctx.closePath();
  } else if (shape === 'blob') {
    const cx = w / 2;
    const cy = h / 2;
    const rx = w * 0.48;
    const ry = h * 0.48;
    const lobes = 6;
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const mod = 0.86 + 0.14 * Math.sin(a * lobes);
      const px = cx + Math.cos(a) * rx * mod;
      const py = cy + Math.sin(a) * ry * mod;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (radius > 0) {
    ctx.roundRect(0, 0, w, h, radius);
  } else {
    ctx.rect(0, 0, w, h);
  }
}

function drawShapeLayer(
  ctx: CanvasRenderingContext2D,
  layer: ShapeLayer,
  w: number,
  h: number,
  scale: number
): void {
  ctx.save();
  const sw = (layer.strokeWidth ?? 0) * scale;

  if (layer.shapeKind === 'rect') {
    ctx.fillStyle = layer.fillColor;
    ctx.fillRect(0, 0, w, h);
    if (layer.strokeColor && sw > 0) {
      ctx.strokeStyle = layer.strokeColor;
      ctx.lineWidth = sw;
      ctx.strokeRect(0, 0, w, h);
    }
  } else if (layer.shapeKind === 'circle') {
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    ctx.fillStyle = layer.fillColor;
    ctx.fill();
    if (layer.strokeColor && sw > 0) {
      ctx.strokeStyle = layer.strokeColor;
      ctx.lineWidth = sw;
      ctx.stroke();
    }
  } else if (layer.shapeKind === 'pill') {
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, Math.min(w, h) / 2);
    ctx.fillStyle = layer.fillColor;
    ctx.fill();
    if (layer.strokeColor && sw > 0) {
      ctx.strokeStyle = layer.strokeColor;
      ctx.lineWidth = sw;
      ctx.stroke();
    }
  } else if (layer.shapeKind === 'line') {
    ctx.strokeStyle = layer.fillColor;
    ctx.lineWidth = Math.max(2, h);
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
  } else if (layer.shapeKind === 'checker-strip') {
    const cell = Math.max(10, Math.min(h / 2, 26 * scale));
    const cols = Math.ceil(w / cell);
    const rows = Math.max(2, Math.ceil(h / cell));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? layer.fillColor : layer.accentColor ?? '#FFFDF6';
        ctx.fillRect(c * cell, r * cell, cell, cell);
      }
    }
  } else if (layer.shapeKind === 'tape-strip') {
    // Embossed label-maker tape strip
    ctx.fillStyle = '#121211';
    ctx.fillRect(5 * scale, 5 * scale, w, h);
    ctx.fillStyle = layer.fillColor;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2 * scale;
    ctx.strokeRect(3 * scale, 3 * scale, w - 6 * scale, h - 6 * scale);
  }

  ctx.restore();
}

function easeOutExpo(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
}

function easeOutBack(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(c - 1, 3) + c1 * Math.pow(c - 1, 2);
}

function computeLayerAnim(
  style: SceneAnimationStyle,
  index: number,
  total: number,
  progress: number,
  role: CardLayer['role']
): { alpha: number; dx: number; dy: number; scale: number; localP: number } {
  if (progress >= 0.999) {
    return { alpha: 1, dx: 0, dy: 0, scale: 1, localP: 1 };
  }

  const stagger = (index / Math.max(1, total)) * 0.36;
  const localP = Math.max(0, Math.min(1, (progress - stagger) / (1 - stagger * 0.85)));

  switch (style) {
    case 'y2k-snap': {
      const e = easeOutBack(localP);
      if (role === 'bg-display') {
        return { alpha: Math.min(1, localP * 1.6), dx: (1 - e) * -36, dy: 0, scale: 1, localP };
      }
      return {
        alpha: Math.min(1, localP * 2),
        dx: 0,
        dy: (1 - e) * 28,
        scale: 0.92 + 0.08 * e,
        localP,
      };
    }
    case 'crt-boot': {
      const stepped = Math.floor(localP * 8) / 8;
      return {
        alpha: localP > 0.04 ? Math.min(1, stepped * 1.4 + 0.2) : 0,
        dx: 0,
        dy: (1 - easeOutExpo(localP)) * 18,
        scale: 1,
        localP,
      };
    }
    case 'editorial-slide': {
      const e = easeOutExpo(localP);
      const dir = index % 2 === 0 ? -1 : 1;
      return {
        alpha: Math.min(1, localP * 1.8),
        dx: (1 - e) * 60 * dir,
        dy: 0,
        scale: 1,
        localP,
      };
    }
    case 'chrome-zoom': {
      const e = easeOutExpo(localP);
      return {
        alpha: Math.min(1, localP * 1.8),
        dx: 0,
        dy: 0,
        scale: 0.84 + 0.16 * e,
        localP,
      };
    }
    case 'receipt-print': {
      const e = easeOutExpo(localP);
      return {
        alpha: Math.min(1, localP * 2),
        dx: 0,
        dy: (1 - e) * -38,
        scale: 1,
        localP,
      };
    }
    case 'fade-rise':
    default: {
      const e = easeOutExpo(localP);
      return {
        alpha: Math.min(1, localP * 1.6),
        dx: 0,
        dy: (1 - e) * 24,
        scale: 1,
        localP,
      };
    }
  }
}

/**
 * THE SINGLE SOURCE-OF-TRUTH CARD RENDERER.
 * Every homepage showcase card, studio editor canvas, PNG export, and exported video frame
 * calls this exact function so preview and output are guaranteed 100% identical.
 */
export function renderCardToCanvas(
  ctx: CanvasRenderingContext2D,
  card: CardDoc,
  ratio: AspectRatio,
  width: number,
  height: number,
  options?: {
    animProgress?: number; // 0..1 (1 = static final state)
    timeSec?: number; // continuous time for subtle living loops
    animationStyleOverride?: SceneAnimationStyle;
    cache?: AssetCache;
  }
): void {
  const animProgress = options?.animProgress ?? 1;
  const timeSec = options?.timeSec ?? 0;
  const animStyle = options?.animationStyleOverride ?? card.animationStyle;
  const cache = options?.cache ?? sharedAssetCache;
  const scale = Math.min(width, height) / 1080;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // 1. Background fill
  ctx.fillStyle = card.background.color;
  ctx.fillRect(0, 0, width, height);

  // 2. Background pattern
  drawBackgroundPattern(
    ctx,
    card.background.pattern,
    card.background.patternColor,
    card.background.patternOpacity,
    width,
    height
  );

  // 3. Optional background image
  if (card.background.imageUrl) {
    const rawBg = cache.images.get(card.background.imageUrl);
    if (rawBg) {
      const bgImg = getTreatedImage(
        rawBg,
        card.background.imageUrl,
        card.background.imageTreatment,
        card.background.color,
        card.accentColor,
        cache
      );
      const iw = 'naturalWidth' in bgImg ? bgImg.naturalWidth || bgImg.width : bgImg.width;
      const ih = 'naturalHeight' in bgImg ? bgImg.naturalHeight || bgImg.height : bgImg.height;
      if (iw > 0 && ih > 0) {
        const imgAspect = iw / ih;
        const boxAspect = width / height;
        let dw = width;
        let dh = height;
        let dx = 0;
        let dy = 0;
        if (imgAspect > boxAspect) {
          dh = height;
          dw = dh * imgAspect;
          dx = (width - dw) / 2;
        } else {
          dw = width;
          dh = dw / imgAspect;
          dy = (height - dh) / 2;
        }
        ctx.save();
        ctx.globalAlpha = card.background.imageOpacity;
        ctx.drawImage(bgImg, dx, dy, dw, dh);
        ctx.restore();
      }
    }
  }

  // 4. Layers in z-order
  const visibleLayers = card.layers.filter((l) => l.visible);
  visibleLayers.forEach((layer, idx) => {
    const box = resolveLayerBox(layer, ratio);
    const lx = box.x * width;
    const ly = box.y * height;
    const lw = box.w * width;
    const lh = box.h * height;

    const anim = computeLayerAnim(animStyle, idx, visibleLayers.length, animProgress, layer.role);
    if (anim.alpha <= 0.005) return;

    // Subtle parallax drift during continuous video playback
    const parallaxY =
      animProgress < 1 || timeSec > 0
        ? Math.sin(timeSec * 0.9 + idx * 0.7) * (layer.role === 'bg-display' ? 3 : 1.5) * scale
        : 0;

    ctx.save();
    ctx.globalAlpha = layer.opacity * anim.alpha;
    ctx.translate(lx + lw / 2 + anim.dx * scale, ly + lh / 2 + anim.dy * scale + parallaxY);
    if (layer.rotation !== 0) {
      ctx.rotate((layer.rotation * Math.PI) / 180);
    }
    if (anim.scale !== 1) {
      ctx.scale(anim.scale, anim.scale);
    }
    ctx.translate(-lw / 2, -lh / 2);

    if (layer.type === 'shape') {
      drawShapeLayer(ctx, layer, lw, lh, scale);
    } else if (layer.type === 'sticker') {
      drawStickerVector(
        ctx,
        layer.stickerId,
        lw,
        lh,
        layer.color,
        layer.secondaryColor,
        layer.strokeColor ?? '#121211',
        layer.labelText
      );
    } else if (layer.type === 'dataviz') {
      drawDataVizLayer(ctx, layer, lw, lh, scale, anim.localP, timeSec);
    } else if (layer.type === 'image') {
      const raw = cache.images.get(layer.src);
      const radius = (layer.borderRadius ?? 0) * scale;

      if (layer.shadowColor) {
        ctx.save();
        ctx.translate(8 * scale, 8 * scale);
        drawClipPath(ctx, layer.clipShape, lw, lh, radius);
        ctx.fillStyle = layer.shadowColor;
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      drawClipPath(ctx, layer.clipShape, lw, lh, radius);
      ctx.clip();

      if (layer.src === 'procedural:y2k-avatar') {
        // Synchronous procedural Y2K cyber-visor portrait graphic (zero decode lag)
        const bgGrad = ctx.createLinearGradient(0, 0, lw, lh);
        bgGrad.addColorStop(0, '#1B2432');
        bgGrad.addColorStop(1, '#0F131A');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, lw, lh);

        // Halftone dot backdrop
        ctx.fillStyle = 'rgba(241,238,231,0.13)';
        const dotStep = Math.max(8, Math.round(lw / 20));
        for (let dy = dotStep / 2; dy < lh; dy += dotStep) {
          for (let dx = dotStep / 2; dx < lw; dx += dotStep) {
            ctx.beginPath();
            ctx.arc(dx, dy, Math.max(1.2, dotStep * 0.14), 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Orbit ring
        ctx.strokeStyle = card.accentColor;
        ctx.lineWidth = Math.max(2, lw * 0.012);
        ctx.setLineDash([lw * 0.035, lw * 0.022]);
        ctx.beginPath();
        ctx.arc(lw * 0.5, lh * 0.5, Math.min(lw, lh) * 0.4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        const inkW = Math.max(2.5, lw * 0.015);
        ctx.strokeStyle = '#121211';
        ctx.lineWidth = inkW;

        // Shoulders
        ctx.fillStyle = card.accentColor;
        ctx.beginPath();
        ctx.ellipse(lw * 0.5, lh * 0.94, lw * 0.36, lh * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Neck
        ctx.fillStyle = '#F2ECE1';
        ctx.fillRect(lw * 0.41, lh * 0.6, lw * 0.18, lh * 0.14);
        ctx.strokeRect(lw * 0.41, lh * 0.6, lw * 0.18, lh * 0.14);

        // Head capsule
        ctx.beginPath();
        ctx.roundRect(lw * 0.28, lh * 0.24, lw * 0.44, lh * 0.41, lw * 0.12);
        ctx.fillStyle = '#F2ECE1';
        ctx.fill();
        ctx.stroke();

        // Iridescent Y2K Visor
        const visorGrad = ctx.createLinearGradient(lw * 0.24, 0, lw * 0.76, 0);
        visorGrad.addColorStop(0, '#D6FF38');
        visorGrad.addColorStop(0.5, '#29C7D9');
        visorGrad.addColorStop(1, '#FF8FCB');
        ctx.beginPath();
        ctx.roundRect(lw * 0.24, lh * 0.35, lw * 0.52, lh * 0.15, lw * 0.035);
        ctx.fillStyle = visorGrad;
        ctx.fill();
        ctx.stroke();

        // Specular streak on visor
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(2, lw * 0.014);
        ctx.beginPath();
        ctx.moveTo(lw * 0.3, lh * 0.39);
        ctx.lineTo(lw * 0.48, lh * 0.39);
        ctx.stroke();

        // Small smile
        ctx.strokeStyle = '#121211';
        ctx.lineWidth = inkW;
        ctx.beginPath();
        ctx.arc(lw * 0.5, lh * 0.54, lw * 0.07, 0.2, Math.PI - 0.2);
        ctx.stroke();

        // Corner pass stamp
        ctx.fillStyle = '#121211';
        ctx.fillRect(lw * 0.05, lh * 0.05, lw * 0.27, lh * 0.08);
        ctx.fillStyle = '#D6FF38';
        ctx.font = fontSpec('Martian Mono', 700, lw * 0.042);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('DEV // 26', lw * 0.185, lh * 0.092);
      } else if (raw) {
        const treated = getTreatedImage(
          raw,
          layer.src,
          layer.treatment,
          layer.duotoneDark ?? '#121211',
          layer.duotoneLight ?? card.accentColor,
          cache
        );
        const iw = 'naturalWidth' in treated ? treated.naturalWidth || treated.width : treated.width;
        const ih = 'naturalHeight' in treated ? treated.naturalHeight || treated.height : treated.height;
        if (iw > 0 && ih > 0) {
          const imgRatio = iw / ih;
          const boxRatio = lw / lh;
          let dw = lw;
          let dh = lh;
          let dx = 0;
          let dy = 0;
          if (layer.fit === 'cover') {
            if (imgRatio > boxRatio) {
              dh = lh;
              dw = dh * imgRatio;
              dx = (lw - dw) / 2;
            } else {
              dw = lw;
              dh = dw / imgRatio;
              dy = (lh - dh) / 2;
            }
          } else {
            if (imgRatio > boxRatio) {
              dw = lw;
              dh = dw / imgRatio;
              dy = (lh - dh) / 2;
            } else {
              dh = lh;
              dw = dh * imgRatio;
              dx = (lw - dw) / 2;
            }
          }
          ctx.drawImage(treated, dx, dy, dw, dh);
        }
      } else {
        // Graphic Y2K fallback badge when no image is set
        ctx.fillStyle = '#181817';
        ctx.fillRect(0, 0, lw, lh);
        ctx.strokeStyle = card.accentColor;
        ctx.lineWidth = Math.max(2, 3 * scale);
        ctx.strokeRect(10 * scale, 10 * scale, lw - 20 * scale, lh - 20 * scale);
        ctx.fillStyle = card.accentColor;
        ctx.font = fontSpec('Martian Mono', 700, 22 * scale);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('UPLOAD IMAGE', lw / 2, lh / 2);
      }
      ctx.restore();

      if (layer.borderColor && (layer.borderWidth ?? 0) > 0) {
        ctx.save();
        drawClipPath(ctx, layer.clipShape, lw, lh, radius);
        ctx.strokeStyle = layer.borderColor;
        ctx.lineWidth = (layer.borderWidth ?? 3) * scale;
        ctx.stroke();
        ctx.restore();
      }
    } else if (layer.type === 'text') {
      const scaledLayer =
        box.fontSizeScale !== 1
          ? { ...layer, fontSize: layer.fontSize * box.fontSizeScale }
          : layer;
      drawTextLayer(ctx, scaledLayer, lw, lh, scale, anim.localP);
    }

    ctx.restore();
  });

  // 5. Post-process print & Y2K texture effects (all pre-baked / lightweight)
  if (card.effects.halftone > 0) {
    ctx.save();
    ctx.globalAlpha = card.effects.halftone * 0.4;
    const pat = ctx.createPattern(getHalftoneTile(), 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  if (card.effects.scanlines > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${card.effects.scanlines * 0.28})`;
    const step = Math.max(4, Math.round(5 * scale));
    const drift = Math.round((timeSec * 12) % step);
    for (let y = drift; y < height; y += step) {
      ctx.fillRect(0, y, width, Math.max(1.5, 2 * scale));
    }
    ctx.restore();
  }

  if (card.effects.chromaticShift > 0) {
    // Subtle editorial print registration marks at edges
    const off = Math.round(card.effects.chromaticShift * 8 * scale);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 50, 80, 0.35)';
    ctx.lineWidth = 2 * scale;
    ctx.strokeRect(18 * scale - off, 18 * scale, width - 36 * scale, height - 36 * scale);
    ctx.strokeStyle = 'rgba(0, 220, 255, 0.35)';
    ctx.strokeRect(18 * scale + off, 18 * scale, width - 36 * scale, height - 36 * scale);
    ctx.restore();
  }

  if (card.effects.vignette > 0) {
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.32,
      width / 2,
      height / 2,
      Math.hypot(width, height) * 0.62
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${card.effects.vignette * 0.62})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  if (card.effects.grain > 0) {
    ctx.save();
    ctx.globalAlpha = card.effects.grain * 0.55;
    const pat = ctx.createPattern(getGrainTile(), 'repeat');
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  if (card.effects.frameBorder) {
    ctx.save();
    ctx.strokeStyle = card.effects.frameBorderColor || card.inkColor;
    ctx.lineWidth = Math.max(4, 10 * scale);
    ctx.strokeRect(
      ctx.lineWidth / 2,
      ctx.lineWidth / 2,
      width - ctx.lineWidth,
      height - ctx.lineWidth
    );
    ctx.restore();
  }

  ctx.restore();
}

/** Renders animated Intro or Outro card for the Recap Video Creator */
export function renderIntroOutroCanvas(
  ctx: CanvasRenderingContext2D,
  config: IntroOutroConfig,
  width: number,
  height: number,
  animProgress: number,
  isOutro: boolean
): void {
  const scale = Math.min(width, height) / 1080;
  const e = easeOutExpo(animProgress);
  ctx.save();
  ctx.fillStyle = config.bgColor;
  ctx.fillRect(0, 0, width, height);

  drawBackgroundPattern(ctx, 'grid', config.inkColor, 0.08, width, height);

  // Corner print registration ticks
  const m = 48 * scale;
  const tick = 28 * scale;
  ctx.strokeStyle = config.accentColor;
  ctx.lineWidth = 4 * scale;
  ctx.beginPath();
  ctx.moveTo(m, m + tick);
  ctx.lineTo(m, m);
  ctx.lineTo(m + tick, m);
  ctx.moveTo(width - m - tick, m);
  ctx.lineTo(width - m, m);
  ctx.lineTo(width - m, m + tick);
  ctx.moveTo(m, height - m - tick);
  ctx.lineTo(m, height - m);
  ctx.lineTo(m + tick, height - m);
  ctx.moveTo(width - m - tick, height - m);
  ctx.lineTo(width - m, height - m);
  ctx.lineTo(width - m, height - m - tick);
  ctx.stroke();

  // Giant chrome 2026 watermark behind headline
  ctx.save();
  ctx.globalAlpha = 0.12 * e;
  ctx.fillStyle = config.inkColor;
  ctx.font = fontSpec('Unbounded', 900, 260 * scale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('2026', width / 2, height / 2);
  ctx.restore();

  // Main headline with chrome fill
  ctx.save();
  ctx.globalAlpha = e;
  ctx.translate(0, (1 - e) * 32 * scale);
  drawTextLayer(
    ctx,
    {
      id: 'io-head',
      name: 'Headline',
      type: 'text',
      visible: true,
      x: 0.08,
      y: 0.34,
      w: 0.84,
      h: 0.24,
      rotation: 0,
      opacity: 1,
      content: config.headline,
      fontFamily: 'Unbounded',
      fontSize: isOutro ? 68 : 84,
      fontWeight: 900,
      letterSpacing: -0.03,
      lineHeight: 1.05,
      align: 'center',
      uppercase: true,
      color: config.inkColor,
      fillStyle: isOutro ? 'solid' : 'chrome',
      strokeColor: '#121211',
      strokeWidth: 3,
      maxLines: 2,
    },
    width * 0.84,
    height * 0.24,
    scale,
    1
  );
  ctx.restore();

  // Subline pill
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, (animProgress - 0.18) * 2));
  ctx.translate(width * 0.12, height * 0.59);
  drawTextLayer(
    ctx,
    {
      id: 'io-sub',
      name: 'Subline',
      type: 'text',
      visible: true,
      x: 0,
      y: 0,
      w: 0.76,
      h: 0.1,
      rotation: 0,
      opacity: 1,
      content: config.subline,
      fontFamily: 'Martian Mono',
      fontSize: 28,
      fontWeight: 600,
      letterSpacing: 0.04,
      lineHeight: 1.3,
      align: 'center',
      color: config.bgColor,
      bgPillColor: config.accentColor,
      bgPillPadding: 18,
      fillStyle: 'solid',
      maxLines: 2,
    },
    width * 0.76,
    height * 0.1,
    scale,
    1
  );
  ctx.restore();

  // Subtle grain
  ctx.save();
  ctx.globalAlpha = 0.2;
  const pat = ctx.createPattern(getGrainTile(), 'repeat');
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();

  ctx.restore();
}

/**
 * Composites transition from prevCanvas -> nextCanvas onto target ctx for transitionProgress in [0, 1].
 */
export function renderTransitionComposite(
  ctx: CanvasRenderingContext2D,
  prevCanvas: HTMLCanvasElement,
  nextCanvas: HTMLCanvasElement,
  transition: TransitionStyle,
  progress: number,
  width: number,
  height: number
): void {
  const p = Math.max(0, Math.min(1, progress));
  const e = 1 - Math.pow(1 - p, 3);

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  switch (transition) {
    case 'cut':
      ctx.drawImage(p < 0.5 ? prevCanvas : nextCanvas, 0, 0, width, height);
      break;

    case 'crossfade':
      ctx.drawImage(prevCanvas, 0, 0, width, height);
      ctx.globalAlpha = e;
      ctx.drawImage(nextCanvas, 0, 0, width, height);
      break;

    case 'slide-left': {
      const shift = width * e;
      ctx.drawImage(prevCanvas, -shift, 0, width, height);
      ctx.drawImage(nextCanvas, width - shift, 0, width, height);
      break;
    }

    case 'zoom-in': {
      const sPrev = 1 + 0.14 * e;
      ctx.save();
      ctx.globalAlpha = 1 - e;
      ctx.translate(width / 2, height / 2);
      ctx.scale(sPrev, sPrev);
      ctx.drawImage(prevCanvas, -width / 2, -height / 2, width, height);
      ctx.restore();

      const sNext = 0.9 + 0.1 * e;
      ctx.save();
      ctx.globalAlpha = e;
      ctx.translate(width / 2, height / 2);
      ctx.scale(sNext, sNext);
      ctx.drawImage(nextCanvas, -width / 2, -height / 2, width, height);
      ctx.restore();
      break;
    }

    case 'flash-cut': {
      ctx.drawImage(p < 0.5 ? prevCanvas : nextCanvas, 0, 0, width, height);
      const flashAlpha = p < 0.5 ? p * 2 : (1 - p) * 2;
      ctx.fillStyle = `rgba(255, 253, 246, ${flashAlpha * 0.92})`;
      ctx.fillRect(0, 0, width, height);
      break;
    }

    case 'scan-wipe': {
      const wipeY = height * e;
      ctx.drawImage(prevCanvas, 0, 0, width, height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, wipeY);
      ctx.clip();
      ctx.drawImage(nextCanvas, 0, 0, width, height);
      ctx.restore();
      // Crisp scanline bar at wipe seam
      ctx.fillStyle = '#D6FF38';
      ctx.fillRect(0, wipeY - 4, width, 8);
      break;
    }
  }

  ctx.restore();
}

export function getExportDimensions(ratio: AspectRatio, highRes = false): { width: number; height: number } {
  const base = RATIO_DIMENSIONS[ratio];
  return highRes
    ? { width: base.width * 2, height: base.height * 2 }
    : { width: base.width, height: base.height };
}
