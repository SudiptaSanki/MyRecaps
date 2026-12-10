import type { FontFamilyId } from '@/types/recap';

export interface FontMeta {
  id: FontFamilyId;
  label: string;
  category: 'display' | 'pixel' | 'editorial' | 'calligraphy' | 'hand' | 'mono' | 'sans';
  weights: number[];
  fallback: string;
}

export const CARD_FONTS: FontMeta[] = [
  { id: 'Great Vibes', label: 'Great Vibes', category: 'calligraphy', weights: [400], fallback: 'cursive' },
  { id: 'Pinyon Script', label: 'Pinyon Script', category: 'calligraphy', weights: [400], fallback: 'cursive' },
  { id: 'Alex Brush', label: 'Alex Brush', category: 'calligraphy', weights: [400], fallback: 'cursive' },
  { id: 'Kaushan Script', label: 'Kaushan Script', category: 'calligraphy', weights: [400], fallback: 'cursive' },
  { id: 'Sacramento', label: 'Sacramento', category: 'calligraphy', weights: [400], fallback: 'cursive' },
  { id: 'UnifrakturMaguntia', label: 'Blackletter Gothic', category: 'calligraphy', weights: [400], fallback: 'serif' },
  { id: 'Cormorant Garamond', label: 'Cormorant Garamond', category: 'editorial', weights: [400, 600, 700], fallback: 'serif' },
  { id: 'Bagel Fat One', label: 'Bagel Fat One (Bubble)', category: 'display', weights: [400], fallback: 'sans-serif' },
  { id: 'Syne', label: 'Syne', category: 'display', weights: [700, 800], fallback: 'sans-serif' },
  { id: 'Unbounded', label: 'Unbounded', category: 'display', weights: [600, 800, 900], fallback: 'sans-serif' },
  { id: 'Big Shoulders Display', label: 'Big Shoulders', category: 'display', weights: [700, 800, 900], fallback: 'sans-serif' },
  { id: 'Rubik Mono One', label: 'Rubik Mono One', category: 'display', weights: [400], fallback: 'monospace' },
  { id: 'Bungee', label: 'Bungee', category: 'display', weights: [400], fallback: 'sans-serif' },
  { id: 'Silkscreen', label: 'Silkscreen', category: 'pixel', weights: [400, 700], fallback: 'monospace' },
  { id: 'VT323', label: 'VT323', category: 'pixel', weights: [400], fallback: 'monospace' },
  { id: 'Gloock', label: 'Gloock', category: 'editorial', weights: [400], fallback: 'serif' },
  { id: 'Permanent Marker', label: 'Permanent Marker', category: 'hand', weights: [400], fallback: 'cursive' },
  { id: 'Space Grotesk', label: 'Space Grotesk', category: 'sans', weights: [500, 700], fallback: 'sans-serif' },
  { id: 'Schibsted Grotesk', label: 'Schibsted Grotesk', category: 'sans', weights: [400, 600, 700], fallback: 'sans-serif' },
  { id: 'Martian Mono', label: 'Martian Mono', category: 'mono', weights: [400, 600, 700], fallback: 'monospace' },
];

export function fontSpec(family: FontFamilyId, weight: number, sizePx: number): string {
  const meta = CARD_FONTS.find((f) => f.id === family);
  const safeWeight = meta ? (meta.weights.includes(weight) ? weight : meta.weights[0]) : weight;
  const fallback = meta?.fallback ?? 'sans-serif';
  return `${safeWeight} ${Math.round(sizePx)}px "${family}", ${fallback}`;
}

let allFontsLoadedPromise: Promise<void> | null = null;

/**
 * Ensures all Google Fonts referenced by cards are decoded and ready in document.fonts
 * BEFORE canvas export or video encoding starts, preventing font fallback flicker on frame 0.
 */
export async function ensureFontsLoaded(families?: FontFamilyId[]): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;

  if (!families && allFontsLoadedPromise) {
    return allFontsLoadedPromise;
  }

  const target = families
    ? CARD_FONTS.filter((f) => families.includes(f.id))
    : CARD_FONTS;

  const task = (async () => {
    const loads: Promise<unknown>[] = [];
    for (const font of target) {
      for (const w of font.weights) {
        loads.push(
          document.fonts
            .load(`${w} 48px "${font.id}"`, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#')
            .catch(() => undefined)
        );
      }
    }
    await Promise.race([
      Promise.allSettled(loads).then(() => document.fonts.ready),
      new Promise<void>((resolve) => setTimeout(resolve, 4000)),
    ]);
  })();

  if (!families) {
    allFontsLoadedPromise = task;
  }
  return task;
}
