import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const theme = readFileSync(new URL('../static/css/sanctuary-theme.css', import.meta.url), 'utf8');
const ornament = readFileSync(new URL('../static/art/persian-corner-ornament.svg', import.meta.url), 'utf8');

test('Sanctuary theme loads after the base stylesheet without replacing reader styles', () => {
  const base = html.indexOf('static/css/styles.css');
  const sanctuary = html.indexOf('static/css/sanctuary-theme.css');
  assert.ok(base >= 0, 'base stylesheet must remain linked');
  assert.ok(sanctuary > base, 'visual theme must load after base styles');
  assert.match(html, /theme-color" content="#0b241d"/);
});

test('Sanctuary theme defines the emerald and warm-gold design tokens', () => {
  assert.match(theme, /--bg:\s*#071a16/);
  assert.match(theme, /--panel:\s*#0c241e/);
  assert.match(theme, /--accent:\s*#e0c47f/);
  assert.match(theme, /--text:\s*#f4efdf/);
});

test('Sanctuary theme styles home, Quran, collection, and mobile reading surfaces', () => {
  for (const selector of [
    '.home-mode-card', '.sura-heading', '.aya.active', '.player',
    '.collection-card', '.collection-heading', '.aya', '.mobile-domain-nav',
    '.reader-heading-row', '.sura-heading::after', '.mobile-header::after',
    '.sidebar-top::after', '.brand:focus-visible', '.aya::before', '.collection-record::before', '.collection-card::before', '.topbar::before', '.mobile-header::before'
  ]) assert.ok(theme.includes(selector), 'missing visual treatment for ' + selector);
  assert.match(theme, /@media\s*\(max-width:\s*900px\)/);
  assert.match(theme, /@media\s*\(max-width:\s*380px\)/);
  assert.match(theme, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(theme, /:focus-visible/);
});

test('brand subtitle remains visible in Quran, Dua, and Ziyarat reader modes', () => {
  assert.match(theme, /\.collection-active \.brand-sub\s*\{\s*display:\s*block !important/);
});


test('Persian geometric SVG ornaments replace right-angle rules and remain behind content', () => {
  assert.match(theme, /\.aya::before, \.collection-record::before, \.collection-card::before/);
  assert.match(ornament, /<svg[^>]+viewBox=\"0 0 1000 600\"/);\n  assert.equal((ornament.match(/<use href=\"#corner\"/g) || []).length, 4, 'four independently oriented corner motifs are required');\n  assert.match(theme, /background-image:\s*url\("\.\.\/art\/persian-corner-ornament\.svg"\)/);
  assert.match(theme, /background-size:\s*100% 100%/);
  assert.match(theme, /border-radius:\s*inherit/);
  assert.match(theme, /pointer-events:\s*none/);
  assert.match(theme, /\.collection-card::after \{ content: none; \}/);
  assert.doesNotMatch(theme.slice(theme.indexOf('/* Persian manuscript geometry')), /linear-gradient\(var\(--sanctuary-gold\), var\(--sanctuary-gold\)\) left top/);
  assert.match(theme, /@media\s*\(max-width:\s*600px\)/);
  assert.match(theme, /@media\s*\(prefers-contrast:\s*more\)/);
  assert.doesNotMatch(theme, /content:\s*["'][^"']*(?:الله|محمد|بسم الله|الحمد لله)/);
});
