import React from 'react';
import { useQuery } from 'react-query';

function HistoryView() {
  const { data, error, isLoading } = useQuery('history', () => window.api.getAnalysisHistory());

  return (
    <div>
      <h2>Analysis History</h2>
      {isLoading && <div>Loading history...</div>}
      {error && <div>Error: {(error as Error).message}</div>}
      {data?.success && (
        <ul style={{ listStyle: 'none', padding: 0, maxHeight: '200px', overflowY: 'auto', border: '1px solid #eee' }}>
          {data.data?.map((item: any) => (
            <li key={item.id} style={{ padding: '8px 12px', borderBottom: '1px solid #eee' }}>
              <strong>{item.track_name}</strong> by {item.artist_name}
              <br />
              <small>Analyzed on: {new Date(item.timestamp).toLocaleString()}</small>
            </li>
          ))}
          {data.data?.length === 0 && <p>No analysis history found.</p>}
        </ul>
      )}
    </div>
  );
}

export default HistoryView;