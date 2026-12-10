export type AspectRatio = '4:5' | '1:1' | '16:9';

export interface RatioDimensions {
  width: number;
  height: number;
  label: string;
  useCase: string;
  fileTag: string;
}

export const RATIO_DIMENSIONS: Record<AspectRatio, RatioDimensions> = {
  '4:5': {
    width: 1080,
    height: 1350,
    label: '4:5 Portrait',
    useCase: 'Instagram & LinkedIn feed',
    fileTag: '4x5',
  },
  '1:1': {
    width: 1080,
    height: 1080,
    label: '1:1 Square',
    useCase: 'General social posts',
    fileTag: '1x1',
  },
  '16:9': {
    width: 1920,
    height: 1080,
    label: '16:9 Landscape',
    useCase: 'YouTube & X widescreen',
    fileTag: '16x9',
  },
};

export type DataSourceKind =
  | 'github-rest'
  | 'github-graphql'
  | 'github-public-calendar'
  | 'social-export-file'
  | 'manual-input'
  | 'derived'
  | 'sample';

export type RecapPlatform = 'github' | 'linkedin' | 'x';

export interface SocialRecapExtras {
  platform: 'linkedin' | 'x';
  totalImpressions: number | null;
  totalPosts: number | null;
  totalEngagements: number | null;
  totalLikes: number | null;
  totalComments: number | null;
  totalReposts: number | null;
  engagementRatePct: number | null;
  topPostText: string | null;
  topPostViews: number | null;
  topPostUrl: string | null;
  topPostDate: string | null;
  sourceFileName: string | null;
}

export interface MetricValue<T> {
  value: T;
  source: DataSourceKind;
  note?: string;
}

export interface ContributionDay {
  date: string; // YYYY-MM-DD
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface RepoSummary {
  name: string;
  fullName: string;
  description: string | null;
  language: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  createdAt: string;
  pushedAt: string;
  url: string;
  isFork: boolean;
  topics: string[];
}

export interface LanguageShare {
  name: string;
  percentage: number;
  repoCount: number;
  color: string;
}

export interface DevPersonalityResult {
  title: string;
  tagline: string;
  code: string;
  reasons: string[];
}

export interface GitHubRecapData {
  platform?: RecapPlatform;
  social?: SocialRecapExtras;
  isSample: boolean;
  fetchedAt: string; // ISO
  periodLabel: string; // e.g. "Jan 1 – Dec 10, 2026"
  hasAuthToken: boolean;
  warnings: string[];

  profile: {
    id: number;
    username: string;
    name: string | null;
    avatarUrl: string | null;
    bio: string | null;
    company: string | null;
    location: string | null;
    blog: string | null;
    followers: number;
    following: number;
    publicRepos: number;
    createdAt: string;
    profileUrl: string;
  };

  // Null means genuinely unavailable (never fabricated as 0)
  contributions2026: MetricValue<number> | null;
  privateContributions2026: MetricValue<number> | null;
  calendarDays: ContributionDay[] | null;
  monthlyContributions: number[] | null; // length 12
  weekdayContributions: number[] | null; // 0=Sun..6=Sat
  activeDays: MetricValue<number> | null;
  longestStreak: MetricValue<number> | null;
  currentStreak: MetricValue<number> | null;
  busiestDay: MetricValue<{ date: string; count: number }> | null;
  busiestMonth: MetricValue<{ month: string; count: number }> | null;

  commits2026: MetricValue<number> | null;
  prsOpened2026: MetricValue<number> | null;
  prsMerged2026: MetricValue<number> | null;
  issuesOpened2026: MetricValue<number> | null;
  prReviews2026: MetricValue<number> | null;
  reposCreated2026: MetricValue<number> | null;

  totalStars: MetricValue<number>;
  totalForks: MetricValue<number>;
  mostStarredRepo: RepoSummary | null;
  biggestProject: RepoSummary | null;
  topRepos: RepoSummary[];
  languages: LanguageShare[];
  personality: DevPersonalityResult | null;
}

export type PackId =
  | 'acid-flash'
  | 'mint-2k-zine'
  | 'crimson-stage'
  | 'catalog-98'
  | 'riso-talkshow'
  | 'broadcast-red'
  | 'pop-halftone'
  | 'y2k-hardware'
  | 'ink-atelier'
  | 'gilded-script'
  | 'crimson-brush'
  | 'noir-blackletter';

export type TemplateId =
  | 'year-in-code'
  | 'github-identity'
  | 'star-performer'
  | 'open-source-journey'
  | 'tech-dna'
  | 'biggest-project'
  | 'coding-consistency'
  | 'community-impact'
  | 'dev-personality'
  | 'numbers-receipt';

export type FontFamilyId =
  | 'Bagel Fat One'
  | 'Syne'
  | 'Unbounded'
  | 'Big Shoulders Display'
  | 'Silkscreen'
  | 'Gloock'
  | 'Permanent Marker'
  | 'VT323'
  | 'Rubik Mono One'
  | 'Bungee'
  | 'Space Grotesk'
  | 'Schibsted Grotesk'
  | 'Martian Mono'
  | 'Great Vibes'
  | 'Pinyon Script'
  | 'Alex Brush'
  | 'Kaushan Script'
  | 'UnifrakturMaguntia'
  | 'Sacramento'
  | 'Cormorant Garamond';

export type TextFillStyle = 'solid' | 'chrome' | 'outline' | 'extrude' | 'gold-crimson';
export type ImageTreatment = 'none' | 'halftone' | 'duotone' | 'flash' | 'pixelate' | 'grayscale';
export type BackgroundPattern =
  | 'none'
  | 'grid'
  | 'checker'
  | 'dots'
  | 'scanlines'
  | 'diagonal'
  | 'starburst'
  | 'paper'
  | 'ink-wash'
  | 'parchment'
  | 'gold-dust';

export type StickerId =
  | 'chrome-star'
  | 'four-point-star'
  | 'pixel-comet-star'
  | 'star-trio'
  | 'thin-cross-star'
  | 'burst-badge'
  | 'cursor-arrow'
  | 'cd-disc'
  | 'floppy-disk'
  | 'wireframe-globe'
  | 'barcode-strip'
  | 'pixel-heart'
  | 'warning-tape'
  | 'lightning-bolt'
  | 'retro-window-tag'
  | 'spiral-ring'
  | 'flame-cutout'
  | 'smiley-pixel'
  | 'check-badge'
  | 'oval-y2k-frame'
  | 'arrow-zigzag'
  | 'ink-flourish'
  | 'wax-seal'
  | 'hanko-stamp'
  | 'brush-swoosh'
  | 'quill-nib';

export type ShapeKind = 'rect' | 'circle' | 'pill' | 'line' | 'checker-strip' | 'tape-strip';

export interface BaseLayer {
  id: string;
  name: string;
  role?: 'bg-display' | 'heading' | 'subheading' | 'stat' | 'body' | 'footer' | 'avatar' | 'custom';
  visible: boolean;
  locked?: boolean;
  // Normalized coordinates (0..1) relative to canvas width/height
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number; // degrees
  opacity: number; // 0..1
  /** Optional per-ratio coordinate overrides so 4:5, 1:1, 16:9 reflow cleanly */
  ratioLayouts?: Partial<Record<AspectRatio, { x: number; y: number; w: number; h: number; fontSizeScale?: number }>>;
}

export interface TextLayer extends BaseLayer {
  type: 'text';
  content: string;
  fontFamily: FontFamilyId;
  fontSize: number; // px at 1080 base width
  fontWeight: number;
  letterSpacing: number; // em
  lineHeight: number;
  align: 'left' | 'center' | 'right';
  uppercase?: boolean;
  color: string;
  fillStyle: TextFillStyle;
  strokeColor?: string;
  strokeWidth?: number;
  shadowColor?: string;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  bgPillColor?: string;
  bgPillPadding?: number;
  maxLines?: number;
  /** Optional numeric value to animate count-up in video mode */
  animateNumber?: number;
  animateSuffix?: string;
  animatePrefix?: string;
}

export interface ImageLayer extends BaseLayer {
  type: 'image';
  src: string; // URL, dataURL, or blob URL
  fit: 'cover' | 'contain';
  treatment: ImageTreatment;
  blendMode?: GlobalCompositeOperation;
  duotoneDark?: string;
  duotoneLight?: string;
  borderColor?: string;
  borderWidth?: number;
  borderRadius?: number; // px at 1080 base
  clipShape?: 'rect' | 'circle' | 'arch' | 'blob' | 'stamp';
  shadowColor?: string;
}

export interface StickerLayer extends BaseLayer {
  type: 'sticker';
  stickerId: StickerId;
  color: string;
  secondaryColor: string;
  strokeColor?: string;
  labelText?: string;
}

export interface ShapeLayer extends BaseLayer {
  type: 'shape';
  shapeKind: ShapeKind;
  fillColor: string;
  strokeColor?: string;
  strokeWidth?: number;
  accentColor?: string;
}

export type DataVizKind =
  | 'contribution-heatmap'
  | 'monthly-bars'
  | 'language-windows'
  | 'cd-disc-graphic'
  | 'receipt-list'
  | 'barcode-graphic'
  | 'signal-bars'
  | 'hit-counter'
  | 'quiz-bars';

export interface DataVizLayer extends BaseLayer {
  type: 'dataviz';
  vizKind: DataVizKind;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textColor: string;
  surfaceColor: string;
  payload: Record<string, unknown>;
}

export type CardLayer = TextLayer | ImageLayer | StickerLayer | ShapeLayer | DataVizLayer;

export interface CardEffects {
  grain: number; // 0..1
  halftone: number; // 0..1
  scanlines: number; // 0..1
  vignette: number; // 0..1
  chromaticShift: number; // 0..1
  frameBorder: boolean;
  frameBorderColor: string;
}

export interface CardBackground {
  color: string;
  secondaryColor: string;
  pattern: BackgroundPattern;
  patternColor: string;
  patternOpacity: number;
  imageUrl?: string | null;
  imageOpacity: number;
  imageTreatment: ImageTreatment;
}

export interface CardDoc {
  id: string;
  packId?: PackId;
  templateId: TemplateId;
  title: string;
  subtitle: string;
  accentColor: string;
  inkColor: string;
  background: CardBackground;
  effects: CardEffects;
  /** Template-specific quick preset / slot values */
  templateOptions: Record<string, string | number | boolean>;
  layers: CardLayer[];
  /** Animation style used when this card plays in video or preview */
  animationStyle: SceneAnimationStyle;
}

export type SceneAnimationStyle =
  | 'y2k-snap'
  | 'bubble-pop'
  | 'echo-split'
  | 'flash-slam'
  | 'crt-boot'
  | 'editorial-slide'
  | 'chrome-zoom'
  | 'receipt-print'
  | 'fade-rise';

export type TransitionStyle =
  | 'cut'
  | 'crossfade'
  | 'slide-left'
  | 'zoom-in'
  | 'flash-cut'
  | 'scan-wipe';

export interface VideoScene {
  id: string;
  cardId: string;
  enabled: boolean;
  durationSec: number; // 2..8
  animationStyle: SceneAnimationStyle;
  transitionIn: TransitionStyle;
}

export interface IntroOutroConfig {
  enabled: boolean;
  headline: string;
  subline: string;
  bgColor: string;
  inkColor: string;
  accentColor: string;
  durationSec: number;
}

export type BundledTrackId =
  | 'none'
  | 'kinetic-marimba'
  | 'dialup-breakbeat'
  | 'chrome-horizon'
  | 'pixel-tape'
  | 'midnight-terminal'
  | 'hyperlink-house'
  | 'cassette-lofi'
  | 'arcade-overdrive'
  | 'custom';

export type VideoMode = 'cards' | 'kinetic';
export type KineticTheme = 'studio-classic' | 'noir-cobalt' | 'warm-ink';
export type KineticPacing = 'snappy' | 'standard' | 'chill';
export type KineticWordEffect =
  | 'toggle'
  | 'align'
  | 'contrast'
  | 'wireframe'
  | 'search'
  | 'flow'
  | 'pulse'
  | 'cut'
  | 'sound'
  | 'ship';

export interface KineticWordItem {
  word: string;
  category: string;
  effect: KineticWordEffect;
}

export interface KineticReelConfig {
  accentColor: string;
  theme: KineticTheme;
  pacing: KineticPacing;
  greeting: string;
  introPrefix: string;
  displayName: string;
  roleLine: string;
  roleHighlight: string;
  heroStatNumber: string;
  heroStatLabel: string;
  heroStatRange: string;
  kineticWords: KineticWordItem[];
  stagesKicker: string;
  stagesHeading: string;
  stages: string[];
  wallTargetCount: number;
  wallCountSuffix: string;
  wallCountLabel: string;
  closingMeta: string;
  closingLine: string;
  outroUrl: string;
  portraitUrl: string | null;
}

export interface VideoAudioConfig {
  trackId: BundledTrackId;
  customFileName: string | null;
  volume: number; // 0..1
  muted: boolean;
  fadeInSec: number;
  fadeOutSec: number;
}

export interface VideoProjectConfig {
  fps: 30;
  mode?: VideoMode;
  intro: IntroOutroConfig;
  outro: IntroOutroConfig;
  scenes: VideoScene[];
  audio: VideoAudioConfig;
  kinetic?: KineticReelConfig;
}
