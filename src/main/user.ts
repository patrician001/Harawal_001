import { ipcMain } from 'electron';
import db from './db';
import { spotifyApi } from './spotify';
import { IPC_CHANNELS } from '../shared/ipc';

/**
 * Fetches the current user's Spotify playlists.
 */
async function handleGetUserPlaylists() {
  try {
    const playlists = await spotifyApi.get('/me/playlists?limit=50');
    return { success: true, data: playlists.items };
  } catch (error: any) {
    console.error('[User] Failed to fetch playlists:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Fetches the tracks for a given Spotify playlist.
 * @param _event - The IPC event object.
 * @param playlistId - The ID of the playlist to fetch tracks for.
 */
async function handleGetPlaylistTracks(_event: Electron.IpcMainInvokeEvent, playlistId: string) {
  if (!playlistId) {
    return { success: false, error: 'Playlist ID is required.' };
  }
  try {
    const tracks = await spotifyApi.get(`/playlists/${playlistId}/tracks`);
    return { success: true, data: tracks.items };
  } catch (error: any) {
    console.error(`[User] Failed to fetch tracks for playlist ${playlistId}:`, error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Fetches the combined analysis history from the database.
 */
async function handleGetAnalysisHistory() {
  try {
    const stmt = db.prepare(`
      SELECT
        h.id,
        h.track_id,
        h.timestamp,
        s.track_name,
        s.artist_name,
        s.album_name
      FROM analysis_history h
      JOIN songs_cache s ON h.track_id = s.track_id
      ORDER BY h.timestamp DESC
      LIMIT 100
    `);
    const history = stmt.all();
    return { success: true, data: history };
  } catch (error: any) {
    console.error('[History] Failed to fetch analysis history:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Sets up IPC handlers for user-related data.
 */
export function initializeUserHandlers() {
  ipcMain.handle(IPC_CHANNELS.SPOTIFY_GET_PLAYLISTS, handleGetUserPlaylists);
  ipcMain.handle(IPC_CHANNELS.SPOTIFY_GET_PLAYLIST_TRACKS, handleGetPlaylistTracks);
  ipcMain.handle(IPC_CHANNELS.HISTORY_GET_ALL, handleGetAnalysisHistory);
}