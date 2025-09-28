import React, { useState } from 'react';
import { useQuery } from 'react-query';

interface PlaylistViewProps {
  onTrackSelect: (trackId: string) => void;
}

function PlaylistView({ onTrackSelect }: PlaylistViewProps) {
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(null);

  // Query for fetching the list of playlists
  const { data: playlistsData, error: playlistsError, isLoading: playlistsLoading } = useQuery(
    'playlists',
    () => window.api.getPlaylists()
  );

  // Query for fetching tracks of the selected playlist
  const { data: tracksData, error: tracksError, isLoading: tracksLoading } = useQuery(
    ['tracks', selectedPlaylistId],
    () => window.api.getPlaylistTracks(selectedPlaylistId!),
    {
      // Only run this query if a playlist is selected
      enabled: !!selectedPlaylistId,
    }
  );

  const handlePlaylistClick = (playlistId: string) => {
    setSelectedPlaylistId(playlistId);
  };

  const handleTrackClick = (trackId: string) => {
    onTrackSelect(trackId);
  };

  return (
    <div style={{ display: 'flex', gap: '20px' }}>
      <div style={{ width: '50%' }}>
        <h2>Your Spotify Playlists</h2>
        {playlistsLoading && <div>Loading playlists...</div>}
        {playlistsError && <div>Error: {(playlistsError as Error).message}</div>}
        {playlistsData?.success && (
           <ul style={{ listStyle: 'none', padding: 0, maxHeight: '300px', overflowY: 'auto', border: '1px solid #eee' }}>
            {playlistsData.data?.map((playlist: any) => (
              <li key={playlist.id} onClick={() => handlePlaylistClick(playlist.id)} style={{ padding: '8px 12px', borderBottom: '1px solid #eee', cursor: 'pointer', backgroundColor: selectedPlaylistId === playlist.id ? '#e0f7ff' : 'transparent' }}>
                <strong>{playlist.name}</strong> ({playlist.tracks.total} tracks)
              </li>
            ))}
          </ul>
        )}
      </div>
      <div style={{ width: '50%' }}>
        <h2>Tracks</h2>
        {tracksLoading && <div>Loading tracks...</div>}
        {tracksError && <div>Error: {(tracksError as Error).message}</div>}
        {tracksData?.success && (
          <ul style={{ listStyle: 'none', padding: 0, maxHeight: '300px', overflowY: 'auto', border: '1px solid #eee' }}>
            {tracksData.data?.map((item: any) => (
              item.track && (
                <li key={item.track.id} onClick={() => handleTrackClick(item.track.id)} style={{ padding: '8px 12px', borderBottom: '1px solid #eee', cursor: 'pointer' }}>
                  <strong>{item.track.name}</strong> by {item.track.artists.map((a:any) => a.name).join(', ')}
                </li>
              )
            ))}
          </ul>
        )}
        {!selectedPlaylistId && <p>Select a playlist to see its tracks.</p>}
      </div>
    </div>
  );
}

export default PlaylistView;