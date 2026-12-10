import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  Film,
  Github,
  Layers,
  Plus,
  Redo2,
  RotateCcw,
  Trash2,
  Undo2,
} from 'lucide-react';
import type { AspectRatio, PackId, TemplateId } from '@/types/recap';
import { TEMPLATE_CATALOG } from '@/lib/templates/catalog';
import { DESIGNER_PACKS } from '@/lib/templates/packs';
import { useProjectStore } from '@/lib/store/projectStore';
import { InteractiveStage } from '@/components/studio/InteractiveStage';
import { InspectorPanel } from '@/components/studio/InspectorPanel';
import { AiPromptModal } from '@/components/studio/AiPromptModal';
import { VideoStudioPanel } from '@/components/video/VideoStudioPanel';
import { ExportShareModal } from '@/components/export/ExportShareModal';
import { CardCanvas } from '@/components/shared/CardCanvas';

export function StudioPage() {
  const recapData = useProjectStore((s) => s.recapData);
  const activePackId = useProjectStore((s) => s.activePackId);
  const cards = useProjectStore((s) => s.cards);
  const activeCardId = useProjectStore((s) => s.activeCardId);
  const selectedLayerId = useProjectStore((s) => s.selectedLayerId);
  const aspectRatio = useProjectStore((s) => s.aspectRatio);

  const switchPack = useProjectStore((s) => s.switchPack);
  const setAspectRatio = useProjectStore((s) => s.setAspectRatio);
  const setActiveCardId = useProjectStore((s) => s.setActiveCardId);
  const setSelectedLayerId = useProjectStore((s) => s.setSelectedLayerId);
  const addTemplateCard = useProjectStore((s) => s.addTemplateCard);
  const removeCard = useProjectStore((s) => s.removeCard);
  const resetActiveCard = useProjectStore((s) => s.resetActiveCard);
  const resetCard = useProjectStore((s) => s.resetCard);
  const updateLayerPositionForRatio = useProjectStore((s) => s.updateLayerPositionForRatio);
  const deleteLayer = useProjectStore((s) => s.deleteLayer);

  const [mode, setMode] = useState<'cards' | 'video'>('cards');
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [addFromPackId, setAddFromPackId] = useState<PackId>(activePackId);
  const [showAiPrompt, setShowAiPrompt] = useState(false);
  const [showExport, setShowExport] = useState(false);

  const activeCard = cards.find((c) => c.id === activeCardId) ?? cards[0];
  const username = recapData?.profile.username || 'developer';

  // Keyboard shortcuts for Undo / Redo / Delete layer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
      if (inInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) useProjectStore.temporal.getState().redo();
        else useProjectStore.temporal.getState().undo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedLayerId && activeCard) {
        e.preventDefault();
        deleteLayer(activeCard.id, selectedLayerId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedLayerId, activeCard, deleteLayer]);

  if (!activeCard) {
    return null;
  }

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#F1EEE7] text-[#121211] lg:overflow-hidden">
      {/* TOP STUDIO TOOLBAR */}
      <header className="h-14 px-3 sm:px-4 bg-[#F1EEE7] border-b border-[rgba(18,18,17,0.16)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            href="/"
            className="w-9 h-9 flex items-center justify-center rounded-[6px] border border-[rgba(18,18,17,0.16)] hover:bg-[#E6E2D9] text-[#121211] shrink-0"
            aria-label="Back to homepage"
          >
            <ArrowLeft size={16} />
          </Link>

          <div className="min-w-0 hidden sm:block">
            <div className="text-[14px] font-semibold truncate">
              @{username} · 2026
            </div>
            <div className="text-[11px] font-mono-ui text-[#4B4944] truncate">
              {recapData?.isSample
                ? 'Sample data (editable)'
                : recapData?.platform === 'linkedin'
                ? 'LinkedIn 2026 recap'
                : recapData?.platform === 'x'
                ? 'X 2026 recap'
                : 'Live GitHub data'}
            </div>
          </div>

          <select
            aria-label="Active designer video pack"
            value={activePackId}
            onChange={(e) => {
              const p = e.target.value as PackId;
              switchPack(p);
              setAddFromPackId(p);
            }}
            className="hidden xl:block h-8 px-2.5 bg-white border border-[rgba(18,18,17,0.2)] rounded-[6px] text-[12px] font-medium max-w-[190px]"
          >
            {DESIGNER_PACKS.map((pack) => (
              <option key={pack.id} value={pack.id}>
                Pack: {pack.name}
              </option>
            ))}
          </select>

          <Link
            href="/create"
            className="btn-secondary h-8 px-2.5 text-[12px] inline-flex items-center gap-1.5 no-underline shrink-0"
          >
            <Github size={13} />
            <span className="hidden md:inline">
              {recapData?.isSample ? 'Connect profile' : 'Switch account'}
            </span>
          </Link>
        </div>

        {/* Center Mode Switch: Cards Studio vs Video Creator */}
        <div className="flex items-center bg-[#E6E2D9] p-1 rounded-[7px] border border-[rgba(18,18,17,0.12)]">
          <button
            type="button"
            onClick={() => setMode('cards')}
            className={`h-8 px-3 text-[12px] sm:text-[13px] font-medium rounded-[5px] inline-flex items-center gap-1.5 transition-colors ${
              mode === 'cards' ? 'bg-[#121211] text-[#F1EEE7]' : 'text-[#4B4944] hover:text-[#121211]'
            }`}
          >
            <Layers size={13} />
            Cards
          </button>
          <button
            type="button"
            onClick={() => setMode('video')}
            className={`h-8 px-3 text-[12px] sm:text-[13px] font-medium rounded-[5px] inline-flex items-center gap-1.5 transition-colors ${
              mode === 'video' ? 'bg-[#121211] text-[#F1EEE7]' : 'text-[#4B4944] hover:text-[#121211]'
            }`}
          >
            <Film size={13} />
            Video
          </button>
        </div>

        {/* Right Controls: Ratio + Undo/Redo + Export */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="hidden md:flex items-center bg-[#E6E2D9] p-0.5 rounded-[6px] border border-[rgba(18,18,17,0.14)]">
            {(['4:5', '1:1', '16:9'] as AspectRatio[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setAspectRatio(r)}
                className={`h-7 px-2.5 text-[11px] font-mono-ui rounded-[4px] transition-colors ${
                  aspectRatio === r ? 'bg-white text-[#121211] font-semibold' : 'text-[#4B4944]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {mode === 'cards' && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => useProjectStore.temporal.getState().undo()}
                aria-label="Undo"
                className="hidden sm:flex w-8 h-8 items-center justify-center rounded-[6px] hover:bg-[#E6E2D9]"
              >
                <Undo2 size={14} />
              </button>
              <button
                type="button"
                onClick={() => useProjectStore.temporal.getState().redo()}
                aria-label="Redo"
                className="hidden sm:flex w-8 h-8 items-center justify-center rounded-[6px] hover:bg-[#E6E2D9]"
              >
                <Redo2 size={14} />
              </button>
              <button
                type="button"
                onClick={resetActiveCard}
                title="Reset this card back to default design"
                className="btn-secondary h-8 px-2.5 text-[12px] inline-flex items-center gap-1"
              >
                <RotateCcw size={13} />
                <span className="hidden sm:inline">Reset card</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowExport(true)}
            className="btn-primary h-9 px-3 sm:px-4 text-[13px] inline-flex items-center gap-1.5"
          >
            <Download size={14} />
            <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </header>

      {/* Mobile Ratio Bar */}
      <div className="md:hidden px-3 py-2 bg-[#E6E2D9] border-b border-[rgba(18,18,17,0.12)] flex items-center justify-between gap-2">
        <span className="font-mono-ui text-[11px] text-[#4B4944]">Aspect ratio</span>
        <div className="flex items-center gap-1">
          {(['4:5', '1:1', '16:9'] as AspectRatio[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setAspectRatio(r)}
              className={`h-8 px-3 text-[12px] font-mono-ui rounded-[5px] border ${
                aspectRatio === r
                  ? 'bg-[#121211] text-[#F1EEE7] border-[#121211]'
                  : 'bg-[#F1EEE7] text-[#121211] border-[rgba(18,18,17,0.18)]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Honest Partial-Data Warning Banner (if GitHub search/calendar was limited) */}
      {recapData && !recapData.isSample && recapData.warnings.length > 0 && (
        <div className="px-4 py-2 bg-[#FEF3C7] border-b border-[#D97706] text-[#78350F] text-[12px] flex items-center gap-2">
          <AlertTriangle size={14} className="shrink-0" />
          <span>{recapData.warnings[0]}</span>
        </div>
      )}

      {/* MAIN STUDIO WORKSPACE */}
      {mode === 'video' ? (
        <VideoStudioPanel ratio={aspectRatio} />
      ) : (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
          {/* LEFT FILMSTRIP: Generated Card Deck */}
          <aside className="lg:col-span-2 bg-[#E6E2D9] border-b lg:border-b-0 lg:border-r border-[rgba(18,18,17,0.14)] flex lg:flex-col overflow-x-auto lg:overflow-y-auto studio-scroll p-2.5 gap-2.5 shrink-0">
            {cards.map((c, idx) => {
              const active = c.id === activeCard.id;
              return (
                <div
                  key={c.id}
                  onClick={() => setActiveCardId(c.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setActiveCardId(c.id);
                  }}
                  className={`relative shrink-0 w-24 lg:w-full p-1.5 rounded-[6px] border cursor-pointer transition-colors group ${
                    active
                      ? 'bg-white border-[#FF4A12] ring-1 ring-[#FF4A12]'
                      : 'bg-[#F1EEE7] border-[rgba(18,18,17,0.14)] hover:border-[rgba(18,18,17,0.35)]'
                  }`}
                >
                  <div className="bg-[#141413] overflow-hidden">
                    <CardCanvas card={c} ratio={aspectRatio} renderWidth={200} />
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-1">
                    <span className="text-[10px] font-mono-ui truncate text-[#121211]">
                      {idx + 1}. {c.title}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          resetCard(c.id);
                        }}
                        title={`Reset ${c.title} to default`}
                        aria-label={`Reset ${c.title}`}
                        className="opacity-65 hover:opacity-100 text-[#4B4944] hover:text-[#121211]"
                      >
                        <RotateCcw size={11} />
                      </button>
                      {cards.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeCard(c.id);
                          }}
                          title={`Remove ${c.title}`}
                          aria-label={`Remove ${c.title}`}
                          className="opacity-60 hover:opacity-100 text-[#B91C1C]"
                        >
                          <Trash2 size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Add Another Template Button */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setShowAddMenu((v) => !v)}
                className="w-24 lg:w-full h-24 lg:h-11 rounded-[6px] border border-dashed border-[rgba(18,18,17,0.32)] hover:bg-[#F1EEE7] text-[12px] font-medium flex flex-col lg:flex-row items-center justify-center gap-1 text-[#4B4944]"
              >
                <Plus size={14} />
                <span>Add card</span>
              </button>

              {showAddMenu && (
                <div className="fixed lg:static inset-x-4 bottom-4 lg:mt-2 z-40 bg-[#F1EEE7] border border-[#121211] rounded-[8px] p-2.5 shadow-xl space-y-2 max-h-80 overflow-y-auto studio-scroll">
                  <div className="space-y-1">
                    <div className="text-[10px] font-mono-ui text-[#4B4944] uppercase">From pack</div>
                    <select
                      value={addFromPackId}
                      onChange={(e) => setAddFromPackId(e.target.value as PackId)}
                      className="w-full h-8 px-2 bg-white border border-[rgba(18,18,17,0.2)] rounded text-[11px]"
                    >
                      {DESIGNER_PACKS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-0.5">
                    {TEMPLATE_CATALOG.map((meta) => (
                      <button
                        key={meta.id}
                        type="button"
                        onClick={() => {
                          addTemplateCard(meta.id as TemplateId, addFromPackId);
                          setShowAddMenu(false);
                        }}
                        className="w-full text-left px-2 py-1.5 rounded hover:bg-[#E6E2D9] text-[12px]"
                      >
                        <div className="font-medium">{meta.name}</div>
                        <div className="text-[10px] text-[#78746C]">{meta.category}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* CENTER DARKROOM: Interactive WYSIWYG Canvas */}
          <section className="lg:col-span-6 bg-[#141413] flex flex-col items-center justify-center relative min-h-[420px] lg:min-h-0 overflow-hidden">
            <InteractiveStage
              card={activeCard}
              ratio={aspectRatio}
              selectedLayerId={selectedLayerId}
              onSelectLayer={setSelectedLayerId}
              onMoveResizeLayer={(layerId, box) =>
                updateLayerPositionForRatio(activeCard.id, layerId, box)
              }
            />
            <div className="pb-2.5 text-[11px] font-mono-ui text-[#86827A] text-center px-4">
              Click any text, background name, image, or sticker on the canvas to drag or resize. Preview matches export 1:1.
            </div>
          </section>

          {/* RIGHT INSPECTOR PANEL */}
          <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[rgba(18,18,17,0.14)] min-h-[480px] lg:min-h-0 overflow-hidden">
            <InspectorPanel
              card={activeCard}
              ratio={aspectRatio}
              selectedLayerId={selectedLayerId}
              onOpenAiPrompt={() => setShowAiPrompt(true)}
            />
          </aside>
        </div>
      )}

      {showAiPrompt && (
        <AiPromptModal
          card={activeCard}
          ratio={aspectRatio}
          onClose={() => setShowAiPrompt(false)}
        />
      )}

      {showExport && (
        <ExportShareModal
          cards={cards}
          activeCard={activeCard}
          ratio={aspectRatio}
          username={username}
          onSwitchToVideo={() => setMode('video')}
          onClose={() => setShowExport(false)}
        />
      )}
    </div>
  );
}
