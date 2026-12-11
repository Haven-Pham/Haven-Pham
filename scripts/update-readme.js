// Rewrites the LATEST-REPOS block of README.md with the most recently pushed public repositories.
// Runs in GitHub Actions (Node 20+, global fetch). GITHUB_TOKEN is optional but avoids rate limits.
'use strict';

const fs = require('fs');
const path = require('path');

const USER = process.env.GITHUB_USER || 'Haven-Pham';
const LIMIT = 6;
const START = '<!-- LATEST-REPOS:START -->';
const END = '<!-- LATEST-REPOS:END -->';
const MAX_DESC_LEN = 180;
const README_PATH = path.join(__dirname, '..', 'README.md');

// Curated fallbacks when a repository's GitHub description has not yet been set in repo settings.
const FALLBACK_DESCRIPTIONS = {
  'taiwan-semiconductor-supply-chain-bullwhip':
    'Bullwhip, working capital and monthly-revenue early warning across 35 Taiwan chip and electronics firms, from official filings, with an EN/繁中 dashboard.',
  'taiwan-electronics-mrp-control-tower':
    'MRP, clear-to-build and E&O control tower for a modelled Taiwan electronics plant, driven by real MOEA cycle data, with an EN/繁中 dashboard.',
  'Learning-Mandarine-Chinese':
    'Browser-only Traditional Chinese study app for TOCFL: spaced review, the 7,517-word TOCFL list, CC-CEDICT lookup and stroke practice.',
};

function cleanInlineText(text) {
  return String(text || '')
    .replace(/\r?\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\|/g, '\\|')
    .replace(/\$/g, '\\$')
    .trim();
}

function truncateText(text, maxLen = MAX_DESC_LEN) {
  if (text.length <= maxLen) return text;
  const clipped = text.slice(0, maxLen - 1);
  const lastSpace = clipped.lastIndexOf(' ');
  return `${(lastSpace > 40 ? clipped.slice(0, lastSpace) : clipped).trimEnd()}…`;
}

function extractReadmeSummary(markdown) {
  if (!markdown) return '';
  const lines = String(markdown).split(/\r?\n/);
  const parts = [];
  let inCode = false;

  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith('```') || line.startsWith('~~~')) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    if (!line) {
      if (parts.length > 0) break;
      continue;
    }
    // Skip headings, badge/link-only lines, images, blockquotes, HTML tags, tables, rules, and lists before prose.
    if (
      /^#+\s/.test(line) ||
      /^(?:!?\[[^\]]*\]\([^)]*\)\s*)+$/.test(line) ||
      /^\[!\[/.test(line) ||
      /^>/.test(line) ||
      /^<[^>]+>/.test(line) ||
      /^[-*_]{3,}$/.test(line) ||
      /^\|/.test(line) ||
      /^[-*+]\s/.test(line) ||
      /^\d+\.\s/.test(line)
    ) {
      if (parts.length > 0) break;
      continue;
    }
    // Strip markdown links/formatting into clean plain text.
    const plain = line
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\*([^*]+)\*/g, '$1')
      .replace(/<[^>]+>/g, '')
      .trim();
    if (plain.length >= 20) {
      parts.push(plain);
      if (parts.join(' ').length >= 90) break;
    }
  }

  return truncateText(cleanInlineText(parts.join(' ')));
}

function resolveLiveUrl(repo, user = USER) {
  const home = (repo.homepage || '').trim();
  const isHttp = /^https?:\/\//i.test(home);
  const isPortfolioRepo = String(repo.name || '').toLowerCase() === 'portfolio';
  // Avoid repeating the general personal portfolio link on non-Portfolio project rows.
  const isGenericPortfolio = /^https?:\/\/haven-portfolio02\.vercel\.app(\/|\?|#|$)/i.test(home);
  if (isHttp && (isPortfolioRepo || !isGenericPortfolio)) return home;
  if (repo.has_pages) return `https://${String(user).toLowerCase()}.github.io/${encodeURIComponent(repo.name)}/`;
  return '';
}

function formatRepoRow(repo, resolvedDesc, user = USER) {
  const updated = String(repo.pushed_at || '').slice(0, 10) || '—';
  const desc = truncateText(cleanInlineText(resolvedDesc || '')) || '—';
  const liveUrl = resolveLiveUrl(repo, user);
  const nameCell = liveUrl
    ? `[**${repo.name}**](${repo.html_url}) · [live](${liveUrl})`
    : `[**${repo.name}**](${repo.html_url})`;
  const lang = cleanInlineText(repo.language || '—') || '—';
  return `| ${nameCell} | ${desc} | ${lang} | ${updated} |`;
}

function buildLatestReposBlock(rows) {
  return [
    START,
    '| Repository | Description | Language | Last push |',
    '|---|---|---|---|',
    ...rows,
    END,
  ].join('\n');
}

function rewriteLatestReposBlock(readme, rows) {
  const pattern = new RegExp(`${START}[\\s\\S]*?${END}`);
  if (!pattern.test(readme)) {
    throw new Error('LATEST-REPOS markers not found in README.md');
  }
  // Use a replacer function so $, $&, $`, $' inside repo descriptions are inserted verbatim.
  return readme.replace(pattern, () => buildLatestReposBlock(rows));
}

async function fetchReadmeSummary(user, repoName, headers) {
  try {
    const url = `https://api.github.com/repos/${encodeURIComponent(user)}/${encodeURIComponent(repoName)}/readme`;
    const res = await fetch(url, {
      headers: { ...headers, Accept: 'application/vnd.github.raw+json' },
    });
    if (!res.ok) return '';
    return extractReadmeSummary(await res.text());
  } catch {
    return '';
  }
}

async function resolveDescription(repo, user, headers) {
  const direct = cleanInlineText(repo.description || '');
  if (direct) return direct;
  if (FALLBACK_DESCRIPTIONS[repo.name]) return FALLBACK_DESCRIPTIONS[repo.name];
  const fromReadme = await fetchReadmeSummary(user, repo.name, headers);
  return fromReadme || '—';
}

async function main() {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': `${USER}-readme` };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const url = `https://api.github.com/users/${encodeURIComponent(USER)}/repos?type=owner&sort=pushed&per_page=100`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    const rem = res.headers.get('x-ratelimit-remaining');
    const reset = res.headers.get('x-ratelimit-reset');
    throw new Error(`GitHub API ${res.status} ${res.statusText} (ratelimit-remaining=${rem}, reset=${reset})`);
  }

  const userLower = USER.toLowerCase();
  const repos = (await res.json())
    .filter(r => !r.fork && !r.archived && !r.private && String(r.name || '').toLowerCase() !== userLower)
    .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))
    .slice(0, LIMIT);

  const rows = [];
  for (const repo of repos) {
    const desc = await resolveDescription(repo, USER, headers);
    rows.push(formatRepoRow(repo, desc, USER));
  }

  const readme = fs.readFileSync(README_PATH, 'utf8');
  const next = rewriteLatestReposBlock(readme, rows);
  fs.writeFileSync(README_PATH, next);
  console.log(`Listed ${rows.length} repositories.`);
}

if (require.main === module) {
  main().catch(err => {
    console.error(err.message);
    process.exit(1);
  });
}

module.exports = {
  FALLBACK_DESCRIPTIONS,
  cleanInlineText,
  truncateText,
  extractReadmeSummary,
  resolveLiveUrl,
  formatRepoRow,
  buildLatestReposBlock,
  rewriteLatestReposBlock,
};
