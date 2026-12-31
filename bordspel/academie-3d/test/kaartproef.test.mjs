// De proef met de grote kaart: zes denkers, elk met twee korte vragen. Zonder keuze in het adres verandert er niets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { maakAcademie } from '../src/data/set.js';
import { metTeksten } from '../src/data/teksten.js';
import { korteNaam } from '../src/data/namen.js';
import { CITAATVRAGEN, proef, proefVan } from '../src/data/kaartproef.js';

const R = metTeksten(maakAcademie());

test('de proef gaat over zes denkers met een citaat en een vraag', () => {
  const zes = R.kaarten.filter((k) => CITAATVRAGEN[k.id]);
  assert.deepEqual(zes.map(korteNaam).sort(), ['Arendt', 'Aristoteles', 'Heraclitus', 'Kant', 'Pascal', 'Plato']);
  for (const k of zes) { assert.ok(k.citaat && k.vraag && k.aanloop); assert.equal(CITAATVRAGEN[k.id].length, 2); for (const v of CITAATVRAGEN[k.id]) assert.ok(v.endsWith('?') && v.split(' ').length <= 14, v); }
});

test('zonder ?kaart in het adres blijft elke kaart zoals ze is', () => {
  assert.equal(proef.versie, null); assert.ok(R.kaarten.every((k) => proefVan(k) === null));
  proef.versie = 'A'; assert.equal(R.kaarten.filter((k) => proefVan(k) === 'A').length, 6); proef.versie = null;
});
