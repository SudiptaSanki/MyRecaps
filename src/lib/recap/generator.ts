import type { CardDoc, GitHubRecapData, TemplateId } from '@/types/recap';
import { getTemplateMeta } from '@/lib/templates/catalog';

/**
 * Selects and generates 4–7 personalized recap cards based ONLY on meaningful
 * available GitHub data. Never forces hollow cards when an account has limited activity.
 */
export function selectRecapTemplateIds(data: GitHubRecapData): TemplateId[] {
  // LinkedIn & X Creator Recap card selection (only includes cards backed by real data!)
  if (data.social) {
    const chosen: TemplateId[] = ['github-identity'];
    if ((data.social.totalImpressions ?? 0) > 0) {
      chosen.push('year-in-code'); // Total 2026 Impressions card
    }
    if (data.social.topPostText || (data.social.topPostViews ?? 0) > 0) {
      chosen.push('star-performer'); // Top 2026 Post card
    }
    if (data.languages.length >= 2) {
      chosen.push('tech-dna'); // Engagement breakdown card
    }
    if (data.monthlyContributions && data.monthlyContributions.some((v) => v > 0)) {
      chosen.push('coding-consistency'); // Monthly posting/reach cadence card
    }
    if (data.profile.followers >= 20) {
      chosen.push('community-impact'); // Audience reach card
    }
    chosen.push('numbers-receipt'); // Itemized 2026 Creator Summary receipt
    return chosen.slice(0, 7);
  }

  const chosen: TemplateId[] = [];

  // 1. Always start with Identity
  chosen.push('github-identity');

  // 2. Year in Code if calendar data exists and > 0
  if ((data.contributions2026?.value ?? 0) > 0) {
    chosen.push('year-in-code');
  }

  // 3. Coding Consistency if active days >= 10 and longest streak >= 3
  if ((data.activeDays?.value ?? 0) >= 10 && (data.longestStreak?.value ?? 0) >= 3) {
    chosen.push('coding-consistency');
  }

  // 4. Star Performer if top repo has >= 3 stars
  if ((data.mostStarredRepo?.stars ?? 0) >= 3) {
    chosen.push('star-performer');
  } else if (data.biggestProject) {
    // Otherwise highlight their flagship active project
    chosen.push('biggest-project');
  }

  // 5. Tech DNA if at least 2 languages are measured
  if (data.languages.length >= 2) {
    chosen.push('tech-dna');
  }

  // 6. Open Source Journey if meaningful PR/issue/fork activity
  const ossSignals =
    (data.prsOpened2026?.value ?? 0) +
    (data.issuesOpened2026?.value ?? 0) +
    (data.prReviews2026?.value ?? 0) +
    data.totalForks.value;
  if (ossSignals >= 3) {
    chosen.push('open-source-journey');
  }

  // 7. Biggest Project if distinct from Star Performer and we still have room
  if (
    !chosen.includes('biggest-project') &&
    data.biggestProject &&
    data.biggestProject.name !== data.mostStarredRepo?.name &&
    chosen.length < 6
  ) {
    chosen.push('biggest-project');
  }

  // 8. Community Impact if followers >= 20 or forks >= 10 and we have room
  if ((data.profile.followers >= 20 || data.totalForks.value >= 10) && chosen.length < 6) {
    chosen.push('community-impact');
  }

  // 9. Dev Personality if derived and we have room
  if (data.personality && chosen.length < 6) {
    chosen.push('dev-personality');
  }

  // Final card: Always close with itemized 2026 in Numbers receipt
  chosen.push('numbers-receipt');

  // Cap at 7 cards max
  return chosen.slice(0, 7);
}

export function generateRecapCards(data: GitHubRecapData): CardDoc[] {
  const ids = selectRecapTemplateIds(data);
  return ids.map((id) => getTemplateMeta(id).buildCard(data));
}
