// De borden waaruit een speler kan kiezen: de tekeningen zijn er, de tekens zijn leesbaar, het standaardbord zit in de app en de
// andere worden pas opgehaald als iemand ze kiest.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { BORDNAAM, BORDSTIJL, STANDAARDBORD } from '../src/scene/bordstijlen.js';
import { BOEKKOST, OPBRENGST, RUIL } from '../src/engine/motor.js';

const app = new URL('../../app/', import.meta.url);
const lees = (naam) => { const window = {}; runInNewContext(readFileSync(new URL(`bord/${naam}.js`, app), 'utf8'), { window }); return window.academieBorden; };
const licht = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const [x, y] = [licht(a), licht(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const webp = /^data:image\/webp;base64,/;

// Een tekenblad dat enkel onthoudt welke tekens er in welke kleur getekend zijn.
class Pad {}
globalThis.Path2D = Pad;
function blad() {
  const b = { tekens: [] };
  return new Proxy(b, {
    get: (t, k) => { if (k in t) return t[k]; if (k.startsWith('create')) return () => ({ addColorStop() {} }); if (k === 'measureText') return () => ({ width: 10 }); if (k === 'fill') return (p) => { if (p instanceof Pad) t.tekens.push(t.fillStyle); }; return () => {}; },
    set: (t, k, w) => { t[k] = w; return true; },
  });
}
const plaatsen = [0, 1, 2].flatMap((r) => [0, 1, 2, 3, 4].map((i) => ({ r, i, x: { opbrengst: OPBRENGST[r][i], ruil: RUIL[i], kost: BOEKKOST[i] } })));
function tekenLeeg(v, { r, i, x }) { const c = blad(); v.los ??= { schetsen: { width: 5, height: 3 } }; v.plek(c, 540, 355, r, i, x); return c.tekens; }

test('elk geschilderd bord heeft een naam, een tekening, een camera en de losse stukken die het gebruikt', () => {
  assert.equal(BORDNAAM.length, 4); assert.deepEqual(Object.values(BORDSTIJL).map((v) => v.nr), [1, 2, 3]);
  for (const nr of [1, 2, 3]) {
    const d = lees(`stijl-${nr}`)[nr];
    assert.equal(d.kijk.length, 16); assert.ok(d.kijk.every(Number.isFinite)); assert.match(d.prent, webp);
    assert.deepEqual(Object.keys(d.los), { 1: [], 2: ['schetsen'], 3: ['boek', 'blad', 'ballon'] }[nr]);
  }
  const s = lees('achtergrond').decor;
  assert.equal(s.prenten.length, 4); assert.equal(s.naam.length, 3); assert.equal(s.kijk.length, 16);
  for (const x of [...s.prenten, ...s.naam, s.tafel]) assert.match(x, webp);
});

test('een lege plaats toont opbrengst, ruil en kost, zoals op het effen bord', () => {
  for (const v of Object.values(BORDSTIJL)) for (const p of plaatsen) assert.equal(tekenLeeg(v, p).length, p.x.opbrengst + (p.x.ruil ? 2 : 0) + p.x.kost, `${v.naam}, rij ${p.r}, plaats ${p.i}`);
});

test('de tekens op een lege plaats steken genoeg af tegen het papier', () => {
  for (const v of Object.values(BORDSTIJL)) for (const p of plaatsen) for (const k of tekenLeeg(v, p)) if (k !== '#fff') assert.ok(contrast(k, '#fdfaf1') >= 7, `${v.naam}: ${k} op papier`);
});

test('de kleur van een rij blijft op elk bord dezelfde, want ze staat ook op de kaarten en in de uitleg', () => {
  const css = readFileSync(new URL('../src/ui/stijl.css', import.meta.url), 'utf8');
  for (const regel of css.match(/:root[^{]*\[data-bord[^{]*\{[^}]*\}/g) ?? []) assert.ok(!/--r[0-2]\s*:|\.rijw/.test(regel), regel);
});

test('het standaardbord zit in de app zelf, de andere borden niet', () => {
  assert.equal(BORDNAAM[STANDAARDBORD], 'Drie plekken');
  const html = readFileSync(new URL('index.html', app), 'utf8');
  for (const nr of [1, 2, 3]) assert.equal(html.includes(`(window.academieBorden ??= {})[${nr}] = `), nr === STANDAARDBORD, `bord ${nr}`);
  assert.ok(html.includes('(window.academieBorden ??= {}).decor = '));
  assert.deepEqual(readdirSync(new URL('bord', app)).sort(), ['achtergrond.js', 'stijl-1.js', 'stijl-2.js', 'stijl-3.js']);
});

test('elk bord heeft een klein beeld in de instellingen', () => {
  const prenten = JSON.parse(readFileSync(new URL('../../prenten/prenten.json', import.meta.url), 'utf8')).andere;
  for (let nr = 0; nr < 4; nr++) assert.ok(existsSync(new URL(`../../prenten/${prenten[`bord:${nr}`]}`, import.meta.url)), `bord ${nr}`);
});
