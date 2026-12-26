// Regelset van De Academie: 170 denkers, 26 levenswerken, 16 denkrichtingen op 8 tegels.
import { maakSet } from '../engine/motor.js';
import CITATEN from './citaten.json' with { type: 'json' };
import { DENKERS } from './denkers.js';
import { SPELWAARDEN } from './spelwaarden.js';
import { IDEE, RIJ, TRAD, leesKracht } from './krachten.js';

// Per denker een citaat, een vraag en een aanloop bij de kracht, met de bron en het soort citaat. In het bestand staat ook
// de herkomst van de Nederlandse tekst. Die is enkel voor wie de citaten nakijkt en gaat niet mee naar het spel.
const BIJ = new Map(CITATEN.map(({ nr, citaat, vraag, aanloop, bron, soort }) => [nr, { citaat, vraag, aanloop, bron, soort }]));

export function leesDenkers() {
  const spel = new Map(SPELWAARDEN.trim().split('\n').map((l) => l.split('|')).map((x) => [x[0], x]));
  return DENKERS.trim().split('\n').map((regel) => {
    const [id, naam, geb, ovl, ca, plaats, werk, werkjaar, begrip, kernidee, uitleg, kenmerk, meester, stroming] = regel.split('|');
    const g = spel.get(id);
    if (!g) throw new Error(`Geen spelwaarden voor ${naam}`);
    if (!BIJ.has(Number(id))) throw new Error(`Geen citaat voor ${naam}`);
    const [, trad, rijen, kosten, vp, cap, code, waarom] = g;
    const kost = [0, 0, 0, 0, 0];
    let wild = 0;
    const of = kosten.includes('/');
    if (kosten !== '-') {
      for (const c of kosten) {
        if (c === '/') continue;
        if (c === '?') wild++;
        else {
          const i = IDEE.indexOf(c);
          if (i < 0) throw new Error(`Onbekende kosten bij ${naam}`);
          kost[i]++;
        }
      }
    }
    const jaar = Number(geb);
    return {
      id: Number(id), naam, vp: Number(vp), cap: Number(cap), trad: TRAD.indexOf(trad), maat: jaar,
      rijen: [...rijen].map((c) => RIJ.indexOf(c)), kost, wild, of, kracht: leesKracht(code, jaar), code, waarom,
      geboren: jaar, overleden: ovl === '' ? null : Number(ovl), ca, plaats, werk, werkjaar, begrip, kernidee, uitleg,
      kenmerk: kenmerk ? kenmerk.split(' ') : [], meester: meester ? Number(meester) : null, stroming, ...BIJ.get(Number(id)),
    };
  });
}

const heeft = (c) => (k) => k.kenmerk.includes(c);
const kost = (i) => (k) => k.kost[i] > 0;
const enkel = (r) => (k) => k.rijen.length === 1 && k.rijen[0] === r;
const traditie = (t) => (k) => k.trad === t || k.trad === 4;
const eerste = (k) => (k.kracht ? k.kracht.op[0] : {});
const citeert = (k) => {
  const o = eerste(k);
  return o.o === 'citeerHand' || (o.dan ? o.dan.some((x) => x.o === 'citeerStapel') : false);
};
const onderzoekt = (k) => ['jaag', 'gooi'].includes(eerste(k).o);
const alle = (q) => q.rijen[0].concat(q.rijen[1], q.rijen[2]);

// trap: [aantal, punten]. per: punten per denker die meetelt.
// Verander de volgorde en de namen hier niet zomaar: de Excel met kaartteksten telt op de volgorde, de prenten hangen aan de naam.
export const LEVENSWERKEN = [
  { naam: 'Diep Denken', tekst: 'Denkers uit de {tC} traditie', kaart: traditie(0), trap: [[4, 4], [6, 7]], beeld: 'tC' },
  { naam: 'De Empirist', tekst: 'Denkers uit de {tE} traditie', kaart: traditie(1), trap: [[4, 4], [6, 7]], beeld: 'tE' },
  { naam: 'De Dialecticus', tekst: 'Denkers uit de {tD} traditie', kaart: traditie(2), trap: [[4, 4], [6, 7]], beeld: 'tD' },
  { naam: 'De Moralist', tekst: 'Denkers uit de {tN} traditie', kaart: traditie(3), trap: [[4, 4], [6, 7]], beeld: 'tN' },
  { naam: 'Meester-Lezer', tekst: 'Denkers die enkel in {r0} kunnen staan', kaart: enkel(0), trap: [[3, 4], [5, 8]], beeld: 'r0' },
  { naam: 'Meester-Schrijver', tekst: 'Denkers die enkel in {r1} kunnen staan', kaart: enkel(1), trap: [[3, 4], [5, 8]], beeld: 'r1' },
  { naam: 'Redenaar', tekst: 'Denkers die enkel in {r2} kunnen staan', kaart: enkel(2), trap: [[3, 3], [5, 7]], beeld: 'r2' },
  { naam: 'De Rechtvaardige', tekst: 'Denkers met {W} in hun kosten', kaart: kost(0), trap: [[5, 3], [8, 7]], beeld: 'W' },
  { naam: 'De Waarnemer', tekst: 'Denkers met {O} in hun kosten', kaart: kost(1), trap: [[4, 3], [6, 6]], beeld: 'O' },
  { naam: 'Ken Jezelf', tekst: 'Denkers met {I} in hun kosten', kaart: kost(2), trap: [[5, 3], [7, 6]], beeld: 'I' },
  { naam: 'De Logicus', tekst: 'Denkers met {L} in hun kosten', kaart: kost(3), trap: [[4, 3], [6, 6]], beeld: 'L' },
  { naam: 'De Metafysicus', tekst: 'Denkers met {M} in hun kosten', kaart: kost(4), trap: [[4, 3], [6, 6]], beeld: 'M' },
  { naam: 'De Stem van het Volk', tekst: 'Denkers met minder dan 4 punten', kaart: (k) => k.vp < 4, trap: [[5, 3], [7, 6]], beeld: 'punt' },
  { naam: 'Kroniekschrijver', tekst: 'Denkers met Citeer in hun kracht', kaart: citeert, per: 2, beeld: 'citaat' },
  { naam: 'Vrij Onderzoek', tekst: 'Denkers met Out of the box denken, Kritiek of Navolging als kracht', kaart: onderzoekt, per: 2, beeld: 'onderzoek' },
  { naam: 'De Boekenplank', tekst: 'Denkers met minstens 4 {boek}', tel: (q) => alle(q).filter((x) => x.e >= 4).length, per: 1, beeld: 'boek' },
  { naam: 'Bibliothecaris', tekst: 'Denkers met minstens 1 {boek}', tel: (q) => alle(q).filter((x) => x.e > 0).length, trap: [[7, 3], [9, 6]], beeld: 'boek' },
  { naam: 'Universeel Genie', tekst: 'Denkers in je kortste rij', tel: (q) => Math.min(q.rijen[0].length, q.rijen[1].length, q.rijen[2].length), per: 2, beeld: 'rijen' },
  { naam: 'De Verzamelaar', tekst: 'Kaarten in je hand op het einde', tel: (q) => q.hand.length, trap: [[5, 4], [8, 7]], hand: 1, beeld: 'kaart' },
  { naam: 'De Stad der Vrouwen', tekst: 'Vrouwen in je academie', kaart: heeft('v'), per: 2, beeld: 'v' },
  { naam: 'Wereldburger', tekst: 'Denkers geboren buiten Europa, de VS en Canada', kaart: heeft('u'), trap: [[2, 3], [4, 8]], beeld: 'u' },
  { naam: 'Dichters en Denkers', tekst: 'Denkers die ook literair werk schreven', kaart: heeft('l'), trap: [[2, 3], [4, 7]], beeld: 'l' },
  { naam: 'Verboden Denkers', tekst: 'Denkers die vervolgd werden om politiek, geloof of afkomst', kaart: heeft('b'), trap: [[4, 3], [6, 6]], beeld: 'b' },
  { naam: 'De Natuurfilosoof', tekst: 'Denkers die ook wiskundige, natuurwetenschapper of arts waren', kaart: heeft('w'), trap: [[2, 3], [4, 7]], beeld: 'w' },
  { naam: 'De Klassieken', tekst: 'Denkers geboren voor 1600', kaart: (k) => k.maat < 1600, trap: [[4, 3], [6, 6]], beeld: 'oud' },
  { naam: 'Tijdgenoten', tekst: 'Denkers geboren in 1900 of later', kaart: (k) => k.maat >= 1900, trap: [[4, 3], [6, 6]], beeld: 'nieuw' },
];

// Denkrichtingen: twee per tegel (voorkant en achterkant).
export const DOELEN = [
  { naam: 'De Leeskring', tekst: 'Denkers in {r0}', tel: 'rij', x: 0 },
  { naam: 'De Leeszaal', tekst: '{boek} in {r0}', tel: 'boekenRij', x: 0 },
  { naam: 'De Schrijftafel', tekst: 'Denkers in {r1}', tel: 'rij', x: 1 },
  { naam: 'Het Oeuvre', tekst: '{boek} in {r1}', tel: 'boekenRij', x: 1 },
  { naam: 'Het Grote Debat', tekst: 'Denkers in {r2}', tel: 'rij', x: 2 },
  { naam: 'Het Gedrukte Woord', tekst: '{boek} in {r2}', tel: 'boekenRij', x: 2 },
  { naam: 'Diepe Gedachten', tekst: '{boek} op {tC} denkers', tel: 'boekenTrad', x: 0 },
  { naam: 'De Contemplatieve Traditie', tekst: '{tC} denkers met minstens 1 {boek}', tel: 'tradBoek', x: 0 },
  { naam: 'Het Laboratorium', tekst: '{boek} op {tE} denkers', tel: 'boekenTrad', x: 1 },
  { naam: 'De Analytische School', tekst: '{tE} denkers met minstens 1 {boek}', tel: 'tradBoek', x: 1 },
  { naam: 'Het Twistgesprek', tekst: '{boek} op {tD} denkers', tel: 'boekenTrad', x: 2 },
  { naam: 'Kritische Massa', tekst: '{tD} denkers met minstens 1 {boek}', tel: 'tradBoek', x: 2 },
  { naam: 'Het Wetboek', tekst: '{boek} op {tN} denkers', tel: 'boekenTrad', x: 3 },
  { naam: 'De Ethische School', tekst: '{tN} denkers met minstens 1 {boek}', tel: 'tradBoek', x: 3 },
  { naam: 'De Brede Academie', tekst: 'Reeksen van 1 {boek} in {r0}, {r1} en {r2}', tel: 'sets' },
  { naam: 'De Polymath', tekst: 'Denkers in heel je academie', tel: 'totaal' },
];
export const TEGELS = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [2 * i, 2 * i + 1]);

// De prent van een levenswerk of een doel hangt aan de sleutel. Zo mag de naam op de kaart veranderen.
const metSleutel = (x) => ({ ...x, sleutel: x.naam });

// De set met de basisteksten. Voor de teksten die spelers zien: metTeksten(maakAcademie()), zie teksten.js.
export function maakAcademie(opties = {}) {
  return maakSet({
    naam: 'academie',
    kaarten: leesDenkers(),
    bonussen: LEVENSWERKEN.map(metSleutel),
    doelen: DOELEN.map(metSleutel),
    tegels: TEGELS,
    // Vijf ideeën en een joker (de Wilde Idee).
    zijden: [[0], [1], [2], [3], [4], [0, 1, 2, 3, 4]],
    ...opties,
  });
}
