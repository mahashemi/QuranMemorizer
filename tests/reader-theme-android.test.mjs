import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const app = readFileSync(new URL('../static/js/app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const theme = readFileSync(new URL('../static/css/sanctuary-theme.css', import.meta.url), 'utf8');

test('Dark Green is the default and System, Light, and Dark Green are selectable and persisted', () => {
  assert.match(app, /theme: 'dark-green'/);
  assert.match(app, /\['system', 'light', 'dark-green'\]\.includes\(saved\.theme\)/);
  assert.match(app, /theme: state\.theme/);
  assert.match(app, /root\.dataset\.themeChoice = state\.theme/);
  assert.match(app, /state\.theme === 'system'/);
  assert.match(app, /systemThemeMedia\.addEventListener\('change', syncSystemTheme\)/);
  assert.match(html, /id="themeSelect"/);
  for (const [value, label] of [['system', 'System'], ['light', 'Light'], ['dark-green', 'Dark Green']]) {
    assert.match(html, new RegExp('<option value="' + value + '"[^>]*>' + label + '<\\/option>'));
  }
  assert.match(theme, /:root\[data-theme="light"\]/);
  for (const selector of ['.home-mode-card', '.aya.active', '.player', '.collection-card', '.collection-reading-heading', '.settings-sheet']) {
    assert.ok(theme.includes(selector), 'light theme should cover ' + selector);
  }
});

test('Husary is the first-run Qur’an reciter while saved reciter preferences remain supported', () => {
  const husary = app.indexOf("{ id: 'husary'");
  const minshawi = app.indexOf("{ id: 'minshawi_murattal'");
  assert.ok(husary >= 0 && minshawi > husary, 'Husary must be first in the dropdown');
  assert.match(app, /reciter: RECITERS\[0\]\.id/);
  assert.match(app, /RECITERS\.some\(reciter => reciter\.id === saved\.reciter\)/);
  assert.match(app, /data\/audio\/husary/);
});

test('Ayah focus scrolls only the reader and accounts for the visible responsive header', () => {
  const scrollFunction = app.match(/function scrollAyaCardIntoView\(card\) \{[\s\S]*?\n\}/);
  assert.ok(scrollFunction, 'reader card scrolling helper should exist');
  const source = scrollFunction[0];
  assert.match(source, /window\.matchMedia\('\(max-width: 900px\)'\)/);
  assert.match(source, /document\.querySelector\('\.mobile-header'\)/);
  assert.match(source, /document\.querySelector\('\.topbar'\)/);
  assert.match(source, /window\.getComputedStyle\(header\)\.display !== 'none'/);
  assert.match(source, /headerRect \? headerRect\.bottom : readerRect\.top/);
  assert.match(source, /const gap = 12/);
  assert.match(source, /el\.reader\.scrollTo\(/);
  assert.doesNotMatch(source, /scrollIntoView/);
  assert.match(app, /if \(scrollReader !== false\) scrollAyaCardIntoView\(card\)/);
  assert.match(app, /function focusSharedAya\(aya\)[\s\S]*?scrollAyaCardIntoView\(card\)/);
});

test('mobile font-size controls commit both live input and final change events', () => {
  assert.match(app, /input\.addEventListener\('input', applyControlValue\)/);
  assert.match(app, /input\.addEventListener\('change', applyControlValue\)/);
  assert.match(app, /applyFontSizes\(\);[\s\S]*?saveDisplayPrefs\(\)/);
  assert.match(theme, /\.font-size-control input\[type="range"\][\s\S]*?touch-action: pan-x/);
});


test('Android status-bar inset is isolated to the installed Android app', () => {
  assert.match(app, /document\.body\.classList\.toggle\('native-android-app', isNativeAndroidApp\(\)\)/);
  assert.match(theme, /body\.native-android-app\s*\{[\s\S]*?--safe-top:\s*max\(env\(safe-area-inset-top, 0px\), 24px\);[\s\S]*?--safe-bottom:\s*max\(env\(safe-area-inset-bottom, 0px\), 24px\)/);
  assert.match(theme, /padding-bottom: max\(38px, var\(--safe-bottom, 0px\)\)/);
});

test('global search results stack above the home reading cards on all viewport sizes', () => {
  assert.match(theme, /\.home-global-search\s*\{[^}]*z-index:\s*5/);
  assert.match(theme, /\.home-global-search\s*\{[^}]*isolation:\s*isolate/);
  assert.match(theme, /\.home-global-search-results\s*\{[^}]*z-index:\s*30/);
  assert.match(theme, /\.home-global-search-results\s*\{[^}]*pointer-events:\s*auto/);
  assert.match(theme, /\.home-global-search-results\s*\{[^}]*max-height:\s*min\(55dvh, 430px\)/);
});
