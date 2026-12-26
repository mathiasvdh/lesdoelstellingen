// Citaten, vragen en aanlopen op de grote kaart: volledig, kort genoeg en in overeenstemming met de spelgegevens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leefjaren, stad } from '../src/data/namen.js';
import { maakAcademie } from '../src/data/set.js';

const CITATEN = JSON.parse(readFileSync(new URL('../src/data/citaten.json', import.meta.url), 'utf8'));
const R = maakAcademie(); const kaart = new Map(R.kaarten.map((k) => [k.id, k]));
export const VELDEN = ['nr', 'naam', 'jaren', 'plaats', 'citaat', 'vraag', 'aanloop', 'bron', 'soort', 'herkomst'];

test('elke denker heeft een citaat, een vraag, een aanloop en een bron', () => {
  assert.deepEqual(CITATEN.map((x) => x.nr), R.kaarten.map((k) => k.id));
  for (const x of CITATEN) {
    assert.deepEqual(Object.keys(x), VELDEN);
    for (const v of VELDEN.slice(1)) assert.ok(typeof x[v] === 'string' && x[v] && x[v] === x[v].trim(), `${x.naam}: ${v}`);
    const k = kaart.get(x.nr);
    assert.equal(k.naam, x.naam);
    for (const v of ['citaat', 'vraag', 'aanloop', 'bron', 'soort']) assert.equal(k[v], x[v]);
  }
});

test('een citaat telt minder dan 15 woorden en de tekens « en » staan er niet in', () => {
  for (const x of CITATEN) { assert.ok(x.citaat.split(/\s+/).length < 15, x.naam); assert.doesNotMatch(x.citaat, /[«»]/); }
  assert.deepEqual([...new Set(CITATEN.map((x) => x.soort))].sort(), ['letterlijk', 'naar de denker (vrij of ingekort)', 'over de denker', 'toegeschreven']);
});

test('jaren en stad op de kaart zijn die uit het gegevensbestand', () => {
  for (const x of CITATEN) { const k = kaart.get(x.nr); assert.equal(leefjaren(k), x.jaren); assert.equal(stad(k.plaats), x.plaats); }
});

test('de herkomst van de Nederlandse tekst blijft in het gegevensbestand: een speler of lezer ziet ze nergens', () => {
  for (const k of R.kaarten) assert.ok(!('herkomst' in k), k.naam);
  const herkomst = [...new Set(CITATEN.map((x) => x.herkomst))]; assert.ok(herkomst.includes('eigen vertaling'));
  for (const p of ['app/index.html', 'playtest/handleiding-leerlingen.html', 'denkers.md', 'spelregels.md']) {
    const t = readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
    for (const h of herkomst) assert.ok(!t.includes(h), `${p}: ${h}`);
  }
});
