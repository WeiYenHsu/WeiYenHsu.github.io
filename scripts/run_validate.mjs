import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const scriptPath = resolve(__dirname, 'validate_data.py');

const candidates = [
  resolve(rootDir, '.venv', 'Scripts', 'python.exe'),
  resolve(rootDir, '.venv', 'bin', 'python'),
  'python3',
  'python',
];

let chosen = null;
for (const candidate of candidates) {
  if (candidate.includes('/') || candidate.includes('\\')) {
    if (existsSync(candidate)) {
      chosen = candidate;
      break;
    }
  } else {
    const probe = spawnSync(candidate, ['--version'], { stdio: 'ignore' });
    if (probe.status === 0) {
      chosen = candidate;
      break;
    }
  }
}

if (!chosen) {
  console.error('[ERROR] Could not locate a Python interpreter to run scripts/validate_data.py');
  process.exit(1);
}

const result = spawnSync(chosen, [scriptPath, ...process.argv.slice(2)], {
  cwd: rootDir,
  stdio: 'inherit',
});

process.exit(result.status ?? 1);
