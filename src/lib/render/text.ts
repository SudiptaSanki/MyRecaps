import type { TextLayer } from '@/types/recap';
import { fontSpec } from './fonts';

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 0,
      parseInt(clean[1] + clean[1], 16) || 0,
      parseInt(clean[2] + clean[2], 16) || 0,
    ];
  }
  const n = parseInt(clean.slice(0, 6), 16);
  if (Number.isNaN(n)) return [245, 245, 245];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${((1 << 24) + (clamp(r) << 16) + (clamp(g) << 8) + clamp(b)).toString(16).slice(1)}`;
}

/** Mixes a base hex color toward white (amount > 0) or black (amount < 0) */
function mixHex(hex: string, targetHex: string, ratio: number): string {
  const [r1, g1, b1] = hexToRgb(hex);
  const [r2, g2, b2] = hexToRgb(targetHex);
  const t = Math.max(0, Math.min(1, ratio));
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/**
 * Word-wraps text cleanly inside maxWidth, breaking long tokens (like repo slugs)
 * gracefully so nothing overflows card edges at any aspect ratio.
 */
export function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines?: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
        }
        // If single word is wider than box, truncate or split softly
        if (ctx.measureText(word).width > maxWidth) {
          let chunk = '';
          for (const ch of word) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
  }

  if (maxLines && lines.length > maxLines) {
    const sliced = lines.slice(0, maxLines);
    const last = sliced[maxLines - 1];
    sliced[maxLines - 1] = last.length > 3 ? `${last.slice(0, -1).trimEnd()}…` : `${last}…`;
    return sliced;
  }

  return lines;
}

/**
 * Draws a TextLayer with full support for Y2K chrome gradients, extruded 3D block shadows,
 * outlines, pill backgrounds, auto-shrinking to fit, and animated count-up numbers.
 */
export function drawTextLayer(
  ctx: CanvasRenderingContext2D,
  layer: TextLayer,
  boxW: number,
  boxH: number,
  scale: number,
  animProgress: number
): void {
  let displayContent = layer.content;

  // Animated count-up when animProgress < 1 and animateNumber is set
  if (typeof layer.animateNumber === 'number' && animProgress < 0.999) {
    const eased = 1 - Math.pow(1 - Math.min(1, Math.max(0, animProgress)), 3);
    const curVal = Math.round(layer.animateNumber * eased);
    displayContent = `${layer.animatePrefix ?? ''}${curVal.toLocaleString('en-US')}${layer.animateSuffix ?? ''}`;
  }

  if (layer.uppercase) {
    displayContent = displayContent.toUpperCase();
  }

  // Fit font size cleanly inside boxW / boxH if needed
  let fontSize = Math.max(10, layer.fontSize * scale);
  ctx.font = fontSpec(layer.fontFamily, layer.fontWeight, fontSize);
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${layer.letterSpacing}em`;
  }

  const paddingX = (layer.bgPillPadding ?? 0) * scale;
  const availW = Math.max(24, boxW - paddingX * 2);

  // First: shrink font size cleanly if text would exceed maxLines or boxH (prevents ugly "..." truncation)
  let lines = wrapTextLines(ctx, displayContent, availW);
  let lineStep = fontSize * layer.lineHeight;
  let totalH = lines.length * lineStep;

  let guard = 0;
  const maxAllowedLines = layer.maxLines ?? 99;
  while (
    fontSize > 9 &&
    guard < 24 &&
    (totalH > boxH * 1.04 ||
      lines.length > maxAllowedLines ||
      lines.some((l) => ctx.measureText(l).width > availW * 1.01))
  ) {
    fontSize *= 0.91;
    ctx.font = fontSpec(layer.fontFamily, layer.fontWeight, fontSize);
    lines = wrapTextLines(ctx, displayContent, availW);
    lineStep = fontSize * layer.lineHeight;
    totalH = lines.length * lineStep;
    guard++;
  }

  // Final safety cap if text is extremely long even at minimum size
  if (layer.maxLines && lines.length > layer.maxLines) {
    lines = wrapTextLines(ctx, displayContent, availW, layer.maxLines);
    totalH = lines.length * lineStep;
  }

  ctx.textBaseline = 'top';
  ctx.textAlign = layer.align;

  const anchorX =
    layer.align === 'center'
      ? boxW / 2
      : layer.align === 'right'
        ? boxW - paddingX
        : paddingX;

  const startY = Math.max(0, (boxH - totalH) / 2);

  // Optional label pill / sticker background behind text
  if (layer.bgPillColor) {
    const pad = (layer.bgPillPadding ?? 14) * scale;
    const maxLineW = Math.max(...lines.map((l) => ctx.measureText(l).width), 20);
    const pillW = Math.min(boxW, maxLineW + pad * 2);
    const pillH = totalH + pad * 1.1;
    const pillX =
      layer.align === 'center'
        ? (boxW - pillW) / 2
        : layer.align === 'right'
          ? boxW - pillW
          : 0;
    const pillY = startY - pad * 0.55;
    ctx.fillStyle = layer.bgPillColor;
    ctx.fillRect(pillX, pillY, pillW, pillH);
  }

  lines.forEach((line, idx) => {
    const y = startY + idx * lineStep;

    // Extruded Y2K block shadow
    if (layer.fillStyle === 'extrude') {
      const steps = Math.max(4, Math.round(7 * scale));
      const extColor = layer.shadowColor ?? '#121211';
      ctx.fillStyle = extColor;
      for (let s = steps; s >= 1; s--) {
        ctx.fillText(line, anchorX + s * 1.15 * scale, y + s * 1.15 * scale);
      }
    } else if (layer.shadowColor) {
      ctx.fillStyle = layer.shadowColor;
      ctx.fillText(
        line,
        anchorX + (layer.shadowOffsetX ?? 4) * scale,
        y + (layer.shadowOffsetY ?? 4) * scale
      );
    }

    if (layer.fillStyle === 'chrome') {
      // Dynamic anodized liquid chrome: pure silver when color is white/near-white,
      // tinted metallic chrome when user chooses any custom color!
      const base = layer.color || '#FFFDF6';
      const [br, bg, bb] = hexToRgb(base);
      const isNeutralLight = Math.max(br, bg, bb) - Math.min(br, bg, bb) < 28 && (br + bg + bb) / 3 > 200;

      const grad = ctx.createLinearGradient(0, y, 0, y + fontSize);
      if (isNeutralLight) {
        grad.addColorStop(0.0, '#FFFFFF');
        grad.addColorStop(0.28, '#D7DBE2');
        grad.addColorStop(0.49, '#575C66');
        grad.addColorStop(0.52, '#F7F8FA');
        grad.addColorStop(0.76, '#A6ACB8');
        grad.addColorStop(1.0, '#262930');
      } else {
        grad.addColorStop(0.0, mixHex(base, '#FFFFFF', 0.85));
        grad.addColorStop(0.28, mixHex(base, '#FFFFFF', 0.25));
        grad.addColorStop(0.49, mixHex(base, '#0B0C10', 0.58));
        grad.addColorStop(0.52, mixHex(base, '#FFFFFF', 0.72));
        grad.addColorStop(0.76, base);
        grad.addColorStop(1.0, mixHex(base, '#0B0C10', 0.72));
      }

      // Subtle chrome back-extrusion
      ctx.save();
      ctx.fillStyle = '#121211';
      for (let s = 4; s >= 1; s--) {
        ctx.fillText(line, anchorX + s * scale, y + s * 1.2 * scale);
      }
      ctx.restore();

      ctx.fillStyle = grad;
      ctx.fillText(line, anchorX, y);

      ctx.lineWidth = Math.max(1.5, (layer.strokeWidth ?? 2.5) * scale);
      ctx.strokeStyle = layer.strokeColor ?? '#121211';
      ctx.lineJoin = 'round';
      ctx.strokeText(line, anchorX, y);
    } else if (layer.fillStyle === 'gold-crimson') {
      // Dynamic editorial metallic gradient: preserves iconic gold->crimson for default #F6C87D,
      // and smoothly generates a rich multi-stop gradient in ANY color the user picks!
      const base = (layer.color || '#F6C87D').toUpperCase();
      const isDefaultGold = base === '#F6C87D';

      const grad = ctx.createLinearGradient(0, y, 0, y + fontSize);
      if (isDefaultGold) {
        grad.addColorStop(0.0, '#FFF2C6');
        grad.addColorStop(0.38, '#F6C87D');
        grad.addColorStop(0.75, '#E4523A');
        grad.addColorStop(1.0, '#B91C1C');
      } else {
        grad.addColorStop(0.0, mixHex(base, '#FFFFFF', 0.65));
        grad.addColorStop(0.38, base);
        grad.addColorStop(0.76, mixHex(base, '#120C14', 0.36));
        grad.addColorStop(1.0, mixHex(base, '#0D0807', 0.62));
      }

      // Deep offset shadow
      ctx.save();
      ctx.fillStyle = '#0D0807';
      for (let s = 5; s >= 1; s--) {
        ctx.fillText(line, anchorX + s * 1.2 * scale, y + s * 1.2 * scale);
      }
      ctx.restore();

      ctx.fillStyle = grad;
      ctx.fillText(line, anchorX, y);

      ctx.lineWidth = Math.max(2, (layer.strokeWidth ?? 3) * scale);
      ctx.strokeStyle = layer.strokeColor ?? '#0D0807';
      ctx.lineJoin = 'round';
      ctx.strokeText(line, anchorX, y);
    } else if (layer.fillStyle === 'outline') {
      ctx.lineWidth = Math.max(2, (layer.strokeWidth ?? 3) * scale);
      ctx.strokeStyle = layer.color;
      ctx.lineJoin = 'round';
      ctx.strokeText(line, anchorX, y);
    } else {
      if (layer.strokeColor && (layer.strokeWidth ?? 0) > 0) {
        ctx.lineWidth = (layer.strokeWidth ?? 2) * scale * 2;
        ctx.strokeStyle = layer.strokeColor;
        ctx.lineJoin = 'round';
        ctx.strokeText(line, anchorX, y);
      }
      ctx.fillStyle = layer.color;
      ctx.fillText(line, anchorX, y);
    }
  });

  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';
  }
}

/** Deterministic barcode bars derived from a string (e.g. GitHub user ID or username) */
export function drawDeterministicBarcode(
  ctx: CanvasRenderingContext2D,
  seedText: string,
  x: number,
  y: number,
  w: number,
  h: number,
  barColor: string,
  bgColor?: string
): void {
  ctx.save();
  if (bgColor) {
    ctx.fillStyle = bgColor;
    ctx.fillRect(x, y, w, h);
  }
  ctx.fillStyle = barColor;

  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i++) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const barCount = 34;
  const padX = w * 0.05;
  const padY = h * 0.1;
  const usableW = w - padX * 2;
  const usableH = h - padY * 2;

  const weights: number[] = [];
  for (let i = 0; i < barCount; i++) {
    hash = Math.imul(hash ^ (i * 2654435761), 1597334677);
    const bw = 1 + (Math.abs(hash) % 3);
    const gap = 1 + (Math.abs(hash >> 4) % 2);
    weights.push(bw, gap);
  }
  const total = weights.reduce((a, b) => a + b, 0);
  const unit = usableW / total;

  let curX = x + padX;
  for (let i = 0; i < weights.length; i += 2) {
    const bw = weights[i] * unit;
    const gap = weights[i + 1] * unit;
    ctx.fillRect(curX, y + padY, Math.max(1, bw), usableH);
    curX += bw + gap;
  }
  ctx.restore();
}
