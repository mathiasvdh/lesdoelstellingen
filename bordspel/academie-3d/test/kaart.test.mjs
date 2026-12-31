// De grote kaart toont een korte kracht, zoals op een kaart van Wingspan: wat vanzelf spreekt of wat het spel zelf afhandelt, staat
// er niet bij. Of de korte tekst nog zegt wat de kracht doet, kan enkel een lezer beoordelen. Daarom ligt de tekst van alle 170
// denkers vast in korte-krachten.json: die lijst is naast de motor gelegd en nagelezen. Verandert er een woord, dan faalt de test
// tot iemand de nieuwe tekst naleest en de lijst bijwerkt. De andere tests vangen wat een machine kan zien.
import test from 'node:test';
import assert from 'node:assert/strict';
import { maakAcademie } from '../src/data/set.js';
import { korteNaam } from '../src/data/namen.js';
import { readFileSync } from 'node:fs';
import { metTeksten } from '../src/data/teksten.js';
import { KRACHTNAMEN, krachtDelen, krachtKort, krachtOpKaart, platteTekst } from '../src/data/tekst.js';

const R = maakAcademie();
const VAST = JSON.parse(readFileSync(new URL('./korte-krachten.json', import.meta.url), 'utf8'));
const tekens = (z) => new Set([...z.matchAll(/\{(\w+)\}/g)].map((m) => m[1]));
const getallen = (z) => z.replace(/\{\w+\}/g, ' ').match(/\d+/g) ?? [];
const woorden = (z) => platteTekst(z).split(/\s+/).filter(Boolean).length;
const van = (id) => { const k = R.kaarten.find((x) => x.id === id); return krachtKort(k.kracht, korteNaam(k)); };

test('de korte kracht van elke denker is de nagelezen tekst', () => {
  assert.deepEqual(Object.keys(VAST).map(Number), R.kaarten.map((k) => k.id));
  for (const k of R.kaarten) {
    const { naam, tekst } = krachtOpKaart(k.kracht, korteNaam(k));
    assert.equal(`${naam ? `${naam}: ` : ''}${tekst}`, VAST[k.id], `${k.naam}: de korte kracht is veranderd. Lees ze na naast de motor en werk test/korte-krachten.json bij.`);
  }
});

test('elke denker heeft een korte kracht met dezelfde tekens als de volledige, zonder nieuwe getallen', () => {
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
    assert.ok(woorden(kort.replaceAll(naam, 'deze denker')) <= 23, `${k.naam}: ${kort}`);
    assert.ok(kort.split(/(?<=[.?!])\s+/).length <= 3, `${k.naam}: meer dan drie zinnen`);
    assert.doesNotMatch(kort, /Anders |Doe je dat|deze denker|dan volgt/, `${k.naam}: ${kort}`);
    assert.ok(!KRACHTNAMEN.some((n) => kort.startsWith(`${n}:`)), `${k.naam}: de naam van de kracht hoort er niet voor`);
    assert.match(kort, /[.?]$/, kort);
  }
});

test('voorbeelden van de korte kracht', () => {
  assert.equal(van(7), 'Draai de bovenste {kaart} om. Geboren na 428 v.Chr.? Schuif ze onder Plato.'); // navolging
  assert.equal(van(68), 'Draai de bovenste {kaart} om. Geboren voor 1902? Schuif ze onder Popper.'); // kritiek
  assert.equal(van(35), 'Gooi de stenen die naast de Bibliotheek liggen. Valt er een {M}? Bewaar 1 {M} uit de voorraad op Pascal.'); // out of the box denken
  assert.equal(van(29), 'Schuif 1 {kaart} uit je hand onder Montaigne en pak 1 {O} of {I} uit de voorraad.'); // citeren
  assert.equal(van(63), 'Kiest een andere speler {r2}? Trek 1 {kaart}.'); // tijdgeest
  assert.equal(van(1), 'Je mag meteen nog een denker aanstellen in {r0}, tegen de gewone kosten.'); // bij aanstelling
  assert.equal(van(15), 'Leg 1 {boek} op Marcus Aurelius.'); // einde van de ronde
  assert.equal(van(43), '2 punten per denker in je kortste rij.'); // einde van het spel
  assert.equal(van(6), 'Haal 1 {boek} weg bij een andere denker en pak 2 ideeën naar keuze uit de voorraad.');
  assert.equal(van(118), 'Bewaar 1 {M} uit de voorraad op Hildegard.');
  assert.equal(van(27), 'Staat Erasmus achteraan in de rij? Je mag de kaart gratis naar een andere rij verplaatsen.'); // een keuze, geen plicht
  assert.equal(van(45), 'Elke speler legt 1 {boek} op een {tN} denker. Jij legt er nog 1 op een andere {tN} denker.');
  assert.equal(van(25), 'Pakt een andere speler een {L} met {r0}? Bewaar 1 {L} uit de voorraad op Ockham.');
});

// De uitleg bij een teken (info.js) kijkt naar de klassen van de kaart (kaart.js). Krijgt een vak een andere naam, dan kiest een tik
// in de startkeuze de kaart niet meer. Dat gebeurde toen het vak van de kracht een andere opbouw kreeg.
test('de klassen waar de uitleg en de opmaak naar kijken, staan op de kaart', () => {
  const lees = (p) => readFileSync(new URL(`../src/ui/${p}`, import.meta.url), 'utf8');
  const kaart = lees('kaart.js'); const info = lees('info.js'); const stijl = lees('stijl.css');
  assert.match(info, /matches\('\.kies-kaart'\)\) return !!t\.closest\('\.gk-kracht'\)/);
  for (const klas of ['gk-kracht', 'kr-kop', 'kort', 'ref', 'gk-filo', 'filo-vraag']) {
    assert.match(kaart, new RegExp(`[.']${klas}\\b`), `kaart.js maakt geen .${klas}`);
    assert.match(stijl, new RegExp(`\\.${klas}\\b`), `stijl.css kent .${klas} niet`);
  }
  for (const oud of ['gk-idee', 'vraag-op-kaart', 'krachtvoorop', 'kaartproef']) for (const [naam, tekst] of [['kaart.js', kaart], ['info.js', info], ['stijl.css', stijl]]) assert.ok(!tekst.includes(oud), `${naam} verwijst nog naar ${oud}`);
});

// Twee levenswerken verwijzen naar de naam van een kracht: Kroniekschrijver naar Citeer, Vrij Onderzoek naar Out of the box denken,
// Kritiek en Navolging. Een denker die daarvoor meetelt, toont die naam vet voor zijn kracht. Bij Schopenhauer, die van de stapel
// citeert, begint de volledige regel niet met Citeer: daar zet krachtOpKaart de naam ervoor.
test('wie meetelt voor Kroniekschrijver of Vrij Onderzoek, toont de naam van die kracht op de kaart', () => {
  const werk = (naam) => R.bonussen.find((b) => b.naam === naam);
  for (const [w, namen] of [['Kroniekschrijver', ['Citeer']], ['Vrij Onderzoek', ['Out of the box denken', 'Kritiek', 'Navolging']]]) {
    const b = werk(w); assert.ok(b, w); let n = 0;
    for (const k of R.kaarten) {
      const { naam } = krachtOpKaart(k.kracht, korteNaam(k));
      assert.equal(b.kaart(k), namen.includes(naam), `${k.naam}: op de kaart staat ${naam}, en ${w} telt ${b.kaart(k) ? 'wel' : 'niet'} mee`);
      n += b.kaart(k);
    }
    assert.ok(n >= 20, `${w}: ${n} denkers`);
  }
  const schopenhauer = R.kaarten.find((k) => k.id === 49);
  assert.deepEqual(krachtOpKaart(schopenhauer.kracht, 'Schopenhauer'), { naam: 'Citeer', tekst: 'geef 1 {I} af en schuif 2 {kaart} van de stapel onder Schopenhauer.' });
});

// Een eigen krachttekst uit de Excel komt op de kaart zoals hij geschreven is: met de naam van de kracht ervoor als hij daarmee
// begint, zonder dat een eigennaam een kleine letter krijgt, en met de naam van de denker waar 'deze denker' staat.
test('een eigen krachttekst uit de Excel staat goed op de kaart', () => {
  const eigen = (id, kracht) => { const S = metTeksten(R, { denkers: { [id]: { kracht } } }); const k = S.kaarten.find((x) => x.id === id); return krachtOpKaart(k.kracht, korteNaam(k)); };
  assert.deepEqual(eigen(7, 'Navolging: Plato draait de bovenste {kaart} om. Later geboren? Schuif ze onder deze denker.'), { naam: 'Navolging', tekst: 'Plato draait de bovenste {kaart} om. Later geboren? Schuif ze onder Plato.' });
  assert.deepEqual(eigen(7, 'Navolging: draai een {kaart} om.'), { naam: 'Navolging', tekst: 'draai een {kaart} om.' });
  assert.deepEqual(eigen(4, 'Gooi alles opnieuw.'), { naam: null, tekst: 'Gooi alles opnieuw.' });
  assert.deepEqual(eigen(49, 'Geef 1 {I} af en citeer 2 {kaart}.'), { naam: null, tekst: 'Geef 1 {I} af en citeer 2 {kaart}.' });
});
