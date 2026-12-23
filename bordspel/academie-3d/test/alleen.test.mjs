// Alleen spelen: 1, 2 of 3 computers op drie niveaus.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maakAcademie } from '../src/data/set.js';
import { Tafel } from '../src/spel/tafel.js';
import { NIVEAUS } from '../src/spel/computer.js';
import { TEGEN, eindzin, isAlleen, standVan, tafelAlleen, telUitslag, tegenstanders } from '../src/spel/alleen.js';
import { winnaars } from '../src/engine/motor.js';
import { controleer } from './hulp.mjs';

const R = maakAcademie();
const DIEREN = ['uil', 'vos', 'egel', 'schildpad', 'vleermuis', 'vlinder', 'kat', 'eend'].map((x) => [x, x[0].toUpperCase() + x.slice(1)]);

function speelUit(T) {
  for (let p = 0; p < T.spelers.length; p++) T.opzetComputer(p);
  while (T.s.fase === 'spel') { const { i, extra } = T.denk(T.dec.p); T.doe(i, extra); T.sluitAf(); }
  return T;
}

test('de tafel: jij eerst, dan 1, 2 of 3 verschillende dieren op hetzelfde niveau', () => {
  assert.deepEqual(TEGEN, [1, 2, 3]);
  assert.equal(NIVEAUS.length, 3);
  for (const tegen of TEGEN) for (const { k } of NIVEAUS) for (let van = 0; van < 8; van++) {
    const s = tafelAlleen({ naam: 'Noor', avatar: 'egel', tegen, niveau: k }, DIEREN, van);
    assert.equal(s.length, tegen + 1);
    assert.equal(s[0].soort, 'mens');
    assert.ok(s.slice(1).every((x) => x.soort === 'computer' && x.niveau === k));
    assert.equal(new Set(s.map((x) => x.avatar)).size, s.length);
    assert.equal(new Set(s.map((x) => x.naam)).size, s.length);
    assert.deepEqual(s.map((x) => x.kleur), s.map((_, i) => i));
    assert.deepEqual(isAlleen(s), { tegen, niveau: k });
  }
  assert.equal(tafelAlleen({ naam: 'Vos', avatar: 'uil', tegen: 1, niveau: 'student' }, DIEREN)[1].naam, 'Vos 2');
  assert.deepEqual(tegenstanders(DIEREN, 'uil', 2, 7).map(([k]) => k), ['eend', 'vos']);
});

test('andere tafels tellen niet als alleen spelen', () => {
  const m = { soort: 'mens' }; const c = (niveau, over) => ({ soort: 'computer', niveau, over });
  assert.equal(isAlleen([m, m]), null);
  assert.equal(isAlleen([m, m, c('student')]), null);
  assert.equal(isAlleen([m, c('student'), c('docent')]), null);
  assert.equal(isAlleen([m, c('docent', true)]), null);
  assert.equal(isAlleen([{ soort: 'ver' }, c('docent')]), null);
  assert.equal(isAlleen([m, c('docent'), c('docent'), c('docent'), c('docent')]), null);
});

test('de stand telt per niveau en per aantal tegenstanders', () => {
  const a = { tegen: 2, niveau: 'docent' };
  let s = telUitslag({}, a, { gewonnen: false, punten: 61 });
  s = telUitslag(s, a, { gewonnen: true, punten: 74 });
  s = telUitslag(s, a, { gewonnen: true, punten: 70 });
  assert.deepEqual(standVan(s, a), { gespeeld: 3, gewonnen: 2, beste: 74 });
  assert.deepEqual(standVan(s, { tegen: 1, niveau: 'docent' }), { gespeeld: 0, gewonnen: 0, beste: 0 });
  assert.equal(eindzin(a, { gewonnen: true, punten: 80 }, standVan(s, a)), 'Niveau Docent, tegen 2 computers. Je beste score tot nu, eerst was dat 74. Volgende stap: Professor.');
  assert.equal(eindzin({ tegen: 1, niveau: 'professor' }, { gewonnen: true, punten: 80 }, standVan(s, { tegen: 1, niveau: 'professor' })), 'Niveau Professor, tegen 1 computer.');
});

for (const { k } of NIVEAUS) {
  test(`${k}: tegen 1, 2 en 3 computers speelt elke partij tot het einde`, () => {
    for (const tegen of TEGEN) for (let seed = 1; seed <= 6; seed++) {
      const spelers = tafelAlleen({ naam: 'Noor', avatar: 'uil', tegen, niveau: k }, DIEREN, seed);
      const T = speelUit(new Tafel(R, { seed: seed * 101 + tegen, spelers: spelers.map((x) => ({ ...x, niveau: x.niveau || 'docent' })) }));
      assert.equal(T.s.fase, 'einde');
      controleer(R, T.s);
    }
  });
}

test('elk niveau is sterker dan het vorige', () => {
  const duel = (hoog, laag, aantal) => {
    let w = 0;
    for (let seed = 1; seed <= aantal; seed++) {
      const T = speelUit(new Tafel(R, { seed, spelers: [{ naam: 'A', soort: 'computer', niveau: hoog }, { naam: 'B', soort: 'computer', niveau: laag }] }));
      const uit = winnaars(T.s.eind); if (uit.includes(0)) w += 1 / uit.length;
    }
    return w / aantal;
  };
  assert.ok(duel('docent', 'student', 40) > 0.75);
  assert.ok(duel('professor', 'docent', 40) > 0.65);
});
