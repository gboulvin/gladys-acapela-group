// -----------------------------------------------------------------------------
// Text-to-speech handler: pick the voice of the requested language, synthesize,
// and return the clip in the format the SDK expects.
// -----------------------------------------------------------------------------

import { createAcapelaClient } from './acapela.js';

const SUPPORTED_LANGUAGES = ['fr', 'en', 'de', 'es'];

/**
 * Voice to use for a language ('fr', 'fr-FR', null...): the voice set for the
 * language, else the default voice.
 */
export function voiceFor(language, config) {
  const base = typeof language === 'string' ? language.toLowerCase().split(/[-_]/)[0] : '';
  return SUPPORTED_LANGUAGES.includes(base) ? config[`voice_${base}`] : config.default_voice;
}

/**
 * Create the `onTtsSynthesize` handler. `getConfig` returns the current config,
 * so a configuration change applies to the next request.
 */
export function createSynthesizer(getConfig, fetchImpl) {
  let client = null;
  let clientConfig = null;
  return async function synthesize(text, language) {
    const config = getConfig();
    if (client === null || clientConfig !== config) {
      client = createAcapelaClient(config, fetchImpl);
      clientConfig = config;
    }
    const mp3 = await client.synthesize(voiceFor(language, config), text);
    return `audio/mpeg;base64,${mp3.toString('base64')}`;
  };
}

/** Handler of the `test_connection` manifest action. */
export async function testConnection(config, fetchImpl) {
  try {
    await createAcapelaClient(config, fetchImpl).synthesize(config.default_voice, 'OK');
    return {
      en: 'Connection to Acapela Cloud works.',
      fr: 'La connexion à Acapela Cloud fonctionne.',
      de: 'Die Verbindung zu Acapela Cloud funktioniert.',
      es: 'La conexión con Acapela Cloud funciona.',
    };
  } catch (err) {
    return {
      en: `Test failed: ${err.message}`,
      fr: `Échec du test : ${err.message}`,
      de: `Test fehlgeschlagen: ${err.message}`,
      es: `Prueba fallida: ${err.message}`,
    };
  }
}
