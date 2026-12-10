import { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  Github,
  ImagePlus,
  Layers,
  Loader2,
  Palette,
  Plus,
  QrCode,
  RotateCcw,
  Sliders,
  Sparkles,
  Sticker,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import type {
  AspectRatio,
  BackgroundPattern,
  CardDoc,
  CardLayer,
  FontFamilyId,
  ImageLayer,
  ImageTreatment,
  PackId,
  ShapeKind,
  TextFillStyle,
  TextLayer,
} from '@/types/recap';
import { CARD_FONTS } from '@/lib/render/fonts';
import { STICKER_CATALOG } from '@/lib/render/stickers';
import { getTemplateMeta } from '@/lib/templates/catalog';
import { DESIGNER_PACKS } from '@/lib/templates/packs';
import { SAMPLE_PORTRAITS } from '@/lib/templates/sampleData';
import { parseGitHubInput } from '@/lib/github/validate';
import { fetchGitHubRecapData, GitHubFetchError } from '@/lib/github/client';
import { useProjectStore } from '@/lib/store/projectStore';

type InspectorTab = 'text' | 'template' | 'media' | 'stickers' | 'effects' | 'layers';

interface InspectorPanelProps {
  card: CardDoc;
  ratio: AspectRatio;
  selectedLayerId: string | null;
  onOpenAiPrompt: () => void;
}

const SWATCHES = [
  '#121211',
  '#FFFDF6',
  '#F2ECE1',
  '#FF4A12',
  '#D9FF9E',
  '#78D9BC',
  '#FF4FA8',
  '#E4523A',
  '#F6C87D',
  '#2F55C8',
  '#FADBE8',
  '#3B4275',
];

const PATTERNS: Array<{ id: BackgroundPattern; label: string }> = [
  { id: 'none', label: 'Solid' },
  { id: 'grid', label: 'Grid' },
  { id: 'checker', label: 'Checker' },
  { id: 'dots', label: 'Halftone Dots' },
  { id: 'scanlines', label: 'Scanlines' },
  { id: 'diagonal', label: 'Diagonal' },
  { id: 'starburst', label: 'Starburst' },
  { id: 'paper', label: 'Photocopy' },
  { id: 'ink-wash', label: 'Ink Wash' },
  { id: 'parchment', label: 'Parchment' },
  { id: 'gold-dust', label: 'Gold Dust' },
];

const TREATMENTS: Array<{ id: ImageTreatment; label: string }> = [
  { id: 'none', label: 'Original' },
  { id: 'flash', label: 'Flash Photo' },
  { id: 'halftone', label: 'Halftone' },
  { id: 'duotone', label: 'Duotone' },
  { id: 'pixelate', label: 'Pixelate' },
  { id: 'grayscale', label: 'B&W Print' },
];

export function InspectorPanel({
  card,
  selectedLayerId,
  onOpenAiPrompt,
}: InspectorPanelProps) {
  const [tab, setTab] = useState<InspectorTab>('text');
  const [quickGhInput, setQuickGhInput] = useState('');
  const [quickGhLoading, setQuickGhLoading] = useState(false);
  const [quickGhError, setQuickGhError] = useState<string | null>(null);
  const quickGhInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const bgFileRef = useRef<HTMLInputElement | null>(null);
  const pngFileRef = useRef<HTMLInputElement | null>(null);
  const replaceImgRef = useRef<HTMLInputElement | null>(null);

  const recapData = useProjectStore((s) => s.recapData);
  const activePackId = useProjectStore((s) => s.activePackId);
  const loadFromGitHub = useProjectStore((s) => s.loadFromGitHub);
  const switchPack = useProjectStore((s) => s.switchPack);
  const setSelectedLayerId = useProjectStore((s) => s.setSelectedLayerId);
  const updateCardBackground = useProjectStore((s) => s.updateCardBackground);
  const updateCardEffects = useProjectStore((s) => s.updateCardEffects);
  const applyTemplateOption = useProjectStore((s) => s.applyTemplateOption);
  const updateLayer = useProjectStore((s) => s.updateLayer);
  const addTextLayer = useProjectStore((s) => s.addTextLayer);
  const addStickerLayer = useProjectStore((s) => s.addStickerLayer);
  const addShapeLayer = useProjectStore((s) => s.addShapeLayer);
  const addImageLayer = useProjectStore((s) => s.addImageLayer);
  const addQrBarcodeLayer = useProjectStore((s) => s.addQrBarcodeLayer);
  const resetCard = useProjectStore((s) => s.resetCard);
  const deleteLayer = useProjectStore((s) => s.deleteLayer);
  const reorderLayer = useProjectStore((s) => s.reorderLayer);

  const isSample = recapData?.isSample ?? true;
  const templateMeta = getTemplateMeta(card.templateId);
  const selectedLayer: CardLayer | undefined = card.layers.find((l) => l.id === selectedLayerId);
  const textLayers = card.layers.filter((l): l is TextLayer => l.type === 'text');
  const imageLayers = card.layers.filter((l): l is ImageLayer => l.type === 'image');

  // AUTO-SWITCH CONTEXT: Whenever the user clicks any element on the canvas,
  // automatically open the matching tab and bring its controls right to the top!
  useEffect(() => {
    if (!selectedLayer) return;
    if (selectedLayer.type === 'text') setTab('text');
    else if (selectedLayer.type === 'image') setTab('media');
    else if (selectedLayer.type === 'sticker' || selectedLayer.type === 'shape') setTab('stickers');
    else if (selectedLayer.type === 'dataviz') setTab('layers');

    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedLayerId]);

  const handleQuickGitHubSync = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickGhError(null);
    const parsed = parseGitHubInput(quickGhInput);
    if (!parsed.ok) {
      setQuickGhError(parsed.error);
      return;
    }
    setQuickGhLoading(true);
    try {
      const data = await fetchGitHubRecapData(parsed.username);
      loadFromGitHub(data, activePackId);
      setQuickGhInput('');
    } catch (err) {
      if (err instanceof GitHubFetchError) setQuickGhError(err.message);
      else setQuickGhError('Could not load GitHub profile. Try again.');
    } finally {
      setQuickGhLoading(false);
    }
  };

  const focusGitHubConnect = () => {
    setSelectedLayerId(null);
    setTab('text');
    setTimeout(() => quickGhInputRef.current?.focus(), 40);
  };

  const readFileAsDataUrl = (file: File, onLoaded: (url: string) => void) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onLoaded(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const tabs: Array<{ id: InspectorTab; label: string; icon: typeof Type }> = [
    { id: 'text', label: 'Text', icon: Type },
    { id: 'template', label: 'Packs', icon: Palette },
    { id: 'media', label: 'Images', icon: ImagePlus },
    { id: 'stickers', label: 'Stickers', icon: Sticker },
    { id: 'effects', label: 'Effects', icon: Sliders },
    { id: 'layers', label: 'Layers', icon: Layers },
  ];

  // Put selected image layer first in Media tab so its controls are immediately visible
  const orderedImageLayers = selectedLayer?.type === 'image'
    ? [selectedLayer, ...imageLayers.filter((l) => l.id !== selectedLayer.id)]
    : imageLayers;

  return (
    <div className="flex flex-col h-full bg-[#F1EEE7] text-[#121211]">
      {/* Tab Strip */}
      <div className="grid grid-cols-6 border-b border-[rgba(18,18,17,0.14)] bg-[#E6E2D9] shrink-0">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`py-2.5 px-1 flex flex-col items-center gap-1 text-[11px] font-medium border-b-2 transition-colors ${
                active
                  ? 'border-[#FF4A12] text-[#121211] bg-[#F1EEE7]'
                  : 'border-transparent text-[#4B4944] hover:text-[#121211]'
              }`}
            >
              <Icon size={15} strokeWidth={1.65} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Selection Context Strip — always clearly shows what you clicked on the card */}
      {selectedLayer && (
        <div className="px-3.5 py-2 bg-[#141413] text-[#F1EEE7] border-b border-[rgba(241,238,231,0.12)] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#FF4A12] shrink-0" />
            <span className="text-[12px] font-medium truncate">
              Selected: <span className="text-[#D9FF9E]">{selectedLayer.name}</span>
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => updateLayer(card.id, selectedLayer.id, { visible: !selectedLayer.visible })}
              aria-label={selectedLayer.visible ? 'Hide selected' : 'Show selected'}
              className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#2A2A27]"
            >
              {selectedLayer.visible ? <Eye size={13} /> : <EyeOff size={13} />}
            </button>
            <button
              type="button"
              onClick={() => deleteLayer(card.id, selectedLayer.id)}
              aria-label="Delete selected layer"
              className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#3B1313] text-[#FCA5A5]"
            >
              <Trash2 size={13} />
            </button>
            <button
              type="button"
              onClick={() => setSelectedLayerId(null)}
              aria-label="Clear selection"
              title="Done editing this element"
              className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#2A2A27]"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Inspector Body */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto studio-scroll p-4 space-y-5">
        {/* CONTEXTUAL DATA-VIZ INSPECTOR (appears right at top whenever user clicks QR/Barcode, Heatmap, Receipt, CD-R, etc.) */}
        {selectedLayer && selectedLayer.type === 'dataviz' && (
          <div className="bg-white border-2 border-[#FF4A12] rounded-[8px] p-3.5 space-y-3">
            <div className="text-[12px] font-mono-ui font-semibold text-[#121211]">
              Editing Graphic — {selectedLayer.name}
            </div>

            {/* BARCODE / SCANNABLE QR CODE CONTROLS */}
            {selectedLayer.vizKind === 'barcode-graphic' && (
              <div className="space-y-3 pb-3 border-b border-[rgba(18,18,17,0.12)]">
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-[#4B4944] block">Code format</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['barcode', 'qr'] as const).map((m) => {
                      const active = String(selectedLayer.payload.mode ?? 'barcode') === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            const nextPatch: Partial<typeof selectedLayer> = {
                              name: m === 'qr' ? 'Scannable QR Code' : 'Profile Barcode',
                              payload: { ...selectedLayer.payload, mode: m },
                            };
                            // Automatically give QR codes a comfortable square-ish height if currently a thin barcode strip
                            if (m === 'qr' && selectedLayer.h < 0.16) {
                              nextPatch.h = 0.19;
                              nextPatch.w = Math.max(selectedLayer.w, 0.22);
                            }
                            updateLayer(card.id, selectedLayer.id, nextPatch);
                          }}
                          className={`h-9 px-2.5 text-[12px] font-medium rounded-[6px] border transition-colors ${
                            active
                              ? 'bg-[#121211] text-[#F1EEE7] border-[#121211]'
                              : 'bg-[#F1EEE7] text-[#121211] border-[rgba(18,18,17,0.2)]'
                          }`}
                        >
                          {m === 'qr' ? 'Scannable QR Code' : 'Editorial Barcode'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[#4B4944] block">
                    Target link URL (scanned by phone camera)
                  </label>
                  <input
                    type="url"
                    value={String(selectedLayer.payload.url ?? recapData?.profile.profileUrl ?? 'https://github.com')}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateLayer(card.id, selectedLayer.id, {
                        payload: { ...selectedLayer.payload, url: val },
                      });
                    }}
                    placeholder="https://github.com/username"
                    className="w-full h-9 px-2.5 bg-[#F1EEE7]/60 border border-[rgba(18,18,17,0.22)] rounded-[5px] text-[12px] font-mono-ui"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-[#4B4944] block">Caption underneath</label>
                  <input
                    type="text"
                    value={String(selectedLayer.payload.code ?? '')}
                    onChange={(e) =>
                      updateLayer(card.id, selectedLayer.id, {
                        payload: { ...selectedLayer.payload, code: e.target.value },
                      })
                    }
                    placeholder="github.com/username"
                    className="w-full h-8 px-2.5 bg-[#F1EEE7]/60 border border-[rgba(18,18,17,0.22)] rounded-[5px] text-[12px] font-mono-ui"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <label className="text-[11px] flex flex-col gap-1">
                <span className="text-[#4B4944]">
                  {selectedLayer.vizKind === 'barcode-graphic' ? 'Code Ink' : 'Primary'}
                </span>
                <input
                  type="color"
                  value={selectedLayer.primaryColor}
                  onChange={(e) => updateLayer(card.id, selectedLayer.id, { primaryColor: e.target.value })}
                  className="w-full h-8 cursor-pointer rounded border border-[rgba(18,18,17,0.2)]"
                />
              </label>
              <label className="text-[11px] flex flex-col gap-1">
                <span className="text-[#4B4944]">
                  {selectedLayer.vizKind === 'barcode-graphic' ? 'Label Color' : 'Accent'}
                </span>
                <input
                  type="color"
                  value={
                    selectedLayer.vizKind === 'barcode-graphic'
                      ? selectedLayer.textColor
                      : selectedLayer.accentColor
                  }
                  onChange={(e) =>
                    updateLayer(
                      card.id,
                      selectedLayer.id,
                      selectedLayer.vizKind === 'barcode-graphic'
                        ? { textColor: e.target.value }
                        : { accentColor: e.target.value }
                    )
                  }
                  className="w-full h-8 cursor-pointer rounded border border-[rgba(18,18,17,0.2)]"
                />
              </label>
              <label className="text-[11px] flex flex-col gap-1">
                <span className="text-[#4B4944]">
                  {selectedLayer.vizKind === 'barcode-graphic' ? 'Background' : 'Surface'}
                </span>
                <input
                  type="color"
                  value={
                    selectedLayer.surfaceColor.startsWith('#') ? selectedLayer.surfaceColor : '#FFFFFF'
                  }
                  onChange={(e) => updateLayer(card.id, selectedLayer.id, { surfaceColor: e.target.value })}
                  className="w-full h-8 cursor-pointer rounded border border-[rgba(18,18,17,0.2)]"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] flex justify-between text-[#4B4944]">
                  <span>Opacity</span>
                  <span className="font-mono-ui">{Math.round(selectedLayer.opacity * 100)}%</span>
                </label>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={Math.round(selectedLayer.opacity * 100)}
                  onChange={(e) =>
                    updateLayer(card.id, selectedLayer.id, { opacity: Number(e.target.value) / 100 })
                  }
                  className="w-full accent-[#FF4A12]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] flex justify-between text-[#4B4944]">
                  <span>Rotation</span>
                  <span className="font-mono-ui">{selectedLayer.rotation}°</span>
                </label>
                <input
                  type="range"
                  min={-45}
                  max={45}
                  value={selectedLayer.rotation}
                  onChange={(e) =>
                    updateLayer(card.id, selectedLayer.id, { rotation: Number(e.target.value) })
                  }
                  className="w-full accent-[#FF4A12]"
                />
              </div>
            </div>
          </div>
        )}

        {/* TEXT & COPY TAB */}
        {tab === 'text' && (
          <div className="space-y-4">
            {/* SELECTED TEXT LAYER CONTROLS RIGHT AT THE TOP (immediately visible on click!) */}
            {selectedLayer && selectedLayer.type === 'text' && (
              <div className="bg-white border-2 border-[#FF4A12] rounded-[8px] p-3.5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-mono-ui font-semibold text-[#121211]">
                    Editing — {selectedLayer.name}
                  </span>
                  {isSample && (
                    <button
                      type="button"
                      onClick={focusGitHubConnect}
                      className="text-[11px] font-mono-ui text-[#C43408] hover:underline"
                    >
                      Auto-fill from GitHub
                    </button>
                  )}
                </div>

                <textarea
                  rows={selectedLayer.content.includes('\n') || selectedLayer.content.length > 34 ? 2 : 1}
                  value={selectedLayer.content}
                  onChange={(e) =>
                    updateLayer(card.id, selectedLayer.id, {
                      content: e.target.value,
                      animateNumber: undefined,
                    })
                  }
                  className="w-full px-2.5 py-2 bg-[#F1EEE7]/50 border border-[rgba(18,18,17,0.22)] rounded-[5px] text-[13.5px] font-medium resize-none"
                />

                {/* Text Color Swatches + Custom Picker immediately accessible! */}
                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium flex items-center justify-between">
                    <span>Text color</span>
                    <input
                      type="color"
                      value={selectedLayer.color}
                      onChange={(e) => updateLayer(card.id, selectedLayer.id, { color: e.target.value })}
                      className="w-7 h-6 cursor-pointer border-0 bg-transparent"
                    />
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateLayer(card.id, selectedLayer.id, { color: hex })}
                        className={`w-6 h-6 rounded-[4px] border ${
                          selectedLayer.color.toLowerCase() === hex.toLowerCase()
                            ? 'border-2 border-[#FF4A12] scale-110'
                            : 'border-[rgba(18,18,17,0.25)]'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={`Text color ${hex}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[12px] font-medium block">Font family</label>
                  <select
                    value={selectedLayer.fontFamily}
                    onChange={(e) =>
                      updateLayer(card.id, selectedLayer.id, {
                        fontFamily: e.target.value as FontFamilyId,
                      })
                    }
                    className="w-full h-9 px-2.5 bg-[#F1EEE7]/50 border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[13px]"
                  >
                    {CARD_FONTS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label} ({f.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[12px] font-medium flex justify-between">
                      <span>Size</span>
                      <span className="font-mono-ui">{Math.round(selectedLayer.fontSize)}px</span>
                    </label>
                    <input
                      type="range"
                      min={14}
                      max={240}
                      value={selectedLayer.fontSize}
                      onChange={(e) =>
                        updateLayer(card.id, selectedLayer.id, { fontSize: Number(e.target.value) })
                      }
                      className="w-full accent-[#FF4A12]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[12px] font-medium flex justify-between">
                      <span>Opacity</span>
                      <span className="font-mono-ui">{Math.round(selectedLayer.opacity * 100)}%</span>
                    </label>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={Math.round(selectedLayer.opacity * 100)}
                      onChange={(e) =>
                        updateLayer(card.id, selectedLayer.id, { opacity: Number(e.target.value) / 100 })
                      }
                      className="w-full accent-[#FF4A12]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[12px] font-medium block">Text style</label>
                    <select
                      value={selectedLayer.fillStyle}
                      onChange={(e) =>
                        updateLayer(card.id, selectedLayer.id, {
                          fillStyle: e.target.value as TextFillStyle,
                        })
                      }
                      className="w-full h-9 px-2 bg-[#F1EEE7]/50 border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[12px]"
                    >
                      <option value="solid">Solid ink</option>
                      <option value="chrome">Y2K Chrome (Tinted)</option>
                      <option value="gold-crimson">Metallic Gradient</option>
                      <option value="extrude">3D Extrude</option>
                      <option value="outline">Outline stroke</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[12px] font-medium block">Alignment</label>
                    <div className="grid grid-cols-3 gap-1">
                      {(['left', 'center', 'right'] as const).map((al) => {
                        const Icon = al === 'left' ? AlignLeft : al === 'center' ? AlignCenter : AlignRight;
                        return (
                          <button
                            key={al}
                            type="button"
                            onClick={() => updateLayer(card.id, selectedLayer.id, { align: al })}
                            className={`h-9 flex items-center justify-center rounded-[5px] border ${
                              selectedLayer.align === al
                                ? 'bg-[#121211] text-[#F1EEE7] border-[#121211]'
                                : 'bg-white border-[rgba(18,18,17,0.2)]'
                            }`}
                          >
                            <Icon size={14} />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[12px] font-medium flex justify-between">
                    <span>Rotation</span>
                    <span className="font-mono-ui">{selectedLayer.rotation}°</span>
                  </label>
                  <input
                    type="range"
                    min={-90}
                    max={90}
                    value={selectedLayer.rotation}
                    onChange={(e) =>
                      updateLayer(card.id, selectedLayer.id, { rotation: Number(e.target.value) })
                    }
                    className="w-full accent-[#FF4A12]"
                  />
                </div>
              </div>
            )}

            {/* INLINE GITHUB AUTO-FILL BANNER */}
            {isSample ? (
              <form
                onSubmit={handleQuickGitHubSync}
                className="bg-[#141413] text-[#F1EEE7] rounded-[8px] p-3.5 space-y-2.5 border border-[#121211]"
              >
                <div className="flex items-center gap-1.5 text-[12px] font-semibold">
                  <Github size={14} className="text-[#D9FF9E]" />
                  <span>GitHub not connected (using sample text)</span>
                </div>
                <p className="text-[11.5px] text-[#B5B0A6] leading-snug">
                  Connect your GitHub username or profile URL to auto-fill every background name, stat, repo, and avatar across all cards — or type manually below.
                </p>
                <div className="flex gap-1.5">
                  <input
                    ref={quickGhInputRef}
                    type="text"
                    value={quickGhInput}
                    onChange={(e) => {
                      setQuickGhInput(e.target.value);
                      if (quickGhError) setQuickGhError(null);
                    }}
                    disabled={quickGhLoading}
                    placeholder="username or github.com/user"
                    className="flex-1 min-w-0 h-9 px-2.5 bg-[#232320] text-[#F1EEE7] placeholder:text-[#86827A] border border-[rgba(241,238,231,0.2)] rounded-[5px] text-[12px] font-mono-ui"
                  />
                  <button
                    type="submit"
                    disabled={quickGhLoading}
                    className="btn-primary h-9 px-3 text-[12px] shrink-0 inline-flex items-center gap-1"
                  >
                    {quickGhLoading ? <Loader2 size={13} className="animate-spin" /> : 'Auto-fill'}
                  </button>
                </div>
                {quickGhError && <p className="text-[11px] text-[#FCA5A5]">{quickGhError}</p>}
              </form>
            ) : (
              <div className="bg-[#ECFDF5] border border-[#15803D]/40 text-[#14532D] rounded-[8px] px-3 py-2.5 flex items-center justify-between gap-2 text-[12px]">
                <span className="inline-flex items-center gap-1.5 font-medium truncate">
                  <CheckCircle2 size={14} className="shrink-0" />
                  Synced from GitHub (@{recapData?.profile.username})
                </span>
                <span className="text-[11px] text-[#166534] shrink-0">Click any text to style</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              <div>
                <h3 className="text-[14px] font-semibold">All text layers on this card</h3>
                <p className="text-[12px] text-[#4B4944]">
                  Click any box on the card or below to edit color, font &amp; size.
                </p>
              </div>
              <button
                type="button"
                onClick={() => addTextLayer(card.id)}
                className="btn-secondary h-8 px-2.5 text-[12px] inline-flex items-center gap-1 shrink-0"
              >
                <Plus size={13} />
                Add text
              </button>
            </div>

            <div className="space-y-2.5">
              {textLayers.map((tl) => {
                const isSel = tl.id === selectedLayerId;
                const isAutoBindable =
                  tl.role === 'bg-display' ||
                  tl.role === 'heading' ||
                  tl.role === 'stat' ||
                  tl.role === 'footer';

                return (
                  <div
                    key={tl.id}
                    onClick={() => setSelectedLayerId(tl.id)}
                    className={`p-2.5 rounded-[6px] border transition-colors cursor-pointer ${
                      isSel
                        ? 'bg-white border-[#FF4A12]'
                        : 'bg-[#E6E2D9]/60 border-[rgba(18,18,17,0.12)] hover:border-[rgba(18,18,17,0.3)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-mono-ui font-semibold text-[#4B4944] truncate">
                        {tl.name}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {isSample && isAutoBindable && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              focusGitHubConnect();
                            }}
                            className="text-[10px] font-mono-ui text-[#C43408] hover:underline"
                          >
                            Connect GitHub
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateLayer(card.id, tl.id, { visible: !tl.visible });
                          }}
                          aria-label={tl.visible ? 'Hide layer' : 'Show layer'}
                          className="text-[#4B4944] hover:text-[#121211]"
                        >
                          {tl.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={tl.content.includes('\n') || tl.content.length > 36 ? 2 : 1}
                      value={tl.content}
                      onChange={(e) =>
                        updateLayer(card.id, tl.id, {
                          content: e.target.value,
                          animateNumber: undefined,
                        })
                      }
                      className="w-full px-2.5 py-1.5 bg-white border border-[rgba(18,18,17,0.18)] rounded-[4px] text-[13px] resize-none"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* PACKS & STYLE TAB */}
        {tab === 'template' && (
          <div className="space-y-5">
            <div className="space-y-2 pb-4 border-b border-[rgba(18,18,17,0.14)]">
              <div className="text-[13px] font-semibold">Switch full 7-card video pack</div>
              <p className="text-[12px] text-[#4B4944]">
                Apply a different designer theme across all cards while keeping your GitHub profile.
              </p>
              <div className="space-y-1.5">
                {DESIGNER_PACKS.map((pack) => {
                  const active = activePackId === pack.id;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => switchPack(pack.id as PackId)}
                      className={`w-full p-2.5 rounded-[6px] border text-left flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'bg-white border-[#FF4A12] ring-1 ring-[#FF4A12]'
                          : 'bg-[#E6E2D9]/60 border-[rgba(18,18,17,0.14)] hover:bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-semibold truncate">{pack.name}</div>
                        <div className="text-[11px] text-[#4B4944] truncate">{pack.vibe}</div>
                      </div>
                      <span className="flex items-center -space-x-1 shrink-0">
                        {pack.palettePreview.map((hex, idx) => (
                          <span
                            key={idx}
                            className="w-3.5 h-3.5 rounded-full border border-[#121211]/40"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {card.packId === 'y2k-hardware' && templateMeta.options.length > 0 && (
              <div className="space-y-3 pb-4 border-b border-[rgba(18,18,17,0.14)]">
                <div className="text-[13px] font-semibold">{templateMeta.artDirection} options</div>
                {templateMeta.options.map((opt) => (
                  <div key={opt.key} className="space-y-2">
                    <label className="text-[12px] font-medium block text-[#4B4944]">{opt.label}</label>
                    {opt.type === 'color-preset' && opt.presets && (
                      <div className="grid grid-cols-2 gap-2">
                        {opt.presets.map((p) => {
                          const active = card.templateOptions[opt.key] === p.value;
                          return (
                            <button
                              key={p.value}
                              type="button"
                              onClick={() => applyTemplateOption(card.id, opt.key, p.value)}
                              className={`h-9 px-2.5 rounded-[6px] border text-[12px] flex items-center gap-2 ${
                                active
                                  ? 'border-[#121211] bg-white font-semibold'
                                  : 'border-[rgba(18,18,17,0.16)] bg-[#E6E2D9]/60'
                              }`}
                            >
                              <span
                                className="w-4 h-4 rounded-[3px] border border-[rgba(18,18,17,0.2)] shrink-0"
                                style={{ backgroundColor: p.value }}
                              />
                              <span className="truncate">{p.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[13px] font-semibold">Card background color</label>
                <input
                  type="color"
                  value={card.background.color}
                  onChange={(e) => updateCardBackground(card.id, { color: e.target.value })}
                  className="w-8 h-7 cursor-pointer border-0 bg-transparent"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => updateCardBackground(card.id, { color: hex })}
                    className={`w-7 h-7 rounded-[4px] border ${
                      card.background.color.toLowerCase() === hex.toLowerCase()
                        ? 'border-2 border-[#FF4A12]'
                        : 'border-[rgba(18,18,17,0.25)]'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Background ${hex}`}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[13px] font-semibold block">Graphic backdrop pattern</label>
              <div className="grid grid-cols-2 gap-1.5">
                {PATTERNS.map((pat) => (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => updateCardBackground(card.id, { pattern: pat.id })}
                    className={`h-9 px-2.5 text-[12px] rounded-[6px] border text-left ${
                      card.background.pattern === pat.id
                        ? 'bg-[#121211] text-[#F1EEE7] border-[#121211]'
                        : 'bg-white border-[rgba(18,18,17,0.18)]'
                    }`}
                  >
                    {pat.label}
                  </button>
                ))}
              </div>
              <div className="pt-1 space-y-1">
                <label className="text-[12px] flex justify-between text-[#4B4944]">
                  <span>Pattern strength</span>
                  <span className="font-mono-ui">{Math.round(card.background.patternOpacity * 100)}%</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={50}
                  value={Math.round(card.background.patternOpacity * 100)}
                  onChange={(e) =>
                    updateCardBackground(card.id, { patternOpacity: Number(e.target.value) / 100 })
                  }
                  className="w-full accent-[#FF4A12]"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[rgba(18,18,17,0.14)] space-y-2">
              <div className="text-[13px] font-semibold">Custom artwork helper</div>
              <p className="text-[12px] text-[#4B4944]">
                Copy a tailored style &amp; composition prompt for external image generators.
              </p>
              <button
                type="button"
                onClick={onOpenAiPrompt}
                className="btn-secondary w-full h-10 text-[13px] inline-flex items-center justify-center gap-2"
              >
                <Sparkles size={14} />
                Get an AI image prompt
              </button>
            </div>
          </div>
        )}

        {/* IMAGES & TRANSPARENT PNG TAB — Selected Image Layer ALWAYS Shown Right at Top! */}
        {tab === 'media' && (
          <div className="space-y-5">
            {orderedImageLayers.length > 0 && (
              <div className="space-y-3">
                <div className="text-[13px] font-semibold">Card photo / portrait layers</div>
                <input
                  ref={replaceImgRef}
                  type="file"
                  accept="image/png,image/webp,image/jpeg"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    const targetId = selectedLayer?.type === 'image' ? selectedLayer.id : orderedImageLayers[0].id;
                    if (f && targetId) {
                      readFileAsDataUrl(f, (url) => updateLayer(card.id, targetId, { src: url }));
                    }
                    e.target.value = '';
                  }}
                />
                {orderedImageLayers.map((il) => {
                  const isSel = selectedLayerId === il.id;
                  return (
                    <div
                      key={il.id}
                      onClick={() => setSelectedLayerId(il.id)}
                      className={`p-3 rounded-[8px] space-y-2.5 cursor-pointer ${
                        isSel
                          ? 'bg-white border-2 border-[#FF4A12]'
                          : 'bg-[#E6E2D9]/60 border border-[rgba(18,18,17,0.14)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold truncate">{il.name}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedLayerId(il.id);
                            replaceImgRef.current?.click();
                          }}
                          className="text-[11px] font-mono-ui underline shrink-0"
                        >
                          Upload photo
                        </button>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[11px] text-[#4B4944] block">Quick cutouts &amp; portraits</span>
                        <div className="grid grid-cols-4 gap-1.5">
                          {SAMPLE_PORTRAITS.map((sp) => (
                            <button
                              key={sp.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const isCutout = sp.src.endsWith('.png');
                                updateLayer(card.id, il.id, {
                                  src: sp.src,
                                  fit: isCutout ? 'contain' : 'cover',
                                  treatment: isCutout ? 'none' : il.treatment,
                                });
                              }}
                              title={sp.label}
                              className={`h-11 overflow-hidden rounded-[4px] border-2 bg-[#141413] ${
                                il.src === sp.src ? 'border-[#FF4A12]' : 'border-transparent'
                              }`}
                            >
                              <img src={sp.src} alt={sp.label} className="w-full h-full object-cover" />
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] text-[#4B4944] block mb-1">Treatment</label>
                          <select
                            value={il.treatment}
                            onChange={(e) =>
                              updateLayer(card.id, il.id, { treatment: e.target.value as ImageTreatment })
                            }
                            className="w-full h-8 px-1.5 bg-white border border-[rgba(18,18,17,0.2)] rounded-[4px] text-[12px]"
                          >
                            {TREATMENTS.map((tr) => (
                              <option key={tr.id} value={tr.id}>
                                {tr.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-[11px] text-[#4B4944] block mb-1">Frame shape</label>
                          <select
                            value={il.clipShape ?? 'rect'}
                            onChange={(e) =>
                              updateLayer(card.id, il.id, {
                                clipShape: e.target.value as ImageLayer['clipShape'],
                              })
                            }
                            className="w-full h-8 px-1.5 bg-white border border-[rgba(18,18,17,0.2)] rounded-[4px] text-[12px]"
                          >
                            <option value="rect">Square print</option>
                            <option value="circle">Circle</option>
                            <option value="arch">Arch</option>
                            <option value="blob">Scallop cutout</option>
                          </select>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[11px] flex justify-between text-[#4B4944]">
                          <span>Opacity</span>
                          <span className="font-mono-ui">{Math.round(il.opacity * 100)}%</span>
                        </label>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          value={Math.round(il.opacity * 100)}
                          onChange={(e) =>
                            updateLayer(card.id, il.id, { opacity: Number(e.target.value) / 100 })
                          }
                          className="w-full accent-[#FF4A12]"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-2 pt-3 border-t border-[rgba(18,18,17,0.14)]">
              <h3 className="text-[13px] font-semibold">Upload transparent PNG or cutout</h3>
              <p className="text-[12px] text-[#4B4944]">
                Add cutouts, logos, characters, or photos directly onto the card. Files stay locally in your browser.
              </p>
              <input
                ref={pngFileRef}
                type="file"
                accept="image/png,image/webp,image/jpeg"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) readFileAsDataUrl(f, (url) => addImageLayer(card.id, url, f.name.slice(0, 18)));
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => pngFileRef.current?.click()}
                className="btn-primary w-full h-10 text-[13px] inline-flex items-center justify-center gap-2"
              >
                <ImagePlus size={15} />
                Upload PNG / cutout layer
              </button>
              <button
                type="button"
                onClick={onOpenAiPrompt}
                className="btn-secondary w-full h-9 text-[12px] inline-flex items-center justify-center gap-1.5"
              >
                <Sparkles size={13} />
                Get No-Background AI Prompt (Character / Font)
              </button>
            </div>

            <div className="space-y-2 pt-3 border-t border-[rgba(18,18,17,0.14)]">
              <h3 className="text-[13px] font-semibold">Custom background image</h3>
              <input
                ref={bgFileRef}
                type="file"
                accept="image/png,image/webp,image/jpeg"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    readFileAsDataUrl(f, (url) =>
                      updateCardBackground(card.id, { imageUrl: url, imageOpacity: 0.55 })
                    );
                  }
                  e.target.value = '';
                }}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => bgFileRef.current?.click()}
                  className="btn-secondary flex-1 h-9 text-[12px]"
                >
                  {card.background.imageUrl ? 'Replace background' : 'Upload background'}
                </button>
                {card.background.imageUrl && (
                  <button
                    type="button"
                    onClick={() => updateCardBackground(card.id, { imageUrl: null })}
                    className="btn-secondary h-9 px-3 text-[12px]"
                  >
                    Remove
                  </button>
                )}
              </div>

              {card.background.imageUrl && (
                <div className="space-y-2.5 pt-2">
                  <div className="space-y-1">
                    <label className="text-[12px] flex justify-between">
                      <span>Background photo opacity</span>
                      <span className="font-mono-ui">{Math.round(card.background.imageOpacity * 100)}%</span>
                    </label>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={Math.round(card.background.imageOpacity * 100)}
                      onChange={(e) =>
                        updateCardBackground(card.id, { imageOpacity: Number(e.target.value) / 100 })
                      }
                      className="w-full accent-[#FF4A12]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[12px] block">Background treatment</label>
                    <select
                      value={card.background.imageTreatment}
                      onChange={(e) =>
                        updateCardBackground(card.id, {
                          imageTreatment: e.target.value as ImageTreatment,
                        })
                      }
                      className="w-full h-9 px-2 bg-white border border-[rgba(18,18,17,0.2)] rounded-[6px] text-[12px]"
                    >
                      {TREATMENTS.map((tr) => (
                        <option key={tr.id} value={tr.id}>
                          {tr.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>

            <p className="text-[11px] text-[#78746C] leading-relaxed">
              Sample portraits are open-licensed CC0 photography. You are responsible for holding rights to any custom images you upload; all uploads remain locally in your browser.
            </p>
          </div>
        )}

        {/* STICKERS & SHAPES TAB — Selected Sticker/Shape Controls Right at Top! */}
        {tab === 'stickers' && (
          <div className="space-y-5">
            {selectedLayer && (selectedLayer.type === 'sticker' || selectedLayer.type === 'shape') && (
              <div className="bg-white border-2 border-[#FF4A12] rounded-[8px] p-3.5 space-y-3">
                <div className="text-[12px] font-mono-ui font-semibold text-[#121211]">
                  Editing — {selectedLayer.name}
                </div>
                {selectedLayer.type === 'sticker' && (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <label className="text-[12px] flex items-center justify-between">
                        <span>Primary</span>
                        <input
                          type="color"
                          value={selectedLayer.color}
                          onChange={(e) => updateLayer(card.id, selectedLayer.id, { color: e.target.value })}
                        />
                      </label>
                      <label className="text-[12px] flex items-center justify-between">
                        <span>Accent</span>
                        <input
                          type="color"
                          value={selectedLayer.secondaryColor}
                          onChange={(e) =>
                            updateLayer(card.id, selectedLayer.id, { secondaryColor: e.target.value })
                          }
                        />
                      </label>
                    </div>
                    {selectedLayer.labelText !== undefined && (
                      <div className="space-y-1">
                        <label className="text-[12px] block">Sticker label text</label>
                        <input
                          type="text"
                          value={selectedLayer.labelText}
                          onChange={(e) =>
                            updateLayer(card.id, selectedLayer.id, { labelText: e.target.value })
                          }
                          className="w-full h-9 px-2.5 bg-[#F1EEE7]/60 border border-[rgba(18,18,17,0.2)] rounded-[6px] text-[12px] font-mono-ui"
                        />
                      </div>
                    )}
                  </>
                )}
                {selectedLayer.type === 'shape' && (
                  <div className="space-y-1.5">
                    <label className="text-[12px] flex items-center justify-between">
                      <span>Fill color</span>
                      <input
                        type="color"
                        value={selectedLayer.fillColor}
                        onChange={(e) => updateLayer(card.id, selectedLayer.id, { fillColor: e.target.value })}
                      />
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {SWATCHES.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => updateLayer(card.id, selectedLayer.id, { fillColor: hex })}
                          className="w-6 h-6 rounded-[4px] border border-[rgba(18,18,17,0.25)]"
                          style={{ backgroundColor: hex }}
                          aria-label={`Shape fill ${hex}`}
                        />
                      ))}
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] flex justify-between text-[#4B4944]">
                      <span>Opacity</span>
                      <span className="font-mono-ui">{Math.round(selectedLayer.opacity * 100)}%</span>
                    </label>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={Math.round(selectedLayer.opacity * 100)}
                      onChange={(e) =>
                        updateLayer(card.id, selectedLayer.id, { opacity: Number(e.target.value) / 100 })
                      }
                      className="w-full accent-[#FF4A12]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] flex justify-between text-[#4B4944]">
                      <span>Rotation</span>
                      <span className="font-mono-ui">{selectedLayer.rotation}°</span>
                    </label>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      value={selectedLayer.rotation}
                      onChange={(e) =>
                        updateLayer(card.id, selectedLayer.id, { rotation: Number(e.target.value) })
                      }
                      className="w-full accent-[#FF4A12]"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2 pb-4 border-b border-[rgba(18,18,17,0.14)]">
              <h3 className="text-[13px] font-semibold">Scannable QR code &amp; barcode</h3>
              <p className="text-[12px] text-[#4B4944]">
                Links to your GitHub profile by default—edit the URL anytime after placing.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => addQrBarcodeLayer(card.id, 'qr')}
                  className="btn-primary h-10 px-2.5 text-[12px] inline-flex items-center justify-center gap-1.5"
                >
                  <QrCode size={14} />
                  Add QR Code
                </button>
                <button
                  type="button"
                  onClick={() => addQrBarcodeLayer(card.id, 'barcode')}
                  className="btn-secondary h-10 px-2.5 text-[12px] inline-flex items-center justify-center gap-1.5"
                >
                  Add Barcode
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-[13px] font-semibold">Y2K vector stickers</h3>
              <p className="text-[12px] text-[#4B4944]">Click any sticker to place it on your card, then drag or resize.</p>
              <div className="grid grid-cols-2 gap-2">
                {STICKER_CATALOG.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => addStickerLayer(card.id, st.id)}
                    className="h-10 px-2.5 bg-white hover:bg-[#E6E2D9] border border-[rgba(18,18,17,0.18)] rounded-[6px] text-[12px] flex items-center gap-2 text-left transition-colors"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#121211] shrink-0"
                      style={{ backgroundColor: st.defaultColor }}
                    />
                    <span className="truncate">{st.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t border-[rgba(18,18,17,0.14)]">
              <h3 className="text-[13px] font-semibold">Graphic shapes</h3>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['rect', 'Box'],
                    ['circle', 'Circle'],
                    ['pill', 'Pill'],
                    ['line', 'Rule'],
                    ['checker-strip', 'Checker'],
                    ['tape-strip', 'Tape'],
                  ] as Array<[ShapeKind, string]>
                ).map(([kind, label]) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => addShapeLayer(card.id, kind)}
                    className="h-9 bg-white hover:bg-[#E6E2D9] border border-[rgba(18,18,17,0.18)] rounded-[6px] text-[12px]"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* VISUAL EFFECTS TAB */}
        {tab === 'effects' && (
          <div className="space-y-4">
            <h3 className="text-[13px] font-semibold">Print &amp; analog texture overlays</h3>

            {(
              [
                ['grain', '35mm Film grain', card.effects.grain],
                ['halftone', 'Halftone screen', card.effects.halftone],
                ['scanlines', 'CRT scanlines', card.effects.scanlines],
                ['vignette', 'Flash vignette', card.effects.vignette],
                ['chromaticShift', 'Print registration', card.effects.chromaticShift],
              ] as const
            ).map(([key, label, val]) => (
              <div key={key} className="space-y-1">
                <label className="text-[12px] flex justify-between">
                  <span>{label}</span>
                  <span className="font-mono-ui">{Math.round(val * 100)}%</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(val * 100)}
                  onChange={(e) =>
                    updateCardEffects(card.id, { [key]: Number(e.target.value) / 100 })
                  }
                  className="w-full accent-[#FF4A12]"
                />
              </div>
            ))}

            <div className="pt-3 border-t border-[rgba(18,18,17,0.14)] flex items-center justify-between">
              <label className="text-[13px] font-medium flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={card.effects.frameBorder}
                  onChange={(e) => updateCardEffects(card.id, { frameBorder: e.target.checked })}
                  className="w-4 h-4 accent-[#FF4A12]"
                />
                Editorial frame border
              </label>
              {card.effects.frameBorder && (
                <input
                  type="color"
                  value={card.effects.frameBorderColor}
                  onChange={(e) => updateCardEffects(card.id, { frameBorderColor: e.target.value })}
                />
              )}
            </div>
          </div>
        )}

        {/* LAYERS TAB */}
        {tab === 'layers' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="text-[13px] font-semibold">Layer order (top to bottom)</h3>
              <button
                type="button"
                onClick={() => resetCard(card.id)}
                className="btn-secondary h-8 px-2.5 text-[11.5px] inline-flex items-center gap-1"
              >
                <RotateCcw size={12} />
                Reset card
              </button>
            </div>
            {[...card.layers].reverse().map((layer) => {
              const isSel = layer.id === selectedLayerId;
              return (
                <div
                  key={layer.id}
                  onClick={() => setSelectedLayerId(layer.id)}
                  className={`px-2.5 py-2 rounded-[6px] border flex items-center justify-between gap-2 cursor-pointer ${
                    isSel ? 'bg-white border-[#FF4A12]' : 'bg-[#E6E2D9]/60 border-[rgba(18,18,17,0.12)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[12px] font-medium truncate">{layer.name}</div>
                    <div className="text-[10px] font-mono-ui text-[#78746C] uppercase">{layer.type}</div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        reorderLayer(card.id, layer.id, 'up');
                      }}
                      aria-label="Bring forward"
                      className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#DAD5CA]"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        reorderLayer(card.id, layer.id, 'down');
                      }}
                      aria-label="Send backward"
                      className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#DAD5CA]"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        updateLayer(card.id, layer.id, { visible: !layer.visible });
                      }}
                      aria-label={layer.visible ? 'Hide' : 'Show'}
                      className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#DAD5CA]"
                    >
                      {layer.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteLayer(card.id, layer.id);
                      }}
                      aria-label="Delete layer"
                      className="w-7 h-7 flex items-center justify-center rounded hover:bg-[#FEE2E2] text-[#B91C1C]"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
