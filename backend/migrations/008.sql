CREATE TABLE owner_access(slot INTEGER PRIMARY KEY CHECK(slot=1),admin INTEGER UNIQUE NOT NULL REFERENCES administrators(id));
INSERT INTO owner_access SELECT 1,id FROM administrators WHERE role='admin' ORDER BY id LIMIT 1;
CREATE TABLE reactions(device TEXT,publication_id TEXT REFERENCES publications ON DELETE CASCADE,PRIMARY KEY(device,publication_id));
CREATE INDEX reaction_post ON reactions(publication_id);
CREATE INDEX share_post ON shares(publication_id);
ALTER TABLE requests ADD COLUMN member_id INTEGER REFERENCES members(id);
CREATE TABLE clips(id TEXT PRIMARY KEY,owner INTEGER REFERENCES administrators,seconds REAL CHECK(seconds>0 AND seconds<=30),created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE announcements_log(id INTEGER PRIMARY KEY AUTOINCREMENT,source TEXT UNIQUE,topic TEXT,title TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
