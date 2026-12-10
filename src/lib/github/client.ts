import type {
  ContributionDay,
  DevPersonalityResult,
  GitHubRecapData,
  LanguageShare,
  RepoSummary,
} from '@/types/recap';

export type FetchStage =
  | 'profile'
  | 'repositories'
  | 'contributions'
  | 'activity'
  | 'building';

export class GitHubFetchError extends Error {
  code: 'NOT_FOUND' | 'ORG_ACCOUNT' | 'RATE_LIMITED' | 'AUTH_INVALID' | 'NETWORK' | 'API_ERROR';
  resetAt?: Date;

  constructor(
    code: GitHubFetchError['code'],
    message: string,
    resetAt?: Date
  ) {
    super(message);
    this.name = 'GitHubFetchError';
    this.code = code;
    this.resetAt = resetAt;
  }
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const LANG_COLORS: Record<string, string> = {
  TypeScript: '#29C7D9',
  JavaScript: '#F5D867',
  Python: '#4ADE80',
  Rust: '#FF4A12',
  Go: '#38BDF8',
  Java: '#FB923C',
  'C++': '#F472B6',
  C: '#94A3B8',
  'C#': '#A3E635',
  Swift: '#F97316',
  Kotlin: '#2DD4BF',
  Ruby: '#E11D48',
  PHP: '#60A5FA',
  CSS: '#FF8FCB',
  HTML: '#FF6B4A',
  Shell: '#86EFAC',
  Dart: '#06B6D4',
  Vue: '#34D399',
  Svelte: '#FF3E00',
};

function getPeriodLabel(): string {
  const now = new Date();
  const year = 2026;
  if (now.getFullYear() > year) {
    return 'Jan 1 – Dec 31, 2026';
  }
  const endMonth = MONTH_NAMES[now.getMonth()].slice(0, 3);
  return `Jan 1 – ${endMonth} ${now.getDate()}, 2026`;
}

export function deriveCalendarStats(days: ContributionDay[]): {
  total: number;
  activeDays: number;
  longestStreak: number;
  currentStreak: number;
  monthly: number[];
  weekdays: number[];
  busiestDay: { date: string; count: number } | null;
  busiestMonth: { month: string; count: number } | null;
} {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let total = 0;
  let activeDays = 0;
  let longestStreak = 0;
  let running = 0;
  const monthly = new Array<number>(12).fill(0);
  const weekdays = new Array<number>(7).fill(0);
  let busiestDay: { date: string; count: number } | null = null;

  for (const day of sorted) {
    total += day.count;
    const m = Number(day.date.slice(5, 7)) - 1;
    if (m >= 0 && m < 12) monthly[m] += day.count;

    // Parse YYYY-MM-DD in UTC so timezone never shifts weekday
    const dt = new Date(`${day.date}T00:00:00Z`);
    if (!Number.isNaN(dt.getTime())) {
      weekdays[dt.getUTCDay()] += day.count;
    }

    if (day.count > 0) {
      activeDays++;
      running++;
      if (running > longestStreak) longestStreak = running;
      if (!busiestDay || day.count > busiestDay.count) {
        busiestDay = { date: day.date, count: day.count };
      }
    } else {
      running = 0;
    }
  }

  // Current streak ending at the most recent non-future date
  const todayIso = new Date().toISOString().slice(0, 10);
  let currentStreak = 0;
  for (let i = sorted.length - 1; i >= 0; i--) {
    if (sorted[i].date > todayIso) continue;
    if (sorted[i].count > 0) {
      currentStreak++;
    } else {
      // Allow today to still be 0 if yesterday had activity
      if (sorted[i].date === todayIso && currentStreak === 0) continue;
      break;
    }
  }

  let busiestMonth: { month: string; count: number } | null = null;
  monthly.forEach((count, idx) => {
    if (count > 0 && (!busiestMonth || count > busiestMonth.count)) {
      busiestMonth = { month: MONTH_NAMES[idx], count };
    }
  });

  return {
    total,
    activeDays,
    longestStreak,
    currentStreak,
    monthly,
    weekdays,
    busiestDay,
    busiestMonth,
  };
}

export function deriveLanguagesFromRepos(repos: RepoSummary[]): LanguageShare[] {
  const counts = new Map<string, number>();
  const repoCounts = new Map<string, number>();

  for (const r of repos) {
    if (!r.language) continue;
    // Weight repos pushed in 2026 slightly higher so 2026 preferences shine through
    const weight = r.pushedAt.startsWith('2026-') ? 3 : 1;
    counts.set(r.language, (counts.get(r.language) ?? 0) + weight);
    repoCounts.set(r.language, (repoCounts.get(r.language) ?? 0) + 1);
  }

  const totalWeight = Array.from(counts.values()).reduce((a, b) => a + b, 0);
  if (totalWeight === 0) return [];

  const fallbackPalette = ['#29C7D9', '#FF4A12', '#D6FF38', '#FF8FCB', '#FFA51F', '#A8F0C6'];
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, weight], idx) => ({
      name,
      percentage: Math.max(1, Math.round((weight / totalWeight) * 100)),
      repoCount: repoCounts.get(name) ?? 1,
      color: LANG_COLORS[name] ?? fallbackPalette[idx % fallbackPalette.length],
    }));
}

export function derivePersonality(data: {
  contributions: number | null;
  activeDays: number | null;
  longestStreak: number | null;
  weekdays: number[] | null;
  prsOpened: number | null;
  prsMerged: number | null;
  totalStars: number;
  languages: LanguageShare[];
  reposCreated2026: number | null;
}): DevPersonalityResult | null {
  const totalActivity = (data.contributions ?? 0) + data.totalStars + (data.prsOpened ?? 0) * 5;
  if (totalActivity < 15 && data.languages.length < 2) {
    return null;
  }

  const reasons: string[] = [];
  if (data.activeDays && data.activeDays >= 10) {
    reasons.push(`${data.activeDays} active days logged across 2026`);
  }
  if (data.longestStreak && data.longestStreak >= 5) {
    reasons.push(`${data.longestStreak}-day longest unbroken streak`);
  }
  if (data.prsMerged && data.prsMerged >= 3) {
    reasons.push(`${data.prsMerged} pull requests merged in 2026`);
  } else if (data.totalStars >= 10) {
    reasons.push(`${data.totalStars.toLocaleString('en-US')} total stars earned on public repos`);
  }
  if (data.languages.length >= 2) {
    reasons.push(`Shipped across ${data.languages.length} languages led by ${data.languages[0].name}`);
  }
  if (data.reposCreated2026 && data.reposCreated2026 >= 3) {
    reasons.push(`Launched ${data.reposCreated2026} new public repositories in 2026`);
  }

  // Deterministic rule-based archetype selection
  const weekendRatio =
    data.weekdays && data.contributions && data.contributions > 0
      ? (data.weekdays[0] + data.weekdays[6]) / data.contributions
      : 0;

  if ((data.longestStreak ?? 0) >= 30 || (data.activeDays ?? 0) >= 220) {
    return {
      title: 'RELENTLESS SHIPPER',
      tagline: 'Shows up week after week and turns momentum into shipped code.',
      code: 'ARCH-01 // STEADY PULSE',
      reasons: reasons.slice(0, 3),
    };
  }

  if ((data.prsMerged ?? 0) >= 25 || (data.prsOpened ?? 0) >= 30) {
    return {
      title: 'MERGE CATALYST',
      tagline: 'Drives projects forward with pull requests, reviews, and clean diffs.',
      code: 'ARCH-02 // COLLABORATOR',
      reasons: reasons.slice(0, 3),
    };
  }

  if (weekendRatio >= 0.34 && (data.contributions ?? 0) >= 40) {
    return {
      title: 'WEEKEND HACKER',
      tagline: 'Turns quiet Saturdays and Sundays into bold side-project sprints.',
      code: 'ARCH-03 // INDIE SPIRIT',
      reasons: reasons.slice(0, 3),
    };
  }

  if (data.languages.length >= 4) {
    return {
      title: 'STACK POLYGLOT',
      tagline: 'Moves fluidly across runtimes and picks the sharpest tool for each build.',
      code: 'ARCH-04 // MULTI-STACK',
      reasons: reasons.slice(0, 3),
    };
  }

  if (data.totalStars >= 150) {
    return {
      title: 'COMMUNITY MAGNET',
      tagline: 'Builds open-source work that other developers bookmark and rely on.',
      code: 'ARCH-05 // STAR BUILDER',
      reasons: reasons.slice(0, 3),
    };
  }

  return {
    title: 'FOCUSED CRAFTER',
    tagline: 'Deliberate commits, sharp focus, and steady progress across 2026.',
    code: 'ARCH-06 // DEEP WORK',
    reasons: reasons.length > 0 ? reasons.slice(0, 3) : ['Built and maintained public repositories in 2026'],
  };
}

/**
 * Authenticated client-side GraphQL query using an optional user-supplied PAT.
 * Token is sent ONLY directly from the user's browser to api.github.com/graphql.
 */
async function fetchViaGraphQL(
  username: string,
  token: string,
  onStage?: (stage: FetchStage) => void
): Promise<GitHubRecapData> {
  onStage?.('profile');
  const query = `
    query($login: String!) {
      user(login: $login) {
        databaseId
        login
        name
        avatarUrl
        bio
        company
        location
        websiteUrl
        createdAt
        url
        followers { totalCount }
        following { totalCount }
        repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, orderBy: { field: PUSHED_AT, direction: DESC }) {
          totalCount
          nodes {
            name
            nameWithOwner
            description
            stargazerCount
            forkCount
            isFork
            createdAt
            pushedAt
            url
            primaryLanguage { name color }
            issues(states: OPEN) { totalCount }
            repositoryTopics(first: 5) { nodes { topic { name } } }
          }
        }
        contributionsCollection(from: "2026-01-01T00:00:00Z", to: "2026-12-31T23:59:59Z") {
          totalCommitContributions
          totalPullRequestContributions
          totalIssueContributions
          totalPullRequestReviewContributions
          totalRepositoryContributions
          restrictedContributionsCount
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
      }
      mergedPrs: search(query: "author:${username} is:pr is:merged merged:2026-01-01..2026-12-31", type: ISSUE, first: 1) {
        issueCount
      }
    }
  `;

  let res: Response;
  try {
    res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ query, variables: { login: username } }),
    });
  } catch {
    throw new GitHubFetchError('NETWORK', 'Could not reach GitHub. Check your internet connection and try again.');
  }

  if (res.status === 401) {
    throw new GitHubFetchError('AUTH_INVALID', 'Your GitHub token was rejected. Check the token or clear it to use public mode.');
  }
  if (res.status === 403 || res.status === 429) {
    const reset = res.headers.get('x-ratelimit-reset');
    throw new GitHubFetchError(
      'RATE_LIMITED',
      'GitHub API rate limit reached for this token.',
      reset ? new Date(Number(reset) * 1000) : undefined
    );
  }

  const json = await res.json();
  if (json.errors?.length && !json.data?.user) {
    const msg = String(json.errors[0]?.message ?? '');
    if (/Could not resolve to a User/i.test(msg)) {
      throw new GitHubFetchError('NOT_FOUND', `No GitHub user found for "@${username}". Organizations are not supported.`);
    }
    throw new GitHubFetchError('API_ERROR', msg || 'GitHub GraphQL returned an error.');
  }

  const user = json.data?.user;
  if (!user) {
    throw new GitHubFetchError('NOT_FOUND', `GitHub user "@${username}" was not found.`);
  }

  onStage?.('building');

  const rawRepos = (user.repositories?.nodes ?? []) as Array<{
    name: string;
    nameWithOwner: string;
    description: string | null;
    stargazerCount: number;
    forkCount: number;
    isFork: boolean;
    createdAt: string;
    pushedAt: string;
    url: string;
    primaryLanguage: { name: string; color: string | null } | null;
    issues: { totalCount: number };
    repositoryTopics: { nodes: Array<{ topic: { name: string } }> };
  }>;

  const ownRepos: RepoSummary[] = rawRepos
    .filter((r) => !r.isFork)
    .map((r) => ({
      name: r.name,
      fullName: r.nameWithOwner,
      description: r.description,
      language: r.primaryLanguage?.name ?? null,
      stars: r.stargazerCount,
      forks: r.forkCount,
      openIssues: r.issues?.totalCount ?? 0,
      createdAt: r.createdAt,
      pushedAt: r.pushedAt,
      url: r.url,
      isFork: r.isFork,
      topics: r.repositoryTopics?.nodes?.map((t) => t.topic.name) ?? [],
    }));

  const cc = user.contributionsCollection;
  const levelMap: Record<string, 0 | 1 | 2 | 3 | 4> = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };

  const calendarDays: ContributionDay[] = [];
  for (const week of cc.contributionCalendar.weeks ?? []) {
    for (const d of week.contributionDays ?? []) {
      if (String(d.date).startsWith('2026-')) {
        calendarDays.push({
          date: d.date,
          count: d.contributionCount,
          level: levelMap[d.contributionLevel] ?? 0,
        });
      }
    }
  }

  const calStats = deriveCalendarStats(calendarDays);
  const totalStars = ownRepos.reduce((sum, r) => sum + r.stars, 0);
  const totalForks = ownRepos.reduce((sum, r) => sum + r.forks, 0);
  const sortedByStars = [...ownRepos].sort((a, b) => b.stars - a.stars);
  const active2026Repos = ownRepos
    .filter((r) => r.pushedAt.startsWith('2026-'))
    .sort((a, b) => b.stars + b.forks * 2 - (a.stars + a.forks * 2));

  const mostStarredRepo = sortedByStars[0] ?? null;
  const biggestProject =
    active2026Repos.find((r) => r.name !== mostStarredRepo?.name) ??
    active2026Repos[0] ??
    mostStarredRepo;

  const languages = deriveLanguagesFromRepos(ownRepos);
  const mergedCount = typeof json.data?.mergedPrs?.issueCount === 'number'
    ? json.data.mergedPrs.issueCount
    : null;

  const personality = derivePersonality({
    contributions: cc.contributionCalendar.totalContributions,
    activeDays: calStats.activeDays,
    longestStreak: calStats.longestStreak,
    weekdays: calStats.weekdays,
    prsOpened: cc.totalPullRequestContributions,
    prsMerged: mergedCount,
    totalStars,
    languages,
    reposCreated2026: cc.totalRepositoryContributions,
  });

  return {
    isSample: false,
    fetchedAt: new Date().toISOString(),
    periodLabel: getPeriodLabel(),
    hasAuthToken: true,
    warnings: [],
    profile: {
      id: user.databaseId ?? 0,
      username: user.login,
      name: user.name ?? null,
      avatarUrl: user.avatarUrl ?? null,
      bio: user.bio ?? null,
      company: user.company ?? null,
      location: user.location ?? null,
      blog: user.websiteUrl ?? null,
      followers: user.followers?.totalCount ?? 0,
      following: user.following?.totalCount ?? 0,
      publicRepos: user.repositories?.totalCount ?? ownRepos.length,
      createdAt: user.createdAt,
      profileUrl: user.url,
    },
    contributions2026: { value: cc.contributionCalendar.totalContributions, source: 'github-graphql' },
    privateContributions2026:
      cc.restrictedContributionsCount > 0
        ? { value: cc.restrictedContributionsCount, source: 'github-graphql', note: 'Includes private contributions enabled on your profile' }
        : null,
    calendarDays,
    monthlyContributions: calStats.monthly,
    weekdayContributions: calStats.weekdays,
    activeDays: { value: calStats.activeDays, source: 'derived' },
    longestStreak: { value: calStats.longestStreak, source: 'derived' },
    currentStreak: { value: calStats.currentStreak, source: 'derived' },
    busiestDay: calStats.busiestDay ? { value: calStats.busiestDay, source: 'derived' } : null,
    busiestMonth: calStats.busiestMonth ? { value: calStats.busiestMonth, source: 'derived' } : null,
    commits2026: { value: cc.totalCommitContributions, source: 'github-graphql' },
    prsOpened2026: { value: cc.totalPullRequestContributions, source: 'github-graphql' },
    prsMerged2026: mergedCount !== null ? { value: mergedCount, source: 'github-graphql' } : null,
    issuesOpened2026: { value: cc.totalIssueContributions, source: 'github-graphql' },
    prReviews2026: { value: cc.totalPullRequestReviewContributions, source: 'github-graphql' },
    reposCreated2026: { value: cc.totalRepositoryContributions, source: 'github-graphql' },
    totalStars: { value: totalStars, source: 'github-graphql', note: 'All-time across public repositories' },
    totalForks: { value: totalForks, source: 'github-graphql', note: 'All-time across public repositories' },
    mostStarredRepo,
    biggestProject,
    topRepos: sortedByStars.slice(0, 6),
    languages,
    personality,
  };
}

/**
 * 100% client-side public GitHub data collector.
 * Uses official GitHub REST APIs + public contribution graph calendar,
 * with honest null values whenever a metric cannot be retrieved.
 */
export async function fetchGitHubRecapData(
  username: string,
  options?: {
    token?: string;
    onStage?: (stage: FetchStage) => void;
  }
): Promise<GitHubRecapData> {
  const token = options?.token?.trim();
  if (token) {
    return fetchViaGraphQL(username, token, options?.onStage);
  }

  const headers: HeadersInit = { Accept: 'application/vnd.github+json' };
  const warnings: string[] = [];

  options?.onStage?.('profile');
  let userRes: Response;
  try {
    userRes = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers });
  } catch {
    throw new GitHubFetchError('NETWORK', 'Network error while contacting GitHub. Check your connection and try again.');
  }

  if (userRes.status === 404) {
    throw new GitHubFetchError('NOT_FOUND', `GitHub account "@${username}" was not found.`);
  }
  if (userRes.status === 403 || userRes.status === 429) {
    const reset = userRes.headers.get('x-ratelimit-reset');
    const resetDate = reset ? new Date(Number(reset) * 1000) : undefined;
    throw new GitHubFetchError(
      'RATE_LIMITED',
      'GitHub public rate limit (60 requests/hour) reached for your IP. Wait a few minutes or add an optional GitHub token below.',
      resetDate
    );
  }
  if (!userRes.ok) {
    throw new GitHubFetchError('API_ERROR', `GitHub returned HTTP ${userRes.status}. Please try again.`);
  }

  const userJson = await userRes.json();
  if (userJson.type === 'Organization') {
    throw new GitHubFetchError(
      'ORG_ACCOUNT',
      `"@${username}" is a GitHub Organization. My Recaps is designed for personal developer accounts.`
    );
  }

  options?.onStage?.('repositories');
  const [reposRes, calendarRes, prOpenRes, prMergedRes, issueRes] = await Promise.all([
    fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=pushed&per_page=100`, { headers }).catch(() => null),
    fetch(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(username)}?y=2026`).catch(() => null),
    fetch(`https://api.github.com/search/issues?q=author:${encodeURIComponent(username)}+type:pr+created:2026-01-01..2026-12-31&per_page=1`, { headers }).catch(() => null),
    fetch(`https://api.github.com/search/issues?q=author:${encodeURIComponent(username)}+type:pr+is:merged+merged:2026-01-01..2026-12-31&per_page=1`, { headers }).catch(() => null),
    fetch(`https://api.github.com/search/issues?q=author:${encodeURIComponent(username)}+type:issue+created:2026-01-01..2026-12-31&per_page=1`, { headers }).catch(() => null),
  ]);

  options?.onStage?.('contributions');

  const rawRepos = reposRes && reposRes.ok ? ((await reposRes.json()) as Array<Record<string, unknown>>) : [];
  const ownRepos: RepoSummary[] = rawRepos
    .filter((r) => !r.fork)
    .map((r) => ({
      name: String(r.name ?? ''),
      fullName: String(r.full_name ?? ''),
      description: r.description ? String(r.description) : null,
      language: r.language ? String(r.language) : null,
      stars: Number(r.stargazers_count ?? 0),
      forks: Number(r.forks_count ?? 0),
      openIssues: Number(r.open_issues_count ?? 0),
      createdAt: String(r.created_at ?? ''),
      pushedAt: String(r.pushed_at ?? ''),
      url: String(r.html_url ?? ''),
      isFork: Boolean(r.fork),
      topics: Array.isArray(r.topics) ? (r.topics as string[]) : [],
    }));

  let calendarDays: ContributionDay[] | null = null;
  let calStats: ReturnType<typeof deriveCalendarStats> | null = null;

  if (calendarRes && calendarRes.ok) {
    try {
      const calJson = await calendarRes.json();
      if (Array.isArray(calJson.contributions) && calJson.contributions.length > 0) {
        calendarDays = calJson.contributions
          .filter((d: { date?: string }) => typeof d.date === 'string' && d.date.startsWith('2026-'))
          .map((d: { date: string; count?: number; level?: number }) => ({
            date: d.date,
            count: Number(d.count ?? 0),
            level: (Math.min(4, Math.max(0, Number(d.level ?? 0))) as 0 | 1 | 2 | 3 | 4),
          }));
        if (calendarDays && calendarDays.length > 0) {
          calStats = deriveCalendarStats(calendarDays);
        }
      }
    } catch {
      calendarDays = null;
    }
  }

  if (!calStats) {
    warnings.push(
      'Public contribution calendar could not be loaded. Calendar-based cards were omitted instead of showing fake zeros.'
    );
  }

  options?.onStage?.('activity');

  const readSearchCount = async (res: Response | null): Promise<number | null> => {
    if (!res || !res.ok) return null;
    try {
      const j = await res.json();
      return typeof j.total_count === 'number' ? j.total_count : null;
    } catch {
      return null;
    }
  };

  const [prsOpened, prsMerged, issuesOpened] = await Promise.all([
    readSearchCount(prOpenRes),
    readSearchCount(prMergedRes),
    readSearchCount(issueRes),
  ]);

  if (prsOpened === null || issuesOpened === null) {
    warnings.push('GitHub Search rate limit restricted PR/issue counts; unavailable counts are omitted.');
  }

  options?.onStage?.('building');

  const totalStars = ownRepos.reduce((sum, r) => sum + r.stars, 0);
  const totalForks = ownRepos.reduce((sum, r) => sum + r.forks, 0);
  const reposCreated2026 = ownRepos.filter((r) => r.createdAt.startsWith('2026-')).length;

  const sortedByStars = [...ownRepos].sort((a, b) => b.stars - a.stars);
  const active2026 = ownRepos
    .filter((r) => r.pushedAt.startsWith('2026-'))
    .sort((a, b) => b.stars + b.forks * 2 - (a.stars + a.forks * 2));

  const mostStarredRepo = sortedByStars[0] ?? null;
  const biggestProject =
    active2026.find((r) => r.name !== mostStarredRepo?.name) ??
    active2026[0] ??
    mostStarredRepo;

  const languages = deriveLanguagesFromRepos(ownRepos);

  const personality = derivePersonality({
    contributions: calStats?.total ?? null,
    activeDays: calStats?.activeDays ?? null,
    longestStreak: calStats?.longestStreak ?? null,
    weekdays: calStats?.weekdays ?? null,
    prsOpened,
    prsMerged,
    totalStars,
    languages,
    reposCreated2026,
  });

  return {
    isSample: false,
    fetchedAt: new Date().toISOString(),
    periodLabel: getPeriodLabel(),
    hasAuthToken: false,
    warnings,
    profile: {
      id: Number(userJson.id ?? 0),
      username: String(userJson.login ?? username),
      name: userJson.name ? String(userJson.name) : null,
      avatarUrl: userJson.avatar_url ? String(userJson.avatar_url) : null,
      bio: userJson.bio ? String(userJson.bio) : null,
      company: userJson.company ? String(userJson.company) : null,
      location: userJson.location ? String(userJson.location) : null,
      blog: userJson.blog ? String(userJson.blog) : null,
      followers: Number(userJson.followers ?? 0),
      following: Number(userJson.following ?? 0),
      publicRepos: Number(userJson.public_repos ?? ownRepos.length),
      createdAt: String(userJson.created_at ?? '2020-01-01T00:00:00Z'),
      profileUrl: String(userJson.html_url ?? `https://github.com/${username}`),
    },
    contributions2026: calStats
      ? { value: calStats.total, source: 'github-public-calendar' }
      : null,
    privateContributions2026: null,
    calendarDays,
    monthlyContributions: calStats?.monthly ?? null,
    weekdayContributions: calStats?.weekdays ?? null,
    activeDays: calStats ? { value: calStats.activeDays, source: 'derived' } : null,
    longestStreak: calStats ? { value: calStats.longestStreak, source: 'derived' } : null,
    currentStreak: calStats ? { value: calStats.currentStreak, source: 'derived' } : null,
    busiestDay: calStats?.busiestDay ? { value: calStats.busiestDay, source: 'derived' } : null,
    busiestMonth: calStats?.busiestMonth ? { value: calStats.busiestMonth, source: 'derived' } : null,
    commits2026: null, // Reliably exposed only via GraphQL with token
    prsOpened2026: prsOpened !== null ? { value: prsOpened, source: 'github-rest' } : null,
    prsMerged2026: prsMerged !== null ? { value: prsMerged, source: 'github-rest' } : null,
    issuesOpened2026: issuesOpened !== null ? { value: issuesOpened, source: 'github-rest' } : null,
    prReviews2026: null, // GraphQL-only
    reposCreated2026: { value: reposCreated2026, source: 'github-rest' },
    totalStars: { value: totalStars, source: 'github-rest', note: 'All-time across public repositories' },
    totalForks: { value: totalForks, source: 'github-rest', note: 'All-time across public repositories' },
    mostStarredRepo,
    biggestProject,
    topRepos: sortedByStars.slice(0, 6),
    languages,
    personality,
  };
}
