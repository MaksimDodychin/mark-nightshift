// build-offline.mjs — офлайн-версия (Three.js вшит через data-URL). Запуск: node build-offline.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import https from 'node:https';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = dirname(fileURLToPath(import.meta.url));
const SRC = join(DIR, 'Ночная-смена.html');
const THREE_LOCAL = join(DIR, 'three.module.min.js');
const OUT = join(DIR, 'Ночная-смена-ДЛЯ-ТЕЛЕФОНА.html');
const THREE_URL = 'https://unpkg.com/three@0.160.0/build/three.module.min.js';

function fetchUrl(url) {
  return new Promise((res, rej) => { https.get(url, r => {
    if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) { fetchUrl(r.headers.location).then(res, rej); return; }
    if (r.statusCode !== 200) { rej(new Error('HTTP ' + r.statusCode)); return; }
    const chunks = []; r.on('data', c => chunks.push(c)); r.on('end', () => res(Buffer.concat(chunks)));
  }).on('error', rej); });
}

let threeBuf;
if (existsSync(THREE_LOCAL)) { threeBuf = readFileSync(THREE_LOCAL); console.log('движок из кэша'); }
else { console.log('скачиваю движок…'); threeBuf = await fetchUrl(THREE_URL); writeFileSync(THREE_LOCAL, threeBuf); }

const dataUrl = 'data:text/javascript;base64,' + threeBuf.toString('base64');
let html = readFileSync(SRC, 'utf8');
html = html.replace(/https:\/\/unpkg\.com\/three@[^"']+/g, dataUrl);
writeFileSync(OUT, html);
console.log('✅ офлайн-версия готова:', OUT);
console.log('   ссылок на unpkg осталось:', (html.match(/unpkg/g) || []).length);
