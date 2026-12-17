UPDATE roles SET label='Super-administrateur' WHERE id='admin';
UPDATE roles SET label='Responsable des publications' WHERE id='editor';
INSERT INTO roles VALUES ('pastor','Responsable pastoral'),('media','Responsable des médias'),('protocol','Responsable du protocole'),('youth','Responsable de la jeunesse'),('music','Responsable de la musique'),('tech','Responsable technique');
INSERT INTO permissions VALUES ('read'),('create'),('edit'),('archive'),('delete'),('export'),('manage'),('members'),('diagnostics'),('pages');
INSERT OR IGNORE INTO grants SELECT 'admin',id FROM permissions;
INSERT INTO grants SELECT roles.id,permissions.id FROM roles,permissions WHERE roles.id IN ('editor','pastor','media','music','youth') AND permissions.id IN ('read','create','edit','archive','publish') AND NOT EXISTS (SELECT 1 FROM grants WHERE role=roles.id AND permission=permissions.id);
INSERT INTO grants VALUES ('protocol','attendance'),('protocol','members'),('tech','diagnostics'),('pastor','pages'),('media','pages'),('youth','pages');
CREATE TABLE scopes(role TEXT REFERENCES roles, category TEXT NOT NULL, PRIMARY KEY(role,category));
INSERT INTO scopes VALUES ('admin','*'),('editor','news'),('editor','testimonies'),('editor','library'),('editor','announcements'),('editor','events'),('pastor','pastor'),('pastor','events'),('media','videos'),('media','podcasts'),('youth','youth'),('music','music');

ALTER TABLE administrators ADD COLUMN last_login TEXT;
ALTER TABLE administrators ADD COLUMN mfa_required INTEGER NOT NULL DEFAULT 0;
ALTER TABLE audit ADD COLUMN actor TEXT;
ALTER TABLE audit ADD COLUMN role TEXT;
ALTER TABLE audit ADD COLUMN module TEXT NOT NULL DEFAULT 'legacy';
ALTER TABLE audit ADD COLUMN result TEXT NOT NULL DEFAULT 'ok';
UPDATE audit SET actor=(SELECT name FROM administrators WHERE id=audit.admin),result=CASE WHEN action='denied' THEN 'failed' ELSE 'ok' END;
CREATE INDEX audit_filter ON audit(module,action,created_at);
CREATE TRIGGER audit_immutable BEFORE UPDATE ON audit BEGIN SELECT RAISE(ABORT,'immutable'); END;
CREATE TRIGGER audit_keep BEFORE DELETE ON audit WHEN OLD.created_at>=datetime('now','-400 days') BEGIN SELECT RAISE(ABORT,'retention'); END;
CREATE TABLE connections (
 id INTEGER PRIMARY KEY,admin INTEGER REFERENCES administrators, actor TEXT, role TEXT,
 started TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,last_seen TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 ended TEXT, status TEXT NOT NULL, expires INTEGER
);
ALTER TABLE sessions ADD COLUMN connection_id INTEGER REFERENCES connections ON DELETE SET NULL;
CREATE INDEX sessions_admin ON sessions(admin);
CREATE INDEX connections_time ON connections(started);
CREATE TRIGGER end_session BEFORE DELETE ON sessions BEGIN
 UPDATE connections SET ended=CASE WHEN OLD.expires<=unixepoch() THEN datetime(OLD.expires,'unixepoch') ELSE CURRENT_TIMESTAMP END,
 status=CASE WHEN OLD.expires<=unixepoch() THEN 'expired' ELSE 'revoked' END
 WHERE id=OLD.connection_id AND status='active';
END;

CREATE TABLE public_visits (
 id INTEGER PRIMARY KEY, person TEXT NOT NULL,grade TEXT NOT NULL,kind TEXT NOT NULL,
 arrival TEXT NOT NULL,departure TEXT,secret TEXT UNIQUE, created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX visits_day ON public_visits(arrival);
CREATE TABLE requests (
 id INTEGER PRIMARY KEY, kind TEXT NOT NULL, person TEXT NOT NULL,
 details TEXT NOT NULL CHECK(json_valid(details)), status TEXT DEFAULT 'pending',
 created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE page_content (
 page TEXT NOT NULL, locale TEXT NOT NULL, content TEXT NOT NULL CHECK(json_valid(content)),
 updated_at TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(page,locale)
);
