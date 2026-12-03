import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const dataPath = path.resolve(process.env.CHURCH_DATA || fileURLToPath(new URL('../church-data', import.meta.url)));
export function openDatabase() {
  mkdirSync(dataPath, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path.join(dataPath, 'church.sqlite'));
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS staff (
      name TEXT PRIMARY KEY COLLATE NOCASE, role TEXT NOT NULL CHECK(role IN ('central','youth')),
      secret TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS staff_sessions (
      id TEXT PRIMARY KEY, name TEXT NOT NULL REFERENCES staff(name), expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS staff_logins (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL, logged_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS staff_logins_date ON staff_logins(logged_at DESC);
  `);
  return db;
}

export function encodePassword(password) {
  const salt = randomBytes(24).toString('hex');
  return salt + ':' + scryptSync(password, salt, 64).toString('hex');
}
const placeholder = '0'.repeat(48) + ':' + '0'.repeat(128);
export function verifyPassword(password, secret = placeholder) {
  const [salt, digest] = secret.split(':');
  return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(digest, 'hex'));
}
