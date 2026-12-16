import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { createAcapelaClient, AcapelaError } from '../src/acapela.js';
import { createSynthesizer, testConnection, voiceFor } from '../src/tts.js';

const config = normalizeConfig({ email: 'a@b.fr', password: 'pw' });
const MP3 = Buffer.from([0xff, 0xfb, 0x90, 0x00, 1, 2, 3]);

// Fake Acapela Cloud: records the calls, never touches the network.
function fakeFetch({ commandStatus = 200, tokens = ['t1'] } = {}) {
  const calls = [];
  const impl = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ url, body });
    if (url.endsWith('/login/')) {
      return new Response(JSON.stringify({ token: tokens.shift() }), { status: 200 });
    }
    return new Response(commandStatus === 200 ? MP3 : 'no', { status: commandStatus });
  };
  return { impl, calls };
}

test('normalizeConfig applies defaults and trims text', () => {
  const c = normalizeConfig({ voice_fr: '  ', api_url: 'https://x.test/api//', email: ' a@b.fr ' });
  assert.equal(c.voice_fr, 'Louise');
  assert.equal(c.api_url, 'https://x.test/api');
  assert.equal(c.email, 'a@b.fr');
  assert.equal(normalizeConfig().password, '');
});

test('voiceFor picks the language voice, else the default', () => {
  assert.equal(voiceFor('fr-FR', config), 'Louise');
  assert.equal(voiceFor('EN', config), 'Heather');
  assert.equal(voiceFor('de_DE', config), 'Claudia');
  assert.equal(voiceFor('it', config), config.default_voice);
  assert.equal(voiceFor(null, config), config.default_voice);
});

test('synthesis through the fake Gladys returns an audio/mpeg clip', async () => {
  const { impl, calls } = fakeFetch();
  const gladys = createFakeGladys();
  gladys.onTtsSynthesize(createSynthesizer(() => config, impl));
  const ack = await gladys.fake.ttsSynthesize('Bonjour', 'fr');
  assert.equal(ack.success, true);
  assert.equal(ack.data.audio, `audio/mpeg;base64,${MP3.toString('base64')}`);
  assert.equal(calls[1].body.voice, 'Louise');
  assert.equal(calls[1].body.text, 'Bonjour');
});

test('the login token is reused, and renewed once when refused', async () => {
  const { impl, calls } = fakeFetch();
  const client = createAcapelaClient(config, impl);
  await client.synthesize('Louise', 'a');
  await client.synthesize('Louise', 'b');
  assert.equal(calls.filter((c) => c.url.endsWith('/login/')).length, 1);

  const refused = fakeFetch({ commandStatus: 401, tokens: ['a', 'b'] });
  await assert.rejects(
    createAcapelaClient(config, refused.impl).synthesize('Louise', 'x'),
    AcapelaError,
  );
  assert.equal(refused.calls.filter((c) => c.url.endsWith('/login/')).length, 2);
});

test('missing credentials and network failures are explicit errors', async () => {
  await assert.rejects(
    createAcapelaClient(normalizeConfig(), fakeFetch().impl).synthesize('Louise', 'x'),
    /not set/,
  );
  const down = async () => {
    throw new Error('offline');
  };
  await assert.rejects(createAcapelaClient(config, down).synthesize('Louise', 'x'), /unreachable/);
});

test('testConnection reports success and failure in four languages', async () => {
  const ok = await testConnection(config, fakeFetch().impl);
  assert.ok(ok.en && ok.fr && ok.de && ok.es);
  const ko = await testConnection(normalizeConfig(), fakeFetch().impl);
  assert.match(ko.fr, /Échec/);
});
