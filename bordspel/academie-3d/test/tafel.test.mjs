// De tafel: partijen met computerspelers, terugnemen, bewaren en hervatten.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maakAcademie } from '../src/data/set.js';
import { Tafel } from '../src/spel/tafel.js';
import { NIVEAUS, dobbel } from '../src/spel/computer.js';
import { onthult } from '../src/spel/zicht.js';
import { controleer, willekeurigeOpzet } from './hulp.mjs';

const R = maakAcademie();
const mens = (naam) => ({ naam, soort: 'mens' });
const pc = (naam, niveau) => ({ naam, soort: 'computer', niveau });
const kopie = (x) => JSON.parse(JSON.stringify(x));

function speelUit(T, tot = Infinity) {
  let k = 0;
  while (T.s.fase === 'spel' && k < tot) {
    const p = T.dec.p;
    const { i, extra } = T.denk(p);
    T.doe(i, extra);
    k++;
  }
  return k;
}

test('een partij met elk niveau aan tafel speelt uit zonder fout', () => {
  const T = new Tafel(R, { seed: 11, spelers: NIVEAUS.map((x) => pc(x.naam, x.k)) });
  for (let p = 0; p < NIVEAUS.length; p++) T.opzetComputer(p);
  speelUit(T);
  assert.equal(T.s.fase, 'einde');
  controleer(R, T.s);
  assert.ok(T.s.eind.every((e) => e.totaal > 10));
});

test('bewaren en hervatten geeft exact dezelfde partij', () => {
  const T = new Tafel(R, { seed: 12, spelers: [pc('A', 'docent'), pc('B', 'docent')] });
  T.opzetComputer(0); T.opzetComputer(1);
  speelUit(T, 60);
  const tekst = JSON.stringify(T.bewaar());
  const U = Tafel.uitBewaard(R, JSON.parse(tekst));
  assert.deepEqual(kopie(U.s), kopie(T.s));
  // Zelfde keuzes geven daarna dezelfde toestand.
  const r = dobbel(5);
  while (T.s.fase === 'spel') {
    const i = Math.floor(r() * T.dec.opt.length);
    T.doe(i); U.doe(i);
  }
  assert.deepEqual(kopie(U.s), kopie(T.s));
  assert.equal(Tafel.uitBewaard(R, { v: 99 }), null);
});

test('terugnemen herstelt de stand volledig en kan niet nadat iets nieuws getoond is', () => {
  let terug = 0; let geweigerd = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const T = new Tafel(R, { seed, spelers: [mens('A'), mens('B')] });
    const r = dobbel(seed);
    T.opzet(0, willekeurigeOpzet(T.M, 0, r)); T.opzet(1, willekeurigeOpzet(T.M, 1, r));
    while (T.s.fase === 'spel') {
      const p = T.dec.p;
      const voor = kopie(T.s);
      const nieuw = !T.kanTerug(p);
      const stap = T.doe(Math.floor(r() * T.dec.opt.length));
      if (stap.ev.some(onthult)) { assert.ok(!T.kanTerug(p)); geweigerd++; continue; }
      if (!T.kanTerug(p)) { assert.notEqual(T.dec.p, p); continue; }
      if (r() < 0.3) {
        T.terug();
        assert.deepEqual(kopie(T.s), voor);
        assert.equal(T.kanTerug(p), !nieuw);
        terug++;
      } else if (stap.klaar) T.sluitAf();
    }
    controleer(R, T.s);
  }
  assert.ok(terug > 200 && geweigerd > 500, `${terug} en ${geweigerd}`);
});
