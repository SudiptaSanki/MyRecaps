export interface ParsedGitHubInput {
  ok: true;
  username: string;
  inputType: 'username' | 'profile-url';
}

export interface InvalidGitHubInput {
  ok: false;
  error: string;
}

export type GitHubInputResult = ParsedGitHubInput | InvalidGitHubInput;

const RESERVED_PATHS = new Set([
  'about',
  'account',
  'apps',
  'blog',
  'collections',
  'contact',
  'copilot',
  'customer-stories',
  'dashboard',
  'enterprise',
  'events',
  'explore',
  'features',
  'gist',
  'issues',
  'join',
  'login',
  'logout',
  'marketplace',
  'new',
  'notifications',
  'organizations',
  'orgs',
  'pricing',
  'pulls',
  'readme',
  'search',
  'security',
  'sessions',
  'settings',
  'signup',
  'site',
  'sponsors',
  'team',
  'topics',
  'trending',
]);

// Official GitHub username rule: 1-39 chars, alphanumeric or single hyphens, no leading/trailing hyphen
const USERNAME_RE = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;

/**
 * Strictly validates either a GitHub username or a GitHub profile URL.
 * Rejects unrelated websites, repository URLs, gist URLs, and reserved GitHub routes.
 */
export function parseGitHubInput(rawInput: string): GitHubInputResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a GitHub username or profile URL.' };
  }

  // Detect URL-like input (protocol, domain, or slashes)
  const looksLikeUrl =
    /^https?:\/\//i.test(trimmed) ||
    trimmed.includes('/') ||
    trimmed.includes('.') ||
    trimmed.includes('?');

  if (looksLikeUrl) {
    let urlString = trimmed;
    if (!/^https?:\/\//i.test(urlString)) {
      urlString = `https://${urlString}`;
    }

    let parsed: URL;
    try {
      parsed = new URL(urlString);
    } catch {
      return {
        ok: false,
        error: 'That does not look like a valid GitHub profile URL (e.g. https://github.com/username).',
      };
    }

    const host = parsed.hostname.toLowerCase();
    if (host !== 'github.com' && host !== 'www.github.com') {
      return {
        ok: false,
        error: 'Only GitHub profile URLs are supported (github.com/username). Other websites are not allowed.',
      };
    }

    const segments = parsed.pathname.split('/').filter(Boolean);
    if (segments.length === 0) {
      return {
        ok: false,
        error: 'Paste a full GitHub profile URL that includes your username (e.g. github.com/octocat).',
      };
    }

    if (segments.length > 1) {
      return {
        ok: false,
        error: `That looks like a repository or sub-page link. Paste your profile URL instead: github.com/${segments[0]}`,
      };
    }

    const candidate = segments[0];
    if (RESERVED_PATHS.has(candidate.toLowerCase())) {
      return {
        ok: false,
        error: `"${candidate}" is a GitHub system route, not a user profile.`,
      };
    }

    if (!USERNAME_RE.test(candidate)) {
      return {
        ok: false,
        error: `"${candidate}" is not a valid GitHub username.`,
      };
    }

    return { ok: true, username: candidate, inputType: 'profile-url' };
  }

  // Plain username mode (allow optional leading @)
  const cleanUser = trimmed.replace(/^@/, '');
  if (!cleanUser) {
    return { ok: false, error: 'Enter a GitHub username after @.' };
  }

  if (RESERVED_PATHS.has(cleanUser.toLowerCase())) {
    return {
      ok: false,
      error: `"${cleanUser}" is a reserved GitHub path, not a personal username.`,
    };
  }

  if (!USERNAME_RE.test(cleanUser)) {
    return {
      ok: false,
      error: 'GitHub usernames can only contain letters, numbers, and single hyphens (1–39 chars).',
    };
  }

  return { ok: true, username: cleanUser, inputType: 'username' };
}
