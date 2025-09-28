import ky from 'ky-universal';
import { getSecret, setSecret } from './keystore';
import { URLSearchParams } from 'url';

const SPOTIFY_API_BASE_URL = 'https://api.spotify.com/v1';
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';

/**
 * A wrapper for the Spotify API that handles authentication and token refreshing.
 */
class SpotifyApiClient {
  private accessToken: string | null = null;
  private tokenExpiresAt: number | null = null;

  /**
   * Refreshes the Spotify access token using the stored refresh token.
   */
  private async refreshToken(): Promise<void> {
    console.log('[SpotifyAPI] Refreshing access token...');
    const refreshToken = await getSecret('spotify_refresh_token');
    const clientId = await getSecret('spotify_client_id');

    if (!refreshToken || !clientId) {
      throw new Error('Cannot refresh token. Refresh token or client ID is missing.');
    }

    try {
      const response: { access_token: string; expires_in: number } = await ky.post(SPOTIFY_TOKEN_URL, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${Buffer.from(`${clientId}:${await getSecret('spotify_client_secret')}`).toString('base64')}`,
        },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: refreshToken,
        }),
      }).json();

      this.accessToken = response.access_token;
      this.tokenExpiresAt = Date.now() + response.expires_in * 1000;
      await setSecret('spotify_access_token', this.accessToken);
      await setSecret('spotify_token_expires_at', this.tokenExpiresAt.toString());
      console.log('[SpotifyAPI] Access token refreshed and stored successfully.');
    } catch (error) {
      console.error('[SpotifyAPI] Failed to refresh access token:', error);
      this.accessToken = null;
      this.tokenExpiresAt = null;
      throw new Error('Failed to refresh Spotify token.');
    }
  }

  /**
   * Ensures a valid access token is available, refreshing if necessary.
   * @returns A valid access token.
   */
  private async getValidAccessToken(): Promise<string> {
    if (!this.accessToken || !this.tokenExpiresAt) {
      const [token, expiresAt] = await Promise.all([
        getSecret('spotify_access_token'),
        getSecret('spotify_token_expires_at'),
      ]);
      this.accessToken = token;
      this.tokenExpiresAt = expiresAt ? parseInt(expiresAt, 10) : null;
    }

    if (!this.accessToken || !this.tokenExpiresAt) {
      throw new Error('No Spotify access token available. Please log in.');
    }

    // Check if token is expired or will expire in the next 60 seconds
    if (Date.now() > this.tokenExpiresAt - 60 * 1000) {
      await this.refreshToken();
    }

    return this.accessToken!;
  }

  /**
   * Makes an authenticated request to the Spotify API.
   * @param endpoint - The API endpoint to call (e.g., '/me/playlists').
   * @param options - The options for the ky request.
   * @returns The JSON response from the API.
   */
  public async get(endpoint: string, options: RequestInit = {}): Promise<any> {
    const token = await this.getValidAccessToken();
    return await ky.get(`${SPOTIFY_API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${token}`,
      },
    }).json();
  }
}

export const spotifyApi = new SpotifyApiClient();