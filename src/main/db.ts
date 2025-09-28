import Database from 'better-sqlite3';
import { app } from 'electron';
import path from 'path';
import fs from 'fs';

// Define the path for the database in the user's app data directory
const dbPath = path.join(app.getPath('userData'), 'maa-v2.db');

// Ensure the directory exists
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

// Initialize the database connection
const db = new Database(dbPath, { verbose: console.log });

const schema = `
  CREATE TABLE IF NOT EXISTS songs_cache (
    track_id TEXT PRIMARY KEY,
    spotify_id TEXT UNIQUE,
    track_name TEXT NOT NULL,
    artist_name TEXT NOT NULL,
    album_name TEXT,
    analysis_data TEXT NOT NULL, -- Encrypted JSON blob of the full analysis
    analysis_version INTEGER DEFAULT 1,
    confidence_score REAL,
    provider TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    last_accessed INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS analysis_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    track_id TEXT NOT NULL,
    user_action TEXT NOT NULL, -- 'analyze', 'view', 'export'
    timestamp INTEGER NOT NULL,
    FOREIGN KEY (track_id) REFERENCES songs_cache(track_id)
  );

  CREATE TABLE IF NOT EXISTS user_preferences (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_songs_last_accessed ON songs_cache(last_accessed);
  CREATE INDEX IF NOT EXISTS idx_history_timestamp ON analysis_history(timestamp);
`;

/**
 * Initializes the database by creating the necessary tables if they don't exist.
 */
function initializeDatabase() {
  db.exec(schema);
  console.log('Database initialized successfully.');
}

// Initialize the database on startup
initializeDatabase();

// Export the database instance for use in other modules
export default db;