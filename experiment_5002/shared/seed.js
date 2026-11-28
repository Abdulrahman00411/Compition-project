// Repeatable seed/reset: rebuilds both users.db files and the MongoDB collections.
import Database from 'better-sqlite3';
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { USERS } from './data.js';
import { connectMongo, Profile } from './db.js';
import { hashPassword } from './password.js';

function buildSqlite(relativePath, toStoredPassword) {
  const file = fileURLToPath(new URL(relativePath, import.meta.url));
  rmSync(file, { force: true });
  const db = new Database(file);
  db.exec(`CREATE TABLE users (
    id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, password TEXT NOT NULL,
    role TEXT NOT NULL, display_name TEXT NOT NULL, email TEXT NOT NULL)`);
  const insert = db.prepare('INSERT INTO users VALUES (?, ?, ?, ?, ?, ?)');
  for (const u of USERS) insert.run(u.id, u.username, toStoredPassword(u.password), u.role, u.displayName, u.email);
  db.close();
}

buildSqlite('../vulnerable_app/users.db', (p) => p); // plaintext on purpose
buildSqlite('../fixed_app/users.db', hashPassword);

const mongoose = await connectMongo();
await mongoose.connection.db.dropDatabase();
await Profile.init();
await Profile.insertMany(USERS.map(({ id, password, ...u }) => ({ userId: id, ...u })));
await mongoose.disconnect();
console.log(`Seeded ${USERS.length} users into SQLite (x2) and MongoDB.`);
