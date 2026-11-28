// PreToolUse hook: exit code 2 blocks the tool call and sends the reason to the agent.
// A guardrail against mistakes, not a sandbox.
import { existsSync, readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const { tool_name: tool, tool_input: input = {} } = JSON.parse(readFileSync(0, 'utf8'));
const block = (reason) => { console.error(`Harness blocked this: ${reason}`); process.exit(2); };
const APP = /^(vulnerable_app|fixed_app|pentest_tool|shared)\//;

if (tool === 'Bash') {
  const command = input.command || '';
  const rules = [
    [/\bgit\s+push\b|\bgit\s+reset\s+--hard\b/, 'git push and hard reset need the owner'],
    [/\bdocker\s+(system|volume|image)\s+(prune|rm)\b|\bdocker\s+rmi\b|\bdown\s+(-v|--volumes)\b/, 'destructive Docker operation'],
    [/\brm\s+-[a-zA-Z]*[rf][a-zA-Z]*\s+(\/|~|\$HOME)/, 'recursive delete outside the project'],
    [/\b(curl|wget)\b[^|;&]*https?:\/\/(?!(127\.0\.0\.1|localhost)[:/\s'"])/, 'network requests are limited to the local lab'],
    [/0\.0\.0\.0/, 'never expose the lab on the network'],
  ];
  for (const [pattern, reason] of rules) if (pattern.test(command)) block(reason);
}

if (['Edit', 'Write', 'NotebookEdit'].includes(tool)) {
  const path = relative(root, resolve(root, input.file_path || input.notebook_path || ''));
  if (path.startsWith('..')) block('file is outside the project');
  if (/(^|\/)\.env|^\.git\/|\.pdf$|^\.claude\/settings|^harness\/guard\.js$/.test(path)) block(`${path} is protected`);
  if (APP.test(path) && /0\.0\.0\.0/.test(input.new_string ?? input.content ?? '')) block('apps must bind to 127.0.0.1 only');
  const clock = resolve(root, 'harness/.session');
  if (APP.test(path) && existsSync(clock) && Number(readFileSync(clock, 'utf8')) + 3600 - Date.now() / 1000 <= 120)
    block('under 2 minutes left: no new code changes. The owner can restart the clock to lift this');
}
