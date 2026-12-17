-- Service des équipes, indépendant des inscriptions aux événements.
INSERT INTO permissions VALUES ('attendance');
INSERT INTO grants VALUES ('admin','attendance');
CREATE TABLE staff_shifts (
 id INTEGER PRIMARY KEY,
 person TEXT NOT NULL,
 person_key TEXT NOT NULL,
 grade TEXT NOT NULL,
 arrival TEXT NOT NULL,
 departure TEXT CHECK(departure IS NULL OR departure>=arrival),
 checked_in_by INTEGER NOT NULL REFERENCES administrators,
 checked_out_by INTEGER REFERENCES administrators,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX staff_open ON staff_shifts(person_key) WHERE departure IS NULL;
CREATE INDEX staff_day ON staff_shifts(arrival);
CREATE INDEX staff_history ON staff_shifts(person_key,arrival);
