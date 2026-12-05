/**
 * Requirements: R1, S2
 * Injectable Google Gemini REST client with JSON mode, temperature 0.3, 12s timeout,
 * single retry on 429/5xx, and strict API key isolation.
 */

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
export const DEFAULT_TIMEOUT_MS = 12_000;

/**
 * Thrown when the generative AI provider is unconfigured, timed out, rate-limited, or failed.
 */
export class ProviderUnavailableError extends Error {
  /**
   * @param {string} message
   * @param {number} [status]
   */
  constructor(message = 'AI provider temporarily unavailable', status = 503) {
    super(message);
    this.name = 'ProviderUnavailableError';
    this.code = 'PROVIDER_UNAVAILABLE';
    this.status = status;
  }
}

/**
 * Redacts the API key from any diagnostic message.
 * @param {string} text
 * @param {string} apiKey
 * @returns {string}
 */
export function redactSecret(text, apiKey) {
  let cleaned = String(text || '');
  if (apiKey && apiKey.length >= 6) {
    cleaned = cleaned.split(apiKey).join('[REDACTED]');
  }
  return cleaned.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]');
}

/**
 * Extracts and parses a JSON object from Gemini response payload.
 * @param {any} payload
 * @returns {object}
 */
function parseGeminiJsonPayload(payload) {
  const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof rawText !== 'string' || rawText.trim().length === 0) {
    throw new ProviderUnavailableError('Empty response from Gemini', 502);
  }
  const stripped = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(stripped);
  } catch {
    throw new ProviderUnavailableError('Malformed JSON returned by Gemini', 502);
  }
}

/**
 * Delays for ms milliseconds.
 * @param {number} ms
 * @returns {Promise<void>}
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Creates an injectable Gemini REST client.
 *
 * @param {{
 *   apiKey?: string,
 *   model?: string,
 *   fetchImpl?: typeof fetch,
 *   timeoutMs?: number,
 *   retryDelayMs?: number
 * }} [config]
 * @returns {{ generateStructuredTurn: (prompt: { systemInstruction: string, userPrompt: string }) => Promise<object> }}
 */
export function createGeminiProvider(config = {}) {
  const apiKey = config.apiKey ?? process.env.GEMINI_API_KEY ?? '';
  const model = config.model ?? process.env.GEMINI_MODEL ?? DEFAULT_GEMINI_MODEL;
  const fetchImpl = config.fetchImpl ?? globalThis.fetch;
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const retryDelayMs = config.retryDelayMs ?? 250;

  return {
    /**
     * Calls Gemini generateContent expecting strict JSON output.
     * @param {{ systemInstruction: string, userPrompt: string }} prompt
     * @returns {Promise<object>}
     */
    async generateStructuredTurn({ systemInstruction, userPrompt }) {
      if (!apiKey || apiKey.trim().length === 0) {
        throw new ProviderUnavailableError('GEMINI_API_KEY is not configured', 503);
      }
      if (typeof fetchImpl !== 'function') {
        throw new ProviderUnavailableError('Fetch implementation unavailable', 503);
      }

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent`;

      const body = JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.3
        }
      });

      let lastErr = null;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);

        try {
          const response = await fetchImpl(url, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey
            },
            body,
            signal: controller.signal
          });

          clearTimeout(timer);

          if (response.status === 429 || (response.status >= 500 && response.status <= 599)) {
            lastErr = new ProviderUnavailableError(`Gemini HTTP ${response.status}`, response.status);
            if (attempt === 0) {
              await sleep(retryDelayMs);
              continue;
            }
            throw lastErr;
          }

          if (!response.ok) {
            throw new ProviderUnavailableError(`Gemini HTTP ${response.status}`, response.status);
          }

          const json = await response.json();
          return parseGeminiJsonPayload(json);
        } catch (err) {
          clearTimeout(timer);
          if (err instanceof ProviderUnavailableError) {
            lastErr = err;
            if (attempt === 0 && (err.status === 429 || (err.status >= 500 && err.status <= 599))) {
              await sleep(retryDelayMs);
              continue;
            }
            throw err;
          }
          const reason = err?.name === 'AbortError' ? 'Gemini request timed out' : redactSecret(err?.message || 'Network error', apiKey);
          throw new ProviderUnavailableError(reason, 504);
        }
      }

      throw lastErr || new ProviderUnavailableError('Gemini unavailable', 503);
    }
  };
}
