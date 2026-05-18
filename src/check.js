#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const cp = require('child_process');

function arg(name, fallback) {
  const flag = `--${name}`;
  const i = process.argv.indexOf(flag);
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  const envName = `INPUT_${name.replace(/-/g, '_').toUpperCase()}`;
  return process.env[envName] || fallback;
}

const root = path.resolve(arg('path', '.'));
const mode = arg('mode', 'auto').toLowerCase();
const install = String(arg('install', 'false')).toLowerCase() === 'true';
const failOn = arg('fail-on', 'fail').toLowerCase();
const format = arg('format', 'markdown').toLowerCase();

function exists(p) { return fs.existsSync(path.join(root, p)); }
function run(name, command, args) {
  const started = Date.now();
  try {
    const r = cp.spawnSync(command, args, { cwd: root, encoding: 'utf8', timeout: 120000, shell: false });
    return { name, command: [command, ...args].join(' '), ok: r.status === 0, status: r.status, durationMs: Date.now() - started, stdout: (r.stdout || '').slice(-4000), stderr: (r.stderr || '').slice(-4000) };
  } catch (err) {
    return { name, command: [command, ...args].join(' '), ok: false, status: null, durationMs: Date.now() - started, stdout: '', stderr: String(err).slice(0, 4000) };
  }
}

const checks = [];
const hasPackage = exists('package.json');
const hasTsconfig = exists('tsconfig.json');
const hasCargo = exists('Cargo.toml');
const wantsJs = mode === 'js' || mode === 'both' || (mode === 'auto' && hasPackage);
const wantsRust = mode === 'rust' || mode === 'both' || (mode === 'auto' && hasCargo);

if (!fs.existsSync(root)) {
  checks.push({ name: 'path', ok: false, stderr: `Path does not exist: ${root}` });
} else {
  if (wantsJs) {
    if (install && !exists('node_modules')) checks.push(run('npm install', 'npm', ['install', '--ignore-scripts']));
    if (hasTsconfig) checks.push(run('typescript', 'npx', ['--yes', '-p', 'typescript', 'tsc', '--noEmit']));
    else if (hasPackage) checks.push(run('npm test dry-run', 'npm', ['test', '--', '--help']));
    else checks.push({ name: 'javascript', ok: false, stderr: 'No package.json found.' });
  }
  if (wantsRust) {
    checks.push(run('cargo check', 'cargo', ['check', '--locked']));
  }
  if (!wantsJs && !wantsRust) checks.push({ name: 'detect', ok: false, stderr: 'No package.json/tsconfig.json or Cargo.toml detected. Set mode explicitly or check path.' });
}

const ok = checks.every(c => c.ok);
const summary = { root, mode, detected: { packageJson: hasPackage, tsconfig: hasTsconfig, cargoToml: hasCargo }, status: ok ? 'pass' : 'fail', checks };
if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `status=${summary.status}\n`);
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `checks=${JSON.stringify(checks).replace(/\n/g, ' ')}\n`);
}
if (format === 'json') console.log(JSON.stringify(summary, null, 2));
else {
  console.log(`# NEAR Type Check\n\nStatus: **${summary.status.toUpperCase()}**\n`);
  for (const c of checks) console.log(`- ${c.ok ? '✅' : '❌'} **${c.name}** — \`${c.command || 'n/a'}\` (${c.durationMs || 0}ms)${c.stderr ? `\n  - stderr: \`${c.stderr.replace(/`/g, '\\`').slice(-500)}\`` : ''}`);
}
if (!ok && failOn !== 'never') process.exit(1);
