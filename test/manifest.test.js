// Consistency checks between the manifest and the code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DEFAULT_CONFIG } from '../src/config.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const index = await readFile(new URL('../index.js', import.meta.url), 'utf8');
const LANGS = ['en', 'fr', 'de', 'es'];

// Every multi-language text of the manifest (objects holding an `en` key).
function collectTexts(node, found = []) {
  if (Array.isArray(node)) node.forEach((n) => collectTexts(n, found));
  else if (node && typeof node === 'object') {
    if (typeof node.en === 'string') found.push(node);
    else Object.values(node).forEach((n) => collectTexts(n, found));
  }
  return found;
}

test('the integration is a cloud text-to-speech provider', () => {
  assert.equal(manifest.type, 'tts');
  assert.deepEqual(manifest.transports, ['cloud']);
  assert.deepEqual(manifest.categories, ['assistants']);
});

test('every manifest action has a registered handler', () => {
  for (const action of manifest.actions) {
    assert.ok(index.includes(`onAction('${action.key}'`), `action "${action.key}" has no handler`);
  }
  assert.ok(index.includes('onTtsSynthesize'));
});

test('every multi-language text exists in en, fr, de and es', () => {
  for (const text of collectTexts(manifest)) {
    for (const lang of LANGS) {
      assert.ok(text[lang], `missing ${lang} for "${text.en}"`);
    }
  }
});

test('config_schema defaults stay consistent with DEFAULT_CONFIG', () => {
  for (const field of manifest.config_schema) {
    if (field.default !== undefined) {
      assert.equal(DEFAULT_CONFIG[field.key], field.default, field.key);
    }
  }
});

test('the manifest version is the package version, and the image is tagged with it', () => {
  assert.equal(manifest.version, pkg.version);
  assert.ok(manifest.docker_image.endsWith(`:${manifest.version}`));
});

test('the catalog description holds 10 to 100 characters per language', () => {
  for (const lang of LANGS) {
    const text = manifest.description[lang];
    assert.ok(text.length >= 10 && text.length <= 100, `description.${lang}: ${text.length}`);
  }
});
