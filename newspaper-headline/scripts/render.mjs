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

const CJK = /[\u3000-\u303f\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff01-\uff60]/;

function die(lines) {
  const body = Array.isArray(lines) ? lines : [lines];
  console.error('');
  for (const line of body) console.error('  ' + line);
  console.error('');
  process.exit(1);
}

function readSpec(file) {
  let raw;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch {
    die(['✖ 读不到 job 文件：' + file]);
  }
  try {
    return JSON.parse(raw);
  } catch (e) {
    die(['✖ job 文件不是合法 JSON：' + file, '  ' + e.message]);
  }
}

function validate(spec) {
  if (!spec || typeof spec !== 'object' || Array.isArray(spec)) die(['✖ job 文件内容必须是一个 JSON 对象']);

  const bad = [];

  if (typeof spec.headline !== 'string' || !spec.headline.trim()) {
    bad.push('缺少必填字段 headline（主标题）');
  }

  const photos = spec.photos;
  if (!Array.isArray(photos)) {
    bad.push('缺少必填字段 photos（1–4 张照片）');
  } else if (photos.length < 1 || photos.length > 4) {
    bad.push(`photos 必须是 1–4 张，当前 ${photos.length} 张`);
  } else {
    photos.forEach((p, i) => {
      if (!p || typeof p.src !== 'string' || !p.src.trim()) bad.push(`photos[${i}] 缺少 src`);
    });
  }

  if (spec.body != null) {
    if (!Array.isArray(spec.body)) bad.push('body 必须是字符串数组');
    else if (spec.body.length > 3) bad.push(`body 最多 3 段，当前 ${spec.body.length} 段，请合并或删减`);
  }

  if (spec.briefs != null) {
    if (!Array.isArray(spec.briefs)) bad.push('briefs 必须是数组');
    else if (spec.briefs.length > 3) bad.push(`briefs 最多 3 条，当前 ${spec.briefs.length} 条`);
  }

  const texts = [spec.masthead, spec.headline, spec.deck]
    .concat(Array.isArray(spec.body) ? spec.body : [])
    .concat(Array.isArray(photos) ? photos.map((p) => (p && p.caption) || '') : [])
    .concat(Array.isArray(spec.briefs) ? spec.briefs.flatMap((b) => [b && b.headline, b && b.text]) : [])
    .filter((t) => typeof t === 'string');

  if (texts.some((t) => CJK.test(t))) {
    bad.push('检测到中文文案：当前版式只支持英文，中文排版正在开发中，版本更新后可用（见 README）');
  }

  if (bad.length) die(['✖ job 文件校验未通过：', ...bad.map((b) => '  · ' + b)]);
}

const argv = process.argv.slice(2);
const specArg = argv.find((a) => a.endsWith('.json'));
const outFlag = argv.indexOf('--out');

if (!specArg) die(['用法：node scripts/render.mjs <job.json> [--out page.png]']);

const specPath = path.resolve(specArg);
const spec = readSpec(specPath);
validate(spec);

const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].filter(Boolean).find((p) => fs.existsSync(p));

if (!CHROME) {
  die(['✖ 找不到 Chromium 浏览器', '  安装 Chrome 或 Edge，或用环境变量 CHROME_PATH 指定可执行文件路径']);
}

const photos = spec.photos;
const specDir = path.dirname(specPath);

try {
  fs.rmSync(WORK, { recursive: true, force: true });
  fs.mkdirSync(path.join(WORK, 'photos'), { recursive: true });
  fs.mkdirSync(path.join(WORK, 'fonts'), { recursive: true });

  const fontDir = path.join(ROOT, 'assets', 'fonts');
  for (const font of fs.readdirSync(fontDir)) {
    fs.copyFileSync(path.join(fontDir, font), path.join(WORK, 'fonts', font));
  }
} catch (e) {
  die(['✖ 准备临时目录失败：' + WORK, '  ' + e.message]);
}

const staged = photos.map((p, i) => {
  const tried = path.isAbsolute(p.src) ? [p.src] : [path.resolve(specDir, p.src), path.resolve(ROOT, p.src)];
  const abs = tried.find((c) => fs.existsSync(c));
  if (!abs) {
    die(['✖ 找不到照片：' + p.src, '  已尝试：', ...tried.map((t) => '    ' + t)]);
  }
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

try {
  execFileSync(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--force-device-scale-factor=2', '--window-size=1200,1600',
    '--virtual-time-budget=8000', '--screenshot=' + out,
    'file:///' + path.join(WORK, 'page.html').replace(/\\/g, '/')
  ], { stdio: 'ignore' });
} catch (e) {
  die(['✖ 浏览器渲染失败', '  ' + e.message]);
}

if (!fs.existsSync(out)) die(['✖ 没有生成图片：' + out]);

console.log('rendered ' + out + '  (' + (fs.statSync(out).size / 1024 / 1024).toFixed(2) + ' MB, 2400x3200)');
