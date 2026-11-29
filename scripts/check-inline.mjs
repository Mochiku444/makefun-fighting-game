import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../game/index.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script\\b[^>]*>([\\s\\S]*?)<\\/script>/gi)];
if (scripts.length === 0) throw new Error('No inline script found in game/index.html.');
for (const [index, match] of scripts.entries()) {
  try {
    new Function(match[1]);
  } catch (error) {
    throw new Error('Inline game script ' + (index + 1) + ' failed syntax validation: ' + error.message);
  }
}
console.log('Inline game JavaScript syntax: OK (' + scripts.length + ' script).');
