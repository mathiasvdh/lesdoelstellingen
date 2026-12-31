// De proef met de grote kaart: zes denkers, elk met twee korte vragen. Zonder keuze in het adres verandert er niets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { maakAcademie } from '../src/data/set.js';
import { korteNaam } from '../src/data/namen.js';
import { AANLOOP, CITAATVRAGEN, aanloopVan, proef, proefVan } from '../src/data/kaartproef.js';
import { KLEUR, krachtLevert, krachtTekst } from '../src/data/tekst.js';
import { WAARD } from '../src/data/uitleg.js';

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

// De uitleg op de proefkaart zegt wat de Spelregels zeggen. Die volgen de regels van Wingspan: zie ../voorstellen-kaart/README.md.
test('de proefkaart zegt wanneer de kracht werkt, met de zin uit de spelregels', () => {
  for (const [kl, x] of Object.entries(KLEUR)) {
    const eerste = x.uitleg.split(/(?<=\.)\s+/)[0]; assert.match(eerste, /^(Werkt|Levert) /, kl); assert.ok(eerste.split(' ').length <= 16, eerste);
  }
  assert.ok(KLEUR.bruin.uitleg.includes('de rij van deze denker')); // staat de rij vast, dan zet de kaart daar de naam van de rij
});

test('de proefkaart zegt wat een kaart onder een denker en een bewaard idee waard zijn', () => {
  for (const t of Object.values(WAARD)) { assert.ok(t.includes('1 punt waard'), t); assert.ok(t.split(/(?<=[.?!])\s+/).every((z) => z.split(' ').length <= 10), t); }
  const van = (id) => krachtLevert(R.kaarten.find((k) => k.id === id).kracht);
  assert.deepEqual(van(7), ['onder']); assert.deepEqual(van(35), ['bewaard']); for (const id of [4, 8, 43, 63]) assert.deepEqual(van(id), []);
  // Voor alle 170: de zin staat er juist dan als de tekst van de kracht het over schuiven of bewaren heeft.
  for (const k of R.kaarten.filter((x) => x.kracht)) {
    const tekst = krachtTekst(k.kracht); const l = krachtLevert(k.kracht);
    assert.equal(l.includes('onder'), /onder deze denker/.test(tekst), `${k.naam}: ${tekst}`); assert.equal(l.includes('bewaard'), /bewa(ar|ren)\b/i.test(tekst), `${k.naam}: ${tekst}`);
  }
});
