// Automated browser captures (headless Chrome, DevTools protocol). These support, but do not replace, manual confirmation.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, start } from '../harness/procs.js';

process.chdir(ROOT);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(join(tmpdir(), 'websec-chrome-'));
const chrome = spawn('google-chrome', ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${profile}`,
  '--window-size=1280,900', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let page;
for (let i = 0; i < 100 && !page; i++) {
  await sleep(100);
  page = await fetch('http://127.0.0.1:9333/json/list').then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null);
}
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let nextId = 0;
const waiting = new Map();
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  waiting.get(msg.id)?.(msg.result);
});
const cdp = (method, params = {}) => new Promise((resolve) => {
  waiting.set(++nextId, resolve);
  ws.send(JSON.stringify({ id: nextId, method, params }));
});
const evaluate = async (expression) => (await cdp('Runtime.evaluate', { expression, returnByValue: true })).result.value;
const go = async (url) => { await cdp('Page.navigate', { url }); await sleep(900); };
const shot = async (file) => {
  const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
  writeFileSync(file, Buffer.from(data, 'base64'));
  console.log('saved', file);
};
const portal = 'http://127.0.0.1:5000';
async function submit(path, username, password) {
  await cdp('Network.clearBrowserCookies');
  await go(portal + path);
  await evaluate(`document.querySelector('[name=username]').value = ${JSON.stringify(username)};
    document.querySelector('[name=password]').value = ${JSON.stringify(password)};
    document.querySelector('main form').requestSubmit();`);
  await sleep(900);
}

const stopTool = await start('tool');
try {
  for (const [variant, folder] of [['vulnerable', 'before'], ['fixed', 'after']]) {
    const dir = `evidence/${folder}`;
    mkdirSync(dir, { recursive: true });
    const stop = await start(variant);
    await submit('/login', "' OR '1'='1' -- ", 'x');
    await shot(`${dir}/V1-sql-injection.png`);
    await submit('/quick-login', 'saim', '');
    await shot(`${dir}/V2-auth-bypass.png`);
    await submit('/login', 'abdullah', 'abdullah123');
    await go(`${portal}/admin?role=admin`);
    await shot(`${dir}/V3-privilege-escalation.png`);
    await go(`${portal}/profile/2`);
    await shot(`${dir}/V4-idor.png`);
    await go(`${portal}/search?q=${encodeURIComponent(`<img src=x onerror="document.title='XSS-DEMO';document.querySelector('h1').textContent='XSS-DEMO: injected script ran'">`)}`);
    await shot(`${dir}/V5-reflected-xss.png`);
    const title = await evaluate('document.title');
    writeFileSync(`${dir}/V5-browser-check.txt`, `Automated headless Chrome check (${new Date().toISOString()})\nPage title after load: ${title}\nInjected script executed: ${title === 'XSS-DEMO'}\n`);
    console.log(variant, 'XSS executed:', title === 'XSS-DEMO');
    await stop();
  }
  for (const variant of ['vulnerable', 'fixed']) {
    const stop = await start(variant);
    await fetch('http://127.0.0.1:5001/api/run-all', { method: 'POST' });
    await stop();
  }
  await go('http://127.0.0.1:5001/');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 2000, deviceScaleFactor: 1, mobile: false });
  await sleep(600);
  await shot('evidence/testing-tool-dashboard.png');
} finally {
  ws.close();
  await new Promise((r) => { chrome.once('exit', r); chrome.kill(); });
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* Chrome may still be flushing its temp profile */ }
  await stopTool();
}
process.exit(0);
