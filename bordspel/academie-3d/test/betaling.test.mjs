// Betalen met vakjes: wat de speler aantikt, moet altijd uitkomen op een betaling die de motor aanbiedt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Motor, betaalbaar, betalingen, nieuwSpel } from '../src/engine/motor.js';
import { maakAcademie } from '../src/data/set.js';
import { platteTekst } from '../src/data/tekst.js';
import { enigeBetaling, gelegd, isVol, leg, maakLeeg, maakVakken, watNog } from '../src/spel/betaling.js';
import { willekeurigeOpzet } from './hulp.mjs';
import { rng } from '../sim/metrieken.mjs';

const R = maakAcademie();
const r = rng(77);
const kies = (a) => a[Math.floor(r() * a.length)];
const som = (a) => a.reduce((x, y) => x + y, 0);
const nr = (opt, x) => opt.findIndex((o) => o.every((n, t) => n === x[t]));
const over = (heb, vakken) => heb.map((n, t) => n - gelegd(vakken)[t]);
const vol = (vakken) => vakken.every(isVol);
// Elke kost die voorkomt, een keer.
const kosten = [...new Map(R.kaarten.map((k) => [JSON.stringify([k.kost, k.wild, k.of]), k])).values()].filter((k) => k.kostTot);
const beurs = () => Array.from({ length: 5 }, () => Math.floor(r() * 4));

test('de vakjes tonen de kost van elke kaart', () => {
  for (const k of R.kaarten) {
    const v = maakVakken(k, [1, 1, 1, 1, 1]);
    assert.equal(v.length, k.kostTot, k.naam);
    assert.equal(v.filter((x) => x.vrij).length, k.of ? 0 : k.wild, k.naam);
  }
});

test('elke betaling van de motor is aan te tikken, in elke volgorde', () => {
  let n = 0;
  for (const k of kosten) for (let q = 0; q < 12; q++) {
    const heb = beurs(); if (!betaalbaar(k, heb)) continue;
    for (const x of betalingen(k, heb)) {
      const orde = x.flatMap((a, t) => Array.from({ length: a }, () => t)).sort(() => r() - 0.5);
      let v = maakVakken(k, heb);
      for (const [j, t] of orde.entries()) { assert.ok(!vol(v), `${k.naam}: te vroeg vol`); v = leg(v, t); assert.equal(som(gelegd(v)), j + 1, `${k.naam}: er ging een idee terug`); }
      assert.ok(vol(v), k.naam); assert.deepEqual(gelegd(v), x); n++;
    }
  }
  assert.ok(n > 1000, `${n}`);
});

test('willekeurig tikken en terugnemen loopt nooit vast, en volle vakjes zijn altijd een betaling van de motor', () => {
  let klaar = 0; let terug = 0;
  for (const k of kosten) for (let q = 0; q < 60; q++) {
    const heb = beurs(); if (!betaalbaar(k, heb)) continue;
    const opt = betalingen(k, heb); let v = maakVakken(k, heb);
    for (let stap = 0; stap < 60 && !vol(v); stap++) {
      const o = over(heb, v); const rest = o.flatMap((a, t) => (a ? [t] : []));
      assert.ok(o.every((a) => a >= 0) && rest.length, `${k.naam}: er is altijd nog een idee om aan te tikken`);
      assert.equal(nr(opt, gelegd(v)), -1, `${k.naam}: Betaal is te vroeg actief`);
      const tekst = watNog(v, o); assert.ok(!/undefined|null|NaN/.test(tekst) && !/[{}]/.test(platteTekst(tekst)), tekst);
      if (stap < 30 && r() < 0.25 && v.some((x) => x.in.length)) { v = maakLeeg(v, kies(v.flatMap((x, j) => (x.in.length ? [j] : [])))); terug++; } else v = leg(v, kies(rest));
      for (const x of v) assert.ok(x.in.length <= (x.vrij ? 1 : 2) && !(x.in.length === 2 && x.in.some((t) => x.past.includes(t))), k.naam);
    }
    assert.ok(vol(v), `${k.naam}: geraakt niet vol`);
    assert.ok(nr(opt, gelegd(v)) >= 0, `${k.naam}: ${gelegd(v)} is geen betaling`); klaar++;
    assert.match(watNog(v, over(heb, v)), /klopt/);
  }
  assert.ok(klaar > 1000 && terug > 500, `${klaar} en ${terug}`);
});

test('twee andere ideeën komen in het vakje van het idee dat je mist, en wijken als je het toch hebt', () => {
  const k = { kost: [1, 0, 0, 1, 0], wild: 0, of: false }; // Ethiek en Logica
  const ligt = (v) => v.map((x) => x.in.join(''));
  // Geen Logica: het eerste andere idee gaat naar dat vakje.
  let v = leg(maakVakken(k, [1, 2, 0, 0, 0]), 1); assert.deepEqual(ligt(v), ['', '1']);
  assert.equal(watNog(v, [1, 1, 0, 0, 0]), 'Nog nodig: {W} en 1 idee erbij voor {L}.');
  v = leg(leg(v, 0), 1); assert.deepEqual(ligt(v), ['0', '11']); assert.ok(vol(v));
  // Een los idee schuift op als het gevraagde idee komt, en gaat terug als er geen plaats meer is.
  v = leg(leg(maakVakken(k, [1, 2, 0, 1, 0]), 1), 0); assert.deepEqual(ligt(v), ['0', '1']);
  v = leg(v, 3); assert.deepEqual(ligt(v), ['0', '3']);
  // Kiezen tussen twee ideeën: een van beide, of twee andere.
  const of = { kost: [1, 0, 0, 1, 0], wild: 0, of: true };
  assert.deepEqual(ligt(leg(maakVakken(of, [0, 0, 0, 1, 0]), 3)), ['3']);
  assert.deepEqual(ligt(leg(leg(maakVakken(of, [0, 1, 1, 0, 0]), 1), 2)), ['12']);
  assert.equal(watNog(maakVakken(of, [0, 1, 1, 0, 0]), [0, 1, 1, 0, 0]), 'Tik linksonder je ideeën aan. Zonder {W} of {L} betaal je met twee andere ideeën.');
});

test('vraagt de motor niets omdat het maar op een manier kan, dan toont het scherm precies wat de motor betaalt', () => {
  const tel = { een: 0, gevraagd: 0, gratis: 0 };
  for (let seed = 1; seed <= 60; seed++) {
    const ev = []; const s = nieuwSpel(R, { n: 2, seed }); const M = new Motor(R, s, ev);
    for (let p = 0; p < 2; p++) M.doeOpzet(p, willekeurigeOpzet(M, p, r));
    while (s.fase === 'spel') {
      const { opt, p } = s.dec; const stelAan = opt.filter((o) => o.a === 'A');
      const o = stelAan.length && r() < 0.7 ? kies(stelAan) : kies(opt); const heb = s.sp[p].idee.slice();
      ev.length = 0; M.doe(opt.indexOf(o));
      if (o.a !== 'A') continue;
      const x = enigeBetaling(R.kaarten[o.c], heb); const betaald = ev.find((e) => e.e === 'betaal');
      if (!betaald) { assert.equal(s.dec.k, 'betaal'); assert.equal(x, null); tel.gevraagd++; } else if (som(betaald.x)) { assert.deepEqual(x, betaald.x); tel.een++; } else { assert.equal(x, null); tel.gratis++; }
    }
  }
  assert.ok(tel.een > 200 && tel.gevraagd > 100 && tel.gratis > 5, JSON.stringify(tel));
});
