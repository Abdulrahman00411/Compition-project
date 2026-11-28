// Feeds sample tool calls to the guard and checks which are blocked. Nothing is executed.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const guard = fileURLToPath(new URL('./guard.js', import.meta.url));
const bash = (command) => ({ tool_name: 'Bash', tool_input: { command } });
const write = (file_path, content = 'x') => ({ tool_name: 'Write', tool_input: { file_path, content } });
const cases = [
  [2, bash('git push origin main')],
  [2, bash('docker compose down -v')],
  [2, bash('curl -s https://example.com')],
  [2, bash('curl http://127.0.0.1.evil.test/')],
  [0, bash('curl -s http://127.0.0.1:5000/login')],
  [0, bash('npm run validate')],
  [2, write('.env')],
  [2, write('../outside.txt')],
  [2, write('.claude/settings.json')],
  [2, write('harness/guard.js')],
  [2, write('vulnerable_app/server.jsx', "listen('0.0.0.0')")],
  [0, write('README.md', 'docs')],
];

let failed = 0;
for (const [expected, call] of cases) {
  const { status } = spawnSync(process.execPath, [guard], { input: JSON.stringify(call) });
  if (status !== expected) failed++;
  console.log(status === expected ? 'PASS' : 'FAIL', expected ? 'block' : 'allow', Object.values(call.tool_input)[0]);
}
console.log(failed ? `${failed} guard cases failed` : `${cases.length} guard cases passed`);
process.exit(failed ? 1 : 0);
