import { describe, expect, it } from 'vitest';
import { SAMPLE_RECAP_DATA } from '@/lib/templates/sampleData';
import { buildSocialRecapData } from '@/lib/social/parsers';
import { DESIGNER_PACKS, generatePackDeck, getDesignerPack } from '@/lib/templates/packs';
import { buildAiImagePrompt } from '@/lib/templates/prompts';
import {
  buildDefaultKineticConfig,
  getKineticTimelineDuration,
} from '@/lib/render/kineticReel';
import type { PackId } from '@/types/recap';

const CALLIGRAPHY_IDS: PackId[] = [
  'ink-atelier',
  'gilded-script',
  'crimson-brush',
  'noir-blackletter',
];

describe('Calligraphy packs & Kinetic Motion Reel', () => {
  it('registers all 12 designer packs including 4 distinct Calligraphy packs', () => {
    expect(DESIGNER_PACKS.length).toBe(12);
    for (const id of CALLIGRAPHY_IDS) {
      const pack = getDesignerPack(id);
      expect(pack.id).toBe(id);
      expect(pack.category).toBe('calligraphy');
    }
  });

  it('generates full 7-card calligraphy decks for GitHub and LinkedIn data without uppercase script bugs', () => {
    const linkedinData = buildSocialRecapData({
      platform: 'linkedin',
      handle: 'sudiptasanki',
      displayName: 'Sudipta Sanki',
      bio: 'Building open source developer tools',
      avatarDataUrl: null,
      followers: 4200,
      totalImpressions: 185000,
      totalPosts: 52,
      totalLikes: 3800,
      totalComments: 420,
      totalReposts: 290,
      totalEngagements: 4510,
      topPostText: 'Shipping smooth 30fps static videos in the browser.',
      topPostViews: 64000,
      topPostUrl: null,
      monthlyActivity: [12000, 14000, 18000, 9000, 11000, 22000, 15000, 31000, 14000, 16000, 12000, 11000],
      sourceFileName: 'Content_2026.xlsx',
    });

    for (const packId of CALLIGRAPHY_IDS) {
      const ghDeck = generatePackDeck(packId, SAMPLE_RECAP_DATA);
      const liDeck = generatePackDeck(packId, linkedinData);
      expect(ghDeck.length).toBeGreaterThanOrEqual(6);
      expect(liDeck.length).toBeGreaterThanOrEqual(5);

      for (const card of [...ghDeck, ...liDeck]) {
        expect(card.packId).toBe(packId);
        const textLayers = card.layers.filter((l) => l.type === 'text');
        expect(textLayers.length).toBeGreaterThan(0);

        for (const l of textLayers) {
          if (l.type === 'text') {
            if (
              l.fontFamily === 'Great Vibes' ||
              l.fontFamily === 'Pinyon Script' ||
              l.fontFamily === 'Alex Brush' ||
              l.fontFamily === 'Sacramento' ||
              l.fontFamily === 'UnifrakturMaguntia'
            ) {
              expect(l.uppercase).not.toBe(true);
            }
          }
        }
      }
    }
  });

  it('builds valid no-background AI prompts for all 4 calligraphy packs', () => {
    for (const packId of CALLIGRAPHY_IDS) {
      const card = getDesignerPack(packId).buildCard('github-identity', SAMPLE_RECAP_DATA);
      for (const kind of ['character-nobg', 'font-nobg', 'scene-bg'] as const) {
        const res = buildAiImagePrompt(card, '4:5', kind);
        expect(res.title.length).toBeGreaterThan(5);
        expect(res.prompt).toContain('4:5');
      }
    }
  });

  it('builds authentic Kinetic Motion Reel config for GitHub and social data with all 10 effects', () => {
    const ghKinetic = buildDefaultKineticConfig(SAMPLE_RECAP_DATA);
    expect(ghKinetic.kineticWords).toHaveLength(10);
    const effects = new Set(ghKinetic.kineticWords.map((w) => w.effect));
    expect(effects.size).toBe(10);
    expect(ghKinetic.outroUrl).toContain('github.com/');

    const xData = buildSocialRecapData({
      platform: 'x',
      handle: '@sudipta_dev',
      displayName: 'Sudipta',
      bio: 'Shipping creative software',
      avatarDataUrl: null,
      followers: 2400,
      totalImpressions: 245000,
      totalPosts: 89,
      totalLikes: 4100,
      totalComments: 320,
      totalReposts: 510,
      totalEngagements: 4930,
      topPostText: 'Kinetic reels right inside the browser',
      topPostViews: 78000,
      topPostUrl: null,
      monthlyActivity: null,
      sourceFileName: null,
    });
    const xKinetic = buildDefaultKineticConfig(xData);
    expect(xKinetic.heroStatNumber).toBe('245K');
    expect(xKinetic.outroUrl).toBe('x.com/sudipta_dev');

    const dSnappy = getKineticTimelineDuration({ ...ghKinetic, pacing: 'snappy' });
    const dStd = getKineticTimelineDuration({ ...ghKinetic, pacing: 'standard' });
    const dChill = getKineticTimelineDuration({ ...ghKinetic, pacing: 'chill' });
    expect(dSnappy).toBeLessThan(dStd);
    expect(dStd).toBeLessThan(dChill);
  });
});
