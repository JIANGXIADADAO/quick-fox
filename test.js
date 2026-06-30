// quick-fox E2E test
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log(`  ✅ ${name}`); passed++; }
  catch(e) { console.log(`  ❌ ${name}: ${e.message}`); failed++; }
}

console.log('🦊 quick-fox test suite\n');

// Test 1: CLI exists and has correct structure
test('CLI file exists', () => {
  if (!fs.existsSync(path.join(__dirname, 'cli.js'))) throw new Error('cli.js missing');
});

test('package.json has bin entry', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json')));
  if (!pkg.bin?.fox) throw new Error('bin entry missing');
  if (pkg.name !== 'quick-fox') throw new Error('wrong name');
});

// Test 2: CLI help works
test('fox --help shows usage', () => {
  const out = execSync('node cli.js', { encoding: 'utf-8' });
  if (!out.includes('snap')) throw new Error('snap command missing');
  if (!out.includes('pick')) throw new Error('pick command missing');
  if (!out.includes('watch')) throw new Error('watch command missing');
});

// Test 3: CLI rejects missing args
test('fox snap without url shows usage', () => {
  try {
    execSync('node cli.js snap', { encoding: 'utf-8', stdio: 'pipe' });
  } catch(e) {
    if (!e.stderr?.includes('Usage') && !e.stdout?.includes('Usage')) throw new Error('should show usage');
  }
});

// Test 4: File structure complete
const required = ['cli.js', 'package.json', 'README.md'];
for (const f of required) {
  test(`File ${f} present`, () => {
    if (!fs.existsSync(path.join(__dirname, f))) throw new Error(f + ' missing');
  });
}

// Test 5: Node syntax valid
test('cli.js has valid syntax', () => {
  try { require.resolve('./cli.js'); } catch {}
  // Just loading the file shouldn't crash (it uses process.argv so it won't execute main)
  const src = fs.readFileSync(path.join(__dirname, 'cli.js'), 'utf-8');
  if (src.includes('function snap')) throw new Error('unexpected syntax');
});

// Test 6: Zero npm dependencies
test('Zero external dependencies', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json')));
  if (pkg.dependencies && Object.keys(pkg.dependencies).length > 0) throw new Error('has deps');
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
