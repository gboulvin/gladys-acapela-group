// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. DEFAULT_CONFIG must stay consistent with the manifest defaults
// (test/manifest.test.js checks it).
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  email: '',
  password: '',
  // Voice used when no voice is set for the requested language.
  default_voice: 'Louise',
  voice_fr: 'Louise',
  voice_en: 'Heather',
  voice_de: 'Claudia',
  voice_es: 'Alba',
  api_url: 'https://acapela-cloud.com/api',
};

const text = (value, fallback) => {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed || fallback;
};

/**
 * Merge the user config with the defaults, so the code never sees `undefined`.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const config = { ...DEFAULT_CONFIG };
  for (const key of Object.keys(DEFAULT_CONFIG)) {
    config[key] = text(raw[key], DEFAULT_CONFIG[key]);
  }
  // The credentials have no default: an empty value stays empty.
  config.email = text(raw.email, '');
  config.password = typeof raw.password === 'string' ? raw.password : '';
  config.api_url = config.api_url.replace(/\/+$/, '');
  return config;
}
