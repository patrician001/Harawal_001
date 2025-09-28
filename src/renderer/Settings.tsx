import React, { useState, useEffect } from 'react';

// Define the structure for the API keys
interface ApiKeys {
  spotifyClientId: string;
  spotifyClientSecret: string;
  llmApiKey: string;
  geniusApiKey: string;
}

function Settings() {
  const [keys, setKeys] = useState<ApiKeys>({
    spotifyClientId: '',
    spotifyClientSecret: '',
    llmApiKey: '',
    geniusApiKey: ''
  });
  const [status, setStatus] = useState('');

  // Fetch the current keys when the component mounts
  useEffect(() => {
    window.api.getApiKeys().then(savedKeys => {
      if (savedKeys) {
        setKeys(prevKeys => ({ ...prevKeys, ...savedKeys }));
      }
    });
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setKeys({
      ...keys,
      [e.target.name]: e.target.value
    });
  };

  const handleSave = async () => {
    const result = await window.api.setApiKeys(keys);
    if (result.success) {
      setStatus('API keys saved successfully!');
    } else {
      setStatus(`Error saving keys: ${result.error}`);
    }
    setTimeout(() => setStatus(''), 3000);
  };

  return (
    <div style={{ padding: '20px', border: '1px solid #ccc', borderRadius: '5px', marginTop: '20px' }}>
      <h2>API Key Management</h2>
      <p>Enter your API keys below. They will be stored securely in your OS keychain.</p>

      <div style={{ marginBottom: '10px' }}>
        <label htmlFor="spotifyClientId" style={{ display: 'block', marginBottom: '5px' }}>Spotify Client ID</label>
        <input
          type="password"
          id="spotifyClientId"
          name="spotifyClientId"
          value={keys.spotifyClientId || ''}
          onChange={handleChange}
          style={{ width: '400px' }}
        />
      </div>

      <div style={{ marginBottom: '10px' }}>
        <label htmlFor="spotifyClientSecret" style={{ display: 'block', marginBottom: '5px' }}>Spotify Client Secret</label>
        <input
          type="password"
          id="spotifyClientSecret"
          name="spotifyClientSecret"
          value={keys.spotifyClientSecret || ''}
          onChange={handleChange}
          style={{ width: '400px' }}
        />
      </div>

      <div style={{ marginBottom: '10px' }}>
        <label htmlFor="llmApiKey" style={{ display: 'block', marginBottom: '5px' }}>LLM API Key (e.g., OpenAI)</label>
        <input
          type="password"
          id="llmApiKey"
          name="llmApiKey"
          value={keys.llmApiKey || ''}
          onChange={handleChange}
          style={{ width: '400px' }}
        />
      </div>

      <div style={{ marginBottom: '20px' }}>
        <label htmlFor="geniusApiKey" style={{ display: 'block', marginBottom: '5px' }}>Genius API Key</label>
        <input
          type="password"
          id="geniusApiKey"
          name="geniusApiKey"
          value={keys.geniusApiKey || ''}
          onChange={handleChange}
          style={{ width: '400px' }}
        />
      </div>

      <button onClick={handleSave}>Save Keys</button>
      {status && <span style={{ marginLeft: '10px', color: status.includes('Error') ? 'red' : 'green' }}>{status}</span>}
    </div>
  );
}

export default Settings;