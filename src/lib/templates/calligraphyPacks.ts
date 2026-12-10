import type {
  CardDoc,
  CardLayer,
  GitHubRecapData,
  PackId,
  SceneAnimationStyle,
  TemplateId,
} from '@/types/recap';
import { extractStoryContent, type DesignerPackMeta } from './packs';

/**
 * Calligraphy & blackletter fonts become unreadable when set in ALL CAPS.
 * Converts uppercase-only strings to natural Title Case while preserving numbers and mixed-case handles.
 */
function toCalligraphyCase(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;
  if (trimmed !== trimmed.toUpperCase()) return trimmed;
  return trimmed
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

function resolvePortrait(data: GitHubRecapData, fallbackSample: string): string {
  if (!data.isSample && data.profile.avatarUrl) return data.profile.avatarUrl;
  return fallbackSample;
}

function buildQrLayer(
  id: string,
  data: GitHubRecapData,
  fg: string,
  bg: string,
  accent: string,
  x: number,
  y: number,
  w: number,
  h: number
): CardLayer {
  const cleanCode = data.profile.profileUrl.replace(/^https?:\/\/(www\.)?/i, '');
  return {
    id,
    name: 'Profile QR / Barcode',
    type: 'dataviz',
    visible: true,
    x,
    y,
    w,
    h,
    rotation: 0,
    opacity: 0.94,
    vizKind: 'barcode-graphic',
    primaryColor: fg,
    secondaryColor: bg,
    accentColor: accent,
    textColor: fg,
    surfaceColor: bg,
    payload: {
      mode: 'qr',
      url: data.profile.profileUrl,
      code: cleanCode,
    },
    ratioLayouts: {
      '16:9': { x: Math.min(0.84, x), y: 0.72, w: 0.12, h: 0.2 },
    },
  };
}

/**
 * CALLIGRAPHY PACK 1: INK & IVORY CALLIGRAPHY
 * Handmade ivory rag paper (#F6F1E6), sumi ink (#171512), vermilion hanko chop (#B92B20),
 * flowing Great Vibes script titles, Cormorant Garamond editorial statistics & ornamental flourishes.
 */
function buildInkAtelierCard(templateId: TemplateId, data: GitHubRecapData): CardDoc {
  const s = extractStoryContent(templateId, data);
  const portrait = resolvePortrait(data, '/samples/portrait-editorial.jpg');
  const scriptTitle =
    templateId === 'github-identity'
      ? data.profile.name || data.profile.username
      : toCalligraphyCase(s.headline);
  const layers: CardLayer[] = [];

  if (s.usesPortrait) {
    layers.push({
      id: `ia-${templateId}-photo`,
      name: 'Editorial Portrait',
      role: 'avatar',
      type: 'image',
      visible: true,
      x: 0.24,
      y: 0.25,
      w: 0.52,
      h: 0.42,
      rotation: 0,
      opacity: 1,
      src: portrait,
      fit: 'cover',
      treatment: 'grayscale',
      borderColor: '#171512',
      borderWidth: 2,
      borderRadius: 0,
      clipShape: 'rect',
      ratioLayouts: {
        '1:1': { x: 0.29, y: 0.24, w: 0.42, h: 0.42 },
        '16:9': { x: 0.62, y: 0.14, w: 0.3, h: 0.68 },
      },
    });
  }

  layers.push(
    {
      id: `ia-${templateId}-kicker`,
      name: 'Archival Kicker',
      role: 'subheading',
      type: 'text',
      visible: true,
      x: 0.08,
      y: 0.065,
      w: 0.84,
      h: 0.04,
      rotation: 0,
      opacity: 0.75,
      content: s.kicker,
      fontFamily: 'Martian Mono',
      fontSize: 18,
      fontWeight: 500,
      letterSpacing: 0.08,
      lineHeight: 1.2,
      align: 'center',
      uppercase: true,
      color: '#171512',
      fillStyle: 'solid',
      maxLines: 1,
      ratioLayouts: {
        '16:9': { x: 0.06, y: 0.08, w: s.usesPortrait ? 0.52 : 0.88, h: 0.05 },
      },
    },
    {
      id: `ia-${templateId}-title`,
      name: 'Calligraphy Title',
      role: 'heading',
      type: 'text',
      visible: true,
      x: 0.07,
      y: 0.115,
      w: 0.86,
      h: 0.12,
      rotation: 0,
      opacity: 1,
      content: scriptTitle,
      fontFamily: 'Great Vibes',
      fontSize: 94,
      fontWeight: 400,
      letterSpacing: 0.01,
      lineHeight: 1.05,
      align: 'center',
      uppercase: false,
      color: '#171512',
      fillStyle: 'solid',
      maxLines: 2,
      ratioLayouts: {
        '1:1': { x: 0.07, y: 0.11, w: 0.86, h: 0.12, fontSizeScale: 0.92 },
        '16:9': { x: 0.06, y: 0.15, w: s.usesPortrait ? 0.52 : 0.88, h: 0.18, fontSizeScale: 0.92 },
      },
    },
    {
      id: `ia-${templateId}-flourish`,
      name: 'Ink Flourish Divider',
      type: 'sticker',
      visible: true,
      x: 0.34,
      y: s.usesPortrait ? 0.68 : 0.24,
      w: 0.32,
      h: 0.06,
      rotation: 0,
      opacity: 0.85,
      stickerId: 'ink-flourish',
      color: '#171512',
      secondaryColor: '#B92B20',
      strokeColor: '#171512',
      ratioLayouts: {
        '16:9': { x: s.usesPortrait ? 0.2 : 0.38, y: 0.34, w: 0.24, h: 0.08 },
      },
    }
  );

  if (s.viz) {
    layers.push({
      id: `ia-${templateId}-viz`,
      name: 'Editorial Data Visualization',
      type: 'dataviz',
      visible: true,
      x: 0.09,
      y: 0.32,
      w: 0.82,
      h: 0.35,
      rotation: 0,
      opacity: 1,
      vizKind: s.viz.kind,
      primaryColor: '#B92B20',
      secondaryColor: '#E5DEC9',
      accentColor: '#171512',
      textColor: '#171512',
      surfaceColor: '#EFE9D9',
      payload: s.viz.payload,
      ratioLayouts: {
        '1:1': { x: 0.09, y: 0.32, w: 0.82, h: 0.34 },
        '16:9': { x: 0.52, y: 0.18, w: 0.42, h: 0.62 },
      },
    });
  } else if (!s.usesPortrait) {
    layers.push({
      id: `ia-${templateId}-bigword`,
      name: 'Background Display Word',
      role: 'bg-display',
      type: 'text',
      visible: true,
      x: 0.08,
      y: 0.34,
      w: 0.84,
      h: 0.22,
      rotation: 0,
      opacity: 0.94,
      content: toCalligraphyCase(s.giantWord),
      fontFamily: 'Alex Brush',
      fontSize: 124,
      fontWeight: 400,
      letterSpacing: 0,
      lineHeight: 1.0,
      align: 'center',
      uppercase: false,
      color: '#B92B20',
      fillStyle: 'solid',
      maxLines: 2,
    });
  }

  layers.push(
    {
      id: `ia-${templateId}-stat`,
      name: 'Key Statistic',
      role: 'stat',
      type: 'text',
      visible: true,
      x: 0.09,
      y: s.usesPortrait ? 0.74 : 0.7,
      w: 0.66,
      h: 0.08,
      rotation: 0,
      opacity: 1,
      content: s.statText,
      fontFamily: 'Cormorant Garamond',
      fontSize: 48,
      fontWeight: 700,
      letterSpacing: 0.01,
      lineHeight: 1.05,
      align: 'left',
      color: '#171512',
      fillStyle: 'solid',
      maxLines: 1,
      animateNumber: s.statNumber,
      animateSuffix: s.statSuffix,
      ratioLayouts: {
        '16:9': { x: 0.06, y: 0.46, w: 0.44, h: 0.14 },
      },
    },
    {
      id: `ia-${templateId}-body`,
      name: 'Editorial Note',
      role: 'body',
      type: 'text',
      visible: true,
      x: 0.09,
      y: s.usesPortrait ? 0.815 : 0.78,
      w: 0.64,
      h: 0.09,
      rotation: 0,
      opacity: 0.85,
      content: s.bodyText,
      fontFamily: 'Cormorant Garamond',
      fontSize: 28,
      fontWeight: 600,
      letterSpacing: 0,
      lineHeight: 1.24,
      align: 'left',
      color: '#2F2C27',
      fillStyle: 'solid',
      maxLines: 3,
      ratioLayouts: {
        '16:9': { x: 0.06, y: 0.62, w: 0.44, h: 0.2 },
      },
    },
    {
      id: `ia-${templateId}-hanko`,
      name: 'Vermilion Hanko Chop',
      type: 'sticker',
      visible: true,
      x: 0.78,
      y: 0.75,
      w: 0.13,
      h: 0.11,
      rotation: -4,
      opacity: 0.92,
      stickerId: 'hanko-stamp',
      color: '#B92B20',
      secondaryColor: '#F6F1E6',
      labelText: '2026',
      ratioLayouts: {
        '16:9': { x: 0.5, y: 0.76, w: 0.08, h: 0.14 },
      },
    },
    {
      id: `ia-${templateId}-footer`,
      name: 'Footer Colophon',
      role: 'footer',
      type: 'text',
      visible: true,
      x: 0.09,
      y: 0.92,
      w: 0.82,
      h: 0.04,
      rotation: 0,
      opacity: 0.65,
      content: s.footerText,
      fontFamily: 'Martian Mono',
      fontSize: 16,
      fontWeight: 500,
      letterSpacing: 0.05,
      lineHeight: 1.2,
      align: 'left',
      color: '#171512',
      fillStyle: 'solid',
      maxLines: 1,
    }
  );

  if (templateId === 'github-identity' || templateId === 'numbers-receipt') {
    layers.push(buildQrLayer(`ia-${templateId}-qr`, data, '#171512', '#EFE9D9', '#B92B20', 0.74, 0.71, 0.18, 0.16));
  }

  return {
    id: `${templateId}-ia`,
    packId: 'ink-atelier',
    templateId,
    title: s.title,
    subtitle: `${s.subtitle} · Ink & Ivory`,
    accentColor: '#B92B20',
    inkColor: '#171512',
    animationStyle: 'fade-rise',
    background: {
      color: '#F6F1E6',
      secondaryColor: '#EFE9D9',
      pattern: 'parchment',
      patternColor: '#B8AE9B',
      patternOpacity: 0.45,
      imageOpacity: 0,
      imageTreatment: 'none',
    },
    effects: {
      grain: 0.18,
      halftone: 0,
      scanlines: 0,
      vignette: 0.08,
      chromaticShift: 0,
      frameBorder: true,
      frameBorderColor: '#171512',
    },
    templateOptions: {},
    layers,
  };
}

/**
 * CALLIGRAPHY PACK 2: GILDED OBSIDIAN SCRIPT
 * Deep obsidian velvet (#0D0C0B), gilded gold script (#E8C677), Pinyon Script flourishes,
 * crimson wax seal badges & arched portrait photography.
 */
function buildGildedScriptCard(templateId: TemplateId, data: GitHubRecapData): CardDoc {
  const s = extractStoryContent(templateId, data);
  const portrait = resolvePortrait(data, '/samples/portrait-stage.jpg');
  const scriptWord =
    templateId === 'github-identity'
      ? data.profile.name || data.profile.username
      : toCalligraphyCase(s.headline);
  const layers: CardLayer[] = [];

  if (s.usesPortrait) {
    layers.push({
      id: `gs-${templateId}-photo`,
      name: 'Arched Portrait',
      role: 'avatar',
      type: 'image',
      visible: true,
      x: 0.25,
      y: 0.22,
      w: 0.5,
      h: 0.43,
      rotation: 0,
      opacity: 1,
      src: portrait,
      fit: 'cover',
      treatment: 'duotone',
      duotoneDark: '#0D0C0B',
      duotoneLight: '#E8C677',
      borderColor: '#E8C677',
      borderWidth: 3,
      borderRadius: 0,
      clipShape: 'arch',
      ratioLayouts: {
        '1:1': { x: 0.3, y: 0.2, w: 0.4, h: 0.44 },
        '16:9': { x: 0.63, y: 0.12, w: 0.28, h: 0.72 },
      },
    });
  }

  layers.push(
    {
      id: `gs-${templateId}-kicker`,
      name: 'Edition Kicker',
      role: 'subheading',
      type: 'text',
      visible: true,
      x: 0.08,
      y: 0.06,
      w: 0.84,
      h: 0.035,
      rotation: 0,
      opacity: 0.78,
      content: s.kicker,
      fontFamily: 'Martian Mono',
      fontSize: 17,
      fontWeight: 500,
      letterSpacing: 0.08,
      lineHeight: 1.2,
      align: 'center',
      uppercase: true,
      color: '#E8C677',
      fillStyle: 'solid',
      maxLines: 1,
      ratioLayouts: {
        '16:9': { x: 0.06, y: 0.08, w: 0.54, h: 0.05 },
      },
    },
    {
      id: `gs-${templateId}-title`,
      name: 'Gilded Calligraphy',
      role: 'heading',
      type: 'text',
      visible: true,
      x: 0.06,
      y: 0.105,
      w: 0.88,
      h: 0.12,
      rotation: 0,
      opacity: 1,
      content: scriptWord,
      fontFamily: 'Pinyon Script',
      fontSize: 102,
      fontWeight: 400,
      letterSpacing: 0.01,
      lineHeight: 1.05,
      align: 'center',
      uppercase: false,
      color: '#E8C677',
      fillStyle: 'gold-crimson',
      shadowColor: '#000000',
      maxLines: 2,
      ratioLayouts: {
        '1:1': { x: 0.06, y: 0.095, w: 0.88, h: 0.12, fontSizeScale: 0.9 },
        '16:9': { x: 0.06, y: 0.14, w: 0.54, h: 0.2, fontSizeScale: 0.94 },
      },
    }
  );

  if (s.viz) {
    layers.push({
      id: `gs-${templateId}-viz`,
      name: 'Gold Foil DataViz',
      type: 'dataviz',
      visible: true,
      x: 0.09,
      y: 0.28,
      w: 0.82,
      h: 0.38,
      rotation: 0,
      opacity: 1,
      vizKind: s.viz.kind,
      primaryColor: '#E8C677',
      secondaryColor: '#2B2418',
      accentColor: '#C81E2B',
      textColor: '#F4EDE0',
      surfaceColor: '#161411',
      payload: s.viz.payload,
      ratioLayouts: {
        '1:1': { x: 0.09, y: 0.27, w: 0.82, h: 0.37 },
        '16:9': { x: 0.54, y: 0.18, w: 0.4, h: 0.62 },
      },
    });
  } else if (!s.usesPortrait) {
    layers.push({
      id: `gs-${templateId}-bigword`,
      name: 'Display Calligraphy',
      role: 'bg-display',
      type: 'text',
      visible: true,
      x: 0.08,
      y: 0.33,
      w: 0.84,
      h: 0.22,
      rotation: 0,
      opacity: 0.95,
      content: toCalligraphyCase(s.giantWord),
      fontFamily: 'Great Vibes',
      fontSize: 126,
      fontWeight: 400,
      letterSpacing: 0,
      lineHeight: 1.0,
      align: 'center',
      uppercase: false,
      color: '#F4EDE0',
      fillStyle: 'chrome',
      maxLines: 2,
    });
  }

  layers.push(
    {
      id: `gs-${templateId}-flourish`,
      name: 'Gold Flourish Ornament',
      type: 'sticker',
      visible: true,
      x: 0.35,
      y: 0.67,
      w: 0.3,
      h: 0.055,
      rotation: 0,
      opacity: 0.88,
      stickerId: 'ink-flourish',
      color: '#E8C677',
      secondaryColor: '#C81E2B',
      strokeColor: '#E8C677',
      ratioLayouts: {
        '16:9': { x: 0.2, y: 0.35, w: 0.22, h: 0.08 },
      },
    },
    {
      id: `gs-${templateId}-stat`,
      name: 'Gold Statistic',
      role: 'stat',
      type: 'text',
      visible: true,
      x: 0.08,
      y: 0.735,
      w: 0.66,
      h: 0.08,
      rotation: 0,
      opacity: 1,
      content: s.statText,
      fontFamily: 'Cormorant Garamond',
      fontSize: 52,
      fontWeight: 700,
      letterSpacing: 0.02,
      lineHeight: 1.05,
      align: 'left',
      color: '#E8C677',
      fillStyle: 'solid',
      maxLines: 1,
      animateNumber: s.statNumber,
      animateSuffix: s.statSuffix,
      ratioLayouts: {
        '16:9': { x: 0.06, y: 0.46, w: 0.45, h: 0.14 },
      },
    },
    {
      id: `gs-${templateId}-body`,
      name: 'Caption Line',
      role: 'body',
      type: 'text',
      visible: true,
      x: 0.08,
      y: 0.81,
      w: 0.66,
      h: 0.085,
      rotation: 0,
      opacity: 0.9,
      content: s.bodyText,
      fontFamily: 'Cormorant Garamond',
      fontSize: 28,
      fontWeight: 600,
      letterSpacing: 0,
      lineHeight: 1.24,
      align: 'left',
      color: '#F4EDE0',
      fillStyle: 'solid',
      maxLines: 3,
      ratioLayouts: {
        '16:9': { x: 0.06, y: 0.62, w: 0.45, h: 0.2 },
      },
    },
    {
      id: `gs-${templateId}-seal`,
      name: 'Crimson Wax Seal',
      type: 'sticker',
      visible: true,
      x: 0.77,
      y: 0.74,
      w: 0.15,
      h: 0.125,
      rotation: -8,
      opacity: 0.96,
      stickerId: 'wax-seal',
      color: '#B91C1C',
      secondaryColor: '#F6E6BA',
      strokeColor: '#0D0C0B',
      labelText: '26',
      ratioLayouts: {
        '16:9': { x: 0.5, y: 0.74, w: 0.08, h: 0.14 },
      },
    },
    {
      id: `gs-${templateId}-footer`,
      name: 'Footer Metadata',
      role: 'footer',
      type: 'text',
      visible: true,
      x: 0.08,
      y: 0.92,
      w: 0.84,
      h: 0.04,
      rotation: 0,
      opacity: 0.68,
      content: s.footerText,
      fontFamily: 'Martian Mono',
      fontSize: 16,
      fontWeight: 500,
      letterSpacing: 0.05,
      lineHeight: 1.2,
      align: 'left',
      color: '#E8C677',
      fillStyle: 'solid',
      maxLines: 1,
    }
  );

  if (templateId === 'github-identity' || templateId === 'numbers-receipt') {
    layers.push(buildQrLayer(`gs-${templateId}-qr`, data, '#E8C677', '#161411', '#B91C1C', 0.74, 0.71, 0.18, 0.16));
  }

  return {
    id: `${templateId}-gs`,
    packId: 'gilded-script',
    templateId,
    title: s.title,
    subtitle: `${s.subtitle} · Gilded Obsidian`,
    accentColor: '#E8C677',
    inkColor: '#F4EDE0',
    animationStyle: 'chrome-zoom',
    background: {
      color: '#0D0C0B',
      secondaryColor: '#1B1814',
      pattern: 'gold-dust',
      patternColor: '#E8C677',
      patternOpacity: 0.42,
      imageOpacity: 0,
      imageTreatment: 'none',
    },
    effects: {
      grain: 0.2,
      halftone: 0,
      scanlines: 0,
      vignette: 0.35,
      chromaticShift: 0,
      frameBorder: true,
      frameBorderColor: '#E8C677',
    },
    templateOptions: {},
    layers,
  };
}

/**
 * CALLIGRAPHY PACK 3: SUMI BRUSH MANIFESTO
 * Bold Japanese-inspired sumi ink washes (#121111) + vermilion brush strokes (#C81E2B) on washi cream (#F4EEE3),
 * expressive Kaushan Script lettering, and dry-brush swoosh ornaments.
 */
function buildCrimsonBrushCard(templateId: TemplateId, data: GitHubRecapData): CardDoc {
  const s = extractStoryContent(templateId, data);
  const isDarkCard = templateId === 'year-in-code' || templateId === 'tech-dna' || templateId === 'dev-personality';
  const bg = isDarkCard ? '#121111' : '#F4EEE3';
  const bg2 = isDarkCard ? '#1D1B1A' : '#E9E0D0';
  const ink = isDarkCard ? '#F4EEE3' : '#121111';
  const red = '#C81E2B';
  const portrait = resolvePortrait(data, '/samples/portrait-bw.jpg');
  const headlineText =
    templateId === 'github-identity'
      ? data.profile.name || data.profile.username
      : toCalligraphyCase(s.headline);
  const layers: CardLayer[] = [];

  if (s.usesPortrait) {
    layers.push({
      id: `cb-${templateId}-photo`,
      name: 'Brush Portrait',
      role: 'avatar',
      type: 'image',
      visible: true,
      x: 0.08,
      y: 0.24,
      w: 0.48,
      h: 0.44,
      rotation: -2,
      opacity: 1,
      src: portrait,
      fit: 'cover',
      treatment: 'flash',
      borderColor: red,
      borderWidth: 5,
      borderRadius: 0,
      clipShape: 'rect',
      shadowColor: ink,
      ratioLayouts: {
        '16:9': { x: 0.58, y: 0.14, w: 0.34, h: 0.7 },
      },
    });
  }

  layers.push(
    {
      id: `cb-${templateId}-kicker`,
      name: 'Kicker Strip',
      role: 'subheading',
      type: 'text',
      visible: true,
      x: 0.07,
      y: 0.055,
      w: 0.86,
      h: 0.04,
      rotation: 0,
      opacity: 0.9,
      content: s.kicker,
      fontFamily: 'Martian Mono',
      fontSize: 18,
      fontWeight: 700,
      letterSpacing: 0.06,
      lineHeight: 1.2,
      align: 'left',
      uppercase: true,
      color: red,
      fillStyle: 'solid',
      maxLines: 1,
      ratioLayouts: {
        '16:9': { x: 0.06, y: 0.08, w: 0.48, h: 0.05 },
      },
    },
    {
      id: `cb-${templateId}-title`,
      name: 'Brush Headline',
      role: 'heading',
      type: 'text',
      visible: true,
      x: 0.07,
      y: 0.1,
      w: 0.86,
      h: 0.11,
      rotation: -1.5,
      opacity: 1,
      content: headlineText,
      fontFamily: 'Kaushan Script',
      fontSize: 82,
      fontWeight: 400,
      letterSpacing: -0.01,
      lineHeight: 1.04,
      align: 'left',
      color: ink,
      fillStyle: 'solid',
      maxLines: 2,
      ratioLayouts: {
        '1:1': { x: 0.07, y: 0.095, w: 0.86, h: 0.11, fontSizeScale: 0.9 },
        '16:9': { x: 0.06, y: 0.14, w: 0.48, h: 0.18, fontSizeScale: 0.92 },
      },
    },
    {
      id: `cb-${templateId}-swoosh`,
      name: 'Dry Brush Stroke',
      type: 'sticker',
      visible: true,
      x: 0.07,
      y: 0.2,
      w: 0.56,
      h: 0.055,
      rotation: -1,
      opacity: 0.92,
      stickerId: 'brush-swoosh',
      color: red,
      secondaryColor: ink,
      ratioLayouts: {
        '16:9': { x: 0.06, y: 0.31, w: 0.42, h: 0.06 },
      },
    }
  );

  if (s.viz) {
    layers.push({
      id: `cb-${templateId}-viz`,
      name: 'Data Chart',
      type: 'dataviz',
      visible: true,
      x: 0.07,
      y: 0.28,
      w: 0.86,
      h: 0.38,
      rotation: 0,
      opacity: 1,
      vizKind: s.viz.kind,
      primaryColor: red,
      secondaryColor: bg2,
      accentColor: ink,
      textColor: ink,
      surfaceColor: bg2,
      payload: s.viz.payload,
      ratioLayouts: {
        '1:1': { x: 0.07, y: 0.27, w: 0.86, h: 0.37 },
        '16:9': { x: 0.53, y: 0.16, w: 0.42, h: 0.64 },
      },
    });
  } else if (s.usesPortrait) {
    layers.push({
      id: `cb-${templateId}-bigword`,
      name: 'Vertical Display Script',
      role: 'bg-display',
      type: 'text',
      visible: true,
      x: 0.58,
      y: 0.27,
      w: 0.35,
      h: 0.38,
      rotation: 0,
      opacity: 0.92,
      content: toCalligraphyCase(s.giantWord),
      fontFamily: 'Kaushan Script',
      fontSize: 64,
      fontWeight: 400,
      letterSpacing: 0,
      lineHeight: 1.05,
      align: 'center',
      color: red,
      fillStyle: 'solid',
      maxLines: 3,
      ratioLayouts: {
        '16:9': { x: 0.06, y: 0.37, w: 0.46, h: 0.14 },
      },
    });
  } else {
    layers.push({
      id: `cb-${templateId}-bigword`,
      name: 'Giant Brush Word',
      role: 'bg-display',
      type: 'text',
      visible: true,
      x: 0.07,
      y: 0.33,
      w: 0.86,
      h: 0.24,
      rotation: -2,
      opacity: 0.95,
      content: toCalligraphyCase(s.giantWord),
      fontFamily: 'Kaushan Script',
      fontSize: 122,
      fontWeight: 400,
      letterSpacing: -0.01,
      lineHeight: 1.0,
      align: 'center',
      color: red,
      fillStyle: 'solid',
      maxLines: 2,
    });
  }

  layers.push(
    {
      id: `cb-${templateId}-stat`,
      name: 'Brush Stat Line',
      role: 'stat',
      type: 'text',
      visible: true,
      x: 0.07,
      y: 0.71,
      w: 0.68,
      h: 0.08,
      rotation: 0,
      opacity: 1,
      content: s.statText,
      fontFamily: 'Space Grotesk',
      fontSize: 44,
      fontWeight: 700,
      letterSpacing: -0.02,
      lineHeight: 1.05,
      align: 'left',
      color: ink,
      fillStyle: 'solid',
      maxLines: 1,
      animateNumber: s.statNumber,
      animateSuffix: s.statSuffix,
      ratioLayouts: {
        '16:9': { x: 0.06, y: 0.52, w: 0.44, h: 0.13 },
      },
    },
    {
      id: `cb-${templateId}-body`,
      name: 'Story Caption',
      role: 'body',
      type: 'text',
      visible: true,
      x: 0.07,
      y: 0.79,
      w: 0.66,
      h: 0.09,
      rotation: 0,
      opacity: 0.86,
      content: s.bodyText,
      fontFamily: 'Cormorant Garamond',
      fontSize: 29,
      fontWeight: 600,
      letterSpacing: 0,
      lineHeight: 1.24,
      align: 'left',
      color: ink,
      fillStyle: 'solid',
      maxLines: 3,
      ratioLayouts: {
        '16:9': { x: 0.06, y: 0.66, w: 0.44, h: 0.18 },
      },
    },
    {
      id: `cb-${templateId}-stamp`,
      name: 'Brush Seal',
      type: 'sticker',
      visible: true,
      x: 0.78,
      y: 0.74,
      w: 0.14,
      h: 0.12,
      rotation: 6,
      opacity: 0.94,
      stickerId: 'hanko-stamp',
      color: red,
      secondaryColor: '#F4EEE3',
      labelText: 'SHIP',
      ratioLayouts: {
        '16:9': { x: 0.44, y: 0.74, w: 0.08, h: 0.14 },
      },
    },
    {
      id: `cb-${templateId}-footer`,
      name: 'Footer Stamp Line',
      role: 'footer',
      type: 'text',
      visible: true,
      x: 0.07,
      y: 0.92,
      w: 0.86,
      h: 0.04,
      rotation: 0,
      opacity: 0.68,
      content: s.footerText,
      fontFamily: 'Martian Mono',
      fontSize: 16,
      fontWeight: 500,
      letterSpacing: 0.04,
      lineHeight: 1.2,
      align: 'left',
      color: ink,
      fillStyle: 'solid',
      maxLines: 1,
    }
  );

  if (templateId === 'github-identity' || templateId === 'numbers-receipt') {
    layers.push(buildQrLayer(`cb-${templateId}-qr`, data, ink, bg2, red, 0.74, 0.7, 0.18, 0.16));
  }

  return {
    id: `${templateId}-cb`,
    packId: 'crimson-brush',
    templateId,
    title: s.title,
    subtitle: `${s.subtitle} · Sumi Brush`,
    accentColor: red,
    inkColor: ink,
    animationStyle: 'editorial-slide',
    background: {
      color: bg,
      secondaryColor: bg2,
      pattern: 'ink-wash',
      patternColor: isDarkCard ? '#3B3633' : '#C9C0B0',
      patternOpacity: 0.45,
      imageOpacity: 0,
      imageTreatment: 'none',
    },
    effects: {
      grain: 0.25,
      halftone: 0,
      scanlines: 0,
      vignette: isDarkCard ? 0.28 : 0.08,
      chromaticShift: 0,
      frameBorder: false,
      frameBorderColor: ink,
    },
    templateOptions: {},
    layers,
  };
}

/**
 * CALLIGRAPHY PACK 4: GOTHIC BLACKLETTER ZINE
 * Midnight ink (#0B0B0F), bone parchment (#EFEAE0), chrome blackletter typography (UnifrakturMaguntia),
 * electric cobalt (#3B82F6) accents, and calligraphy nib ornaments.
 */
function buildNoirBlackletterCard(templateId: TemplateId, data: GitHubRecapData): CardDoc {
  const s = extractStoryContent(templateId, data);
  const portrait = resolvePortrait(data, '/samples/portrait-closeup.jpg');
  const gothicWord =
    templateId === 'github-identity'
      ? data.profile.name || data.profile.username
      : toCalligraphyCase(s.headline);
  const cobalt = '#3B82F6';
  const bone = '#EFEAE0';
  const layers: CardLayer[] = [];

  if (s.usesPortrait) {
    layers.push({
      id: `nb-${templateId}-photo`,
      name: 'Gothic Portrait',
      role: 'avatar',
      type: 'image',
      visible: true,
      x: 0.23,
      y: 0.23,
      w: 0.54,
      h: 0.42,
      rotation: 0,
      opacity: 1,
      src: portrait,
      fit: 'cover',
      treatment: 'duotone',
      duotoneDark: '#0B0B0F',
      duotoneLight: '#CBD5E1',
      borderColor: cobalt,
      borderWidth: 3,
      borderRadius: 0,
      clipShape: 'rect',
      ratioLayouts: {
        '1:1': { x: 0.27, y: 0.22, w: 0.46, h: 0.42 },
        '16:9': { x: 0.61, y: 0.12, w: 0.32, h: 0.7 },
      },
    });
  }

  layers.push(
    {
      id: `nb-${templateId}-kicker`,
      name: 'Edition Tag',
      role: 'subheading',
      type: 'text',
      visible: true,
      x: 0.07,
      y: 0.055,
      w: 0.86,
      h: 0.035,
      rotation: 0,
      opacity: 0.8,
      content: s.kicker,
      fontFamily: 'Martian Mono',
      fontSize: 17,
      fontWeight: 600,
      letterSpacing: 0.08,
      lineHeight: 1.2,
      align: 'center',
      uppercase: true,
      color: cobalt,
      fillStyle: 'solid',
      maxLines: 1,
      ratioLayouts: {
        '16:9': { x: 0.06, y: 0.08, w: 0.5, h: 0.05 },
      },
    },
    {
      id: `nb-${templateId}-title`,
      name: 'Blackletter Masthead',
      role: 'heading',
      type: 'text',
      visible: true,
      x: 0.06,
      y: 0.1,
      w: 0.88,
      h: 0.12,
      rotation: 0,
      opacity: 1,
      content: gothicWord,
      fontFamily: 'UnifrakturMaguntia',
      fontSize: 94,
      fontWeight: 400,
      letterSpacing: 0.01,
      lineHeight: 1.02,
      align: 'center',
      uppercase: false,
      color: bone,
      fillStyle: 'chrome',
      strokeColor: '#0B0B0F',
      strokeWidth: 4,
      maxLines: 2,
      ratioLayouts: {
        '1:1': { x: 0.06, y: 0.095, w: 0.88, h: 0.12, fontSizeScale: 0.9 },
        '16:9': { x: 0.06, y: 0.14, w: 0.5, h: 0.2, fontSizeScale: 0.92 },
      },
    }
  );

  if (s.viz) {
    layers.push({
      id: `nb-${templateId}-viz`,
      name: 'Telemetry Matrix',
      type: 'dataviz',
      visible: true,
      x: 0.08,
      y: 0.27,
      w: 0.84,
      h: 0.39,
      rotation: 0,
      opacity: 1,
      vizKind: s.viz.kind,
      primaryColor: cobalt,
      secondaryColor: '#1E2433',
      accentColor: bone,
      textColor: bone,
      surfaceColor: '#13141C',
      payload: s.viz.payload,
      ratioLayouts: {
        '1:1': { x: 0.08, y: 0.26, w: 0.84, h: 0.38 },
        '16:9': { x: 0.53, y: 0.16, w: 0.42, h: 0.64 },
      },
    });
  } else if (!s.usesPortrait) {
    layers.push({
      id: `nb-${templateId}-bigword`,
      name: 'Gothic Centerpiece',
      role: 'bg-display',
      type: 'text',
      visible: true,
      x: 0.07,
      y: 0.32,
      w: 0.86,
      h: 0.24,
      rotation: 0,
      opacity: 0.94,
      content: toCalligraphyCase(s.giantWord),
      fontFamily: 'UnifrakturMaguntia',
      fontSize: 118,
      fontWeight: 400,
      letterSpacing: 0,
      lineHeight: 1.0,
      align: 'center',
      uppercase: false,
      color: cobalt,
      fillStyle: 'chrome',
      maxLines: 2,
    });
  }

  layers.push(
    {
      id: `nb-${templateId}-nib`,
      name: 'Calligraphy Nib Ornament',
      type: 'sticker',
      visible: true,
      x: 0.44,
      y: 0.665,
      w: 0.12,
      h: 0.08,
      rotation: 0,
      opacity: 0.9,
      stickerId: 'quill-nib',
      color: bone,
      secondaryColor: cobalt,
      strokeColor: '#0B0B0F',
      ratioLayouts: {
        '16:9': { x: 0.27, y: 0.35, w: 0.08, h: 0.12 },
      },
    },
    {
      id: `nb-${templateId}-stat`,
      name: 'Metric Numeral',
      role: 'stat',
      type: 'text',
      visible: true,
      x: 0.08,
      y: 0.74,
      w: 0.66,
      h: 0.08,
      rotation: 0,
      opacity: 1,
      content: s.statText,
      fontFamily: 'Cormorant Garamond',
      fontSize: 48,
      fontWeight: 700,
      letterSpacing: 0.01,
      lineHeight: 1.05,
      align: 'left',
      color: bone,
      fillStyle: 'solid',
      maxLines: 1,
      animateNumber: s.statNumber,
      animateSuffix: s.statSuffix,
      ratioLayouts: {
        '16:9': { x: 0.06, y: 0.49, w: 0.44, h: 0.14 },
      },
    },
    {
      id: `nb-${templateId}-body`,
      name: 'Editorial Description',
      role: 'body',
      type: 'text',
      visible: true,
      x: 0.08,
      y: 0.815,
      w: 0.66,
      h: 0.085,
      rotation: 0,
      opacity: 0.84,
      content: s.bodyText,
      fontFamily: 'Cormorant Garamond',
      fontSize: 28,
      fontWeight: 600,
      letterSpacing: 0,
      lineHeight: 1.24,
      align: 'left',
      color: '#CBD5E1',
      fillStyle: 'solid',
      maxLines: 3,
      ratioLayouts: {
        '16:9': { x: 0.06, y: 0.64, w: 0.44, h: 0.18 },
      },
    },
    {
      id: `nb-${templateId}-seal`,
      name: 'Cobalt Wax Seal',
      type: 'sticker',
      visible: true,
      x: 0.78,
      y: 0.74,
      w: 0.14,
      h: 0.12,
      rotation: 10,
      opacity: 0.95,
      stickerId: 'wax-seal',
      color: cobalt,
      secondaryColor: bone,
      strokeColor: '#0B0B0F',
      labelText: '26',
      ratioLayouts: {
        '16:9': { x: 0.49, y: 0.74, w: 0.08, h: 0.14 },
      },
    },
    {
      id: `nb-${templateId}-footer`,
      name: 'Footer Stamp',
      role: 'footer',
      type: 'text',
      visible: true,
      x: 0.08,
      y: 0.92,
      w: 0.84,
      h: 0.04,
      rotation: 0,
      opacity: 0.68,
      content: s.footerText,
      fontFamily: 'Martian Mono',
      fontSize: 16,
      fontWeight: 500,
      letterSpacing: 0.04,
      lineHeight: 1.2,
      align: 'left',
      color: bone,
      fillStyle: 'solid',
      maxLines: 1,
    }
  );

  if (templateId === 'github-identity' || templateId === 'numbers-receipt') {
    layers.push(buildQrLayer(`nb-${templateId}-qr`, data, bone, '#13141C', cobalt, 0.74, 0.71, 0.18, 0.16));
  }

  return {
    id: `${templateId}-nb`,
    packId: 'noir-blackletter',
    templateId,
    title: s.title,
    subtitle: `${s.subtitle} · Gothic Blackletter`,
    accentColor: cobalt,
    inkColor: bone,
    animationStyle: 'chrome-zoom',
    background: {
      color: '#0B0B0F',
      secondaryColor: '#13141C',
      pattern: 'parchment',
      patternColor: '#262938',
      patternOpacity: 0.35,
      imageOpacity: 0,
      imageTreatment: 'none',
    },
    effects: {
      grain: 0.22,
      halftone: 0.08,
      scanlines: 0,
      vignette: 0.32,
      chromaticShift: 0.12,
      frameBorder: false,
      frameBorderColor: bone,
    },
    templateOptions: {},
    layers,
  };
}

export const CALLIGRAPHY_PACKS: Array<DesignerPackMeta & { category: 'calligraphy' }> = [
  {
    id: 'ink-atelier' as PackId,
    name: 'Ink & Ivory Script',
    category: 'calligraphy',
    vibe: 'Handmade ivory parchment, Great Vibes script, ink flourishes & vermilion chop',
    palettePreview: ['#F6F1E6', '#171512', '#B92B20'],
    samplePortrait: '/samples/portrait-editorial.jpg',
    introColors: { bg: '#F6F1E6', ink: '#171512', accent: '#B92B20' },
    outroColors: { bg: '#171512', ink: '#F6F1E6', accent: '#B92B20' },
    animationStyle: 'fade-rise' as SceneAnimationStyle,
    buildCard: buildInkAtelierCard,
  },
  {
    id: 'gilded-script' as PackId,
    name: 'Gilded Obsidian',
    category: 'calligraphy',
    vibe: 'Velvet black cardstock, Pinyon Script gold lettering, crimson wax seal & arch frame',
    palettePreview: ['#0D0C0B', '#E8C677', '#F4EDE0'],
    samplePortrait: '/samples/portrait-stage.jpg',
    introColors: { bg: '#0D0C0B', ink: '#E8C677', accent: '#B91C1C' },
    outroColors: { bg: '#0D0C0B', ink: '#F4EDE0', accent: '#E8C677' },
    animationStyle: 'chrome-zoom' as SceneAnimationStyle,
    buildCard: buildGildedScriptCard,
  },
  {
    id: 'crimson-brush' as PackId,
    name: 'Sumi Brush Poster',
    category: 'calligraphy',
    vibe: 'Washi cream & sumi black alternating sheets, Kaushan brush ink & dry-brush strokes',
    palettePreview: ['#F4EEE3', '#C81E2B', '#121111'],
    samplePortrait: '/samples/portrait-bw.jpg',
    introColors: { bg: '#F4EEE3', ink: '#121111', accent: '#C81E2B' },
    outroColors: { bg: '#121111', ink: '#F4EEE3', accent: '#C81E2B' },
    animationStyle: 'editorial-slide' as SceneAnimationStyle,
    buildCard: buildCrimsonBrushCard,
  },
  {
    id: 'noir-blackletter' as PackId,
    name: 'Noir Blackletter',
    category: 'calligraphy',
    vibe: 'Midnight editorial print, chrome UnifrakturMaguntia gothic type & calligraphy nib',
    palettePreview: ['#0B0B0F', '#EFEAE0', '#3B82F6'],
    samplePortrait: '/samples/portrait-closeup.jpg',
    introColors: { bg: '#0B0B0F', ink: '#EFEAE0', accent: '#3B82F6' },
    outroColors: { bg: '#0B0B0F', ink: '#EFEAE0', accent: '#3B82F6' },
    animationStyle: 'chrome-zoom' as SceneAnimationStyle,
    buildCard: buildNoirBlackletterCard,
  },
];
