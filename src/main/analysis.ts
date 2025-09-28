import { ipcMain, utilityProcess } from 'electron'
import path from 'path'
import db from './db'
import { getSecret } from './keystore'
import { IPC_CHANNELS, AnalysisStartPayload } from '../shared/ipc'

/**
 * Checks the database for a cached analysis of a track.
 * @param trackId - The ID of the track to check.
 * @returns The cached analysis data or null if not found.
 */
function checkCache(trackId: string): any | null {
  console.log(`[Analysis] Checking cache for trackId: ${trackId}`);
  const stmt = db.prepare('SELECT analysis_data FROM songs_cache WHERE track_id = ?');
  const result = stmt.get(trackId) as { analysis_data: string } | undefined;

  if (result) {
    console.log(`[Analysis] Cache hit for trackId: ${trackId}`);
    return JSON.parse(result.analysis_data);
  }

  console.log(`[Analysis] Cache miss for trackId: ${trackId}`);
  return null;
}

/**
 * Stores a completed analysis in the database.
 * @param trackId - The ID of the track.
 * @param analysisData - The analysis result from the worker.
 */
function storeResult(trackId: string, analysisData: any) {
  const stmt = db.prepare(
    `INSERT OR REPLACE INTO songs_cache (track_id, spotify_id, track_name, artist_name, album_name, analysis_data, provider, created_at, last_accessed)
     VALUES (@track_id, @spotify_id, @track_name, @artist_name, @album_name, @analysis_data, @provider, @created_at, @last_accessed)`
  );

  const now = Date.now();
  stmt.run({
    track_id: trackId,
    spotify_id: analysisData.trackId,
    track_name: analysisData.trackName,
    artist_name: analysisData.artistName,
    album_name: analysisData.albumName,
    analysis_data: JSON.stringify(analysisData),
    provider: analysisData.provider || 'Unknown',
    created_at: now,
    last_accessed: now
  });
  console.log(`[Analysis] Result for trackId ${trackId} stored in database.`);

  // Also record this event in the history table
  const historyStmt = db.prepare(
    `INSERT INTO analysis_history (track_id, user_action, timestamp) VALUES (?, ?, ?)`
  );
  historyStmt.run(trackId, 'analyze', now);
  console.log(`[History] Logged 'analyze' action for trackId ${trackId}.`);
}

/**
 * Starts the analysis process for a given track.
 * @param event - The IPC event object.
 * @param payload - The data containing the trackId.
 */
async function startAnalysis(event: Electron.IpcMainEvent, payload: AnalysisStartPayload) {
  const { trackId } = payload;
  const cachedResult = checkCache(trackId);

  if (cachedResult) {
    event.sender.send(IPC_CHANNELS.ANALYSIS_RESULT, { trackId, analysis: cachedResult });
    return;
  }

  // Check for required API keys before starting the worker
  const llmApiKey = await getSecret('llm_api_key');
  const geniusApiKey = await getSecret('genius_api_key');

  if (!llmApiKey || !geniusApiKey) {
    const errorMsg = 'LLM or Genius API key is not set. Please set them in Settings.';
    console.error(`[Analysis] Pre-flight check failed: ${errorMsg}`);
    event.sender.send(IPC_CHANNELS.ANALYSIS_ERROR, { trackId, error: errorMsg });
    return;
  }

  console.log(`[Analysis] Spawning worker for trackId: ${trackId}`);

  const workerPath = path.join(__dirname, '../worker/index.js');

  const worker = utilityProcess.fork(workerPath, [], {
    serviceName: `analysis-worker-${trackId}`,
    stdio: 'pipe'
  });

  worker.stdout?.on('data', (data) => console.log(`[Worker][${worker.pid}] stdout: ${data.toString()}`));
  worker.stderr?.on('data', (data) => console.error(`[Worker][${worker.pid}] stderr: ${data.toString()}`));

  worker.on('message', (message) => {
    if (message === 'ready') {
      const apiKeys = { llmApiKey, geniusApiKey };
      worker.postMessage({ trackId, apiKeys });
    } else if (message.type === 'result') {
      const { result } = message;
      storeResult(trackId, result);
      event.sender.send(IPC_CHANNELS.ANALYSIS_RESULT, { trackId, analysis: result });
      worker.kill();
    } else if (message.type === 'error') {
      console.error(`[Analysis] Worker error for trackId ${trackId}:`, message.error);
      event.sender.send(IPC_CHANNELS.ANALYSIS_ERROR, { trackId, error: message.error });
      worker.kill();
    }
  });

  worker.on('exit', (code) => {
    console.log(`[Analysis] Worker process for trackId ${trackId} exited with code: ${code}`);
  });
}

/**
 * Sets up IPC handlers for the analysis module.
 */
export function initializeAnalysisHandlers() {
  ipcMain.on(IPC_CHANNELS.ANALYSIS_START, startAnalysis);
}