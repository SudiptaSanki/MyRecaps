import type { ContributionDay, GitHubRecapData } from '@/types/recap';

function buildSampleCalendar(): ContributionDay[] {
  const days: ContributionDay[] = [];
  const start = new Date('2026-01-01T00:00:00Z');
  for (let i = 0; i < 344; i++) {
    const d = new Date(start.getTime() + i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const wave = Math.sin(i * 0.11) + Math.cos(i * 0.27);
    const hash = Math.abs((Math.imul(i + 17, 2654435761) >> 20) % 13);
    const count = wave > -0.6 ? Math.max(0, Math.round((wave + 1.1) * 4 + (hash % 5))) : 0;
    const level: 0 | 1 | 2 | 3 | 4 =
      count === 0 ? 0 : count < 3 ? 1 : count < 6 ? 2 : count < 10 ? 3 : 4;
    days.push({ date: iso, count, level });
  }
  return days;
}

export interface SamplePortraitOption {
  id: string;
  label: string;
  src: string;
  credit: string;
}

/** Verified CC0 Public Domain portraits + original My Recaps transparent PNG cutouts, hosted locally */
export const SAMPLE_PORTRAITS: SamplePortraitOption[] = [
  {
    id: 'mint-character',
    label: 'Y2K Coder Mascot (No BG)',
    src: '/samples/pack-mint-character.png',
    credit: 'Original My Recaps Y2K cutout artwork',
  },
  {
    id: 'pop-portrait',
    label: 'Cobalt Comic Bust (No BG)',
    src: '/samples/pack-pop-portrait.png',
    credit: 'Original My Recaps comic-ink cutout artwork',
  },
  {
    id: 'acid-scene',
    label: 'Brutalist Flash Scene',
    src: '/samples/pack-acid-scene.jpg',
    credit: 'Original My Recaps editorial scene artwork',
  },
  {
    id: 'editorial',
    label: 'Editorial Glasses',
    src: '/samples/portrait-editorial.jpg',
    credit: 'Portrait (Unsplash / Wikimedia Commons, CC0)',
  },
  {
    id: 'stage',
    label: 'Studio Rim Light',
    src: '/samples/portrait-stage.jpg',
    credit: 'Shadowed Portrait (Unsplash / Wikimedia Commons, CC0)',
  },
  {
    id: 'bw',
    label: 'Monochrome Print',
    src: '/samples/portrait-bw.jpg',
    credit: 'Black and white portrait (Unsplash / Wikimedia Commons, CC0)',
  },
  {
    id: 'closeup',
    label: 'Close-Up Frame',
    src: '/samples/portrait-closeup.jpg',
    credit: 'Face portrait (Unsplash / Wikimedia Commons, CC0)',
  },
];

/**
 * Sample developer dataset used ONLY for the homepage template showcase
 * and when a user chooses "Start from template" without connecting GitHub yet.
 * Never substituted for a real GitHub lookup.
 */
export const SAMPLE_RECAP_DATA: GitHubRecapData = {
  isSample: true,
  fetchedAt: '2026-12-10T00:00:00Z',
  periodLabel: 'Jan 1 – Dec 10, 2026',
  hasAuthToken: false,
  warnings: [],
  profile: {
    id: 4092817,
    username: 'maya-k',
    name: 'Maya Kulkarni',
    avatarUrl: '/samples/portrait-editorial.jpg',
    bio: 'Building fast browser audio tools, shader toys, and tiny CLI utilities.',
    company: 'Independent',
    location: 'Bengaluru',
    blog: 'mayak.dev',
    followers: 842,
    following: 118,
    publicRepos: 47,
    createdAt: '2019-04-12T00:00:00Z',
    profileUrl: 'https://github.com/maya-k',
  },
  contributions2026: { value: 1842, source: 'sample' },
  privateContributions2026: null,
  calendarDays: buildSampleCalendar(),
  monthlyContributions: [118, 142, 165, 134, 189, 212, 178, 160, 195, 148, 127, 74],
  weekdayContributions: [110, 294, 342, 318, 304, 286, 188],
  activeDays: { value: 268, source: 'sample' },
  longestStreak: { value: 39, source: 'sample' },
  currentStreak: { value: 12, source: 'sample' },
  busiestDay: { value: { date: '2026-06-18', count: 29 }, source: 'sample' },
  busiestMonth: { value: { month: 'June', count: 212 }, source: 'sample' },
  commits2026: { value: 1416, source: 'sample' },
  prsOpened2026: { value: 94, source: 'sample' },
  prsMerged2026: { value: 86, source: 'sample' },
  issuesOpened2026: { value: 52, source: 'sample' },
  prReviews2026: { value: 64, source: 'sample' },
  reposCreated2026: { value: 11, source: 'sample' },
  totalStars: { value: 2490, source: 'sample' },
  totalForks: { value: 318, source: 'sample' },
  mostStarredRepo: {
    name: 'tape-synth-wasm',
    fullName: 'maya-k/tape-synth-wasm',
    description: 'Zero-dependency WebAssembly cassette delay & lo-fi DSP engine for browsers.',
    language: 'TypeScript',
    stars: 1640,
    forks: 192,
    openIssues: 14,
    createdAt: '2025-11-04T00:00:00Z',
    pushedAt: '2026-12-08T00:00:00Z',
    url: 'https://github.com/maya-k/tape-synth-wasm',
    isFork: false,
    topics: ['audio', 'wasm', 'dsp', 'typescript'],
  },
  biggestProject: {
    name: 'pixel-mux',
    fullName: 'maya-k/pixel-mux',
    description: 'Frame-accurate browser canvas recorder & sprite sheet encoder.',
    language: 'Rust',
    stars: 520,
    forks: 68,
    openIssues: 9,
    createdAt: '2026-02-19T00:00:00Z',
    pushedAt: '2026-12-09T00:00:00Z',
    url: 'https://github.com/maya-k/pixel-mux',
    isFork: false,
    topics: ['rust', 'canvas', 'video'],
  },
  topRepos: [
    {
      name: 'tape-synth-wasm',
      fullName: 'maya-k/tape-synth-wasm',
      description: 'Zero-dependency WebAssembly cassette delay & lo-fi DSP engine for browsers.',
      language: 'TypeScript',
      stars: 1640,
      forks: 192,
      openIssues: 14,
      createdAt: '2025-11-04T00:00:00Z',
      pushedAt: '2026-12-08T00:00:00Z',
      url: 'https://github.com/maya-k/tape-synth-wasm',
      isFork: false,
      topics: ['audio', 'wasm'],
    },
    {
      name: 'pixel-mux',
      fullName: 'maya-k/pixel-mux',
      description: 'Frame-accurate browser canvas recorder & sprite sheet encoder.',
      language: 'Rust',
      stars: 520,
      forks: 68,
      openIssues: 9,
      createdAt: '2026-02-19T00:00:00Z',
      pushedAt: '2026-12-09T00:00:00Z',
      url: 'https://github.com/maya-k/pixel-mux',
      isFork: false,
      topics: ['rust', 'canvas'],
    },
    {
      name: 'term-zine',
      fullName: 'maya-k/term-zine',
      description: 'ANSI poster & zine layout renderer for terminal READMEs.',
      language: 'Go',
      stars: 330,
      forks: 58,
      openIssues: 4,
      createdAt: '2026-05-09T00:00:00Z',
      pushedAt: '2026-11-29T00:00:00Z',
      url: 'https://github.com/maya-k/term-zine',
      isFork: false,
      topics: ['cli', 'go'],
    },
  ],
  languages: [
    { name: 'TypeScript', percentage: 48, repoCount: 19, color: '#29C7D9' },
    { name: 'Rust', percentage: 26, repoCount: 9, color: '#FF4A12' },
    { name: 'Go', percentage: 16, repoCount: 6, color: '#D6FF38' },
    { name: 'CSS', percentage: 10, repoCount: 5, color: '#FF8FCB' },
  ],
  personality: {
    title: 'RELENTLESS SHIPPER',
    tagline: 'Builds tools in public and pushes through every season.',
    code: 'ARCH-04 // STEADY PULSE',
    reasons: [
      '268 active coding days across 2026',
      '39-day longest streak without dropping pace',
      '86 merged pull requests shipped to production',
    ],
  },
};
