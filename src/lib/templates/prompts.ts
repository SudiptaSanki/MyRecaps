import type { AspectRatio, CardDoc } from '@/types/recap';
import { getTemplateMeta } from './catalog';

/**
 * Generates a rich, copy-ready external AI image prompt tailored to the selected
 * template, aspect ratio, and active colors — strictly as a prompt helper (never calls an AI API).
 */
export function buildAiImagePrompt(card: CardDoc, ratio: AspectRatio): string {
  const meta = getTemplateMeta(card.templateId);
  const ratioDesc =
    ratio === '4:5'
      ? '4:5 vertical portrait poster'
      : ratio === '1:1'
        ? '1:1 square album cover'
        : '16:9 widescreen cinematic frame';

  const basePrompts: Record<CardDoc['templateId'], string> = {
    'year-in-code': [
      `Visual style: Early 2000s Y2K retro-futuristic computer hardware editorial graphic.`,
      `Composition: Clean dark CRT monitor glass surface with generous negative space in the upper two-thirds for overlaid typography and a contribution grid at the bottom.`,
      `Background: Deep obsidian charcoal (${card.background.color}) with faint geometric coordinate lines and subtle phosphor glow in ${card.accentColor}.`,
      `Lighting: Soft CRT screen luminance with subtle edge falloff and crisp specular highlights along the curved bezel.`,
      `Texture: Fine 35mm film grain, subtle horizontal CRT scanlines, authentic print misregistration.`,
      `Typography treatment: Leave all text out of the generated image — oversized display numbers and monospace labels will be composited inside the app.`,
      `Decorative elements: Minimal corner registration ticks and subtle glowing pixel dust near the edges.`,
      `Aspect ratio: ${ratioDesc} (${ratio}).`,
    ].join('\n'),

    'github-identity': [
      `Visual style: Y2K underground club-pass and zine editorial poster photography.`,
      `Composition: Centered portrait-ready frame with generous margins and an uncluttered top band so oversized display lettering and a cropped portrait can sit cleanly over it.`,
      `Background: Tactile off-white photocopy stock (${card.background.color}) accented by bold geometric print blocks in ${card.accentColor}.`,
      `Lighting: Direct 2000s disposable-camera flash lighting with crisp high-contrast shadows.`,
      `Texture: Halftone screen dots, photocopy dust speckles, subtle paper crease, laminated foil sheen.`,
      `Typography treatment: Do not generate text — display typography, bio, and barcode are layered natively in the studio.`,
      `Decorative elements: Subtle holographic foil corner glint and crisp black editorial borders.`,
      `Aspect ratio: ${ratioDesc} (${ratio}).`,
    ].join('\n'),

    'star-performer': [
      `Visual style: Early 2000s liquid chrome and metallic Y2K graphic design.`,
      `Composition: Radial starburst energy emanating from the center with open breathing room in the middle for giant chrome numbers and an embossed label-tape banner.`,
      `Background: Midnight slate (${card.background.color}) with subtle matte metallic sheen and ${card.accentColor} light streaks.`,
      `Lighting: Hard studio rim lights creating crisp chrome reflections and specular glints.`,
      `Texture: Fine analog grain, micro-halftone shading, brushed aluminum surface detail.`,
      `Typography treatment: Leave the image text-free so metallic extruded star counts and repo name tape can be layered cleanly.`,
      `Decorative elements: Abstract 3D chrome star sculptures floating near the outer corners without crowding the center.`,
      `Aspect ratio: ${ratioDesc} (${ratio}).`,
    ].join('\n'),

    'open-source-journey': [
      `Visual style: Early 2000s burned CD-R mixtape and transparent jewel-case sleeve art.`,
      `Composition: Clean tabletop studio backdrop with open upper space for a metallic CD-R disc and a crisp lower area for a tracklist insert.`,
      `Background: Cool pearl-gray archival cardstock (${card.background.color}) with delicate halftone dot shading.`,
      `Lighting: Crisp overhead daylight mixed with subtle rainbow prismatic disc reflections in ${card.accentColor}.`,
      `Texture: Matte printed paper grain, slight plastic jewel-case edge reflections, authentic offset print feel.`,
      `Typography treatment: No baked-in text — handwritten marker headers and tracklist lines are overlaid in the app.`,
      `Decorative elements: Subtle iridescent light leaks and corner alignment marks.`,
      `Aspect ratio: ${ratioDesc} (${ratio}).`,
    ].join('\n'),

    'tech-dna': [
      `Visual style: Nostalgic Y2K desktop computer collage and graphic print art.`,
      `Composition: Crisp geometric desktop backdrop leaving central room for cascading pixel-art OS windows and language meters.`,
      `Background: Tactile retro mint/pastel desktop surface (${card.background.color}) with a faint checkerboard and pixel grid.`,
      `Lighting: Flat, punchy graphic-print lighting with crisp hard drop shadows.`,
      `Texture: Subtle risograph print grain and crisp pixel-art edges.`,
      `Typography treatment: Keep completely text-free so window headers and stack stats stay razor-sharp.`,
      `Decorative elements: Abstract wireframe globe lines and retro geometric corner accents.`,
      `Aspect ratio: ${ratioDesc} (${ratio}).`,
    ].join('\n'),

    'biggest-project': [
      `Visual style: High-impact 2000s underground technology and culture magazine cover art.`,
      `Composition: Bold editorial backdrop with a clear upper masthead zone and structured lower-left space for cover story typography and barcode.`,
      `Background: Saturated editorial ink ground (${card.background.color}) with high-contrast halftone graphic shadows.`,
      `Lighting: Punchy studio flash with dramatic dark graphic contrast.`,
      `Texture: Glossy print magazine grain, bold Ben-Day halftone dots, slight ink overprint texture.`,
      `Typography treatment: Leave out all letters and numbers — magazine masthead, repo title, and barcode are rendered in the studio.`,
      `Decorative elements: Sharp editorial crop marks and geometric graphic cutouts along the border.`,
      `Aspect ratio: ${ratioDesc} (${ratio}).`,
    ].join('\n'),

    'coding-consistency': [
      `Visual style: Early 2000s brushed-metal flip phone hardware and monochrome LCD aesthetic.`,
      `Composition: Metallic silver handset texture framing a clean rectangular central LCD display window.`,
      `Background: Brushed titanium silver (${card.background.color}) with subtle diagonal metallic sheen.`,
      `Lighting: Clean industrial product-photography lighting highlighting brushed metal edges.`,
      `Texture: Fine anodized metal grain, faint LCD pixel grid texture, subtle glass reflection.`,
      `Typography treatment: No text in the image — pixel streak numbers and signal bars are drawn inside the LCD area.`,
      `Decorative elements: Subtle hardware seam lines and tiny indicator dots along the frame.`,
      `Aspect ratio: ${ratioDesc} (${ratio}).`,
    ].join('\n'),

    'community-impact': [
      `Visual style: Early 2000s indie web zine and cyber-collage graphic art.`,
      `Composition: Structured retro-web canvas with space in the center for an odometer hit-counter and diagonal caution tape.`,
      `Background: Deep midnight blueprint navy (${card.background.color}) overlaid with a glowing cyan technical grid and ${card.accentColor} accents.`,
      `Lighting: Crisp screen-lit retro monitor aesthetic with clean high-contrast edges.`,
      `Texture: Subtle CRT scanlines, fine film grain, risograph ink speckle.`,
      `Typography treatment: Keep text-free so digital counter digits and community stats stay editable.`,
      `Decorative elements: Abstract pixel stars, wireframe curves, and checkerboard strips near the edges.`,
      `Aspect ratio: ${ratioDesc} (${ratio}).`,
    ].join('\n'),

    'dev-personality': [
      `Visual style: Playful Y2K pop-culture zine and sticker-sheet graphic collage.`,
      `Composition: Asymmetric poster ground with open space on the left for bold chunky display typography and a structured lower block for quiz result bars.`,
      `Background: Tactile pastel print paper (${card.background.color}) with faint halftone dot accents.`,
      `Lighting: Bright flat zine-print lighting with bold graphic ink contrast.`,
      `Texture: Uncoated print stock grain, subtle offset ink misregistration, die-cut sticker edges.`,
      `Typography treatment: Generate no text — archetype title and evidence checklists are layered natively in the app.`,
      `Decorative elements: Abstract graphic stars, bold comic-style speed lines, and playful geometric shapes near the corners.`,
      `Aspect ratio: ${ratioDesc} (${ratio}).`,
    ].join('\n'),

    'numbers-receipt': [
      `Visual style: Minimal tactile studio photography of a dark tabletop ready for a printed thermal receipt.`,
      `Composition: Overhead flat-lay surface with clean dark negative space around the center so an itemized white thermal receipt pops off the surface.`,
      `Background: Matte dark studio slate (${card.background.color}) with faint cutting-mat grid lines.`,
      `Lighting: Soft directional desk lamp illumination creating gentle vignette depth at the corners.`,
      `Texture: Fine matte desk texture, subtle analog film grain, tactile print-shop atmosphere.`,
      `Typography treatment: Leave completely text-free — the itemized 2026 numbers receipt and stamp are rendered cleanly on top.`,
      `Decorative elements: Minimal corner calibration marks and subtle holographic sticker reflection.`,
      `Aspect ratio: ${ratioDesc} (${ratio}).`,
    ].join('\n'),
  };

  return `# AI Image Prompt — ${meta.name} (${meta.artDirection})\n\n${basePrompts[card.templateId]}\n\nTip: Upload the generated image as your card Background Image (or a Transparent PNG layer) in the Studio inspector.`;
}
