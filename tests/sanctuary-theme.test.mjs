import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const theme = readFileSync(new URL('../static/css/sanctuary-theme.css', import.meta.url), 'utf8');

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
    '.reader-heading-row', '.brand:focus-visible', '.home-footer::before'
  ]) assert.ok(theme.includes(selector), 'missing visual treatment for ' + selector);
  assert.match(theme, /@media\s*\(max-width:\s*900px\)/);
  assert.match(theme, /@media\s*\(max-width:\s*380px\)/);
  assert.match(theme, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(theme, /:focus-visible/);
});

test('brand subtitle remains visible in Quran, Dua, and Ziyarat reader modes', () => {
  assert.match(theme, /\.collection-active \.brand-sub\s*\{\s*display:\s*block !important/);
});


test('rejected corner-vector decoration is not applied to reading surfaces', () => {
  for (const asset of ['persian-corner-tl.svg', 'persian-corner-tr.svg', 'persian-corner-bl.svg', 'persian-corner-br.svg', 'persian-floral-divider.svg']) {
    assert.ok(theme.includes(asset), 'Persian vector ornament should be referenced: ' + asset);
  }
  for (const selector of ['.aya::before', '.collection-record::before', '.collection-card::before', '.topbar::before', '.mobile-header::before']) assert.ok(!theme.includes(selector));
  assert.ok(theme.includes('body:not(.reader-active) .home-page::after { content: none; display: none; }'));
  assert.match(theme, /\.sidebar-top::after, \.topbar::after, \.mobile-header::after/);
  assert.ok(theme.includes('background: url("../art/persian-floral-divider.svg") center / contain no-repeat;'));
  assert.match(theme, /--sanctuary-green:\s*#0b241d/);
  assert.match(theme, /--sanctuary-line:/);
  assert.ok(theme.includes('.collection-card::after { content: none; }'));
});
