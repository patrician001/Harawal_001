import keytar from 'keytar';

const SERVICE_NAME = 'com.electron.maa-v2';

/**
 * Securely stores a secret in the OS keystore.
 * @param account - The account name to associate the secret with (e.g., 'spotify_access_token').
 * @param secret - The secret value to store.
 * @returns A promise that resolves when the secret is stored.
 */
export async function setSecret(account: string, secret: string): Promise<void> {
  await keytar.setPassword(SERVICE_NAME, account, secret);
}

/**
 * Retrieves a secret from the OS keystore.
 * @param account - The account name of the secret to retrieve.
 * @returns A promise that resolves with the secret, or null if not found.
 */
export async function getSecret(account: string): Promise<string | null> {
  return keytar.getPassword(SERVICE_NAME, account);
}

/**
 * Deletes a secret from the OS keystore.
 * @param account - The account name of the secret to delete.
 * @returns A promise that resolves with true if the secret was deleted, false otherwise.
 */
export async function deleteSecret(account: string): Promise<boolean> {
  return keytar.deletePassword(SERVICE_NAME, account);
}