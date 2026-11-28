// Stop hook: warns (never blocks) when validation is missing, failing or older than the code.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const newest = (dir) => Math.max(0, ...readdirSync(join(root, dir), { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && /\.(js|jsx)$/.test(e.name) && !e.parentPath.includes('dist'))
  .map((e) => statSync(join(e.parentPath, e.name)).mtimeMs));
let message = '';
try {
  const report = JSON.parse(readFileSync(join(root, 'harness/reports/validation.json'), 'utf8'));
  const changed = Math.max(...['vulnerable_app', 'fixed_app', 'pentest_tool/server', 'pentest_tool/client/src', 'shared'].map(newest));
  if (report.failed) message = `Harness: ${report.failed} validation checks are failing. Do not report success.`;
  else if (changed > Date.parse(report.time)) message = 'Harness: code changed after the last validation. Run npm run validate.';
} catch {
  message = 'Harness: no validation report. Run npm run validate.';
}
if (message) console.log(JSON.stringify({ systemMessage: message }));
