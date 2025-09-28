import React, { useState, useEffect } from 'react';
import { useQueryClient } from 'react-query';
import { IPC_CHANNELS, AnalysisResultPayload } from '../shared/ipc';
import Settings from './Settings';
import PlaylistView from './PlaylistView';
import HistoryView from './HistoryView';

function App() {
  const queryClient = useQueryClient();
  const [analysisResult, setAnalysisResult] = useState<AnalysisResultPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzingTrackId, setAnalyzingTrackId] = useState<string | null>(null);

  const handleLogin = () => {
    window.api.loginToSpotify();
  };

  const handleAnalyze = (trackId: string) => {
    console.log(`UI: Sending analysis request for track: ${trackId}`);
    setIsAnalyzing(true);
    setAnalyzingTrackId(trackId);
    setError(null);
    setAnalysisResult(null);
    window.api.startAnalysis({ trackId });
  };

  useEffect(() => {
    const onResult = (result: AnalysisResultPayload) => {
      console.log('UI: Received analysis result', result);
      setIsAnalyzing(false);
      setAnalyzingTrackId(null);
      setAnalysisResult(result);
      queryClient.invalidateQueries('history'); // <-- Add this line
    };

    const onError = ({ error }: { error: string }) => {
      console.error('UI: Received analysis error', error);
      setIsAnalyzing(false);
      setAnalyzingTrackId(null);
      setError(error);
    };

    const onLoginSuccess = () => {
      console.log('UI: Login successful, invalidating playlists query.');
      queryClient.invalidateQueries('playlists');
    };

    const unsubscribeResult = window.api.on(IPC_CHANNELS.ANALYSIS_RESULT, onResult);
    const unsubscribeError = window.api.on(IPC_CHANNELS.ANALYSIS_ERROR, onError);
    const unsubscribeLogin = window.api.on(IPC_CHANNELS.SPOTIFY_LOGIN_SUCCESS, onLoginSuccess);

    return () => {
      unsubscribeResult();
      unsubscribeError();
      unsubscribeLogin();
    };
  }, [queryClient]);

  return (
    <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>
      <h1>Music Analysis App v2.0</h1>
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        <button onClick={handleLogin}>Login to Spotify</button>
      </div>

      <h2>Analysis Status</h2>
      {isAnalyzing && <p>Analyzing track: {analyzingTrackId}...</p>}
      {error && <pre style={{ color: 'red' }}>Error: {error}</pre>}
      {analysisResult && (
        <div>
          <h3>Analysis for: {analysisResult.analysis.trackName}</h3>
          <pre style={{ backgroundColor: '#f0f0f0', padding: '10px', borderRadius: '5px' }}>
            {JSON.stringify(analysisResult.analysis, null, 2)}
          </pre>
        </div>
      )}

      <hr style={{ margin: '20px 0' }} />

      <HistoryView />

      <hr style={{ margin: '20px 0' }} />

      <PlaylistView onTrackSelect={handleAnalyze} />

      <hr style={{ margin: '20px 0' }} />

      <Settings />
    </div>
  );
}

export default App;