// VEIL//BOUND — inline script syntax gate.
//
// The whole game ships as one HTML file, so a single typo inside an
// inline <script> block would only surface in a browser. This script
// pulls every inline block out of game/index.html and parses it with
// the V8 parser (node:vm) without executing anything, so CI catches a
// syntax error in seconds instead of during the browser QA run.
//
// Usage: node scripts/check-inline.mjs [path-to-index.html]
// Exit code 0 means every inline block parsed cleanly.

import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const target = process.argv[2] ?? 'game/index.html';
const html = readFileSync(target, 'utf8');

// Opening tags with a src= attribute load external files; only blocks
// whose code lives in the page itself are collected here.
const blockPattern = /<script(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi;

let blocks = 0;
let failures = 0;
for (const match of html.matchAll(blockPattern)) {
  const code = match[1].trim();
  if (code === '') continue;
  blocks += 1;
  try {
    // Parsing is all we want: constructing a Script compiles the code
    // and throws on a syntax error, but nothing runs.
    new Script(code, { filename: `${target}#inline-${blocks}` });
  } catch (error) {
    failures += 1;
    console.error(`inline block ${blocks}: ${error.message}`);
  }
}

if (blocks === 0) {
  console.error(`no inline script blocks found in ${target}`);
  process.exit(1);
}
if (failures > 0) {
  console.error(`${failures} of ${blocks} inline blocks failed to parse`);
  process.exit(1);
}
console.log(`${blocks} inline script block(s) in ${target} parse cleanly`);
