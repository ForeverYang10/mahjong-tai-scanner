/**
 * Cloudflare Pages Function: GET /api/config
 */
import { DEFAULT_GEMINI_MODEL, ALLOWED_GEMINI_MODELS } from '../../vision-api.js';

export async function onRequestGet({ env }) {
  const serverVisionReady = Boolean((env?.GEMINI_API_KEY || '').trim());
  const requirePasscode = Boolean((env?.APP_PASSCODE || '').trim());
  const configuredModel = (env?.GEMINI_MODEL || '').trim();
  const defaultModel = ALLOWED_GEMINI_MODELS.has(configuredModel)
    ? configuredModel
    : DEFAULT_GEMINI_MODEL;

  return new Response(
    JSON.stringify({ serverVisionReady, requirePasscode, defaultModel }),
    {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  );
}
