CREATE TABLE roles (id TEXT PRIMARY KEY, label TEXT NOT NULL);
CREATE TABLE permissions (id TEXT PRIMARY KEY);
CREATE TABLE grants (role TEXT REFERENCES roles, permission TEXT REFERENCES permissions, PRIMARY KEY(role,permission));
INSERT INTO roles VALUES ('admin','Administrateur'), ('editor','Éditeur');
INSERT INTO permissions VALUES ('publish'),('audit'),('notify');
INSERT INTO grants VALUES ('admin','publish'),('admin','audit'),('admin','notify'),('editor','publish');

CREATE TABLE administrators (
 id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
 role TEXT NOT NULL REFERENCES roles, active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
 created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE sessions (digest TEXT PRIMARY KEY, admin INTEGER NOT NULL REFERENCES administrators ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE INDEX session_expiry ON sessions(expires);
CREATE TABLE audit (id INTEGER PRIMARY KEY, admin INTEGER REFERENCES administrators ON DELETE SET NULL,
 action TEXT NOT NULL, target TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX audit_time ON audit(created_at);
CREATE VIEW login_history AS SELECT * FROM audit WHERE action IN ('login','denied','logout');

CREATE TABLE publications (
 id TEXT NOT NULL PRIMARY KEY, author INTEGER REFERENCES administrators ON DELETE SET NULL,
 category TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('draft','review','published','archived')),
 media TEXT NOT NULL, translations TEXT NOT NULL CHECK(json_valid(translations)),
 createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL
);
CREATE INDEX feed ON publications(status,category,updatedAt);
CREATE TABLE push_subscriptions (
 endpoint TEXT PRIMARY KEY NOT NULL, keys TEXT NOT NULL CHECK(json_valid(keys)),
 created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE notification_preferences (
 endpoint TEXT REFERENCES push_subscriptions ON DELETE CASCADE, topic TEXT NOT NULL,
 PRIMARY KEY(endpoint,topic)
);
