ALTER TABLE publications ADD COLUMN details TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(details));
CREATE TABLE front_layout(id INTEGER PRIMARY KEY CHECK(id=1), slides TEXT NOT NULL CHECK(json_valid(slides)));
CREATE TABLE uploads(id TEXT PRIMARY KEY,owner INTEGER REFERENCES administrators ON DELETE SET NULL,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE bookmarks(device TEXT, publication_id TEXT REFERENCES publications(id) ON DELETE CASCADE, PRIMARY KEY(device,publication_id));
CREATE TABLE shares(id INTEGER PRIMARY KEY, publication_id TEXT REFERENCES publications(id) ON DELETE CASCADE,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
