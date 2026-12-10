import type { AspectRatio, CardDoc, PackId } from '@/types/recap';
import { getDesignerPack } from './packs';
import { getTemplateMeta } from './catalog';

export type AiPromptKind = 'character-nobg' | 'font-nobg' | 'scene-bg';

export interface AiPromptResult {
  title: string;
  usageTip: string;
  prompt: string;
}

/**
 * Generates tailored, copy-ready external AI image prompts in 3 modes:
 * 1. No-background Character / Portrait Cutout (transparent PNG sticker)
 * 2. No-background Stylized Font / Display Lettering Graphic (transparent PNG)
 * 3. Full Editorial Scene Backdrop
 * Strictly a prompt generator — never calls any AI image API.
 */
export function buildAiImagePrompt(
  card: CardDoc,
  ratio: AspectRatio,
  kind: AiPromptKind = 'character-nobg',
  customWord?: string
): AiPromptResult {
  const packId: PackId = card.packId ?? 'y2k-hardware';
  const pack = getDesignerPack(packId);
  const templateMeta = getTemplateMeta(card.templateId);

  const ratioDesc =
    ratio === '4:5'
      ? '4:5 vertical portrait'
      : ratio === '1:1'
        ? '1:1 square'
        : '16:9 widescreen';

  const firstDisplayLayer = card.layers.find((l) => l.type === 'text' && l.role === 'bg-display');
  const displayWord =
    customWord?.trim() ||
    (firstDisplayLayer && firstDisplayLayer.type === 'text' ? firstDisplayLayer.content.split('\n')[0] : '2026');

  if (kind === 'font-nobg') {
    const fontStyleByPack: Record<PackId, string> = {
      'acid-flash':
        'Inflated chunky Y2K bubble graffiti display lettering in acid lime (#D9FF9E) with thick crisp black ink outlines (#121211), subtle offset print grain, crowned by three small cream 5-point stars and a white pixelated shooting star sweeping underneath',
      'mint-2k-zine':
        'Playful tilted 2000s Y2K arcade/sticker display lettering in electric hot pink (#FF4FA8) with bold white highlights and deep solid black 3D block extrusion shadow (#111111), dynamic upward curve',
      'crimson-stage':
        'Sharp edgy hand-lettered 2000s graffiti/metal display typography arranged vertically with a warm sunset-gold (#F6C87D) to crimson-red (#B91C1C) metallic gradient fill and bold black drop-shadow outline',
      'catalog-98':
        'Ornate Y2K neo-chrome calligraphy initial paired with sharp geometric outlined cyber-futuristic wireframe block letters in pure white (#FAF9F5) with subtle 4-point star sparkles on corners',
      'riso-talkshow':
        'Chunky hand-inked bold black risograph poster display letters (#141413) with organic slightly imperfect print edges and subtle paper ink texture',
      'broadcast-red':
        'Heavy distressed grunge-print tall uppercase block letters in pure chalk white (#FAF8F2) with authentic halftone splatter distress along the edges',
      'pop-halftone':
        'Sharp futuristic angular Japanese pop-art display typography stacked as a crisp white top word (#FFFDF8) with a bold warm-peach offset echo layer (#FAD2AC) right beneath',
      'y2k-hardware':
        'Liquid metallic 3D chrome Y2K display typography with razor-sharp specular white highlights, steel reflections, and crisp black contour outline',
      'ink-atelier':
        'Flowing copperplate and modern brush calligraphy lettering in deep sumi ink (#171512) with delicate hairline swashes and subtle red ink chop accents on ivory edge',
      'gilded-script':
        'Ornate gold-leaf pointed-pen copperplate calligraphy in warm metallic champagne gold (#E8C677) with graceful ascender flourishes and delicate engraved highlights',
      'crimson-brush':
        'Bold expressive Japanese sumi-e dry-brush calligraphy lettering in black and vermilion red (#C81E2B) with dynamic tactile bristle streaks',
      'noir-blackletter':
        'Modern chrome-sheen gothic blackletter calligraphy (Fraktur style) in bone silver (#EFEAE0) with razor-sharp pointed terminals and subtle cobalt rim sheen',
    };

    return {
      title: `No-Background Display Font Graphic — ${pack.name}`,
      usageTip:
        'Generate this stylized lettering PNG (with no background), then upload it via Studio → Images → "Upload PNG / cutout layer" and hide the default text layer.',
      prompt: [
        `Subject: Standalone custom display lettering spelling the exact text "${displayWord}".`,
        `Typography style: ${fontStyleByPack[packId]}.`,
        `Background: NO BACKGROUND — 100% completely transparent PNG background (isolated typography cutout only, zero backdrop shapes, zero gradients behind text, zero box edges).`,
        `Composition: Centered tight bounding crop with clean razor-sharp die-cut alpha edges ready to layer over a poster.`,
        `Lighting & texture: Crisp graphic vector-print finish matching ${pack.name} (${pack.vibe}).`,
        `Aspect ratio: ${ratioDesc} (${ratio}).`,
      ].join('\n'),
    };
  }

  if (kind === 'character-nobg') {
    const subjectByPack: Record<PackId, string> = {
      'acid-flash':
        'Wide-angle low-angle 35mm flash editorial cutout of a stylish young developer leaning forward in oversized streetwear shirt and holding a compact retro camera, warm olive-gold disposable flash contrast and fine analog grain',
      'mint-2k-zine':
        'Original early-2000s Y2K cel-shaded cartoon character mascot of a cool indie coder in dynamic mid-stride pose holding a retro flip-phone, wearing an oversized color-block windbreaker, baggy cargo pants, and chunky sneakers, crisp thick black comic ink outlines and vibrant flat cel shading',
      'crimson-stage':
        'Dramatic high-contrast studio portrait cutout lit by deep crimson red rim light and warm amber key light against shadow, crisp dark editorial album-cover photography feel',
      'catalog-98':
        'Cool 1998 streetwear catalog editorial portrait cutout wearing slim tinted Y2K sunglasses and oversized denim jacket, soft atmospheric indigo-tinted rim lighting and subtle 35mm film grain',
      'riso-talkshow':
        'High-contrast black-and-white grainy risograph editorial portrait cutout in a minimalist dark turtleneck, crisp halftone dot shading and tactile indie print finish',
      'broadcast-red':
        'Sharp high-contrast studio chest-up cutout portrait in punchy studio lighting with bold shadow separation, clean modern creator broadcast thumbnail energy',
      'pop-halftone':
        'Original 2000s Japanese city-pop comic-ink illustrated bust portrait of a stylish developer wearing round translucent blue-tinted glasses and knit sweater, drawn strictly in a 3-ink palette of electric cobalt blue (#2D3AE6), deep black ink cross-hatching/halftone (#0E0E18), and warm pale cream highlights (#FDE8CE)',
      'y2k-hardware':
        'Tactile Y2K studio cutout of a stylish developer or chrome retro tech object (clear-plastic handheld, mini-disc player, or CRT terminal) shot with direct disposable camera flash',
      'ink-atelier':
        'High-contrast black-and-white editorial bust portrait cutout of a creative developer in minimalist attire with soft natural window lighting and fine silver-gelatin film grain',
      'gilded-script':
        'Moody studio portrait cutout of a developer lit by warm golden amber rim light against deep shadow, refined editorial magazine lighting',
      'crimson-brush':
        'Expressive monochrome sumi-ink and risograph portrait cutout of a creator with crisp shadow contours and dramatic directional light',
      'noir-blackletter':
        'Cool slate-blue duotone editorial cutout portrait with stark contrast, modern studio jacket, and clean architectural edge separation',
    };

    return {
      title: `No-Background Portrait / Character Cutout — ${pack.name}`,
      usageTip:
        'Upload the resulting transparent PNG via Studio → Images → "Upload photo" or "Upload PNG / cutout layer" so it layers cleanly over the background typography.',
      prompt: [
        `Subject: ${subjectByPack[packId]}.`,
        `Background: NO BACKGROUND — strictly isolated subject on a 100% transparent background (clean alpha PNG cutout, no background scenery, no floor shadow, no wall, no backdrop shapes, no text).`,
        `Composition: Centered full-subject framing with clean silhouette edges so oversized poster typography and checkerboards can sit cleanly behind it.`,
        `Color harmony: Designed to pair with ${pack.palettePreview.join(', ')}.`,
        `Typography treatment: Include ZERO text, ZERO letters, and ZERO logos in the generated image.`,
        `Aspect ratio: ${ratioDesc} (${ratio}).`,
      ].join('\n'),
    };
  }

  // Default: Full editorial backdrop scene
  return {
    title: `Editorial Backdrop Scene — ${pack.name} (${templateMeta.name})`,
    usageTip:
      'Upload the generated scene via Studio → Images → "Upload background" so your editable text, stats, and stickers stay crisp on top.',
    prompt: [
      `Visual style: ${pack.name} — ${pack.vibe}.`,
      `Composition: Full-bleed editorial poster backdrop with generous clean breathing room in the upper and lower thirds so oversized display typography and developer stats remain effortless to read.`,
      `Color palette: Dominated by ${card.background.color} with graphic accents in ${card.accentColor} and ${card.inkColor}.`,
      `Lighting & texture: Authentic early-2000s print & disposable-flash aesthetics, subtle 35mm film grain, halftone screen shading, tactile archival paper feel.`,
      `Typography treatment: Leave all text, numbers, barcodes, and logos completely out of the generated image — all typography is rendered natively inside My Recaps.`,
      `Aspect ratio: ${ratioDesc} (${ratio}).`,
    ].join('\n'),
  };
}
