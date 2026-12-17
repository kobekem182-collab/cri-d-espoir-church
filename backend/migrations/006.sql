ALTER TABLE administrators ADD COLUMN display_name TEXT;
INSERT INTO permissions VALUES ('mailbox'),('appointments'),('programs'),('locations');
INSERT INTO grants SELECT 'admin',id FROM permissions WHERE id IN ('mailbox','appointments','programs','locations');
INSERT INTO grants VALUES ('pastor','appointments'),('pastor','programs'),('editor','programs');
CREATE TABLE programs(id INTEGER PRIMARY KEY AUTOINCREMENT,status TEXT NOT NULL CHECK(status IN ('draft','published','archived')),body TEXT NOT NULL CHECK(json_valid(body)),updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX programs_status ON programs(status);
CREATE TABLE inbox(id INTEGER PRIMARY KEY,area TEXT NOT NULL CHECK(area IN ('mailbox','appointments','programs')),program INTEGER REFERENCES programs(id) ON DELETE SET NULL,body TEXT NOT NULL CHECK(json_valid(body)),state TEXT DEFAULT 'pending',replacement TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP,updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX inbox_area ON inbox(area,id);
CREATE TABLE locations(code TEXT PRIMARY KEY,confirmed INTEGER NOT NULL CHECK(confirmed IN (0,1)),note TEXT NOT NULL DEFAULT '');
INSERT INTO locations(code,confirmed,note) VALUES ('CD',1,'Kinshasa · N’Sele · Sicotra · 17 avenue Tamudele'),('AO',0,''),('ZA',0,''),('FR',0,''),('US',0,''),('IN',0,''),('CN',0,''),('JP',0,'');
INSERT INTO programs(status,body) VALUES
('published','{"title": "ESAM — École de Samuel", "description": "Chaque année au mois d’août.", "frequency": "annual", "translations": {"en": {"title": "ESAM — School of Samuel", "description": "Every August."}, "zh": {"title": "ESAM — 撒母耳学校", "description": "每年八月。"}, "hi": {"title": "ESAM — शमूएल विद्यालय", "description": "हर साल अगस्त में।"}}}'),
('published','{"title": "École d’Esther", "description": "Une rencontre tous les trois mois.", "frequency": "quarterly", "translations": {"en": {"title": "School of Esther", "description": "One gathering every three months."}, "zh": {"title": "以斯帖学校", "description": "每三个月一次。"}, "hi": {"title": "एस्तेर विद्यालय", "description": "हर तीन महीने में एक सभा।"}}}'),
('published','{"title": "Ministère de préparation au mariage", "description": "Enseignement, formation et accompagnement des personnes qui se préparent au mariage.", "frequency": "once", "translations": {"en": {"title": "Marriage preparation ministry", "description": "Teaching, training and support for those preparing for marriage."}, "zh": {"title": "婚前预备事工", "description": "为准备结婚的人提供教导、培训和陪伴。"}, "hi": {"title": "विवाह तैयारी सेवकाई", "description": "विवाह की तैयारी के लिए शिक्षण, प्रशिक्षण और मार्गदर्शन।"}}}'),
('published','{"title": "Convention des femmes", "description": "Réflexion, formation et équipement des femmes.", "frequency": "once", "translations": {"en": {"title": "Women’s convention", "description": "Reflection, training and equipping for women."}, "zh": {"title": "妇女大会", "description": "为女性提供交流、学习和装备的机会。"}, "hi": {"title": "महिला सम्मेलन", "description": "महिलाओं के लिए चिंतन और प्रशिक्षण।"}}}'),
('published','{"title": "École biblique de la destinée", "description": "Découverte · Équipement · Mission", "frequency": "once", "translations": {"en": {"title": "Bible School of Destiny", "description": "Discovery · Equipping · Mission"}, "zh": {"title": "命定圣经学校", "description": "发现 · 装备 · 使命"}, "hi": {"title": "नियति बाइबल विद्यालय", "description": "खोज · प्रशिक्षण · मिशन"}}}'),
('published','{"title": "Discipleship International", "description": "Suivi et accompagnement dans le ministère chaque samedi, notamment sur Zoom.", "frequency": "weekly", "translations": {"en": {"title": "Discipleship International", "description": "Ministry mentoring every Saturday, including meetings on Zoom."}, "zh": {"title": "Discipleship International", "description": "每周六进行事工辅导，包括 Zoom 聚会。"}, "hi": {"title": "Discipleship International", "description": "हर शनिवार सेवकाई में मार्गदर्शन, ज़ूम पर भी।"}}}');
INSERT OR IGNORE INTO page_content(page,locale,content) VALUES ('a-propos','fr','{"title":"","description":"","photo":"","contact":"","video":"","schedule":["","","","","",""]}');
UPDATE page_content SET content=json_set(content,'$.schedule',json_array(
coalesce(nullif(json_extract(content,'$.schedule[0]'),''),'17h00 – 19h30'),
coalesce(nullif(json_extract(content,'$.schedule[1]'),''),'17h00 – 19h30'),
coalesce(nullif(json_extract(content,'$.schedule[2]'),''),'07h00 – 09h15'),
coalesce(nullif(json_extract(content,'$.schedule[3]'),''),'09h45 – 11h30'),
coalesce(nullif(json_extract(content,'$.schedule[4]'),''),'15h30 – 18h00'),
coalesce(json_extract(content,'$.schedule[5]'),''))) WHERE page='a-propos' AND locale='fr';
