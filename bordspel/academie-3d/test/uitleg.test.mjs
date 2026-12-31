// De uitleg over het scherm, de tekens en de krachten: kort genoeg, volledig, en over kaarten die het echt zo doen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { maakAcademie } from '../src/data/set.js';
import { krachtPicto, krachtTekst } from '../src/data/tekst.js';
import { REGELS } from '../src/data/regels.js';
import { LES, ONDERDEEL, RIJDEEL, RONDLEIDING, SYMBOLEN, TEKEN } from '../src/data/uitleg.js';

const R = maakAcademie(); // de basisteksten: een andere naam in de Excel mag deze tests niet laten falen
const zinnen = (t) => t.split(/(?<=[.!?])\s+/).filter(Boolean);
const woorden = (z) => z.replace(/\{\w+\}/g, 'teken').split(/\s+/).length;
const uitgewerkt = (x) => (typeof x === 'function' ? [x(false), x(true)] : x ? [x] : []);
const tekensIn = (t) => [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((k) => !/^d\d+$/.test(k)); // {d4} is een denker, zie metNamen

test('elk teken heeft een naam en hoogstens twee korte zinnen', () => {
  for (const [k, x] of Object.entries(TEKEN)) {
    assert.ok(x.naam && x.tekst, k);
    assert.ok(zinnen(x.tekst).length <= 2, `${k}: meer dan twee zinnen`);
    for (const z of zinnen(x.tekst)) assert.ok(woorden(z) <= 25, `${k}: ${woorden(z)} woorden in een zin`);
  }
});

test('elk teken op een kaart, in een kracht en in een tekst heeft uitleg', () => {
  const nodig = new Set();
  for (const k of R.kaarten) if (k.kracht) { nodig.add(k.kracht.kl); for (const d of krachtPicto(k.kracht)) if (d.k) nodig.add(['punt', 'zegel'].includes(d.k) ? `kracht${d.k}` : d.k); for (const t of tekensIn(krachtTekst(k.kracht))) nodig.add(t); }
  for (const x of [...R.bonussen, ...R.doelen]) for (const t of tekensIn(x.tekst)) nodig.add(t);
  for (const t of tekensIn(JSON.stringify(REGELS))) nodig.add(t);
  for (const x of [...Object.values(TEKEN), ...Object.values(LES), ...RONDLEIDING]) for (const t of [x.tekst, x.meer].flatMap(uitgewerkt).flatMap(tekensIn)) nodig.add(t);
  assert.deepEqual([...nodig].filter((k) => !TEKEN[k]), []);
  assert.deepEqual(SYMBOLEN.flatMap(([, t]) => t).filter((k) => !TEKEN[k]), []);
});

test('elk onderdeel van het scherm heeft hoogstens twee korte zinnen en staat in de rondleiding', () => {
  for (const [k, x] of [...Object.entries(ONDERDEEL), ...RIJDEEL.map((x, i) => [`rij${i}`, x])]) {
    assert.ok(x.kop && x.icoon && x.bij.length, k);
    for (const t of uitgewerkt(x.tekst)) assert.ok(zinnen(t).length <= 2, `${k}: meer dan twee zinnen`);
    for (const t of x.tekens ?? []) assert.ok(TEKEN[t], `${k}: teken ${t} bestaat niet`);
  }
  assert.deepEqual(RONDLEIDING.slice(1).map((x) => x.kop).sort(), Object.values(ONDERDEEL).map((x) => x.kop).sort());
});

test('wie iets uitlegt, bestaat en doet het zelf', () => {
  const kleur = (kl) => (x) => x.kl === kl; const doet = (f) => (x) => x.op.some(f);
  const past = {
    bruin: kleur('bruin'), wit: kleur('wit'), roze: kleur('roze'), blauw: kleur('blauw'), geel: kleur('geel'),
    stenen: doet((o) => o.o === 'hergooi'), kaarten: doet((o) => o.o === 'trek'), boeken: doet((o) => o.o === 'boek'), bewaren: doet((o) => o.o === 'bewaar'),
    navolging: doet((o) => o.o === 'jaag' && o.na !== undefined), kritiek: doet((o) => o.o === 'jaag' && o.voor !== undefined), citeren: doet((o) => o.o === 'citeerHand'), onderzoek: doet((o) => o.o === 'gooi'),
  };
  assert.deepEqual(Object.keys(LES).sort(), Object.keys(past).sort());
  for (const [k, x] of Object.entries(LES)) {
    const denker = R.kaarten.find((y) => y.id === x.wie);
    assert.ok(denker, `${k}: denker ${x.wie} bestaat niet`);
    assert.ok(zinnen(x.tekst).length <= 3, `${k}: meer dan drie zinnen`);
    assert.ok(x.tekst.includes(`{d${x.wie}}`), `${k}: ${denker.naam} staat niet in de tekst`);
    assert.ok(past[k](denker.kracht), `${k}: ${denker.naam} doet dit niet`);
  }
});
