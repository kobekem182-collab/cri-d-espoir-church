CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  email TEXT UNIQUE
);
CREATE TRIGGER touch_users AFTER UPDATE ON users WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE users SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE departments (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  name TEXT NOT NULL UNIQUE
);
CREATE TRIGGER touch_departments AFTER UPDATE ON departments WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE departments SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE members (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  user_id INTEGER REFERENCES users(id),
  department_id INTEGER REFERENCES departments(id),
  full_name TEXT NOT NULL
);
CREATE INDEX members_user_id ON members(user_id);
CREATE INDEX members_department_id ON members(department_id);
CREATE TRIGGER touch_members AFTER UPDATE ON members WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE members SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE new_members (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  member_id INTEGER NOT NULL REFERENCES members(id)
);
CREATE INDEX new_members_member_id ON new_members(member_id);
CREATE TRIGGER touch_new_members AFTER UPDATE ON new_members WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE new_members SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE visitors (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  full_name TEXT NOT NULL,
  member_id INTEGER REFERENCES members(id)
);
CREATE INDEX visitors_member_id ON visitors(member_id);
CREATE TRIGGER touch_visitors AFTER UPDATE ON visitors WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE visitors SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE identities (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  member_id INTEGER NOT NULL REFERENCES members(id),
  serial TEXT UNIQUE NOT NULL
);
CREATE INDEX identities_member_id ON identities(member_id);
CREATE TRIGGER touch_identities AFTER UPDATE ON identities WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE identities SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE qr_codes (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  identity_id INTEGER NOT NULL REFERENCES identities(id),
  digest TEXT NOT NULL UNIQUE,
  expires_at TEXT
);
CREATE INDEX qr_codes_identity_id ON qr_codes(identity_id);
CREATE TRIGGER touch_qr_codes AFTER UPDATE ON qr_codes WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE qr_codes SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE ministries (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  department_id INTEGER REFERENCES departments(id),
  name TEXT NOT NULL
);
CREATE INDEX ministries_department_id ON ministries(department_id);
CREATE TRIGGER touch_ministries AFTER UPDATE ON ministries WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE ministries SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE recurring_programs (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  rule TEXT NOT NULL,
  timezone TEXT NOT NULL
);
CREATE TRIGGER touch_recurring_programs AFTER UPDATE ON recurring_programs WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE recurring_programs SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE events (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  program_id INTEGER REFERENCES recurring_programs(id),
  ministry_id INTEGER REFERENCES ministries(id),
  title TEXT NOT NULL,
  starts_at TEXT NOT NULL
);
CREATE INDEX events_program_id ON events(program_id);
CREATE INDEX events_ministry_id ON events(ministry_id);
CREATE TRIGGER touch_events AFTER UPDATE ON events WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE events SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE service_times (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  program_id INTEGER REFERENCES recurring_programs(id),
  starts_at TEXT NOT NULL
);
CREATE INDEX service_times_program_id ON service_times(program_id);
CREATE TRIGGER touch_service_times AFTER UPDATE ON service_times WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE service_times SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE youth_programs (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  event_id INTEGER NOT NULL REFERENCES events(id)
);
CREATE INDEX youth_programs_event_id ON youth_programs(event_id);
CREATE TRIGGER touch_youth_programs AFTER UPDATE ON youth_programs WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE youth_programs SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE registrations (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  event_id INTEGER NOT NULL REFERENCES events(id),
  member_id INTEGER REFERENCES members(id),
  visitor_id INTEGER REFERENCES visitors(id),
  CHECK((member_id IS NULL) != (visitor_id IS NULL))
);
CREATE INDEX registrations_event_id ON registrations(event_id);
CREATE INDEX registrations_member_id ON registrations(member_id);
CREATE INDEX registrations_visitor_id ON registrations(visitor_id);
CREATE TRIGGER touch_registrations AFTER UPDATE ON registrations WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE registrations SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE attendance (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  registration_id INTEGER NOT NULL REFERENCES registrations(id),
  arrival TEXT NOT NULL,
  departure TEXT CHECK(departure IS NULL OR departure>=arrival)
);
CREATE INDEX attendance_registration_id ON attendance(registration_id);
CREATE TRIGGER touch_attendance AFTER UPDATE ON attendance WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE attendance SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE approvals (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  admin_id INTEGER NOT NULL REFERENCES administrators(id),
  member_id INTEGER REFERENCES members(id),
  registration_id INTEGER REFERENCES registrations(id)
);
CREATE INDEX approvals_admin_id ON approvals(admin_id);
CREATE INDEX approvals_member_id ON approvals(member_id);
CREATE INDEX approvals_registration_id ON approvals(registration_id);
CREATE TRIGGER touch_approvals AFTER UPDATE ON approvals WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE approvals SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE announcements (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  publication_id TEXT NOT NULL REFERENCES publications(id) ON DELETE CASCADE
);
CREATE INDEX announcements_publication_id ON announcements(publication_id);
CREATE TRIGGER touch_announcements AFTER UPDATE ON announcements WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE announcements SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE comments (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  user_id INTEGER REFERENCES users(id),
  publication_id TEXT NOT NULL REFERENCES publications(id) ON DELETE CASCADE,
  body TEXT NOT NULL
);
CREATE INDEX comments_user_id ON comments(user_id);
CREATE INDEX comments_publication_id ON comments(publication_id);
CREATE TRIGGER touch_comments AFTER UPDATE ON comments WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE comments SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE reports (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  comment_id INTEGER NOT NULL REFERENCES comments(id),
  user_id INTEGER REFERENCES users(id)
);
CREATE INDEX reports_comment_id ON reports(comment_id);
CREATE INDEX reports_user_id ON reports(user_id);
CREATE TRIGGER touch_reports AFTER UPDATE ON reports WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE reports SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE favorites (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  user_id INTEGER NOT NULL REFERENCES users(id),
  publication_id TEXT NOT NULL REFERENCES publications(id) ON DELETE CASCADE,
  UNIQUE(user_id,publication_id)
);
CREATE INDEX favorites_user_id ON favorites(user_id);
CREATE INDEX favorites_publication_id ON favorites(publication_id);
CREATE TRIGGER touch_favorites AFTER UPDATE ON favorites WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE favorites SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE notifications (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  user_id INTEGER REFERENCES users(id),
  publication_id TEXT REFERENCES publications(id) ON DELETE CASCADE,
  topic TEXT NOT NULL,
  title TEXT NOT NULL
);
CREATE INDEX notifications_user_id ON notifications(user_id);
CREATE INDEX notifications_publication_id ON notifications(publication_id);
CREATE TRIGGER touch_notifications AFTER UPDATE ON notifications WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE notifications SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE albums (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  title TEXT NOT NULL
);
CREATE TRIGGER touch_albums AFTER UPDATE ON albums WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE albums SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE assets (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  storage_key TEXT NOT NULL UNIQUE,
  mime TEXT NOT NULL,
  bytes INTEGER CHECK(bytes>=0)
);
CREATE TRIGGER touch_assets AFTER UPDATE ON assets WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE assets SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE photos (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  album_id INTEGER NOT NULL REFERENCES albums(id),
  asset_id INTEGER NOT NULL REFERENCES assets(id)
);
CREATE INDEX photos_album_id ON photos(album_id);
CREATE INDEX photos_asset_id ON photos(asset_id);
CREATE TRIGGER touch_photos AFTER UPDATE ON photos WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE photos SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE videos (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  asset_id INTEGER NOT NULL REFERENCES assets(id)
);
CREATE INDEX videos_asset_id ON videos(asset_id);
CREATE TRIGGER touch_videos AFTER UPDATE ON videos WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE videos SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE radio_shows (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  program_id INTEGER REFERENCES recurring_programs(id),
  title TEXT NOT NULL
);
CREATE INDEX radio_shows_program_id ON radio_shows(program_id);
CREATE TRIGGER touch_radio_shows AFTER UPDATE ON radio_shows WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE radio_shows SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE recordings (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  asset_id INTEGER NOT NULL REFERENCES assets(id),
  show_id INTEGER REFERENCES radio_shows(id)
);
CREATE INDEX recordings_asset_id ON recordings(asset_id);
CREATE INDEX recordings_show_id ON recordings(show_id);
CREATE TRIGGER touch_recordings AFTER UPDATE ON recordings WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE recordings SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE podcasts (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  recording_id INTEGER NOT NULL REFERENCES recordings(id)
);
CREATE INDEX podcasts_recording_id ON podcasts(recording_id);
CREATE TRIGGER touch_podcasts AFTER UPDATE ON podcasts WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE podcasts SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE live_streams (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  event_id INTEGER NOT NULL REFERENCES events(id),
  stream_url TEXT
);
CREATE INDEX live_streams_event_id ON live_streams(event_id);
CREATE TRIGGER touch_live_streams AFTER UPDATE ON live_streams WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE live_streams SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE replays (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  stream_id INTEGER REFERENCES live_streams(id),
  video_id INTEGER NOT NULL REFERENCES videos(id)
);
CREATE INDEX replays_stream_id ON replays(stream_id);
CREATE INDEX replays_video_id ON replays(video_id);
CREATE TRIGGER touch_replays AFTER UPDATE ON replays WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE replays SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE media_metrics (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  asset_id INTEGER REFERENCES assets(id),
  stream_id INTEGER REFERENCES live_streams(id),
  views INTEGER DEFAULT 0 CHECK(views>=0)
);
CREATE INDEX media_metrics_asset_id ON media_metrics(asset_id);
CREATE INDEX media_metrics_stream_id ON media_metrics(stream_id);
CREATE TRIGGER touch_media_metrics AFTER UPDATE ON media_metrics WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE media_metrics SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE home_content (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  publication_id TEXT NOT NULL REFERENCES publications(id) ON DELETE CASCADE
);
CREATE INDEX home_content_publication_id ON home_content(publication_id);
CREATE TRIGGER touch_home_content AFTER UPDATE ON home_content WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE home_content SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE church_info (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  publication_id TEXT NOT NULL REFERENCES publications(id) ON DELETE CASCADE
);
CREATE INDEX church_info_publication_id ON church_info(publication_id);
CREATE TRIGGER touch_church_info AFTER UPDATE ON church_info WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE church_info SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE pastor_info (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  publication_id TEXT NOT NULL REFERENCES publications(id) ON DELETE CASCADE
);
CREATE INDEX pastor_info_publication_id ON pastor_info(publication_id);
CREATE TRIGGER touch_pastor_info AFTER UPDATE ON pastor_info WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE pastor_info SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE genesis (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  publication_id TEXT NOT NULL REFERENCES publications(id) ON DELETE CASCADE
);
CREATE INDEX genesis_publication_id ON genesis(publication_id);
CREATE TRIGGER touch_genesis AFTER UPDATE ON genesis WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE genesis SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE youth_content (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  publication_id TEXT NOT NULL REFERENCES publications(id) ON DELETE CASCADE,
  program_id INTEGER REFERENCES youth_programs(id)
);
CREATE INDEX youth_content_publication_id ON youth_content(publication_id);
CREATE INDEX youth_content_program_id ON youth_content(program_id);
CREATE TRIGGER touch_youth_content AFTER UPDATE ON youth_content WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE youth_content SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE library (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  publication_id TEXT NOT NULL REFERENCES publications(id) ON DELETE CASCADE,
  asset_id INTEGER NOT NULL REFERENCES assets(id)
);
CREATE INDEX library_publication_id ON library(publication_id);
CREATE INDEX library_asset_id ON library(asset_id);
CREATE TRIGGER touch_library AFTER UPDATE ON library WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE library SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE translations (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  locale TEXT NOT NULL,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  UNIQUE(locale,key)
);
CREATE TRIGGER touch_translations AFTER UPDATE ON translations WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE translations SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE contacts (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  label TEXT NOT NULL,
  address TEXT NOT NULL
);
CREATE TRIGGER touch_contacts AFTER UPDATE ON contacts WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE contacts SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE messages (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  contact_id INTEGER NOT NULL REFERENCES contacts(id),
  body TEXT NOT NULL
);
CREATE INDEX messages_contact_id ON messages(contact_id);
CREATE TRIGGER touch_messages AFTER UPDATE ON messages WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE messages SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE settings (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL
);
CREATE TRIGGER touch_settings AFTER UPDATE ON settings WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE settings SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TABLE donations (
  id INTEGER PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reference TEXT NOT NULL UNIQUE,
  minor_units INTEGER NOT NULL CHECK(minor_units>0),
  currency TEXT NOT NULL
);
CREATE TRIGGER touch_donations AFTER UPDATE ON donations WHEN NEW.updated_at=OLD.updated_at BEGIN UPDATE donations SET updated_at=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

