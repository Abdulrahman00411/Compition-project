// INTENTIONALLY VULNERABLE. Competition lab only; binds to 127.0.0.1.
import Database from 'better-sqlite3';
import { fileURLToPath } from 'node:url';
import { Profile } from '../shared/db.js';
import { createPortal, field, forbidden, loginFailed, notFound, requireLogin, startSession } from '../shared/portal.js';
import { render, AdminPage, ProfilePage, SearchPage } from '../shared/views.jsx';
import { SearchResult } from './SearchResult.jsx';

// Read-only, and prepare() accepts a single statement, so injection cannot change data.
const db = new Database(fileURLToPath(new URL('./users.db', import.meta.url)), { readonly: true, fileMustExist: true });

const { app, listen } = await createPortal({ variant: 'vulnerable', secret: 'dev-secret' });

// V1 VULNERABLE: SQL built by string concatenation.
app.post('/login', (req, res) => {
  const sql = "SELECT * FROM users WHERE username = '" + field(req.body, 'username') +
    "' AND password = '" + field(req.body, 'password') + "'";
  const row = db.prepare(sql).get();
  return row ? startSession(req, res, row) : loginFailed(res, '/login');
});

// V2 VULNERABLE: checks that the username exists, never checks the password.
app.post('/quick-login', (req, res) => {
  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(field(req.body, 'username'));
  return row ? startSession(req, res, row) : loginFailed(res, '/quick-login');
});

// V3 VULNERABLE: a role supplied in the URL overrides the signed-in user's role.
app.get('/admin', requireLogin, (req, res) => {
  const role = req.query.role || req.session.user.role;
  return role === 'admin' ? render(res, 200, AdminPage) : forbidden(res);
});

// V4 VULNERABLE: any signed-in user can read any profile; ownership is not checked.
app.get('/profile/:id', requireLogin, async (req, res) => {
  const profile = await Profile.findOne({ userId: Number(req.params.id) || 0 }).lean();
  return profile ? render(res, 200, ProfilePage, { profile }) : notFound(res);
});

app.get('/search', (req, res) => {
  const q = field(req.query, 'q');
  render(res, 200, SearchPage, { q, children: q && <SearchResult q={q} /> });
});

listen();
