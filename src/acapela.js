// -----------------------------------------------------------------------------
// Acapela Cloud client: login, then one synthesis per request.
//
// Every network call goes through the injected `fetchImpl` (global fetch by
// default), so the tests never touch the network. Never log the password or
// the token.
// -----------------------------------------------------------------------------

const REQUEST_TIMEOUT_MS = 20_000;

export class AcapelaError extends Error {}

async function post(fetchImpl, url, body) {
  let response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    throw new AcapelaError(`Acapela Cloud unreachable: ${err.message}`);
  }
  if (response.status === 401 || response.status === 403) {
    throw new AcapelaError('Acapela Cloud refused the credentials');
  }
  if (!response.ok) {
    throw new AcapelaError(`Acapela Cloud answered HTTP ${response.status}`);
  }
  return response;
}

/**
 * Create a client bound to a normalized config. The login token is cached and
 * renewed once when the service refuses it.
 */
export function createAcapelaClient(config, fetchImpl = globalThis.fetch) {
  let token = null;

  async function login() {
    if (!config.email || !config.password) {
      throw new AcapelaError('Acapela Cloud e-mail and password are not set');
    }
    const response = await post(fetchImpl, `${config.api_url}/login/`, {
      email: config.email,
      password: config.password,
    });
    const data = await response.json();
    if (!data?.token) {
      throw new AcapelaError('Acapela Cloud login returned no token');
    }
    token = data.token;
  }

  async function request(voice, text, retry = true) {
    if (!token) {
      await login();
    }
    try {
      return await post(fetchImpl, `${config.api_url}/command/`, {
        token,
        voice,
        text,
        output: { format: 'mp3' },
      });
    } catch (err) {
      if (retry && /refused the credentials/.test(err.message)) {
        token = null;
        return request(voice, text, false);
      }
      throw err;
    }
  }

  return {
    /** Resolve the mp3 clip of `text` read by `voice`, as a Buffer. */
    async synthesize(voice, text) {
      const response = await request(voice, text);
      const audio = Buffer.from(await response.arrayBuffer());
      if (audio.length === 0) {
        throw new AcapelaError('Acapela Cloud returned an empty clip');
      }
      return audio;
    },
  };
}
