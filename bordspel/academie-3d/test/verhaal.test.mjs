// De zinnen in het spelverloop: wie citeert, volgt of bekritiseert wie, en waar gebeurt dat?
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Motor, nieuwSpel } from '../src/engine/motor.js';
import { maakAcademie } from '../src/data/set.js';
import { platteTekst } from '../src/data/tekst.js';
import { korteNaam } from '../src/data/namen.js';
import { pasToe, schermAf, zichtVan } from '../src/spel/zicht.js';
import { vertel, wieCiteert } from '../src/spel/verhaal.js';
import { willekeurigeOpzet } from './hulp.mjs';
import { rng } from '../sim/metrieken.mjs';

const R = maakAcademie();
const [LEZEN, SCHRIJVEN, SPREKEN] = [0, 1, 2];
const WAAR = ['in de marge van een boek', 'in een nieuw boek', 'in een toespraak'];
const nr = (naam) => { const i = R.kaarten.findIndex((k) => korteNaam(k) === naam); assert.ok(i >= 0, naam); return i; };
// De zin bij gebeurtenis e van een denker die als enige op het bord ligt, in rij r.
const zin = (denker, r, e) => vertel(R, { sp: [{ naam: 'Noor', rijen: [0, 1, 2].map((x) => (x === r ? [{ c: nr(denker) }] : [])) }] }, { p: 0, r, i: 0, ...e });
const citeer = (denker, r, kaart, van = 'hand') => zin(denker, r, { e: 'citeer', c: nr(kaart), van });
const toets = (denker, r, kaart, lukt) => zin(denker, r, { e: 'toets', c: nr(kaart), lukt });
const worp = (denker, r, stenen, lukt) => zin(denker, r, { e: 'worp', worp: stenen, soort: 3, lukt });

test('de later geboren denker citeert, ook als dat de kaart is die onder de andere schuift', () => {
  assert.equal(citeer('Averroes', LEZEN, 'Aristoteles'), 'Averroes citeert Aristoteles in de marge van een boek.');
  assert.equal(citeer('Averroes', LEZEN, 'Descartes'), 'Descartes citeert Averroes in de marge van een boek.');
  assert.equal(citeer('Hegel', SCHRIJVEN, 'Spinoza'), 'Hegel citeert Spinoza in een nieuw boek.');
  assert.equal(citeer('Hegel', SCHRIJVEN, 'Kierkegaard'), 'Kierkegaard citeert Hegel in een nieuw boek.');
  assert.equal(citeer('Cicero', SPREKEN, 'Plato'), 'Cicero citeert Plato in een toespraak.');
  assert.equal(citeer('Cicero', SPREKEN, 'Nietzsche'), 'Nietzsche citeert Cicero in een toespraak.');
  // Van de stapel gaat het net zo. In hetzelfde jaar geboren: dan citeert de denker op het bord.
  assert.equal(citeer('Schopenhauer', SCHRIJVEN, 'Wittgenstein', 'stapel'), 'Wittgenstein citeert Schopenhauer in een nieuw boek.');
  assert.equal(citeer('Ricœur', SCHRIJVEN, 'Camus'), 'Ricœur citeert Camus in een nieuw boek.');
});

test('kritiek geef je op wie vroeger geboren is', () => {
  assert.equal(toets('De Beauvoir', SPREKEN, 'Rousseau', true), 'De Beauvoir geeft kritiek op Rousseau in een toespraak.');
  assert.equal(toets('Marx', SCHRIJVEN, 'Hegel', true), 'Marx geeft kritiek op Hegel in een nieuw boek.');
  assert.equal(toets('Popper', LEZEN, 'Plato', true), 'Popper geeft kritiek op Plato in de marge van een boek.');
  assert.equal(toets('Popper', LEZEN, 'Fanon', false), 'Popper wil kritiek geven in de marge van een boek, maar Fanon is later geboren.');
  assert.equal(toets('Marx', SCHRIJVEN, 'Fanon', false), 'Marx wil kritiek geven in een nieuw boek, maar Fanon is later geboren.');
  assert.equal(toets('De Beauvoir', SPREKEN, 'Quine', false), 'De Beauvoir wil kritiek geven in een toespraak, maar Quine is in hetzelfde jaar geboren.');
});

test('navolging krijg je van wie later geboren is', () => {
  assert.equal(toets('Descartes', LEZEN, 'Spinoza', true), 'Spinoza volgt Descartes na in de marge van een boek.');
  assert.equal(toets('Plato', SCHRIJVEN, 'Aristoteles', true), 'Aristoteles volgt Plato na in een nieuw boek.');
  assert.equal(toets('Plato', SPREKEN, 'Plotinus', true), 'Plotinus volgt Plato na in een toespraak.');
  assert.equal(toets('Descartes', LEZEN, 'Montaigne', false), 'Descartes zoekt navolging in de marge van een boek, maar Montaigne is vroeger geboren.');
  assert.equal(toets('Plato', SCHRIJVEN, 'Thales', false), 'Plato zoekt navolging in een nieuw boek, maar Thales is vroeger geboren.');
  assert.equal(toets('Plato', SPREKEN, 'Socrates', false), 'Plato zoekt navolging in een toespraak, maar Socrates is vroeger geboren.');
});

test('lukt een kritiek of een navolging, dan komt er geen tweede zin over het citaat', () => {
  assert.equal(citeer('De Beauvoir', SCHRIJVEN, 'Rousseau', 'toets'), '');
});

test('bij out of the box denken staat wie het doet, waar, en welke stenen er vallen', () => {
  assert.equal(worp('Peirce', LEZEN, [3], true), 'Peirce denkt out of the box in de marge van een boek, op zoek naar {L}: {L}. Gevonden.');
  assert.equal(worp('Francis Bacon', SCHRIJVEN, [0, 5], true), 'Francis Bacon denkt out of the box in een nieuw boek, op zoek naar {L}: {W} {idee}. Gevonden.');
  assert.equal(worp('Hypatia', SPREKEN, [0, 4], false), 'Hypatia denkt out of the box in een toespraak, op zoek naar {L}: {W} {M}. Niets gevonden.');
  assert.equal(worp('Hypatia', SPREKEN, [], false), 'Hypatia wil out of the box denken in een toespraak, maar alle stenen liggen in de Bibliotheek.');
});

test('in hele partijen klopt elke zin met de rij, de geboortejaren en de uitkomst', () => {
  const tel = {};
  for (let seed = 1; seed <= 120; seed++) {
    const r = rng(seed * 53); const s = nieuwSpel(R, { n: 3, seed: seed + 900 }); const ev = []; const M = new Motor(R, s, ev);
    for (let p = 0; p < 3; p++) M.doeOpzet(p, willekeurigeOpzet(M, p, r));
    while (s.fase === 'spel') {
      const z = zichtVan(s, 0); ev.length = 0; M.doe(Math.floor(r() * s.dec.opt.length));
      for (const e of ev) {
        if (['citeer', 'toets', 'worp'].includes(e.e)) {
          const x = vertel(R, z, schermAf(e, 0)); const a = R.kaarten[z.sp[e.p].rijen[e.r][e.i].c]; const c = R.kaarten[e.c];
          const soort = e.van === 'toets' ? 'na de toets' : `${e.e}${e.lukt === undefined ? '' : e.lukt ? ' lukt' : ' lukt niet'}`; tel[soort] = (tel[soort] || 0) + 1;
          if (e.van === 'toets') assert.equal(x, '');
          else {
            assert.ok(x.includes(` ${WAAR[e.r]}`) && WAAR.filter((w) => x.includes(w)).length === 1, x);
            assert.ok(x.includes(korteNaam(a)) && !/undefined|null/.test(x) && !/[{}]/.test(platteTekst(x)), x);
            assert.equal(/, maar |Niets gevonden/.test(x), e.lukt === false, x);
          }
          if (e.e === 'toets') {
            const later = c.maat > a.maat; assert.ok(x.includes(korteNaam(c)), x);
            if (e.lukt) assert.ok(x.startsWith(later ? `${korteNaam(c)} volgt ${korteNaam(a)} na ` : `${korteNaam(a)} geeft kritiek op ${korteNaam(c)} `), x);
          } else if (x && e.e === 'citeer') {
            const [laat, vroeg] = wieCiteert(a, c); assert.ok(laat.maat >= vroeg.maat && x.startsWith(`${korteNaam(laat)} citeert ${korteNaam(vroeg)} `), x);
          }
        }
        pasToe(z, schermAf(e, 0));
      }
    }
  }
  for (const k of ['citeer', 'na de toets', 'toets lukt', 'toets lukt niet', 'worp lukt', 'worp lukt niet']) assert.ok(tel[k] > 20, `${k}: ${tel[k]}`);
});
