import type {
  AspectRatio,
  CardDoc,
  GitHubRecapData,
  KineticPacing,
  KineticReelConfig,
  KineticTheme,
  KineticWordItem,
} from '@/types/recap';
import { createAssetCache, renderCardToCanvas, type AssetCache } from './engine';

const PACING_MULT: Record<KineticPacing, number> = {
  snappy: 0.78,
  standard: 1.0,
  chill: 1.25,
};

// Reuse single offscreen mask canvas for Act 2 liquid-wave text clipping (zero per-frame alloc)
let sharedLiquidCanvas: HTMLCanvasElement | null = null;
function getLiquidMaskCanvas(w: number, h: number): HTMLCanvasElement {
  if (!sharedLiquidCanvas) {
    sharedLiquidCanvas = document.createElement('canvas');
  }
  if (sharedLiquidCanvas.width !== w || sharedLiquidCanvas.height !== h) {
    sharedLiquidCanvas.width = w;
    sharedLiquidCanvas.height = h;
  }
  return sharedLiquidCanvas;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function compactStatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (n >= 100_000) return `${Math.round(n / 1_000)}K`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return n.toLocaleString('en-US');
}

function getThemeColors(theme: KineticTheme): {
  lightBg: string;
  lightInk: string;
  lightMuted: string;
  darkBg: string;
  darkInk: string;
  darkMuted: string;
} {
  if (theme === 'warm-ink') {
    return {
      lightBg: '#F6F1E6',
      lightInk: '#171512',
      lightMuted: '#6D675C',
      darkBg: '#12110F',
      darkInk: '#F6F1E6',
      darkMuted: '#8F887D',
    };
  }
  if (theme === 'noir-cobalt') {
    return {
      lightBg: '#EBEBE8',
      lightInk: '#0D0E12',
      lightMuted: '#636672',
      darkBg: '#06060A',
      darkInk: '#FFFFFF',
      darkMuted: '#868A98',
    };
  }
  return {
    lightBg: '#F4F4F6',
    lightInk: '#111113',
    lightMuted: '#6D6D76',
    darkBg: '#0B0B0D',
    darkInk: '#FAF9F6',
    darkMuted: '#85858E',
  };
}

/**
 * Builds a complete Dynamic Kinetic Motion Reel configuration from real GitHub, LinkedIn, or X data.
 */
export function buildDefaultKineticConfig(data: GitHubRecapData): KineticReelConfig {
  const handle = data.profile.username || 'creator';
  const displayName = data.profile.name?.trim() || handle;
  const cleanUrl = data.profile.profileUrl.replace(/^https?:\/\/(www\.)?/i, '');

  if (data.social) {
    const s = data.social;
    const platName = s.platform === 'linkedin' ? 'LinkedIn' : 'X';
    const impressions = s.totalImpressions ?? s.topPostViews ?? data.profile.followers;
    const posts = s.totalPosts ?? 48;
    const eng = s.totalEngagements ?? 0;

    const words: KineticWordItem[] = [
      { word: 'hook', category: 'WRITING', effect: 'toggle' },
      { word: 'align', category: 'FORMAT', effect: 'align' },
      { word: 'clarity', category: 'EDITING', effect: 'contrast' },
      { word: 'drafts', category: 'IDEATION', effect: 'wireframe' },
      { word: 'research', category: 'NOTES', effect: 'search' },
      { word: 'flow', category: 'CADENCE', effect: 'flow' },
      { word: 'engage', category: 'COMMUNITY', effect: 'pulse' },
      { word: 'cut', category: 'REVISION', effect: 'cut' },
      { word: 'voice', category: platName.toUpperCase(), effect: 'sound' },
      { word: 'ship', category: '2026', effect: 'ship' },
    ];

    return {
      accentColor: '#2563EB',
      theme: 'studio-classic',
      pacing: 'standard',
      greeting: 'Hi',
      introPrefix: "Hi, I'm",
      displayName,
      roleLine: `${platName} creator · ${data.profile.followers.toLocaleString('en-US')} followers`,
      roleHighlight: '+ Builder in public',
      heroStatNumber: compactStatNumber(Math.max(1, impressions)),
      heroStatLabel: s.totalImpressions ? `views on ${platName}` : `followers on ${platName}`,
      heroStatRange: '2026 RECAP',
      kineticWords: words,
      stagesKicker: 'EVERY POST ACROSS',
      stagesHeading: 'every stage',
      stages: ['Research', 'Write', 'Design', 'Edit', 'Publish', 'Grow'],
      wallTargetCount: Math.max(1, posts),
      wallCountSuffix: '+',
      wallCountLabel: 'POSTS SHARED',
      closingMeta: `${compactStatNumber(impressions)} VIEWS · ${posts} POSTS${eng ? ` · ${compactStatNumber(eng)} ENG.` : ''}`,
      closingLine: 'See you in 2027',
      outroUrl: cleanUrl,
      portraitUrl: data.profile.avatarUrl,
    };
  }

  // GitHub developer recap kinetic defaults
  const contribs = data.contributions2026?.value ?? data.commits2026?.value ?? data.totalStars.value;
  const topLang = data.languages[0]?.name;
  const secondLang = data.languages[1]?.name;
  const shortLang1 = topLang && topLang.length <= 10 ? topLang.toLowerCase() : 'typescript';
  const shortLang2 = secondLang && secondLang.length <= 10 ? secondLang.toLowerCase() : 'systems';

  const words: KineticWordItem[] = [
    { word: 'toggle', category: 'UI & DEV', effect: 'toggle' },
    { word: 'align', category: 'LAYOUT', effect: 'align' },
    { word: 'contrast', category: 'ACCESSIBILITY', effect: 'contrast' },
    { word: 'wireframe', category: 'ARCHITECTURE', effect: 'wireframe' },
    { word: 'search', category: 'DEBUGGING', effect: 'search' },
    { word: 'flow', category: 'COMMITS', effect: 'flow' },
    { word: shortLang1, category: 'TOP STACK', effect: 'pulse' },
    { word: 'cut', category: 'REFACTOR', effect: 'cut' },
    { word: shortLang2, category: 'ECOSYSTEM', effect: 'sound' },
    { word: 'ship', category: 'PRODUCTION', effect: 'ship' },
  ];

  const reposCount = Math.max(1, data.profile.publicRepos);
  const stars = data.totalStars.value;

  return {
    accentColor: '#2563EB',
    theme: 'studio-classic',
    pacing: 'standard',
    greeting: 'Hi',
    introPrefix: "Hi, I'm",
    displayName,
    roleLine: `@${handle} · ${reposCount} repos`,
    roleHighlight: '+ Open source builder',
    heroStatNumber: compactStatNumber(Math.max(1, contribs)),
    heroStatLabel: data.contributions2026 ? 'contributions in 2026' : 'total GitHub stars',
    heroStatRange: '2026 RECAP',
    kineticWords: words,
    stagesKicker: 'I SHIP ACROSS',
    stagesHeading: 'every stage',
    stages: ['Idea', 'Branch', 'Code', 'Test', 'Merge', 'Ship'],
    wallTargetCount: reposCount,
    wallCountSuffix: data.contributions2026 ? '+' : '',
    wallCountLabel: 'PUBLIC REPOS',
    closingMeta: `${compactStatNumber(contribs)} CONTRIBS · ${compactStatNumber(stars)} STARS · ${reposCount} REPOS`,
    closingLine: 'See you in 2027',
    outroUrl: cleanUrl,
    portraitUrl: data.profile.avatarUrl,
  };
}

export function getKineticTimelineDuration(config: KineticReelConfig): number {
  const m = PACING_MULT[config.pacing] ?? 1.0;
  const wordCount = Math.max(1, config.kineticWords.length);
  const baseTotal = 3.4 + 2.8 + wordCount * 1.0 + 3.6 + 4.4 + 4.4;
  return Number((baseTotal * m).toFixed(2));
}

/**
 * Pre-renders each generated card once into compact offscreen tiles so Act 5's tilted
 * bento wall animates smoothly at 30fps+ with zero redundant redraws.
 */
export function prepareKineticCardTiles(
  cards: CardDoc[],
  ratio: AspectRatio,
  cache: AssetCache = createAssetCache()
): HTMLCanvasElement[] {
  const tiles: HTMLCanvasElement[] = [];
  const tw = ratio === '16:9' ? 360 : 280;
  const th = ratio === '16:9' ? 202 : ratio === '1:1' ? 280 : 350;

  for (const card of cards) {
    const c = document.createElement('canvas');
    c.width = tw;
    c.height = th;
    const ctx = c.getContext('2d');
    if (ctx) {
      renderCardToCanvas(ctx, card, ratio, tw, th, {
        animProgress: 1,
        timeSec: 0,
        cache,
      });
    }
    tiles.push(c);
  }
  return tiles;
}

function fitBoldTextSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  family: string,
  maxWidth: number,
  initialPx: number,
  minPx = 18
): number {
  let size = initialPx;
  while (size > minPx) {
    ctx.font = `700 ${Math.round(size)}px "${family}", sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size *= 0.9;
  }
  return Math.round(size);
}

/**
 * Unified 1:1 Canvas 2D renderer for Dynamic Kinetic Motion Reel mode.
 * Called identically by both live video preview playback and offline 30fps MP4/WebM export.
 */
export function renderKineticReelFrameAt(
  ctx: CanvasRenderingContext2D,
  config: KineticReelConfig,
  width: number,
  height: number,
  timeSec: number,
  cache: AssetCache,
  cardTiles: HTMLCanvasElement[]
): void {
  const m = PACING_MULT[config.pacing] ?? 1.0;
  const theme = getThemeColors(config.theme);
  const accent = config.accentColor || '#2563EB';
  const words = config.kineticWords.length > 0
    ? config.kineticWords
    : [{ word: 'ship', category: '2026', effect: 'ship' as const }];

  const act1Dur = 3.4 * m;
  const act2Dur = 2.8 * m;
  const wordDur = 1.0 * m;
  const act3Dur = words.length * wordDur;
  const act4Dur = 3.6 * m;
  const act5Dur = 4.4 * m;
  const act6Dur = 4.4 * m;

  const t1End = act1Dur;
  const t2End = t1End + act2Dur;
  const t3End = t2End + act3Dur;
  const t4End = t3End + act4Dur;
  const t5End = t4End + act5Dur;
  const t6End = t5End + act6Dur;

  const t = Math.max(0, Math.min(timeSec, t6End));
  const scale = width / 1080;

  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // =========================================================================
  // ACT 1: Bouncing Dot Greeting + Left-Aligned Name / Role Reveal
  // =========================================================================
  if (t < t1End) {
    const p = t / act1Dur;
    ctx.fillStyle = theme.lightBg;
    ctx.fillRect(0, 0, width, height);

    if (p < 0.48) {
      // Phase 1A: Crisp centered "Hi" with damped elastic dot landing cleanly
      const subP = clamp01(p / 0.48);
      const word = config.greeting.trim() || 'Hi';
      const fontSize = fitBoldTextSize(ctx, word, 'Space Grotesk', width * 0.72, 230 * scale);
      ctx.font = `700 ${fontSize}px "Space Grotesk", sans-serif`;

      const textW = ctx.measureText(word).width;
      const baseX = width / 2;
      const baseY = height * 0.54;
      const enterAlpha = clamp01(subP / 0.16);
      const enterY = (1 - easeOutCubic(clamp01(subP / 0.24))) * 26 * scale;

      ctx.save();
      ctx.globalAlpha = enterAlpha;
      ctx.fillStyle = theme.lightInk;
      ctx.textAlign = 'center';
      ctx.fillText(word, baseX, baseY + enterY);
      ctx.restore();

      // Elastic bouncing signature dot targeting above the 'i' (or right edge)
      const iIdx = word.toLowerCase().indexOf('i');
      let targetDotX = baseX + textW * 0.48;
      if (iIdx >= 0) {
        const prefixW = ctx.measureText(word.slice(0, iIdx)).width;
        const charW = ctx.measureText(word[iIdx]).width;
        targetDotX = baseX - textW / 2 + prefixW + charW * 0.5;
      }
      const targetDotY = baseY - fontSize * 0.78;
      const dotR = Math.max(12 * scale, fontSize * 0.115);

      const dropT = clamp01(subP / 0.75);
      // Damped harmonic bounce envelope
      const bounce = Math.abs(Math.cos(dropT * Math.PI * 2.5)) * Math.pow(1 - dropT, 1.5);
      const curDotX = width * 0.72 + (targetDotX - width * 0.72) * easeOutCubic(clamp01(dropT * 1.4));
      const curDotY = targetDotY - bounce * height * 0.36;
      const sx = 1 + (bounce < 0.08 && dropT > 0.25 && dropT < 0.85 ? 0.14 : 0);
      const sy = 1 / sx;

      ctx.save();
      ctx.translate(curDotX, curDotY);
      ctx.scale(sx, sy);
      ctx.beginPath();
      ctx.arc(0, 0, dotR, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.restore();
    } else {
      // Phase 1B: Crisp kinetic name + role + bouncing dot trail
      const subP = clamp01((p - 0.48) / 0.52);
      const padX = width * 0.095;
      const centerY = height * 0.46;

      // Subtle motion-trail dot hopping rightward toward top-right corner
      const dotR = 20 * scale;
      for (let i = 3; i >= 0; i--) {
        const tp = clamp01(subP * 1.25 - i * 0.08);
        const dx = padX + width * 0.76 * easeOutCubic(tp);
        const dy = centerY - Math.sin(tp * Math.PI) * 90 * scale - 20 * scale;
        ctx.save();
        ctx.globalAlpha = i === 0 ? 1 : Math.max(0.08, 0.32 - i * 0.08);
        ctx.beginPath();
        ctx.arc(dx, dy, dotR * (1 - i * 0.14), 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.restore();
      }

      ctx.textAlign = 'left';
      const prefixP = easeOutCubic(clamp01(subP / 0.28));
      ctx.save();
      ctx.globalAlpha = prefixP;
      ctx.fillStyle = theme.lightInk;
      ctx.font = `600 ${Math.round(38 * scale)}px "Space Grotesk", sans-serif`;
      ctx.fillText(config.introPrefix, padX, centerY - 76 * scale + (1 - prefixP) * 18 * scale);
      ctx.restore();

      const nameP = easeOutCubic(clamp01((subP - 0.08) / 0.32));
      const nameSize = fitBoldTextSize(ctx, config.displayName, 'Space Grotesk', width * 0.8, 92 * scale, 38 * scale);
      ctx.save();
      ctx.globalAlpha = nameP;
      ctx.fillStyle = theme.lightInk;
      ctx.font = `700 ${nameSize}px "Space Grotesk", sans-serif`;
      ctx.fillText(config.displayName, padX, centerY + (1 - nameP) * 24 * scale);
      ctx.restore();

      const roleP = easeOutCubic(clamp01((subP - 0.28) / 0.34));
      const roleSize = fitBoldTextSize(ctx, config.roleLine, 'Space Grotesk', width * 0.82, 42 * scale, 22 * scale);
      ctx.save();
      ctx.globalAlpha = roleP;
      ctx.fillStyle = theme.lightInk;
      ctx.font = `700 ${roleSize}px "Space Grotesk", sans-serif`;
      ctx.fillText(config.roleLine, padX, centerY + 62 * scale + (1 - roleP) * 18 * scale);
      ctx.restore();

      const highP = easeOutBack(clamp01((subP - 0.45) / 0.38));
      const highSize = fitBoldTextSize(ctx, config.roleHighlight, 'Space Grotesk', width * 0.78, 42 * scale, 22 * scale);
      ctx.save();
      ctx.globalAlpha = clamp01((subP - 0.45) / 0.25);
      ctx.fillStyle = accent;
      ctx.font = `700 ${highSize}px "Space Grotesk", sans-serif`;
      const highY = centerY + 114 * scale;
      ctx.fillText(config.roleHighlight, padX, highY);
      const hw = ctx.measureText(config.roleHighlight).width;
      ctx.beginPath();
      ctx.arc(padX + hw + 18 * scale, highY - 12 * scale, 11 * scale * Math.min(1.15, highP), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  // =========================================================================
  // ACT 2: Liquid-Wave Fill Giant Hero Stat
  // =========================================================================
  if (t < t2End) {
    const p = clamp01((t - t1End) / act2Dur);
    ctx.fillStyle = theme.darkBg;
    ctx.fillRect(0, 0, width, height);

    const numText = config.heroStatNumber || '2026';
    const fontSize = fitBoldTextSize(ctx, numText, 'Space Grotesk', width * 0.82, Math.min(width, height) * 0.46, 80 * scale);

    // Prepare reusable offscreen mask for wave fill
    const mask = getLiquidMaskCanvas(width, height);
    const mCtx = mask.getContext('2d');
    if (mCtx) {
      mCtx.clearRect(0, 0, width, height);
      mCtx.fillStyle = '#FFFFFF';
      mCtx.textAlign = 'center';
      mCtx.textBaseline = 'middle';
      mCtx.font = `700 ${fontSize}px "Space Grotesk", sans-serif`;

      const centerY = height * 0.41;
      const zoomIn = 0.9 + easeOutCubic(clamp01(p / 0.22)) * 0.1;
      mCtx.save();
      mCtx.translate(width / 2, centerY);
      mCtx.scale(zoomIn, zoomIn);
      mCtx.fillText(numText, 0, 0);
      mCtx.restore();

      // Liquid rising inside glyph alpha via source-atop
      mCtx.save();
      mCtx.globalCompositeOperation = 'source-atop';
      const fillRatio = easeOutCubic(clamp01((p - 0.12) / 0.72));
      const boxTop = centerY - fontSize * 0.44;
      const boxBot = centerY + fontSize * 0.42;
      const waterY = boxBot - fillRatio * (boxBot - boxTop + 40 * scale);

      const waveGrad = mCtx.createLinearGradient(0, waterY - 20 * scale, 0, boxBot + 30 * scale);
      waveGrad.addColorStop(0, accent);
      waveGrad.addColorStop(1, '#111936');

      mCtx.beginPath();
      mCtx.moveTo(0, height);
      for (let x = 0; x <= width; x += Math.max(8, Math.round(width / 48))) {
        const amp = (1 - Math.abs(fillRatio - 0.5) * 1.4) * 26 * scale + 6 * scale;
        const wy =
          waterY +
          Math.sin(x * 0.012 + p * Math.PI * 5) * amp +
          Math.cos(x * 0.02 - p * Math.PI * 3.5) * (amp * 0.45);
        mCtx.lineTo(x, wy);
      }
      mCtx.lineTo(width, height);
      mCtx.closePath();
      mCtx.fillStyle = waveGrad;
      mCtx.fill();

      // Specular crest highlight
      mCtx.strokeStyle = 'rgba(255,255,255,0.45)';
      mCtx.lineWidth = Math.max(2, 4 * scale);
      mCtx.beginPath();
      for (let x = 0; x <= width; x += Math.max(8, Math.round(width / 48))) {
        const amp = (1 - Math.abs(fillRatio - 0.5) * 1.4) * 26 * scale + 6 * scale;
        const wy =
          waterY +
          Math.sin(x * 0.012 + p * Math.PI * 5) * amp +
          Math.cos(x * 0.02 - p * Math.PI * 3.5) * (amp * 0.45);
        if (x === 0) mCtx.moveTo(x, wy);
        else mCtx.lineTo(x, wy);
      }
      mCtx.stroke();
      mCtx.restore();

      ctx.drawImage(mask, 0, 0);
    }

    // Crisp stat subtitle & range
    const labelAlpha = easeOutCubic(clamp01((p - 0.08) / 0.28));
    ctx.save();
    ctx.globalAlpha = labelAlpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = theme.darkInk;
    const lblSize = fitBoldTextSize(ctx, config.heroStatLabel, 'Space Grotesk', width * 0.84, 54 * scale, 24 * scale);
    ctx.font = `700 ${lblSize}px "Space Grotesk", sans-serif`;
    ctx.fillText(config.heroStatLabel, width / 2, height * 0.72 + (1 - labelAlpha) * 16 * scale);

    ctx.fillStyle = theme.darkMuted;
    ctx.font = `500 ${Math.round(24 * scale)}px "Martian Mono", monospace`;
    ctx.fillText(config.heroStatRange, width / 2, height * 0.785);
    ctx.restore();

    ctx.restore();
    return;
  }

  // =========================================================================
  // ACT 3: 10 Signature Physical Kinetic Word Micro-Scenes + Segmented Bar
  // =========================================================================
  if (t < t3End) {
    const localT = t - t2End;
    const idx = Math.min(words.length - 1, Math.floor(localT / wordDur));
    const wp = clamp01((localT - idx * wordDur) / wordDur);
    const item = words[idx];

    ctx.fillStyle = theme.lightBg;
    ctx.fillRect(0, 0, width, height);

    // Top metadata header
    const padX = width * 0.075;
    ctx.fillStyle = theme.lightMuted;
    ctx.font = `500 ${Math.round(21 * scale)}px "Martian Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(item.category.toUpperCase(), padX, height * 0.075);
    ctx.textAlign = 'right';
    const counter = `${String(idx + 1).padStart(2, '0')} / ${String(words.length).padStart(2, '0')}`;
    ctx.fillText(counter, width - padX, height * 0.075);

    // Segmented progress bar along bottom edge
    const segGap = 8 * scale;
    const barW = width - padX * 2;
    const segW = (barW - segGap * (words.length - 1)) / words.length;
    const barY = height * 0.92;
    const barH = Math.max(4, 6 * scale);
    for (let i = 0; i < words.length; i++) {
      const sx = padX + i * (segW + segGap);
      ctx.fillStyle = 'rgba(17,17,19,0.14)';
      ctx.fillRect(sx, barY, segW, barH);
      const fillFrac = i < idx ? 1 : i === idx ? easeOutCubic(clamp01(wp / 0.82)) : 0;
      if (fillFrac > 0) {
        ctx.fillStyle = accent;
        ctx.fillRect(sx, barY, segW * fillFrac, barH);
      }
    }

    // Word stage center coordinates
    const word = item.word || 'ship';
    const cx = width / 2;
    const cy = height * 0.51;
    const wordSize = fitBoldTextSize(ctx, word, 'Space Grotesk', width * 0.78, 128 * scale, 44 * scale);
    ctx.font = `700 ${wordSize}px "Space Grotesk", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const wordW = ctx.measureText(word).width;
    const leftX = cx - wordW / 2;
    const enterZoom = 0.92 + easeOutCubic(clamp01(wp / 0.25)) * 0.08;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(enterZoom, enterZoom);
    ctx.translate(-cx, -cy);

    switch (item.effect) {
      case 'toggle': {
        // Accent pill toggle switch morphing over target vowel character
        const targetIdx = word.toLowerCase().includes('o')
          ? word.toLowerCase().indexOf('o')
          : Math.floor(word.length / 2);
        const charX = leftX + ctx.measureText(word.slice(0, targetIdx)).width + ctx.measureText(word[targetIdx]).width / 2;
        const switchP = easeOutBack(clamp01((wp - 0.15) / 0.55));
        const pillW = Math.max(wordSize * 1.15, wordSize * 1.4 * switchP);
        const pillH = wordSize * 0.68;

        ctx.fillStyle = theme.lightInk;
        ctx.fillText(word, cx, cy);

        // White mask capsule behind toggle switch
        ctx.fillStyle = theme.lightBg;
        ctx.fillRect(charX - pillW * 0.52, cy - pillH * 0.54, pillW * 1.04, pillH * 1.08);

        ctx.strokeStyle = accent;
        ctx.lineWidth = Math.max(4, wordSize * 0.11);
        ctx.beginPath();
        ctx.roundRect(charX - pillW / 2, cy - pillH / 2, pillW, pillH, pillH / 2);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fill();
        ctx.stroke();

        // Knob sliding smoothly inside toggle pill
        const knobX = charX - pillW * 0.22 + pillW * 0.44 * clamp01(switchP);
        ctx.beginPath();
        ctx.arc(knobX, cy, pillH * 0.28, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        break;
      }

      case 'align': {
        // Letters snap cleanly onto horizontal accent alignment baseline + target dot on right
        const snapP = easeOutCubic(clamp01((wp - 0.08) / 0.5));
        let curX = leftX;
        ctx.textAlign = 'left';
        ctx.fillStyle = theme.lightInk;
        for (let ci = 0; ci < word.length; ci++) {
          const ch = word[ci];
          const cw = ctx.measureText(ch).width;
          const jitter = ((ci % 2 === 0 ? -1 : 1) * (16 + (ci % 3) * 8) * scale) * (1 - snapP);
          ctx.fillText(ch, curX, cy + jitter);
          curX += cw;
        }
        const lineP = easeOutCubic(clamp01((wp - 0.25) / 0.45));
        ctx.strokeStyle = accent;
        ctx.lineWidth = Math.max(2, 4 * scale);
        ctx.beginPath();
        ctx.moveTo(leftX - 18 * scale, cy + wordSize * 0.36);
        ctx.lineTo(leftX - 18 * scale + (wordW + 58 * scale) * lineP, cy + wordSize * 0.36);
        ctx.stroke();

        const targetX = leftX + wordW + 40 * scale;
        ctx.beginPath();
        ctx.arc(targetX, cy + wordSize * 0.06, 22 * scale, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(targetX, cy + wordSize * 0.06, 52 * scale * lineP, 0, Math.PI * 2);
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.35;
        ctx.stroke();
        break;
      }

      case 'contrast': {
        // Left letters crisp ink, right letters transitioning from pale gray to full ink + ratio telemetry
        const splitIdx = Math.max(2, Math.floor(word.length * 0.55));
        const revealP = easeOutCubic(clamp01((wp - 0.22) / 0.55));
        let curX = leftX;
        ctx.textAlign = 'left';
        for (let ci = 0; ci < word.length; ci++) {
          const ch = word[ci];
          const cw = ctx.measureText(ch).width;
          if (ci < splitIdx) {
            ctx.fillStyle = theme.lightInk;
          } else {
            const g = Math.round(165 - revealP * 110);
            ctx.fillStyle = `rgb(${g}, ${g}, ${g + 8})`;
          }
          ctx.fillText(ch, curX, cy);
          curX += cw;
        }

        // Accent dot hovering over the contrast transition point
        const dotX = leftX + wordW * 0.72;
        ctx.beginPath();
        ctx.arc(dotX, cy - wordSize * 0.62, 18 * scale, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(dotX, cy - wordSize * 0.62, 42 * scale, 0, Math.PI * 2);
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = Math.max(2, 2.5 * scale);
        ctx.stroke();

        ctx.globalAlpha = clamp01(wp / 0.35);
        ctx.textAlign = 'center';
        ctx.fillStyle = accent;
        ctx.font = `600 ${Math.round(21 * scale)}px "Martian Mono", monospace`;
        const ratioNum = (1.8 + revealP * 5.3).toFixed(1);
        ctx.fillText(`CONTRAST ${ratioNum} : 1 · ${Number(ratioNum) >= 4.5 ? 'AA PASS' : 'CHECKING'}`, cx, cy + wordSize * 0.92);
        break;
      }

      case 'wireframe': {
        // Vector outline sweep left-to-right filling into crisp ink
        const sweepP = easeOutCubic(clamp01((wp - 0.1) / 0.72));
        const fillW = wordW * sweepP;

        ctx.lineWidth = Math.max(1.5, 2.2 * scale);
        ctx.strokeStyle = theme.lightInk;
        ctx.strokeText(word, cx, cy);

        ctx.save();
        ctx.beginPath();
        ctx.rect(leftX - 10 * scale, cy - wordSize, fillW + 10 * scale, wordSize * 2);
        ctx.clip();
        ctx.fillStyle = theme.lightInk;
        ctx.fillText(word, cx, cy);
        ctx.restore();

        // Technical dot sitting on the dividing stroke
        ctx.beginPath();
        ctx.arc(leftX + fillW * 0.45, cy - wordSize * 0.48, 16 * scale, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        break;
      }

      case 'search': {
        // Magnifying glass lens gliding across word, zooming and coloring letters inside lens
        const lensP = easeOutCubic(clamp01(wp / 0.85));
        const lensX = leftX + wordW * (0.25 + 0.48 * lensP);
        const lensY = cy - 6 * scale;
        const lensR = Math.max(58 * scale, wordSize * 0.78);

        ctx.fillStyle = theme.lightInk;
        ctx.fillText(word, cx, cy);

        // Magnified clipped interior
        ctx.save();
        ctx.beginPath();
        ctx.arc(lensX, lensY, lensR, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.clip();

        ctx.translate(lensX, lensY);
        ctx.scale(1.26, 1.26);
        ctx.translate(-lensX, -lensY);
        ctx.fillStyle = accent;
        ctx.fillText(word, cx, cy);
        ctx.restore();

        // Magnifying ring + handle
        ctx.strokeStyle = theme.lightInk;
        ctx.lineWidth = Math.max(4, 7 * scale);
        ctx.beginPath();
        ctx.arc(lensX, lensY, lensR, 0, Math.PI * 2);
        ctx.stroke();

        const hx = lensX + Math.cos(Math.PI * 0.25) * lensR;
        const hy = lensY + Math.sin(Math.PI * 0.25) * lensR;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(hx + lensR * 0.68, hy + lensR * 0.68);
        ctx.lineWidth = Math.max(5, 10 * scale);
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(lensX - lensR * 0.35, lensY - lensR * 0.38, 13 * scale, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        break;
      }

      case 'flow': {
        // Smooth wave bob + progressive accent dye from left to right
        let curX = leftX;
        ctx.textAlign = 'left';
        for (let ci = 0; ci < word.length; ci++) {
          const ch = word[ci];
          const cw = ctx.measureText(ch).width;
          const phase = clamp01((wp * 1.4) - ci / Math.max(1, word.length) * 0.65);
          const waveY = Math.sin(wp * Math.PI * 3 + ci * 0.85) * 10 * scale * (1 - wp * 0.6);
          ctx.fillStyle = phase > 0.35 ? accent : theme.lightInk;
          ctx.fillText(ch, curX, cy + waveY);
          curX += cw;
        }
        ctx.beginPath();
        ctx.arc(cx, cy - wordSize * 0.68, 16 * scale, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        break;
      }

      case 'pulse': {
        // Expanding soft sonar ring behind active word
        const pBeat = easeOutCubic(clamp01(wp / 0.8));
        ctx.save();
        ctx.globalAlpha = 0.25 * (1 - pBeat * 0.65);
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(cx, cy - wordSize * 0.55, (28 + pBeat * 92) * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = theme.lightInk;
        ctx.fillText(word, cx, cy);

        ctx.beginPath();
        ctx.arc(cx, cy - wordSize * 0.55, 18 * scale, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        break;
      }

      case 'cut': {
        // Crisp horizontal razor slice offsetting upper & lower halves
        const sliceP = easeOutCubic(clamp01((wp - 0.22) / 0.5));
        const shift = 16 * scale * sliceP;

        // Top half shifted slightly right
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, width, cy);
        ctx.clip();
        ctx.fillStyle = theme.lightInk;
        ctx.fillText(word, cx + shift, cy);
        ctx.restore();

        // Bottom half shifted slightly left
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, cy, width, height - cy);
        ctx.clip();
        ctx.fillStyle = theme.lightInk;
        ctx.fillText(word, cx - shift, cy);
        ctx.restore();

        // Crosshair axes
        ctx.strokeStyle = accent;
        ctx.lineWidth = Math.max(2, 3 * scale);
        ctx.beginPath();
        ctx.moveTo(width * 0.08, cy);
        ctx.lineTo(width * 0.92, cy);
        ctx.moveTo(width * 0.78, height * 0.28);
        ctx.lineTo(width * 0.78, height * 0.74);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(width * 0.78, cy - wordSize * 0.56, 16 * scale, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        break;
      }

      case 'sound': {
        // Concentric acoustic sonar rings + 28-bar crisp equalizer waveform below
        for (let ri = 1; ri <= 3; ri++) {
          const rad = (wordSize * 0.58 * ri) * (0.85 + 0.15 * Math.sin(wp * Math.PI * 3 - ri));
          ctx.beginPath();
          ctx.arc(cx - wordW * 0.15, cy, rad, 0, Math.PI * 2);
          ctx.strokeStyle = accent;
          ctx.globalAlpha = 0.28 / ri;
          ctx.lineWidth = Math.max(2, 3 * scale);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = theme.lightInk;
        ctx.fillText(word, cx, cy);

        // Live 28-bar vertical spectrum strip
        const bars = 28;
        const specW = Math.min(width * 0.7, wordW * 1.15);
        const stepW = specW / bars;
        const specY = cy + wordSize * 0.85;
        ctx.fillStyle = accent;
        for (let bi = 0; bi < bars; bi++) {
          const bh =
            (10 + Math.abs(Math.sin(bi * 0.65 + wp * Math.PI * 6)) * 42 * (0.5 + 0.5 * Math.cos(bi * 0.3))) *
            scale;
          const bx = cx - specW / 2 + bi * stepW;
          ctx.fillRect(bx, specY - bh / 2, Math.max(3, stepW * 0.45), bh);
        }
        break;
      }

      case 'ship':
      default: {
        const pop = easeOutBack(clamp01(wp / 0.55));
        ctx.fillStyle = theme.lightInk;
        ctx.fillText(word, cx, cy);
        ctx.beginPath();
        ctx.arc(cx, cy - wordSize * 0.68, 22 * scale * pop, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy - wordSize * 0.68, 50 * scale * pop, 0, Math.PI * 2);
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = Math.max(2, 3 * scale);
        ctx.stroke();
        break;
      }
    }

    ctx.restore();
    ctx.restore();
    return;
  }

  // =========================================================================
  // ACT 4: Cascading Stage Ticker
  // =========================================================================
  if (t < t4End) {
    const p = clamp01((t - t3End) / act4Dur);
    ctx.fillStyle = theme.darkBg;
    ctx.fillRect(0, 0, width, height);

    const padX = width * 0.09;
    ctx.textAlign = 'left';

    ctx.fillStyle = theme.darkMuted;
    ctx.font = `500 ${Math.round(23 * scale)}px "Martian Mono", monospace`;
    ctx.fillText(config.stagesKicker.toUpperCase(), padX, height * 0.14);

    ctx.fillStyle = theme.darkInk;
    const headSize = fitBoldTextSize(ctx, config.stagesHeading, 'Space Grotesk', width * 0.8, 76 * scale, 36 * scale);
    ctx.font = `700 ${headSize}px "Space Grotesk", sans-serif`;
    ctx.fillText(config.stagesHeading, padX, height * 0.21);

    const stages = config.stages.length > 0 ? config.stages : ['Idea', 'Code', 'Ship'];
    const activeFloat = p * stages.length;
    const activeIdx = Math.min(stages.length - 1, Math.floor(activeFloat));
    const localStageP = clamp01(activeFloat - activeIdx);

    const anchorY = height * 0.84;
    const rowGap = 72 * scale;
    const activeSize = Math.round(92 * scale);

    for (let i = 0; i <= activeIdx; i++) {
      const dist = activeIdx - i;
      const isCurrent = dist === 0;
      const pop = isCurrent ? easeOutCubic(clamp01(localStageP / 0.35)) : 1;
      const y = anchorY - dist * rowGap - (isCurrent ? (1 - pop) * 24 * scale : 0);
      if (y < height * 0.3) continue;

      ctx.save();
      ctx.globalAlpha = isCurrent ? 1 : Math.max(0.14, 0.42 - dist * 0.09);
      const label = `${stages[i]}.`;
      const fSize = isCurrent
        ? fitBoldTextSize(ctx, label, 'Space Grotesk', width * 0.72, activeSize, 42 * scale)
        : Math.round(52 * scale);
      ctx.font = `700 ${fSize}px "Space Grotesk", sans-serif`;
      ctx.fillStyle = isCurrent ? theme.darkInk : theme.darkMuted;
      ctx.fillText(label, padX, y);

      if (isCurrent) {
        const w = ctx.measureText(label).width;
        const dotX = padX + w + 24 * scale;
        const dotY = y - 14 * scale;
        // Vertical trail of fading dots + solid bottom dot
        for (let ti = 3; ti >= 0; ti--) {
          ctx.save();
          ctx.globalAlpha = ti === 0 ? 1 : 0.28 - ti * 0.06;
          ctx.beginPath();
          ctx.arc(dotX, dotY - ti * 34 * scale * pop, (20 - ti * 2.5) * scale, 0, Math.PI * 2);
          ctx.fillStyle = accent;
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  // =========================================================================
  // ACT 5: Tilted Bento Card Wall + Rapid Odometer Counter
  // =========================================================================
  if (t < t5End) {
    const p = clamp01((t - t4End) / act5Dur);
    ctx.fillStyle = theme.darkBg;
    ctx.fillRect(0, 0, width, height);

    const cols = 5;
    const rows = 5;
    const tileW = width * 0.25;
    const tileH = tileW * 1.18;
    const gap = width * 0.022;
    const revealWall = easeOutCubic(clamp01((p - 0.24) / 0.38));

    // Tilted -14deg bento collage moving gently diagonally
    ctx.save();
    ctx.translate(width * 0.5, height * 0.46);
    ctx.rotate((-14 * Math.PI) / 180);
    ctx.translate(-p * width * 0.08, -p * height * 0.05);

    const totalGridW = cols * tileW + (cols - 1) * gap;
    const totalGridH = rows * tileH + (rows - 1) * gap;
    const startX = -totalGridW / 2;
    const startY = -totalGridH / 2;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const x = startX + c * (tileW + gap);
        const y = startY + r * (tileH + gap);

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(x, y, tileW, tileH, 20 * scale);
        ctx.clip();

        ctx.fillStyle = '#1B1B1F';
        ctx.fillRect(x, y, tileW, tileH);

        if (cardTiles.length > 0 && revealWall > 0.01) {
          const tileCanvas = cardTiles[idx % cardTiles.length];
          const delay = ((Math.abs(r - 2) + Math.abs(c - 2)) * 0.07);
          const localA = clamp01((revealWall - delay) * 1.45);
          if (localA > 0) {
            ctx.globalAlpha = localA * 0.92;
            ctx.drawImage(tileCanvas, x, y, tileW, tileH);
          }
        }
        ctx.restore();
      }
    }
    ctx.restore();

    // Central Odometer Counter Card (0 -> target count)
    const countP = easeOutCubic(clamp01(p / 0.38));
    const curCount = Math.round(config.wallTargetCount * countP);
    const pillFadeOut = p > 0.62 ? 1 - easeOutCubic(clamp01((p - 0.62) / 0.22)) : 1;

    if (pillFadeOut > 0.02) {
      const boxW = width * 0.34;
      const boxH = boxW * 0.72;
      const bx = width / 2 - boxW / 2;
      const by = height * 0.44 - boxH / 2;

      ctx.save();
      ctx.globalAlpha = pillFadeOut;
      ctx.fillStyle = '#141417';
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = Math.max(2, 2.5 * scale);
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 26 * scale);
      ctx.fill();
      ctx.stroke();

      const numStr = `${curCount}${countP >= 0.95 ? config.wallCountSuffix : ''}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 ${fitBoldTextSize(ctx, numStr, 'Space Grotesk', boxW * 0.78, 92 * scale, 42 * scale)}px "Space Grotesk", sans-serif`;
      ctx.fillText(numStr, width / 2, by + boxH * 0.44);

      ctx.fillStyle = '#A1A1AA';
      ctx.font = `600 ${Math.round(18 * scale)}px "Martian Mono", monospace`;
      ctx.fillText(config.wallCountLabel.toUpperCase(), width / 2, by + boxH * 0.74);

      if (countP >= 0.92) {
        ctx.beginPath();
        ctx.arc(bx + boxW - 22 * scale, by + 22 * scale, 10 * scale, 0, Math.PI * 2);
        ctx.fillStyle = accent;
        ctx.fill();
      }
      ctx.restore();
    }

    // Bottom dark gradient bar revealing closing summary headline
    const barFade = easeOutCubic(clamp01((p - 0.52) / 0.3));
    if (barFade > 0.01) {
      ctx.save();
      ctx.globalAlpha = barFade;
      const grad = ctx.createLinearGradient(0, height * 0.56, 0, height);
      grad.addColorStop(0, 'rgba(10,10,12,0)');
      grad.addColorStop(0.45, 'rgba(10,10,12,0.92)');
      grad.addColorStop(1, 'rgba(10,10,12,1)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, height * 0.56, width, height * 0.44);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#A1A1AA';
      ctx.font = `500 ${Math.round(21 * scale)}px "Martian Mono", monospace`;
      ctx.fillText(config.closingMeta, width / 2, height * 0.805);

      const clSize = fitBoldTextSize(ctx, config.closingLine, 'Space Grotesk', width * 0.84, 72 * scale, 34 * scale);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${clSize}px "Space Grotesk", sans-serif`;
      ctx.fillText(config.closingLine, width / 2, height * 0.885);

      const cw = ctx.measureText(config.closingLine).width;
      ctx.beginPath();
      ctx.arc(width / 2 + cw / 2 + 20 * scale, height * 0.885 - 12 * scale, 11 * scale, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  // =========================================================================
  // ACT 6: Editorial Portrait Vignette + Bold Display Name + URL Outro
  // =========================================================================
  const p = clamp01((t - t5End) / act6Dur);
  ctx.fillStyle = theme.darkBg;
  ctx.fillRect(0, 0, width, height);

  // Portrait background with subtle scale settle (1.06 -> 1.0)
  const img = config.portraitUrl ? cache.images.get(config.portraitUrl) : undefined;
  const zoomOut = 1.06 - easeOutCubic(clamp01(p / 0.7)) * 0.06;
  const imgAlpha = easeOutCubic(clamp01(p / 0.25));

  ctx.save();
  ctx.globalAlpha = imgAlpha;
  if (img && (img instanceof HTMLImageElement ? img.naturalWidth > 0 : img.width > 0)) {
    const iw = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
    const ih = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
    const coverScale = Math.max(width / iw, (height * 0.84) / ih) * zoomOut;
    const dw = iw * coverScale;
    const dh = ih * coverScale;
    const dx = (width - dw) / 2;
    const dy = -dh * 0.04;
    ctx.drawImage(img, dx, dy, dw, dh);
  } else {
    // High-contrast editorial monogram backdrop if no photo is supplied
    const grad = ctx.createRadialGradient(width * 0.5, height * 0.35, 20, width * 0.5, height * 0.35, width * 0.65);
    grad.addColorStop(0, accent);
    grad.addColorStop(1, theme.darkBg);
    ctx.globalAlpha = imgAlpha * 0.35;
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = imgAlpha * 0.14;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${Math.round(Math.min(width, height) * 0.55)}px "Space Grotesk", sans-serif`;
    ctx.fillText((config.displayName[0] || 'M').toUpperCase(), width / 2, height * 0.34);
  }
  ctx.restore();

  // Deep editorial dark vignette from lower half up
  const vig = ctx.createLinearGradient(0, height * 0.36, 0, height);
  vig.addColorStop(0, 'rgba(11,11,13,0)');
  vig.addColorStop(0.35, 'rgba(11,11,13,0.72)');
  vig.addColorStop(0.62, 'rgba(11,11,13,0.97)');
  vig.addColorStop(1, '#0B0B0D');
  ctx.fillStyle = vig;
  ctx.fillRect(0, height * 0.34, width, height * 0.66);

  const padX = width * 0.085;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Split displayName across up to 2 bold lines when multi-word
  const nameWords = config.displayName.trim().split(/\s+/);
  const nameLines =
    nameWords.length >= 2 && config.displayName.length > 11
      ? [nameWords.slice(0, Math.ceil(nameWords.length / 2)).join(' '), nameWords.slice(Math.ceil(nameWords.length / 2)).join(' ')]
      : [config.displayName];

  const nameP = easeOutCubic(clamp01((p - 0.12) / 0.28));
  const longestLine = nameLines.reduce((a, b) => (a.length >= b.length ? a : b), '');
  const nameSize = fitBoldTextSize(ctx, longestLine, 'Space Grotesk', width * 0.72, 114 * scale, 48 * scale);

  ctx.save();
  ctx.globalAlpha = nameP;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 ${nameSize}px "Space Grotesk", sans-serif`;
  const firstLineY = nameLines.length === 2 ? height * 0.625 : height * 0.705;
  const lineH = nameSize * 0.96;

  nameLines.forEach((ln, li) => {
    ctx.fillText(ln, padX, firstLineY + li * lineH + (1 - nameP) * 20 * scale);
  });

  // Signature accent period dropping next to final line
  const lastLine = nameLines[nameLines.length - 1];
  const lastLineW = ctx.measureText(lastLine).width;
  const dotP = easeOutBack(clamp01((p - 0.28) / 0.25));
  if (dotP > 0.01) {
    const dotY = firstLineY + (nameLines.length - 1) * lineH - nameSize * 0.14;
    ctx.beginPath();
    ctx.arc(padX + lastLineW + 24 * scale, dotY, Math.max(12 * scale, nameSize * 0.145) * dotP, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
  }
  ctx.restore();

  // Staggered footer metadata lines
  const subP = easeOutCubic(clamp01((p - 0.34) / 0.28));
  ctx.save();
  ctx.globalAlpha = subP;
  ctx.fillStyle = '#D4D4D8';
  ctx.font = `500 ${Math.round(28 * scale)}px "Space Grotesk", sans-serif`;
  ctx.fillText(config.roleLine, padX, height * 0.785);

  ctx.fillStyle = '#8A8A94';
  ctx.font = `500 ${Math.round(22 * scale)}px "Martian Mono", monospace`;
  ctx.fillText(config.closingMeta, padX, height * 0.825);
  ctx.restore();

  const ctaP = easeOutCubic(clamp01((p - 0.48) / 0.26));
  ctx.save();
  ctx.globalAlpha = ctaP;
  ctx.fillStyle = '#FFFFFF';
  const ctaSize = fitBoldTextSize(ctx, config.closingLine, 'Space Grotesk', width * 0.82, 50 * scale, 26 * scale);
  ctx.font = `700 ${ctaSize}px "Space Grotesk", sans-serif`;
  ctx.fillText(config.closingLine, padX, height * 0.885);

  ctx.fillStyle = accent;
  ctx.font = `600 ${Math.round(26 * scale)}px "Martian Mono", monospace`;
  ctx.fillText(config.outroUrl, padX, height * 0.925);
  ctx.restore();

  ctx.restore();
}
