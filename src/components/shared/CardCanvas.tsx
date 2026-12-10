import { useEffect, useRef } from 'react';
import { RATIO_DIMENSIONS, type AspectRatio, type CardDoc } from '@/types/recap';
import { ensureFontsLoaded } from '@/lib/render/fonts';
import { preloadCardAssets, renderCardToCanvas, sharedAssetCache } from '@/lib/render/engine';

interface CardCanvasProps {
  card: CardDoc;
  ratio: AspectRatio;
  /** Preview render width (height auto-computed from ratio). Higher = sharper. */
  renderWidth?: number;
  /** Continuously animate entrance + living loop when true */
  playing?: boolean;
  /** Static entrance progress 0..1 when not playing (default 1 = final state) */
  staticProgress?: number;
  className?: string;
}

export function CardCanvas({
  card,
  ratio,
  renderWidth = 540,
  playing = false,
  staticProgress = 1,
  className = '',
}: CardCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dims = RATIO_DIMENSIONS[ratio];
  const width = renderWidth;
  const height = Math.round((renderWidth * dims.height) / dims.width);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    let rafId = 0;

    const drawStatic = () => {
      if (cancelled) return;
      renderCardToCanvas(ctx, card, ratio, width, height, {
        animProgress: staticProgress,
        timeSec: 0,
        cache: sharedAssetCache,
      });
    };

    const startLoop = () => {
      const start = performance.now();
      const cycleSec = 3.2;
      const tick = (now: number) => {
        if (cancelled) return;
        const elapsed = (now - start) / 1000;
        const inCycle = elapsed % cycleSec;
        const animProgress = Math.min(1, inCycle / 1.05);
        renderCardToCanvas(ctx, card, ratio, width, height, {
          animProgress,
          timeSec: elapsed,
          cache: sharedAssetCache,
        });
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    };

    // Draw immediately with available assets, then re-draw once fonts & images finish decoding
    drawStatic();

    Promise.all([ensureFontsLoaded(), preloadCardAssets([card], sharedAssetCache)]).then(() => {
      if (cancelled) return;
      if (playing) {
        startLoop();
      } else {
        drawStatic();
      }
    });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [card, ratio, width, height, playing, staticProgress]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={`block w-full h-auto ${className}`}
      style={{ aspectRatio: `${dims.width} / ${dims.height}` }}
    />
  );
}
