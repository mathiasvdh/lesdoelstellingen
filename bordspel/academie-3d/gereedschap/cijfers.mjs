// Gedeelde gegevens voor de documenten en het verslag: de twee kaartensets, de metingen uit
// sim/uitslagen en de vergelijking van alle mechanieken. Zo staat overal hetzelfde cijfer.
import { existsSync, readFileSync } from 'node:fs';
import { maakAcademie } from '../src/data/set.js';
import { metTeksten } from '../src/data/teksten.js';
import { RIJNAAM, TRADNAAM } from '../src/data/tekst.js';
import { maakWingspan } from '../sim/wingspan/set.mjs';

export const A = metTeksten(maakAcademie());
export const W = maakWingspan();

const UIT = process.env.UITSLAGEN ? new URL(`file://${process.env.UITSLAGEN}/`) : new URL('../sim/uitslagen/', import.meta.url);
const lees = (naam) => JSON.parse(readFileSync(new URL(naam, UIT), 'utf8'));
const regels = (naam) => (existsSync(new URL(naam, UIT)) ? readFileSync(new URL(naam, UIT), 'utf8').trim().split('\n').map((x) => JSON.parse(x)) : []);

// Per aantal spelers: { w: Wingspan, a: De Academie }, telkens met dezelfde computerspelers.
export const METING = Object.fromEntries([2, 3, 4, 5].map((n) => { const [w, a] = lees(`denker-${n}.json`); return [n, { w, a }]; }));
export const ZOEKER = existsSync(new URL('zoeker-2.json', UIT)) ? (([w, a]) => ({ w, a }))(lees('zoeker-2.json')) : null;
export const NIVEAUS = regels('niveaus.jsonl');
export const VOORRAAD = regels('voorraad.jsonl');
export const AUTOMAAT = existsSync(new URL('automaat.json', UIT)) ? lees('automaat.json') : [];
const oud = (naam) => JSON.parse(readFileSync(new URL(`../sim/oud/uitslag/${naam}.json`, import.meta.url), 'utf8'));
// zoeker: evenveel pogingen als in de andere twee spellen. veel: met 120 pogingen per zet.
export const OUD = { zoeker: oud('zoeker-2'), veel: oud('zoeker-2-k120'), vuist: { 2: oud('vuistregel-2'), 3: oud('vuistregel-3'), 4: oud('vuistregel-4') } };

export const nl = (x, d = 1) => (x === null || x === undefined || Number.isNaN(x) ? '' : Number(x).toLocaleString('nl-BE', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: Math.abs(x) >= 10000 }).replace('-', '\u2212'));
export const plus = (x, d = 1) => (Number(x.toFixed(d)) > 0 ? `+${nl(x, d)}` : nl(Number(x.toFixed(d)) === 0 ? 0 : x, d));
export const gem = (a) => a.reduce((x, y) => x + y, 0) / a.length;
export const tel = (R, f) => { const h = {}; for (const k of R.kaarten) for (const v of [f(k)].flat()) h[v] = (h[v] || 0) + 1; return h; };

export const KLEUREN = ['bruin', 'wit', 'roze', 'blauw', 'geel'];
export const KLEURWOORD = { bruin: 'bruin', wit: 'wit', roze: 'roze', blauw: 'groenblauw', geel: 'geel', geen: 'geen kracht' };
export const RIJSOORT = [['0', 'enkel Lezen'], ['1', 'enkel Schrijven'], ['2', 'enkel Spreken'], ['01', 'Lezen en Schrijven'], ['02', 'Lezen en Spreken'], ['12', 'Schrijven en Spreken'], ['012', 'alle drie']];
export { RIJNAAM, TRADNAAM };

// Alle mechanieken naast elkaar. ok: hoe dicht de oude app bij Wingspan stond (ja, deels, nee).
// eigen: de nieuwe versie wijkt hier bewust af van Wingspan.
export const MECHANIEKEN = [
  ['Verloop', [
    { m: 'Rondes en beurten', w: '4 rondes met 8, 7, 6 en 5 beurten', o: 'hetzelfde', ok: 'ja', n: 'hetzelfde' },
    { m: 'Startspeler', w: 'schuift elke ronde door', o: 'speler 1 begon elke ronde', ok: 'nee', n: 'het toeval kiest de eerste, daarna schuift het door' },
    { m: 'Begin', w: '5 vogels en 5 voedsel, samen 5 houden; 1 van 2 bonuskaarten', o: 'hetzelfde', ok: 'ja', n: 'hetzelfde, met denkers, ideeën en levenswerken' },
    { m: 'Kaart spelen', w: 'voedsel betalen; 2 andere tellen als 1 ontbrekend', o: 'hetzelfde, maar de app koos welke ideeën en boeken weggingen', ok: 'deels', n: 'hetzelfde, de speler kiest' },
    { m: 'Eieren per plaats', w: '0, 1, 1, 2 en 2', o: 'hetzelfde, met boeken', ok: 'ja', n: 'hetzelfde, met boeken' },
  ]],
  ['Rijen en bronnen', [
    { m: 'Opbrengst van de rijen', w: 'voedsel 1 1 2 2 3 3, eieren 2 2 3 3 4 4, kaarten 1 1 2 2 3 3', o: 'de app volgde Wingspan, de spelregels zeiden iets anders', ok: 'deels', n: 'hetzelfde, in het spel en in de spelregels' },
    { m: 'Ruilen in een rij', w: 'bij 1, 3 en 5 vogels', o: 'enkel in het solospel, bij 3 en 5', ok: 'deels', n: 'bij 1, 3 en 5 denkers' },
    { m: 'Voederhuisje', w: 'een genomen dobbelsteen blijft weg tot het leeg is', o: 'een gepakte steen werd meteen opnieuw gegooid', ok: 'nee', n: 'hetzelfde als Wingspan' },
    { m: 'Zesde zijde van de steen', w: 'twee soorten voedsel, kies er een', o: 'joker, maar in het solospel telde je keuze niet', ok: 'deels', n: 'Wilde Idee: telt als elk idee', eigen: true },
    { m: 'Opnieuw gooien', w: 'mag als alle stenen gelijk zijn', o: 'kon niet, er lagen altijd vijf stenen', ok: 'nee', n: 'hetzelfde als Wingspan' },
    { m: 'Open kaarten', w: '3, aangevuld na je beurt, vervangen na elke ronde', o: 'meteen aangevuld, vervangen na elke ronde', ok: 'deels', n: 'hetzelfde als Wingspan' },
  ]],
  ['Krachten', [
    { m: 'Krachten doen wat er staat', w: 'ja', o: '64 van de 170 deden precies wat er stond, 26 deden nooit iets', ok: 'nee', n: 'alle krachten: tekst en werking komen uit dezelfde gegevens' },
    { m: 'Bruin: bij elke rij-actie', w: 'van rechts naar links, je mag weigeren', o: 'van rechts naar links', ok: 'ja', n: 'van rechts naar links; weigeren mag bij een kracht die iets kost of ook een ander helpt' },
    { m: 'Wit: bij het spelen', w: 'een keer', o: '6 van de 32 klopten volledig', ok: 'deels', n: 'hetzelfde als Wingspan' },
    { m: 'Roze: tijdens de beurt van een ander', w: 'een keer tussen twee beurten', o: '1 van de 9 deed iets', ok: 'nee', n: 'hetzelfde als Wingspan, met de naam Tijdgeest' },
    { m: 'Einde van de ronde en van het spel', w: 'enkel in de uitbreidingen', o: '14 groenblauwe en 9 gele krachten', ok: 'nee', n: '8 groenblauwe en 8 gele krachten', eigen: true },
    { m: 'Voedsel bewaren op een kaart', w: '1 punt per stuk', o: 'de app kon het, maar geen enkele kaart gebruikte het', ok: 'nee', n: 'ideeën bewaren, 1 punt per stuk' },
    { m: 'Kaarten onder een vogel', w: 'uit de hand of van de stapel', o: 'altijd de bovenste van de stapel', ok: 'deels', n: 'citeren, uit de hand of van de stapel' },
    { m: 'Jagen op vleugelwijdte', w: 'bovenste kaart omdraaien: kleiner dan de grens?', o: 'bestond niet', ok: 'nee', n: 'Navolging en Kritiek: later of vroeger geboren dan de grens?', eigen: true },
    { m: 'Jagen met dobbelstenen', w: 'gooi de stenen buiten het voederhuisje', o: 'bestond niet', ok: 'nee', n: 'Out of the box denken: gooi de stenen buiten de Bibliotheek' },
    { m: 'Kracht herhalen', w: 'op 3 vogels', o: 'bestond niet', ok: 'nee', n: 'op 4 denkers' },
    { m: 'Tweede kaart spelen', w: 'op 10 vogels', o: 'bestond niet', ok: 'nee', n: '' },
    { m: 'Krachten voor alle spelers', w: 'op 14 vogels', o: 'stond op 3 kaarten, de app deed er niets mee', ok: 'nee', n: '' },
  ]],
  ['Doelen en punten', [
    { m: 'Nestsoorten', w: 'kom, holte, grond, platform en ster', o: 'tradities, met eclectisch als ster', ok: 'ja', n: 'hetzelfde: vier tradities, eclectisch telt overal mee' },
    { m: 'Doel per ronde', w: 'vergelijken met de anderen, van 4 punten in ronde 1 tot 7 in ronde 4', o: 'het aantal zelf waren de punten, zonder vergelijken', ok: 'nee', n: 'denkrichtingen, geteld zoals in Wingspan' },
    { m: 'Bonuskaarten', w: '26, elk een keer, met trappen of punten per stuk', o: '14, met een vaste bonus; twee spelers konden dezelfde hebben', ok: 'deels', n: '26 levenswerken, elk een keer, met trappen of punten per stuk' },
    { m: 'Overgebleven voedsel', w: 'enkel bij gelijke stand', o: '1 punt volgens de documenten, 0 in de app', ok: 'deels', n: 'enkel bij gelijke stand' },
    { m: 'Alleen spelen', w: 'Automa met eigen kaarten', o: 'Automaat in de spelregels, in de app geen tegenstander', ok: 'deels', n: 'Automaat aan tafel; op de computer 1, 2 of 3 computerspelers op drie niveaus', eigen: true },
    { m: 'Kaarten', w: '170 verschillende vogels', o: '170 kaarten, Quine twee keer', ok: 'deels', n: '170 verschillende denkers' },
  ]],
];
const zoek = (m) => MECHANIEKEN.flatMap((g) => g[1]).find((x) => x.m === m);
const metOp = (R, f) => R.kaarten.filter((k) => k.kracht && k.kracht.op && k.kracht.op.some(f)).length;
zoek('Tweede kaart spelen').n = `op ${metOp(A, (o) => o.o === 'speel')} denkers`;
zoek('Krachten voor alle spelers').n = `op ${metOp(A, (o) => ['allen', 'minste', 'elkBib', 'verdeel'].includes(o.o))} denkers`;

// Controle: de getallen in de tabel hierboven moeten kloppen met de sets.
const eis = (naam, is, moet) => { if (is !== moet) throw new Error(`${naam}: ${is} in plaats van ${moet}`); };
eis('herhalen Wingspan', metOp(W, (o) => o.o === 'herhaal'), 3);
eis('herhalen Academie', metOp(A, (o) => o.o === 'herhaal'), 4);
eis('tweede vogel', metOp(W, (o) => o.o === 'speel'), 10);
eis('groenblauw', tel(A, (k) => k.kracht?.kl).blauw, 8);
eis('geel', tel(A, (k) => k.kracht?.kl).geel, 8);
export const ALLEN = { w: metOp(W, (o) => ['allen', 'minste', 'elkBib', 'verdeel'].includes(o.o)), a: metOp(A, (o) => ['allen', 'minste', 'elkBib', 'verdeel'].includes(o.o)) };
zoek('Krachten voor alle spelers').w = `op ${ALLEN.w} vogels`;

// Het testprotocol uit de balansanalyse, met de gemeten waarden (4 spelers waar het protocol dat vraagt).
export function protocol() {
  const m4 = METING[4]; const cheap = (R) => R.kaarten.filter((k) => k.kostTot <= 1).length;
  const rij = (test, vraag, doel, a, w, gehaald) => ({ test, vraag, doel, a, w, gehaald });
  const stijl = (u) => Object.entries(u.stijl).filter(([k]) => k !== 'twee rijen');
  const laagst = (u) => stijl(u).sort((x, y) => x[1].wint - y[1].wint)[0];
  return [
    rij('A', 'Denkers die 0 of 1 idee kosten', 'minstens 35 tot 40', `${cheap(A)}`, `${cheap(W)}`, cheap(A) >= 35),
    rij('A', 'Spelers met minstens 1 zo\u2019n kaart bij het begin', 'elke speler', `${nl(m4.a.begin.minstensEen)}%`, `${nl(m4.w.begin.minstensEen)}%`, m4.a.begin.minstensEen >= 100),
    rij('A', 'Eerste denker in de eerste 3 beurten', 'zoveel mogelijk', `${nl(m4.a.begin.binnenDrie)}%`, `${nl(m4.w.begin.binnenDrie)}%`, null),
    rij('B', 'Bruine krachten per beurt in ronde 3', '2 of meer', nl(m4.a.bruinPerBeurt[2], 2), nl(m4.w.bruinPerBeurt[2], 2), m4.a.bruinPerBeurt[2] >= 2),
    rij('C', 'Gemiddelde eindscore', '75 tot 95', nl(m4.a.score.gemiddeld), nl(m4.w.score.gemiddeld), m4.a.score.gemiddeld >= 75 && m4.a.score.gemiddeld <= 95),
    rij('C', 'Standaardafwijking', 'minder dan 20', nl(m4.a.score.sd), nl(m4.w.score.sd), m4.a.score.sd < 20),
    rij('C', 'Verschil tussen de eerste en de laatste', 'minder dan 30', nl(m4.a.eersteLaatste), nl(m4.w.eersteLaatste), m4.a.eersteLaatste < 30),
    rij('D', 'Roze krachten per spel met 4', '15 tot 20', nl(m4.a.rozePerPartij), nl(m4.w.rozePerPartij), m4.a.rozePerPartij >= 15 && m4.a.rozePerPartij <= 20),
    rij('E', 'Zwakste bouwstijl wint toch', 'minstens 20%', `${nl(laagst(m4.a)[1].wint)}% (${laagst(m4.a)[0]})`, `${nl(laagst(m4.w)[1].wint)}% (${laagst(m4.w)[0]})`, laagst(m4.a)[1].wint >= 20),
  ];
}
