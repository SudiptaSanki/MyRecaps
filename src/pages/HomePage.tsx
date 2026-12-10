import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { ArrowRight, Download, Film, Image as ImageIcon, Layers, Pause, Play, Share2, Sliders } from 'lucide-react';
import { RATIO_DIMENSIONS, type AspectRatio, type CardDoc, type PackId, type TemplateId } from '@/types/recap';
import { DESIGNER_PACKS, generatePackDeck, getDesignerPack } from '@/lib/templates/packs';
import { SAMPLE_RECAP_DATA } from '@/lib/templates/sampleData';
import { CardCanvas } from '@/components/shared/CardCanvas';
import { useProjectStore } from '@/lib/store/projectStore';
import { Navbar } from '@/components/shared/Navbar';
import { Footer } from '@/components/shared/Footer';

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
  const startFromPack = useProjectStore((s) => s.startFromPack);
  const startFromTemplate = useProjectStore((s) => s.startFromTemplate);
  const setAspectRatio = useProjectStore((s) => s.setAspectRatio);

  // Build hero lead cards across our designer video packs (including Calligraphy packs!)
  const heroShowcase = useMemo(
    () => [
      { pack: DESIGNER_PACKS[0], card: DESIGNER_PACKS[0].buildCard('github-identity', SAMPLE_RECAP_DATA) },
      { pack: DESIGNER_PACKS[8], card: DESIGNER_PACKS[8].buildCard('github-identity', SAMPLE_RECAP_DATA) },
      { pack: DESIGNER_PACKS[2], card: DESIGNER_PACKS[2].buildCard('github-identity', SAMPLE_RECAP_DATA) },
      { pack: DESIGNER_PACKS[9], card: DESIGNER_PACKS[9].buildCard('github-identity', SAMPLE_RECAP_DATA) },
      { pack: DESIGNER_PACKS[1], card: DESIGNER_PACKS[1].buildCard('year-in-code', SAMPLE_RECAP_DATA) },
    ],
    []
  );
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPlaying, setHeroPlaying] = useState(true);

  useEffect(() => {
    if (!heroPlaying) return;
    const timer = window.setInterval(() => {
      setHeroIdx((i) => (i + 1) % heroShowcase.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [heroPlaying, heroShowcase.length]);

  // Showcase state: Browse all 12 Video Packs (filterable by Y2K & Calligraphy) OR inspect all 7 cards inside one Pack!
  const [showcaseRatio, setShowcaseRatio] = useState<AspectRatio>('4:5');
  const [packCategoryFilter, setPackCategoryFilter] = useState<'all' | 'y2k' | 'calligraphy'>('all');
  const [inspectPackId, setInspectPackId] = useState<PackId | 'all'>('all');
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const packLeadCards = useMemo(
    () =>
      DESIGNER_PACKS.filter((p) =>
        packCategoryFilter === 'all'
          ? true
          : packCategoryFilter === 'calligraphy'
            ? p.category === 'calligraphy'
            : p.category !== 'calligraphy'
      ).map((pack) => ({
        pack,
        leadCard: pack.buildCard('github-identity', SAMPLE_RECAP_DATA),
        deckCount: generatePackDeck(pack.id, SAMPLE_RECAP_DATA).length,
      })),
    [packCategoryFilter]
  );

  const inspectedDeck = useMemo(() => {
    if (inspectPackId === 'all') return [];
    return generatePackDeck(inspectPackId, SAMPLE_RECAP_DATA);
  }, [inspectPackId]);

  // Interactive mini-customizer on homepage (real portrait + switchable pack style + editable name!)
  const [miniPackId, setMiniPackId] = useState<PackId>('acid-flash');
  const [miniBgWord, setMiniBgWord] = useState('maya-k');
  const [miniHeadline, setMiniHeadline] = useState('Maya Kulkarni');
  const [miniGrain, setMiniGrain] = useState(true);

  const miniCard: CardDoc = useMemo(() => {
    const base = getDesignerPack(miniPackId).buildCard('github-identity', SAMPLE_RECAP_DATA);
    return {
      ...base,
      effects: { ...base.effects, grain: miniGrain ? 0.42 : 0 },
      layers: base.layers.map((l) => {
        if (l.role === 'bg-display' && l.type === 'text') {
          return { ...l, content: (miniBgWord.trim() || 'YOURNAME').toUpperCase() };
        }
        if (l.role === 'heading' && l.type === 'text') {
          return { ...l, content: miniHeadline || 'Your Display Name' };
        }
        return l;
      }),
    };
  }, [miniPackId, miniBgWord, miniHeadline, miniGrain]);

  const [comparePlaying, setComparePlaying] = useState(true);

  const handleUsePack = (packId: PackId) => {
    setAspectRatio(showcaseRatio);
    startFromPack(packId);
    navigate('/studio');
  };

  const handleUseSingleCard = (packId: PackId, templateId: TemplateId) => {
    setAspectRatio(showcaseRatio);
    startFromTemplate(templateId, packId);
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
                2026 GitHub recap cards &amp; multi-pack video studio
              </p>
              <h1 className="text-[42px] sm:text-[56px] lg:text-[64px] font-bold tracking-[-0.03em] leading-[1.02] text-[#121211]">
                Your year in code. Your story in pixels.
              </h1>
              <p className="text-[17px] sm:text-[18px] leading-[1.55] text-[#4B4944] max-w-xl">
                Turn your GitHub journey into 8 distinct Y2K &amp; editorial recap video packs. Connect your profile to auto-fill every card, or pick a pack and customize every heading, background word, and photo yourself.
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
                  Explore video packs
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <div className="w-full max-w-[430px] relative">
                <CornerCropMarks />
                <div className="bg-[#141413] p-3 border border-[rgba(18,18,17,0.2)]">
                  <CardCanvas
                    card={heroShowcase[heroIdx].card}
                    ratio="4:5"
                    renderWidth={540}
                    playing={heroPlaying}
                  />
                  <div className="mt-3 flex items-center justify-between text-[#F1EEE7] gap-3">
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium truncate">
                        {heroShowcase[heroIdx].pack.name}
                      </div>
                      <div className="font-mono-ui text-[11px] text-[#9E9A90]">
                        7-card video pack · {heroIdx + 1}/{heroShowcase.length}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {heroShowcase.map((item, idx) => (
                        <button
                          key={item.pack.id}
                          type="button"
                          onClick={() => setHeroIdx(idx)}
                          aria-label={`Preview ${item.pack.name}`}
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

        {/* 2. DESIGNER VIDEO PACKS & CARDS SHOWCASE */}
        <section
          id="templates"
          className="bg-[#141413] text-[#F1EEE7] py-16 lg:py-24 border-y border-[rgba(241,238,231,0.1)]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
              <div className="space-y-2 max-w-2xl">
                <h2 className="text-[32px] sm:text-[42px] font-bold tracking-[-0.025em] leading-[1.08]">
                  {DESIGNER_PACKS.length} designer packs, Y2K and Calligraphy
                </h2>
                <p className="text-[15px] text-[#A8A49B]">
                  Every pack turns your GitHub, LinkedIn, or X activity into a 4 to 7 card deck and animated video. Hover any card to preview motion, inspect every card inside a pack, or switch ratios live.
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

            {/* Pack Filter Strip: View All Packs (Y2K or Calligraphy) OR inspect all 7 cards inside one Pack */}
            <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 studio-scroll studio-scroll-dark">
              <button
                type="button"
                onClick={() => {
                  setInspectPackId('all');
                  setPackCategoryFilter('all');
                }}
                className={`h-9 px-3.5 text-[13px] rounded-[6px] border whitespace-nowrap transition-colors ${
                  inspectPackId === 'all' && packCategoryFilter === 'all'
                    ? 'bg-[#F1EEE7] text-[#121211] border-[#F1EEE7] font-semibold'
                    : 'bg-transparent text-[#B5B0A6] border-[rgba(241,238,231,0.14)] hover:text-[#F1EEE7]'
                }`}
              >
                All {DESIGNER_PACKS.length} packs
              </button>
              <button
                type="button"
                onClick={() => {
                  setInspectPackId('all');
                  setPackCategoryFilter('y2k');
                }}
                className={`h-9 px-3.5 text-[13px] rounded-[6px] border whitespace-nowrap transition-colors ${
                  inspectPackId === 'all' && packCategoryFilter === 'y2k'
                    ? 'bg-[#FF4A12] text-[#121211] border-[#FF4A12] font-semibold'
                    : 'bg-transparent text-[#B5B0A6] border-[rgba(241,238,231,0.14)] hover:text-[#F1EEE7]'
                }`}
              >
                Y2K &amp; Print (8)
              </button>
              <button
                type="button"
                onClick={() => {
                  setInspectPackId('all');
                  setPackCategoryFilter('calligraphy');
                }}
                className={`h-9 px-3.5 text-[13px] rounded-[6px] border whitespace-nowrap transition-colors ${
                  inspectPackId === 'all' && packCategoryFilter === 'calligraphy'
                    ? 'bg-[#E8C677] text-[#121211] border-[#E8C677] font-semibold'
                    : 'bg-transparent text-[#B5B0A6] border-[rgba(241,238,231,0.14)] hover:text-[#F1EEE7]'
                }`}
              >
                Calligraphy (4)
              </button>
              {DESIGNER_PACKS.map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  onClick={() => setInspectPackId(pack.id)}
                  className={`h-9 px-3.5 text-[13px] rounded-[6px] border whitespace-nowrap inline-flex items-center gap-2 transition-colors ${
                    inspectPackId === pack.id
                      ? 'bg-[#F1EEE7] text-[#121211] border-[#F1EEE7] font-semibold'
                      : 'bg-transparent text-[#B5B0A6] border-[rgba(241,238,231,0.14)] hover:text-[#F1EEE7]'
                  }`}
                >
                  <span className="flex items-center -space-x-1">
                    {pack.palettePreview.map((hex, i) => (
                      <span
                        key={i}
                        className="w-2.5 h-2.5 rounded-full border border-black/40"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                  {pack.name}
                </button>
              ))}
            </div>

            {/* MODE A: ALL 8 VIDEO PACKS GRID */}
            {inspectPackId === 'all' ? (
              <div
                className={`grid gap-7 ${
                  showcaseRatio === '16:9'
                    ? 'grid-cols-1 md:grid-cols-2'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                }`}
              >
                {packLeadCards.map(({ pack, leadCard, deckCount }) => {
                  const isHovered = hoveredKey === pack.id;
                  return (
                    <article
                      key={pack.id}
                      onMouseEnter={() => setHoveredKey(pack.id)}
                      onMouseLeave={() => setHoveredKey((cur) => (cur === pack.id ? null : cur))}
                      className="group relative bg-[#1C1C1A] border border-[rgba(241,238,231,0.12)] p-3 transition-transform duration-200 hover:-translate-y-0.5 flex flex-col"
                    >
                      <CornerCropMarks dark />

                      <div className="relative overflow-hidden bg-[#0E0E0D]">
                        <CardCanvas
                          card={leadCard}
                          ratio={showcaseRatio}
                          renderWidth={showcaseRatio === '16:9' ? 600 : 420}
                          playing={isHovered}
                        />
                        <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/85 via-black/50 to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setInspectPackId(pack.id)}
                            className="h-8 px-2.5 text-[11px] font-mono-ui rounded-[5px] bg-[#1E1E1C]/90 text-[#F1EEE7] border border-[rgba(241,238,231,0.25)] hover:bg-[#2E2E2B]"
                          >
                            View {deckCount} cards
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUsePack(pack.id)}
                            className="btn-primary h-8 px-3 text-[12px] inline-flex items-center gap-1"
                          >
                            Use pack
                            <ArrowRight size={13} />
                          </button>
                        </div>
                      </div>

                      <div className="pt-3 flex-1 flex flex-col justify-between gap-2">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-[15px] font-semibold text-[#F1EEE7]">{pack.name}</h3>
                            <span className="font-mono-ui text-[10px] text-[#A8A49B] shrink-0">
                              {deckCount} cards
                            </span>
                          </div>
                          <p className="text-[12px] text-[#A8A49B] leading-snug mt-0.5">{pack.vibe}</p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              /* MODE B: ALL 7 CARDS INSIDE THE SELECTED VIDEO PACK */
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#1E1E1C] border border-[rgba(241,238,231,0.14)] rounded-[8px] p-4">
                  <div>
                    <div className="text-[18px] font-semibold text-[#F1EEE7]">
                      {getDesignerPack(inspectPackId).name} — Full {inspectedDeck.length}-Card Video Deck
                    </div>
                    <p className="text-[13px] text-[#A8A49B]">
                      {getDesignerPack(inspectPackId).vibe}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUsePack(inspectPackId)}
                    className="btn-primary h-10 px-5 text-[13px] inline-flex items-center gap-1.5 shrink-0"
                  >
                    Open full pack in studio
                    <ArrowRight size={14} />
                  </button>
                </div>

                <div
                  className={`grid gap-7 ${
                    showcaseRatio === '16:9'
                      ? 'grid-cols-1 md:grid-cols-2'
                      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                  }`}
                >
                  {inspectedDeck.map((card, i) => {
                    const key = `${inspectPackId}-${card.id}`;
                    const isHovered = hoveredKey === key;
                    return (
                      <article
                        key={card.id}
                        onMouseEnter={() => setHoveredKey(key)}
                        onMouseLeave={() => setHoveredKey((cur) => (cur === key ? null : cur))}
                        className="group relative bg-[#1C1C1A] border border-[rgba(241,238,231,0.12)] p-3.5 flex flex-col"
                      >
                        <CornerCropMarks dark />
                        <div className="relative overflow-hidden bg-[#0E0E0D]">
                          <CardCanvas
                            card={card}
                            ratio={showcaseRatio}
                            renderWidth={showcaseRatio === '16:9' ? 620 : 460}
                            playing={isHovered}
                          />
                          <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 via-black/45 to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-center justify-between gap-2">
                            <span className="font-mono-ui text-[11px] text-[#F1EEE7]">
                              Card 0{i + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUseSingleCard(inspectPackId, card.templateId)}
                              className="btn-primary h-8 px-3 text-[12px] inline-flex items-center gap-1"
                            >
                              Edit this card
                              <ArrowRight size={13} />
                            </button>
                          </div>
                        </div>
                        <div className="pt-3">
                          <h3 className="text-[15px] font-semibold text-[#F1EEE7]">{card.title}</h3>
                          <p className="text-[12px] text-[#A8A49B] mt-0.5">{card.subtitle}</p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="mt-8 text-[13px] font-mono-ui text-[#86827A]">
              Previews use real CC0 public-domain portraits and sample developer data (@maya-k). Connect GitHub anytime to auto-fill your avatar, handle, and 2026 stats across every pack.
            </p>
          </div>
        </section>

        {/* 3. HOW IT WORKS */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-xl mb-12 space-y-2">
            <h2 className="text-[32px] sm:text-[40px] font-bold tracking-[-0.025em] leading-[1.1]">
              One GitHub profile, eight complete recap videos
            </h2>
            <p className="text-[15px] text-[#4B4944]">
              Connect once and switch between every designer pack with a single click, or write every heading and upload your own cutouts manually.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                num: '01',
                title: 'Connect GitHub or choose a pack',
                desc: 'Enter your GitHub username or profile URL to auto-fill all 7 cards with your avatar, handle, and 2026 metrics — or jump straight into any pack and type freely.',
                icon: Layers,
              },
              {
                num: '02',
                title: 'Mix packs, edit text & upload PNGs',
                desc: 'Switch your entire video pack in one click, add individual cards from any other pack, drag layers on canvas, or copy tailored AI image prompts.',
                icon: Sliders,
              },
              {
                num: '03',
                title: 'Export PNGs, ZIP & smooth 30fps video',
                desc: 'Switch between 4:5, 1:1, and 16:9 without awkward crops. Export crisp PNGs or a frame-accurate MP4/WebM video with synchronized music.',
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
                    Try switching designer packs live
                  </h2>
                  <p className="text-[15px] text-[#4B4944]">
                    Type your handle and click any pack below. The exact canvas you see here renders your PNGs and exported video frames.
                  </p>
                </div>

                <div className="bg-[#F1EEE7] border border-[rgba(18,18,17,0.16)] rounded-[10px] p-5 space-y-4">
                  <div className="space-y-2">
                    <span className="block text-[13px] font-medium text-[#121211]">Designer pack style</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {DESIGNER_PACKS.slice(0, 6).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setMiniPackId(p.id)}
                          className={`h-9 px-2.5 text-[12px] rounded-[6px] border text-left flex items-center gap-2 transition-colors ${
                            miniPackId === p.id
                              ? 'bg-[#121211] text-[#F1EEE7] border-[#121211] font-medium'
                              : 'bg-white border-[rgba(18,18,17,0.18)]'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-full shrink-0 border border-black/20"
                            style={{ backgroundColor: p.palettePreview[1] }}
                          />
                          <span className="truncate">{p.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="mini-bg-name" className="block text-[13px] font-medium text-[#121211]">
                      Display word / GitHub handle
                    </label>
                    <input
                      id="mini-bg-name"
                      type="text"
                      value={miniBgWord}
                      onChange={(e) => setMiniBgWord(e.target.value)}
                      maxLength={22}
                      className="w-full h-11 px-3 bg-white border border-[rgba(18,18,17,0.22)] rounded-[6px] text-[14px] font-mono-ui"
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
                    />
                  </div>

                  <label className="flex items-center justify-between pt-1 cursor-pointer">
                    <span className="text-[13px] font-medium text-[#121211]">35mm analog grain</span>
                    <input
                      type="checkbox"
                      checked={miniGrain}
                      onChange={(e) => setMiniGrain(e.target.checked)}
                      className="w-4 h-4 accent-[#FF4A12]"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => handleUsePack(miniPackId)}
                    className="btn-primary w-full h-11 flex items-center justify-center gap-2 text-[14px]"
                  >
                    Open this pack in full studio
                    <ArrowRight size={15} />
                  </button>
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
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-[32px] sm:text-[40px] font-bold tracking-[-0.025em] leading-[1.1]">
                Static cards and animated video from the same engine
              </h2>
              <p className="text-[15px] text-[#4B4944]">
                Download crisp PNGs for carousels or render your entire 7-card pack into a smooth 30fps MP4/WebM reel with pre-mixed audio.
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
                <CardCanvas
                  card={DESIGNER_PACKS[2].buildCard('star-performer', SAMPLE_RECAP_DATA)}
                  ratio="4:5"
                  renderWidth={440}
                  playing={false}
                />
              </div>
              <p className="text-[13px] text-[#4B4944]">
                Export any individual card or package all 7 cards into one ZIP file with your GitHub handle in every filename.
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
                  card={DESIGNER_PACKS[0].buildCard('year-in-code', SAMPLE_RECAP_DATA)}
                  ratio="4:5"
                  renderWidth={440}
                  playing={comparePlaying}
                />
              </div>
              <p className="text-[13px] text-[#A8A49B]">
                Choose between smooth Card Slideshow reels or the Kinetic Motion Reel with liquid stats, word physics, and bento wall exports.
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
                  Switch between {RATIO_DIMENSIONS['4:5'].label} (default), {RATIO_DIMENSIONS['1:1'].label}, and {RATIO_DIMENSIONS['16:9'].label} anytime. Every pack reflows cleanly instead of cropping.
                </p>
              </div>

              <div className="bg-[#F1EEE7] border border-[rgba(18,18,17,0.14)] rounded-[10px] p-6 space-y-3">
                <Share2 size={18} strokeWidth={1.6} className="text-[#4B4944]" />
                <h3 className="text-[18px] font-semibold">Ready for LinkedIn, X &amp; Reels</h3>
                <p className="text-[14px] text-[#4B4944] leading-relaxed">
                  Exported files automatically include your GitHub username. Share natively on mobile or download-and-post directly to LinkedIn and X.
                </p>
              </div>

              <div className="bg-[#F1EEE7] border border-[rgba(18,18,17,0.14)] rounded-[10px] p-6 space-y-3">
                <Layers size={18} strokeWidth={1.6} className="text-[#4B4944]" />
                <h3 className="text-[18px] font-semibold">100% browser-side privacy</h3>
                <p className="text-[14px] text-[#4B4944] leading-relaxed">
                  Zero backend servers. Your uploaded photos, transparent PNG cutouts, audio tracks, and exported videos never leave your device.
                </p>
              </div>
            </div>

            {/* 7. FINAL CTA */}
            <div className="mt-12 bg-[#141413] text-[#F1EEE7] rounded-[10px] p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h2 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.02em] leading-tight">
                  Create your 2026 developer recap
                </h2>
                <p className="text-[15px] text-[#A8A49B]">
                  Connect your GitHub profile once and generate all 8 designer video packs in seconds.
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
                  Open studio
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
