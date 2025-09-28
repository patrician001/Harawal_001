import { ipcMain, shell, BrowserWindow } from 'electron'
import ky from 'ky-universal'
import { URLSearchParams } from 'url'
import { getSecret, setSecret } from './keystore'
import { IPC_CHANNELS } from '../shared/ipc'

const REDIRECT_URI = 'maa-v2://callback'
const SPOTIFY_SCOPES = 'playlist-read-private user-library-read'

const SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize'
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token'

/**
 * Initiates the Spotify login flow by opening the authorization URL in the user's browser.
 */
async function startSpotifyLogin() {
  const clientId = await getSecret('spotify_client_id');
  if (!clientId) {
    throw new Error('Spotify Client ID is not set. Please set it in the Settings page.');
  }

  const url = new URL(SPOTIFY_AUTH_URL)
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    scope: SPOTIFY_SCOPES,
    redirect_uri: REDIRECT_URI,
    show_dialog: 'true'
  }).toString()

  await shell.openExternal(url.toString())
}

/**
 * Exchanges an authorization code for Spotify access and refresh tokens.
 * @param code - The authorization code from the callback.
 */
async function exchangeCodeForTokens(code: string) {
  const clientId = await getSecret('spotify_client_id');
  const clientSecret = await getSecret('spotify_client_secret');

  if (!clientId || !clientSecret) {
    throw new Error('Spotify Client ID or Secret is not set.');
  }

  try {
    const response: {
      access_token: string;
      refresh_token: string;
      expires_in: number;
    } = await ky
      .post(SPOTIFY_TOKEN_URL, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: REDIRECT_URI
        })
      })
      .json()

    const { access_token, refresh_token, expires_in } = response;
    const expiresAt = Date.now() + expires_in * 1000;

    await setSecret('spotify_access_token', access_token);
    await setSecret('spotify_token_expires_at', expiresAt.toString());
    if (refresh_token) {
      await setSecret('spotify_refresh_token', refresh_token);
    }

    console.log('Spotify tokens stored successfully.')
    // Notify renderer process of successful login
    BrowserWindow.getAllWindows()[0]?.webContents.send(IPC_CHANNELS.SPOTIFY_LOGIN_SUCCESS);

  } catch (error) {
    console.error('Error exchanging code for tokens:', error)
    // TODO: Notify renderer process of failed login
  }
}

/**
 * Handles the OAuth callback URL from the custom protocol.
 * @param url - The full callback URL.
 */
export function handleAuthCallback(url: string) {
  const urlParams = new URLSearchParams(new URL(url).search)
  const code = urlParams.get('code')
  const error = urlParams.get('error')

  if (error) {
    console.error(`Spotify Auth Error: ${error}`)
    // TODO: Notify renderer process of error
    return
  }

  if (code) {
    exchangeCodeForTokens(code)
  }
}

/**
 * Sets up IPC handlers for authentication.
 */
export function initializeAuthHandlers() {
  ipcMain.handle(IPC_CHANNELS.SPOTIFY_LOGIN, startSpotifyLogin)
}