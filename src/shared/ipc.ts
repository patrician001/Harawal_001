/**
 * Defines the IPC channels and their expected payloads for type-safe communication
 * between the main and renderer processes.
 */

// Define channel names
export const IPC_CHANNELS = {
  // Auth channels
  SPOTIFY_LOGIN: 'spotify:login',
  SPOTIFY_LOGOUT: 'spotify:logout',
  SPOTIFY_GET_STATUS: 'spotify:get-status',
  SPOTIFY_GET_PLAYLISTS: 'spotify:get-playlists',
  SPOTIFY_LOGIN_SUCCESS: 'spotify:login-success',
  SPOTIFY_GET_PLAYLIST_TRACKS: 'spotify:get-playlist-tracks',

  // History channels
  HISTORY_GET_ALL: 'history:get-all',

  // Analysis channels
  ANALYSIS_START: 'analysis:start',
  ANALYSIS_RESULT: 'analysis:result',
  ANALYSIS_PROGRESS: 'analysis:progress',
  ANALYSIS_ERROR: 'analysis:error',

  // API Key Management
  API_KEY_SET: 'api-key:set',
  API_KEY_GET: 'api-key:get',
};

// Define payloads for channels if needed.
// For example, when starting an analysis:
export interface AnalysisStartPayload {
  trackId: string;
}

// For sending results back to the renderer:
export interface AnalysisResultPayload {
  trackId: string;
  analysis: any; // Replace 'any' with a proper analysis result type later
}