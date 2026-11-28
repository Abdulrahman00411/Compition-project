// Plumbing common to both portal versions. Security-relevant routes live in each app's server.js.
import express from 'express';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import { fileURLToPath } from 'node:url';
import { connectMongo } from './db.js';
import { render, DashboardPage, LoginPage, MessagePage } from './views.jsx';

const HOST = '127.0.0.1'; // never expose either version beyond this machine
const PORT = 5002; // experiment copy only; the submission stays on 5000

export const field = (source, name) => (typeof source?.[name] === 'string' ? source[name] : '');
export const forbidden = (res) => render(res, 403, MessagePage, { title: '403 Forbidden', message: 'Access denied.' });
export const notFound = (res) => render(res, 404, MessagePage, { title: '404 Not found', message: 'Nothing here.' });

export function requireLogin(req, res, next) {
  if (!req.session.user) return res.redirect('/login');
  next();
}

export function startSession(req, res, row) {
  req.session.regenerate((err) => {
    if (err) return res.sendStatus(500);
    req.session.user = { id: row.id, username: row.username, role: row.role };
    res.redirect('/dashboard');
  });
}

export const loginFailed = (res, action) =>
  render(res, 401, LoginPage, { action, error: 'Invalid username or password.' });

export async function createPortal({ variant, secret, cookie = {} }) {
  const mongoose = await connectMongo();
  const app = express();
  app.disable('x-powered-by');
  app.locals.variant = variant;

  app.use((req, res, next) => {
    // Reject other Host headers (DNS rebinding) and label the version for evidence.
    if (![`${HOST}:${PORT}`, `localhost:${PORT}`].includes(req.headers.host)) return res.sendStatus(400);
    res.set('X-Portal-Variant', variant);
    next();
  });
  app.use('/static', express.static(fileURLToPath(new URL('./public', import.meta.url))));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));
  app.use(session({
    name: 'fixed5002.sid',
    secret,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, maxAge: 30 * 60 * 1000, ...cookie },
    store: MongoStore.create({ client: mongoose.connection.getClient(), collectionName: `sessions_${variant}` }),
  }));

  app.get('/', (req, res) => res.redirect(req.session.user ? '/dashboard' : '/login'));
  app.get('/login', (req, res) => render(res, 200, LoginPage, { action: '/login' }));
  app.get('/quick-login', (req, res) => render(res, 200, LoginPage, { action: '/quick-login' }));
  app.get('/dashboard', requireLogin, (req, res) => render(res, 200, DashboardPage));
  app.post('/logout', (req, res) => req.session.destroy(() => res.clearCookie('fixed5002.sid').redirect('/login')));

  const listen = () => {
    app.use((req, res) => notFound(res));
    app.use((err, req, res, next) => {
      console.error(err.message);
      res.status(500).type('text').send('Internal server error');
    });
    app.listen(PORT, HOST, (err) => {
      if (err) throw err;
      console.log(`${variant} portal on http://${HOST}:${PORT}`);
    });
  };
  return { app, listen };
}
