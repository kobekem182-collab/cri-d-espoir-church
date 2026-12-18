ALTER TABLE audit ADD COLUMN display_name TEXT;
ALTER TABLE connections ADD COLUMN display_name TEXT;
INSERT INTO permissions VALUES ('radio'),('tv'),('moderate');
INSERT INTO grants SELECT 'admin',id FROM permissions WHERE id IN ('radio','tv','moderate');
INSERT INTO grants VALUES ('media','radio'),('media','tv'),('pastor','radio'),('editor','moderate');
CREATE TABLE broadcasts(
 id TEXT PRIMARY KEY,kind TEXT NOT NULL CHECK(kind IN ('radio','podcast','tv')),
 owner INTEGER REFERENCES administrators ON DELETE SET NULL,
 meta TEXT NOT NULL CHECK(json_valid(meta)),
 phase TEXT NOT NULL CHECK(phase IN ('draft','scheduled','starting','live','ended','processing','ready','failed')),
 visibility TEXT NOT NULL DEFAULT 'draft' CHECK(visibility IN ('draft','published','hidden','archived')),
 started TEXT, ended TEXT,duration REAL, recording TEXT DEFAULT 'off',file TEXT,bytes INTEGER DEFAULT 0,
 video_id TEXT UNIQUE, channel_id TEXT, live_url TEXT, replay_url TEXT,video_file TEXT,
 views INTEGER, spectators INTEGER, listens INTEGER DEFAULT 0, peak INTEGER DEFAULT 0,
 created TEXT DEFAULT CURRENT_TIMESTAMP,updated TEXT DEFAULT CURRENT_TIMESTAMP, archived TEXT
);
CREATE INDEX broadcast_index ON broadcasts(kind,visibility,started DESC);
CREATE TABLE media_favorites(device TEXT, broadcast TEXT REFERENCES broadcasts(id) ON DELETE CASCADE,PRIMARY KEY(device,broadcast));
CREATE TABLE youtube_state(channel TEXT PRIMARY KEY,checked INTEGER NOT NULL);
CREATE TABLE excluded_videos(video_id TEXT PRIMARY KEY);
ALTER TABLE broadcasts ADD COLUMN airtime REAL;
ALTER TABLE broadcasts ADD COLUMN recorded_at TEXT;
