import { useRef, useState } from 'react';
import { useLocation } from 'wouter';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileSpreadsheet,
  Github,
  ImagePlus,
  KeyRound,
  Linkedin,
  Loader2,
  ShieldCheck,
  Upload,
  X as XIcon,
} from 'lucide-react';
import { Navbar } from '@/components/shared/Navbar';
import { Footer } from '@/components/shared/Footer';
import { parseGitHubInput } from '@/lib/github/validate';
import { fetchGitHubRecapData, GitHubFetchError, type FetchStage } from '@/lib/github/client';
import {
  buildSocialRecapData,
  parseLinkedInExportBytes,
  parseXExportText,
  type ParsedSocialUpload,
} from '@/lib/social/parsers';
import { DESIGNER_PACKS } from '@/lib/templates/packs';
import { useProjectStore } from '@/lib/store/projectStore';
import type { PackId, RecapPlatform } from '@/types/recap';

const STAGE_LABELS: Record<FetchStage, string> = {
  profile: 'Fetching GitHub profile details…',
  repositories: 'Scanning public repositories & stars…',
  contributions: 'Reading 2026 contribution calendar…',
  activity: 'Checking 2026 pull requests & issues…',
  building: 'Generating personalized Y2K recap cards…',
};

const LINKEDIN_ANALYTICS_URL = 'https://www.linkedin.com/analytics/creator/content/?timeRange=past_365_days';
const LINKEDIN_ARCHIVE_URL = 'https://www.linkedin.com/mypreferences/d/download-my-data';
const X_ANALYTICS_URL = 'https://x.com/i/account_analytics/content';
const X_ARCHIVE_URL = 'https://x.com/settings/download_your_data';

function toNullableInt(raw: string): number | null {
  const cleaned = raw.replace(/[,\s]/g, '').trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

export function CreatePage() {
  const [, navigate] = useLocation();
  const activePackId = useProjectStore((s) => s.activePackId);
  const loadFromGitHub = useProjectStore((s) => s.loadFromGitHub);
  const startFromPack = useProjectStore((s) => s.startFromPack);

  const [platform, setPlatform] = useState<RecapPlatform>('github');
  const [selectedPack, setSelectedPack] = useState<PackId>(activePackId);

  // GitHub state
  const [mode, setMode] = useState<'username' | 'url'>('username');
  const [inputValue, setInputValue] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [patToken, setPatToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [rateLimitReset, setRateLimitReset] = useState<Date | null>(null);
  const [loadingStage, setLoadingStage] = useState<FetchStage | null>(null);

  // LinkedIn / X local state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [socialHandle, setSocialHandle] = useState('');
  const [socialName, setSocialName] = useState('');
  const [socialBio, setSocialBio] = useState('');
  const [socialAvatar, setSocialAvatar] = useState<string | null>(null);
  const [socialFollowers, setSocialFollowers] = useState('');
  const [socialImpressions, setSocialImpressions] = useState('');
  const [socialPosts, setSocialPosts] = useState('');
  const [socialEngagements, setSocialEngagements] = useState('');
  const [socialLikes, setSocialLikes] = useState('');
  const [socialComments, setSocialComments] = useState('');
  const [socialReposts, setSocialReposts] = useState('');
  const [socialTopViews, setSocialTopViews] = useState('');
  const [socialTopText, setSocialTopText] = useState('');
  const [socialTopUrl, setSocialTopUrl] = useState<string | null>(null);
  const [socialMonthly, setSocialMonthly] = useState<number[] | null>(null);
  const [parsedUpload, setParsedUpload] = useState<ParsedSocialUpload | null>(null);
  const [socialError, setSocialError] = useState<string | null>(null);

  const switchPlatform = (next: RecapPlatform) => {
    setPlatform(next);
    setError(null);
    setSocialError(null);
    setParsedUpload(null);
    setSocialMonthly(null);
    setSocialTopUrl(null);
  };

  const handleGitHubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setRateLimitReset(null);

    const parsed = parseGitHubInput(inputValue);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }

    if (mode === 'url' && parsed.inputType !== 'profile-url') {
      setError('Paste a full GitHub profile URL (e.g. https://github.com/username), or switch to the Username tab.');
      return;
    }

    setLoadingStage('profile');
    try {
      const data = await fetchGitHubRecapData(parsed.username, {
        token: patToken.trim() || undefined,
        onStage: (st) => setLoadingStage(st),
      });
      loadFromGitHub(data, selectedPack);
      navigate('/studio');
    } catch (err) {
      if (err instanceof GitHubFetchError) {
        setError(err.message);
        if (err.resetAt) setRateLimitReset(err.resetAt);
      } else {
        setError('Something went wrong while fetching your GitHub profile. Please try again.');
      }
    } finally {
      setLoadingStage(null);
    }
  };

  const handleSocialFileUpload = async (file: File) => {
    if (platform === 'github') return;
    setSocialError(null);

    try {
      let result: ParsedSocialUpload;
      if (platform === 'linkedin') {
        const bytes = new Uint8Array(await file.arrayBuffer());
        result = parseLinkedInExportBytes(bytes, file.name);
      } else {
        const text = await file.text();
        result = parseXExportText(text, file.name);
      }

      setParsedUpload(result);
      if (result.totalImpressions !== null) setSocialImpressions(String(result.totalImpressions));
      if (result.totalPosts !== null) setSocialPosts(String(result.totalPosts));
      if (result.totalEngagements !== null) setSocialEngagements(String(result.totalEngagements));
      if (result.totalLikes !== null) setSocialLikes(String(result.totalLikes));
      if (result.totalComments !== null) setSocialComments(String(result.totalComments));
      if (result.totalReposts !== null) setSocialReposts(String(result.totalReposts));
      if (result.topPostViews !== null) setSocialTopViews(String(result.topPostViews));
      if (result.topPostText) setSocialTopText(result.topPostText);
      if (result.topPostUrl) setSocialTopUrl(result.topPostUrl);
      if (result.monthlyActivity) setSocialMonthly(result.monthlyActivity);
    } catch (err) {
      setParsedUpload(null);
      setSocialError(err instanceof Error ? err.message : 'Could not read that export file. Check the format and try again.');
    }
  };

  const handleAvatarFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSocialAvatar(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSocialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (platform === 'github') return;
    setSocialError(null);

    if (!socialHandle.trim() && !socialName.trim()) {
      setSocialError(
        platform === 'linkedin'
          ? 'Enter your LinkedIn handle or display name first.'
          : 'Enter your X @handle or display name first.'
      );
      return;
    }

    const totalImpressions = toNullableInt(socialImpressions);
    const totalPosts = toNullableInt(socialPosts);
    const followers = toNullableInt(socialFollowers);
    const totalEngagements = toNullableInt(socialEngagements);
    const totalLikes = toNullableInt(socialLikes);
    const totalComments = toNullableInt(socialComments);
    const totalReposts = toNullableInt(socialReposts);
    const topPostViews = toNullableInt(socialTopViews);

    const hasAnyMetric =
      totalImpressions !== null ||
      totalPosts !== null ||
      followers !== null ||
      totalEngagements !== null ||
      totalLikes !== null ||
      topPostViews !== null ||
      socialTopText.trim().length > 0;

    if (!hasAnyMetric) {
      setSocialError('Upload your analytics export or enter at least one 2026 stat so your cards have real numbers.');
      return;
    }

    const data = buildSocialRecapData({
      platform,
      handle: socialHandle.trim() || socialName.trim(),
      displayName: socialName.trim() || socialHandle.trim(),
      bio: socialBio.trim(),
      avatarDataUrl: socialAvatar,
      followers,
      totalImpressions,
      totalPosts,
      totalLikes,
      totalComments,
      totalReposts,
      totalEngagements,
      topPostText: socialTopText.trim(),
      topPostViews,
      topPostUrl: socialTopUrl,
      monthlyActivity: socialMonthly,
      sourceFileName: parsedUpload?.sourceFileName ?? null,
    });

    loadFromGitHub(data, selectedPack);
    navigate('/studio');
  };

  const handleStartWithDefaults = () => {
    startFromPack(selectedPack);
    navigate('/studio');
  };

  const platformLabel = platform === 'linkedin' ? 'LinkedIn' : platform === 'x' ? 'X' : 'GitHub';

  return (
    <div className="min-h-screen flex flex-col bg-[#F1EEE7] text-[#121211]">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <div className="space-y-2 mb-6">
          <p className="font-mono-ui text-[13px] text-[#4B4944]">2026 Creator &amp; Developer Recap</p>
          <h1 className="text-[32px] sm:text-[44px] font-bold tracking-[-0.025em] leading-[1.08]">
            {platform === 'github'
              ? 'Connect your GitHub profile'
              : platform === 'linkedin'
              ? 'Build your 2026 LinkedIn recap'
              : 'Build your 2026 X recap'}
          </h1>
          <p className="text-[15px] text-[#4B4944] max-w-2xl">
            {platform === 'github'
              ? 'Enter your GitHub username or profile URL to pull your real 2026 public activity directly in your browser. No login and no server storage.'
              : platform === 'linkedin'
              ? 'Open your LinkedIn 365-day analytics in one tap, upload the exported file locally in your browser, or enter your top numbers directly.'
              : 'Open your X analytics or data archive in one tap, upload the exported file locally in your browser, or enter your top numbers directly.'}
          </p>
        </div>

        {/* 3-Platform Switcher */}
        <div
          role="tablist"
          aria-label="Choose recap platform"
          className="inline-grid grid-cols-3 gap-1.5 bg-[#E6E2D9] border border-[rgba(18,18,17,0.16)] p-1 rounded-[9px] mb-6 w-full sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={platform === 'github'}
            onClick={() => switchPlatform('github')}
            className={`h-10 px-4 text-[13px] font-medium rounded-[6px] inline-flex items-center justify-center gap-2 transition-colors ${
              platform === 'github'
                ? 'bg-[#121211] text-[#F1EEE7]'
                : 'text-[#4B4944] hover:text-[#121211]'
            }`}
          >
            <Github size={15} />
            <span>GitHub</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={platform === 'linkedin'}
            onClick={() => switchPlatform('linkedin')}
            className={`h-10 px-4 text-[13px] font-medium rounded-[6px] inline-flex items-center justify-center gap-2 transition-colors ${
              platform === 'linkedin'
                ? 'bg-[#121211] text-[#F1EEE7]'
                : 'text-[#4B4944] hover:text-[#121211]'
            }`}
          >
            <Linkedin size={15} />
            <span>LinkedIn</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={platform === 'x'}
            onClick={() => switchPlatform('x')}
            className={`h-10 px-4 text-[13px] font-medium rounded-[6px] inline-flex items-center justify-center gap-2 transition-colors ${
              platform === 'x'
                ? 'bg-[#121211] text-[#F1EEE7]'
                : 'text-[#4B4944] hover:text-[#121211]'
            }`}
          >
            <span className="font-bold text-[14px] leading-none">𝕏</span>
            <span>X (Twitter)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Main Platform Form */}
          {platform === 'github' ? (
            <form
              onSubmit={handleGitHubSubmit}
              className="lg:col-span-7 bg-[#E6E2D9] border border-[rgba(18,18,17,0.16)] rounded-[10px] p-6 space-y-5"
            >
              {/* Mode Switcher: Option A Username / Option B Profile URL */}
              <div className="grid grid-cols-2 gap-1.5 bg-[#DAD5CA] p-1 rounded-[8px]">
                <button
                  type="button"
                  onClick={() => {
                    setMode('username');
                    setError(null);
                  }}
                  className={`h-10 text-[13px] font-medium rounded-[6px] transition-colors ${
                    mode === 'username' ? 'bg-[#F1EEE7] text-[#121211] shadow-xs' : 'text-[#4B4944] hover:text-[#121211]'
                  }`}
                >
                  GitHub username
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('url');
                    setError(null);
                  }}
                  className={`h-10 text-[13px] font-medium rounded-[6px] transition-colors ${
                    mode === 'url' ? 'bg-[#F1EEE7] text-[#121211] shadow-xs' : 'text-[#4B4944] hover:text-[#121211]'
                  }`}
                >
                  GitHub profile URL
                </button>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="gh-input" className="block text-[14px] font-medium">
                  {mode === 'username' ? 'GitHub username' : 'GitHub profile URL'}
                </label>
                <input
                  id="gh-input"
                  type="text"
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    if (error) setError(null);
                  }}
                  disabled={loadingStage !== null}
                  placeholder={mode === 'username' ? 'e.g. torvalds or sindresorhus' : 'https://github.com/username'}
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full h-12 px-3.5 bg-white border border-[rgba(18,18,17,0.24)] rounded-[6px] text-[15px] font-mono-ui placeholder:text-[#86827A]"
                />
                <p className="text-[12px] text-[#4B4944]">
                  Only valid personal GitHub usernames or <code className="font-mono-ui">github.com/username</code> links are accepted.
                </p>
              </div>

              {/* Starting Designer Video Pack Picker */}
              <div className="space-y-2 border-t border-[rgba(18,18,17,0.12)] pt-4">
                <label className="block text-[13px] font-medium">
                  Choose your starting 7-card video pack (switch anytime)
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {DESIGNER_PACKS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPack(p.id)}
                      className={`h-9 px-2.5 text-[12px] rounded-[6px] border text-left flex items-center gap-2 transition-colors ${
                        selectedPack === p.id
                          ? 'bg-[#121211] text-[#F1EEE7] border-[#121211] font-medium'
                          : 'bg-[#F1EEE7] border-[rgba(18,18,17,0.18)] text-[#121211]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border border-black/25"
                        style={{ backgroundColor: p.palettePreview[1] }}
                      />
                      <span className="truncate">{p.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Local-Only GitHub Token */}
              <div className="border-t border-[rgba(18,18,17,0.12)] pt-4">
                <button
                  type="button"
                  onClick={() => setShowToken((v) => !v)}
                  className="w-full flex items-center justify-between text-left text-[13px] font-medium text-[#121211]"
                >
                  <span className="inline-flex items-center gap-2">
                    <KeyRound size={15} strokeWidth={1.6} />
                    Optional: Add a local GitHub token (GraphQL &amp; private counts)
                  </span>
                  {showToken ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>

                {showToken && (
                  <div className="mt-3 space-y-2">
                    <input
                      type="password"
                      value={patToken}
                      onChange={(e) => setPatToken(e.target.value)}
                      disabled={loadingStage !== null}
                      placeholder="ghp_... or github_pat_..."
                      autoComplete="off"
                      className="w-full h-11 px-3 bg-white border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[13px] font-mono-ui"
                    />
                    <p className="text-[12px] text-[#4B4944] leading-relaxed">
                      Sent directly from your browser to <code className="font-mono-ui">api.github.com/graphql</code> and never stored on any server. Grants 5,000 requests/hr, commit &amp; PR review totals, and private contribution counts.
                    </p>
                  </div>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="bg-[#FFF4F2] border border-[#D2122E] text-[#8E0B1D] rounded-[6px] p-3.5 text-[13px] flex items-start gap-2.5"
                >
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-medium">{error}</p>
                    {rateLimitReset && (
                      <p className="font-mono-ui text-[12px]">
                        Rate limit resets around {rateLimitReset.toLocaleTimeString()}.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {loadingStage && (
                <div className="bg-[#141413] text-[#F1EEE7] rounded-[6px] p-4 flex items-center gap-3 text-[13px] font-mono-ui">
                  <Loader2 size={16} className="animate-spin text-[#D6FF38] shrink-0" />
                  <span>{STAGE_LABELS[loadingStage]}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loadingStage !== null}
                className="btn-primary w-full h-12 text-[15px] inline-flex items-center justify-center gap-2"
              >
                {loadingStage ? 'Generating recap…' : 'Generate my 2026 GitHub recap'}
                {!loadingStage && <ArrowRight size={16} />}
              </button>

              <div className="pt-2 border-t border-[rgba(18,18,17,0.12)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-[13px] text-[#4B4944]">
                  Want to write everything yourself instead?
                </span>
                <button
                  type="button"
                  onClick={handleStartWithDefaults}
                  className="btn-secondary h-10 px-4 text-[13px]"
                >
                  Start with default templates
                </button>
              </div>
            </form>
          ) : (
            /* LINKEDIN / X LOCAL ANALYTICS + QUICK CREATOR FORM */
            <form
              onSubmit={handleSocialSubmit}
              className="lg:col-span-7 bg-[#E6E2D9] border border-[rgba(18,18,17,0.16)] rounded-[10px] p-5 sm:p-6 space-y-5"
            >
              {/* Short 1-Line Step-by-Step Guide + Direct Deep-Link Buttons */}
              <div className="bg-[#F1EEE7] border border-[rgba(18,18,17,0.16)] rounded-[8px] p-4 space-y-3">
                <div className="text-[13px] font-semibold text-[#121211]">
                  Get your {platformLabel} 2026 stats in 3 quick steps
                </div>

                {platform === 'linkedin' ? (
                  <ol className="space-y-1.5 text-[13px] text-[#35332E]">
                    <li className="flex items-start gap-2">
                      <span className="font-mono-ui text-[11px] font-bold bg-[#121211] text-[#F1EEE7] w-5 h-5 rounded-[4px] inline-flex items-center justify-center shrink-0 mt-0.5">
                        1
                      </span>
                      <span>Tap <strong>Open LinkedIn Analytics</strong> below (opens your 365-day post stats).</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="font-mono-ui text-[11px] font-bold bg-[#121211] text-[#F1EEE7] w-5 h-5 rounded-[4px] inline-flex items-center justify-center shrink-0 mt-0.5">
                        2
                      </span>
                      <span>Click <strong>Export</strong> (top right) for your <code className="font-mono-ui text-[12px]">.xlsx</code> file, or read your numbers.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="font-mono-ui text-[11px] font-bold bg-[#121211] text-[#F1EEE7] w-5 h-5 rounded-[4px] inline-flex items-center justify-center shrink-0 mt-0.5">
                        3
                      </span>
                      <span>Upload the file below to auto-fill, or type your stats right in.</span>
                    </li>
                  </ol>
                ) : (
                  <ol className="space-y-1.5 text-[13px] text-[#35332E]">
                    <li className="flex items-start gap-2">
                      <span className="font-mono-ui text-[11px] font-bold bg-[#121211] text-[#F1EEE7] w-5 h-5 rounded-[4px] inline-flex items-center justify-center shrink-0 mt-0.5">
                        1
                      </span>
                      <span>Tap <strong>Open X Analytics</strong> (Premium) or <strong>Download X Archive</strong> (free).</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="font-mono-ui text-[11px] font-bold bg-[#121211] text-[#F1EEE7] w-5 h-5 rounded-[4px] inline-flex items-center justify-center shrink-0 mt-0.5">
                        2
                      </span>
                      <span>Export <code className="font-mono-ui text-[12px]">.csv</code> or <code className="font-mono-ui text-[12px]">data/tweets.js</code>, or note your views &amp; top post.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="font-mono-ui text-[11px] font-bold bg-[#121211] text-[#F1EEE7] w-5 h-5 rounded-[4px] inline-flex items-center justify-center shrink-0 mt-0.5">
                        3
                      </span>
                      <span>Upload the file below to auto-fill, or type your stats right in.</span>
                    </li>
                  </ol>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {platform === 'linkedin' ? (
                    <>
                      <a
                        href={LINKEDIN_ANALYTICS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary h-10 px-4 text-[13px] inline-flex items-center gap-2 no-underline"
                      >
                        <span>Open LinkedIn Analytics</span>
                        <ExternalLink size={14} />
                      </a>
                      <a
                        href={LINKEDIN_ARCHIVE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary h-10 px-3.5 text-[12px] inline-flex items-center gap-1.5 no-underline"
                      >
                        <span>Data archive (Shares.csv)</span>
                        <ExternalLink size={13} />
                      </a>
                    </>
                  ) : (
                    <>
                      <a
                        href={X_ANALYTICS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary h-10 px-4 text-[13px] inline-flex items-center gap-2 no-underline"
                      >
                        <span>Open X Analytics</span>
                        <ExternalLink size={14} />
                      </a>
                      <a
                        href={X_ARCHIVE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-secondary h-10 px-3.5 text-[12px] inline-flex items-center gap-1.5 no-underline"
                      >
                        <span>Download X Archive (Free)</span>
                        <ExternalLink size={13} />
                      </a>
                    </>
                  )}
                </div>
              </div>

              {/* Local File Dropzone / Auto-Fill */}
              <div className="space-y-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={platform === 'linkedin' ? '.xlsx,.csv' : '.csv,.js,.json'}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleSocialFileUpload(f);
                    e.target.value = '';
                  }}
                />

                {parsedUpload ? (
                  <div className="bg-[#ECFDF5] border border-[#15803D] text-[#14532D] rounded-[8px] p-3.5 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 text-[13px]">
                      <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-[#15803D]" />
                      <div className="space-y-0.5">
                        <div className="font-semibold">
                          Auto-filled from {parsedUpload.sourceFileName}
                        </div>
                        <div className="text-[12px] text-[#166534]">
                          {[
                            parsedUpload.totalImpressions !== null
                              ? `${parsedUpload.totalImpressions.toLocaleString('en-US')} views`
                              : null,
                            parsedUpload.totalPosts !== null
                              ? `${parsedUpload.totalPosts.toLocaleString('en-US')} posts`
                              : null,
                            parsedUpload.topPostViews !== null
                              ? `top post ${parsedUpload.topPostViews.toLocaleString('en-US')} views`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'File read locally. Review or add any missing fields below.'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setParsedUpload(null);
                        setSocialMonthly(null);
                      }}
                      aria-label="Clear uploaded file"
                      className="text-[#166534] hover:text-[#14532D] p-1"
                    >
                      <XIcon size={15} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-4 px-4 rounded-[8px] border border-dashed border-[rgba(18,18,17,0.34)] bg-[#F1EEE7] hover:bg-white transition-colors flex flex-col sm:flex-row items-center justify-center gap-2.5 text-center sm:text-left"
                  >
                    <FileSpreadsheet size={18} className="text-[#FF4A12] shrink-0" />
                    <div>
                      <div className="text-[13px] font-semibold text-[#121211]">
                        {platform === 'linkedin'
                          ? 'Upload LinkedIn .xlsx or Shares.csv (optional)'
                          : 'Upload X .csv or tweets.js (optional)'}
                      </div>
                      <div className="text-[12px] text-[#4B4944]">
                        Parsed 100% locally in your browser. Never uploaded to any server.
                      </div>
                    </div>
                  </button>
                )}
              </div>

              {/* Profile & Stats Quick Form */}
              <div className="space-y-3 border-t border-[rgba(18,18,17,0.12)] pt-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="social-handle" className="block text-[12px] font-medium text-[#121211]">
                      {platform === 'linkedin' ? 'LinkedIn handle or profile URL' : 'X @handle or profile URL'}
                    </label>
                    <input
                      id="social-handle"
                      type="text"
                      value={socialHandle}
                      onChange={(e) => setSocialHandle(e.target.value)}
                      placeholder={platform === 'linkedin' ? 'in/your-name or your-name' : '@yourhandle'}
                      className="w-full h-10 px-3 bg-white border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[13px] font-mono-ui"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="social-name" className="block text-[12px] font-medium text-[#121211]">
                      Display name
                    </label>
                    <input
                      id="social-name"
                      type="text"
                      value={socialName}
                      onChange={(e) => setSocialName(e.target.value)}
                      placeholder="Your name"
                      className="w-full h-10 px-3 bg-white border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[13px]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-8 space-y-1">
                    <label htmlFor="social-bio" className="block text-[12px] font-medium text-[#121211]">
                      Short headline or bio (optional)
                    </label>
                    <input
                      id="social-bio"
                      type="text"
                      value={socialBio}
                      onChange={(e) => setSocialBio(e.target.value)}
                      placeholder={
                        platform === 'linkedin'
                          ? 'Product engineer sharing weekly build notes'
                          : 'Building indie tools & posting threads in public'
                      }
                      className="w-full h-10 px-3 bg-white border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[13px]"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleAvatarFile(f);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => avatarInputRef.current?.click()}
                      className="w-full h-10 px-3 bg-[#F1EEE7] hover:bg-white border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[12px] font-medium inline-flex items-center justify-center gap-1.5"
                    >
                      {socialAvatar ? (
                        <>
                          <img src={socialAvatar} alt="" className="w-5 h-5 rounded-full object-cover" />
                          <span>Change photo</span>
                        </>
                      ) : (
                        <>
                          <ImagePlus size={14} />
                          <span>Add photo</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="space-y-1">
                    <label htmlFor="social-views" className="block text-[11px] font-mono-ui text-[#4B4944]">
                      2026 Views
                    </label>
                    <input
                      id="social-views"
                      type="text"
                      inputMode="numeric"
                      value={socialImpressions}
                      onChange={(e) => setSocialImpressions(e.target.value)}
                      placeholder="142000"
                      className="w-full h-10 px-2.5 bg-white border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[13px] font-mono-ui"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="social-followers" className="block text-[11px] font-mono-ui text-[#4B4944]">
                      Followers
                    </label>
                    <input
                      id="social-followers"
                      type="text"
                      inputMode="numeric"
                      value={socialFollowers}
                      onChange={(e) => setSocialFollowers(e.target.value)}
                      placeholder="3200"
                      className="w-full h-10 px-2.5 bg-white border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[13px] font-mono-ui"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="social-posts" className="block text-[11px] font-mono-ui text-[#4B4944]">
                      2026 Posts
                    </label>
                    <input
                      id="social-posts"
                      type="text"
                      inputMode="numeric"
                      value={socialPosts}
                      onChange={(e) => setSocialPosts(e.target.value)}
                      placeholder="64"
                      className="w-full h-10 px-2.5 bg-white border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[13px] font-mono-ui"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="social-engagements" className="block text-[11px] font-mono-ui text-[#4B4944]">
                      Engagements
                    </label>
                    <input
                      id="social-engagements"
                      type="text"
                      inputMode="numeric"
                      value={socialEngagements}
                      onChange={(e) => setSocialEngagements(e.target.value)}
                      placeholder="5800"
                      className="w-full h-10 px-2.5 bg-white border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[13px] font-mono-ui"
                    />
                  </div>
                </div>

                {/* Likes / Comments / Reposts row */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="space-y-1">
                    <label htmlFor="social-likes" className="block text-[11px] font-mono-ui text-[#4B4944]">
                      Likes (optional)
                    </label>
                    <input
                      id="social-likes"
                      type="text"
                      inputMode="numeric"
                      value={socialLikes}
                      onChange={(e) => setSocialLikes(e.target.value)}
                      placeholder="4100"
                      className="w-full h-9 px-2.5 bg-white border border-[rgba(18,18,17,0.2)] rounded-[6px] text-[12px] font-mono-ui"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="social-comments" className="block text-[11px] font-mono-ui text-[#4B4944]">
                      {platform === 'x' ? 'Replies' : 'Comments'}
                    </label>
                    <input
                      id="social-comments"
                      type="text"
                      inputMode="numeric"
                      value={socialComments}
                      onChange={(e) => setSocialComments(e.target.value)}
                      placeholder="620"
                      className="w-full h-9 px-2.5 bg-white border border-[rgba(18,18,17,0.2)] rounded-[6px] text-[12px] font-mono-ui"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="social-reposts" className="block text-[11px] font-mono-ui text-[#4B4944]">
                      Reposts
                    </label>
                    <input
                      id="social-reposts"
                      type="text"
                      inputMode="numeric"
                      value={socialReposts}
                      onChange={(e) => setSocialReposts(e.target.value)}
                      placeholder="480"
                      className="w-full h-9 px-2.5 bg-white border border-[rgba(18,18,17,0.2)] rounded-[6px] text-[12px] font-mono-ui"
                    />
                  </div>
                </div>

                {/* Top Post Highlight */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-4 space-y-1">
                    <label htmlFor="social-top-views" className="block text-[11px] font-mono-ui text-[#4B4944]">
                      Top post views
                    </label>
                    <input
                      id="social-top-views"
                      type="text"
                      inputMode="numeric"
                      value={socialTopViews}
                      onChange={(e) => setSocialTopViews(e.target.value)}
                      placeholder="38400"
                      className="w-full h-10 px-2.5 bg-white border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[13px] font-mono-ui"
                    />
                  </div>
                  <div className="sm:col-span-8 space-y-1">
                    <label htmlFor="social-top-text" className="block text-[11px] font-mono-ui text-[#4B4944]">
                      Top post hook or summary
                    </label>
                    <input
                      id="social-top-text"
                      type="text"
                      value={socialTopText}
                      onChange={(e) => setSocialTopText(e.target.value)}
                      placeholder="What I learned shipping 12 open-source launches in 2026..."
                      className="w-full h-10 px-3 bg-white border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[13px]"
                    />
                  </div>
                </div>
              </div>

              {/* Designer Video Pack Picker */}
              <div className="space-y-2 border-t border-[rgba(18,18,17,0.12)] pt-4">
                <label className="block text-[13px] font-medium">
                  Choose your starting 7-card video pack (switch anytime)
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {DESIGNER_PACKS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPack(p.id)}
                      className={`h-9 px-2.5 text-[12px] rounded-[6px] border text-left flex items-center gap-2 transition-colors ${
                        selectedPack === p.id
                          ? 'bg-[#121211] text-[#F1EEE7] border-[#121211] font-medium'
                          : 'bg-[#F1EEE7] border-[rgba(18,18,17,0.18)] text-[#121211]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border border-black/25"
                        style={{ backgroundColor: p.palettePreview[1] }}
                      />
                      <span className="truncate">{p.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {socialError && (
                <div
                  role="alert"
                  className="bg-[#FFF4F2] border border-[#D2122E] text-[#8E0B1D] rounded-[6px] p-3.5 text-[13px] flex items-start gap-2.5"
                >
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <p className="font-medium">{socialError}</p>
                </div>
              )}

              <button
                type="submit"
                className="btn-primary w-full h-12 text-[15px] inline-flex items-center justify-center gap-2"
              >
                <span>Generate my 2026 {platformLabel} recap</span>
                <ArrowRight size={16} />
              </button>

              <div className="pt-2 border-t border-[rgba(18,18,17,0.12)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <span className="text-[13px] text-[#4B4944]">
                  Want to design freely without importing stats?
                </span>
                <button
                  type="button"
                  onClick={handleStartWithDefaults}
                  className="btn-secondary h-10 px-4 text-[13px]"
                >
                  Start with default templates
                </button>
              </div>
            </form>
          )}

          {/* RIGHT: Transparent Data Availability Card */}
          <aside className="lg:col-span-5 bg-[#F1EEE7] border border-[rgba(18,18,17,0.16)] rounded-[10px] p-6 space-y-5">
            <div className="flex items-center gap-2 font-semibold text-[15px]">
              <ShieldCheck size={17} strokeWidth={1.6} />
              {platform === 'github' ? 'What data is accessed' : 'How local import works'}
            </div>

            {platform === 'github' ? (
              <div className="space-y-3 text-[13px]">
                <div>
                  <div className="font-semibold text-[#121211] mb-1">Publicly available (no login)</div>
                  <ul className="space-y-1 text-[#4B4944]">
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[#15803D]" />
                      Username, avatar, bio, followers, public repos, stars &amp; forks
                    </li>
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[#15803D]" />
                      2026 public contribution calendar, streaks &amp; busiest month
                    </li>
                    <li className="flex items-start gap-1.5">
                      <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-[#15803D]" />
                      2026 public PRs opened, merged, issues &amp; languages
                    </li>
                  </ul>
                </div>

                <div className="pt-2 border-t border-[rgba(18,18,17,0.1)]">
                  <div className="font-semibold text-[#121211] mb-1">Requires optional GitHub token</div>
                  <p className="text-[#4B4944] leading-relaxed">
                    Exact commit totals, PR review counts, and private repository contribution counts (only if enabled in your GitHub profile settings).
                  </p>
                </div>

                <div className="pt-2 border-t border-[rgba(18,18,17,0.1)]">
                  <div className="font-semibold text-[#121211] mb-1">Never fabricated</div>
                  <p className="text-[#4B4944] leading-relaxed">
                    Unavailable stats are never guessed or shown as zero. Cards are generated only when meaningful real data exists.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-[13px]">
                <div>
                  <div className="font-semibold text-[#121211] mb-1">Why upload or paste?</div>
                  <p className="text-[#4B4944] leading-relaxed">
                    {platform === 'linkedin'
                      ? 'LinkedIn does not expose personal post views or top posts to public APIs. Using your own official export keeps everything accurate without logins or scrapers.'
                      : 'X requires paid API plans to read post views. Uploading your own official X export or entering your numbers keeps My Recaps free and private.'}
                  </p>
                </div>

                <div className="pt-2 border-t border-[rgba(18,18,17,0.1)]">
                  <div className="font-semibold text-[#121211] mb-1">Supported local files</div>
                  <ul className="space-y-1 text-[#4B4944]">
                    {platform === 'linkedin' ? (
                      <>
                        <li className="flex items-start gap-1.5">
                          <Upload size={13} className="mt-0.5 shrink-0 text-[#15803D]" />
                          LinkedIn Creator Analytics <code className="font-mono-ui">.xlsx</code> (365-day export)
                        </li>
                        <li className="flex items-start gap-1.5">
                          <Upload size={13} className="mt-0.5 shrink-0 text-[#15803D]" />
                          LinkedIn Data Archive <code className="font-mono-ui">Shares.csv</code>
                        </li>
                      </>
                    ) : (
                      <>
                        <li className="flex items-start gap-1.5">
                          <Upload size={13} className="mt-0.5 shrink-0 text-[#15803D]" />
                          X Analytics <code className="font-mono-ui">.csv</code> (views, likes, replies, reposts)
                        </li>
                        <li className="flex items-start gap-1.5">
                          <Upload size={13} className="mt-0.5 shrink-0 text-[#15803D]" />
                          Official X Archive <code className="font-mono-ui">data/tweets.js</code> (works on free accounts)
                        </li>
                      </>
                    )}
                  </ul>
                </div>

                <div className="pt-2 border-t border-[rgba(18,18,17,0.1)]">
                  <div className="font-semibold text-[#121211] mb-1">100% private in browser</div>
                  <p className="text-[#4B4944] leading-relaxed">
                    Your analytics file, profile photo, cards, and exported video never leave your device. QR codes on your cards automatically link to your {platformLabel} profile.
                  </p>
                </div>
              </div>
            )}
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
