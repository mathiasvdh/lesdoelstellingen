// Elke keuze van de motor moet als een volledige vraag op het scherm kunnen komen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Motor, nieuwSpel } from '../src/engine/motor.js';
import { maakAcademie } from '../src/data/set.js';
import { platteTekst } from '../src/data/tekst.js';
import { zichtVan } from '../src/spel/zicht.js';
import { beschrijf, overalTeKiezen, startregel, waaromNiet } from '../src/spel/vragen.js';
import { korteNaam } from '../src/data/namen.js';
import { willekeurigeOpzet } from './hulp.mjs';
import { rng } from '../sim/metrieken.mjs';

const R = maakAcademie();
const TEKENS = /^\{(W|O|I|L|M|idee|boek|kaart|steen|punt|t[CEDNX]|r[012])\}$/;
const goedeTekst = (t, waar) => {
  assert.ok(typeof t === 'string', waar);
  assert.ok(!/undefined|null|NaN|\[object/.test(t), `${waar}: ${t}`);
  for (const x of t.match(/\{[^}]*\}/g) || []) assert.match(x, TEKENS, `${waar}: ${t}`);
  assert.ok(!/[{}]/.test(platteTekst(t)), `${waar}: ${platteTekst(t)}`);
};

test('de startkeuze telt mee, en is klaar als de motor ze aanvaardt', () => {
  const M = new Motor(R, nieuwSpel(R, { n: 2, seed: 9 }), null); const { kaarten, bonus } = M.s.sp[0].opzet;
  for (let k = 0; k <= 5; k++) for (let i = 0; i <= 5; i++) for (const werk of [null, bonus[1]]) {
    const n = k + i; const waar = `${k} kaarten en ${i} ideeën`; const v = startregel(k, i, werk !== null);
    assert.equal(v.klaar, M.opzetGeldig(0, { kaarten: kaarten.slice(0, k), idee: [0, 1, 2, 3, 4].map((t) => +(t < i)), bonus: werk }), waar);
    assert.equal(v.kop, n < 5 ? `Nog ${5 - n} kiezen.` : n > 5 ? `${n - 5} te veel.` : v.klaar ? 'Klaar.' : 'Kies nog een levenswerk.', waar);
    goedeTekst(v.uitleg, waar);
    if (n <= 5) assert.equal(/levenswerk/.test(v.kop + v.uitleg), werk === null, waar);
  }
  assert.equal(startregel(1, 1, true).uitleg, 'Je houdt 1 kaart en 1 idee.');
  assert.equal(startregel(2, 0, false).uitleg, 'Je houdt 2 kaarten. Kies ook een levenswerk.');
});

const gezien = new Map();
for (const n of [1, 2, 3, 5]) {
  test(`elke optie is te kiezen en elke tekst klopt (${n} spelers)`, () => {
    for (let seed = 1; seed <= 60; seed++) {
      const r = rng(seed * 97 + n);
      const s = nieuwSpel(R, { n, seed: seed + 500, namen: ['Mila', 'Noor', 'Seppe', 'Amir', 'Lou'] });
      const M = new Motor(R, s, null);
      for (let p = 0; p < n; p++) M.doeOpzet(p, willekeurigeOpzet(M, p, r));
      while (s.fase === 'spel') {
        const d = s.dec;
        const z = zichtVan(s, d.p);
        const v = beschrijf(R, z, d);
        const waar = `${d.k}${d.soort ? `/${d.soort}` : ''}`;
        gezien.set(waar.replace(/\/\d+$/, ''), v);
        goedeTekst(v.kop, waar);
        goedeTekst(v.uitleg, waar);
        assert.ok(v.kop.length > 5, waar);
        const nrs = [...v.doelen, ...v.knoppen].map((x) => { goedeTekst(x.tekst, waar); return x.i; }).sort((a, b) => a - b);
        assert.deepEqual(nrs, d.opt.map((_, i) => i), `${waar}: niet elke optie heeft precies één plaats`);
        if (v.bron) assert.ok(z.sp[v.bron[0]].rijen[v.bron[1]][v.bron[2]], waar);
        // Wat je kan kiezen terwijl je naar het bord van een ander kijkt, ligt nooit op je eigen bord of in je hand.
        if (overalTeKiezen(v)) assert.ok(v.doelen.every((x) => !['plek', 'rij', 'vrij', 'hand'].includes(x.w)), waar);
        if (d.k === 'hoofd') {
          const kan = new Set(d.opt.filter((o) => o.a === 'A').map((o) => o.c));
          for (const c of s.sp[d.p].hand) {
            const w = waaromNiet(R, z.sp[d.p], c);
            goedeTekst(w, 'waarom niet');
            assert.equal(w === '', kan.has(c), `${R.kaarten[c].naam}: ${w}`);
          }
        }
        M.doe(Math.floor(r() * d.opt.length));
      }
    }
  });
}

test('wie buiten de eigen beurt een idee pakt, leest wie en welke denker dat veroorzaakt', () => {
  const wie = new Set();
  for (let seed = 1; seed <= 150; seed++) {
    const r = rng(seed * 97 + 3);
    const s = nieuwSpel(R, { n: 3, seed: seed + 5000, namen: ['Mila', 'Noor', 'Seppe'] });
    const M = new Motor(R, s, null);
    for (let p = 0; p < 3; p++) M.doeOpzet(p, willekeurigeOpzet(M, p, r));
    while (s.fase === 'spel') {
      const d = s.dec;
      const { door } = beschrijf(R, zichtVan(s, d.p), d);
      if (d.k !== 'steen' || d.p === s.aan) assert.equal(door, null, d.k);
      else {
        const naam = korteNaam(R.kaarten[door.c]); wie.add(naam);
        assert.equal(door.p, s.aan);
        goedeTekst(door.wat, naam); goedeTekst(door.waarom, naam);
        assert.ok(door.wat.includes(naam) && door.wat.includes(s.sp[s.aan].naam), door.wat);
      }
      M.doe(Math.floor(r() * d.opt.length));
    }
  }
  // Bij de laatste twee reageert een eigen denker op de beurt van een ander.
  assert.deepEqual([...wie].sort(), ['Amartya Sen', 'Campanella', 'Latour', 'Thomas More', 'Žižek']);
});

test('alle soorten vragen kwamen voor', () => {
  const soorten = [...gezien.keys()].map((x) => x.split('/')[0]);
  for (const k of ['hoofd', 'betaal', 'boekkost', 'steen', 'alleOfHer', 'leg', 'trek', 'ruilKaart', 'ruilIdee', 'ruilBoek', 'soort', 'citeer', 'kostBoek', 'kostIdee', 'verplaats', 'herhaal', 'blauw', 'weg', 'bonus', 'kies1', 'begin', 'wil', 'extra', 'bewaren']) {
    assert.ok(soorten.includes(k), `${k} kwam niet voor`);
  }
  if (process.env.TOON) for (const [k, v] of [...gezien].sort()) console.log(`${k}: ${v.kop} | ${v.uitleg} | ${v.doelen.slice(0, 2).map((x) => x.tekst).join(' / ')} | ${v.knoppen.map((x) => x.tekst).join(' / ')}`);
});
