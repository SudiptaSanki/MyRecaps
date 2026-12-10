import { unzipSync, strFromU8 } from 'fflate';
import type { GitHubRecapData, LanguageShare, SocialRecapExtras } from '@/types/recap';

export interface ParsedSocialUpload {
  platform: 'linkedin' | 'x';
  sourceFileName: string;
  totalImpressions: number | null;
  totalPosts: number | null;
  totalEngagements: number | null;
  totalLikes: number | null;
  totalComments: number | null;
  totalReposts: number | null;
  topPostText: string | null;
  topPostViews: number | null;
  topPostUrl: string | null;
  topPostDate: string | null;
  monthlyActivity: number[] | null; // length 12
  summaryNote: string;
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

function parseNumeric(raw: unknown): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  const cleaned = String(raw ?? '')
    .replace(/[,%\s]/g, '')
    .trim();
  if (!cleaned) return 0;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

/** Simple RFC-4180 compliant CSV parser handling quoted commas & newlines */
export function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.length > 0));
}

function extractMonthIndex(dateStr: string): number | null {
  if (!dateStr) return null;
  const iso = dateStr.match(/\b(202[0-9])-(\d{2})-(\d{2})\b/);
  if (iso) return Number(iso[2]) - 1;
  const slash = dateStr.match(/\b(\d{1,2})\/(\d{1,2})\/(202[0-9])\b/);
  if (slash) return Number(slash[1]) - 1;
  const dt = new Date(dateStr);
  if (!Number.isNaN(dt.getTime())) return dt.getMonth();
  return null;
}

/**
 * Lightweight zero-dependency .xlsx sheet reader using fflate (already bundled!).
 * Extracts rows from all worksheets inside a LinkedIn Creator Analytics .xlsx export.
 */
export function extractXlsxSheets(bytes: Uint8Array): Record<string, string[][]> {
  const files = unzipSync(bytes);
  const sharedStrings: string[] = [];

  const ssBytes = files['xl/sharedStrings.xml'];
  if (ssBytes) {
    const xml = strFromU8(ssBytes);
    const siMatches = xml.match(/<si[\s\S]*?<\/si>/g) ?? [];
    for (const si of siMatches) {
      const tMatches = [...si.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)];
      const combined = tMatches
        .map((m) =>
          m[1]
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
        )
        .join('');
      sharedStrings.push(combined);
    }
  }

  const colIndexFromRef = (ref: string): number => {
    const letters = ref.replace(/\d+/g, '').toUpperCase();
    let idx = 0;
    for (let i = 0; i < letters.length; i++) {
      idx = idx * 26 + (letters.charCodeAt(i) - 64);
    }
    return Math.max(0, idx - 1);
  };

  // Map sheet names if workbook.xml exists
  const sheetNames: string[] = [];
  const wbBytes = files['xl/workbook.xml'];
  if (wbBytes) {
    const wbXml = strFromU8(wbBytes);
    for (const m of wbXml.matchAll(/<sheet[^>]*name="([^"]+)"/g)) {
      sheetNames.push(m[1]);
    }
  }

  const result: Record<string, string[][]> = {};
  const sheetPaths = Object.keys(files)
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
    .sort((a, b) => {
      const na = Number(a.match(/sheet(\d+)/i)?.[1] ?? 0);
      const nb = Number(b.match(/sheet(\d+)/i)?.[1] ?? 0);
      return na - nb;
    });

  sheetPaths.forEach((sp, sIdx) => {
    const xml = strFromU8(files[sp]);
    const rows: string[][] = [];
    const rowMatches = xml.match(/<row[\s\S]*?<\/row>/g) ?? [];

    for (const rXml of rowMatches) {
      const cells: string[] = [];
      const cellMatches = rXml.match(/<c\b[^>]*>[\s\S]*?<\/c>/g) ?? [];
      for (const cXml of cellMatches) {
        const refMatch = cXml.match(/r="([A-Z]+\d+)"/i);
        const typeMatch = cXml.match(/t="([^"]+)"/);
        const col = refMatch ? colIndexFromRef(refMatch[1]) : cells.length;
        const type = typeMatch?.[1] ?? '';

        let val = '';
        if (type === 's') {
          const v = cXml.match(/<v>([^<]*)<\/v>/)?.[1];
          val = v !== undefined ? sharedStrings[Number(v)] ?? '' : '';
        } else if (type === 'inlineStr') {
          val = [...cXml.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((m) => m[1]).join('');
        } else {
          val = cXml.match(/<v>([^<]*)<\/v>/)?.[1] ?? '';
        }

        while (cells.length < col) cells.push('');
        cells[col] = val.trim();
      }
      if (cells.some((c) => c.length > 0)) {
        rows.push(cells);
      }
    }

    const name = sheetNames[sIdx] ?? `Sheet${sIdx + 1}`;
    result[name] = rows;
  });

  return result;
}

/**
 * Parses a LinkedIn Analytics `.xlsx` export OR LinkedIn `Shares.csv` export locally in browser.
 */
export function parseLinkedInExportBytes(
  bytes: Uint8Array,
  fileName: string
): ParsedSocialUpload {
  const lowerName = fileName.toLowerCase();

  let totalImpressions = 0;
  let totalEngagements = 0;
  let totalPosts = 0;
  let topPostViews = 0;
  let topPostText: string | null = null;
  let topPostUrl: string | null = null;
  let topPostDate: string | null = null;
  const monthly = new Array<number>(12).fill(0);
  let hasMonthly = false;

  if (lowerName.endsWith('.xlsx')) {
    const sheets = extractXlsxSheets(bytes);
    const entries = Object.entries(sheets);
    if (entries.length === 0) {
      throw new Error('Could not read any sheets from this LinkedIn .xlsx file.');
    }

    for (const [sheetName, rows] of entries) {
      const sn = sheetName.toLowerCase();

      // DISCOVERY sheet: key-value summary ("Impressions", "Members reached")
      if (sn.includes('discover') || sn.includes('overview')) {
        for (const r of rows) {
          const k = (r[0] ?? '').toLowerCase();
          if (k.includes('impression') && r[1]) {
            totalImpressions = Math.max(totalImpressions, parseNumeric(r[1]));
          }
        }
      }

      // ENGAGEMENT sheet: Date | Impressions | Engagements
      if (sn.includes('engage')) {
        const headerIdx = rows.findIndex((r) =>
          r.some((c) => c.toLowerCase().includes('impression') || c.toLowerCase().includes('date'))
        );
        if (headerIdx !== -1) {
          const hdr = rows[headerIdx].map((h) => h.toLowerCase());
          const dateCol = hdr.findIndex((h) => h.includes('date'));
          const impCol = hdr.findIndex((h) => h.includes('impression'));
          const engCol = hdr.findIndex((h) => h.includes('engage'));

          let sumImp = 0;
          let sumEng = 0;
          for (let i = headerIdx + 1; i < rows.length; i++) {
            const r = rows[i];
            const imp = impCol >= 0 ? parseNumeric(r[impCol]) : 0;
            const eng = engCol >= 0 ? parseNumeric(r[engCol]) : 0;
            sumImp += imp;
            sumEng += eng;
            const m = dateCol >= 0 ? extractMonthIndex(r[dateCol] ?? '') : null;
            if (m !== null && m >= 0 && m < 12 && imp > 0) {
              monthly[m] += imp;
              hasMonthly = true;
            }
          }
          if (sumImp > totalImpressions) totalImpressions = sumImp;
          if (sumEng > totalEngagements) totalEngagements = sumEng;
        }
      }

      // TOP POSTS sheet: Post URL | Post publish date | Engagements / Impressions
      if (sn.includes('top') || sn.includes('post')) {
        const headerIdx = rows.findIndex((r) =>
          r.some((c) => c.toLowerCase().includes('post url') || c.toLowerCase().includes('impressions'))
        );
        if (headerIdx !== -1) {
          const hdr = rows[headerIdx].map((h) => h.toLowerCase());
          const urlCol = hdr.findIndex((h) => h.includes('url') || h.includes('link'));
          const impCol = hdr.findIndex((h) => h.includes('impression'));
          const dateCol = hdr.findIndex((h) => h.includes('date'));

          const seenUrls = new Set<string>();
          for (let i = headerIdx + 1; i < rows.length; i++) {
            const r = rows[i];
            const url = urlCol >= 0 ? (r[urlCol] ?? '') : '';
            if (url.startsWith('http')) seenUrls.add(url);
            const imp = impCol >= 0 ? parseNumeric(r[impCol]) : 0;
            if (imp > topPostViews) {
              topPostViews = imp;
              topPostUrl = url || topPostUrl;
              topPostDate = dateCol >= 0 ? r[dateCol] || null : null;
            }
          }
          if (seenUrls.size > totalPosts) totalPosts = seenUrls.size;
        }
      }
    }
  } else {
    // CSV export (LinkedIn Shares.csv or CSV analytics)
    const text = strFromU8(bytes);
    const rows = parseCsvRows(text);
    if (rows.length < 2) {
      throw new Error('This CSV file appears to be empty.');
    }
    const hdr = rows[0].map((h) => h.toLowerCase());
    const dateCol = hdr.findIndex((h) => h.includes('date'));
    const textCol = hdr.findIndex((h) => h.includes('commentary') || h.includes('text') || h.includes('post'));
    const impCol = hdr.findIndex((h) => h.includes('impression') || h.includes('view'));
    const engCol = hdr.findIndex((h) => h.includes('engage') || h.includes('like'));
    const urlCol = hdr.findIndex((h) => h.includes('link') || h.includes('url'));

    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const dateStr = dateCol >= 0 ? r[dateCol] ?? '' : '';
      // Prefer 2026 rows if dates span multiple years
      if (dateStr && /\b20\d{2}\b/.test(dateStr) && !dateStr.includes('2026')) {
        continue;
      }
      totalPosts++;
      const imp = impCol >= 0 ? parseNumeric(r[impCol]) : 0;
      const eng = engCol >= 0 ? parseNumeric(r[engCol]) : 0;
      totalImpressions += imp;
      totalEngagements += eng;

      const m = extractMonthIndex(dateStr);
      if (m !== null && m >= 0 && m < 12) {
        monthly[m] += imp > 0 ? imp : 1;
        hasMonthly = true;
      }

      const txt = textCol >= 0 ? r[textCol] ?? '' : '';
      if (imp >= topPostViews && (imp > 0 || (!topPostText && txt))) {
        topPostViews = imp;
        if (txt) topPostText = txt.slice(0, 140);
        if (urlCol >= 0 && r[urlCol]) topPostUrl = r[urlCol];
        if (dateStr) topPostDate = dateStr.slice(0, 10);
      }
    }
  }

  return {
    platform: 'linkedin',
    sourceFileName: fileName,
    totalImpressions: totalImpressions > 0 ? totalImpressions : null,
    totalPosts: totalPosts > 0 ? totalPosts : null,
    totalEngagements: totalEngagements > 0 ? totalEngagements : null,
    totalLikes: null,
    totalComments: null,
    totalReposts: null,
    topPostText,
    topPostViews: topPostViews > 0 ? topPostViews : null,
    topPostUrl,
    topPostDate,
    monthlyActivity: hasMonthly ? monthly : null,
    summaryNote: `Parsed locally from ${fileName}`,
  };
}

/**
 * Parses an X Analytics `.csv` export OR official X Archive `tweets.js` / `.json` locally in browser.
 */
export function parseXExportText(text: string, fileName: string): ParsedSocialUpload {
  const trimmed = text.trim();
  let totalImpressions = 0;
  let totalPosts = 0;
  let totalEngagements = 0;
  let totalLikes = 0;
  let totalComments = 0;
  let totalReposts = 0;
  let topPostViews = 0;
  let topPostScore = -1;
  let topPostText: string | null = null;
  let topPostUrl: string | null = null;
  let topPostDate: string | null = null;
  const monthly = new Array<number>(12).fill(0);
  let hasMonthly = false;

  // Case 1: Official X Archive `tweets.js` (starts with `window.YTD.tweets.part0 = [...]` or pure JSON array)
  if (
    fileName.toLowerCase().endsWith('.js') ||
    fileName.toLowerCase().endsWith('.json') ||
    trimmed.startsWith('window.YTD.') ||
    trimmed.startsWith('[')
  ) {
    const jsonPart = trimmed.replace(/^window\.YTD\.[a-zA-Z0-9_.]+\s*=\s*/, '').replace(/;\s*$/, '');
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonPart);
    } catch {
      throw new Error('Could not parse this tweets.js / JSON file. Make sure you uploaded data/tweets.js from your X archive.');
    }
    if (!Array.isArray(parsed)) {
      throw new Error('Unexpected X archive structure—expected a list of tweets.');
    }

    for (const entry of parsed) {
      const tw = (entry && typeof entry === 'object' && 'tweet' in entry
        ? (entry as { tweet: Record<string, unknown> }).tweet
        : entry) as Record<string, unknown>;
      if (!tw) continue;

      const created = String(tw.created_at ?? '');
      if (created && !created.includes('2026')) continue;

      const fullText = String(tw.full_text ?? tw.text ?? '').trim();
      // Skip pure retweets of others when counting original posts
      if (fullText.startsWith('RT @')) continue;

      totalPosts++;
      const likes = parseNumeric(tw.favorite_count);
      const rts = parseNumeric(tw.retweet_count);
      const views = parseNumeric(tw.views ?? tw.impression_count);
      totalLikes += likes;
      totalReposts += rts;
      totalEngagements += likes + rts;
      totalImpressions += views;

      const m = extractMonthIndex(created);
      if (m !== null && m >= 0 && m < 12) {
        monthly[m] += 1;
        hasMonthly = true;
      }

      const score = views > 0 ? views : likes * 3 + rts * 5;
      if (score > topPostScore) {
        topPostScore = score;
        topPostViews = views;
        topPostText = fullText.slice(0, 150);
        topPostDate = created ? new Date(created).toISOString().slice(0, 10) : null;
      }
    }

    if (totalPosts === 0) {
      throw new Error('No 2026 original posts were found inside this X archive file.');
    }
  } else {
    // Case 2: X Analytics `.csv` export
    const rows = parseCsvRows(trimmed);
    if (rows.length < 2) {
      throw new Error('This X Analytics CSV appears to be empty.');
    }
    const hdr = rows[0].map((h) => h.toLowerCase());
    const textCol = hdr.findIndex((h) => h.includes('post text') || h.includes('tweet text') || h === 'text');
    const impCol = hdr.findIndex((h) => h.includes('impression') || h.includes('view'));
    const engCol = hdr.findIndex((h) => h === 'engagements' || h.includes('engagement'));
    const likeCol = hdr.findIndex((h) => h.includes('like'));
    const replyCol = hdr.findIndex((h) => h.includes('repl'));
    const rtCol = hdr.findIndex((h) => h.includes('repost') || h.includes('retweet'));
    const dateCol = hdr.findIndex((h) => h.includes('date') || h.includes('time'));
    const urlCol = hdr.findIndex((h) => h.includes('permalink') || h.includes('link') || h.includes('url'));

    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const dateStr = dateCol >= 0 ? r[dateCol] ?? '' : '';
      if (dateStr && /\b20\d{2}\b/.test(dateStr) && !dateStr.includes('2026')) {
        continue;
      }

      totalPosts++;
      const imp = impCol >= 0 ? parseNumeric(r[impCol]) : 0;
      const eng = engCol >= 0 ? parseNumeric(r[engCol]) : 0;
      const likes = likeCol >= 0 ? parseNumeric(r[likeCol]) : 0;
      const replies = replyCol >= 0 ? parseNumeric(r[replyCol]) : 0;
      const rts = rtCol >= 0 ? parseNumeric(r[rtCol]) : 0;

      totalImpressions += imp;
      totalLikes += likes;
      totalComments += replies;
      totalReposts += rts;
      totalEngagements += eng > 0 ? eng : likes + replies + rts;

      const m = extractMonthIndex(dateStr);
      if (m !== null && m >= 0 && m < 12) {
        monthly[m] += imp > 0 ? imp : 1;
        hasMonthly = true;
      }

      const score = imp > 0 ? imp : likes * 3 + rts * 5;
      if (score > topPostScore) {
        topPostScore = score;
        topPostViews = imp;
        if (textCol >= 0 && r[textCol]) topPostText = r[textCol].slice(0, 150);
        if (urlCol >= 0 && r[urlCol]) topPostUrl = r[urlCol];
        if (dateStr) topPostDate = dateStr.slice(0, 10);
      }
    }
  }

  return {
    platform: 'x',
    sourceFileName: fileName,
    totalImpressions: totalImpressions > 0 ? totalImpressions : null,
    totalPosts: totalPosts > 0 ? totalPosts : null,
    totalEngagements: totalEngagements > 0 ? totalEngagements : null,
    totalLikes: totalLikes > 0 ? totalLikes : null,
    totalComments: totalComments > 0 ? totalComments : null,
    totalReposts: totalReposts > 0 ? totalReposts : null,
    topPostText,
    topPostViews: topPostViews > 0 ? topPostViews : null,
    topPostUrl,
    topPostDate,
    monthlyActivity: hasMonthly ? monthly : null,
    summaryNote: `Parsed locally from ${fileName}`,
  };
}

export interface SocialRecapFormInput {
  platform: 'linkedin' | 'x';
  handle: string;
  displayName: string;
  bio: string;
  avatarDataUrl: string | null;
  followers: number | null;
  totalImpressions: number | null;
  totalPosts: number | null;
  totalLikes: number | null;
  totalComments: number | null;
  totalReposts: number | null;
  totalEngagements: number | null;
  topPostText: string;
  topPostViews: number | null;
  topPostUrl: string | null;
  monthlyActivity: number[] | null;
  sourceFileName: string | null;
}

/**
 * Converts parsed/entered LinkedIn or X stats into our unified RecapData object
 * so ALL 8 Designer Video Packs, Studio tools, QR codes, and smooth 30fps Video Export work identically!
 */
export function buildSocialRecapData(input: SocialRecapFormInput): GitHubRecapData {
  const cleanHandle = input.handle
    .trim()
    .replace(/^https?:\/\/(www\.)?(linkedin\.com\/in\/|x\.com\/|twitter\.com\/)/i, '')
    .replace(/^@/, '')
    .replace(/\/.*$/, '') || 'creator';

  const profileUrl =
    input.platform === 'linkedin'
      ? `https://www.linkedin.com/in/${cleanHandle}`
      : `https://x.com/${cleanHandle}`;

  const totalEng =
    input.totalEngagements ??
    ((input.totalLikes ?? 0) + (input.totalComments ?? 0) + (input.totalReposts ?? 0) || null);

  const engRate =
    input.totalImpressions && input.totalImpressions > 0 && totalEng
      ? Number(((totalEng / input.totalImpressions) * 100).toFixed(1))
      : null;

  const extras: SocialRecapExtras = {
    platform: input.platform,
    totalImpressions: input.totalImpressions,
    totalPosts: input.totalPosts,
    totalEngagements: totalEng,
    totalLikes: input.totalLikes,
    totalComments: input.totalComments,
    totalReposts: input.totalReposts,
    engagementRatePct: engRate,
    topPostText: input.topPostText.trim() || null,
    topPostViews: input.topPostViews,
    topPostUrl: input.topPostUrl,
    topPostDate: null,
    sourceFileName: input.sourceFileName,
  };

  // Build breakdown bars for the "Tech DNA / Engagement Mix" card
  const breakdown: LanguageShare[] = [];
  const likes = input.totalLikes ?? 0;
  const comments = input.totalComments ?? 0;
  const reposts = input.totalReposts ?? 0;
  const sumParts = likes + comments + reposts;
  if (sumParts > 0) {
    if (likes > 0) breakdown.push({ name: 'Likes', percentage: Math.max(1, Math.round((likes / sumParts) * 100)), repoCount: likes, color: '#FF4A12' });
    if (comments > 0) breakdown.push({ name: input.platform === 'x' ? 'Replies' : 'Comments', percentage: Math.max(1, Math.round((comments / sumParts) * 100)), repoCount: comments, color: '#29C7D9' });
    if (reposts > 0) breakdown.push({ name: 'Reposts', percentage: Math.max(1, Math.round((reposts / sumParts) * 100)), repoCount: reposts, color: '#D6FF38' });
  }

  let busiestMonth: { month: string; count: number } | null = null;
  if (input.monthlyActivity) {
    input.monthlyActivity.forEach((c, idx) => {
      if (c > 0 && (!busiestMonth || c > busiestMonth.count)) {
        busiestMonth = { month: MONTH_NAMES[idx], count: c };
      }
    });
  }

  const srcKind = input.sourceFileName ? 'social-export-file' : 'manual-input';
  const now = new Date();
  const periodLabel = `Jan 1 – ${MONTH_NAMES[now.getMonth()].slice(0, 3)} ${now.getDate()}, 2026`;

  return {
    platform: input.platform,
    social: extras,
    isSample: false,
    fetchedAt: now.toISOString(),
    periodLabel,
    hasAuthToken: false,
    warnings: [],
    profile: {
      id: Math.abs(cleanHandle.split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 2026)),
      username: cleanHandle,
      name: input.displayName.trim() || cleanHandle,
      avatarUrl: input.avatarDataUrl,
      bio: input.bio.trim() || `Sharing ideas on ${input.platform === 'linkedin' ? 'LinkedIn' : 'X'} throughout 2026.`,
      company: null,
      location: null,
      blog: profileUrl,
      followers: input.followers ?? 0,
      following: 0,
      publicRepos: input.totalPosts ?? 0,
      createdAt: '2026-01-01T00:00:00Z',
      profileUrl,
    },
    contributions2026:
      input.totalImpressions !== null ? { value: input.totalImpressions, source: srcKind } : null,
    privateContributions2026: null,
    calendarDays: null,
    monthlyContributions: input.monthlyActivity,
    weekdayContributions: null,
    activeDays: input.totalPosts !== null ? { value: input.totalPosts, source: srcKind } : null,
    longestStreak: null,
    currentStreak: null,
    busiestDay: null,
    busiestMonth: busiestMonth ? { value: busiestMonth, source: srcKind } : null,
    commits2026: input.totalPosts !== null ? { value: input.totalPosts, source: srcKind } : null,
    prsOpened2026: input.totalLikes !== null ? { value: input.totalLikes, source: srcKind } : null,
    prsMerged2026: input.totalReposts !== null ? { value: input.totalReposts, source: srcKind } : null,
    issuesOpened2026: input.totalComments !== null ? { value: input.totalComments, source: srcKind } : null,
    prReviews2026: totalEng !== null ? { value: totalEng, source: srcKind } : null,
    reposCreated2026: null,
    totalStars: { value: input.topPostViews ?? totalEng ?? 0, source: srcKind },
    totalForks: { value: input.totalReposts ?? 0, source: srcKind },
    mostStarredRepo: input.topPostText.trim() || input.topPostViews
      ? {
          name: 'Top 2026 Post',
          fullName: `${cleanHandle}/top-post`,
          description: input.topPostText.trim() || 'Most-viewed post of 2026.',
          language: input.platform === 'linkedin' ? 'LinkedIn' : 'X',
          stars: input.topPostViews ?? 0,
          forks: input.totalReposts ?? 0,
          openIssues: input.totalComments ?? 0,
          createdAt: '2026-01-01T00:00:00Z',
          pushedAt: '2026-12-01T00:00:00Z',
          url: input.topPostUrl || profileUrl,
          isFork: false,
          topics: [],
        }
      : null,
    biggestProject: null,
    topRepos: [],
    languages: breakdown,
    personality: {
      title: input.platform === 'linkedin' ? 'VOICE IN THE FEED' : 'TIMELINE BUILDER',
      tagline:
        input.platform === 'linkedin'
          ? 'Turned real work and insights into conversations across LinkedIn in 2026.'
          : 'Built in public and sparked threads across X throughout 2026.',
      code: input.platform === 'linkedin' ? 'LINKEDIN // 2026' : 'X // 2026',
      reasons: [
        input.totalImpressions ? `${input.totalImpressions.toLocaleString('en-US')} total post views in 2026` : null,
        input.totalPosts ? `${input.totalPosts.toLocaleString('en-US')} posts published across the year` : null,
        totalEng ? `${totalEng.toLocaleString('en-US')} total engagements earned` : null,
      ].filter((r): r is string => Boolean(r)),
    },
  };
}
