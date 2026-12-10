import { useState } from 'react';
import { CheckCircle2, ShieldCheck, Trash2 } from 'lucide-react';
import { Navbar } from '@/components/shared/Navbar';
import { Footer } from '@/components/shared/Footer';
import { useProjectStore } from '@/lib/store/projectStore';
import { BUNDLED_TRACKS } from '@/lib/audio/synth';
import { SAMPLE_PORTRAITS } from '@/lib/templates/sampleData';

export function PrivacyPage() {
  const clearLocalData = useProjectStore((s) => s.clearLocalData);
  const [cleared, setCleared] = useState(false);

  const handleClear = async () => {
    await clearLocalData();
    setCleared(true);
    setTimeout(() => setCleared(false), 3500);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F1EEE7] text-[#121211]">
      <Navbar />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-10">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 font-mono-ui text-[13px] text-[#4B4944]">
            <ShieldCheck size={15} />
            Privacy, Data Access &amp; Licenses
          </div>
          <h1 className="text-[34px] sm:text-[42px] font-bold tracking-[-0.025em] leading-[1.1]">
            Everything stays in your browser
          </h1>
          <p className="text-[16px] text-[#4B4944] leading-relaxed">
            My Recaps is a static client-side application. There is no database, no remote media upload server, and no account sign-up wall.
          </p>
        </div>

        <section className="space-y-3 border-t border-[rgba(18,18,17,0.14)] pt-6">
          <h2 className="text-[20px] font-semibold">1. Zero server uploads</h2>
          <p className="text-[14px] text-[#4B4944] leading-relaxed">
            Custom background photos, transparent PNG cutouts, uploaded audio files, card customizations, PNG exports, ZIP archives, and rendered MP4/WebM videos are processed exclusively inside your browser memory and IndexedDB. None of your files are transmitted to our servers.
          </p>
        </section>

        <section className="space-y-3 border-t border-[rgba(18,18,17,0.14)] pt-6">
          <h2 className="text-[20px] font-semibold">2. What GitHub, LinkedIn &amp; X information is accessed</h2>
          <ul className="space-y-2 text-[14px] text-[#4B4944] list-disc pl-5">
            <li>
              <strong>GitHub public mode (default):</strong> Requests your public profile, public repositories, public 2026 contribution calendar, and public 2026 PR/issue search counts directly from your browser.
            </li>
            <li>
              <strong>Optional GitHub token:</strong> If you optionally enter a Personal Access Token to unlock higher rate limits or private contribution counts, it is sent solely from your browser to <code className="font-mono-ui">api.github.com/graphql</code> and is never stored remotely.
            </li>
            <li>
              <strong>LinkedIn &amp; X analytics exports:</strong> Any <code className="font-mono-ui">.xlsx</code>, <code className="font-mono-ui">.csv</code>, or <code className="font-mono-ui">tweets.js</code> file you choose to import is parsed strictly inside your browser tab and is never uploaded to any server.
            </li>
            <li>
              <strong>No fabricated statistics:</strong> Metrics that cannot be reliably retrieved are omitted rather than shown as zero.
            </li>
          </ul>
        </section>

        <section className="space-y-3 border-t border-[rgba(18,18,17,0.14)] pt-6">
          <h2 className="text-[20px] font-semibold">3. Music, artwork &amp; user uploads</h2>
          <p className="text-[14px] text-[#4B4944] leading-relaxed">
            All visual templates, stickers, textures, and effects in My Recaps are original procedural Canvas 2D graphics. Typography uses open-source SIL OFL / Apache-licensed fonts (Syne, Unbounded, Big Shoulders Display, Silkscreen, Gloock, Permanent Marker, VT323, Rubik Mono One, Bungee, Space Grotesk, Schibsted Grotesk, Martian Mono, Great Vibes, Pinyon Script, Alex Brush, Kaushan Script, Sacramento, UnifrakturMaguntia, Cormorant Garamond).
          </p>
          <div className="bg-[#E6E2D9] border border-[rgba(18,18,17,0.14)] rounded-[8px] p-4 space-y-2 text-[13px]">
            <div className="font-semibold">Bundled video soundtracks</div>
            {BUNDLED_TRACKS.map((tr) => (
              <div key={tr.id} className="text-[#4B4944]">
                <span className="font-medium text-[#121211]">{tr.name}</span> — {tr.licenseNote}
              </div>
            ))}
          </div>
          <div className="bg-[#E6E2D9] border border-[rgba(18,18,17,0.14)] rounded-[8px] p-4 space-y-2 text-[13px]">
            <div className="font-semibold">Bundled sample photography (CC0 Public Domain)</div>
            {SAMPLE_PORTRAITS.map((sp) => (
              <div key={sp.id} className="text-[#4B4944]">
                <span className="font-medium text-[#121211]">{sp.label}</span> — {sp.credit}
              </div>
            ))}
          </div>
          <p className="text-[13px] text-[#4B4944]">
            Users are solely responsible for holding appropriate rights to any custom images or audio files they choose to upload.
          </p>
        </section>

        <section className="space-y-3 border-t border-[rgba(18,18,17,0.14)] pt-6">
          <h2 className="text-[20px] font-semibold">4. Clear locally stored data</h2>
          <p className="text-[14px] text-[#4B4944]">
            Your active project edits are auto-saved in your browser&apos;s IndexedDB so refreshing doesn&apos;t lose your work. You can wipe all locally stored project data at any time.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleClear}
              className="btn-secondary h-11 px-4 text-[14px] inline-flex items-center gap-2 text-[#B91C1C] border-[#B91C1C]"
            >
              <Trash2 size={15} />
              Clear all local project data
            </button>
            {cleared && (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-[#15803D] font-medium">
                <CheckCircle2 size={15} />
                Local storage cleared and reset to defaults.
              </span>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
