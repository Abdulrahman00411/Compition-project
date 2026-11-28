// FIXED version of the portal.
import Database from 'better-sqlite3';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Profile } from '../shared/db.js';
import { hashPassword, verifyPassword } from '../shared/password.js';
import { createPortal, field, forbidden, loginFailed, notFound, requireLogin, startSession } from '../shared/portal.js';
import { render, AdminPage, ProfilePage, SearchPage } from '../shared/views.jsx';
import { SearchResult } from './SearchResult.jsx';

const db = new Database(fileURLToPath(new URL('./users.db', import.meta.url)), { readonly: true, fileMustExist: true });
const dummyHash = hashPassword(randomBytes(16).toString('hex'));

// Fix: strong secret (from the environment, or random per start) and a SameSite cookie.
const { app, listen } = await createPortal({
  variant: 'fixed',
  secret: process.env.SESSION_SECRET || randomBytes(32).toString('hex'),
  cookie: { sameSite: 'strict' },
});

// V1 FIX: parameterized query, then verify the salted scrypt hash.
function authenticate(username, password) {
  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  const valid = verifyPassword(password, row ? row.password : dummyHash);
  return row && valid ? row : null;
}

const login = (action) => (req, res) => {
  const row = authenticate(field(req.body, 'username'), field(req.body, 'password'));
  return row ? startSession(req, res, row) : loginFailed(res, action);
};

app.post('/login', login('/login'));
// V2 FIX: quick login uses exactly the same authentication as normal login.
app.post('/quick-login', login('/quick-login'));

// Role always comes from trusted server-side data, keyed by the session identity.
async function currentRole(req) {
  const me = await Profile.findOne({ userId: req.session.user.id }).lean();
  return me?.role;
}

// V3 FIX: client-supplied roles are ignored.
app.get('/admin', requireLogin, async (req, res) =>
  (await currentRole(req)) === 'admin' ? render(res, 200, AdminPage) : forbidden(res));

// V4 FIX: object-level authorization, owner or genuine admin only, checked before the lookup.
app.get('/profile/:id', requireLogin, async (req, res) => {
  const id = Number(req.params.id) || 0;
  if (id !== req.session.user.id && (await currentRole(req)) !== 'admin') return forbidden(res);
  const profile = await Profile.findOne({ userId: id }).lean();
  return profile ? render(res, 200, ProfilePage, { profile }) : notFound(res);
});

app.get('/search', (req, res) => {
  const q = field(req.query, 'q');
  render(res, 200, SearchPage, { q, children: q && <SearchResult q={q} /> });
});

listen();
