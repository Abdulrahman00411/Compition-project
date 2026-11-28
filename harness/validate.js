// Acceptance gate: seed, run V1-V5 plus legitimate-use checks on both versions, save evidence.
import axios from 'axios';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { ROOT, start } from './procs.js';
import { Session } from '../pentest_tool/server/session.js';
import { toCsv, toHtml } from '../pentest_tool/server/report.js';
import { USERS } from '../shared/data.js';

process.chdir(ROOT);
const tool = axios.create({ baseURL: 'http://127.0.0.1:5001/api', timeout: 60000 });
const checks = [];
const check = (variant, name, ok, detail = '') => {
  checks.push({ variant, name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  [${variant}] ${name}${detail ? ` - ${detail}` : ''}`);
};

async function login(username, password) {
  const s = new Session();
  await s.post('/login', { username, password });
  return s;
}

async function regression(v) {
  for (const u of USERS) {
    const me = await (await login(u.username, u.password)).identity();
    check(v, `valid login works: ${u.username}`, me?.username === u.username && me.role === u.role);
  }
  check(v, 'invalid password fails on /login', !(await (await login('abdullah', 'wrong')).identity()));
  const anon = new Session();
  for (const path of ['/dashboard', '/admin', '/profile/1']) {
    const r = await anon.get(path);
    check(v, `anonymous is redirected from ${path}`, r.status === 302 && r.location === '/login');
  }
  const standard = await login('abdullah', 'abdullah123');
  check(v, 'standard user is denied /admin', (await standard.get('/admin')).status === 403);
  check(v, 'own profile works', (await standard.get('/profile/1')).body.includes('data-owner="abdullah"'));
  check(v, 'plain search works', (await standard.get('/search?q=hello')).body.includes('>hello</span>'));
  await standard.post('/logout');
  check(v, 'logout clears the session', !(await standard.identity()));
  const admin = await login('admin', 'admin123');
  check(v, 'admin reaches admin panel', (await admin.get('/admin')).body.includes('ADMIN-PANEL-MARKER'));
  if (v === 'fixed') {
    check(v, 'admin may read another profile', (await admin.get('/profile/2')).status === 200);
    const quick = new Session();
    await quick.post('/quick-login', { username: 'saim', password: 'saim123' });
    check(v, 'quick-login works with correct password', (await quick.identity())?.username === 'saim');
  }
}

execFileSync(process.execPath, ['shared/seed.js'], { stdio: 'inherit' });
const stopTool = await start('tool');
try {
  for (const [variant, folder, expected] of [['vulnerable', 'before', 'VULNERABLE'], ['fixed', 'after', 'NOT VULNERABLE']]) {
    const stop = await start(variant);
    try {
      await regression(variant);
      const { data } = await tool.post('/run-all', {});
      for (const r of data) check(variant, `${r.testId} reports ${expected}`, r.status === expected && r.variant === variant, `${r.status}: ${r.observed}`);
      mkdirSync(`evidence/${folder}`, { recursive: true });
      writeFileSync(`evidence/${folder}/results.json`, JSON.stringify(data, null, 2));
      writeFileSync(`evidence/${folder}/results.csv`, toCsv(data));
      writeFileSync(`evidence/${folder}/report.html`, toHtml(data));
    } finally {
      await stop();
    }
  }
  // With the target stopped, every module must refuse to give a verdict.
  const { data } = await tool.post('/run-all', {});
  check('no target', 'all modules report INCONCLUSIVE/ERROR', data.every((r) => r.status === 'INCONCLUSIVE/ERROR'));
  const all = (await tool.get('/results')).data.filter((r) => r.variant !== 'unknown');
  writeFileSync('evidence/comparison.html', toHtml(all));
} finally {
  await stopTool();
}

const failed = checks.filter((c) => !c.ok).length;
mkdirSync('harness/reports', { recursive: true });
writeFileSync('harness/reports/validation.json', JSON.stringify({ time: new Date().toISOString(), passed: checks.length - failed, failed, checks }, null, 2));
writeFileSync('harness/reports/validation.md', `# Validation report\n\n${new Date().toISOString()}: ${checks.length - failed} passed, ${failed} failed\n\n| Version | Check | Result |\n|---|---|---|\n${checks.map((c) => `| ${c.variant} | ${c.name} | ${c.ok ? 'PASS' : 'FAIL'} |`).join('\n')}\n`);
console.log(`\n${checks.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
