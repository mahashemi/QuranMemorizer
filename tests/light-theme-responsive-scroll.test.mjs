import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const theme = readFileSync(new URL('../static/css/sanctuary-theme.css', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../static/css/styles.css', import.meta.url), 'utf8');

function luminance(hex) {
  const channels = hex.match(/[a-f0-9]{2}/gi).map(value => parseInt(value, 16) / 255);
  const linear = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrastRatio(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

test('Light home placeholders meet WCAG AA normal-text contrast on the search surface', () => {
  const match = theme.match(/:root\[data-theme="light"\] \.home-sura-search::placeholder,[\s\S]*?:root\[data-theme="light"\] \.home-global-search-input::placeholder\s*\{\s*color:\s*(#[0-9a-f]{6})/i);
  assert.ok(match, 'light-theme placeholder colour must be explicit');
  assert.ok(contrastRatio(match[1], '#fffdf8') >= 4.5, 'placeholder contrast must be at least 4.5:1');
  assert.doesNotMatch(theme, /\.home-sura-search::placeholder,[\s\S]*?color:\s*#858779/i);
  assert.ok(theme.includes(':root[data-theme="light"] .home-sura-search::placeholder,'));
});

test('Light home cards keep a parchment surface and readable text in hover, focus and active states', () => {
  assert.match(theme, /:root\[data-theme="light"\] \.home-mode-card:hover,[\s\S]*?:root\[data-theme="light"\] \.home-mode-card:active\s*\{[\s\S]*?background:\s*linear-gradient\(145deg,#fffdf8,#e9dcc4\)/);
  assert.match(theme, /:root\[data-theme="light"\] \.home-mode-card:hover strong[\s\S]*?color:\s*#26352d/);
  assert.match(theme, /:root\[data-theme="light"\] \.home-sura-item:hover,[\s\S]*?background:\s*#f1e7d4/);
  assert.match(theme, /:root\[data-theme="light"\] \.home-global-search-input:focus-visible[\s\S]*?outline:\s*2px solid #805b27/);
});

test('Light home daily content and source metadata use explicit dark-on-parchment colours', () => {
  assert.match(theme, /:root\[data-theme="light"\] \.daily-hadith-language,[\s\S]*?\.hadith-source-link,[\s\S]*?color:\s*#805b27/);
  assert.match(theme, /:root\[data-theme="light"\] \.hadith-card \.daily-hadith-text,[\s\S]*?color:\s*#26352d/);
});

test('Home, reader, sidebar, settings and search results retain independent touch scroll containers', () => {
  const blockStart = styles.lastIndexOf('/* Responsive scroll containers:');
  const scrollBlock = styles.slice(blockStart);
  assert.ok(blockStart >= 0, 'responsive scroll contract must be documented in CSS');
  for (const selector of ['.home-page', '.reader', '.scroll', '.settings-sheet', '.home-global-search-results']) {
    assert.ok(scrollBlock.includes(selector), 'missing touch-scroll treatment for ' + selector);
  }
  assert.match(scrollBlock, /-webkit-overflow-scrolling:\s*touch/);
  assert.match(scrollBlock, /overscroll-behavior-y:\s*contain/);
  assert.match(scrollBlock, /\.home-global-search-results\s*\{[\s\S]*?overflow-y:\s*auto/);
  assert.match(theme, /\.home-global-search-results\s*\{[\s\S]*?max-height:\s*min\(55dvh,\s*430px\)/);
  assert.match(theme, /\.home-page\s*\{[\s\S]*?align-items:\s*safe center[\s\S]*?justify-content:\s*safe center/);
});

test('responsive scroll behaviour is explicitly retained at the supported viewport breakpoints', () => {
  for (const width of [900, 600, 430, 380, 360]) {
    assert.match(styles, new RegExp('@media\\s*\\(max-width:\\s*' + width + 'px\\)'));
  }
  assert.match(theme, /@media\s*\(max-width:\s*600px\)[\s\S]*?\.home-page\s*\{[\s\S]*?align-items:\s*safe flex-start/);
  assert.match(styles, /@media\s*\(max-width:\s*900px\)[\s\S]*?\.reader,[\s\S]*?-webkit-overflow-scrolling:\s*touch/);
});


test('Light theme strengthens palette contrast and keeps both search placeholders explicit', () => {
  assert.match(theme, /--text:\s*#202d25/);
  assert.match(theme, /--muted:\s*#596657/);
  assert.match(theme, /\.home-sura-search::placeholder,[\s\S]*?\.home-global-search-input::placeholder[\s\S]*?color:\s*#62685c/);
});
