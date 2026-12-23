// Zet alle linosneden in een compact pakket voor het spel: src/ui/beelden.bin
//   node gereedschap/beelden.mjs <map met portretten als nummer-naam.svg> [--los map]
// De portretten maak je met: node gereedschap/lino/teken.mjs svg <map> alles
// De andere prenten (dieren, levenswerken, paradigmaverschuivingen, rondes, titel, kaartrug) worden hier getekend.
// --los bewaart alle prenten ook als losse svg.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { DIER, LEVENSWERK, NIVEAU, RONDE, TITEL, VERSCHUIVING, breed, dier, prent, rug } from './lino/vignet.mjs';

const arg = process.argv.slice(2);
const los = arg.includes('--los') ? path.resolve(arg[arg.indexOf('--los') + 1]) : null;
const map = path.resolve(arg[0]);

// Paden staan in vierde beeldpunten. Voor het spel volstaan halve.
export function grover(svg, k = 2) {
  return svg.replace(/ d="([^"]*)"/g, (heel, d) => {
    if (/^M0 0h/.test(d)) return heel;
    const t = d.match(/[a-zA-Z]|-?\d+(?:\.\d+)?/g);
    let i = 0; let c = ''; let x = 0; let y = 0; let sx = 0; let sy = 0; let X = 0; let Y = 0; let SX = 0; let SY = 0; let uit = ''; let vorig = '';
    const n = () => Number(t[i++]); const r = (v) => Math.round(v / k);
    const zet = (naam, a) => { let s = naam === vorig ? '' : naam; a.forEach((v, j) => { s += `${(j === 0 && naam !== vorig) || v < 0 ? '' : ' '}${v}`; }); uit += s; vorig = naam === 'm' ? 'l' : naam; };
    while (i < t.length) {
      if (/[a-zA-Z]/.test(t[i])) c = t[i++];
      if (c === 'z') { uit += 'z'; vorig = 'z'; x = sx; y = sy; X = SX; Y = SY; continue; }
      if (c === 'm') { x += n(); y += n(); zet('m', [r(x) - X, r(y) - Y]); X = r(x); Y = r(y); sx = x; sy = y; SX = X; SY = Y; c = 'l'; } else if (c === 'l') { x += n(); y += n(); if (r(x) - X || r(y) - Y) zet('l', [r(x) - X, r(y) - Y]); X = r(x); Y = r(y); } else if (c === 'h') { x += n(); if (r(x) - X) zet('h', [r(x) - X]); X = r(x); } else if (c === 'v') { y += n(); if (r(y) - Y) zet('v', [r(y) - Y]); Y = r(y); } else if (c === 'q' || c === 'c') {
        const m = c === 'q' ? 4 : 6; const p = [];
        for (let j = 0; j < m; j += 2) p.push(x + n(), y + n());
        zet(c, p.map((v, j) => r(v) - (j % 2 ? Y : X))); x = p[m - 2]; y = p[m - 1]; X = r(x); Y = r(y);
      } else throw new Error(`Onbekend padcommando ${c}`);
    }
    return ` d="${uit}"`;
  }).replace(/(cx|cy|r|stroke-width)="(-?[\d.]+)"/g, (_, a, v) => `${a}="${+(Number(v) / k).toFixed(1)}"`)
    .replace(/translate\((-?[\d.]+) (-?[\d.]+)\)/g, (_, a, b) => `translate(${Math.round(a / k)} ${Math.round(b / k)})`)
    .replace('scale(0.25)', `scale(${k / 4})`);
}

const uit = {};
const bij = (sleutel, svg) => {
  const [, b, h] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const steun = svg.match(/<path fill="(#[0-9a-f]{6})" d="M0 0h/i)[1];
  const binnen = grover(svg).replace(/^<svg[^>]*>|<\/svg>$/g, '').replaceAll(steun, '~');
  uit[sleutel] = `${b} ${h} ${steun}|${binnen}`;
};
const schoon = (n) => n.normalize('NFD').replace(/[^\w ]+/g, '').trim().replace(/ +/g, '-').toLowerCase();
const bewaar = (mapje, naam, svg) => { if (!los) return; fs.mkdirSync(path.join(los, mapje), { recursive: true }); fs.writeFileSync(path.join(los, mapje, `${naam}.svg`), grover(svg)); };

let n = 0;
for (const f of fs.readdirSync(map).filter((x) => /^\d+-.*\.svg$/.test(x)).sort((a, b) => parseInt(a, 10) - parseInt(b, 10))) {
  const svg = fs.readFileSync(path.join(map, f), 'utf8'); bij(parseInt(f, 10), svg); bewaar('denkers', path.basename(f, '.svg').replace(/^(\d+)/, (x) => x.padStart(3, '0')), svg); n++;
}
const KLEUREN = ['#c43b34', '#2f6db5', '#c07c14', '#3b8052', '#7c5aa8', '#c43b34', '#c07c14', '#2f6db5'];
Object.keys(DIER).forEach((d, i) => { const s = dier(d, KLEUREN[i], i); bij(`dier:${d}`, s); bewaar('dieren', d, s); });
Object.entries(LEVENSWERK).forEach(([k, q], i) => { const s = prent(q, i); bij(`lw:${k}`, s); bewaar('levenswerken', schoon(k), s); });
Object.entries(VERSCHUIVING).forEach(([k, q], i) => { const s = prent(q, 40 + i); bij(`pv:${k}`, s); bewaar('paradigmaverschuivingen', schoon(k), s); });
Object.entries(RONDE).forEach(([k, q], i) => { const s = breed(q, i); bij(`ronde:${i}`, s); bewaar('rondes', schoon(k), s); });
Object.entries(NIVEAU).forEach(([k, q], i) => { const s = breed(q, 70 + i, [400, 200]); bij(`niveau:${k}`, s); bewaar('niveaus', k, s); });
{ const s = breed(TITEL, 4); bij('titel', s); bewaar('.', 'titel', s); }
{ const s = rug(); bij('rug', s); bewaar('.', 'kaartrug', s); }
for (const [k, s] of Object.entries(uit)) if (/NaN|undefined/.test(s)) throw new Error(`Fout in prent ${k}`);

const pak = zlib.deflateSync(Buffer.from(JSON.stringify(uit)), { level: 9 });
fs.writeFileSync(new URL('../src/ui/beelden.bin', import.meta.url), pak);
console.log(`${n} denkers en ${Object.keys(uit).length - n} andere prenten, ${(pak.length / 1024).toFixed(0)} kB`);
