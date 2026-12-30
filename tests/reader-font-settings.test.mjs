import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const app = readFileSync(new URL('../static/js/app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../static/css/styles.css', import.meta.url), 'utf8');
const theme = readFileSync(new URL('../static/css/sanctuary-theme.css', import.meta.url), 'utf8');

test('Settings exposes independent, accessible font-size sliders for every reading text type', () => {
  for (const [id, label, variable] of [
    ['fontSizeArabic', 'Arabic font size', '--arabic-font-size'],
    ['fontSizeTransliteration', 'Transliteration font size', '--transliteration-font-size'],
    ['fontSizeEnglish', 'English translation font size', '--english-font-size'],
    ['fontSizeUrdu', 'Urdu translation font size', '--urdu-font-size'],
    ['fontSizePersian', 'Persian translation font size', '--persian-font-size']
  ]) {
    assert.match(html, new RegExp('id="' + id + '"'));
    assert.match(html, new RegExp('aria-label="' + label + '"'));
    assert.ok(app.includes(variable));
    assert.ok(styles.includes(variable));
  }
  assert.match(app, /fontSizes:\s*\{\s*arabic:\s*32/);
  assert.match(app, /fontSizes:\s*\{ \.\.\.state\.fontSizes \}/);
  assert.match(app, /input\.addEventListener\('input', applyControlValue\)/);
  assert.match(app, /input\.addEventListener\('change', applyControlValue\)/);
  assert.match(app, /const applyControlValue = \(\) =>[\s\S]*?applyFontSizes\(\)[\s\S]*?saveDisplayPrefs\(\)/);
});

test('font-size preferences are clamped, persisted, and restored independently', () => {
  assert.match(app, /saved\.fontSizes && typeof saved\.fontSizes === 'object'/);
  assert.match(app, /state\.fontSizes\[key\] = Math\.round\(Math\.max\(limits\.min, Math\.min\(limits\.max, value\)\)\)/);
  assert.match(app, /fontSizes: \{ \.\.\.state\.fontSizes \}/);
  assert.match(app, /--arabic-font-size', state\.fontSizes\.arabic \+ 'px'/);
  assert.match(app, /--transliteration-font-size', state\.fontSizes\.transliteration \+ 'px'/);
});

test('Settings keeps Done and adds a top-right icon-only save button with tooltip and accessible name', () => {
  assert.match(html, /class="sheet-heading-row"[\s\S]*?id="btnSaveSettings"[^>]*title="Save settings"[^>]*aria-label="Save settings"/);
  assert.match(html, /id="sheetDone"[^>]*>Done<\/button>/);
  assert.match(app, /if \(el\.btnSaveSettings\) el\.btnSaveSettings\.addEventListener\('click'/);
  assert.match(app, /function closeSettings\(\) \{\s*saveDisplayPrefs\(\);/);
  assert.match(app, /el\.settingsBackdrop\.addEventListener\('click', closeSettings\)/);
  assert.match(app, /el\.sheetDone\.addEventListener\('click', closeSettings\)/);
  assert.match(app, /saveDisplayPrefs\(\) \? 'Settings saved' : 'Could not save settings on this device\.'/);
  assert.match(app, /if \(el\.settingsSheet\.classList\.contains\('open'\)\) \{ closeSettings\(\); return; \}/);
  assert.match(theme, /\.sheet-save-btn:focus-visible/);
  assert.match(theme, /\.font-size-control input\[type="range"\]/);
});

test('responsive reader rules preserve user-selected font sizes at phone and narrow-phone breakpoints', () => {
  for (const [selector, variable] of [
    ['arabic', '--arabic-font-size'],
    ['translit', '--transliteration-font-size'],
    ['english', '--english-font-size'],
    ['urdu', '--urdu-font-size'],
    ['persian', '--persian-font-size']
  ]) {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    assert.match(styles, new RegExp('\\.' + escaped + '\\s*\\{[^}]*font-size:\\s*var\\(' + variable));
  }
  assert.doesNotMatch(styles, /\\.arabic\\s*\\{\\s*font-size:\\s*(?:27|24)px/);
  assert.doesNotMatch(styles, /\\.translit\\s*\\{[^}]*font-size:\\s*12\\.5px/);
  assert.doesNotMatch(styles, /\\.english\\s*\\{[^}]*font-size:\\s*13\\.5px/);
  assert.doesNotMatch(styles, /\\.urdu\\s*\\{[^}]*font-size:\\s*(?:17|16)px/);
  assert.doesNotMatch(styles, /\\.persian\\s*\\{[^}]*font-size:\\s*(?:14\\.5|14)px/);
});
