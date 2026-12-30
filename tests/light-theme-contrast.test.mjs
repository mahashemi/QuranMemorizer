import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const theme = readFileSync(new URL('../static/css/sanctuary-theme.css', import.meta.url), 'utf8');

function luminance(hex) {
  const channels = hex.replace('#', '').match(/.{2}/g).map(value => parseInt(value, 16) / 255);
  const [r, g, b] = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

test('light-theme gold text accent meets WCAG AA for normal text on ivory surfaces', () => {
  assert.match(theme, /--accent:\s*#805b27/);
  assert.ok(contrastRatio('#805b27', '#fffaf0') >= 4.5);
  assert.ok(contrastRatio('#354338', '#fffaf0') >= 4.5);
  assert.ok(contrastRatio('#465345', '#fffaf0') >= 4.5);
});

test('light home page overrides nested dark-theme text on the Imam and Hadith cards', () => {
  for (const selector of [
    '.imam-awaiting-message',
    '.imam-awaiting-reflection',
    '.imam-awaiting-prayer',
    '.imam-awaiting-message [lang="ar"]',
    '.hadith-card .daily-hadith-text',
    '.home-footer p',
    '.home-footer-sub'
  ]) assert.ok(theme.includes(selector), 'missing light-theme home contrast override: ' + selector);
});

test('light home search results use the actual results container class and readable colors', () => {
  assert.match(theme, /:root\[data-theme="light"\] \.home-global-search-results\s*\{/);
  assert.doesNotMatch(theme, /:root\[data-theme="light"\] \.home-search-results\s*\{/);
  assert.match(theme, /\.home-search-result-main small,[\s\S]*?color:\s*#687467/);
  assert.match(theme, /\.home-search-result-domain\s*\{[\s\S]*?color:\s*#805b27/);
});

test('light home page keeps focus indicators visible on keyboard-accessible controls', () => {
  assert.match(theme, /\.home-mode-card:focus-visible,[\s\S]*?outline:\s*3px solid #805b27/);
  assert.match(theme, /\.home-search-result:focus-visible/);
});
