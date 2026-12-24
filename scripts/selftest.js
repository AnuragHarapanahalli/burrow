// Runs Burrow's self-test and prints a short summary.
//   npm test                    everything
//   npm test -- phase8          just one part
//   npm test -- phase7 phase8   several parts
//   npm test -- --slow          also list the slowest checks (to find what to speed up)
// Parts: basics, phase3, phase4, phase5, welcome, phase6, phase7, phase8, phase9, phase10, phase11, phase12, phase13, phase14, v022, v030, v031, v032, v033, v034, v035, windows
// Screenshots and the full log go to .selftest/ in the project (ignored by Git).
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const electron = require('electron');

const root = path.join(__dirname, '..');
const out = path.join(root, '.selftest');
fs.rmSync(out, { recursive: true, force: true });
const args = process.argv.slice(2);
const slow = args.includes('--slow'); // also list the 30 slowest checks
const only = args.filter((a) => a !== '--slow').join(',');
const t0 = Date.now();
const child = spawn(electron, ['.'], {
  cwd: root,
  env: { ...process.env, BURROW_SELFTEST: out, BURROW_SELFTEST_ONLY: only, ...(slow ? { BURROW_SELFTEST_SLOW: '1' } : {}) },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let buf = '';
let pass = 0, fail = 0, last = 'starting up';
// No check takes a minute: if nothing is reported for that long, a test is stuck. Stop it and say where.
const STUCK_MS = 60000;
let stuck = null;
const alive = () => {
  clearTimeout(stuck);
  stuck = setTimeout(() => {
    fail++;
    console.log(`STUCK: nothing happened for ${STUCK_MS / 1000}s, so the test was stopped. Last thing reported: ${last}`);
    child.kill();
  }, STUCK_MS);
};
alive();
child.stdout.on('data', (d) => {
  buf += d;
  const lines = buf.split(/\r?\n/);
  buf = lines.pop();
  for (const line of lines) {
    const m = line.match(/^\[selftest\] (.*)$/);
    if (!m) continue;
    alive();
    last = m[1];
    if (last.startsWith('PASS')) { pass++; continue; }
    if (/^(FAIL|ERROR)/.test(last)) fail++;
    console.log(last); // sections, timings, failures
  }
});
child.stderr.resume();
child.on('close', () => {
  clearTimeout(stuck);
  const finished = fs.existsSync(path.join(out, 'log.txt')); // written at the very end
  if (!finished) console.log(`Stopped before the end. Last thing reported: ${last}`);
  console.log(`\n${pass} passed, ${fail} failed (${Math.round((Date.now() - t0) / 1000)}s). Screenshots + log: ${out}`);
  process.exit(fail || !finished ? 1 : 0);
});
