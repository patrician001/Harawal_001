import { contextBridge, ipcRenderer } from 'electron'
import { IPC_CHANNELS, AnalysisStartPayload } from '../shared/ipc'

interface ApiKeys {
  spotifyClientId: string;
  spotifyClientSecret: string;
  llmApiKey: string;
}

// --- Define the API that will be exposed to the renderer process ---
export const api = {
  /**
   * Saves API keys to the secure keystore.
   * @param keys - The API keys to save.
   */
  setApiKeys: (keys: ApiKeys): Promise<{ success: boolean; error?: string }> =>
    ipcRenderer.invoke(IPC_CHANNELS.API_KEY_SET, keys),

  /**
   * Retrieves API keys from the secure keystore.
   * @returns An object containing the retrieved API keys.
   */
  getApiKeys: (): Promise<Partial<ApiKeys>> => ipcRenderer.invoke(IPC_CHANNELS.API_KEY_GET),

  /**
   * Fetches the user's Spotify playlists.
   */
  getPlaylists: (): Promise<{ success: boolean; data?: any[]; error?: string }> =>
    ipcRenderer.invoke(IPC_CHANNELS.SPOTIFY_GET_PLAYLISTS),

  /**
   * Fetches the tracks for a given Spotify playlist.
   * @param playlistId - The ID of the playlist.
   */
  getPlaylistTracks: (playlistId: string): Promise<{ success: boolean; data?: any[]; error?: string }> =>
    ipcRenderer.invoke(IPC_CHANNELS.SPOTIFY_GET_PLAYLIST_TRACKS, playlistId),

  /**
   * Fetches the analysis history from the database.
   */
  getAnalysisHistory: (): Promise<{ success: boolean; data?: any[]; error?: string }> =>
    ipcRenderer.invoke(IPC_CHANNELS.HISTORY_GET_ALL),

  /**
   * Starts the Spotify login flow.
   * @returns A promise that resolves when the login flow is initiated.
   */
  loginToSpotify: (): Promise<void> => ipcRenderer.invoke(IPC_CHANNELS.SPOTIFY_LOGIN),

  /**
   * Starts the analysis for a given track.
   * @param payload - The track information.
   */
  startAnalysis: (payload: AnalysisStartPayload): void => {
    ipcRenderer.send(IPC_CHANNELS.ANALYSIS_START, payload)
  },

  /**
   * Allows the renderer to subscribe to an IPC channel.
   * @param channel - The channel name to subscribe to.
   * @param func - The callback function to execute when a message is received.
   * @returns A function to unsubscribe the listener.
   */
  on: (channel: string, func: (...args: any[]) => void) => {
    const subscription = (_event: Electron.IpcRendererEvent, ...args: any[]) => func(...args)
    ipcRenderer.on(channel, subscription)

    // Return a cleanup function to remove the listener
    return () => {
      ipcRenderer.removeListener(channel, subscription)
    }
  }
}

// --- Expose the API to the renderer process ---
try {
  contextBridge.exposeInMainWorld('api', api)
} catch (error) {
  console.error('Failed to expose API to renderer:', error)
}