'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  FALLBACK_DESCRIPTIONS,
  extractReadmeSummary,
  resolveLiveUrl,
  formatRepoRow,
  rewriteLatestReposBlock,
} = require('../scripts/update-readme');

test('extractReadmeSummary skips headings, badges, blockquotes, lists, and fences while keeping prose starting with a link', () => {
  const md = [
    '# Sample Repo',
    '[![CI](https://example.com/ci.svg)](https://example.com)',
    '![Banner](assets/banner.png)',
    '> **TL;DR:** Quoted callout skipped before main prose.',
    '1. Numbered list item skipped.',
    '~~~bash',
    'echo ignored',
    '~~~',
    '',
    '[Taiwan](https://example.com) electronics supply chains run on **DuckDB** and [MOPS](https://example.com/mops).',
    '',
    'Second paragraph ignored.',
  ].join('\n');

  assert.equal(
    extractReadmeSummary(md),
    'Taiwan electronics supply chains run on DuckDB and MOPS.'
  );
});

test('resolveLiveUrl keeps Portfolio own live URL, suppresses generic portfolio URLs on other repos, and requires http(s)', () => {
  assert.equal(
    resolveLiveUrl({ name: 'taiwan-electronics-mrp-control-tower', homepage: '', has_pages: true }, 'Haven-Pham'),
    'https://haven-pham.github.io/taiwan-electronics-mrp-control-tower/'
  );
  assert.equal(
    resolveLiveUrl({ name: 'demand-forecasting', homepage: 'https://haven-portfolio02.vercel.app', has_pages: false }, 'Haven-Pham'),
    ''
  );
  assert.equal(
    resolveLiveUrl({ name: 'fnb', homepage: 'https://haven-portfolio02.vercel.app/?scroll=projects', has_pages: false }, 'Haven-Pham'),
    ''
  );
  assert.equal(
    resolveLiveUrl({ name: 'Portfolio', homepage: 'https://haven-portfolio02.vercel.app/', has_pages: false }, 'Haven-Pham'),
    'https://haven-portfolio02.vercel.app/'
  );
  assert.equal(
    resolveLiveUrl({ name: 'bad-home', homepage: 'example.com/no-scheme', has_pages: false }, 'Haven-Pham'),
    ''
  );
  assert.equal(
    resolveLiveUrl({ name: 'custom-app', homepage: 'https://demo.example.com', has_pages: false }, 'Haven-Pham'),
    'https://demo.example.com'
  );
});

test('formatRepoRow escapes pipes and dollar signs, prevents blank descriptions, and attaches live link', () => {
  const row = formatRepoRow(
    {
      name: 'taiwan-semiconductor-supply-chain-bullwhip',
      html_url: 'https://github.com/Haven-Pham/taiwan-semiconductor-supply-chain-bullwhip',
      has_pages: true,
      homepage: '',
      language: 'Python',
      pushed_at: '2026-12-08T10:00:00Z',
    },
    'Real TWSE | MOPS data: saves NT$3.29M vs NT$6.96M',
    'Haven-Pham'
  );

  assert.match(row, /\[\*\*taiwan-semiconductor-supply-chain-bullwhip\*\*\]/);
  assert.match(row, /\[live\]\(https:\/\/haven-pham\.github\.io\/taiwan-semiconductor-supply-chain-bullwhip\/\)/);
  assert.match(row, /Real TWSE \\\| MOPS data: saves NT\\\$3\.29M vs NT\\\$6\.96M/);
  assert.match(row, /\| 2026-12-08 \|$/);

  const blankRow = formatRepoRow(
    { name: 'empty-repo', html_url: 'https://github.com/Haven-Pham/empty-repo', has_pages: false, language: null, pushed_at: '2026-12-08T00:00:00Z' },
    '',
    'Haven-Pham'
  );
  assert.match(blankRow, /\| — \| — \| 2026-12-08 \|$/);
});

test('FALLBACK_DESCRIPTIONS covers new flagship Taiwan repos and Mandarin app', () => {
  for (const key of [
    'taiwan-semiconductor-supply-chain-bullwhip',
    'taiwan-electronics-mrp-control-tower',
    'Learning-Mandarine-Chinese',
  ]) {
    assert.ok(FALLBACK_DESCRIPTIONS[key] && FALLBACK_DESCRIPTIONS[key].length > 30, `Missing fallback for ${key}`);
  }
});

test('rewriteLatestReposBlock inserts $ special replacement tokens verbatim without corruption', () => {
  const doc = 'HeaderTop\n<!-- LATEST-REPOS:START -->\nold\n<!-- LATEST-REPOS:END -->\nFooterBottom';
  const tricky = "| [**a**](https://example.com) | Saves $& and $` and $' and $$100 | Python | 2026-12-08 |";
  const out = rewriteLatestReposBlock(doc, [tricky]);
  assert.ok(out.includes(tricky), 'Replacement string with $ special tokens must be preserved verbatim');
  assert.equal(out.split('HeaderTop').length - 1, 1, '$` must not duplicate document prefix');
  assert.equal(out.split('FooterBottom').length - 1, 1, "$' must not duplicate document suffix");
  assert.throws(() => rewriteLatestReposBlock('no markers here', []), /LATEST-REPOS markers not found/);
});
