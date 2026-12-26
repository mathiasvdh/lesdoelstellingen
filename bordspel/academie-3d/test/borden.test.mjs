// De borden waaruit een speler kan kiezen: de tekeningen zijn er, de tekens zijn leesbaar, en wat je niet kiest, wordt niet opgehaald.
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

test('elk geschilderd bord heeft een naam, een tekening, een camera en de losse stukken die het gebruikt', () => {
  assert.equal(BORDNAAM.length, 4); assert.ok(BORDNAAM[STANDAARDBORD]); assert.deepEqual(Object.values(BORDSTIJL).map((v) => v.nr), [1, 2, 3]);
  for (const nr of [1, 2, 3]) {
    const d = lees(`stijl-${nr}`)[nr];
    assert.equal(d.kijk.length, 16); assert.ok(d.kijk.every(Number.isFinite)); assert.match(d.prent, /^data:image\/webp;base64,/);
    const nodig = { 1: [], 2: ['schetsen'], 3: ['boek', 'blad', 'ballon'] }[nr]; assert.deepEqual(Object.keys(d.los), nodig);
  }
  const decor = lees('achtergrond').decor; assert.equal(decor.prenten.length, 4); assert.equal(decor.kijk.length, 16);
});

test('witte tekens op een rijkleur en gekleurde tekens op papier halen 4,5 op 1', () => {
  for (const v of Object.values(BORDSTIJL)) for (const k of [...v.kleur?.rij ?? [], ...v.kleur?.rijDonker ?? []]) {
    assert.ok(contrast(k, '#ffffff') >= 4.5, `${v.naam}: wit op ${k}`); assert.ok(contrast(k, '#fdfaf1') >= 4.5, `${v.naam}: ${k} op papier`);
  }
});

test('een lege plaats toont opbrengst, ruil en kost, zoals op het huidige bord', () => {
  // Een tekenblad dat enkel telt hoe vaak elk teken getekend wordt.
  const doek = () => { const c = { tekens: 0 }; return new Proxy(c, { get: (t, k) => (k in t ? t[k] : k.startsWith?.('create') ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 10 }) : k === 'fill' ? (p) => { if (p instanceof Pad) t.tekens++; } : () => {}), set: (t, k, w) => { t[k] = w; return true; } }); };
  class Pad {} globalThis.Path2D = Pad;
  for (const v of Object.values(BORDSTIJL)) {
    v.los ??= { schetsen: { width: 5, height: 3 } };
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
      const c = doek(); const x = { opbrengst: OPBRENGST[r][i], ruil: RUIL[i], kost: BOEKKOST[i] }; v.plek(c, 540, 355, r, i, x);
      assert.equal(c.tekens, x.opbrengst + (x.ruil ? 2 : 0) + x.kost, `${v.naam}, rij ${r}, plaats ${i}`);
    }
  }
});

test('de geschilderde borden zitten niet in de app zelf: ze worden pas opgehaald als iemand ze kiest', () => {
  const html = readFileSync(new URL('index.html', app), 'utf8');
  assert.ok(!html.includes('academieBorden ??= {}'), 'de tekeningen horen in app/bord'); for (const naam of BORDNAAM) assert.ok(html.includes(naam), naam);
  assert.deepEqual(readdirSync(new URL('bord', app)).sort(), ['achtergrond.js', 'stijl-1.js', 'stijl-2.js', 'stijl-3.js']);
  assert.ok(existsSync(new URL('../gereedschap/bord/maak.py', import.meta.url)));
});

test('elk bord heeft een klein beeld in de instellingen', () => {
  const prenten = JSON.parse(readFileSync(new URL('../../prenten/prenten.json', import.meta.url), 'utf8')).andere;
  for (let nr = 0; nr < 4; nr++) assert.ok(existsSync(new URL(`../../prenten/${prenten[`bord:${nr}`]}`, import.meta.url)), `bord ${nr}`);
});
