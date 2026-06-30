#!/usr/bin/env node
// quick-fox — Browser automation CLI
// Usage: fox <command> [options]

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const PROFILE = process.env.HOME + '/.claude/playwright-edge-profile';
const BROWSER = 'msedge';
const SESSION = 'fox-' + Date.now();

function run(cmd) {
  try { return execSync(cmd, { encoding: 'utf-8', stdio: 'pipe' }); }
  catch (e) { console.error('❌', e.stderr?.slice(0, 300) || e.message); process.exit(1); }
}

function playwright(cmd) {
  return run(`playwright-cli -s=${SESSION} ${cmd} --browser=${BROWSER} --profile=${PROFILE} --persistent --headed`);
}

const cmd = process.argv[2];
const args = process.argv.slice(3);

if (!cmd) {
  console.log(`
🦊 quick-fox v0.1 — browser automation from your terminal

  fox snap <url> [--out screenshot.png]   Screenshot a page
  fox pick <url> <selector>               Extract text from an element
  fox watch <url> <selector> [--webhook]  Monitor element for changes

  Examples:
    fox snap https://example.com --out page.png
    fox pick https://amazon.com/product "#price"
    fox watch https://example.com ".stock-value" --webhook https://hooks.slack.com/...
`);
  process.exit(0);
}

// Cleanup on exit
process.on('exit', () => {
  try { execSync(`playwright-cli -s=${SESSION} close 2>/dev/null`); } catch {}
  try { execSync(`pkill -f "python -m http.server" 2>/dev/null`); } catch {}
});

switch (cmd) {
  case 'snap': {
    const url = args[0];
    const outIdx = args.indexOf('--out');
    const outFile = outIdx >= 0 ? args[outIdx + 1] : 'screenshot.png';

    if (!url) { console.log('Usage: fox snap <url> [--out file.png]'); process.exit(1); }

    console.log(`📸 Snapping ${url}...`);
    playwright(`open "${url}" --headed`);
    run(`sleep 3`);
    playwright(`screenshot --filename="${outFile}"`);
    console.log(`✅ Saved: ${outFile}`);
    break;
  }

  case 'pick': {
    const url = args[0];
    const selector = args[1];

    if (!url || !selector) { console.log('Usage: fox pick <url> <selector>'); process.exit(1); }

    console.log(`🎯 Picking "${selector}" from ${url}...`);
    playwright(`open "${url}" --headed`);
    run(`sleep 3`);

    const result = run(`playwright-cli -s=${SESSION} eval "(function() {
      var el = document.querySelector('${selector.replace(/'/g, "\\'")}');
      return el ? el.textContent.trim() : 'NOT FOUND';
    })"`);

    const text = result.split('\n').filter(l => !l.startsWith('###') && !l.startsWith('await') && l.trim()).pop()?.trim() || 'NOT FOUND';
    console.log(`✅ ${selector}: "${text}"`);
    break;
  }

  case 'watch': {
    const url = args[0];
    const selector = args[1];
    const webhookIdx = args.indexOf('--webhook');
    const webhook = webhookIdx >= 0 ? args[webhookIdx + 1] : '';

    if (!url || !selector) { console.log('Usage: fox watch <url> <selector> [--webhook url]'); process.exit(1); }

    console.log(`👁️  Watching "${selector}" on ${url}`);
    console.log(`   Checking every 30s. Press Ctrl+C to stop.`);

    let lastValue = '';

    const check = () => {
      try {
        playwright(`open "${url}" --headed`);
        run(`sleep 3`);

        const result = run(`playwright-cli -s=${SESSION} eval "(function() {
          var el = document.querySelector('${selector.replace(/'/g, "\\'")}');
          return el ? el.textContent.trim() : 'NOT FOUND';
        })"`);

        const current = result.split('\n').filter(l => !l.startsWith('###') && !l.startsWith('await') && l.trim()).pop()?.trim() || '';

        if (lastValue && current !== lastValue && current !== 'NOT FOUND') {
          const change = `🔄 "${selector}" changed: "${lastValue}" → "${current}"`;
          console.log(`   ${change}`);

          if (webhook) {
            try {
              execSync(`curl -s -X POST "${webhook}" -H "Content-Type: application/json" -d '{"change":"${change.replace(/"/g, '\\"')}","url":"${url}","selector":"${selector}","oldValue":"${lastValue}","newValue":"${current}","time":"${new Date().toISOString()}"}'`);
              console.log('   📡 Webhook sent');
            } catch {}
          }
        }

        if (current !== 'NOT FOUND') lastValue = current;
        const ts = new Date().toLocaleTimeString();
        console.log(`   [${ts}] ${current}`);
        playwright('close');
      } catch (e) {
        console.log('   ⚠️ Check failed, retrying...');
      }
    };

    check();
    setInterval(check, 30000);

    // Keep alive
    process.stdin.resume();
    break;
  }

  default:
    console.log(`Unknown command: ${cmd}`);
    process.exit(1);
}
