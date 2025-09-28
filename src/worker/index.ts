import { parentPort } from 'worker_threads';
import opossum from 'opossum';
import { getLyrics, getSong } from 'genius-lyrics-api';
import OpenAI from 'openai';
import { spotifyApi } from '../main/spotify'; // Use the same well-structured client

console.log('[Worker] Worker process started.');

if (!parentPort) {
  throw new Error('This script must be run as a utility process.');
}

interface ApiKeys {
  geniusApiKey: string;
  llmApiKey: string;
}

/**
 * Main analysis logic that fetches data from all external APIs and performs LLM analysis.
 * @param trackId - The Spotify track ID.
 * @param apiKeys - The necessary API keys for Genius and the LLM.
 */
async function performAnalysis(trackId: string, apiKeys: ApiKeys): Promise<any> {
  console.log(`[Worker] Starting real analysis for trackId: ${trackId}`);

  // 1. Fetch track info from Spotify
  const trackInfo = await spotifyApi.get(`/tracks/${trackId}`);
  const trackName = trackInfo.name;
  const artistName = trackInfo.artists[0].name;

  // 2. Fetch lyrics from Genius
  let lyrics = 'Lyrics not found.';
  try {
    const songs = await getSong({
      apiKey: apiKeys.geniusApiKey,
      title: trackName,
      artist: artistName,
      optimizeQuery: true,
    });
    if (songs && songs.lyrics) {
      lyrics = songs.lyrics;
    }
  } catch (e) {
    console.warn(`[Worker] Could not fetch lyrics for ${trackName}: ${(e as Error).message}`);
  }

  // 3. Send lyrics to LLM for analysis
  const openai = new OpenAI({ apiKey: apiKeys.llmApiKey });
  const prompt = `
    Analyze the following song lyrics. Provide the output in a valid JSON format.
    The JSON object should have these exact keys: "themes", "mood", "literaryDevices", "summary", "appropriateness".
    - "themes": An array of strings representing the main themes.
    - "mood": A string describing the overall mood.
    - "literaryDevices": An array of strings describing literary devices used.
    - "summary": A short string summarizing the song's meaning.
    - "appropriateness": An object with "rating" (e.g., "PG-13") and "reasons" (an array of strings).

    Lyrics:
    ---
    ${lyrics}
    ---
  `;

  let llmAnalysis = {};
  try {
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo-1106', // Model that is good at JSON mode
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
    });
    if (completion.choices[0].message.content) {
      llmAnalysis = JSON.parse(completion.choices[0].message.content);
    }
  } catch (e) {
    console.error(`[Worker] LLM analysis failed: ${(e as Error).message}`);
    throw new Error(`LLM analysis failed: ${(e as Error).message}`);
  }

  // 4. Combine and return the result
  const finalResult = {
    trackId,
    trackName,
    artistName,
    albumName: trackInfo.album.name,
    lyrics,
    provider: 'OpenAI',
    ...llmAnalysis,
  };

  console.log(`[Worker] Analysis complete for trackId: ${trackId}`);
  return finalResult;
}

// --- Circuit Breaker Setup ---
const circuitBreakerOptions = {
  timeout: 30000, // 30 seconds, as LLM calls can be slow
  errorThresholdPercentage: 50,
  resetTimeout: 30000,
};
const breaker = new opossum(performAnalysis, circuitBreakerOptions);
breaker.on('open', () => console.warn('[CircuitBreaker] Breaker is open.'));
breaker.on('close', () => console.log('[CircuitBreaker] Breaker is closed.'));

// --- Message Handling ---
parentPort.on('message', (message) => {
  const { trackId, apiKeys } = message;

  if (!trackId || !apiKeys?.llmApiKey || !apiKeys?.geniusApiKey) {
    const errorMsg = 'Missing trackId or required API keys (LLM, Genius).';
    console.error(`[Worker] ${errorMsg}`);
    parentPort.postMessage({ type: 'error', error: errorMsg });
    return;
  }

  breaker.fire(trackId, apiKeys)
    .then(result => {
      parentPort.postMessage({ type: 'result', result });
    })
    .catch(error => {
      console.error(`[Worker] Circuit breaker caught an error:`, error.message);
      parentPort.postMessage({ type: 'error', error: error.message });
    });
});

// Signal that the worker is ready
parentPort.postMessage('ready');