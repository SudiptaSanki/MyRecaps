import { create } from 'zustand';
import { temporal } from 'zundo';
import { del, get, set } from 'idb-keyval';
import type {
  AspectRatio,
  CardBackground,
  CardDoc,
  CardEffects,
  CardLayer,
  GitHubRecapData,
  KineticReelConfig,
  PackId,
  ShapeKind,
  StickerId,
  TemplateId,
  TransitionStyle,
  VideoProjectConfig,
  VideoScene,
} from '@/types/recap';
import { getTemplateMeta } from '@/lib/templates/catalog';
import { generatePackDeck, getDesignerPack } from '@/lib/templates/packs';
import { SAMPLE_RECAP_DATA } from '@/lib/templates/sampleData';
import { STICKER_CATALOG } from '@/lib/render/stickers';
import { recommendTrackForRecap } from '@/lib/audio/synth';
import { buildDefaultKineticConfig } from '@/lib/render/kineticReel';

const STORAGE_KEY = 'myrecaps-2026-project-v2';

function buildDefaultVideoConfig(cards: CardDoc[], data: GitHubRecapData, packId: PackId): VideoProjectConfig {
  const pack = getDesignerPack(packId);
  const username = data.profile.username;
  const recommended = recommendTrackForRecap(data);
  const transitions: TransitionStyle[] = [
    'slide-left',
    'zoom-in',
    'crossfade',
    'scan-wipe',
    'slide-left',
    'flash-cut',
    'crossfade',
  ];

  const scenes: VideoScene[] = cards.map((card, i) => ({
    id: `scene-${card.id}`,
    cardId: card.id,
    enabled: true,
    durationSec: 3.5,
    animationStyle: card.animationStyle,
    transitionIn: i === 0 ? 'crossfade' : transitions[i % transitions.length],
  }));

  const platform = data.platform ?? 'github';
  const cleanUrl = data.profile.profileUrl.replace(/^https?:\/\/(www\.)?/i, '');
  const introSubline =
    platform === 'linkedin'
      ? '2026 LINKEDIN RECAP'
      : platform === 'x'
      ? '2026 X RECAP'
      : '2026 DEVELOPER RECAP';

  return {
    fps: 30,
    mode: 'cards',
    intro: {
      enabled: true,
      headline: `@${username}`,
      subline: introSubline,
      bgColor: pack.introColors.bg,
      inkColor: pack.introColors.ink,
      accentColor: pack.introColors.accent,
      durationSec: 2.2,
    },
    outro: {
      enabled: true,
      headline: 'SEE YOU IN 2027',
      subline: `${cleanUrl} · myrecaps`,
      bgColor: pack.outroColors.bg,
      inkColor: pack.outroColors.ink,
      accentColor: pack.outroColors.accent,
      durationSec: 2.4,
    },
    scenes,
    audio: {
      trackId: recommended.trackId,
      customFileName: null,
      volume: 0.72,
      muted: false,
      fadeInSec: 0.6,
      fadeOutSec: 1.2,
    },
    kinetic: buildDefaultKineticConfig(data),
  };
}

interface PersistedSnapshot {
  activePackId: PackId;
  recapData: GitHubRecapData | null;
  cards: CardDoc[];
  activeCardId: string;
  aspectRatio: AspectRatio;
  video: VideoProjectConfig;
}

export interface ProjectState {
  hydrated: boolean;
  activePackId: PackId;
  recapData: GitHubRecapData | null;
  cards: CardDoc[];
  activeCardId: string;
  selectedLayerId: string | null;
  aspectRatio: AspectRatio;
  video: VideoProjectConfig;
  customAudioBuffer: AudioBuffer | null;

  hydrateFromStorage: () => Promise<void>;
  clearLocalData: () => Promise<void>;

  loadFromGitHub: (data: GitHubRecapData, packId?: PackId) => void;
  startFromPack: (packId: PackId) => void;
  switchPack: (packId: PackId) => void;
  startFromTemplate: (templateId: TemplateId, packId?: PackId) => void;
  startSampleDeck: () => void;

  setAspectRatio: (ratio: AspectRatio) => void;
  setActiveCardId: (cardId: string) => void;
  setSelectedLayerId: (layerId: string | null) => void;

  addTemplateCard: (templateId: TemplateId, packId?: PackId) => void;
  removeCard: (cardId: string) => void;
  resetActiveCard: () => void;
  resetCard: (cardId: string) => void;

  updateCardBackground: (cardId: string, patch: Partial<CardBackground>) => void;
  updateCardEffects: (cardId: string, patch: Partial<CardEffects>) => void;
  applyTemplateOption: (cardId: string, key: string, value: string | boolean) => void;

  updateLayer: (cardId: string, layerId: string, patch: Partial<CardLayer>) => void;
  updateLayerPositionForRatio: (
    cardId: string,
    layerId: string,
    box: { x: number; y: number; w: number; h: number }
  ) => void;
  addTextLayer: (cardId: string, initialText?: string) => void;
  addStickerLayer: (cardId: string, stickerId: StickerId) => void;
  addShapeLayer: (cardId: string, shapeKind: ShapeKind) => void;
  addImageLayer: (cardId: string, dataUrl: string, name?: string) => void;
  addQrBarcodeLayer: (cardId: string, mode: 'qr' | 'barcode') => void;
  deleteLayer: (cardId: string, layerId: string) => void;
  reorderLayer: (cardId: string, layerId: string, direction: 'up' | 'down') => void;

  updateVideoConfig: (patch: Partial<VideoProjectConfig>) => void;
  updateKineticConfig: (patch: Partial<KineticReelConfig>) => void;
  resetKineticConfig: () => void;
  updateVideoScene: (sceneId: string, patch: Partial<VideoScene>) => void;
  reorderVideoScenes: (fromIndex: number, toIndex: number) => void;
  setCustomAudio: (fileName: string | null, buffer: AudioBuffer | null) => void;
}

const DEFAULT_PACK: PackId = 'acid-flash';
const initialCards = generatePackDeck(DEFAULT_PACK, SAMPLE_RECAP_DATA);
const initialVideo = buildDefaultVideoConfig(initialCards, SAMPLE_RECAP_DATA, DEFAULT_PACK);

let saveTimer: number | null = null;
function schedulePersist(state: ProjectState): void {
  if (typeof window === 'undefined') return;
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    const snapshot: PersistedSnapshot = {
      activePackId: state.activePackId,
      recapData: state.recapData,
      cards: state.cards,
      activeCardId: state.activeCardId,
      aspectRatio: state.aspectRatio,
      video: state.video,
    };
    set(STORAGE_KEY, snapshot).catch(() => undefined);
  }, 450);
}

export const useProjectStore = create<ProjectState>()(
  temporal(
    (setState, getState) => ({
      hydrated: false,
      activePackId: DEFAULT_PACK,
      recapData: SAMPLE_RECAP_DATA,
      cards: initialCards,
      activeCardId: initialCards[0]?.id ?? '',
      selectedLayerId: null,
      aspectRatio: '4:5',
      video: initialVideo,
      customAudioBuffer: null,

      hydrateFromStorage: async () => {
        try {
          const saved = (await get(STORAGE_KEY)) as PersistedSnapshot | undefined;
          if (saved && Array.isArray(saved.cards) && saved.cards.length > 0) {
            const packId = saved.activePackId || DEFAULT_PACK;
            const resolvedData = saved.recapData ?? SAMPLE_RECAP_DATA;
            const baseVideo =
              saved.video || buildDefaultVideoConfig(saved.cards, resolvedData, packId);
            setState({
              hydrated: true,
              activePackId: packId,
              recapData: resolvedData,
              cards: saved.cards,
              activeCardId: saved.activeCardId || saved.cards[0].id,
              aspectRatio: saved.aspectRatio || '4:5',
              video: {
                ...baseVideo,
                mode: baseVideo.mode ?? 'cards',
                kinetic: baseVideo.kinetic ?? buildDefaultKineticConfig(resolvedData),
              },
            });
            return;
          }
        } catch {
          // ignore storage read error
        }
        setState({ hydrated: true });
      },

      clearLocalData: async () => {
        await del(STORAGE_KEY).catch(() => undefined);
        const freshCards = generatePackDeck(DEFAULT_PACK, SAMPLE_RECAP_DATA);
        setState({
          activePackId: DEFAULT_PACK,
          recapData: SAMPLE_RECAP_DATA,
          cards: freshCards,
          activeCardId: freshCards[0].id,
          selectedLayerId: null,
          aspectRatio: '4:5',
          video: buildDefaultVideoConfig(freshCards, SAMPLE_RECAP_DATA, DEFAULT_PACK),
          customAudioBuffer: null,
        });
      },

      loadFromGitHub: (data, packIdOverride) => {
        const packId = packIdOverride ?? getState().activePackId;
        const cards = generatePackDeck(packId, data);
        const video = buildDefaultVideoConfig(cards, data, packId);
        setState({
          activePackId: packId,
          recapData: data,
          cards,
          activeCardId: cards[0]?.id ?? '',
          selectedLayerId: null,
          video,
        });
        schedulePersist(getState());
      },

      startFromPack: (packId) => {
        const data = getState().recapData ?? SAMPLE_RECAP_DATA;
        const cards = generatePackDeck(packId, data);
        const video = buildDefaultVideoConfig(cards, data, packId);
        setState({
          activePackId: packId,
          recapData: data,
          cards,
          activeCardId: cards[0]?.id ?? '',
          selectedLayerId: null,
          video,
        });
        schedulePersist(getState());
      },

      switchPack: (packId) => {
        const data = getState().recapData ?? SAMPLE_RECAP_DATA;
        const prevVideo = getState().video;
        const cards = generatePackDeck(packId, data);
        const video = buildDefaultVideoConfig(cards, data, packId);
        video.audio = prevVideo.audio;
        video.mode = prevVideo.mode ?? 'cards';
        if (prevVideo.kinetic) video.kinetic = prevVideo.kinetic;
        setState({
          activePackId: packId,
          cards,
          activeCardId: cards[0]?.id ?? '',
          selectedLayerId: null,
          video,
        });
        schedulePersist(getState());
      },

      startFromTemplate: (templateId, packIdOverride) => {
        const packId = packIdOverride ?? getState().activePackId;
        const currentData = getState().recapData ?? SAMPLE_RECAP_DATA;
        const pack = getDesignerPack(packId);
        const primaryCard = pack.buildCard(templateId, currentData);
        const fullDeck = generatePackDeck(packId, currentData).filter((c) => c.templateId !== templateId);
        const cards = [primaryCard, ...fullDeck.slice(0, 6)];
        const video = buildDefaultVideoConfig(cards, currentData, packId);
        setState({
          activePackId: packId,
          recapData: currentData,
          cards,
          activeCardId: primaryCard.id,
          selectedLayerId: null,
          video,
        });
        schedulePersist(getState());
      },

      startSampleDeck: () => {
        const packId = getState().activePackId;
        const cards = generatePackDeck(packId, SAMPLE_RECAP_DATA);
        const video = buildDefaultVideoConfig(cards, SAMPLE_RECAP_DATA, packId);
        setState({
          recapData: SAMPLE_RECAP_DATA,
          cards,
          activeCardId: cards[0].id,
          selectedLayerId: null,
          video,
        });
        schedulePersist(getState());
      },

      setAspectRatio: (aspectRatio) => {
        setState({ aspectRatio });
        schedulePersist(getState());
      },

      setActiveCardId: (activeCardId) => {
        setState({ activeCardId, selectedLayerId: null });
      },

      setSelectedLayerId: (selectedLayerId) => {
        setState({ selectedLayerId });
      },

      addTemplateCard: (templateId, packIdOverride) => {
        const packId = packIdOverride ?? getState().activePackId;
        const data = getState().recapData ?? SAMPLE_RECAP_DATA;
        const base = getDesignerPack(packId).buildCard(templateId, data);
        const uniqueId = `${base.id}-${Date.now().toString(36)}`;
        const newCard: CardDoc = { ...base, id: uniqueId };
        const newScene: VideoScene = {
          id: `scene-${uniqueId}`,
          cardId: uniqueId,
          enabled: true,
          durationSec: 3.5,
          animationStyle: newCard.animationStyle,
          transitionIn: 'crossfade',
        };
        setState((s) => ({
          cards: [...s.cards, newCard],
          activeCardId: uniqueId,
          selectedLayerId: null,
          video: { ...s.video, scenes: [...s.video.scenes, newScene] },
        }));
        schedulePersist(getState());
      },

      removeCard: (cardId) => {
        const s = getState();
        if (s.cards.length <= 1) return;
        const nextCards = s.cards.filter((c) => c.id !== cardId);
        const nextScenes = s.video.scenes.filter((sc) => sc.cardId !== cardId);
        const nextActive = s.activeCardId === cardId ? nextCards[0].id : s.activeCardId;
        setState({
          cards: nextCards,
          activeCardId: nextActive,
          selectedLayerId: null,
          video: { ...s.video, scenes: nextScenes },
        });
        schedulePersist(getState());
      },

      resetActiveCard: () => {
        const s = getState();
        if (s.activeCardId) s.resetCard(s.activeCardId);
      },

      resetCard: (cardId) => {
        const s = getState();
        const target = s.cards.find((c) => c.id === cardId);
        if (!target) return;
        const packId = target.packId ?? s.activePackId;
        const rebuilt = getDesignerPack(packId).buildCard(target.templateId, s.recapData ?? SAMPLE_RECAP_DATA);
        const restored: CardDoc = { ...rebuilt, id: target.id };
        setState({
          cards: s.cards.map((c) => (c.id === target.id ? restored : c)),
          selectedLayerId: s.activeCardId === cardId ? null : s.selectedLayerId,
        });
        schedulePersist(getState());
      },

      updateCardBackground: (cardId, patch) => {
        setState((s) => ({
          cards: s.cards.map((c) =>
            c.id === cardId ? { ...c, background: { ...c.background, ...patch } } : c
          ),
        }));
        schedulePersist(getState());
      },

      updateCardEffects: (cardId, patch) => {
        setState((s) => ({
          cards: s.cards.map((c) =>
            c.id === cardId ? { ...c, effects: { ...c.effects, ...patch } } : c
          ),
        }));
        schedulePersist(getState());
      },

      applyTemplateOption: (cardId, key, value) => {
        setState((s) => ({
          cards: s.cards.map((c) => {
            if (c.id !== cardId) return c;
            return getTemplateMeta(c.templateId).applyOption(c, key, value);
          }),
        }));
        schedulePersist(getState());
      },

      updateLayer: (cardId, layerId, patch) => {
        setState((s) => ({
          cards: s.cards.map((c) =>
            c.id === cardId
              ? {
                  ...c,
                  layers: c.layers.map((l) =>
                    l.id === layerId ? ({ ...l, ...patch } as CardLayer) : l
                  ),
                }
              : c
          ),
        }));
        schedulePersist(getState());
      },

      updateLayerPositionForRatio: (cardId, layerId, box) => {
        const ratio = getState().aspectRatio;
        setState((s) => ({
          cards: s.cards.map((c) =>
            c.id === cardId
              ? {
                  ...c,
                  layers: c.layers.map((l) => {
                    if (l.id !== layerId) return l;
                    if (ratio === '4:5') {
                      return { ...l, x: box.x, y: box.y, w: box.w, h: box.h };
                    }
                    return {
                      ...l,
                      ratioLayouts: {
                        ...l.ratioLayouts,
                        [ratio]: {
                          ...l.ratioLayouts?.[ratio],
                          x: box.x,
                          y: box.y,
                          w: box.w,
                          h: box.h,
                        },
                      },
                    };
                  }),
                }
              : c
          ),
        }));
        schedulePersist(getState());
      },

      addTextLayer: (cardId, initialText = 'CUSTOM HEADLINE') => {
        const id = `txt-${Date.now().toString(36)}`;
        const card = getState().cards.find((c) => c.id === cardId);
        const layer: CardLayer = {
          id,
          name: 'Custom Text',
          role: 'custom',
          type: 'text',
          visible: true,
          x: 0.14,
          y: 0.42,
          w: 0.72,
          h: 0.12,
          rotation: 0,
          opacity: 1,
          content: initialText,
          fontFamily: 'Syne',
          fontSize: 64,
          fontWeight: 800,
          letterSpacing: -0.02,
          lineHeight: 1.05,
          align: 'center',
          color: card?.inkColor ?? '#FFFDF6',
          fillStyle: 'solid',
          maxLines: 3,
        };
        setState((s) => ({
          cards: s.cards.map((c) => (c.id === cardId ? { ...c, layers: [...c.layers, layer] } : c)),
          selectedLayerId: id,
        }));
        schedulePersist(getState());
      },

      addStickerLayer: (cardId, stickerId) => {
        const meta = STICKER_CATALOG.find((st) => st.id === stickerId) ?? STICKER_CATALOG[0];
        const id = `stk-${Date.now().toString(36)}`;
        const layer: CardLayer = {
          id,
          name: meta.name,
          role: 'custom',
          type: 'sticker',
          visible: true,
          x: 0.36,
          y: 0.36,
          w: stickerId === 'warning-tape' ? 0.65 : 0.24,
          h: stickerId === 'warning-tape' ? 0.08 : 0.2,
          rotation: -6,
          opacity: 1,
          stickerId,
          color: meta.defaultColor,
          secondaryColor: meta.defaultSecondary,
          strokeColor: '#121211',
          labelText: meta.defaultLabel,
        };
        setState((s) => ({
          cards: s.cards.map((c) => (c.id === cardId ? { ...c, layers: [...c.layers, layer] } : c)),
          selectedLayerId: id,
        }));
        schedulePersist(getState());
      },

      addShapeLayer: (cardId, shapeKind) => {
        const id = `shp-${Date.now().toString(36)}`;
        const card = getState().cards.find((c) => c.id === cardId);
        const layer: CardLayer = {
          id,
          name: `Shape (${shapeKind})`,
          role: 'custom',
          type: 'shape',
          visible: true,
          x: 0.2,
          y: 0.4,
          w: shapeKind === 'line' || shapeKind === 'checker-strip' ? 0.7 : 0.34,
          h: shapeKind === 'line' ? 0.015 : shapeKind === 'checker-strip' ? 0.06 : 0.14,
          rotation: 0,
          opacity: 1,
          shapeKind,
          fillColor: card?.accentColor ?? '#FF4A12',
          strokeColor: '#121211',
          strokeWidth: 3,
          accentColor: '#121211',
        };
        setState((s) => ({
          cards: s.cards.map((c) => (c.id === cardId ? { ...c, layers: [...c.layers, layer] } : c)),
          selectedLayerId: id,
        }));
        schedulePersist(getState());
      },

      addImageLayer: (cardId, dataUrl, name = 'Uploaded PNG') => {
        const id = `img-${Date.now().toString(36)}`;
        const layer: CardLayer = {
          id,
          name,
          role: 'custom',
          type: 'image',
          visible: true,
          x: 0.24,
          y: 0.24,
          w: 0.52,
          h: 0.42,
          rotation: 0,
          opacity: 1,
          src: dataUrl,
          fit: 'contain',
          treatment: 'none',
          clipShape: 'rect',
          borderWidth: 0,
          borderRadius: 0,
        };
        setState((s) => ({
          cards: s.cards.map((c) => (c.id === cardId ? { ...c, layers: [...c.layers, layer] } : c)),
          selectedLayerId: id,
        }));
        schedulePersist(getState());
      },

      addQrBarcodeLayer: (cardId, mode) => {
        const s = getState();
        const data = s.recapData ?? SAMPLE_RECAP_DATA;
        const id = `qr-${Date.now().toString(36)}`;
        const layer: CardLayer = {
          id,
          name: mode === 'qr' ? 'Scannable QR Code' : 'Profile Barcode',
          role: 'custom',
          type: 'dataviz',
          visible: true,
          x: mode === 'qr' ? 0.68 : 0.62,
          y: mode === 'qr' ? 0.72 : 0.78,
          w: mode === 'qr' ? 0.24 : 0.3,
          h: mode === 'qr' ? 0.2 : 0.11,
          rotation: 0,
          opacity: 1,
          vizKind: 'barcode-graphic',
          primaryColor: '#121211',
          secondaryColor: '#FFFFFF',
          accentColor: '#FF4A12',
          textColor: '#121211',
          surfaceColor: '#FFFFFF',
          payload: {
            mode,
            url: data.profile.profileUrl,
            code: data.profile.profileUrl.replace(/^https?:\/\/(www\.)?/i, ''),
          },
        };
        setState((st) => ({
          cards: st.cards.map((c) => (c.id === cardId ? { ...c, layers: [...c.layers, layer] } : c)),
          selectedLayerId: id,
        }));
        schedulePersist(getState());
      },

      deleteLayer: (cardId, layerId) => {
        setState((s) => ({
          cards: s.cards.map((c) =>
            c.id === cardId ? { ...c, layers: c.layers.filter((l) => l.id !== layerId) } : c
          ),
          selectedLayerId: s.selectedLayerId === layerId ? null : s.selectedLayerId,
        }));
        schedulePersist(getState());
      },

      reorderLayer: (cardId, layerId, direction) => {
        setState((s) => ({
          cards: s.cards.map((c) => {
            if (c.id !== cardId) return c;
            const idx = c.layers.findIndex((l) => l.id === layerId);
            if (idx === -1) return c;
            const nextIdx = direction === 'up' ? idx + 1 : idx - 1;
            if (nextIdx < 0 || nextIdx >= c.layers.length) return c;
            const copy = [...c.layers];
            const [item] = copy.splice(idx, 1);
            copy.splice(nextIdx, 0, item);
            return { ...c, layers: copy };
          }),
        }));
        schedulePersist(getState());
      },

      updateVideoConfig: (patch) => {
        setState((s) => ({ video: { ...s.video, ...patch } }));
        schedulePersist(getState());
      },

      updateKineticConfig: (patch) => {
        setState((s) => {
          const base = s.video.kinetic ?? buildDefaultKineticConfig(s.recapData ?? SAMPLE_RECAP_DATA);
          return { video: { ...s.video, kinetic: { ...base, ...patch } } };
        });
        schedulePersist(getState());
      },

      resetKineticConfig: () => {
        setState((s) => ({
          video: {
            ...s.video,
            kinetic: buildDefaultKineticConfig(s.recapData ?? SAMPLE_RECAP_DATA),
          },
        }));
        schedulePersist(getState());
      },

      updateVideoScene: (sceneId, patch) => {
        setState((s) => ({
          video: {
            ...s.video,
            scenes: s.video.scenes.map((sc) => (sc.id === sceneId ? { ...sc, ...patch } : sc)),
          },
        }));
        schedulePersist(getState());
      },

      reorderVideoScenes: (fromIndex, toIndex) => {
        setState((s) => {
          const copy = [...s.video.scenes];
          if (fromIndex < 0 || fromIndex >= copy.length || toIndex < 0 || toIndex >= copy.length) {
            return s;
          }
          const [moved] = copy.splice(fromIndex, 1);
          copy.splice(toIndex, 0, moved);
          return { video: { ...s.video, scenes: copy } };
        });
        schedulePersist(getState());
      },

      setCustomAudio: (fileName, buffer) => {
        setState((s) => ({
          customAudioBuffer: buffer,
          video: {
            ...s.video,
            audio: {
              ...s.video.audio,
              trackId: buffer ? 'custom' : 'dialup-breakbeat',
              customFileName: fileName,
            },
          },
        }));
      },
    }),
    {
      limit: 30,
      partialize: (state) => ({
        activePackId: state.activePackId,
        cards: state.cards,
        aspectRatio: state.aspectRatio,
        video: state.video,
      }),
    }
  )
);
