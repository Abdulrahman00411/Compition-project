// Start and stop the local apps for validation and screenshots.
import { spawn } from 'node:child_process';
import { createConnection } from 'node:net';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
const APPS = {
  vulnerable: { args: ['--import', 'tsx', 'vulnerable_app/server.jsx'], port: 5000 },
  fixed: { args: ['--import', 'tsx', 'fixed_app/server.jsx'], port: 5000 },
  tool: { args: ['pentest_tool/server/index.js'], port: 5001 },
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const listening = (port) => new Promise((resolve) => {
  const s = createConnection({ port, host: '127.0.0.1' }, () => { s.end(); resolve(true); });
  s.on('error', () => resolve(false));
});

export async function start(name) {
  const { args, port } = APPS[name];
  // A stale server on the port would silently produce results for the wrong version.
  if (await listening(port)) throw new Error(`Port ${port} is already in use. Stop that server first.`);
  const child = spawn(process.execPath, args, { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
  process.once('exit', () => child.kill());
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) break;
    if (await listening(port)) {
      return async () => { child.kill(); while (await listening(port)) await sleep(100); };
    }
    await sleep(100);
  }
  child.kill();
  throw new Error(`${name} did not start`);
}
