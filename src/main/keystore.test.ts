import keytar from 'keytar';
import { setSecret, getSecret, deleteSecret } from './keystore';

// Mock the keytar module
jest.mock('keytar');

const mockedKeytar = keytar as jest.Mocked<typeof keytar>;

describe('Keystore Module', () => {
  const account = 'test_account';
  const secret = 'super_secret_password';

  beforeEach(() => {
    // Clear all mocks before each test
    mockedKeytar.setPassword.mockClear();
    mockedKeytar.getPassword.mockClear();
    mockedKeytar.deletePassword.mockClear();
  });

  it('should set and get a secret successfully', async () => {
    mockedKeytar.setPassword.mockResolvedValue();
    mockedKeytar.getPassword.mockResolvedValue(secret);

    await setSecret(account, secret);
    const retrievedSecret = await getSecret(account);

    expect(mockedKeytar.setPassword).toHaveBeenCalledWith(expect.any(String), account, secret);
    expect(mockedKeytar.getPassword).toHaveBeenCalledWith(expect.any(String), account);
    expect(retrievedSecret).toBe(secret);
  });

  it('should return null if a secret is not found', async () => {
    mockedKeytar.getPassword.mockResolvedValue(null);

    const retrievedSecret = await getSecret('non_existent_account');
    expect(retrievedSecret).toBeNull();
  });

  it('should delete a secret successfully', async () => {
    mockedKeytar.deletePassword.mockResolvedValue(true);

    const result = await deleteSecret(account);

    expect(mockedKeytar.deletePassword).toHaveBeenCalledWith(expect.any(String), account);
    expect(result).toBe(true);
  });
});