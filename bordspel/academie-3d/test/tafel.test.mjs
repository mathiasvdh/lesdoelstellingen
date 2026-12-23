// De tafel: partijen met computerspelers, terugnemen, bewaren en hervatten.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maakAcademie } from '../src/data/set.js';
import { Tafel } from '../src/spel/tafel.js';
import { NIVEAUS, dobbel } from '../src/spel/computer.js';
import { onthult, pasToe, schermAf, zichtVan } from '../src/spel/zicht.js';
import { vertel } from '../src/spel/verhaal.js';
import { korteNaam } from '../src/data/namen.js';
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
  // Wat na het einde van de beurt komt, zoals een doel of een nieuwe ronde, zie je pas als de beurt bevestigd is.
  let terug = 0; let geweigerd = 0; let rondeterug = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const T = new Tafel(R, { seed, spelers: [mens('A'), mens('B')] });
    const r = dobbel(seed);
    T.opzet(0, willekeurigeOpzet(T.M, 0, r)); T.opzet(1, willekeurigeOpzet(T.M, 1, r));
    while (T.s.fase === 'spel') {
      const p = T.dec.p;
      const voor = kopie(T.s);
      const nieuw = !T.kanTerug(p);
      const stap = T.doe(Math.floor(r() * T.dec.opt.length));
      const j = stap.ev.findIndex((e) => e.e === 'eindeBeurt');
      if ((j < 0 ? stap.ev : stap.ev.slice(0, j)).some(onthult)) { assert.ok(!T.kanTerug(p)); geweigerd++; continue; }
      if (!T.kanTerug(p)) { assert.notEqual(T.dec.p, p); continue; }
      if (r() < 0.3) {
        T.terug();
        assert.deepEqual(kopie(T.s), voor);
        assert.equal(T.kanTerug(p), !nieuw);
        terug++; if (stap.ev.some((e) => e.e === 'doel')) rondeterug++;
      } else if (stap.klaar) T.sluitAf();
    }
    controleer(R, T.s);
  }
  assert.ok(terug > 200 && geweigerd > 500 && rondeterug > 5, `${terug}, ${geweigerd} en ${rondeterug}`);
});

test('terugnemen zegt tot waar het logboek blijft staan', () => {
  const T = new Tafel(R, { seed: 3, spelers: [mens('A'), mens('B')] });
  const r = dobbel(3);
  T.opzet(0, willekeurigeOpzet(T.M, 0, r)); T.opzet(1, willekeurigeOpzet(T.M, 1, r));
  let k = 0;
  for (let log = 10; T.s.fase === 'spel' && k < 40; log += 3) {
    const p = T.dec.p;
    const stap = T.doe(Math.floor(r() * T.dec.opt.length), null, log);
    if (T.kanTerug(p) && r() < 0.5) { assert.equal(T.terug().log, log); k++; } else if (stap.klaar) T.sluitAf();
  }
  assert.ok(k > 10, `${k}`);
  T.sluitAf();
  assert.equal(T.terug(), false);
});

test('het logboek verraadt geen kaart die iemand dicht trekt of aflegt, en noemt elke denker die op een bord komt', () => {
  let dicht = 0; let geplaatst = 0; let extra = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const n = 2 + (seed % 4);
    const T = new Tafel(R, { seed, spelers: Array.from({ length: n }, (_, i) => pc(`S${i}`, 'student')) });
    for (let p = 0; p < n; p++) T.opzetComputer(p);
    const z = zichtVan(T.s, 0);
    while (T.s.fase === 'spel') {
      const { i, extra: keuze } = T.denk(T.dec.p);
      const zinnen = [];
      for (const e of T.doe(i, keuze).ev) {
        const zin = vertel(R, z, schermAf(e, 0));
        if (zin) zinnen.push(zin);
        const naam = e.c >= 0 ? korteNaam(R.kaarten[e.c].naam) : null;
        if (e.p && ((e.e === 'trek' && e.van === 3) || e.e === 'weg')) { dicht++; assert.ok(!zin.includes(naam), zin); }
        if (e.e === 'plaats') { geplaatst++; if (e.bis) extra++; assert.ok(zinnen.some((x) => /stelt/.test(x) && x.includes(naam)) || !e.bis, zinnen.join(' / ')); }
        pasToe(z, schermAf(e, 0));
      }
      assert.deepEqual([z.stapel, z.af], [T.s.stapel.length, T.s.af.length]);
    }
  }
  assert.ok(dicht > 300 && geplaatst > 500 && extra > 5, `${dicht}, ${geplaatst} en ${extra}`);
});
