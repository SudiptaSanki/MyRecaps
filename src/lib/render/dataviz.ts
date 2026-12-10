import QRCode from 'qrcode';
import type { ContributionDay, DataVizLayer, LanguageShare } from '@/types/recap';
import { drawDeterministicBarcode } from './text';

const qrMatrixCache = new Map<string, { size: number; data: Uint8Array }>();

function getQrMatrix(text: string): { size: number; data: Uint8Array } | null {
  const safe = text.trim() || 'https://github.com';
  const cached = qrMatrixCache.get(safe);
  if (cached) return cached;
  try {
    const qr = QRCode.create(safe, { errorCorrectionLevel: 'M' });
    const entry = { size: qr.modules.size, data: qr.modules.data };
    qrMatrixCache.set(safe, entry);
    return entry;
  } catch {
    return null;
  }
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

/**
 * Draws rich, original Y2K data-driven graphics directly on Canvas 2D.
 * Used identically in live previews, PNG exports, and every exported video frame.
 */
export function drawDataVizLayer(
  ctx: CanvasRenderingContext2D,
  layer: DataVizLayer,
  w: number,
  h: number,
  scale: number,
  animProgress: number,
  timeSec: number
): void {
  const p = easeOutCubic(animProgress);
  ctx.save();

  switch (layer.vizKind) {
    case 'contribution-heatmap': {
      // CRT monitor bezel + phosphor contribution grid
      const bezel = Math.round(14 * scale);
      ctx.fillStyle = layer.surfaceColor;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = layer.primaryColor;
      ctx.lineWidth = Math.max(2, 3 * scale);
      ctx.strokeRect(0, 0, w, h);

      // CRT header strip
      const barH = Math.round(34 * scale);
      ctx.fillStyle = layer.primaryColor;
      ctx.fillRect(0, 0, w, barH);
      ctx.fillStyle = layer.surfaceColor;
      ctx.font = `700 ${Math.round(15 * scale)}px "Martian Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('CRT-2026 // CONTRIBUTION MATRIX', bezel, barH / 2 + 1);
      ctx.textAlign = 'right';
      ctx.fillText(String(layer.payload.period ?? '2026'), w - bezel, barH / 2 + 1);

      const days = (layer.payload.days as ContributionDay[] | undefined) ?? [];
      const innerX = bezel;
      const innerY = barH + bezel;
      const innerW = w - bezel * 2;
      const innerH = h - barH - bezel * 2;

      // 52 cols x 7 rows (or 26 cols x 7 on narrow boxes)
      const cols = Math.max(12, Math.min(52, Math.ceil(days.length / 7) || 52));
      const rows = 7;
      const gap = Math.max(2, Math.round(3 * scale));
      const cellW = (innerW - gap * (cols - 1)) / cols;
      const cellH = (innerH - gap * (rows - 1)) / rows;
      const visibleCols = Math.ceil(cols * Math.max(0.05, p));

      const levels = [
        'rgba(255,255,255,0.07)',
        layer.secondaryColor,
        layer.accentColor,
        layer.primaryColor,
        '#FFFFFF',
      ];

      for (let c = 0; c < visibleCols; c++) {
        for (let r = 0; r < rows; r++) {
          const idx = c * 7 + r;
          const day = days[idx];
          const lvl = day ? day.level : 0;
          ctx.fillStyle = levels[lvl] ?? levels[0];
          const cx = innerX + c * (cellW + gap);
          const cy = innerY + r * (cellH + gap);
          ctx.fillRect(cx, cy, Math.max(2, cellW), Math.max(2, cellH));
        }
      }
      break;
    }

    case 'monthly-bars': {
      const months = (layer.payload.months as number[] | undefined) ?? [];
      const labels = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
      const maxVal = Math.max(1, ...months);
      const count = months.length || 12;
      const pad = Math.round(14 * scale);
      const gap = Math.round(8 * scale);
      const barW = (w - pad * 2 - gap * (count - 1)) / count;
      const chartH = h - pad * 2 - 26 * scale;

      // Baseline
      ctx.strokeStyle = layer.secondaryColor;
      ctx.lineWidth = Math.max(1.5, 2 * scale);
      ctx.beginPath();
      ctx.moveTo(pad, pad + chartH);
      ctx.lineTo(w - pad, pad + chartH);
      ctx.stroke();

      for (let i = 0; i < count; i++) {
        const val = months[i] ?? 0;
        const barProgress = easeOutCubic(Math.min(1, Math.max(0, animProgress * 1.4 - i * 0.04)));
        const bh = Math.max(4 * scale, (val / maxVal) * chartH * barProgress);
        const bx = pad + i * (barW + gap);
        const by = pad + chartH - bh;
        const isPeak = val === maxVal && val > 0;
        ctx.fillStyle = isPeak ? layer.accentColor : layer.primaryColor;
        ctx.fillRect(bx, by, barW, bh);

        ctx.fillStyle = layer.textColor;
        ctx.font = `700 ${Math.round(13 * scale)}px "Martian Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(labels[i] ?? '', bx + barW / 2, pad + chartH + 6 * scale);
      }
      break;
    }

    case 'language-windows': {
      // Original classic desktop OS overlapping windows for top languages
      const langs = ((layer.payload.languages as LanguageShare[] | undefined) ?? []).slice(0, 4);
      if (langs.length === 0) break;

      const count = langs.length;
      const rowH = Math.min(h / count - 10 * scale, 130 * scale);
      const stepY = (h - rowH) / Math.max(1, count - 1);

      langs.forEach((lang, idx) => {
        const itemP = easeOutCubic(Math.min(1, Math.max(0, animProgress * 1.6 - idx * 0.14)));
        const winW = w * 0.88;
        const winX = (idx % 2 === 0 ? 0 : w - winW) * 0.85;
        const winY = idx * stepY + (1 - itemP) * 28 * scale;

        ctx.save();
        ctx.globalAlpha = Math.min(1, itemP * 1.3);

        // Hard offset shadow
        ctx.fillStyle = '#121211';
        ctx.fillRect(winX + 7 * scale, winY + 7 * scale, winW, rowH);

        // Window body
        ctx.fillStyle = layer.surfaceColor;
        ctx.fillRect(winX, winY, winW, rowH);
        ctx.strokeStyle = '#121211';
        ctx.lineWidth = Math.max(2, 3 * scale);
        ctx.strokeRect(winX, winY, winW, rowH);

        // Title bar
        const titleH = Math.round(30 * scale);
        ctx.fillStyle = idx === 0 ? layer.accentColor : layer.primaryColor;
        ctx.fillRect(winX, winY, winW, titleH);
        ctx.strokeRect(winX, winY, winW, titleH);

        ctx.fillStyle = idx === 0 ? '#121211' : layer.surfaceColor;
        ctx.font = `700 ${Math.round(14 * scale)}px "Silkscreen", monospace`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`0${idx + 1}_${lang.name.toUpperCase()}.SYS`, winX + 12 * scale, winY + titleH / 2 + 1);

        // Close box
        const box = titleH * 0.56;
        ctx.fillStyle = layer.surfaceColor;
        ctx.fillRect(winX + winW - box - 8 * scale, winY + (titleH - box) / 2, box, box);
        ctx.strokeRect(winX + winW - box - 8 * scale, winY + (titleH - box) / 2, box, box);

        // Progress bar track
        const barX = winX + 16 * scale;
        const barY = winY + titleH + (rowH - titleH) * 0.36;
        const barW = winW - 110 * scale;
        const barH = Math.max(14 * scale, (rowH - titleH) * 0.36);

        ctx.fillStyle = '#E6E2D9';
        ctx.fillRect(barX, barY, barW, barH);
        ctx.strokeRect(barX, barY, barW, barH);

        // Segmented pixel blocks fill
        const fillW = barW * (lang.percentage / 100) * itemP;
        ctx.fillStyle = lang.color || layer.accentColor;
        const segW = Math.max(8, 12 * scale);
        for (let sx = 0; sx < fillW - 2; sx += segW + 3 * scale) {
          ctx.fillRect(barX + 2 + sx, barY + 2, Math.min(segW, fillW - sx - 2), barH - 4);
        }

        // Percentage readout
        ctx.fillStyle = layer.textColor;
        ctx.font = `700 ${Math.round(22 * scale)}px "Martian Mono", monospace`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${Math.round(lang.percentage * itemP)}%`, winX + winW - 14 * scale, barY + barH / 2 + 1);

        ctx.restore();
      });
      break;
    }

    case 'cd-disc-graphic': {
      // Burned CD-R disc rotating gently
      const cx = w / 2;
      const cy = h / 2;
      const r = Math.min(w, h) * 0.46;
      const angle = timeSec * 0.55 + (1 - p) * -1.4;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);

      // Disc metallic rainbow sheen
      const grad = ctx.createConicGradient(0, 0, 0);
      grad.addColorStop(0.0, '#F5F6F8');
      grad.addColorStop(0.16, layer.accentColor);
      grad.addColorStop(0.32, '#FFFFFF');
      grad.addColorStop(0.48, '#8E94A0');
      grad.addColorStop(0.64, layer.secondaryColor);
      grad.addColorStop(0.82, '#E5E7EB');
      grad.addColorStop(1.0, '#F5F6F8');

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = Math.max(2, 4 * scale);
      ctx.strokeStyle = '#121211';
      ctx.stroke();

      // Grooves
      ctx.strokeStyle = 'rgba(18,18,17,0.16)';
      ctx.lineWidth = 1.5 * scale;
      for (const frac of [0.88, 0.76, 0.62, 0.44]) {
        ctx.beginPath();
        ctx.arc(0, 0, r * frac, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Marker label written on disc
      const label = String(layer.payload.discLabel ?? 'OSS MIX 2026');
      ctx.fillStyle = layer.primaryColor;
      ctx.font = `400 ${Math.round(r * 0.16)}px "Permanent Marker", cursive`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label.slice(0, 18), 0, -r * 0.58);

      ctx.font = `700 ${Math.round(r * 0.09)}px "Martian Mono", monospace`;
      ctx.fillStyle = '#121211';
      ctx.fillText('CD-R 700MB · 80MIN · 2026', 0, r * 0.62);

      // Clear inner ring & spindle hole
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fill();
      ctx.lineWidth = 2.5 * scale;
      ctx.strokeStyle = '#121211';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = layer.surfaceColor;
      ctx.fill();
      ctx.stroke();

      ctx.restore();
      break;
    }

    case 'receipt-list': {
      // Thermal paper receipt with zig-zag torn top & bottom edges and itemized rows
      const items = (layer.payload.items as Array<{ label: string; value: string }> | undefined) ?? [];
      const tooth = Math.round(14 * scale);
      const visibleH = h * Math.max(0.12, p);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, visibleH);
      ctx.clip();

      // Paper shape with torn bottom
      ctx.fillStyle = layer.surfaceColor;
      ctx.beginPath();
      ctx.moveTo(0, tooth);
      for (let x = 0; x < w; x += tooth * 2) {
        ctx.lineTo(x + tooth, 0);
        ctx.lineTo(Math.min(w, x + tooth * 2), tooth);
      }
      ctx.lineTo(w, h - tooth);
      for (let x = w; x > 0; x -= tooth * 2) {
        ctx.lineTo(Math.max(0, x - tooth), h);
        ctx.lineTo(Math.max(0, x - tooth * 2), h - tooth);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#121211';
      ctx.lineWidth = Math.max(1.5, 2.5 * scale);
      ctx.stroke();

      const padX = Math.round(28 * scale);
      let y = tooth + 24 * scale;

      // Dashed rule
      const drawDash = (dy: number) => {
        ctx.strokeStyle = 'rgba(18,18,17,0.38)';
        ctx.setLineDash([6 * scale, 5 * scale]);
        ctx.lineWidth = 1.5 * scale;
        ctx.beginPath();
        ctx.moveTo(padX, dy);
        ctx.lineTo(w - padX, dy);
        ctx.stroke();
        ctx.setLineDash([]);
      };

      ctx.fillStyle = layer.textColor;
      ctx.font = `700 ${Math.round(16 * scale)}px "Martian Mono", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('ITEMIZED 2026 LOG', padX, y);
      ctx.textAlign = 'right';
      ctx.fillText('QTY', w - padX, y);
      y += 28 * scale;
      drawDash(y);
      y += 18 * scale;

      const rowH = Math.min(52 * scale, (h - tooth * 2 - 140 * scale) / Math.max(1, items.length));
      items.forEach((item) => {
        ctx.fillStyle = layer.textColor;
        ctx.font = `500 ${Math.round(17 * scale)}px "Martian Mono", monospace`;
        ctx.textAlign = 'left';
        ctx.fillText(item.label.toUpperCase().slice(0, 24), padX, y);
        ctx.font = `700 ${Math.round(19 * scale)}px "Martian Mono", monospace`;
        ctx.textAlign = 'right';
        ctx.fillText(item.value, w - padX, y);
        y += rowH;
      });

      drawDash(y + 4 * scale);
      y += 16 * scale;
      ctx.fillStyle = layer.accentColor;
      ctx.font = `700 ${Math.round(16 * scale)}px "Martian Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText('PAID IN COMMITS · THANK YOU', w / 2, y);

      ctx.restore();
      break;
    }

    case 'barcode-graphic': {
      const mode = String(layer.payload.mode ?? 'barcode');
      const url = String(layer.payload.url ?? 'https://github.com');
      const code = String(layer.payload.code ?? url.replace(/^https?:\/\//i, ''));

      if (mode === 'qr') {
        // Real scannable ISO QR code centered inside bounding box with crisp quiet zone!
        const matrix = getQrMatrix(url);
        const labelReserve = code ? Math.max(14, 18 * scale) : 0;
        const qrBoxSize = Math.max(24, Math.min(w, h - labelReserve));
        const ox = (w - qrBoxSize) / 2;
        const oy = Math.max(0, (h - labelReserve - qrBoxSize) / 2);

        // Clean high-contrast quiet-zone plate so every phone camera scans effortlessly
        ctx.fillStyle = layer.surfaceColor || '#FFFFFF';
        ctx.fillRect(ox, oy, qrBoxSize, qrBoxSize);

        if (matrix) {
          const quiet = 2;
          const totalModules = matrix.size + quiet * 2;
          const cell = qrBoxSize / totalModules;
          ctx.fillStyle = layer.primaryColor || '#121211';
          for (let r = 0; r < matrix.size; r++) {
            for (let c = 0; c < matrix.size; c++) {
              if (matrix.data[r * matrix.size + c]) {
                ctx.fillRect(
                  ox + (c + quiet) * cell,
                  oy + (r + quiet) * cell,
                  Math.ceil(cell),
                  Math.ceil(cell)
                );
              }
            }
          }
        }

        if (code) {
          ctx.fillStyle = layer.textColor;
          ctx.font = `600 ${Math.round(13 * scale)}px "Martian Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(code.slice(0, 26), w / 2, h, w);
        }
      } else {
        // Editorial barcode seeded deterministically from the target URL / code
        drawDeterministicBarcode(ctx, url || code, 0, 0, w, h * 0.78, layer.primaryColor, layer.surfaceColor);
        ctx.fillStyle = layer.textColor;
        ctx.font = `600 ${Math.round(14 * scale)}px "Martian Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(code.slice(0, 26), w / 2, h, w);
      }
      break;
    }

    case 'signal-bars': {
      // Flip-phone LCD signal bars representing monthly rhythm
      const values = (layer.payload.months as number[] | undefined) ?? [3, 5, 4, 8, 6, 9, 7, 10, 6, 8, 7, 5];
      const max = Math.max(1, ...values);
      ctx.fillStyle = layer.surfaceColor;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = layer.primaryColor;
      ctx.lineWidth = Math.max(2, 3 * scale);
      ctx.strokeRect(0, 0, w, h);

      const pad = 16 * scale;
      const gap = 8 * scale;
      const barW = (w - pad * 2 - gap * (values.length - 1)) / values.length;
      const usableH = h - pad * 2 - 22 * scale;
      const steps = 8;

      values.forEach((v, i) => {
        const filled = Math.round(((v / max) * steps) * p);
        const bx = pad + i * (barW + gap);
        const segH = usableH / steps - 3 * scale;
        for (let s = 0; s < steps; s++) {
          const sy = pad + usableH - (s + 1) * (segH + 3 * scale);
          ctx.fillStyle = s < filled ? layer.primaryColor : 'rgba(18,18,17,0.12)';
          ctx.fillRect(bx, sy, barW, segH);
        }
      });

      ctx.fillStyle = layer.primaryColor;
      ctx.font = `700 ${Math.round(13 * scale)}px "Silkscreen", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText('SIGNAL: 12-MONTH CADENCE', pad, h - 6 * scale);
      break;
    }

    case 'hit-counter': {
      // Early-2000s retro web odometer visitor counter
      const num = Number(layer.payload.count ?? 0);
      const shown = Math.round(num * p);
      const digits = String(shown).padStart(7, '0');
      const count = digits.length;
      const pad = 10 * scale;
      const gap = 6 * scale;
      const cellW = (w - pad * 2 - gap * (count - 1)) / count;
      const cellH = h - pad * 2;

      ctx.fillStyle = '#121211';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = layer.accentColor;
      ctx.lineWidth = Math.max(2, 3 * scale);
      ctx.strokeRect(0, 0, w, h);

      for (let i = 0; i < count; i++) {
        const cx = pad + i * (cellW + gap);
        ctx.fillStyle = '#1E1F22';
        ctx.fillRect(cx, pad, cellW, cellH);
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx, pad, cellW, cellH);

        ctx.fillStyle = layer.primaryColor;
        ctx.font = `700 ${Math.round(Math.min(cellW * 0.9, cellH * 0.72))}px "VT323", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(digits[i], cx + cellW / 2, pad + cellH / 2 + 2 * scale);
      }
      break;
    }

    case 'quiz-bars': {
      const reasons = (layer.payload.reasons as string[] | undefined) ?? [];
      const rowH = h / Math.max(1, reasons.length);
      reasons.slice(0, 3).forEach((reason, i) => {
        const ry = i * rowH;
        const itemP = easeOutCubic(Math.min(1, Math.max(0, animProgress * 1.5 - i * 0.16)));
        ctx.fillStyle = layer.surfaceColor;
        ctx.fillRect(0, ry + 4 * scale, w * itemP, rowH - 10 * scale);
        ctx.strokeStyle = '#121211';
        ctx.lineWidth = Math.max(2, 2.5 * scale);
        ctx.strokeRect(0, ry + 4 * scale, Math.max(4, w * itemP), rowH - 10 * scale);

        if (itemP > 0.35) {
          ctx.fillStyle = layer.textColor;
          ctx.font = `700 ${Math.round(16 * scale)}px "Martian Mono", monospace`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(`✓ ${reason.slice(0, 42)}`, 14 * scale, ry + (rowH - 2 * scale) / 2);
        }
      });
      break;
    }
  }

  ctx.restore();
}
