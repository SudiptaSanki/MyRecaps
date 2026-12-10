import type { StickerId } from '@/types/recap';

export interface StickerCatalogItem {
  id: StickerId;
  name: string;
  defaultColor: string;
  defaultSecondary: string;
  defaultLabel?: string;
}

export const STICKER_CATALOG: StickerCatalogItem[] = [
  { id: 'chrome-star', name: 'Chrome Star', defaultColor: '#F7F7F5', defaultSecondary: '#5E636B' },
  { id: 'four-point-star', name: 'Y2K 4-Point', defaultColor: '#D6FF38', defaultSecondary: '#121211' },
  { id: 'star-trio', name: 'Bubble Star Trio', defaultColor: '#F8F7EE', defaultSecondary: '#121211' },
  { id: 'pixel-comet-star', name: 'Pixel Comet Trail', defaultColor: '#F8F7EE', defaultSecondary: '#121211' },
  { id: 'thin-cross-star', name: 'Hairline Glint', defaultColor: '#FFFDF8', defaultSecondary: '#FFFDF8' },
  { id: 'burst-badge', name: 'Starburst Seal', defaultColor: '#FF4A12', defaultSecondary: '#FFFDF6', defaultLabel: '2026' },
  { id: 'cursor-arrow', name: 'Retro Cursor', defaultColor: '#FFFDF6', defaultSecondary: '#121211' },
  { id: 'cd-disc', name: 'CD-R Mini', defaultColor: '#E5E7EB', defaultSecondary: '#29C7D9' },
  { id: 'floppy-disk', name: '3.5" Floppy', defaultColor: '#121211', defaultSecondary: '#D6FF38' },
  { id: 'wireframe-globe', name: 'Net Globe', defaultColor: '#29C7D9', defaultSecondary: '#121211' },
  { id: 'barcode-strip', name: 'Barcode', defaultColor: '#121211', defaultSecondary: '#FFFDF6' },
  { id: 'pixel-heart', name: 'Pixel Heart', defaultColor: '#FF4A12', defaultSecondary: '#121211' },
  { id: 'warning-tape', name: 'Hazard Tape', defaultColor: '#FFA51F', defaultSecondary: '#121211', defaultLabel: 'SHIPPED IN 2026' },
  { id: 'lightning-bolt', name: 'Volt Bolt', defaultColor: '#D6FF38', defaultSecondary: '#121211' },
  { id: 'retro-window-tag', name: 'OS Window', defaultColor: '#F1EEE7', defaultSecondary: '#121211', defaultLabel: 'RECAP.EXE' },
  { id: 'spiral-ring', name: 'Orbit Ring', defaultColor: '#FFFDF6', defaultSecondary: '#FF8FCB' },
  { id: 'flame-cutout', name: 'Streak Flame', defaultColor: '#FF4A12', defaultSecondary: '#FFA51F' },
  { id: 'smiley-pixel', name: 'Acid Smile', defaultColor: '#D6FF38', defaultSecondary: '#121211' },
  { id: 'check-badge', name: 'Verified Seal', defaultColor: '#A8F0C6', defaultSecondary: '#121211', defaultLabel: 'VERIFIED' },
  { id: 'oval-y2k-frame', name: 'Y2K Capsule', defaultColor: '#FFFDF6', defaultSecondary: '#121211', defaultLabel: 'Y2K' },
  { id: 'arrow-zigzag', name: 'Zigzag Arrow', defaultColor: '#FF8FCB', defaultSecondary: '#121211' },
  { id: 'ink-flourish', name: 'Calligraphy Flourish', defaultColor: '#171512', defaultSecondary: '#B92B20' },
  { id: 'wax-seal', name: 'Wax Seal', defaultColor: '#B92B20', defaultSecondary: '#F6E6BA', defaultLabel: '26' },
  { id: 'hanko-stamp', name: 'Hanko Ink Stamp', defaultColor: '#C81E2B', defaultSecondary: '#F6F1E6', defaultLabel: '2026' },
  { id: 'brush-swoosh', name: 'Sumi Brush Stroke', defaultColor: '#121111', defaultSecondary: '#C81E2B' },
  { id: 'quill-nib', name: 'Calligraphy Nib', defaultColor: '#E8C677', defaultSecondary: '#121211' },
];

/**
 * Draws original procedural Y2K vector stickers directly onto Canvas 2D
 * inside bounding box (0, 0, w, h). Zero external image dependencies.
 */
export function drawStickerVector(
  ctx: CanvasRenderingContext2D,
  id: StickerId,
  w: number,
  h: number,
  primary: string,
  secondary: string,
  strokeColor = '#121211',
  labelText?: string
): void {
  ctx.save();
  const cx = w / 2;
  const cy = h / 2;
  const r = Math.min(w, h) * 0.46;
  const lw = Math.max(2, Math.min(w, h) * 0.035);

  switch (id) {
    case 'chrome-star': {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.28, primary);
      grad.addColorStop(0.5, secondary);
      grad.addColorStop(0.74, '#F4F5F7');
      grad.addColorStop(1, '#26292E');
      ctx.beginPath();
      const spikes = 5;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? r : r * 0.44;
        const a = (i * Math.PI) / spikes - Math.PI / 2;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = strokeColor;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Inner specular highlight
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.68);
      ctx.lineTo(cx + r * 0.12, cy - r * 0.14);
      ctx.lineTo(cx - r * 0.12, cy - r * 0.14);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fill();
      break;
    }

    case 'four-point-star': {
      ctx.beginPath();
      ctx.moveTo(cx, cy - r);
      ctx.quadraticCurveTo(cx + r * 0.12, cy - r * 0.12, cx + r, cy);
      ctx.quadraticCurveTo(cx + r * 0.12, cy + r * 0.12, cx, cy + r);
      ctx.quadraticCurveTo(cx - r * 0.12, cy + r * 0.12, cx - r, cy);
      ctx.quadraticCurveTo(cx - r * 0.12, cy - r * 0.12, cx, cy - r);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = strokeColor;
      ctx.stroke();
      break;
    }

    case 'star-trio': {
      const drawFiveStar = (sx: number, sy: number, sr: number, rot: number) => {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? sr : sr * 0.44;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = primary;
        ctx.fill();
        ctx.lineWidth = Math.max(2, sr * 0.085);
        ctx.strokeStyle = strokeColor;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();
      };
      const baseR = Math.min(w * 0.2, h * 0.42);
      drawFiveStar(w * 0.24, h * 0.64, baseR * 0.86, -0.18);
      drawFiveStar(w * 0.5, h * 0.46, baseR * 1.12, 0);
      drawFiveStar(w * 0.76, h * 0.64, baseR * 0.86, 0.18);
      break;
    }

    case 'pixel-comet-star': {
      // Sweeping stepped-pixel shooting star arc (classic Y2K acid-cover detail)
      const cell = Math.max(4, Math.round(Math.min(w, h) * 0.055));
      const steps = 18;
      // Draw crisp black border behind stepped blocks, then cream fill
      const pts: Array<{ px: number; py: number; sz: number }> = [];
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1);
        const px = w * (0.06 + t * 0.72);
        const py = h * (0.72 + Math.sin(t * Math.PI) * 0.14 - t * 0.36);
        const sz = cell * (0.65 + t * 1.35);
        pts.push({ px, py, sz });
      }
      ctx.fillStyle = strokeColor;
      for (const p of pts) {
        ctx.fillRect(p.px - 2, p.py - 2, p.sz + 4, p.sz + 4);
      }
      ctx.fillStyle = primary;
      for (const p of pts) {
        ctx.fillRect(p.px, p.py, p.sz, p.sz);
      }
      // Pixelated star head on the right
      const hx = w * 0.82;
      const hy = h * 0.44;
      const hr = Math.min(w * 0.16, h * 0.38);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? hr : hr * 0.45;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const sx = Math.round((hx + Math.cos(a) * rad) / 4) * 4;
        const sy = Math.round((hy + Math.sin(a) * rad) / 4) * 4;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.lineWidth = Math.max(2, hr * 0.08);
      ctx.strokeStyle = strokeColor;
      ctx.stroke();
      break;
    }

    case 'thin-cross-star': {
      // Crisp editorial hairline 4-point cross sparkle
      const armX = w * 0.48;
      const armY = h * 0.48;
      ctx.strokeStyle = primary;
      ctx.lineWidth = Math.max(1.5, Math.min(w, h) * 0.025);
      ctx.beginPath();
      ctx.moveTo(cx - armX, cy);
      ctx.lineTo(cx + armX, cy);
      ctx.moveTo(cx, cy - armY);
      ctx.lineTo(cx, cy + armY);
      ctx.stroke();
      // Tiny diamond core
      const core = Math.min(w, h) * 0.12;
      ctx.beginPath();
      ctx.moveTo(cx, cy - core);
      ctx.lineTo(cx + core * 0.55, cy);
      ctx.lineTo(cx, cy + core);
      ctx.lineTo(cx - core * 0.55, cy);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();
      break;
    }

    case 'burst-badge': {
      const teeth = 16;
      ctx.beginPath();
      for (let i = 0; i < teeth * 2; i++) {
        const rad = i % 2 === 0 ? r : r * 0.78;
        const a = (i * Math.PI) / teeth;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = strokeColor;
      ctx.stroke();

      const text = (labelText || '2026').slice(0, 10);
      ctx.fillStyle = secondary;
      ctx.font = `800 ${Math.round(r * 0.31)}px "Syne", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, cy, r * 1.32);
      break;
    }

    case 'cursor-arrow': {
      ctx.beginPath();
      ctx.moveTo(w * 0.18, h * 0.1);
      ctx.lineTo(w * 0.18, h * 0.84);
      ctx.lineTo(w * 0.38, h * 0.66);
      ctx.lineTo(w * 0.54, h * 0.92);
      ctx.lineTo(w * 0.68, h * 0.85);
      ctx.lineTo(w * 0.52, h * 0.58);
      ctx.lineTo(w * 0.82, h * 0.58);
      ctx.closePath();
      // Hard pixel offset shadow
      ctx.save();
      ctx.translate(lw * 1.4, lw * 1.4);
      ctx.fillStyle = secondary;
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = primary;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = strokeColor;
      ctx.lineJoin = 'miter';
      ctx.stroke();
      break;
    }

    case 'cd-disc': {
      // Metallic disc with subtle iridescent sheen
      const grad = ctx.createConicGradient(-0.6, cx, cy);
      grad.addColorStop(0, '#F5F6F8');
      grad.addColorStop(0.18, secondary);
      grad.addColorStop(0.35, '#FFFDF6');
      grad.addColorStop(0.55, '#9CA3AF');
      grad.addColorStop(0.72, '#D6FF38');
      grad.addColorStop(0.88, primary);
      grad.addColorStop(1, '#F5F6F8');

      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = strokeColor;
      ctx.stroke();

      // Inner plastic ring
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fill();
      ctx.stroke();

      // Center hole
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.16, 0, Math.PI * 2);
      ctx.fillStyle = '#141413';
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'floppy-disk': {
      const pad = w * 0.08;
      const bw = w - pad * 2;
      const bh = h - pad * 2;
      ctx.beginPath();
      ctx.moveTo(pad, pad);
      ctx.lineTo(pad + bw * 0.82, pad);
      ctx.lineTo(pad + bw, pad + bh * 0.18);
      ctx.lineTo(pad + bw, pad + bh);
      ctx.lineTo(pad, pad + bh);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = strokeColor;
      ctx.stroke();

      // Metal shutter
      ctx.fillStyle = '#D4D6DC';
      ctx.fillRect(pad + bw * 0.22, pad, bw * 0.52, bh * 0.34);
      ctx.strokeRect(pad + bw * 0.22, pad, bw * 0.52, bh * 0.34);
      ctx.fillStyle = primary;
      ctx.fillRect(pad + bw * 0.52, pad + bh * 0.06, bw * 0.14, bh * 0.22);

      // Label
      ctx.fillStyle = secondary;
      ctx.fillRect(pad + bw * 0.14, pad + bh * 0.48, bw * 0.72, bh * 0.44);
      ctx.strokeRect(pad + bw * 0.14, pad + bh * 0.48, bw * 0.72, bh * 0.44);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lw * 0.5;
      for (let i = 1; i <= 3; i++) {
        const ly = pad + bh * (0.48 + i * 0.1);
        ctx.beginPath();
        ctx.moveTo(pad + bw * 0.2, ly);
        ctx.lineTo(pad + bw * 0.8, ly);
        ctx.stroke();
      }
      break;
    }

    case 'wireframe-globe': {
      ctx.strokeStyle = primary;
      ctx.lineWidth = lw * 0.9;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      // Meridians
      for (const scaleX of [0.35, 0.7]) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * scaleX, r, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Equator + parallels
      ctx.beginPath();
      ctx.moveTo(cx - r, cy);
      ctx.lineTo(cx + r, cy);
      ctx.stroke();
      for (const offsetY of [-0.48, 0.48]) {
        const halfW = Math.sqrt(Math.max(0, 1 - offsetY * offsetY)) * r;
        ctx.beginPath();
        ctx.ellipse(cx, cy + r * offsetY, halfW, r * 0.14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    case 'barcode-strip': {
      ctx.fillStyle = secondary;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = primary;
      const bars = [2, 1, 3, 1, 1, 2, 4, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 1, 4, 1, 2, 2, 1, 3];
      const totalUnits = bars.reduce((a, b) => a + b, 0) + bars.length;
      const unitW = (w * 0.88) / totalUnits;
      let curX = w * 0.06;
      for (const b of bars) {
        ctx.fillRect(curX, h * 0.12, b * unitW, h * 0.76);
        curX += (b + 1) * unitW;
      }
      break;
    }

    case 'pixel-heart': {
      const grid = [
        '01100110',
        '11111111',
        '11111111',
        '11111111',
        '01111110',
        '00111100',
        '00011000',
      ];
      const cell = Math.min(w / 9, h / 8);
      const ox = (w - cell * 8) / 2;
      const oy = (h - cell * 7) / 2;
      // Outline
      ctx.fillStyle = secondary;
      for (let row = 0; row < grid.length; row++) {
        for (let col = 0; col < 8; col++) {
          if (grid[row][col] === '1') {
            ctx.fillRect(ox + col * cell - cell * 0.18, oy + row * cell - cell * 0.18, cell * 1.36, cell * 1.36);
          }
        }
      }
      ctx.fillStyle = primary;
      for (let row = 0; row < grid.length; row++) {
        for (let col = 0; col < 8; col++) {
          if (grid[row][col] === '1') {
            ctx.fillRect(ox + col * cell, oy + row * cell, cell + 0.5, cell + 0.5);
          }
        }
      }
      break;
    }

    case 'warning-tape': {
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = secondary;
      const stripeW = h * 0.42;
      for (let x = -h; x < w + h; x += stripeW * 2) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + stripeW, 0);
        ctx.lineTo(x + stripeW - h * 0.45, h);
        ctx.lineTo(x - h * 0.45, h);
        ctx.closePath();
        ctx.fill();
      }
      // Center solid strip for text
      ctx.fillStyle = primary;
      ctx.fillRect(w * 0.1, h * 0.18, w * 0.8, h * 0.64);
      ctx.strokeStyle = secondary;
      ctx.lineWidth = Math.max(2, h * 0.06);
      ctx.strokeRect(0, 0, w, h);
      ctx.fillStyle = secondary;
      ctx.font = `700 ${Math.round(h * 0.42)}px "Martian Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((labelText || 'SHIPPED IN 2026').toUpperCase(), cx, cy + 1);
      break;
    }

    case 'lightning-bolt': {
      ctx.beginPath();
      ctx.moveTo(w * 0.58, h * 0.06);
      ctx.lineTo(w * 0.18, h * 0.55);
      ctx.lineTo(w * 0.48, h * 0.55);
      ctx.lineTo(w * 0.36, h * 0.94);
      ctx.lineTo(w * 0.84, h * 0.42);
      ctx.lineTo(w * 0.52, h * 0.42);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = strokeColor;
      ctx.lineJoin = 'miter';
      ctx.stroke();
      break;
    }

    case 'retro-window-tag': {
      // Original classic desktop dialog frame
      ctx.fillStyle = secondary;
      ctx.fillRect(lw * 1.5, lw * 1.5, w - lw * 1.5, h - lw * 1.5);
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, w - lw * 1.5, h - lw * 1.5);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lw;
      ctx.strokeRect(0, 0, w - lw * 1.5, h - lw * 1.5);
      const barH = Math.min(h * 0.34, 34);
      ctx.fillStyle = secondary;
      ctx.fillRect(0, 0, w - lw * 1.5, barH);
      // Window control boxes
      ctx.fillStyle = primary;
      const box = barH * 0.52;
      ctx.fillRect(w - lw * 1.5 - box * 1.4, (barH - box) / 2, box, box);
      ctx.fillStyle = primary;
      ctx.font = `700 ${Math.round(barH * 0.48)}px "Silkscreen", monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText((labelText || 'RECAP.EXE').slice(0, 14), 10, barH / 2 + 1);
      break;
    }

    case 'spiral-ring': {
      ctx.strokeStyle = primary;
      ctx.lineWidth = lw * 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.44, h * 0.22, -0.22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = secondary;
      ctx.lineWidth = lw * 0.7;
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.36, h * 0.16, -0.22, 0.4, Math.PI * 1.8);
      ctx.stroke();
      break;
    }

    case 'flame-cutout': {
      ctx.beginPath();
      ctx.moveTo(cx, h * 0.08);
      ctx.bezierCurveTo(w * 0.85, h * 0.35, w * 0.9, h * 0.85, cx, h * 0.94);
      ctx.bezierCurveTo(w * 0.1, h * 0.85, w * 0.15, h * 0.35, cx, h * 0.08);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = strokeColor;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, h * 0.42);
      ctx.bezierCurveTo(w * 0.68, h * 0.58, w * 0.7, h * 0.86, cx, h * 0.88);
      ctx.bezierCurveTo(w * 0.3, h * 0.86, w * 0.32, h * 0.58, cx, h * 0.42);
      ctx.closePath();
      ctx.fillStyle = secondary;
      ctx.fill();
      break;
    }

    case 'smiley-pixel': {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = strokeColor;
      ctx.stroke();
      // Eyes
      ctx.fillStyle = secondary;
      ctx.fillRect(cx - r * 0.36, cy - r * 0.34, r * 0.18, r * 0.32);
      ctx.fillRect(cx + r * 0.18, cy - r * 0.34, r * 0.18, r * 0.32);
      // Smile arc
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.05, r * 0.46, 0.2, Math.PI - 0.2);
      ctx.lineWidth = lw * 1.1;
      ctx.strokeStyle = secondary;
      ctx.stroke();
      break;
    }

    case 'check-badge': {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = strokeColor;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2);
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = lw * 0.6;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = secondary;
      ctx.font = `700 ${Math.round(r * 0.28)}px "Martian Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((labelText || 'VERIFIED').slice(0, 10), cx, cy);
      break;
    }

    case 'oval-y2k-frame': {
      ctx.strokeStyle = primary;
      ctx.lineWidth = lw * 0.9;
      ctx.strokeRect(lw, lw, w - lw * 2, h - lw * 2);
      ctx.beginPath();
      ctx.ellipse(cx, cy, (w - lw * 4) / 2, (h - lw * 4) / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = primary;
      ctx.font = `700 ${Math.round(Math.min(w, h) * 0.42)}px "Martian Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText || 'Y2K', cx, cy + 1);
      break;
    }

    case 'arrow-zigzag': {
      ctx.beginPath();
      ctx.moveTo(w * 0.1, h * 0.78);
      ctx.lineTo(w * 0.36, h * 0.45);
      ctx.lineTo(w * 0.5, h * 0.62);
      ctx.lineTo(w * 0.82, h * 0.18);
      ctx.lineWidth = lw * 2.1;
      ctx.strokeStyle = strokeColor;
      ctx.lineCap = 'square';
      ctx.lineJoin = 'miter';
      ctx.stroke();
      ctx.lineWidth = lw * 1.25;
      ctx.strokeStyle = primary;
      ctx.stroke();
      // Arrow head
      ctx.beginPath();
      ctx.moveTo(w * 0.6, h * 0.18);
      ctx.lineTo(w * 0.85, h * 0.15);
      ctx.lineTo(w * 0.84, h * 0.4);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.lineWidth = lw * 0.7;
      ctx.strokeStyle = strokeColor;
      ctx.stroke();
      break;
    }

    case 'ink-flourish': {
      // Symmetrical calligraphic ornamental divider with central diamond and curled scrolls
      ctx.strokeStyle = primary;
      ctx.lineWidth = Math.max(1.5, Math.min(w, h) * 0.045);
      ctx.lineCap = 'round';
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + dir * w * 0.05, cy);
        ctx.bezierCurveTo(
          cx + dir * w * 0.22,
          cy - h * 0.34,
          cx + dir * w * 0.36,
          cy + h * 0.28,
          cx + dir * w * 0.44,
          cy - h * 0.14
        );
        ctx.bezierCurveTo(
          cx + dir * w * 0.47,
          cy - h * 0.32,
          cx + dir * w * 0.34,
          cy - h * 0.36,
          cx + dir * w * 0.32,
          cy - h * 0.12
        );
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(cx + dir * w * 0.08, cy + h * 0.06);
        ctx.quadraticCurveTo(
          cx + dir * w * 0.24,
          cy + h * 0.34,
          cx + dir * w * 0.36,
          cy + h * 0.18
        );
        ctx.stroke();
      }
      // Center calligraphic diamond
      const dr = Math.min(w, h) * 0.14;
      ctx.beginPath();
      ctx.moveTo(cx, cy - dr);
      ctx.lineTo(cx + dr * 1.15, cy);
      ctx.lineTo(cx, cy + dr);
      ctx.lineTo(cx - dr * 1.15, cy);
      ctx.closePath();
      ctx.fillStyle = secondary;
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, lw * 0.65);
      ctx.strokeStyle = primary;
      ctx.stroke();
      break;
    }

    case 'wax-seal': {
      // Scalloped 18-lobe wax stamp with embossed inner rim
      const lobes = 18;
      ctx.beginPath();
      for (let i = 0; i <= lobes * 6; i++) {
        const a = (i / (lobes * 6)) * Math.PI * 2;
        const wob = 0.9 + Math.sin(a * lobes) * 0.055 + Math.cos(a * 5) * 0.02;
        const rad = r * wob;
        const px = cx + Math.cos(a) * rad;
        const py = cy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.lineWidth = lw * 0.7;
      ctx.strokeStyle = strokeColor;
      ctx.stroke();

      // Inner pressed cavity ring
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.66, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fill();
      ctx.lineWidth = lw * 0.75;
      ctx.strokeStyle = secondary;
      ctx.stroke();

      // Specular rim sheen
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.74, -2.3, -1.1);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = lw * 0.6;
      ctx.stroke();

      ctx.fillStyle = secondary;
      ctx.font = `italic 700 ${Math.round(r * 0.64)}px "Cormorant Garamond", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((labelText || '26').slice(0, 5), cx, cy + r * 0.03);
      break;
    }

    case 'hanko-stamp': {
      // Carved square ink seal stamp (hanko chop)
      const side = Math.min(w, h) * 0.82;
      const left = cx - side / 2;
      const top = cy - side / 2;
      const rad = side * 0.08;
      ctx.beginPath();
      ctx.roundRect(left, top, side, side, rad);
      ctx.fillStyle = primary;
      ctx.fill();

      const inset = side * 0.1;
      ctx.strokeStyle = secondary;
      ctx.lineWidth = Math.max(1.5, side * 0.055);
      ctx.strokeRect(left + inset, top + inset, side - inset * 2, side - inset * 2);

      // Subtle carved notch breaks on frame
      ctx.fillStyle = primary;
      ctx.fillRect(cx - side * 0.04, top + inset * 0.5, side * 0.08, inset * 0.9);
      ctx.fillRect(left + inset * 0.5, cy - side * 0.04, inset * 0.9, side * 0.08);

      ctx.fillStyle = secondary;
      const text = (labelText || '2026').slice(0, 6);
      ctx.font = `700 ${Math.round(side * 0.28)}px "Cormorant Garamond", serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, cy + side * 0.02);
      break;
    }

    case 'brush-swoosh': {
      // Sweeping Japanese/calligraphy dry-brush ink stroke
      ctx.beginPath();
      ctx.moveTo(w * 0.06, h * 0.62);
      ctx.bezierCurveTo(w * 0.28, h * 0.26, w * 0.64, h * 0.22, w * 0.94, h * 0.44);
      ctx.bezierCurveTo(w * 0.72, h * 0.46, w * 0.34, h * 0.56, w * 0.08, h * 0.78);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();

      // Secondary dry-bristle accent streaks
      ctx.strokeStyle = secondary;
      ctx.lineWidth = Math.max(1.5, h * 0.05);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w * 0.14, h * 0.74);
      ctx.quadraticCurveTo(w * 0.52, h * 0.46, w * 0.9, h * 0.55);
      ctx.stroke();

      ctx.strokeStyle = primary;
      ctx.lineWidth = Math.max(1, h * 0.035);
      ctx.beginPath();
      ctx.moveTo(w * 0.62, h * 0.34);
      ctx.lineTo(w * 0.96, h * 0.39);
      ctx.stroke();
      break;
    }

    case 'quill-nib': {
      // Fountain pen / calligraphy nib
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.95); // sharp tip
      ctx.quadraticCurveTo(cx + r * 0.64, cy - r * 0.05, cx + r * 0.38, cy + r * 0.62);
      ctx.lineTo(cx + r * 0.44, cy + r * 0.9);
      ctx.lineTo(cx - r * 0.44, cy + r * 0.9);
      ctx.lineTo(cx - r * 0.38, cy + r * 0.62);
      ctx.quadraticCurveTo(cx - r * 0.64, cy - r * 0.05, cx, cy - r * 0.95);
      ctx.closePath();
      ctx.fillStyle = primary;
      ctx.fill();
      ctx.lineWidth = lw * 0.85;
      ctx.strokeStyle = strokeColor;
      ctx.stroke();

      // Center slit from tip to breather hole
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.92);
      ctx.lineTo(cx, cy - r * 0.02);
      ctx.stroke();

      // Breather heart/circle hole
      ctx.beginPath();
      ctx.arc(cx, cy + r * 0.04, r * 0.12, 0, Math.PI * 2);
      ctx.fillStyle = secondary;
      ctx.fill();
      ctx.stroke();

      // Engraving collar band
      ctx.fillStyle = secondary;
      ctx.fillRect(cx - r * 0.36, cy + r * 0.54, r * 0.72, r * 0.16);
      break;
    }
  }

  ctx.restore();
}
