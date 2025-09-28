import { ipcMain } from 'electron';
import { getSecret, setSecret } from './keystore';
import { IPC_CHANNELS } from '../shared/ipc';

const KEY_SPOTIFY_CLIENT_ID = 'spotify_client_id';
const KEY_SPOTIFY_CLIENT_SECRET = 'spotify_client_secret';
const KEY_LLM_API_KEY = 'llm_api_key';
const KEY_GENIUS_API_KEY = 'genius_api_key';

interface ApiKeys {
  spotifyClientId: string;
  spotifyClientSecret: string;
  llmApiKey: string;
  geniusApiKey: string;
}

/**
 * Saves API keys to the secure keystore.
 * @param _event - The IPC event object.
 * @param keys - The API keys to save.
 */
async function handleSetApiKeys(_event: Electron.IpcMainInvokeEvent, keys: ApiKeys) {
  try {
    await Promise.all([
      setSecret(KEY_SPOTIFY_CLIENT_ID, keys.spotifyClientId),
      setSecret(KEY_SPOTIFY_CLIENT_SECRET, keys.spotifyClientSecret),
      setSecret(KEY_LLM_API_KEY, keys.llmApiKey),
      setSecret(KEY_GENIUS_API_KEY, keys.geniusApiKey),
    ]);
    return { success: true };
  } catch (error) {
    console.error('[Settings] Failed to save API keys:', error);
    return { success: false, error: (error as Error).message };
  }
}

/**
 * Retrieves API keys from the secure keystore.
 * @returns An object containing the retrieved API keys.
 */
async function handleGetApiKeys(): Promise<Partial<ApiKeys>> {
  try {
    const [spotifyClientId, spotifyClientSecret, llmApiKey, geniusApiKey] = await Promise.all([
      getSecret(KEY_SPOTIFY_CLIENT_ID),
      getSecret(KEY_SPOTIFY_CLIENT_SECRET),
      getSecret(KEY_LLM_API_KEY),
      getSecret(KEY_GENIUS_API_KEY),
    ]);
    return { spotifyClientId, spotifyClientSecret, llmApiKey, geniusApiKey };
  } catch (error) {
    console.error('[Settings] Failed to retrieve API keys:', error);
    return {};
  }
}

/**
 * Sets up IPC handlers for settings management.
 */
export function initializeSettingsHandlers() {
  ipcMain.handle(IPC_CHANNELS.API_KEY_SET, handleSetApiKeys);
  ipcMain.handle(IPC_CHANNELS.API_KEY_GET, handleGetApiKeys);
}