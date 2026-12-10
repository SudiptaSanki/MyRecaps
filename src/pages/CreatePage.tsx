import { useState } from 'react';
import { useLocation } from 'wouter';
import { AlertCircle, ArrowRight, CheckCircle2, ChevronDown, ChevronUp, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { Navbar } from '@/components/shared/Navbar';
import { Footer } from '@/components/shared/Footer';
import { parseGitHubInput } from '@/lib/github/validate';
import { fetchGitHubRecapData, GitHubFetchError, type FetchStage } from '@/lib/github/client';
import { DESIGNER_PACKS } from '@/lib/templates/packs';
import { useProjectStore } from '@/lib/store/projectStore';
import type { PackId } from '@/types/recap';

const STAGE_LABELS: Record<FetchStage, string> = {
  profile: 'Fetching GitHub profile details…',
  repositories: 'Scanning public repositories & stars…',
  contributions: 'Reading 2026 contribution calendar…',
  activity: 'Checking 2026 pull requests & issues…',
  building: 'Generating personalized Y2K recap cards…',
};

export function CreatePage() {
  const [, navigate] = useLocation();
  const activePackId = useProjectStore((s) => s.activePackId);
  const loadFromGitHub = useProjectStore((s) => s.loadFromGitHub);
  const startFromPack = useProjectStore((s) => s.startFromPack);

  const [selectedPack, setSelectedPack] = useState<PackId>(activePackId);
  const [mode, setMode] = useState<'username' | 'url'>('username');
  const [inputValue, setInputValue] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [patToken, setPatToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [rateLimitReset, setRateLimitReset] = useState<Date | null>(null);
  const [loadingStage, setLoadingStage] = useState<FetchStage | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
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

  const handleStartWithDefaults = () => {
    startFromPack(selectedPack);
    navigate('/studio');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F1EEE7] text-[#121211]">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="space-y-2 mb-8">
          <p className="font-mono-ui text-[13px] text-[#4B4944]">2026 Developer Recap</p>
          <h1 className="text-[34px] sm:text-[46px] font-bold tracking-[-0.025em] leading-[1.08]">
            Connect your GitHub profile
          </h1>
          <p className="text-[16px] text-[#4B4944] max-w-2xl">
            Enter your GitHub username or profile URL to pull your real 2026 public activity directly in your browser. No account creation and no backend storage.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form card */}
          <form
            onSubmit={handleSubmit}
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

            {/* Optional Local-Only GitHub Token for Private Counts / Higher Rate Limit */}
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
                    Sent directly from your browser to <code className="font-mono-ui">api.github.com/graphql</code> and never stored on any server. Grants 5,000 requests/hr, commit &amp; PR review totals, and private contribution counts (with <code className="font-mono-ui">read:user</code> scope + profile setting enabled).
                  </p>
                </div>
              )}
            </div>

            {/* Error State */}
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

            {/* Loading Progress */}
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
              {loadingStage ? 'Generating recap…' : 'Generate my 2026 recap'}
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

          {/* Transparent Data Availability Card */}
          <aside className="lg:col-span-5 bg-[#F1EEE7] border border-[rgba(18,18,17,0.16)] rounded-[10px] p-6 space-y-5">
            <div className="flex items-center gap-2 font-semibold text-[15px]">
              <ShieldCheck size={17} strokeWidth={1.6} />
              What data is accessed
            </div>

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
                  Unavailable stats (such as lines of code or private repo names) are never guessed or shown as zero. Cards are generated only when meaningful real data exists.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
