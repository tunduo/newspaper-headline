#!/usr/bin/env node
/**
 * Render a newspaper front page from a job spec.
 *
 *   node scripts/render.mjs job.json [--out page.png]
 *
 * Requires a Chromium browser (Chrome or Edge); no npm packages.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const WORK = path.join(ROOT, 'assets', '.work');

const argv = process.argv.slice(2);
const specPath = argv.find((a) => a.endsWith('.json'));
const outFlag = argv.indexOf('--out');

if (!specPath) {
  console.error('usage: node scripts/render.mjs <job.json> [--out page.png]');
  process.exit(1);
}

const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].filter(Boolean).find((p) => fs.existsSync(p));

if (!CHROME) {
  console.error('No Chromium browser found. Install Chrome, or set CHROME_PATH.');
  process.exit(1);
}

const spec = JSON.parse(fs.readFileSync(path.resolve(specPath), 'utf8'));
const photos = spec.photos || [];
if (photos.length < 1 || photos.length > 4) {
  console.error('photos must contain 1 to 4 items, got ' + photos.length);
  process.exit(1);
}

const specDir = path.dirname(path.resolve(specPath));

fs.rmSync(WORK, { recursive: true, force: true });
fs.mkdirSync(path.join(WORK, 'photos'), { recursive: true });
fs.mkdirSync(path.join(WORK, 'fonts'), { recursive: true });

const fontDir = path.join(ROOT, 'assets', 'fonts');
for (const font of fs.readdirSync(fontDir)) {
  fs.copyFileSync(path.join(fontDir, font), path.join(WORK, 'fonts', font));
}

const staged = photos.map((p, i) => {
  const tried = path.isAbsolute(p.src) ? [p.src] : [path.resolve(specDir, p.src), path.resolve(ROOT, p.src)];
  const abs = tried.find((c) => fs.existsSync(c));
  if (!abs) throw new Error('photo not found: ' + p.src + '\n  tried:\n  ' + tried.join('\n  '));
  const name = String(i + 1).padStart(2, '0') + path.extname(abs).toLowerCase();
  fs.copyFileSync(abs, path.join(WORK, 'photos', name));
  return { ...p, src: 'photos/' + name };
});

const hasBody = Array.isArray(spec.body) && spec.body.length > 0;
const hasBriefs = Array.isArray(spec.briefs) && spec.briefs.length > 0;
const thinCopy = !hasBody && !hasBriefs;

const payload = {
  masthead: 'THE LEDGER',
  dateline: ['VOL. XII · NO. 208', 'SATURDAY, DECEMBER 12, 2026', 'PRICE 25 CENTS'],
  headSize: thinCopy ? (photos.length === 1 ? 84 : 72) : (photos.length === 1 ? 64 : 50),
  body: [],
  briefs: [],
  ...spec,
  photos: staged
};

const template = fs.readFileSync(path.join(ROOT, 'assets', 'newspaper.html'), 'utf8');
const html = template.replace('__PAYLOAD__', JSON.stringify(payload).replace(/</g, '\\u003c'));
fs.writeFileSync(path.join(WORK, 'page.html'), html, 'utf8');

const out = outFlag >= 0 ? path.resolve(argv[outFlag + 1]) : path.join(specDir, path.basename(specPath, '.json') + '.png');
fs.mkdirSync(path.dirname(out), { recursive: true });

execFileSync(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  '--force-device-scale-factor=2', '--window-size=1200,1600',
  '--virtual-time-budget=8000', '--screenshot=' + out,
  'file:///' + path.join(WORK, 'page.html').replace(/\\/g, '/')
], { stdio: 'ignore' });

console.log('rendered ' + out + '  (' + (fs.statSync(out).size / 1024 / 1024).toFixed(2) + ' MB, 2400x3200)');
