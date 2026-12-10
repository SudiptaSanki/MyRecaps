import { useEffect, useRef } from 'react';
import { RATIO_DIMENSIONS, type AspectRatio, type CardDoc } from '@/types/recap';
import { ensureFontsLoaded } from '@/lib/render/fonts';
import { preloadCardAssets, renderCardToCanvas, resolveLayerBox, sharedAssetCache } from '@/lib/render/engine';

interface InteractiveStageProps {
  card: CardDoc;
  ratio: AspectRatio;
  selectedLayerId: string | null;
  onSelectLayer: (layerId: string | null) => void;
  onMoveResizeLayer: (layerId: string, box: { x: number; y: number; w: number; h: number }) => void;
  onDoubleClickTextLayer?: (layerId: string) => void;
}

export function InteractiveStage({
  card,
  ratio,
  selectedLayerId,
  onSelectLayer,
  onMoveResizeLayer,
  onDoubleClickTextLayer,
}: InteractiveStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const dims = RATIO_DIMENSIONS[ratio];
  // Render crisp studio preview canvas
  const previewW = ratio === '16:9' ? 1280 : 810;
  const previewH = Math.round((previewW * dims.height) / dims.width);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    const draw = () => {
      if (cancelled) return;
      renderCardToCanvas(ctx, card, ratio, previewW, previewH, {
        animProgress: 1,
        timeSec: 0,
        cache: sharedAssetCache,
      });
    };

    draw();
    preloadCardAssets([card], sharedAssetCache).then(draw);
    ensureFontsLoaded().then(draw);
    return () => {
      cancelled = true;
    };
  }, [card, ratio, previewW, previewH]);

  const startDrag = (
    e: React.PointerEvent,
    layerId: string,
    mode: 'move' | 'resize'
  ) => {
    e.stopPropagation();
    const container = containerRef.current;
    if (!container) return;
    const layer = card.layers.find((l) => l.id === layerId);
    if (!layer || layer.locked) return;

    onSelectLayer(layerId);

    const rect = container.getBoundingClientRect();
    const startBox = resolveLayerBox(layer, ratio);
    const startX = e.clientX;
    const startY = e.clientY;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / rect.width;
      const dy = (ev.clientY - startY) / rect.height;

      if (mode === 'move') {
        onMoveResizeLayer(layerId, {
          x: Number((startBox.x + dx).toFixed(4)),
          y: Number((startBox.y + dy).toFixed(4)),
          w: startBox.w,
          h: startBox.h,
        });
      } else {
        onMoveResizeLayer(layerId, {
          x: startBox.x,
          y: startBox.y,
          w: Number(Math.max(0.06, startBox.w + dx).toFixed(4)),
          h: Number(Math.max(0.04, startBox.h + dy).toFixed(4)),
        });
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div className="w-full h-full flex items-center justify-center p-3 sm:p-6">
      <div
        ref={containerRef}
        onClick={() => onSelectLayer(null)}
        className="relative select-none bg-[#0D0D0C] shadow-2xl"
        style={{
          aspectRatio: `${dims.width} / ${dims.height}`,
          width: ratio === '16:9' ? 'min(100%, 840px)' : ratio === '1:1' ? 'min(100%, 540px)' : 'min(100%, 460px)',
          maxHeight: 'calc(100vh - 210px)',
        }}
      >
        {/* Printer's crop marks */}
        <span className="pointer-events-none absolute -top-2 -left-2 w-3.5 h-3.5 border-t border-l border-[rgba(241,238,231,0.4)]" />
        <span className="pointer-events-none absolute -top-2 -right-2 w-3.5 h-3.5 border-t border-r border-[rgba(241,238,231,0.4)]" />
        <span className="pointer-events-none absolute -bottom-2 -left-2 w-3.5 h-3.5 border-b border-l border-[rgba(241,238,231,0.4)]" />
        <span className="pointer-events-none absolute -bottom-2 -right-2 w-3.5 h-3.5 border-b border-r border-[rgba(241,238,231,0.4)]" />

        <canvas
          ref={canvasRef}
          width={previewW}
          height={previewH}
          className="block w-full h-full"
        />

        {/* Interactive WYSIWYG overlay handles matching exact canvas coordinates */}
        <div className="absolute inset-0 overflow-hidden">
          {card.layers
            .filter((l) => l.visible)
            .map((layer) => {
              const box = resolveLayerBox(layer, ratio);
              const isSelected = layer.id === selectedLayerId;

              return (
                <div
                  key={layer.id}
                  onPointerDown={(e) => startDrag(e, layer.id, 'move')}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectLayer(layer.id);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    if (layer.type === 'text') onDoubleClickTextLayer?.(layer.id);
                  }}
                  title={`${layer.name} — drag to move`}
                  className={`absolute touch-none transition-colors ${
                    isSelected
                      ? 'ring-2 ring-[#FF4A12] bg-[#FF4A12]/5 cursor-move z-30'
                      : 'hover:ring-1 hover:ring-[#F1EEE7]/65 cursor-pointer z-10'
                  }`}
                  style={{
                    left: `${box.x * 100}%`,
                    top: `${box.y * 100}%`,
                    width: `${box.w * 100}%`,
                    height: `${box.h * 100}%`,
                    transform: layer.rotation ? `rotate(${layer.rotation}deg)` : undefined,
                  }}
                >
                  {isSelected && (
                    <>
                      <span className="pointer-events-none absolute -top-6 left-0 px-1.5 py-0.5 bg-[#FF4A12] text-[#121211] font-mono-ui text-[10px] font-semibold whitespace-nowrap">
                        {layer.name}
                      </span>
                      <button
                        type="button"
                        aria-label={`Resize ${layer.name}`}
                        onPointerDown={(e) => startDrag(e, layer.id, 'resize')}
                        className="absolute -bottom-2 -right-2 w-4 h-4 bg-[#F1EEE7] border-2 border-[#FF4A12] cursor-nwse-resize"
                      />
                    </>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
