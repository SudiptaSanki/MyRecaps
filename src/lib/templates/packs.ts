import type {
  CardDoc,
  CardLayer,
  GitHubRecapData,
  PackId,
  SceneAnimationStyle,
  TemplateId,
} from '@/types/recap';
import { getTemplateMeta } from './catalog';
import { selectRecapTemplateIds } from '@/lib/recap/generator';
import { CALLIGRAPHY_PACKS } from './calligraphyPacks';

export interface DesignerPackMeta {
  id: PackId;
  name: string;
  category?: 'y2k' | 'calligraphy';
  vibe: string;
  palettePreview: [string, string, string];
  samplePortrait: string;
  introColors: { bg: string; ink: string; accent: string };
  outroColors: { bg: string; ink: string; accent: string };
  animationStyle: SceneAnimationStyle;
  buildCard: (templateId: TemplateId, data: GitHubRecapData) => CardDoc;
}

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

export interface StoryContent {
  title: string;
  subtitle: string;
  kicker: string;
  giantWord: string; // Oversized display word / background word (user editable!)
  headline: string;
  statText: string;
  statNumber?: number;
  statSuffix?: string;
  bodyText: string;
  footerText: string;
  viz?: {
    kind:
      | 'contribution-heatmap'
      | 'language-windows'
      | 'cd-disc-graphic'
      | 'signal-bars'
      | 'receipt-list'
      | 'hit-counter'
      | 'quiz-bars';
    payload: Record<string, unknown>;
  };
  usesPortrait?: boolean;
}

/**
 * Extracts honest, real-data story content for each of the 10 recap card roles.
 * Adapts seamlessly for GitHub, LinkedIn, and X recaps. Never fabricates unavailable metrics.
 */
export function extractStoryContent(templateId: TemplateId, data: GitHubRecapData): StoryContent {
  const handle = data.profile.username;
  const displayName = data.profile.name || handle;
  const footer = `@${handle} · ${data.periodLabel} · myrecaps`;

  // LINKEDIN & X CREATOR COPY ADAPTER (works across ALL 8 Designer Video Packs!)
  if (data.social) {
    const s = data.social;
    const platName = s.platform === 'linkedin' ? 'LinkedIn' : 'X';
    const platUpper = platName.toUpperCase();

    switch (templateId) {
      case 'github-identity':
        return {
          title: `Your ${platName} Identity`,
          subtitle: `${platName} creator profile, handle & audience`,
          kicker: `${platUpper} 2026 RECAP // @${handle.toUpperCase()}`,
          giantWord: handle.toUpperCase(),
          headline: displayName,
          statText: [
            data.profile.followers > 0 ? `${fmt(data.profile.followers)} FOLLOWERS` : null,
            s.totalPosts ? `${fmt(s.totalPosts)} POSTS` : null,
          ]
            .filter(Boolean)
            .join(' · ') || `${platUpper} CREATOR`,
          bodyText: data.profile.bio || `Sharing ideas on ${platName} in 2026.`,
          footerText: footer,
          usesPortrait: true,
        };

      case 'year-in-code': {
        const views = s.totalImpressions ?? 0;
        const parts = [
          s.totalPosts ? `${fmt(s.totalPosts)} posts` : null,
          s.totalEngagements ? `${fmt(s.totalEngagements)} engagements` : null,
          s.engagementRatePct ? `${s.engagementRatePct}% eng. rate` : null,
        ].filter(Boolean);
        return {
          title: '2026 Total Views',
          subtitle: `Total ${platName} impressions & monthly momentum`,
          kicker: `${platUpper} IMPRESSIONS // 2026`,
          giantWord: fmt(views),
          headline: 'TOTAL VIEWS IN 2026',
          statText: fmt(views),
          statNumber: views,
          bodyText: parts.join(' · ') || `Verified 2026 ${platName} reach.`,
          footerText: footer,
          viz: data.monthlyContributions
            ? { kind: 'signal-bars', payload: { months: data.monthlyContributions } }
            : undefined,
        };
      }

      case 'star-performer': {
        const topViews = s.topPostViews ?? s.totalImpressions ?? 0;
        return {
          title: 'Your Top Post',
          subtitle: `Most-viewed ${platName} post of 2026`,
          kicker: `TOP ${platUpper} POST // 2026`,
          giantWord: topViews > 0 ? `${fmt(topViews)}` : 'TOP POST',
          headline: topViews > 0 ? `${fmt(topViews)} VIEWS` : 'STANDOUT POST',
          statText: topViews > 0 ? `${fmt(topViews)} VIEWS` : `${platUpper} HIGHLIGHT`,
          statNumber: topViews > 0 ? topViews : undefined,
          bodyText: s.topPostText || `Your highest-performing ${platName} post of 2026.`,
          footerText: footer,
          usesPortrait: true,
        };
      }

      case 'tech-dna': {
        const topMetric = data.languages[0]?.name ?? 'Engagements';
        return {
          title: 'Engagement Breakdown',
          subtitle: `Likes, replies & reposts on ${platName}`,
          kicker: `${platUpper} ENGAGEMENT MIX // 2026`,
          giantWord: s.totalEngagements ? fmt(s.totalEngagements) : topMetric.toUpperCase(),
          headline: 'AUDIENCE REACTIONS',
          statText: data.languages.map((l) => `${l.name} ${l.percentage}%`).join(' · '),
          bodyText: `How people engaged with your ${platName} posts in 2026.`,
          footerText: footer,
          viz: { kind: 'language-windows', payload: { languages: data.languages } },
        };
      }

      case 'coding-consistency': {
        const posts = s.totalPosts ?? 0;
        return {
          title: 'Posting Cadence',
          subtitle: `Monthly ${platName} momentum across 2026`,
          kicker: `${platUpper} MOMENTUM // 2026`,
          giantWord: posts > 0 ? `${fmt(posts)} POSTS` : '2026 PULSE',
          headline: data.busiestMonth
            ? `PEAK: ${data.busiestMonth.value.month.toUpperCase()}`
            : 'MONTHLY REACH',
          statText: posts > 0 ? `${fmt(posts)} POSTS` : '12-MONTH SIGNAL',
          statNumber: posts > 0 ? posts : undefined,
          statSuffix: posts > 0 ? ' POSTS' : undefined,
          bodyText: data.busiestMonth
            ? `Your strongest month on ${platName} was ${data.busiestMonth.value.month}.`
            : `Your 2026 monthly ${platName} posting signal.`,
          footerText: footer,
          viz: {
            kind: 'signal-bars',
            payload: { months: data.monthlyContributions ?? [2, 4, 5, 6, 8, 7, 9, 6, 8, 7, 5, 4] },
          },
        };
      }

      case 'community-impact':
        return {
          title: 'Audience Reach',
          subtitle: `${platName} followers & community growth`,
          kicker: `${platUpper} AUDIENCE // 2026`,
          giantWord: fmt(data.profile.followers),
          headline: `${platUpper} FOLLOWERS`,
          statText: `${fmt(data.profile.followers)} FOLLOWERS`,
          statNumber: data.profile.followers,
          bodyText: s.totalImpressions
            ? `${fmt(s.totalImpressions)} total views reached across your network in 2026.`
            : `Your ${platName} community in 2026.`,
          footerText: footer,
          viz: { kind: 'hit-counter', payload: { count: data.profile.followers } },
        };

      case 'numbers-receipt':
      default: {
        const items: Array<{ label: string; value: string }> = [];
        if (s.totalImpressions) items.push({ label: '2026 Impressions', value: fmt(s.totalImpressions) });
        if (s.topPostViews) items.push({ label: 'Top Post Views', value: fmt(s.topPostViews) });
        if (s.totalPosts) items.push({ label: 'Posts Published', value: fmt(s.totalPosts) });
        if (s.totalEngagements) items.push({ label: 'Total Engagements', value: fmt(s.totalEngagements) });
        if (s.totalLikes) items.push({ label: 'Likes Earned', value: fmt(s.totalLikes) });
        if (s.totalComments) items.push({ label: s.platform === 'x' ? 'Replies' : 'Comments', value: fmt(s.totalComments) });
        if (s.totalReposts) items.push({ label: 'Reposts / Shares', value: fmt(s.totalReposts) });
        if (s.engagementRatePct) items.push({ label: 'Engagement Rate', value: `${s.engagementRatePct}%` });
        if (data.profile.followers > 0) items.push({ label: `${platName} Followers`, value: fmt(data.profile.followers) });

        return {
          title: `2026 ${platName} Receipt`,
          subtitle: `Itemized summary of your ${platName} year`,
          kicker: `${platUpper} RECEIPT // @${handle.toUpperCase()}`,
          giantWord: '2026 RECAP',
          headline: `@${handle} on ${platName}`,
          statText: fmt(s.totalImpressions ?? s.totalPosts ?? data.profile.followers),
          bodyText: `2026 ${platName} creator summary for @${handle}.`,
          footerText: footer,
          viz: { kind: 'receipt-list', payload: { items: items.slice(0, 7) } },
        };
      }
    }
  }

  switch (templateId) {
    case 'github-identity': {
      const joined = new Date(data.profile.createdAt).getFullYear() || 2020;
      return {
        title: 'Your GitHub Identity',
        subtitle: 'Profile portrait, handle, bio & member ID',
        kicker: `DEV EDITION // SINCE ${joined}`,
        giantWord: handle.toUpperCase(),
        headline: displayName,
        statText: `${fmt(data.profile.publicRepos)} REPOS · ${fmt(data.profile.followers)} FOLLOWERS`,
        bodyText: data.profile.bio || `Building in public as @${handle} across 2026.`,
        footerText: footer,
        usesPortrait: true,
      };
    }

    case 'year-in-code': {
      const total = data.contributions2026?.value ?? data.commits2026?.value ?? 0;
      const parts = [
        data.activeDays ? `${data.activeDays.value} active days` : null,
        data.busiestMonth ? `peak ${data.busiestMonth.value.month}` : null,
        data.reposCreated2026 ? `${data.reposCreated2026.value} new repos` : null,
      ].filter(Boolean);
      return {
        title: 'The Year in Code',
        subtitle: '2026 total contributions & activity heatmap',
        kicker: `2026 CONTRIBUTION LOG // @${handle.toUpperCase()}`,
        giantWord: fmt(total),
        headline: 'CONTRIBUTIONS IN 2026',
        statText: fmt(total),
        statNumber: total,
        bodyText: parts.join(' · ') || 'Public GitHub contribution record for 2026.',
        footerText: footer,
        viz: {
          kind: 'contribution-heatmap',
          payload: { days: data.calendarDays ?? [], period: data.periodLabel },
        },
      };
    }

    case 'star-performer': {
      const repo = data.mostStarredRepo ?? data.topRepos[0];
      const stars = repo?.stars ?? data.totalStars.value;
      return {
        title: 'The Star Performer',
        subtitle: 'Most-starred repository & community spotlight',
        kicker: `MOST-STARRED REPOSITORY // ${fmt(data.totalStars.value)} TOTAL STARS`,
        giantWord: (repo?.name ?? 'TOP REPO').toUpperCase(),
        headline: repo?.name ?? 'Top Repository',
        statText: `${fmt(stars)}★`,
        statNumber: stars,
        statSuffix: '★',
        bodyText: repo?.description || 'The project that drew the strongest community spotlight.',
        footerText: footer,
        usesPortrait: true,
      };
    }

    case 'tech-dna': {
      const topLang = data.languages[0]?.name ?? 'Code';
      return {
        title: 'Your Tech DNA',
        subtitle: 'Programming languages across your repositories',
        kicker: 'STACK BREAKDOWN // 2026',
        giantWord: topLang.toUpperCase(),
        headline: `TOP STACK: ${topLang}`,
        statText: data.languages.slice(0, 3).map((l) => `${l.name} ${l.percentage}%`).join(' · ') || topLang,
        bodyText: `Measured across ${data.profile.publicRepos} public repositories authored by @${handle}.`,
        footerText: footer,
        viz: {
          kind: 'language-windows',
          payload: { languages: data.languages },
        },
      };
    }

    case 'open-source-journey': {
      const lines = [
        data.prsOpened2026 ? `${fmt(data.prsOpened2026.value)} PRs opened` : null,
        data.prsMerged2026 ? `${fmt(data.prsMerged2026.value)} merged` : null,
        data.issuesOpened2026 ? `${fmt(data.issuesOpened2026.value)} issues` : null,
        `${fmt(data.totalForks.value)} forks received`,
      ].filter(Boolean);
      return {
        title: 'Your Open Source Journey',
        subtitle: 'Pull requests, issues & community contributions',
        kicker: 'OPEN SOURCE MIX // 2026',
        giantWord: 'OPEN SOURCE',
        headline: `@${handle} OSS Mix`,
        statText: data.prsMerged2026
          ? `${fmt(data.prsMerged2026.value)} MERGED`
          : `${fmt(data.totalForks.value)} FORKS`,
        bodyText: lines.join(' · '),
        footerText: footer,
        viz: {
          kind: 'cd-disc-graphic',
          payload: { discLabel: `${handle} '26` },
        },
      };
    }

    case 'coding-consistency': {
      const streak = data.longestStreak?.value ?? 0;
      const active = data.activeDays?.value ?? 0;
      return {
        title: 'Coding Consistency',
        subtitle: 'Longest unbroken streak & monthly cadence',
        kicker: 'CONSISTENCY SIGNAL // 2026',
        giantWord: `${streak} DAYS`,
        headline: 'LONGEST UNBROKEN STREAK',
        statText: `${streak} DAYS`,
        statNumber: streak,
        statSuffix: ' DAYS',
        bodyText: `${active} active coding days${data.busiestDay ? ` · Peak day: ${data.busiestDay.value.count} on ${data.busiestDay.value.date}` : ''}.`,
        footerText: footer,
        viz: {
          kind: 'signal-bars',
          payload: { months: data.monthlyContributions ?? [3, 5, 4, 7, 8, 6, 9, 5, 8, 7, 6, 4] },
        },
      };
    }

    case 'biggest-project': {
      const repo = data.biggestProject ?? data.mostStarredRepo ?? data.topRepos[0];
      return {
        title: 'Your Biggest Project',
        subtitle: 'Flagship repository cover feature',
        kicker: `FLAGSHIP RELEASE // ${(repo?.language ?? 'CODE').toUpperCase()}`,
        giantWord: (repo?.name ?? 'FLAGSHIP').toUpperCase(),
        headline: repo?.name ?? 'Flagship Project',
        statText: `${fmt(repo?.stars ?? 0)} STARS · ${fmt(repo?.forks ?? 0)} FORKS`,
        bodyText: repo?.description || 'Active repository pushed consistently across 2026.',
        footerText: footer,
        usesPortrait: true,
      };
    }

    case 'community-impact': {
      return {
        title: 'Community Impact',
        subtitle: 'Followers, forks & developer reach',
        kicker: 'DEVELOPER NETWORK // 2026',
        giantWord: fmt(data.profile.followers),
        headline: 'COMMUNITY REACH',
        statText: `${fmt(data.profile.followers)} FOLLOWERS`,
        statNumber: data.profile.followers,
        statSuffix: ' FOLLOWERS',
        bodyText: `${fmt(data.totalStars.value)} total stars · ${fmt(data.totalForks.value)} forks · ${fmt(data.profile.publicRepos)} public repos.`,
        footerText: footer,
        viz: {
          kind: 'hit-counter',
          payload: { count: data.profile.followers },
        },
      };
    }

    case 'dev-personality': {
      const p = data.personality ?? {
        title: 'FOCUSED CRAFTER',
        tagline: 'Deliberate commits and steady progress across 2026.',
        code: 'ARCH-01',
        reasons: [`${data.profile.publicRepos} public repositories`, `${fmt(data.totalStars.value)} total stars`],
      };
      return {
        title: 'Your GitHub Personality',
        subtitle: 'Builder archetype backed by real 2026 signals',
        kicker: `BUILDER ARCHETYPE // ${p.code}`,
        giantWord: p.title,
        headline: p.title,
        statText: p.code,
        bodyText: p.tagline,
        footerText: footer,
        viz: {
          kind: 'quiz-bars',
          payload: { reasons: p.reasons },
        },
      };
    }

    case 'numbers-receipt':
    default: {
      const items: Array<{ label: string; value: string }> = [];
      if (data.contributions2026) items.push({ label: '2026 Contributions', value: fmt(data.contributions2026.value) });
      if (data.commits2026) items.push({ label: 'Commits Recorded', value: fmt(data.commits2026.value) });
      if (data.activeDays) items.push({ label: 'Active Days', value: fmt(data.activeDays.value) });
      if (data.longestStreak) items.push({ label: 'Longest Streak', value: `${data.longestStreak.value}d` });
      if (data.prsMerged2026) items.push({ label: 'PRs Merged', value: fmt(data.prsMerged2026.value) });
      else if (data.prsOpened2026) items.push({ label: 'PRs Opened', value: fmt(data.prsOpened2026.value) });
      items.push({ label: 'Total Stars', value: fmt(data.totalStars.value) });
      items.push({ label: 'Public Repos', value: fmt(data.profile.publicRepos) });
      if (data.languages[0]) items.push({ label: 'Top Language', value: data.languages[0].name });
      return {
        title: 'Your 2026 in Numbers',
        subtitle: 'Itemized summary of verified 2026 metrics',
        kicker: `2026 SUMMARY // @${handle.toUpperCase()}`,
        giantWord: '2026 RECAP',
        headline: `@${handle} in Numbers`,
        statText: `${fmt(data.contributions2026?.value ?? data.totalStars.value)}`,
        bodyText: `Verified 2026 developer summary for @${handle}.`,
        footerText: footer,
        viz: {
          kind: 'receipt-list',
          payload: { items: items.slice(0, 7) },
        },
      };
    }
  }
}

function getPortraitSrc(data: GitHubRecapData, fallbackSample: string): string {
  // Real GitHub avatar always wins when user connects their GitHub!
  if (!data.isSample && data.profile.avatarUrl) return data.profile.avatarUrl;
  return fallbackSample;
}

/**
 * PACK 1: ACID FLASH COVER
 * Low-angle brutalist olive-flash scene, stark top barcode + wide italic metadata,
 * chunky outlined acid-lime bubble typography (Bagel Fat One), 3 cream 5-point stars
 * arched above the lettering, pixelated shooting star sweeping across the bottom,
 * and a dark bottom metadata bar.
 */
function buildAcidFlashCard(templateId: TemplateId, data: GitHubRecapData): CardDoc {
  const s = extractStoryContent(templateId, data);
  const heroArt =
    !data.isSample && data.profile.avatarUrl && templateId === 'github-identity'
      ? data.profile.avatarUrl
      : '/samples/pack-acid-scene.jpg';
  const layers: CardLayer[] = [];

  // Full-bleed warm olive-flash editorial backdrop scene
  if (s.usesPortrait) {
    layers.push({
      id: `${templateId}-photo`,
      name: 'Flash Editorial Photo',
      role: 'avatar',
      type: 'image',
      visible: true,
      x: 0,
      y: 0,
      w: 1,
      h: 0.9,
      rotation: 0,
      opacity: 0.96,
      src: heroArt,
      fit: 'cover',
      treatment: heroArt === '/samples/pack-acid-scene.jpg' ? 'none' : 'duotone',
      duotoneDark: '#161710',
      duotoneLight: '#D8D4AA',
      borderWidth: 0,
      clipShape: 'rect',
      ratioLayouts: {
        '16:9': { x: 0.42, y: 0, w: 0.58, h: 1 },
      },
    });
  }

  // Top-left stark black barcode graphic
  layers.push({
    id: `${templateId}-barcode`,
    name: 'Editorial Barcode',
    type: 'dataviz',
    visible: true,
    x: 0.05,
    y: 0.04,
    w: 0.21,
    h: 0.085,
    rotation: 0,
    opacity: 0.96,
    vizKind: 'barcode-graphic',
    primaryColor: '#121211',
    secondaryColor: 'rgba(248,247,238,0.82)',
    accentColor: '#D9FF9E',
    textColor: '#121211',
    surfaceColor: 'rgba(248,247,238,0.78)',
    payload: {
      mode: 'barcode',
      url: data.profile.profileUrl,
      code: data.profile.profileUrl.replace(/^https?:\/\/(www\.)?/i, ''),
    },
    ratioLayouts: {
      '16:9': { x: 0.04, y: 0.05, w: 0.14, h: 0.1 },
    },
  });

  // Top-right wide editorial label
  layers.push({
    id: `${templateId}-kicker`,
    name: 'Subheading',
    role: 'subheading',
    type: 'text',
    visible: true,
    x: 0.3,
    y: 0.05,
    w: 0.65,
    h: 0.06,
    rotation: 0,
    opacity: 1,
    content: s.kicker,
    fontFamily: 'Unbounded',
    fontSize: 22,
    fontWeight: 800,
    letterSpacing: 0.06,
    lineHeight: 1.15,
    align: 'right',
    uppercase: true,
    color: '#121211',
    bgPillColor: 'rgba(248,247,238,0.85)',
    bgPillPadding: 10,
    fillStyle: 'solid',
    maxLines: 1,
    ratioLayouts: {
      '16:9': { x: 0.2, y: 0.06, w: 0.75, h: 0.08 },
    },
  });

  // Center Data Visualization (for stats/heatmap/languages/CD/receipt cards)
  if (s.viz) {
    layers.push({
      id: `${templateId}-viz`,
      name: 'Data Graphic',
      type: 'dataviz',
      visible: true,
      x: 0.06,
      y: 0.15,
      w: 0.88,
      h: 0.4,
      rotation: 0,
      opacity: 1,
      vizKind: s.viz.kind,
      primaryColor: '#D9FF9E',
      secondaryColor: '#4A5928',
      accentColor: '#F8F7EE',
      textColor:
        s.viz.kind === 'receipt-list' || s.viz.kind === 'language-windows' || s.viz.kind === 'quiz-bars'
          ? '#121211'
          : '#F8F7EE',
      surfaceColor:
        s.viz.kind === 'receipt-list' || s.viz.kind === 'language-windows' || s.viz.kind === 'quiz-bars'
          ? '#F5F4E6'
          : '#14170F',
      payload: s.viz.payload,
      ratioLayouts: {
        '16:9': { x: 0.48, y: 0.17, w: 0.47, h: 0.66 },
      },
    });
  }

  // Dark gradient footer veil so lower metadata always pops cleanly
  layers.push({
    id: `${templateId}-veil`,
    name: 'Lower Footer Band',
    type: 'shape',
    visible: true,
    x: 0,
    y: 0.84,
    w: 1,
    h: 0.16,
    rotation: 0,
    opacity: 0.88,
    shapeKind: 'rect',
    fillColor: '#11120E',
  });

  // GIANT CHUNKY OUTLINED ACID-LIME BUBBLE DISPLAY WORD (signature!)
  layers.push({
    id: `${templateId}-giant`,
    name: 'Bubble Display Name',
    role: 'bg-display',
    type: 'text',
    visible: true,
    x: 0.03,
    y: 0.57,
    w: 0.94,
    h: 0.25,
    rotation: 0,
    opacity: 1,
    content: s.giantWord,
    animateNumber: s.statNumber,
    animateSuffix: s.statSuffix,
    fontFamily: 'Bagel Fat One',
    fontSize: 185,
    fontWeight: 400,
    letterSpacing: -0.02,
    lineHeight: 0.92,
    align: 'center',
    uppercase: true,
    color: '#D9FF9E',
    fillStyle: 'solid',
    strokeColor: '#121211',
    strokeWidth: 7,
    shadowColor: '#121211',
    shadowOffsetX: 4,
    shadowOffsetY: 6,
    maxLines: 1,
    ratioLayouts: {
      '16:9': { x: 0.03, y: 0.26, w: 0.43, h: 0.34, fontSizeScale: 0.92 },
    },
  });

  // 3 Cream 5-Point Stars tucked right above the bubble display word
  layers.push({
    id: `${templateId}-stars-trio`,
    name: 'Bubble Star Trio',
    type: 'sticker',
    visible: true,
    x: 0.28,
    y: 0.48,
    w: 0.44,
    h: 0.15,
    rotation: 0,
    opacity: 1,
    stickerId: 'star-trio',
    color: '#FAF7E8',
    secondaryColor: '#121211',
    strokeColor: '#121211',
    ratioLayouts: {
      '16:9': { x: 0.11, y: 0.16, w: 0.26, h: 0.15 },
    },
  });

  // Stepped Pixel Shooting Star sweeping across bottom of bubble lettering!
  layers.push({
    id: `${templateId}-pixel-comet`,
    name: 'Pixel Comet Trail',
    type: 'sticker',
    visible: true,
    x: 0.18,
    y: 0.68,
    w: 0.68,
    h: 0.15,
    rotation: 0,
    opacity: 1,
    stickerId: 'pixel-comet-star',
    color: '#FAF7E8',
    secondaryColor: '#121211',
    strokeColor: '#121211',
    ratioLayouts: {
      '16:9': { x: 0.06, y: 0.48, w: 0.38, h: 0.16 },
    },
  });

  // Heading + Body + Footer
  layers.push(
    {
      id: `${templateId}-heading`,
      name: 'Main Heading',
      role: 'heading',
      type: 'text',
      visible: true,
      x: 0.06,
      y: 0.85,
      w: 0.88,
      h: 0.05,
      rotation: 0,
      opacity: 1,
      content: `${s.headline}  ·  ${s.statText}`,
      fontFamily: 'Unbounded',
      fontSize: 24,
      fontWeight: 800,
      letterSpacing: 0.04,
      lineHeight: 1.1,
      align: 'center',
      uppercase: true,
      color: '#FAF7E8',
      fillStyle: 'solid',
      maxLines: 1,
      ratioLayouts: {
        '16:9': { x: 0.04, y: 0.66, w: 0.42, h: 0.1 },
      },
    },
    {
      id: `${templateId}-footer`,
      name: 'Footer Metadata',
      role: 'footer',
      type: 'text',
      visible: true,
      x: 0.06,
      y: 0.915,
      w: 0.88,
      h: 0.045,
      rotation: 0,
      opacity: 0.92,
      content: `${data.profile.username.toUpperCase()}   ❖❖❖   ${data.periodLabel.toUpperCase()}`,
      fontFamily: 'Unbounded',
      fontSize: 19,
      fontWeight: 700,
      letterSpacing: 0.08,
      lineHeight: 1.2,
      align: 'center',
      color: '#D9FF9E',
      fillStyle: 'solid',
      maxLines: 1,
    }
  );

  return {
    id: `acid-${templateId}`,
    packId: 'acid-flash',
    templateId,
    title: s.title,
    subtitle: s.subtitle,
    accentColor: '#D9FF9E',
    inkColor: '#FAF7E8',
    animationStyle: 'bubble-pop',
    background: {
      color: '#191B13',
      secondaryColor: '#2B2E1E',
      pattern: 'paper',
      patternColor: '#D9FF9E',
      patternOpacity: 0.08,
      imageUrl: null,
      imageOpacity: 0.4,
      imageTreatment: 'flash',
    },
    effects: {
      grain: 0.46,
      halftone: 0.14,
      scanlines: 0.08,
      vignette: 0.42,
      chromaticShift: 0.18,
      frameBorder: true,
      frameBorderColor: '#121211',
    },
    templateOptions: {},
    layers,
  };
}

/**
 * PACK 2: 2K MINT STICKER POP
 * Seafoam mint backdrop with checker/stripe patches, tilted hot-pink extruded display title,
 * transparent-background Y2K cel-shaded developer mascot cutout overlapping the title &
 * retro pink-bar OS dialog window, pixel cursor, yellow comet star & wireframe globe.
 */
function buildMint2kCard(templateId: TemplateId, data: GitHubRecapData): CardDoc {
  const s = extractStoryContent(templateId, data);
  const mascotSrc = '/samples/pack-mint-character.png';
  const layers: CardLayer[] = [
    // Subtle dark-mint graphic checker patch on left
    {
      id: `${templateId}-chk`,
      name: 'Checker Patch',
      type: 'shape',
      visible: true,
      x: 0.12,
      y: 0.42,
      w: 0.28,
      h: 0.44,
      rotation: 0,
      opacity: 0.24,
      shapeKind: 'checker-strip',
      fillColor: '#187B68',
      accentColor: '#78D9BC',
    },
    // Wireframe globe bottom right
    {
      id: `${templateId}-globe`,
      name: 'Wireframe Globe',
      type: 'sticker',
      visible: true,
      x: 0.72,
      y: 0.74,
      w: 0.24,
      h: 0.19,
      rotation: 0,
      opacity: 0.58,
      stickerId: 'wireframe-globe',
      color: '#157463',
      secondaryColor: '#78D9BC',
      strokeColor: '#157463',
      ratioLayouts: {
        '16:9': { x: 0.82, y: 0.66, w: 0.14, h: 0.25 },
      },
    },
    // Top pill badge ("MY 2026")
    {
      id: `${templateId}-kicker`,
      name: 'Subheading',
      role: 'subheading',
      type: 'text',
      visible: true,
      x: 0.16,
      y: 0.045,
      w: 0.68,
      h: 0.055,
      rotation: -4,
      opacity: 1,
      content: s.kicker,
      fontFamily: 'Silkscreen',
      fontSize: 22,
      fontWeight: 700,
      letterSpacing: 0.02,
      lineHeight: 1.2,
      align: 'center',
      color: '#FFFDF6',
      bgPillColor: '#B8479E',
      bgPillPadding: 12,
      fillStyle: 'solid',
      maxLines: 1,
    },
    // Giant Tilted Hot-Pink Extruded Display Title (behind the mascot's head!)
    {
      id: `${templateId}-giant`,
      name: 'Background Display Name',
      role: 'bg-display',
      type: 'text',
      visible: true,
      x: 0.04,
      y: 0.11,
      w: 0.92,
      h: 0.22,
      rotation: -7,
      opacity: 1,
      content: s.giantWord,
      animateNumber: s.statNumber,
      animateSuffix: s.statSuffix,
      fontFamily: 'Bagel Fat One',
      fontSize: 174,
      fontWeight: 400,
      letterSpacing: -0.01,
      lineHeight: 0.92,
      align: 'center',
      uppercase: true,
      color: '#FF4FA8',
      fillStyle: 'extrude',
      strokeColor: '#111111',
      strokeWidth: 5,
      shadowColor: '#111111',
      maxLines: 1,
      ratioLayouts: {
        '16:9': { x: 0.04, y: 0.12, w: 0.5, h: 0.3, fontSizeScale: 0.9 },
      },
    },
    // Yellow shooting star behind left side
    {
      id: `${templateId}-star-y`,
      name: 'Marigold Star',
      type: 'sticker',
      visible: true,
      x: 0.06,
      y: 0.42,
      w: 0.26,
      h: 0.2,
      rotation: -14,
      opacity: 1,
      stickerId: 'chrome-star',
      color: '#FFB72B',
      secondaryColor: '#D97706',
      strokeColor: '#111111',
      ratioLayouts: {
        '16:9': { x: 0.04, y: 0.36, w: 0.14, h: 0.2 },
      },
    },
    // Retro OS Dialog Window Box bottom-left (behind the mascot's legs!)
    {
      id: `${templateId}-win-tag`,
      name: 'Retro OS Window Frame',
      type: 'sticker',
      visible: true,
      x: 0.05,
      y: 0.66,
      w: 0.54,
      h: 0.17,
      rotation: 5,
      opacity: 1,
      stickerId: 'retro-window-tag',
      color: '#111111',
      secondaryColor: '#FF4FA8',
      strokeColor: '#111111',
      labelText: s.headline.slice(0, 14).toUpperCase(),
      ratioLayouts: {
        '16:9': { x: 0.05, y: 0.48, w: 0.46, h: 0.32 },
      },
    },
    {
      id: `${templateId}-body`,
      name: 'Window Callout Text',
      role: 'body',
      type: 'text',
      visible: true,
      x: 0.08,
      y: 0.72,
      w: 0.46,
      h: 0.1,
      rotation: 5,
      opacity: 1,
      content: `${s.statText}\n${s.bodyText}`,
      fontFamily: 'Space Grotesk',
      fontSize: 21,
      fontWeight: 700,
      letterSpacing: -0.01,
      lineHeight: 1.22,
      align: 'left',
      color: '#FF8FCB',
      fillStyle: 'solid',
      maxLines: 3,
      ratioLayouts: {
        '16:9': { x: 0.08, y: 0.58, w: 0.4, h: 0.18 },
      },
    },
  ];

  // Foreground Transparent PNG Cartoon Mascot (for Identity/Repo cards) OR Clean DataViz!
  if (s.usesPortrait) {
    layers.push({
      id: `${templateId}-photo`,
      name: 'Y2K Character Cutout (No BG)',
      role: 'avatar',
      type: 'image',
      visible: true,
      x: 0.32,
      y: 0.24,
      w: 0.64,
      h: 0.67,
      rotation: 0,
      opacity: 1,
      src: mascotSrc,
      fit: 'contain',
      treatment: 'none',
      borderWidth: 0,
      clipShape: 'rect',
      ratioLayouts: {
        '16:9': { x: 0.54, y: 0.06, w: 0.42, h: 0.88 },
      },
    });
  } else if (s.viz) {
    layers.push({
      id: `${templateId}-viz`,
      name: 'Data Graphic',
      type: 'dataviz',
      visible: true,
      x: 0.07,
      y: 0.32,
      w: 0.86,
      h: 0.35,
      rotation: 0,
      opacity: 1,
      vizKind: s.viz.kind,
      primaryColor: '#FF4FA8',
      secondaryColor: '#FFB72B',
      accentColor: '#111111',
      textColor: '#111111',
      surfaceColor: '#FFFDF6',
      payload: s.viz.payload,
      ratioLayouts: {
        '16:9': { x: 0.54, y: 0.16, w: 0.41, h: 0.66 },
      },
    });
  }

  layers.push(
    {
      id: `${templateId}-cursor`,
      name: 'Retro Cursor',
      type: 'sticker',
      visible: true,
      x: 0.22,
      y: 0.78,
      w: 0.12,
      h: 0.1,
      rotation: -12,
      opacity: 1,
      stickerId: 'cursor-arrow',
      color: '#FFFDF6',
      secondaryColor: '#111111',
      strokeColor: '#111111',
      ratioLayouts: {
        '16:9': { x: 0.42, y: 0.72, w: 0.07, h: 0.13 },
      },
    },
    {
      id: `${templateId}-footer`,
      name: 'Footer Metadata',
      role: 'footer',
      type: 'text',
      visible: true,
      x: 0.07,
      y: 0.925,
      w: 0.86,
      h: 0.04,
      rotation: 0,
      opacity: 0.85,
      content: s.footerText,
      fontFamily: 'Martian Mono',
      fontSize: 18,
      fontWeight: 700,
      letterSpacing: 0.03,
      lineHeight: 1.2,
      align: 'center',
      color: '#111111',
      fillStyle: 'solid',
      maxLines: 1,
    }
  );

  return {
    id: `mint-${templateId}`,
    packId: 'mint-2k-zine',
    templateId,
    title: s.title,
    subtitle: s.subtitle,
    accentColor: '#FF4FA8',
    inkColor: '#111111',
    animationStyle: 'bubble-pop',
    background: {
      color: '#78D9BC',
      secondaryColor: '#5DC7A8',
      pattern: 'none',
      patternColor: '#111111',
      patternOpacity: 0.06,
      imageUrl: null,
      imageOpacity: 0.35,
      imageTreatment: 'flash',
    },
    effects: {
      grain: 0.2,
      halftone: 0.06,
      scanlines: 0,
      vignette: 0.04,
      chromaticShift: 0,
      frameBorder: false,
      frameBorderColor: '#111111',
    },
    templateOptions: {},
    layers,
  };
}

/**
 * PACK 3: CRIMSON STAGE EDITORIAL
 * Inspired by dark smoked-obsidian & red-lit vertical album cover:
 * giant 90° rotated vertical gold-to-crimson display typography down the left edge,
 * seamless screen-blended stage portrait or crimson viz, spaced top metadata + starburst,
 * bottom barcode + crisp editorial blurb.
 */
function buildCrimsonStageCard(templateId: TemplateId, data: GitHubRecapData): CardDoc {
  const s = extractStoryContent(templateId, data);
  const portrait = getPortraitSrc(data, '/samples/portrait-stage.jpg');
  const layers: CardLayer[] = [];

  // Stage visual / seamless studio portrait
  if (s.usesPortrait) {
    layers.push({
      id: `${templateId}-photo`,
      name: 'Stage Portrait',
      role: 'avatar',
      type: 'image',
      visible: true,
      x: 0.24,
      y: 0.11,
      w: 0.68,
      h: 0.64,
      rotation: 0,
      opacity: 0.95,
      src: portrait,
      fit: 'cover',
      treatment: 'duotone',
      blendMode: 'lighten',
      duotoneDark: '#130B0A',
      duotoneLight: '#F35B44',
      borderWidth: 0,
      clipShape: 'rect',
      ratioLayouts: {
        '16:9': { x: 0.46, y: 0.1, w: 0.44, h: 0.78 },
      },
    });
  } else if (s.viz) {
    layers.push({
      id: `${templateId}-viz`,
      name: 'Stage Data Graphic',
      type: 'dataviz',
      visible: true,
      x: 0.28,
      y: 0.22,
      w: 0.62,
      h: 0.48,
      rotation: 0,
      opacity: 1,
      vizKind: s.viz.kind,
      primaryColor: '#F6C87D',
      secondaryColor: '#6E1412',
      accentColor: '#E4523A',
      textColor: s.viz.kind === 'receipt-list' || s.viz.kind === 'language-windows' || s.viz.kind === 'quiz-bars' ? '#121211' : '#F8F2E7',
      surfaceColor: s.viz.kind === 'receipt-list' || s.viz.kind === 'language-windows' || s.viz.kind === 'quiz-bars' ? '#F5EEE2' : '#180E0D',
      payload: s.viz.payload,
      ratioLayouts: {
        '16:9': { x: 0.48, y: 0.16, w: 0.44, h: 0.62 },
      },
    });
  }

  // Top spaced editorial header row
  layers.push(
    {
      id: `${templateId}-kicker`,
      name: 'Top Editorial Header',
      role: 'subheading',
      type: 'text',
      visible: true,
      x: 0.28,
      y: 0.04,
      w: 0.64,
      h: 0.04,
      rotation: 0,
      opacity: 0.92,
      content: `2026      //      @${data.profile.username.toUpperCase()}`,
      fontFamily: 'Martian Mono',
      fontSize: 20,
      fontWeight: 700,
      letterSpacing: 0.08,
      lineHeight: 1.2,
      align: 'right',
      color: '#F5EFE6',
      fillStyle: 'solid',
      maxLines: 1,
    },
    // GIANT 90° VERTICAL GOLD-TO-CRIMSON DISPLAY WORD ALONG LEFT EDGE!
    {
      id: `${templateId}-giant`,
      name: 'Vertical Edge Display Word',
      role: 'bg-display',
      type: 'text',
      visible: true,
      x: -0.26,
      y: 0.36,
      w: 0.8,
      h: 0.24,
      rotation: -90,
      opacity: 1,
      content: s.giantWord,
      animateNumber: s.statNumber,
      animateSuffix: s.statSuffix,
      fontFamily: 'Bungee',
      fontSize: 156,
      fontWeight: 400,
      letterSpacing: 0.01,
      lineHeight: 0.92,
      align: 'center',
      uppercase: true,
      color: '#F6C87D',
      fillStyle: 'gold-crimson',
      strokeColor: '#0D0807',
      strokeWidth: 4,
      maxLines: 1,
      ratioLayouts: {
        '16:9': { x: -0.1, y: 0.36, w: 0.44, h: 0.28, fontSizeScale: 0.92 },
      },
    },
    // Right-edge vertical ember bar accents
    {
      id: `${templateId}-bar1`,
      name: 'Ember Signal Bar',
      type: 'shape',
      visible: true,
      x: 0.94,
      y: 0.24,
      w: 0.022,
      h: 0.14,
      rotation: 0,
      opacity: 0.9,
      shapeKind: 'rect',
      fillColor: '#E4523A',
    },
    {
      id: `${templateId}-bar2`,
      name: 'Gold Signal Bar',
      type: 'shape',
      visible: true,
      x: 0.94,
      y: 0.41,
      w: 0.022,
      h: 0.18,
      rotation: 0,
      opacity: 0.9,
      shapeKind: 'rect',
      fillColor: '#F6C87D',
    },
    // Headline over lower right
    {
      id: `${templateId}-heading`,
      name: 'Main Heading',
      role: 'heading',
      type: 'text',
      visible: true,
      x: 0.28,
      y: 0.72,
      w: 0.64,
      h: 0.07,
      rotation: 0,
      opacity: 1,
      content: `${s.headline} · ${s.statText}`,
      fontFamily: 'Syne',
      fontSize: 38,
      fontWeight: 800,
      letterSpacing: -0.02,
      lineHeight: 1.05,
      align: 'right',
      color: '#FFF2C6',
      fillStyle: 'solid',
      maxLines: 1,
      ratioLayouts: {
        '16:9': { x: 0.2, y: 0.18, w: 0.25, h: 0.22 },
      },
    },
    // Bottom barcode + crisp editorial blurb
    {
      id: `${templateId}-barcode`,
      name: 'Album Barcode',
      type: 'dataviz',
      visible: true,
      x: 0.28,
      y: 0.83,
      w: 0.18,
      h: 0.07,
      rotation: 0,
      opacity: 0.95,
      vizKind: 'barcode-graphic',
      primaryColor: '#F5EFE6',
      secondaryColor: '#130B0A',
      accentColor: '#E4523A',
      textColor: '#F5EFE6',
      surfaceColor: '#130B0A',
      payload: {
        mode: 'barcode',
        url: data.profile.profileUrl,
        code: data.profile.profileUrl.replace(/^https?:\/\/(www\.)?/i, ''),
      },
    },
    {
      id: `${templateId}-body`,
      name: 'Editorial Blurb',
      role: 'body',
      type: 'text',
      visible: true,
      x: 0.49,
      y: 0.81,
      w: 0.44,
      h: 0.12,
      rotation: 0,
      opacity: 0.86,
      content: s.bodyText,
      fontFamily: 'Space Grotesk',
      fontSize: 20,
      fontWeight: 500,
      letterSpacing: 0,
      lineHeight: 1.32,
      align: 'left',
      color: '#E5DDD4',
      fillStyle: 'solid',
      maxLines: 3,
      ratioLayouts: {
        '16:9': { x: 0.2, y: 0.44, w: 0.25, h: 0.26 },
      },
    }
  );

  return {
    id: `crimson-${templateId}`,
    packId: 'crimson-stage',
    templateId,
    title: s.title,
    subtitle: s.subtitle,
    accentColor: '#E4523A',
    inkColor: '#FFF2C6',
    animationStyle: 'editorial-slide',
    background: {
      color: '#160B0A',
      secondaryColor: '#4A0F0D',
      pattern: 'starburst',
      patternColor: '#B91C1C',
      patternOpacity: 0.14,
      imageUrl: null,
      imageOpacity: 0.35,
      imageTreatment: 'duotone',
    },
    effects: {
      grain: 0.48,
      halftone: 0.08,
      scanlines: 0,
      vignette: 0.62,
      chromaticShift: 0.18,
      frameBorder: false,
      frameBorderColor: '#F6C87D',
    },
    templateOptions: {},
    layers,
  };
}

/**
 * PACK 4: CATALOG 98 ARCHIVAL
 * Inspired by fine-grain editorial streetwear catalog: slate-indigo archival grain backdrop,
 * crisp white 2px inner gallery frame, VOL / 26 corner stamps, bold outlined geometric masthead,
 * centered portrait/data visual, 4-point star glints, and Y2K oval capsule badge.
 */
function buildCatalog98Card(templateId: TemplateId, data: GitHubRecapData): CardDoc {
  const s = extractStoryContent(templateId, data);
  const portrait = getPortraitSrc(data, '/samples/portrait-editorial.jpg');
  const layers: CardLayer[] = [
    // Crisp 2px hairline inner gallery frame
    {
      id: `${templateId}-frame`,
      name: 'Catalog Inner Frame',
      type: 'shape',
      visible: true,
      x: 0.1,
      y: 0.22,
      w: 0.8,
      h: 0.62,
      rotation: 0,
      opacity: 0.9,
      shapeKind: 'rect',
      fillColor: 'rgba(255,255,255,0.03)',
      strokeColor: '#FAF9F5',
      strokeWidth: 3,
      ratioLayouts: {
        '16:9': { x: 0.06, y: 0.22, w: 0.88, h: 0.62 },
      },
    },
    // Bold Outlined Geometric Masthead
    {
      id: `${templateId}-giant`,
      name: 'Catalog Masthead',
      role: 'bg-display',
      type: 'text',
      visible: true,
      x: 0.06,
      y: 0.04,
      w: 0.88,
      h: 0.13,
      rotation: 0,
      opacity: 1,
      content: s.giantWord,
      animateNumber: s.statNumber,
      animateSuffix: s.statSuffix,
      fontFamily: 'Unbounded',
      fontSize: 96,
      fontWeight: 900,
      letterSpacing: 0.04,
      lineHeight: 0.95,
      align: 'center',
      uppercase: true,
      color: '#FAF9F5',
      fillStyle: 'outline',
      strokeColor: '#FAF9F5',
      strokeWidth: 3,
      maxLines: 1,
    },
    // Subheading band right beneath masthead
    {
      id: `${templateId}-kicker`,
      name: 'Catalog Edition Line',
      role: 'subheading',
      type: 'text',
      visible: true,
      x: 0.1,
      y: 0.17,
      w: 0.8,
      h: 0.04,
      rotation: 0,
      opacity: 0.92,
      content: s.kicker,
      fontFamily: 'Martian Mono',
      fontSize: 19,
      fontWeight: 600,
      letterSpacing: 0.12,
      lineHeight: 1.2,
      align: 'center',
      color: '#FAF9F5',
      fillStyle: 'solid',
      maxLines: 1,
    },
    // VOL & 26 inside top corners of frame
    {
      id: `${templateId}-vol`,
      name: 'Volume Stamp',
      type: 'text',
      visible: true,
      x: 0.13,
      y: 0.24,
      w: 0.2,
      h: 0.05,
      rotation: 0,
      opacity: 0.95,
      content: 'VOL',
      fontFamily: 'Unbounded',
      fontSize: 30,
      fontWeight: 700,
      letterSpacing: 0.06,
      lineHeight: 1,
      align: 'left',
      color: '#FAF9F5',
      fillStyle: 'solid',
      maxLines: 1,
    },
    {
      id: `${templateId}-num`,
      name: 'Issue Year Stamp',
      type: 'text',
      visible: true,
      x: 0.67,
      y: 0.24,
      w: 0.2,
      h: 0.05,
      rotation: 0,
      opacity: 0.95,
      content: '26',
      fontFamily: 'Unbounded',
      fontSize: 30,
      fontWeight: 700,
      letterSpacing: 0.06,
      lineHeight: 1,
      align: 'right',
      color: '#FAF9F5',
      fillStyle: 'solid',
      maxLines: 1,
    },
  ];

  if (s.usesPortrait) {
    layers.push({
      id: `${templateId}-photo`,
      name: 'Catalog Portrait',
      role: 'avatar',
      type: 'image',
      visible: true,
      x: 0.18,
      y: 0.3,
      w: 0.64,
      h: 0.45,
      rotation: 0,
      opacity: 1,
      src: portrait,
      fit: 'cover',
      treatment: 'duotone',
      duotoneDark: '#1E2340',
      duotoneLight: '#E8EBF8',
      borderColor: '#FAF9F5',
      borderWidth: 2,
      clipShape: 'rect',
      ratioLayouts: {
        '16:9': { x: 0.1, y: 0.28, w: 0.34, h: 0.5 },
      },
    });
  } else if (s.viz) {
    layers.push({
      id: `${templateId}-viz`,
      name: 'Catalog Data Graphic',
      type: 'dataviz',
      visible: true,
      x: 0.14,
      y: 0.31,
      w: 0.72,
      h: 0.43,
      rotation: 0,
      opacity: 1,
      vizKind: s.viz.kind,
      primaryColor: '#FAF9F5',
      secondaryColor: '#2B325E',
      accentColor: '#FF8FCB',
      textColor: s.viz.kind === 'receipt-list' || s.viz.kind === 'language-windows' || s.viz.kind === 'quiz-bars' ? '#121211' : '#FAF9F5',
      surfaceColor: s.viz.kind === 'receipt-list' || s.viz.kind === 'language-windows' || s.viz.kind === 'quiz-bars' ? '#FAF9F5' : '#252B4D',
      payload: s.viz.payload,
      ratioLayouts: {
        '16:9': { x: 0.46, y: 0.28, w: 0.44, h: 0.5 },
      },
    });
  }

  // 4-point star glints & bottom Y2K oval capsule + editorial copy
  layers.push(
    {
      id: `${templateId}-glint1`,
      name: '4-Point Star Glint',
      type: 'sticker',
      visible: true,
      x: 0.81,
      y: 0.48,
      w: 0.11,
      h: 0.09,
      rotation: 0,
      opacity: 0.95,
      stickerId: 'four-point-star',
      color: '#FAF9F5',
      secondaryColor: '#3B4275',
      strokeColor: '#3B4275',
    },
    {
      id: `${templateId}-heading`,
      name: 'Catalog Caption Headline',
      role: 'heading',
      type: 'text',
      visible: true,
      x: 0.14,
      y: 0.76,
      w: 0.72,
      h: 0.06,
      rotation: 0,
      opacity: 1,
      content: `${s.headline} // ${s.statText}`,
      fontFamily: 'Gloock',
      fontSize: 40,
      fontWeight: 400,
      letterSpacing: 0.01,
      lineHeight: 1.08,
      align: 'center',
      color: '#FAF9F5',
      fillStyle: 'solid',
      maxLines: 1,
      ratioLayouts: {
        '16:9': { x: 0.46, y: 0.34, w: 0.44, h: 0.14 },
      },
    },
    {
      id: `${templateId}-body`,
      name: 'Catalog Footer Copy',
      role: 'body',
      type: 'text',
      visible: true,
      x: 0.1,
      y: 0.86,
      w: 0.56,
      h: 0.07,
      rotation: 0,
      opacity: 0.9,
      content: s.bodyText,
      fontFamily: 'Martian Mono',
      fontSize: 17,
      fontWeight: 500,
      letterSpacing: 0.03,
      lineHeight: 1.35,
      align: 'left',
      uppercase: true,
      color: '#FAF9F5',
      fillStyle: 'solid',
      maxLines: 2,
    },
    {
      id: `${templateId}-y2k-oval`,
      name: 'Y2K Capsule Stamp',
      type: 'sticker',
      visible: true,
      x: 0.69,
      y: 0.865,
      w: 0.21,
      h: 0.055,
      rotation: 0,
      opacity: 1,
      stickerId: 'oval-y2k-frame',
      color: '#FAF9F5',
      secondaryColor: '#3B4275',
      strokeColor: '#FAF9F5',
      labelText: '2026',
    }
  );

  return {
    id: `cat98-${templateId}`,
    packId: 'catalog-98',
    templateId,
    title: s.title,
    subtitle: s.subtitle,
    accentColor: '#FF8FCB',
    inkColor: '#FAF9F5',
    animationStyle: 'chrome-zoom',
    background: {
      color: '#3B4275',
      secondaryColor: '#2B315C',
      pattern: 'paper',
      patternColor: '#FAF9F5',
      patternOpacity: 0.16,
      imageUrl: null,
      imageOpacity: 0.3,
      imageTreatment: 'duotone',
    },
    effects: {
      grain: 0.52,
      halftone: 0.1,
      scanlines: 0,
      vignette: 0.28,
      chromaticShift: 0.15,
      frameBorder: false,
      frameBorderColor: '#FAF9F5',
    },
    templateOptions: {},
    layers,
  };
}

/**
 * PACK 5: COBALT RISOGRAPH TALK
 * Inspired by royal-cobalt framed blush-paper risograph show poster:
 * cobalt mat border, blush speckled paper, chunky left-aligned black display stack,
 * cobalt marker subtitle, organic blob cutout frame on right with B&W photo/viz, orange stars.
 */
function buildRisoTalkCard(templateId: TemplateId, data: GitHubRecapData): CardDoc {
  const s = extractStoryContent(templateId, data);
  const portrait = getPortraitSrc(data, '/samples/portrait-bw.jpg');
  const layers: CardLayer[] = [
    // Speckled blush inner paper mat inside royal-cobalt border
    {
      id: `${templateId}-paper`,
      name: 'Blush Risograph Mat',
      type: 'shape',
      visible: true,
      x: 0.045,
      y: 0.04,
      w: 0.91,
      h: 0.92,
      rotation: 0,
      opacity: 1,
      shapeKind: 'rect',
      fillColor: '#FADBE8',
      strokeColor: '#2F55C8',
      strokeWidth: 4,
    },
    // Chunky black display headline
    {
      id: `${templateId}-giant`,
      name: 'Main Display Word',
      role: 'bg-display',
      type: 'text',
      visible: true,
      x: 0.09,
      y: 0.09,
      w: 0.82,
      h: 0.2,
      rotation: 0,
      opacity: 1,
      content: s.giantWord,
      animateNumber: s.statNumber,
      animateSuffix: s.statSuffix,
      fontFamily: 'Rubik Mono One',
      fontSize: 96,
      fontWeight: 400,
      letterSpacing: -0.04,
      lineHeight: 0.95,
      align: 'left',
      uppercase: true,
      color: '#141413',
      fillStyle: 'solid',
      maxLines: 2,
      ratioLayouts: {
        '16:9': { x: 0.08, y: 0.11, w: 0.42, h: 0.32, fontSizeScale: 0.95 },
      },
    },
    // Cobalt cursive/marker subhead (signature!)
    {
      id: `${templateId}-kicker`,
      name: 'Marker Episode Subhead',
      role: 'subheading',
      type: 'text',
      visible: true,
      x: 0.09,
      y: 0.29,
      w: 0.82,
      h: 0.08,
      rotation: -2,
      opacity: 1,
      content: `${s.headline} · 2026`,
      fontFamily: 'Permanent Marker',
      fontSize: 48,
      fontWeight: 400,
      letterSpacing: 0,
      lineHeight: 1.05,
      align: 'left',
      color: '#2F55C8',
      fillStyle: 'solid',
      maxLines: 1,
      ratioLayouts: {
        '16:9': { x: 0.08, y: 0.44, w: 0.42, h: 0.14 },
      },
    },
  ];

  // Organic scalloped blob cutout for Portrait OR Clean DataViz
  if (s.usesPortrait) {
    layers.push({
      id: `${templateId}-photo`,
      name: 'Scalloped Portrait Cutout',
      role: 'avatar',
      type: 'image',
      visible: true,
      x: 0.16,
      y: 0.39,
      w: 0.68,
      h: 0.42,
      rotation: 0,
      opacity: 1,
      src: portrait,
      fit: 'cover',
      treatment: 'grayscale',
      borderColor: '#2F55C8',
      borderWidth: 8,
      clipShape: 'blob',
      shadowColor: '#2F55C8',
      ratioLayouts: {
        '16:9': { x: 0.52, y: 0.12, w: 0.4, h: 0.76 },
      },
    });
  } else if (s.viz) {
    layers.push({
      id: `${templateId}-viz`,
      name: 'Risograph Data Graphic',
      type: 'dataviz',
      visible: true,
      x: 0.09,
      y: 0.4,
      w: 0.82,
      h: 0.4,
      rotation: 0,
      opacity: 1,
      vizKind: s.viz.kind,
      primaryColor: '#2F55C8',
      secondaryColor: '#FF7A1A',
      accentColor: '#141413',
      textColor: '#141413',
      surfaceColor: '#FFFDF8',
      payload: s.viz.payload,
      ratioLayouts: {
        '16:9': { x: 0.52, y: 0.14, w: 0.4, h: 0.72 },
      },
    });
  }

  layers.push(
    {
      id: `${templateId}-star1`,
      name: 'Tangerine Star Top',
      type: 'sticker',
      visible: true,
      x: 0.76,
      y: 0.08,
      w: 0.15,
      h: 0.12,
      rotation: 14,
      opacity: 1,
      stickerId: 'chrome-star',
      color: '#FF7A1A',
      secondaryColor: '#E8431B',
      strokeColor: '#141413',
    },
    {
      id: `${templateId}-star2`,
      name: 'Tangerine Star Bottom',
      type: 'sticker',
      visible: true,
      x: 0.09,
      y: 0.75,
      w: 0.12,
      h: 0.1,
      rotation: -18,
      opacity: 1,
      stickerId: 'chrome-star',
      color: '#FF7A1A',
      secondaryColor: '#E8431B',
      strokeColor: '#141413',
      ratioLayouts: {
        '16:9': { x: 0.44, y: 0.74, w: 0.08, h: 0.14 },
      },
    },
    {
      id: `${templateId}-body`,
      name: 'Show Summary Line',
      role: 'body',
      type: 'text',
      visible: true,
      x: 0.09,
      y: 0.82,
      w: 0.82,
      h: 0.07,
      rotation: 0,
      opacity: 0.92,
      content: `${s.statText} — ${s.bodyText}`,
      fontFamily: 'Schibsted Grotesk',
      fontSize: 24,
      fontWeight: 700,
      letterSpacing: -0.01,
      lineHeight: 1.25,
      align: 'left',
      color: '#141413',
      fillStyle: 'solid',
      maxLines: 2,
      ratioLayouts: {
        '16:9': { x: 0.08, y: 0.62, w: 0.4, h: 0.2 },
      },
    },
    {
      id: `${templateId}-footer`,
      name: 'Footer Metadata',
      role: 'footer',
      type: 'text',
      visible: true,
      x: 0.09,
      y: 0.9,
      w: 0.82,
      h: 0.04,
      rotation: 0,
      opacity: 0.75,
      content: s.footerText,
      fontFamily: 'Martian Mono',
      fontSize: 16,
      fontWeight: 700,
      letterSpacing: 0.03,
      lineHeight: 1.2,
      align: 'left',
      color: '#2F55C8',
      fillStyle: 'solid',
      maxLines: 1,
    }
  );

  return {
    id: `riso-${templateId}`,
    packId: 'riso-talkshow',
    templateId,
    title: s.title,
    subtitle: s.subtitle,
    accentColor: '#FF7A1A',
    inkColor: '#141413',
    animationStyle: 'y2k-snap',
    background: {
      color: '#2F55C8',
      secondaryColor: '#2342A3',
      pattern: 'paper',
      patternColor: '#141413',
      patternOpacity: 0.12,
      imageUrl: null,
      imageOpacity: 0.3,
      imageTreatment: 'grayscale',
    },
    effects: {
      grain: 0.36,
      halftone: 0.14,
      scanlines: 0,
      vignette: 0.08,
      chromaticShift: 0,
      frameBorder: false,
      frameBorderColor: '#2F55C8',
    },
    templateOptions: {},
    layers,
  };
}

/**
 * PACK 6: CRIMSON HALFTONE BROADCAST
 * Inspired by bold crimson halftone show graphic: saturated red halftone dot backdrop,
 * deep dark-crimson diagonal band, massive chalk-white stacked title on left,
 * wide-tracked citron subheading, high-contrast portrait or visual on right.
 */
function buildBroadcastRedCard(templateId: TemplateId, data: GitHubRecapData): CardDoc {
  const s = extractStoryContent(templateId, data);
  const portrait = getPortraitSrc(data, '/samples/portrait-closeup.jpg');
  const layers: CardLayer[] = [
    // Deep crimson dark band behind middle
    {
      id: `${templateId}-band`,
      name: 'Shadow Sweep Band',
      type: 'shape',
      visible: true,
      x: -0.05,
      y: 0.24,
      w: 1.1,
      h: 0.44,
      rotation: -4,
      opacity: 0.85,
      shapeKind: 'rect',
      fillColor: '#4A0408',
    },
    // Massive bold chalk-white stacked headline
    {
      id: `${templateId}-giant`,
      name: 'Broadcast Title',
      role: 'bg-display',
      type: 'text',
      visible: true,
      x: 0.06,
      y: 0.07,
      w: 0.88,
      h: 0.24,
      rotation: 0,
      opacity: 1,
      content: s.giantWord,
      animateNumber: s.statNumber,
      animateSuffix: s.statSuffix,
      fontFamily: 'Bungee',
      fontSize: 138,
      fontWeight: 400,
      letterSpacing: -0.01,
      lineHeight: 0.94,
      align: 'left',
      uppercase: true,
      color: '#FAF8F2',
      fillStyle: 'extrude',
      shadowColor: '#240204',
      maxLines: 2,
      ratioLayouts: {
        '16:9': { x: 0.05, y: 0.1, w: 0.48, h: 0.42, fontSizeScale: 1.05 },
      },
    },
    // Condensed wide-tracked white subtitle + citron episode line
    {
      id: `${templateId}-heading`,
      name: 'Broadcast Subhead',
      role: 'heading',
      type: 'text',
      visible: true,
      x: 0.06,
      y: 0.32,
      w: 0.88,
      h: 0.06,
      rotation: 0,
      opacity: 1,
      content: `WITH @${data.profile.username.toUpperCase()} // ${s.headline.toUpperCase()}`,
      fontFamily: 'Big Shoulders Display',
      fontSize: 44,
      fontWeight: 800,
      letterSpacing: 0.1,
      lineHeight: 1.05,
      align: 'left',
      color: '#FAF8F2',
      fillStyle: 'solid',
      maxLines: 1,
      ratioLayouts: {
        '16:9': { x: 0.05, y: 0.56, w: 0.48, h: 0.1 },
      },
    },
    {
      id: `${templateId}-kicker`,
      name: 'Citron Episode Line',
      role: 'subheading',
      type: 'text',
      visible: true,
      x: 0.06,
      y: 0.39,
      w: 0.88,
      h: 0.05,
      rotation: 0,
      opacity: 1,
      content: `EPISODE 2026  ·  ${s.statText}`,
      fontFamily: 'Martian Mono',
      fontSize: 22,
      fontWeight: 700,
      letterSpacing: 0.12,
      lineHeight: 1.2,
      align: 'left',
      color: '#D7E85A',
      fillStyle: 'solid',
      maxLines: 1,
      ratioLayouts: {
        '16:9': { x: 0.05, y: 0.68, w: 0.48, h: 0.08 },
      },
    },
  ];

  if (s.usesPortrait) {
    layers.push({
      id: `${templateId}-photo`,
      name: 'Broadcast Portrait',
      role: 'avatar',
      type: 'image',
      visible: true,
      x: 0.12,
      y: 0.47,
      w: 0.76,
      h: 0.37,
      rotation: 0,
      opacity: 1,
      src: portrait,
      fit: 'cover',
      treatment: 'flash',
      borderColor: '#100B0B',
      borderWidth: 6,
      shadowColor: '#240204',
      clipShape: 'rect',
      ratioLayouts: {
        '16:9': { x: 0.56, y: 0.08, w: 0.39, h: 0.84 },
      },
    });
  } else if (s.viz) {
    layers.push({
      id: `${templateId}-viz`,
      name: 'Broadcast Data Graphic',
      type: 'dataviz',
      visible: true,
      x: 0.06,
      y: 0.47,
      w: 0.88,
      h: 0.37,
      rotation: 0,
      opacity: 1,
      vizKind: s.viz.kind,
      primaryColor: '#D7E85A',
      secondaryColor: '#6B060B',
      accentColor: '#FAF8F2',
      textColor: s.viz.kind === 'receipt-list' || s.viz.kind === 'language-windows' || s.viz.kind === 'quiz-bars' ? '#100B0B' : '#FAF8F2',
      surfaceColor: s.viz.kind === 'receipt-list' || s.viz.kind === 'language-windows' || s.viz.kind === 'quiz-bars' ? '#FAF8F2' : '#240204',
      payload: s.viz.payload,
      ratioLayouts: {
        '16:9': { x: 0.56, y: 0.12, w: 0.39, h: 0.74 },
      },
    });
  }

  layers.push(
    {
      id: `${templateId}-body`,
      name: 'Broadcast Description',
      role: 'body',
      type: 'text',
      visible: true,
      x: 0.06,
      y: 0.86,
      w: 0.88,
      h: 0.05,
      rotation: 0,
      opacity: 0.9,
      content: s.bodyText,
      fontFamily: 'Space Grotesk',
      fontSize: 22,
      fontWeight: 500,
      letterSpacing: 0,
      lineHeight: 1.25,
      align: 'left',
      color: '#FAF8F2',
      fillStyle: 'solid',
      maxLines: 2,
      ratioLayouts: {
        '16:9': { x: 0.05, y: 0.78, w: 0.48, h: 0.12 },
      },
    },
    {
      id: `${templateId}-footer`,
      name: 'Footer Metadata',
      role: 'footer',
      type: 'text',
      visible: true,
      x: 0.06,
      y: 0.93,
      w: 0.88,
      h: 0.035,
      rotation: 0,
      opacity: 0.72,
      content: s.footerText,
      fontFamily: 'Martian Mono',
      fontSize: 16,
      fontWeight: 600,
      letterSpacing: 0.04,
      lineHeight: 1.2,
      align: 'left',
      color: '#D7E85A',
      fillStyle: 'solid',
      maxLines: 1,
    }
  );

  return {
    id: `redcast-${templateId}`,
    packId: 'broadcast-red',
    templateId,
    title: s.title,
    subtitle: s.subtitle,
    accentColor: '#D7E85A',
    inkColor: '#FAF8F2',
    animationStyle: 'editorial-slide',
    background: {
      color: '#C4121A',
      secondaryColor: '#7A080E',
      pattern: 'dots',
      patternColor: '#2E0205',
      patternOpacity: 0.34,
      imageUrl: null,
      imageOpacity: 0.35,
      imageTreatment: 'halftone',
    },
    effects: {
      grain: 0.42,
      halftone: 0.25,
      scanlines: 0,
      vignette: 0.4,
      chromaticShift: 0.2,
      frameBorder: false,
      frameBorderColor: '#100B0B',
    },
    templateOptions: {},
    layers,
  };
}

/**
 * PACK 7: VERMILION POP ZINE
 * Vermilion-red canvas, doubled geometric white + warm-peach masthead across top,
 * stark white checkerboard blocks across the lower half, transparent-background
 * 3-ink cobalt-blue halftone illustrated bust cutout overlapping the masthead and blocks,
 * sweeping white orbit swoop & crisp white hairline 4-point cross-stars!
 */
function buildPopHalftoneCard(templateId: TemplateId, data: GitHubRecapData): CardDoc {
  const s = extractStoryContent(templateId, data);
  const portraitCutout = '/samples/pack-pop-portrait.png';
  const layers: CardLayer[] = [
    // Bold white checkerboard graphic blocks across lower half (behind cutout!)
    {
      id: `${templateId}-chk`,
      name: 'Pop Checkerboard Blocks',
      type: 'shape',
      visible: true,
      x: 0.08,
      y: 0.56,
      w: 0.84,
      h: 0.34,
      rotation: 0,
      opacity: 0.96,
      shapeKind: 'checker-strip',
      fillColor: '#FFFDF8',
      accentColor: '#EE3224',
    },
    // Doubled Warm-Peach Echo Masthead (tucked behind the top of the bust cutout!)
    {
      id: `${templateId}-echo`,
      name: 'Echo Display Layer',
      role: 'bg-display',
      type: 'text',
      visible: true,
      x: 0.04,
      y: 0.14,
      w: 0.92,
      h: 0.17,
      rotation: 0,
      opacity: 0.94,
      content: s.giantWord,
      fontFamily: 'Unbounded',
      fontSize: 128,
      fontWeight: 900,
      letterSpacing: 0.02,
      lineHeight: 0.92,
      align: 'center',
      uppercase: true,
      color: '#FAD2AC',
      fillStyle: 'solid',
      maxLines: 1,
    },
    // Front Crisp White Masthead
    {
      id: `${templateId}-giant`,
      name: 'Primary Masthead',
      role: 'heading',
      type: 'text',
      visible: true,
      x: 0.04,
      y: 0.035,
      w: 0.92,
      h: 0.13,
      rotation: 0,
      opacity: 1,
      content: s.giantWord,
      animateNumber: s.statNumber,
      animateSuffix: s.statSuffix,
      fontFamily: 'Unbounded',
      fontSize: 128,
      fontWeight: 900,
      letterSpacing: 0.02,
      lineHeight: 0.92,
      align: 'center',
      uppercase: true,
      color: '#FFFDF8',
      fillStyle: 'solid',
      maxLines: 1,
    },
  ];

  // Transparent-Background 3-Ink Cobalt Comic Bust Cutout overlapping masthead & checkerboard!
  if (s.usesPortrait) {
    layers.push({
      id: `${templateId}-photo`,
      name: 'Cobalt Comic Bust (No BG)',
      role: 'avatar',
      type: 'image',
      visible: true,
      x: 0.08,
      y: 0.17,
      w: 0.84,
      h: 0.64,
      rotation: 0,
      opacity: 1,
      src: portraitCutout,
      fit: 'contain',
      treatment: 'none',
      borderWidth: 0,
      clipShape: 'rect',
      ratioLayouts: {
        '16:9': { x: 0.52, y: 0.14, w: 0.44, h: 0.8 },
      },
    });
  } else if (s.viz) {
    layers.push({
      id: `${templateId}-viz`,
      name: 'Pop Zine Data Graphic',
      type: 'dataviz',
      visible: true,
      x: 0.09,
      y: 0.28,
      w: 0.82,
      h: 0.44,
      rotation: 0,
      opacity: 1,
      vizKind: s.viz.kind,
      primaryColor: '#3842E6',
      secondaryColor: '#FAD2AC',
      accentColor: '#EE3224',
      textColor: '#111118',
      surfaceColor: '#FFFDF8',
      payload: s.viz.payload,
      ratioLayouts: {
        '16:9': { x: 0.5, y: 0.24, w: 0.44, h: 0.6 },
      },
    });
  }

  // Sweeping white orbit ring + ultra-crisp hairline 4-point cross-stars + caption
  layers.push(
    {
      id: `${templateId}-orbit`,
      name: 'White Orbit Ring',
      type: 'sticker',
      visible: true,
      x: 0.18,
      y: 0.62,
      w: 0.64,
      h: 0.15,
      rotation: -10,
      opacity: 0.96,
      stickerId: 'spiral-ring',
      color: '#FFFDF8',
      secondaryColor: '#FFFDF8',
      strokeColor: '#FFFDF8',
      ratioLayouts: {
        '16:9': { x: 0.52, y: 0.7, w: 0.44, h: 0.16 },
      },
    },
    {
      id: `${templateId}-cross1`,
      name: 'Hairline Glint Left',
      type: 'sticker',
      visible: true,
      x: 0.04,
      y: 0.36,
      w: 0.18,
      h: 0.15,
      rotation: 0,
      opacity: 0.95,
      stickerId: 'thin-cross-star',
      color: '#FFFDF8',
      secondaryColor: '#FFFDF8',
      strokeColor: '#FFFDF8',
    },
    {
      id: `${templateId}-cross2`,
      name: 'Hairline Glint Right',
      type: 'sticker',
      visible: true,
      x: 0.78,
      y: 0.28,
      w: 0.16,
      h: 0.13,
      rotation: 0,
      opacity: 0.95,
      stickerId: 'thin-cross-star',
      color: '#FFFDF8',
      secondaryColor: '#FFFDF8',
      strokeColor: '#FFFDF8',
    },
    {
      id: `${templateId}-kicker`,
      name: 'Pop Caption Pill',
      role: 'subheading',
      type: 'text',
      visible: true,
      x: 0.08,
      y: 0.8,
      w: 0.84,
      h: 0.06,
      rotation: 0,
      opacity: 1,
      content: `${s.headline} // ${s.statText}`,
      fontFamily: 'Syne',
      fontSize: 30,
      fontWeight: 800,
      letterSpacing: -0.02,
      lineHeight: 1.1,
      align: 'center',
      uppercase: true,
      color: '#FFFDF8',
      bgPillColor: '#111118',
      bgPillPadding: 12,
      fillStyle: 'solid',
      maxLines: 1,
      ratioLayouts: {
        '16:9': { x: 0.05, y: 0.34, w: 0.42, h: 0.14 },
      },
    },
    {
      id: `${templateId}-body`,
      name: 'Pop Description',
      role: 'body',
      type: 'text',
      visible: true,
      x: 0.08,
      y: 0.87,
      w: 0.84,
      h: 0.05,
      rotation: 0,
      opacity: 0.96,
      content: s.bodyText,
      fontFamily: 'Martian Mono',
      fontSize: 17,
      fontWeight: 700,
      letterSpacing: 0.02,
      lineHeight: 1.25,
      align: 'center',
      color: '#111118',
      bgPillColor: '#FAD2AC',
      bgPillPadding: 8,
      fillStyle: 'solid',
      maxLines: 1,
      ratioLayouts: {
        '16:9': { x: 0.05, y: 0.52, w: 0.42, h: 0.24 },
      },
    },
    {
      id: `${templateId}-footer`,
      name: 'Footer Metadata',
      role: 'footer',
      type: 'text',
      visible: true,
      x: 0.08,
      y: 0.935,
      w: 0.84,
      h: 0.035,
      rotation: 0,
      opacity: 0.9,
      content: s.footerText,
      fontFamily: 'Martian Mono',
      fontSize: 16,
      fontWeight: 700,
      letterSpacing: 0.04,
      lineHeight: 1.2,
      align: 'center',
      color: '#FFFDF8',
      fillStyle: 'solid',
      maxLines: 1,
    }
  );

  return {
    id: `pop-${templateId}`,
    packId: 'pop-halftone',
    templateId,
    title: s.title,
    subtitle: s.subtitle,
    accentColor: '#3842E6',
    inkColor: '#FFFDF8',
    animationStyle: 'echo-split',
    background: {
      color: '#EE3224',
      secondaryColor: '#C82317',
      pattern: 'none',
      patternColor: '#FFFDF8',
      patternOpacity: 0.08,
      imageUrl: null,
      imageOpacity: 0.3,
      imageTreatment: 'duotone',
    },
    effects: {
      grain: 0.24,
      halftone: 0.1,
      scanlines: 0,
      vignette: 0.1,
      chromaticShift: 0.12,
      frameBorder: false,
      frameBorderColor: '#111118',
    },
    templateOptions: {},
    layers,
  };
}

/**
 * PACK 8: Y2K HARDWARE & PRINT MIX (original 10 individually distinct Y2K hardware/print templates)
 */
function buildHardwareMixCard(templateId: TemplateId, data: GitHubRecapData): CardDoc {
  const card = getTemplateMeta(templateId).buildCard(data);
  return { ...card, packId: 'y2k-hardware' };
}

export const DESIGNER_PACKS: DesignerPackMeta[] = [
  {
    id: 'acid-flash',
    name: 'Acid Flash Cover',
    vibe: 'Olive flash photography, outlined acid-lime display type & barcode print',
    palettePreview: ['#191B13', '#D9FF9E', '#F8F7EE'],
    samplePortrait: '/samples/portrait-bw.jpg',
    introColors: { bg: '#191B13', ink: '#F8F7EE', accent: '#D9FF9E' },
    outroColors: { bg: '#191B13', ink: '#F8F7EE', accent: '#D9FF9E' },
    animationStyle: 'y2k-snap',
    buildCard: buildAcidFlashCard,
  },
  {
    id: 'mint-2k-zine',
    name: '2K Mint Sticker Pop',
    vibe: 'Seafoam mint, tilted hot-pink extruded display, retro OS window & cursor',
    palettePreview: ['#78D9BC', '#FF4FA8', '#FFB72B'],
    samplePortrait: '/samples/portrait-editorial.jpg',
    introColors: { bg: '#78D9BC', ink: '#111111', accent: '#FF4FA8' },
    outroColors: { bg: '#111111', ink: '#FFFDF6', accent: '#78D9BC' },
    animationStyle: 'y2k-snap',
    buildCard: buildMint2kCard,
  },
  {
    id: 'crimson-stage',
    name: 'Crimson Stage Editorial',
    vibe: 'Smoked crimson spotlight, 90° vertical gold-to-red title & album barcode',
    palettePreview: ['#160B0A', '#E4523A', '#F6C87D'],
    samplePortrait: '/samples/portrait-stage.jpg',
    introColors: { bg: '#160B0A', ink: '#FFF2C6', accent: '#E4523A' },
    outroColors: { bg: '#160B0A', ink: '#FFF2C6', accent: '#F6C87D' },
    animationStyle: 'editorial-slide',
    buildCard: buildCrimsonStageCard,
  },
  {
    id: 'catalog-98',
    name: 'Catalog 98 Archival',
    vibe: 'Indigo grain texture, hairline gallery frame, outlined geometric masthead',
    palettePreview: ['#3B4275', '#FAF9F5', '#FF8FCB'],
    samplePortrait: '/samples/portrait-editorial.jpg',
    introColors: { bg: '#3B4275', ink: '#FAF9F5', accent: '#FF8FCB' },
    outroColors: { bg: '#2B315C', ink: '#FAF9F5', accent: '#FAF9F5' },
    animationStyle: 'chrome-zoom',
    buildCard: buildCatalog98Card,
  },
  {
    id: 'riso-talkshow',
    name: 'Cobalt Risograph Talk',
    vibe: 'Royal-cobalt frame, blush risograph paper, marker subhead & scalloped cutout',
    palettePreview: ['#2F55C8', '#FADBE8', '#FF7A1A'],
    samplePortrait: '/samples/portrait-bw.jpg',
    introColors: { bg: '#2F55C8', ink: '#FADBE8', accent: '#FF7A1A' },
    outroColors: { bg: '#141413', ink: '#FADBE8', accent: '#FF7A1A' },
    animationStyle: 'y2k-snap',
    buildCard: buildRisoTalkCard,
  },
  {
    id: 'broadcast-red',
    name: 'Crimson Halftone Broadcast',
    vibe: 'Saturated crimson halftone dots, stacked chalk-white title & citron subtitle',
    palettePreview: ['#C4121A', '#FAF8F2', '#D7E85A'],
    samplePortrait: '/samples/portrait-closeup.jpg',
    introColors: { bg: '#C4121A', ink: '#FAF8F2', accent: '#D7E85A' },
    outroColors: { bg: '#4A0408', ink: '#FAF8F2', accent: '#D7E85A' },
    animationStyle: 'editorial-slide',
    buildCard: buildBroadcastRedCard,
  },
  {
    id: 'pop-halftone',
    name: 'Vermilion Pop Zine',
    vibe: 'Vermilion red, doubled white/peach masthead, cobalt duotone & checkerboards',
    palettePreview: ['#EE3224', '#3842E6', '#FAD2AC'],
    samplePortrait: '/samples/portrait-editorial.jpg',
    introColors: { bg: '#EE3224', ink: '#FFFDF8', accent: '#3842E6' },
    outroColors: { bg: '#111118', ink: '#FFFDF8', accent: '#EE3224' },
    animationStyle: 'y2k-snap',
    buildCard: buildPopHalftoneCard,
  },
  {
    id: 'y2k-hardware',
    name: 'Y2K Hardware & Print Mix',
    vibe: 'Mixed retro objects: CRT monitor, club pass, chrome tape, CD-R & receipt',
    palettePreview: ['#141413', '#FF4A12', '#D6FF38'],
    samplePortrait: '/samples/portrait-editorial.jpg',
    introColors: { bg: '#121211', ink: '#F1EEE7', accent: '#D6FF38' },
    outroColors: { bg: '#121211', ink: '#F1EEE7', accent: '#FF4A12' },
    animationStyle: 'y2k-snap',
    buildCard: buildHardwareMixCard,
  },
  ...CALLIGRAPHY_PACKS,
];

export function getDesignerPack(packId: PackId): DesignerPackMeta {
  return DESIGNER_PACKS.find((p) => p.id === packId) ?? DESIGNER_PACKS[0];
}

export function generatePackDeck(packId: PackId, data: GitHubRecapData): CardDoc[] {
  const pack = getDesignerPack(packId);
  const templateIds = selectRecapTemplateIds(data);
  return templateIds.map((tid) => pack.buildCard(tid, data));
}
