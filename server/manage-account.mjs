import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { encodePassword, openDatabase } from './accounts.mjs';

const [role, ...nameParts] = process.argv.slice(2);
const name = nameParts.join(' ').trim();
if (!['central', 'youth', 'remove'].includes(role) || !name || name.length > 100) {
  console.error('Usage : npm run compte -- central|youth|remove "Nom complet"');
  process.exit(1);
}
const db = openDatabase();
if (role === 'remove') {
  db.exec('BEGIN IMMEDIATE');
  db.prepare('DELETE FROM staff_sessions WHERE name = ?').run(name);
  db.prepare('DELETE FROM staff WHERE name = ?').run(name);
  db.exec('COMMIT');
  console.log('Accès retiré.');
} else {
  let password = process.env.CHURCH_ACCOUNT_PASSWORD;
  if (password === undefined && process.stdin.isTTY) {
    const silent = new Writable({ write(chunk, encoding, callback) { callback(); } });
    const reader = createInterface({ input: process.stdin, output: silent, terminal: true });
    try {
      process.stdout.write('Mot de passe (saisie masquée) : ');
      password = await reader.question('');
      process.stdout.write('\nConfirmez le mot de passe : ');
      if (password !== await reader.question('')) throw new Error('Les mots de passe diffèrent.');
      process.stdout.write('\n');
    } finally {
      reader.close();
    }
  }
  if (!password || password.length < 14 || password.length > 256) {
    console.error('Saisissez un mot de passe individuel de 14 à 256 caractères.');
    process.exit(1);
  }
  const secret = encodePassword(password);
  db.exec('BEGIN IMMEDIATE');
  db.prepare('INSERT INTO staff VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET role = excluded.role, secret = excluded.secret')
    .run(name, role, secret);
  db.prepare('DELETE FROM staff_sessions WHERE name = ?').run(name);
  db.exec('COMMIT');
  console.log('Compte enregistré.');
}
db.close();
