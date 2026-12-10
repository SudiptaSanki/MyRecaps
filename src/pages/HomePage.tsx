import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowRight, Download, Film, Image as ImageIcon, Layers, Pause, Play, Share2, Sliders } from 'lucide-react';
import { RATIO_DIMENSIONS, type AspectRatio, type CardDoc, type TemplateId } from '@/types/recap';
import { TEMPLATE_CATALOG } from '@/lib/templates/catalog';
import { SAMPLE_RECAP_DATA } from '@/lib/templates/sampleData';
import { CardCanvas } from '@/components/shared/CardCanvas';
import { useProjectStore } from '@/lib/store/projectStore';
import { Navbar } from '@/components/shared/Navbar';
import { Footer } from '@/components/shared/Footer';

const CATEGORIES = ['All', 'Contributions', 'Identity', 'Top Repo', 'Open Source', 'Languages', 'Streaks', 'Summary'];

function CornerCropMarks({ dark = false }: { dark?: boolean }) {
  const color = dark ? 'border-[rgba(241,238,231,0.34)]' : 'border-[rgba(18,18,17,0.32)]';
  return (
    <>
      <span className={`pointer-events-none absolute -top-1.5 -left-1.5 w-3 h-3 border-t border-l ${color}`} />
      <span className={`pointer-events-none absolute -top-1.5 -right-1.5 w-3 h-3 border-t border-r ${color}`} />
      <span className={`pointer-events-none absolute -bottom-1.5 -left-1.5 w-3 h-3 border-b border-l ${color}`} />
      <span className={`pointer-events-none absolute -bottom-1.5 -right-1.5 w-3 h-3 border-b border-r ${color}`} />
    </>
  );
}

export function HomePage() {
  const [, navigate] = useLocation();
  const startFromTemplate = useProjectStore((s) => s.startFromTemplate);
  const setAspectRatio = useProjectStore((s) => s.setAspectRatio);

  // Build all 10 original sample cards once
  const allSampleCards = useMemo(
    () =>
      TEMPLATE_CATALOG.map((meta) => ({
        meta,
        card: meta.buildCard(SAMPLE_RECAP_DATA),
      })),
    []
  );

  // Hero cycling live reel
  const heroCards = useMemo(
    () => [allSampleCards[1].card, allSampleCards[0].card, allSampleCards[2].card, allSampleCards[4].card, allSampleCards[9].card],
    [allSampleCards]
  );
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPlaying, setHeroPlaying] = useState(true);

  useEffect(() => {
    if (!heroPlaying) return;
    const timer = window.setInterval(() => {
      setHeroIdx((i) => (i + 1) % heroCards.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [heroPlaying, heroCards.length]);

  // Showcase filter & live aspect ratio switcher
  const [showcaseRatio, setShowcaseRatio] = useState<AspectRatio>('4:5');
  const [activeCategory, setActiveCategory] = useState('All');
  const [hoveredTemplate, setHoveredTemplate] = useState<TemplateId | null>(null);

  const visibleTemplates = useMemo(() => {
    if (activeCategory === 'All') return allSampleCards;
    return allSampleCards.filter((item) => item.meta.category === activeCategory);
  }, [allSampleCards, activeCategory]);

  // Interactive mini-customizer on homepage (proves editable background name + headline + accent live)
  const [miniName, setMiniName] = useState('maya-k');
  const [miniHeadline, setMiniHeadline] = useState('Maya Kulkarni');
  const [miniInk, setMiniInk] = useState('#FF4A12');
  const [miniGrain, setMiniGrain] = useState(true);

  const miniCard: CardDoc = useMemo(() => {
    const base = TEMPLATE_CATALOG[1].buildCard(SAMPLE_RECAP_DATA);
    return {
      ...base,
      accentColor: miniInk,
      effects: { ...base.effects, grain: miniGrain ? 0.42 : 0 },
      layers: base.layers.map((l) => {
        if (l.id === 'id-bg-name' && l.type === 'text') {
          const clean = miniName.trim() || 'YOURNAME';
          return { ...l, content: `${clean}\n${clean}`, color: miniInk };
        }
        if (l.id === 'id-heading' && l.type === 'text') {
          return { ...l, content: miniHeadline || 'Your Display Name' };
        }
        return l;
      }),
    };
  }, [miniName, miniHeadline, miniInk, miniGrain]);

  // Cards vs Video preview toggle
  const [comparePlaying, setComparePlaying] = useState(true);
  const compareRef = useRef<HTMLDivElement | null>(null);

  const handleUseTemplate = (templateId: TemplateId) => {
    setAspectRatio(showcaseRatio);
    startFromTemplate(templateId);
    navigate('/studio');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F1EEE7] text-[#121211]">
      <Navbar />

      <main className="flex-1 overflow-x-clip">
        {/* 1. HERO SECTION */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 min-w-0 space-y-6 hero-enter">
              <p className="font-mono-ui text-[13px] text-[#4B4944]">
                2026 GitHub recap cards &amp; video studio
              </p>
              <h1 className="text-[42px] sm:text-[56px] lg:text-[64px] font-bold tracking-[-0.03em] leading-[1.02] text-[#121211]">
                Your year in code. Your story in pixels.
              </h1>
              <p className="text-[17px] sm:text-[18px] leading-[1.55] text-[#4B4944] max-w-xl">
                Turn your GitHub journey into personalized Y2K recap cards and an animated social video. Connect your profile, or pick any template and write every heading, background word, and detail yourself.
              </p>

              {/* Strictly 2 actions in hero */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/create"
                  className="btn-primary inline-flex items-center justify-center gap-2 px-6 h-12 text-[15px] no-underline"
                >
                  Create my recap
                  <ArrowRight size={16} strokeWidth={1.75} />
                </Link>
                <a
                  href="#templates"
                  className="btn-secondary inline-flex items-center justify-center px-6 h-12 text-[15px] no-underline"
                >
                  Explore templates
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <div className="w-full max-w-[430px] relative">
                <CornerCropMarks />
                <div className="bg-[#141413] p-3 border border-[rgba(18,18,17,0.2)]">
                  <CardCanvas
                    card={heroCards[heroIdx]}
                    ratio="4:5"
                    renderWidth={540}
                    playing={heroPlaying}
                  />
                  <div className="mt-3 flex items-center justify-between text-[#F1EEE7] gap-3">
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium truncate">
                        {heroCards[heroIdx].title}
                      </div>
                      <div className="font-mono-ui text-[11px] text-[#9E9A90]">
                        Sample 4:5 reel · {heroIdx + 1}/{heroCards.length}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {heroCards.map((c, idx) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setHeroIdx(idx)}
                          aria-label={`Preview ${c.title}`}
                          className={`w-2.5 h-2.5 transition-colors ${
                            idx === heroIdx ? 'bg-[#FF4A12]' : 'bg-[#3C3B37] hover:bg-[#6E6B63]'
                          }`}
                        />
                      ))}
                      <button
                        type="button"
                        onClick={() => setHeroPlaying((v) => !v)}
                        aria-label={heroPlaying ? 'Pause hero preview' : 'Play hero preview'}
                        className="ml-2 w-8 h-8 flex items-center justify-center bg-[#232320] hover:bg-[#2F2F2B] text-[#F1EEE7] rounded-[4px]"
                      >
                        {heroPlaying ? <Pause size={14} /> : <Play size={14} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. TEMPLATE SHOWCASE (DARKROOM LIGHT-TABLE) */}
        <section id="templates" className="bg-[#141413] text-[#F1EEE7] py-16 lg:py-24 border-y border-[rgba(241,238,231,0.1)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div className="space-y-2 max-w-2xl">
                <h2 className="text-[32px] sm:text-[42px] font-bold tracking-[-0.025em] leading-[1.08]">
                  Ten distinct Y2K recap templates
                </h2>
                <p className="text-[15px] text-[#A8A49B]">
                  Each card has its own layout, display typeface, and animation style. Hover any card to preview motion, switch aspect ratios live, or click to start customizing right away with sample data.
                </p>
              </div>

              {/* Live Ratio Switcher */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="font-mono-ui text-[12px] text-[#9E9A90] mr-1">Ratio:</span>
                {(['4:5', '1:1', '16:9'] as AspectRatio[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setShowcaseRatio(r)}
                    className={`h-9 px-3.5 text-[13px] font-mono-ui rounded-[6px] border transition-colors ${
                      showcaseRatio === r
                        ? 'bg-[#FF4A12] text-[#121211] border-[#FF4A12] font-semibold'
                        : 'bg-[#1E1E1C] text-[#D8D4CB] border-[rgba(241,238,231,0.16)] hover:border-[rgba(241,238,231,0.38)]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Category filter strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 studio-scroll studio-scroll-dark">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`h-9 px-3.5 text-[13px] rounded-[6px] border whitespace-nowrap transition-colors ${
                    activeCategory === cat
                      ? 'bg-[#F1EEE7] text-[#121211] border-[#F1EEE7] font-medium'
                      : 'bg-transparent text-[#B5B0A6] border-[rgba(241,238,231,0.14)] hover:text-[#F1EEE7]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Responsive Showcase Grid */}
            <div
              className={`grid gap-7 ${
                showcaseRatio === '16:9'
                  ? 'grid-cols-1 md:grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {visibleTemplates.map(({ meta, card }) => {
                const isHovered = hoveredTemplate === meta.id;
                return (
                  <article
                    key={meta.id}
                    onMouseEnter={() => setHoveredTemplate(meta.id)}
                    onMouseLeave={() => setHoveredTemplate((cur) => (cur === meta.id ? null : cur))}
                    className="group relative bg-[#1C1C1A] border border-[rgba(241,238,231,0.12)] p-3.5 transition-transform duration-200 hover:-translate-y-0.5 flex flex-col"
                  >
                    <CornerCropMarks dark />

                    <div className="relative overflow-hidden bg-[#0E0E0D]">
                      <CardCanvas
                        card={card}
                        ratio={showcaseRatio}
                        renderWidth={showcaseRatio === '16:9' ? 640 : 480}
                        playing={isHovered}
                      />
                      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 via-black/45 to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center justify-between gap-2">
                        <span className="font-mono-ui text-[11px] text-[#F1EEE7]">
                          {meta.artDirection}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleUseTemplate(meta.id)}
                          className="btn-primary h-9 px-3.5 text-[13px] inline-flex items-center gap-1.5"
                        >
                          Customize card
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="pt-3.5 flex items-start justify-between gap-3">
                      <div className="space-y-0.5">
                        <h3 className="text-[16px] font-semibold text-[#F1EEE7]">{meta.name}</h3>
                        <p className="text-[13px] text-[#A8A49B] leading-snug">{meta.represents}</p>
                      </div>
                      <span className="font-mono-ui text-[11px] text-[#9E9A90] shrink-0 pt-0.5">
                        {meta.category}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>

            <p className="mt-8 text-[13px] font-mono-ui text-[#86827A]">
              Previews shown with sample developer data (@maya-k). Connect your GitHub account or edit any layer manually in the Studio.
            </p>
          </div>
        </section>

        {/* 3. HOW IT WORKS */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-xl mb-12 space-y-2">
            <h2 className="text-[32px] sm:text-[40px] font-bold tracking-[-0.025em] leading-[1.1]">
              From GitHub profile to shareable reel in minutes
            </h2>
            <p className="text-[15px] text-[#4B4944]">
              No account creation required. Customize every layer if you enjoy designing, or export immediately as-is.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: '01',
                title: 'Connect GitHub or pick a template',
                desc: 'Enter your GitHub username or profile URL to pull your real 2026 public stats, or jump straight into any default template and type your own text.',
                icon: Layers,
              },
              {
                num: '02',
                title: 'Edit headings, backgrounds & stickers',
                desc: 'Tweak the oversized background display name, upload transparent PNG cutouts, swap fonts and Y2K textures, or copy an AI image prompt for custom backgrounds.',
                icon: Sliders,
              },
              {
                num: '03',
                title: 'Export crisp PNGs & smooth video',
                desc: 'Switch cleanly between 4:5, 1:1, and 16:9. Download individual PNG cards, a ZIP pack, or a frame-accurate MP4/WebM video with optional soundtrack.',
                icon: Film,
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="bg-[#E6E2D9] border border-[rgba(18,18,17,0.14)] rounded-[10px] p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-ui text-[13px] font-semibold text-[#4B4944]">
                      {step.num}
                    </span>
                    <Icon size={18} strokeWidth={1.6} className="text-[#4B4944]" />
                  </div>
                  <h3 className="text-[20px] font-semibold tracking-tight">{step.title}</h3>
                  <p className="text-[14px] leading-relaxed text-[#4B4944]">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. INTERACTIVE LIVE CUSTOMIZATION DEMO */}
        <section className="bg-[#E6E2D9] border-y border-[rgba(18,18,17,0.14)] py-16 lg:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5 space-y-6">
                <div className="space-y-2">
                  <h2 className="text-[32px] sm:text-[40px] font-bold tracking-[-0.025em] leading-[1.08]">
                    Every heading and background layer is yours to edit
                  </h2>
                  <p className="text-[15px] text-[#4B4944]">
                    Try typing your own handle right here. What you see on this canvas is the exact pixel output you export as PNG or video.
                  </p>
                </div>

                <div className="bg-[#F1EEE7] border border-[rgba(18,18,17,0.16)] rounded-[10px] p-5 space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="mini-bg-name" className="block text-[13px] font-medium text-[#121211]">
                      Background display word
                    </label>
                    <input
                      id="mini-bg-name"
                      type="text"
                      value={miniName}
                      onChange={(e) => setMiniName(e.target.value)}
                      maxLength={22}
                      className="w-full h-11 px-3 bg-white border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[14px] font-mono-ui"
                      placeholder="Your GitHub username"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="mini-heading" className="block text-[13px] font-medium text-[#121211]">
                      Card heading
                    </label>
                    <input
                      id="mini-heading"
                      type="text"
                      value={miniHeadline}
                      onChange={(e) => setMiniHeadline(e.target.value)}
                      maxLength={32}
                      className="w-full h-11 px-3 bg-white border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[14px]"
                      placeholder="Your name or title"
                    />
                  </div>

                  <div className="space-y-2">
                    <span className="block text-[13px] font-medium text-[#121211]">Ink color</span>
                    <div className="flex items-center gap-2">
                      {['#FF4A12', '#1D4ED8', '#D2122E', '#15803D', '#121211'].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setMiniInk(hex)}
                          aria-label={`Set ink ${hex}`}
                          className={`w-9 h-9 rounded-[6px] border-2 transition-transform ${
                            miniInk === hex ? 'border-[#121211] scale-105' : 'border-transparent'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center justify-between pt-1 cursor-pointer">
                    <span className="text-[13px] font-medium text-[#121211]">35mm photocopy grain</span>
                    <input
                      type="checkbox"
                      checked={miniGrain}
                      onChange={(e) => setMiniGrain(e.target.checked)}
                      className="w-4 h-4 accent-[#FF4A12]"
                    />
                  </label>

                  <Link
                    href="/studio"
                    className="btn-primary w-full h-11 flex items-center justify-center gap-2 text-[14px] no-underline"
                  >
                    Open full card studio
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 flex justify-center">
                <div className="w-full max-w-[440px] relative">
                  <CornerCropMarks />
                  <div className="bg-[#141413] p-3">
                    <CardCanvas card={miniCard} ratio="4:5" renderWidth={540} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. CARDS VS VIDEO PREVIEW */}
        <section ref={compareRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-[32px] sm:text-[40px] font-bold tracking-[-0.025em] leading-[1.1]">
                Static cards and animated video from the same engine
              </h2>
              <p className="text-[15px] text-[#4B4944]">
                Export high-resolution PNG cards for carousels, or stitch your deck into a frame-accurate 30fps video with transitions and music. Preview matches export pixel for pixel.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setComparePlaying((v) => !v)}
              className="btn-secondary h-10 px-4 text-[13px] inline-flex items-center gap-2 self-start md:self-auto"
            >
              {comparePlaying ? <Pause size={14} /> : <Play size={14} />}
              {comparePlaying ? 'Pause video sample' : 'Play video sample'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-[#E6E2D9] border border-[rgba(18,18,17,0.14)] rounded-[10px] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-[16px]">
                  <ImageIcon size={17} strokeWidth={1.6} />
                  Static PNG card
                </div>
                <span className="font-mono-ui text-[12px] text-[#4B4944]">1080×1350 / 2× HQ</span>
              </div>
              <div className="bg-[#141413] p-2.5 max-w-[360px] mx-auto">
                <CardCanvas card={allSampleCards[2].card} ratio="4:5" renderWidth={440} playing={false} />
              </div>
              <p className="text-[13px] text-[#4B4944]">
                Download any individual card or export the entire set in a single ZIP archive ready for Instagram and LinkedIn carousels.
              </p>
            </div>

            <div className="bg-[#141413] text-[#F1EEE7] border border-[rgba(18,18,17,0.2)] rounded-[10px] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-semibold text-[16px]">
                  <Film size={17} strokeWidth={1.6} />
                  Animated recap video
                </div>
                <span className="font-mono-ui text-[12px] text-[#A8A49B]">30fps · MP4 / WebM</span>
              </div>
              <div className="bg-[#0B0B0A] p-2.5 max-w-[360px] mx-auto">
                <CardCanvas
                  card={allSampleCards[0].card}
                  ratio="4:5"
                  renderWidth={440}
                  playing={comparePlaying}
                />
              </div>
              <p className="text-[13px] text-[#A8A49B]">
                Encoded offline frame-by-frame with preloaded fonts and pre-mixed audio so frame 0 is just as smooth as the finale.
              </p>
            </div>
          </div>
        </section>

        {/* 6. EXPORT, ASPECT RATIOS & PRIVACY */}
        <section className="bg-[#E6E2D9] border-t border-[rgba(18,18,17,0.14)] py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-[#F1EEE7] border border-[rgba(18,18,17,0.14)] rounded-[10px] p-6 space-y-3">
                <Download size={18} strokeWidth={1.6} className="text-[#4B4944]" />
                <h3 className="text-[18px] font-semibold">Three native aspect ratios</h3>
                <p className="text-[14px] text-[#4B4944] leading-relaxed">
                  Switch between {RATIO_DIMENSIONS['4:5'].label} (default), {RATIO_DIMENSIONS['1:1'].label}, and {RATIO_DIMENSIONS['16:9'].label} at any time. Layouts intelligently reflow instead of awkwardly cropping.
                </p>
              </div>

              <div className="bg-[#F1EEE7] border border-[rgba(18,18,17,0.14)] rounded-[10px] p-6 space-y-3">
                <Share2 size={18} strokeWidth={1.6} className="text-[#4B4944]" />
                <h3 className="text-[18px] font-semibold">Ready for LinkedIn, X &amp; Reels</h3>
                <p className="text-[14px] text-[#4B4944] leading-relaxed">
                  Exported files automatically include your GitHub username. Use native sharing on mobile or download-and-post shortcuts for LinkedIn and X on desktop.
                </p>
              </div>

              <div className="bg-[#F1EEE7] border border-[rgba(18,18,17,0.14)] rounded-[10px] p-6 space-y-3">
                <Layers size={18} strokeWidth={1.6} className="text-[#4B4944]" />
                <h3 className="text-[18px] font-semibold">100% client-side privacy</h3>
                <p className="text-[14px] text-[#4B4944] leading-relaxed">
                  Zero backend servers. Your uploaded photos, transparent PNGs, audio files, and rendered videos stay inside your browser and are never uploaded anywhere.
                </p>
              </div>
            </div>

            {/* 7. FINAL CTA */}
            <div className="mt-12 bg-[#141413] text-[#F1EEE7] rounded-[10px] p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h2 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.02em] leading-tight">
                  Build your 2026 developer recap
                </h2>
                <p className="text-[15px] text-[#A8A49B]">
                  Connect your GitHub profile in seconds, or open the studio with default templates and craft your own cards from scratch.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/create"
                  className="btn-primary h-12 px-6 inline-flex items-center justify-center gap-2 text-[15px] no-underline"
                >
                  Create my recap
                  <ArrowRight size={16} />
                </Link>
                <Link
                  href="/studio"
                  className="btn-dark h-12 px-5 inline-flex items-center justify-center text-[14px] no-underline"
                >
                  Start from templates
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
