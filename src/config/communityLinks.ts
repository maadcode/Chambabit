const FALLBACK_REPO_URL = 'https://github.com/maadcode/chambabit';
const FALLBACK_FORMSPREE_URL = 'https://formspree.io/f/xqpqrwkq';

function normalizeUrl(raw: string | undefined, fallback: string): string {
  const cleaned = raw?.trim() ?? '';
  if (!cleaned) {
    return fallback;
  }
  return cleaned.replace(/\/+$/, '');
}

const configuredRepo = import.meta.env.VITE_REPO_URL?.trim() ?? '';
const repoUrl = normalizeUrl(configuredRepo, FALLBACK_REPO_URL);
const formspreeUrl = normalizeUrl(import.meta.env.VITE_FORMSPREE_URL, FALLBACK_FORMSPREE_URL);

export const COMMUNITY_LINKS = {
  repoUrl,
  isCustomRepoConfigured: Boolean(configuredRepo),
  donateScenarioUrl: `${repoUrl}/issues/new?template=nuevo-escenario.yml&labels=scenario%3Atriage`,
  bugReportUrl: `${repoUrl}/issues/new?template=bug-report.yml`,
  contentLicenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  formspreeUrl,
  hasFormspree: Boolean(formspreeUrl),
} as const;
