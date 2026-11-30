// VEIL//BOUND — dossier preflight validator.
//
// main.ts writes dossier.json through the vendored kit builder; this
// script independently re-checks that artifact against the bounty
// caps before anything is submitted: the schema tag is present, the
// screenshot payload count and sizes stay inside their ceilings, the
// text payload fits its budget, every image hash matches its bytes,
// and the cover index points at a real image.
//
// Usage: node scripts/check-dossier.mjs [path-to-dossier.json]
// The path defaults to $MAKEFUN_OUTPUT_DIR/dossier.json, then /output.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const TEXT_LIMIT = 163840; // bytes, from the kit caps in main.ts
const IMAGE_LIMIT = 262144; // bytes per screenshot payload
const IMAGE_COUNT = 4; // at most four screenshots in a dossier

const dossierPath =
  process.argv[2] ??
  join(process.env.MAKEFUN_OUTPUT_DIR ?? '/output', 'dossier.json');

const problems = [];
const dossier = JSON.parse(readFileSync(dossierPath, 'utf8'));

if (typeof dossier.schema !== 'string' || dossier.schema === '') {
  problems.push('schema tag is missing');
}
if (typeof dossier.text !== 'string') {
  problems.push('text payload is missing');
} else if (Buffer.byteLength(dossier.text, 'utf8') > TEXT_LIMIT) {
  problems.push(`text payload exceeds ${TEXT_LIMIT} bytes`);
}

const images = Array.isArray(dossier.images) ? dossier.images : [];
if (images.length === 0) problems.push('no screenshot payloads found');
if (images.length > IMAGE_COUNT) {
  problems.push(`${images.length} screenshots, over the cap of ${IMAGE_COUNT}`);
}
images.forEach((image, index) => {
  const label = image.name ?? `image ${index}`;
  const bytes = Buffer.from(image.base64 ?? '', 'base64');
  if (bytes.length === 0) problems.push(`${label}: empty payload`);
  if (bytes.length > IMAGE_LIMIT) {
    problems.push(`${label}: ${bytes.length} bytes, over the ${IMAGE_LIMIT} cap`);
  }
  const digest = createHash('sha256').update(bytes).digest('hex');
  if (digest !== image.sha256) {
    problems.push(`${label}: sha256 mismatch (recorded ${image.sha256}, actual ${digest})`);
  }
});

if (!Number.isInteger(dossier.cover) || dossier.cover < 0 || dossier.cover >= images.length) {
  problems.push(`cover index ${dossier.cover} does not point at an image`);
}

if (problems.length > 0) {
  for (const problem of problems) console.error(`dossier: ${problem}`);
  process.exit(1);
}
console.log(
  `dossier OK: schema ${dossier.schema}, ${images.length} screenshot(s), ` +
    `text ${Buffer.byteLength(dossier.text, 'utf8')} bytes, cover #${dossier.cover}`,
);
