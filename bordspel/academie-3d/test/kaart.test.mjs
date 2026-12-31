// De grote kaart toont een korte kracht, zoals op een kaart van Wingspan. Ze zegt hetzelfde als de volledige kracht, in minder
// woorden: wat vanzelf spreekt of wat het spel zelf afhandelt, staat er niet bij.
import test from 'node:test';
import assert from 'node:assert/strict';
import { maakAcademie } from '../src/data/set.js';
import { korteNaam } from '../src/data/namen.js';
import { KRACHTNAMEN, krachtDelen, krachtKort, platteTekst } from '../src/data/tekst.js';

const R = maakAcademie();
const tekens = (z) => new Set([...z.matchAll(/\{(\w+)\}/g)].map((m) => m[1]));
const getallen = (z) => z.replace(/\{\w+\}/g, ' ').match(/\d+/g) ?? [];
const woorden = (z) => platteTekst(z).split(/\s+/).filter(Boolean).length;
const van = (id) => { const k = R.kaarten.find((x) => x.id === id); return krachtKort(k.kracht, korteNaam(k)); };

test('elke denker heeft een korte kracht met dezelfde tekens en getallen als de volledige', () => {
  for (const k of R.kaarten) {
    const naam = korteNaam(k); const kort = krachtKort(k.kracht, naam); const vol = krachtDelen(k.kracht).tekst;
    assert.ok(kort, k.naam);
    assert.deepEqual([...tekens(kort)].sort(), [...tekens(vol)].sort(), `${k.naam}: andere tekens in "${kort}"`);
    for (const x of getallen(kort)) assert.ok(getallen(vol).includes(x), `${k.naam}: getal ${x} staat niet in de volledige kracht`);
    // Een naam telt als 'deze denker': zo is 'Thomas van Aquino' niet langer dan wat hij vervangt.
    assert.ok(woorden(kort.replaceAll(naam, 'deze denker')) <= woorden(vol), `${k.naam}: de korte kracht is langer dan de volledige`);
  }
});

test('de korte kracht is kort en zegt gewoon wat er gebeurt', () => {
  for (const k of R.kaarten) {
    const naam = korteNaam(k); const kort = krachtKort(k.kracht, naam);
    assert.ok(woorden(kort.replaceAll(naam, 'deze denker')) <= 22, `${k.naam}: ${kort}`);
    assert.ok(kort.split(/(?<=[.?!])\s+/).length <= 3, `${k.naam}: meer dan drie zinnen`);
    assert.doesNotMatch(kort, /Anders |Doe je dat|deze denker|dan volgt/, `${k.naam}: ${kort}`);
    assert.ok(!KRACHTNAMEN.some((n) => kort.startsWith(`${n}:`)), `${k.naam}: de naam van de kracht hoort er niet voor`);
    assert.match(kort, /[.?]$/, kort);
  }
});

test('voorbeelden van de korte kracht', () => {
  assert.equal(van(7), 'Draai de bovenste {kaart} om. Geboren na 428 v.Chr.? Schuif ze onder Plato.'); // navolging
  assert.equal(van(68), 'Draai de bovenste {kaart} om. Geboren voor 1902? Schuif ze onder Popper.'); // kritiek
  assert.equal(van(35), 'Gooi de stenen die naast de Bibliotheek liggen. Valt er {M}? Bewaar 1 {M} op Pascal.'); // out of the box denken
  assert.equal(van(29), 'Schuif 1 {kaart} uit je hand onder Montaigne en pak 1 {O} of {I} uit de voorraad.'); // citeren
  assert.equal(van(63), 'Kiest een andere speler {r2}? Trek 1 {kaart}.'); // tijdgeest
  assert.equal(van(1), 'Je mag meteen nog een denker aanstellen in {r0}, tegen de gewone kosten.'); // bij aanstelling
  assert.equal(van(15), 'Leg 1 {boek} op Marcus Aurelius.'); // einde van de ronde
  assert.equal(van(43), '2 punten per denker in je kortste rij.'); // einde van het spel
  assert.equal(van(6), 'Haal 1 {boek} weg bij een andere denker en pak 2 ideeën naar keuze uit de voorraad.');
  assert.equal(van(118), 'Bewaar 1 {M} uit de voorraad op Hildegard.');
});
