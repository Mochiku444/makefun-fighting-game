import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const path = process.argv[2] ?? '/tmp/veilbound-makefun-output/dossier.json';
const raw = await readFile(path);
const dossier = JSON.parse(raw.toString('utf8'));
const fail = message => { throw new Error('make.fun dossier validation failed: ' + message); };
if (dossier.schema !== 'makefun/dossier/v1') fail('unexpected schema.');
if (dossier.cover !== 0) fail('cover image must be index 0.');
if (!Array.isArray(dossier.images) || dossier.images.length < 3 || dossier.images.length > 4) fail('expected 3–4 screenshots.');
if (Buffer.byteLength(dossier.text ?? '', 'utf8') > 163840) fail('source dossier text exceeds 163840 bytes.');
if (!dossier.text.includes('## Game') || !dossier.text.includes('### game/index.html')) fail('game source is missing from the dossier.');
for (const [index, item] of dossier.images.entries()) {
  if (!['image/jpeg', 'image/png'].includes(item.media_type)) fail('unsupported screenshot media type at index ' + index + '.');
  const bytes = Buffer.from(item.base64 ?? '', 'base64');
  if (!bytes.length || bytes.length > 262144) fail('screenshot size is invalid at index ' + index + '.');
  const digest = createHash('sha256').update(bytes).digest('hex');
  if (digest !== item.sha256) fail('screenshot digest mismatch at index ' + index + '.');
}
console.log('make.fun dossier: OK (' + dossier.images.length + ' screenshots, ' + raw.length + ' bytes).');
