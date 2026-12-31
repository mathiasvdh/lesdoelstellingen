// De proef met de grote kaart: zes denkers, elk met twee korte vragen. Zonder keuze in het adres verandert er niets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { maakAcademie } from '../src/data/set.js';
import { korteNaam } from '../src/data/namen.js';
import { AANLOOP, CITAATVRAGEN, aanloopVan, proef, proefVan } from '../src/data/kaartproef.js';

const R = maakAcademie();

test('de proef gaat over zes denkers met een citaat en een vraag', () => {
  const zes = R.kaarten.filter((k) => CITAATVRAGEN[k.id]);
  assert.deepEqual(zes.map(korteNaam).sort(), ['Arendt', 'Aristoteles', 'Heraclitus', 'Kant', 'Pascal', 'Plato']);
  for (const k of zes) { assert.ok(k.citaat && k.vraag && k.aanloop); assert.equal(CITAATVRAGEN[k.id].length, 2); for (const v of CITAATVRAGEN[k.id]) assert.ok(v.endsWith('?') && v.split(' ').length <= 14, v); }
});

test('de zin bij de kracht is kort en gewoon, zonder slagzin', () => {
  assert.deepEqual(Object.keys(AANLOOP).sort(), Object.keys(CITAATVRAGEN).sort());
  for (const [id, t] of Object.entries(AANLOOP)) {
    const zinnen = t.split(/(?<=[.?!])\s+/); assert.ok(zinnen.length <= 2, t); for (const z of zinnen) assert.ok(z.split(' ').length <= 16, z);
    assert.doesNotMatch(t, /Dus:|!|\u2014|\u2013/, t); assert.ok(t.includes(korteNaam(R.kaarten.find((k) => k.id === +id))), t);
  }
});

test('zonder ?kaart in het adres blijft elke kaart zoals ze is', () => {
  assert.equal(proef.versie, null); assert.ok(R.kaarten.every((k) => proefVan(k) === null)); assert.ok(R.kaarten.every((k) => aanloopVan(k) === k.aanloop));
  proef.versie = 'A'; assert.equal(R.kaarten.filter((k) => proefVan(k) === 'A').length, 6); proef.versie = null;
});
