import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export class GeminiApiError extends Error {
  statusCode: number;
  code?: string;

  constructor(message: string, statusCode = 502, code?: string) {
    super(message);
    this.name = 'GeminiApiError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Creates a server-side GoogleGenAI client configured exclusively for the
 * Gemini Developer API (`vertexai: false`) with no geographic/location headers.
 */
export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  return new GoogleGenAI({
    apiKey,
    vertexai: false,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function isPermanentClientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /PERMISSION_DENIED|API_KEY_INVALID|INVALID_ARGUMENT|FAILED_PRECONDITION|403|401|400|NOT_FOUND|404/i.test(
    msg
  );
}

export function isTransientOverloadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /503|504|429|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|temporarily/i.test(
    msg
  );
}

function extractRawGeminiDetails(err: unknown): {
  status?: number;
  apiStatus?: string;
  message: string;
} {
  const raw = err instanceof Error ? err.message : String(err);
  const errObj = err as { status?: number } | null;
  let parsedStatus: number | undefined =
    typeof errObj?.status === 'number' ? errObj.status : undefined;
  let parsedApiStatus: string | undefined;
  let parsedMessage = raw;

  const jsonStart = raw.indexOf('{');
  if (jsonStart !== -1) {
    try {
      const payload = JSON.parse(raw.slice(jsonStart)) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (payload?.error) {
        if (typeof payload.error.code === 'number') {
          parsedStatus = payload.error.code;
        }
        if (typeof payload.error.status === 'string') {
          parsedApiStatus = payload.error.status;
        }
        if (typeof payload.error.message === 'string') {
          parsedMessage = payload.error.message;
        }
      }
    } catch {
      // Keep raw message if JSON slice is not valid JSON
    }
  }

  return { status: parsedStatus, apiStatus: parsedApiStatus, message: parsedMessage };
}

export function formatGeminiError(err: unknown): GeminiApiError {
  if (err instanceof GeminiApiError) {
    return err;
  }

  const { status, apiStatus, message } = extractRawGeminiDetails(err);
  const combined = `${apiStatus ?? ''} ${message}`.toLowerCase();

  if (
    combined.includes('user location is not supported') ||
    (combined.includes('failed_precondition') && combined.includes('location'))
  ) {
    return new GeminiApiError(
      'Gemini API rejected the server request due to regional availability (HTTP 400 FAILED_PRECONDITION: User location is not supported for the API use). Deploy your backend in a supported region (e.g., Render US West/Oregon or US East/Ohio) and ensure IPv4 outbound routing is enabled.',
      400,
      'FAILED_PRECONDITION'
    );
  }

  if (
    combined.includes('api_key_invalid') ||
    combined.includes('api key not valid') ||
    status === 401
  ) {
    return new GeminiApiError(
      'Gemini API rejected the configured GEMINI_API_KEY. Verify that GEMINI_API_KEY is valid in your server environment variables.',
      401,
      'API_KEY_INVALID'
    );
  }

  if (combined.includes('permission_denied') || status === 403) {
    return new GeminiApiError(
      'Gemini API permission denied (403). Verify that your GEMINI_API_KEY has access to the Gemini Developer API.',
      403,
      'PERMISSION_DENIED'
    );
  }

  if (combined.includes('resource_exhausted') || status === 429) {
    return new GeminiApiError(
      'Gemini API quota or rate limit exceeded (429). Please wait a moment and try again.',
      429,
      'RESOURCE_EXHAUSTED'
    );
  }

  if (combined.includes('not_found') || status === 404) {
    return new GeminiApiError(
      'Requested Gemini model is unavailable or unsupported (404).',
      404,
      'NOT_FOUND'
    );
  }

  if (status === 503 || status === 504 || combined.includes('unavailable')) {
    return new GeminiApiError(
      'Gemini AI service is temporarily unavailable. Please try again in a few moments.',
      503,
      'UNAVAILABLE'
    );
  }

  return new GeminiApiError(
    `Gemini AI request failed: ${message}`,
    typeof status === 'number' && status >= 400 && status < 600 ? status : 502,
    apiStatus
  );
}

export async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (isPermanentClientError(err) || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 700 * attempt));
    }
  }
  throw lastErr;
}

export async function generateStructuredJsonWithFallback(
  ai: GoogleGenAI,
  contents: string,
  responseSchema: Record<string, unknown>
): Promise<string> {
  try {
    const response = await withRetry(
      () =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema,
          },
        }),
      2
    );
    return (response.text ?? '{}').trim();
  } catch (err) {
    if (!isTransientOverloadError(err)) {
      throw formatGeminiError(err);
    }
    try {
      const liteResponse = await withRetry(
        () =>
          ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents,
            config: {
              responseMimeType: 'application/json',
              responseSchema,
            },
          }),
        2
      );
      return (liteResponse.text ?? '{}').trim();
    } catch (fallbackErr) {
      throw formatGeminiError(fallbackErr);
    }
  }
}
