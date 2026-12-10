import { describe, expect, it } from 'vitest';
import { parseGitHubInput } from '../validate';
import { deriveCalendarStats, deriveLanguagesFromRepos } from '../client';
import { selectRecapTemplateIds } from '@/lib/recap/generator';
import { SAMPLE_RECAP_DATA } from '@/lib/templates/sampleData';
import { BUNDLED_TRACKS, recommendTrackForRecap } from '@/lib/audio/synth';

describe('parseGitHubInput', () => {
  it('accepts valid usernames with optional @ prefix', () => {
    expect(parseGitHubInput('torvalds')).toEqual({ ok: true, username: 'torvalds', inputType: 'username' });
    expect(parseGitHubInput('@sindresorhus')).toEqual({ ok: true, username: 'sindresorhus', inputType: 'username' });
    expect(parseGitHubInput('maya-k-2026')).toEqual({ ok: true, username: 'maya-k-2026', inputType: 'username' });
  });

  it('accepts valid GitHub profile URLs with or without protocol/www/query', () => {
    expect(parseGitHubInput('https://github.com/SudiptaSanki')).toEqual({
      ok: true,
      username: 'SudiptaSanki',
      inputType: 'profile-url',
    });
    expect(parseGitHubInput('www.github.com/gaearon/')).toEqual({
      ok: true,
      username: 'gaearon',
      inputType: 'profile-url',
    });
    expect(parseGitHubInput('https://github.com/torvalds?tab=repositories')).toEqual({
      ok: true,
      username: 'torvalds',
      inputType: 'profile-url',
    });
  });

  it('rejects non-GitHub URLs, repository URLs, and reserved paths', () => {
    expect(parseGitHubInput('https://google.com/user').ok).toBe(false);
    expect(parseGitHubInput('https://x.com/torvalds').ok).toBe(false);
    expect(parseGitHubInput('https://github.com/SudiptaSanki/Recaps').ok).toBe(false);
    expect(parseGitHubInput('https://github.com/settings').ok).toBe(false);
    expect(parseGitHubInput('explore').ok).toBe(false);
    expect(parseGitHubInput('-bad-start').ok).toBe(false);
    expect(parseGitHubInput('bad--double').ok).toBe(false);
    expect(parseGitHubInput('').ok).toBe(false);
  });
});

describe('deriveCalendarStats', () => {
  it('calculates streaks, totals, active days, and busiest day accurately', () => {
    const stats = deriveCalendarStats([
      { date: '2026-01-01', count: 2, level: 1 },
      { date: '2026-01-02', count: 5, level: 2 },
      { date: '2026-01-03', count: 0, level: 0 },
      { date: '2026-01-04', count: 12, level: 4 },
      { date: '2026-01-05', count: 3, level: 1 },
      { date: '2026-01-06', count: 1, level: 1 },
    ]);
    expect(stats.total).toBe(23);
    expect(stats.activeDays).toBe(5);
    expect(stats.longestStreak).toBe(3);
    expect(stats.busiestDay).toEqual({ date: '2026-01-04', count: 12 });
    expect(stats.busiestMonth).toEqual({ month: 'January', count: 23 });
  });
});

describe('deriveLanguagesFromRepos & selectRecapTemplateIds', () => {
  it('derives language percentages cleanly', () => {
    const langs = deriveLanguagesFromRepos(SAMPLE_RECAP_DATA.topRepos);
    expect(langs.length).toBeGreaterThan(0);
    expect(langs[0].name).toBe('TypeScript');
  });

  it('generates 4-7 cards for active accounts and minimal cards for quiet accounts', () => {
    const activeIds = selectRecapTemplateIds(SAMPLE_RECAP_DATA);
    expect(activeIds.length).toBeGreaterThanOrEqual(4);
    expect(activeIds.length).toBeLessThanOrEqual(7);
    expect(activeIds[0]).toBe('github-identity');
    expect(activeIds[activeIds.length - 1]).toBe('numbers-receipt');

    const quietData = {
      ...SAMPLE_RECAP_DATA,
      contributions2026: null,
      activeDays: null,
      longestStreak: null,
      mostStarredRepo: null,
      biggestProject: null,
      languages: [],
      prsOpened2026: null,
      issuesOpened2026: null,
      prReviews2026: null,
      totalForks: { value: 0, source: 'github-rest' as const },
      profile: { ...SAMPLE_RECAP_DATA.profile, followers: 2 },
      personality: null,
    };
    const quietIds = selectRecapTemplateIds(quietData);
    expect(quietIds).toEqual(['github-identity', 'numbers-receipt']);
  });

  it('recommends varied soundtracks based on developer activity rather than hardcoding one', () => {
    expect(BUNDLED_TRACKS.length).toBeGreaterThanOrEqual(7);

    const streakHeavy = recommendTrackForRecap({
      ...SAMPLE_RECAP_DATA,
      longestStreak: { value: 62, source: 'derived' },
    });
    const prHeavy = recommendTrackForRecap({
      ...SAMPLE_RECAP_DATA,
      longestStreak: { value: 12, source: 'derived' },
      contributions2026: { value: 500, source: 'derived' },
      prsMerged2026: { value: 45, source: 'github-rest' },
    });
    const chillYear = recommendTrackForRecap({
      ...SAMPLE_RECAP_DATA,
      longestStreak: { value: 4, source: 'derived' },
      contributions2026: { value: 65, source: 'derived' },
      prsMerged2026: { value: 1, source: 'github-rest' },
      prsOpened2026: { value: 1, source: 'github-rest' },
      totalStars: { value: 8, source: 'github-rest' },
      languages: SAMPLE_RECAP_DATA.languages.slice(0, 2),
      personality: null,
    });

    expect(streakHeavy.trackId).toBe('arcade-overdrive');
    expect(prHeavy.trackId).toBe('hyperlink-house');
    expect(chillYear.trackId).toBe('cassette-lofi');
  });
});
