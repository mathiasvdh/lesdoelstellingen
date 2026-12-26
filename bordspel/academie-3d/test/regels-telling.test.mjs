// Regeltests voor het tellen: einde van de ronde, doelen, einde van het spel, bonuskaarten en levenswerken.
//
// Alles wordt nagerekend met een eigen teller (eigenTelling, eigen doeltellers, verdeel, besten). Die leest enkel
// de bronbestanden en de toestand, en gebruikt geen enkele telfunctie van de motor.
//
//   node --test test/regels-telling.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  Motor, nieuwSpel, telDoel, verdeelDoelpunten, telBonus, bonusPunten, geelPunten, eindscore, tussenstand, winnaars,
} from '../src/engine/motor.js';
import { maakAcademie, leesDenkers } from '../src/data/set.js';
import { leesKracht } from '../src/data/krachten.js';
import { DENKERS } from '../src/data/denkers.js';
import { SPELWAARDEN } from '../src/data/spelwaarden.js';
import { krachtTekst } from '../src/data/tekst.js';
import { maakWingspan } from '../sim/wingspan/set.mjs';
import { rng } from '../sim/metrieken.mjs';
import { willekeurigeOpzet } from './hulp.mjs';

const som = (xs) => xs.reduce((a, b) => a + b, 0);
const bord = (q) => q.rijen.flat();
const boeken = (xs) => som(xs.map((x) => x.e));
const reeks = (n) => Array.from({ length: n }, (_, i) => i);

// ---------------------------------------------------------------------------
// Eigen kaartentabellen, rechtstreeks uit de bronbestanden.
// nest: 0-3 (nestsoort of traditie), 'ster' (telt als elke soort) of 'geen'.

function leesVogels() {
  const tekst = fs.readFileSync(new URL('../../wingspan_data.csv', import.meta.url), 'utf8');
  const rijen = [[]];
  for (const [, quote, los, eind] of tekst.matchAll(/(?:"([^"]*(?:""[^"]*)*)"|([^",\r\n]*))(,|\r?\n|$)/g)) {
    rijen.at(-1).push(quote === undefined ? los : quote.replaceAll('""', '"'));
    if (eind !== ',') rijen.push([]);
  }
  const kop = rijen.shift();
  return rijen.filter((r) => r.length === kop.length)
    .map((r) => Object.fromEntries(kop.map((k, i) => [k, r[i]])))
    .filter((v) => v.Expansion === 'originalcore');
}

function vogelTabel(R) {
  const bron = new Map(leesVogels().map((v) => [Number(v.id), v]));
  return R.kaarten.map(({ id }) => {
    const v = bron.get(id);
    const kruis = (k) => v[k].toUpperCase() === 'X';
    const NEST = { cavity: 0, ground: 1, platform: 2, bowl: 3, wild: 'ster', none: 'geen' };
    return {
      naam: v['Common name'], vp: Number(v['Victory points']), cap: Number(v['Egg capacity']),
      nest: NEST[v['Nest type'].toLowerCase()],
      thuis: ['Forest', 'Grassland', 'Wetland'].filter(kruis).join('+'),
      eet: Object.fromEntries(['Invertebrate', 'Seed', 'Fish', 'Fruit', 'Rodent', 'Wild (food)'].map((k) => [k, Number(v[k])])),
      span: Number(v.Wingspan), tekst: v['Power text'], kruis,
    };
  });
}

function denkerTabel(R) {
  const veld = (blok) => new Map(blok.trim().split('\n').map((l) => l.split('|')).map((v) => [Number(v[0]), v]));
  const feiten = veld(DENKERS);
  const waarden = veld(SPELWAARDEN);
  return R.kaarten.map(({ id }) => {
    const f = feiten.get(id);
    const [, trad, rijen, kosten, punten, cap, code] = waarden.get(id);
    return {
      naam: f[1], jaar: Number(f[2]), plaats: f[5], kenmerk: f[11].split(' '),
      nest: trad === 'X' ? 'ster' : 'CEDN'.indexOf(trad), rijen, kosten, vp: Number(punten), cap: Number(cap), code,
    };
  });
}

// ---------------------------------------------------------------------------
// Eigen doeltellers: de tekst van de tegel bepaalt wat er geteld wordt.

// De acht officiële tegels van het basisspel (voorkant, achterkant).
const TEGELS_WINGSPAN = [
  ['[bird] in [forest]', '[egg] in [forest]'],
  ['[bird] in [grassland]', '[egg] in [grassland]'],
  ['[bird] in [wetland]', '[egg] in [wetland]'],
  ['[cavity] [bird] with [egg]', '[egg] in [cavity]'],
  ['[ground] [bird] with [egg]', '[egg] in [ground]'],
  ['[platform] [bird] with [egg]', '[egg] in [platform]'],
  ['[bowl] [bird] with [egg]', '[egg] in [bowl]'],
  ['sets of [egg][egg][egg] in [wetland][grassland][forest]', 'total [bird]'],
];
const HABITAT = ['forest', 'grassland', 'wetland'];
const NESTSOORT = ['cavity', 'ground', 'platform', 'bowl'];
// De set van Wingspan heeft geen teksten op de doelen: hier de officiële tekst bij elke beschrijving {tel, x}.
const officieleTekst = ({ tel, x }) => ({
  rij: `[bird] in [${HABITAT[x]}]`,
  boekenRij: `[egg] in [${HABITAT[x]}]`,
  tradBoek: `[${NESTSOORT[x]}] [bird] with [egg]`,
  boekenTrad: `[egg] in [${NESTSOORT[x]}]`,
  sets: TEGELS_WINGSPAN[7][0],
  totaal: TEGELS_WINGSPAN[7][1],
})[tel];

function doelTeller(K, tekst) {
  const RIJ = ['[forest]|{r0}', '[grassland]|{r1}', '[wetland]|{r2}'];
  const NEST = ['[cavity]|{tC}', '[ground]|{tE}', '[platform]|{tD}', '[bowl]|{tN}'];
  const welk = (lijst) => lijst.findIndex((w) => w.split('|').some((y) => tekst.includes(y)));
  if (/^sets of|^Reeksen van/.test(tekst)) return (q) => Math.min(...q.rijen.map(boeken));
  if (/^total \[bird\]$|^Denkers in heel je academie$/.test(tekst)) return (q) => bord(q).length;
  const nest = welk(NEST);
  if (nest >= 0) {
    const mee = (q) => bord(q).filter((x) => K[x.c].nest === nest || K[x.c].nest === 'ster');
    if (/\[bird\] with \[egg\]$|denkers met minstens 1 \{boek\}$/.test(tekst)) return (q) => mee(q).filter((x) => x.e > 0).length;
    if (/^\[egg\] in|^\{boek\} op/.test(tekst)) return (q) => boeken(mee(q));
  }
  const r = welk(RIJ);
  if (/^\[bird\] in|^Denkers in/.test(tekst)) return (q) => q.rijen[r].length;
  if (/^\[egg\] in|^\{boek\} in/.test(tekst)) return (q) => boeken(q.rijen[r]);
  throw new Error(`Doel niet begrepen: ${tekst}`);
}

// ---------------------------------------------------------------------------
// Eigen bonustellers

// '2-3: 3, 4+: 7' of '2 per kaart' -> punten bij een aantal
function opschrift(t) {
  const per = t.match(/^(\d+) per kaart$/);
  if (per) return (n) => n * Number(per[1]);
  const trap = t.split(', ').map((x) => x.match(/^(\d+)(-(\d+)|\+)?: (\d+)$/))
    .map(([, van, plus, tot, pt]) => [Number(van), plus === '+' ? Infinity : Number(tot ?? van), Number(pt)]);
  return (n) => (trap.find(([van, tot]) => n >= van && n <= tot) ?? [0, 0, 0])[2];
}

// Woorden die op de kaart zelf staan. Drie namen bevatten zo'n woord enkel toevallig (burroWING, tRUMPeter, barRED).
const bevat = (lijst) => (v) => {
  const naam = v.naam.toLowerCase().replace('bellied', 'belly').replace(/burrowing|trumpeter|barred/, '');
  return lijst.split(' ').some((w) => naam.includes(w));
};
const LICHAAM = 'beak belly bill breast cap chin collar crest crown eye face head neck rump shoulder tail throat wing';
const AARDE = 'american atlantic baltimore california canada carolina chihuahua eastern inca mississippi mountain northern prairie sandhill savannah western';
const KLEUR = 'ash black blue bronze brown cerulean chestnut ferruginous gold gray green indigo lazuli purple red rose roseate ruby ruddy rufous snowy violet white yellow';
const nestIs = (n) => (v) => v.nest === n || v.nest === 'ster';
const eet = (w) => (v) => v.eet[w] > 0;

// De 26 bonuskaarten van de eerste editie: opschrift en voorwaarde per vogel, of een telling op het bord.
const BONUSKAARTEN = {
  Anatomist: ['2-3: 3, 4+: 7', bevat(LICHAAM)],
  'Backyard Birder': ['5-6: 3, 7+: 6', (v) => v.vp < 4],
  'Bird Counter': ['2 per kaart', (v) => /tuck (a|1) \[card\] from your hand|to tuck 2 \[card\] from the deck/i.test(v.tekst)],
  'Bird Feeder': ['5-7: 3, 8+: 7', eet('Seed')],
  'Breeding Manager': ['1 per kaart', null, (q) => bord(q).filter((x) => x.e >= 4).length],
  Cartographer: ['2-3: 3, 4+: 7', bevat(AARDE)],
  Ecologist: ['2 per kaart', null, (q) => Math.min(q.rijen[0].length, q.rijen[1].length, q.rijen[2].length)],
  'Enclosure Builder': ['4-5: 4, 6+: 7', nestIs(1)],
  Falconer: ['2 per kaart', (v) => /^(Look at a \[card\] from the deck|Roll all dice not in birdfeeder)/.test(v.tekst)],
  'Fishery Manager': ['2-3: 3, 4+: 8', eet('Fish')],
  'Food Web Expert': ['2 per kaart', (v) => v.eet.Invertebrate > 0 && som(Object.values(v.eet)) === v.eet.Invertebrate],
  Forester: ['3-4: 4, 5: 8', (v) => v.thuis === 'Forest'],
  Historian: ['2 per kaart', (v) => /'s /.test(v.naam)],
  'Large Bird Specialist': ['4-5: 3, 6+: 6', (v) => v.span > 65],
  'Nest Box Builder': ['4-5: 4, 6+: 7', nestIs(0)],
  'Omnivore Specialist': ['2 per kaart', eet('Wild (food)')],
  Oologist: ['7-8: 3, 9+: 6', null, (q) => bord(q).filter((x) => x.e >= 1).length],
  'Passerine Specialist': ['4-5: 3, 6+: 6', (v) => v.span <= 30],
  Photographer: ['4-5: 3, 6+: 6', bevat(KLEUR)],
  'Platform Builder': ['4-5: 4, 6+: 7', nestIs(2)],
  'Prairie Manager': ['2-3: 3, 4+: 8', (v) => v.thuis === 'Grassland'],
  Rodentologist: ['2 per kaart', eet('Rodent')],
  'Visionary Leader': ['5-7: 4, 8+: 7', null, (q) => q.hand.length],
  Viticulturalist: ['2-3: 3, 4+: 7', eet('Fruit')],
  'Wetland Scientist': ['3-4: 3, 5: 7', (v) => v.thuis === 'Wetland'],
  'Wildlife Gardener': ['4-5: 4, 6+: 7', nestIs(3)],
};

const LANDEN_BUITEN = /Turkije|Egypte|Algerije|Marokko|Tunesië|Ghana|China|Zuid-Korea|India|Irak|Iran|Kazachstan|Oezbekistan|Jeruzalem|Martinique|Australië/;
const VROUWEN = new Set(['Hypatia', 'Mary Wollstonecraft', 'Simone de Beauvoir', 'Hannah Arendt', 'Simone Weil', 'Martha Nussbaum',
  'Iris Murdoch', 'Philippa Foot', 'Elizabeth Anscombe', 'Rosa Luxemburg', 'Harriet Taylor Mill', 'Hildegard van Bingen',
  'Christine de Pizan', 'Anne Conway', 'Olympe de Gouges', 'Harriet Martineau', 'bell hooks', 'Gayatri Chakravorty Spivak',
  'Luce Irigaray', 'Julia Kristeva', 'Donna Haraway', 'Susanne K. Langer', 'Edith Stein']);

// De 26 levenswerken: wat er op de kaart moet staan en de voorwaarde per denker, of een telling op het bord.
const LEVENSWERK = {
  'Diep Denken': [/^Denkers uit de \{tC\} traditie$/, nestIs(0)],
  'De Empirist': [/^Denkers uit de \{tE\} traditie$/, nestIs(1)],
  'De Dialecticus': [/^Denkers uit de \{tD\} traditie$/, nestIs(2)],
  'De Moralist': [/^Denkers uit de \{tN\} traditie$/, nestIs(3)],
  'Meester-Lezer': [/enkel in \{r0\}/, (d) => d.rijen === 'L'],
  'Meester-Schrijver': [/enkel in \{r1\}/, (d) => d.rijen === 'S'],
  Redenaar: [/enkel in \{r2\}/, (d) => d.rijen === 'P'],
  'De Rechtvaardige': [/\{W\} in hun kosten/, (d) => d.kosten.includes('W')],
  'De Waarnemer': [/\{O\} in hun kosten/, (d) => d.kosten.includes('O')],
  'Ken Jezelf': [/\{I\} in hun kosten/, (d) => d.kosten.includes('I')],
  'De Logicus': [/\{L\} in hun kosten/, (d) => d.kosten.includes('L')],
  'De Metafysicus': [/\{M\} in hun kosten/, (d) => d.kosten.includes('M')],
  'De Stem van het Volk': [/minder dan 4 punten/, (d) => d.vp < 4],
  Kroniekschrijver: [/cit(eer|er)/i, (d) => /citeer>|>stapel/.test(d.code)],
  'Vrij Onderzoek': [/Out of the box denken, Kritiek of Navolging/, (d) => /\b(onderzoek|kritiek|navolging)\b/.test(d.code)],
  'De Boekenplank': [/minstens 4 \{boek\}/, null, (q) => bord(q).filter((x) => x.e >= 4).length],
  Bibliothecaris: [/minstens 1 \{boek\}/, null, (q) => bord(q).filter((x) => x.e >= 1).length],
  'Universeel Genie': [/kortste rij/, null, (q) => q.rijen.map((r) => r.length).sort()[0]],
  'De Verzamelaar': [/in je hand/, null, (q) => q.hand.length],
  'De Stad der Vrouwen': [/^Vrouwen/, (d) => VROUWEN.has(d.naam)],
  Wereldburger: [/buiten Europa, de VS en Canada/, (d) => LANDEN_BUITEN.test(d.plaats)],
  'Dichters en Denkers': [/literair/, (d) => d.kenmerk.includes('l')],
  'Verboden Denkers': [/vervolgd werden om politiek, geloof of afkomst/, (d) => d.kenmerk.includes('b')],
  'De Natuurfilosoof': [/wiskundige, natuurwetenschapper of arts/, (d) => d.kenmerk.includes('w')],
  'De Klassieken': [/voor 1600/, (d) => d.jaar < 1600],
  Tijdgenoten: [/1900 of later/, (d) => d.jaar >= 1900],
};

// Gele krachten, rechtstreeks uit de korte code van de denker.
function eigenGeel(K, q, x) {
  const [kleur, wat, a, b] = (K[x.c].code || '').split(' ');
  if (kleur !== 'geel') return 0;
  if (wat === 'rij') return q.rijen['LSP'.indexOf(a)].length;
  if (wat === 'hand') return Math.min(q.hand.length, Number(a));
  if (wat === 'idee') return Math.min(som(q.idee), Number(a));
  if (wat === 'kortste') return Number(a) * Math.min(...q.rijen.map((r) => r.length));
  if (wat === 'citaten') return Math.min(Number(b), Math.floor(som(bord(q).map((y) => y.g.length)) / Number(a)));
  if (wat === 'boekenhier') return x.e;
  if (wat === 'boeken') return Math.floor(boeken(bord(q)) / Number(a));
  if (wat === 'tradities') {
    // Een eclectische denker vult hoogstens één ontbrekende traditie aan.
    const nesten = bord(q).map((y) => K[y.c].nest);
    return Math.min(4, new Set(nesten.filter((y) => y !== 'ster')).size + nesten.filter((y) => y === 'ster').length);
  }
  throw new Error(`Gele kracht niet begrepen: ${K[x.c].code}`);
}

// ---------------------------------------------------------------------------
// De twee sets met hun eigen tellers

const perKaart = (K, f) => (q) => bord(q).filter((x) => f(K[x.c])).length;

function maakX(naam, R, K, doeltekst, bonus) {
  return {
    naam, R, K, doeltekst,
    doel: R.doelen.map((d) => doelTeller(K, doeltekst(d))),
    bonus: R.bonussen.map((b) => bonus(b, K)),
  };
}
const RW = maakWingspan();
const WIN = maakX('Wingspan', RW, vogelTabel(RW), officieleTekst, (b, K) => {
  const [tekst, kaart, tel] = BONUSKAARTEN[b.naam];
  return { aantal: tel ?? perKaart(K, kaart), punten: opschrift(tekst) };
});
const RA = maakAcademie();
const puntenVan = (b) => (n) => (b.per ? b.per * n : Math.max(0, ...b.trap.filter(([min]) => n >= min).map(([, pt]) => pt)));
const ACA = maakX('Academie', RA, denkerTabel(RA), (d) => d.tekst, (b, K) => {
  const [, kaart, tel] = LEVENSWERK[b.naam];
  return { aantal: tel ?? perKaart(K, kaart), punten: puntenVan(b) };
});
const SETS = [WIN, ACA];

// De volledige eigen telling van één speler.
function eigenTelling(X, q, doelen = q.dp) {
  const t = {
    kaarten: som(bord(q).map((x) => X.K[x.c].vp)),
    bonus: som(q.bonus.map((b) => X.bonus[b].punten(X.bonus[b].aantal(q)))),
    doelen,
    eieren: boeken(bord(q)),
    opgeslagen: som(bord(q).map((x) => x.b)),
    geciteerd: som(bord(q).map((x) => x.g.length)),
    overig: som(bord(q).map((x) => eigenGeel(X.K, q, x))),
  };
  return { ...t, totaal: som(Object.values(t)), rest: som(q.idee) };
}

// Groene kant van het doelenbord: punten voor de 1e, 2e en 3e plaats in ronde 1 tot 4.
const PRIJS = [[4, 1, 0], [5, 2, 1], [6, 3, 2], [7, 4, 3]];
// Verdeling per speler bekeken: hoeveel anderen zijn beter, met hoeveel deel ik mijn plaats?
function verdeel(tel, prijs) {
  return tel.map((v) => {
    if (v === 0) return 0;
    const beter = tel.filter((w) => w > v).length;
    const samen = tel.filter((w) => w === v).length;
    return Math.floor(som(reeks(samen).map((j) => prijs[beter + j] ?? 0)) / samen);
  });
}

function besten(uitslag) {
  const rang = uitslag.map((e, i) => ({ i, t: e.totaal, r: e.rest })).sort((a, b) => b.t - a.t || b.r - a.r);
  return rang.filter((x) => x.t === rang[0].t && x.r === rang[0].r).map((x) => x.i).sort();
}

// ---------------------------------------------------------------------------
// Toestanden bouwen

// Een set waarin de eerste denkers proefdenkers zijn: alles eraan ligt vast, de andere denkers hebben geen kracht.
function proefset(eigen) {
  const kaarten = leesDenkers().map((k) => ({ ...k, kracht: null, code: '-' }));
  eigen.forEach((x, i) => {
    kaarten[i] = {
      ...kaarten[i], rijen: [0, 1, 2], kost: [0, 0, 0, 0, 0], wild: 0, of: false, cap: 6, vp: 0, trad: 0, kenmerk: [],
      ...x, kracht: leesKracht(x.code, 0), code: x.code ?? '-',
    };
  });
  return maakAcademie({ kaarten });
}

// Een spel aan het begin van een ronde. Niemand heeft kaarten, ideeën of bonussen.
function begin(R, { n = 2, seed = 3, start = 0, ronde = 0, doelen = null } = {}) {
  const ev = [];
  const s = nieuwSpel(R, { n, seed });
  const M = new Motor(R, s, ev);
  s.start = start;
  s.ronde = ronde;
  if (doelen) s.doelen = doelen.slice();
  for (let p = 0; p < n; p++) M.doeOpzet(p, { kaarten: [], idee: [1, 1, 1, 1, 1], bonus: s.sp[p].opzet.bonus[0] });
  for (const q of s.sp) { q.idee = [0, 0, 0, 0, 0]; q.bonus = []; }
  ev.length = 0;
  return { R, s, M, ev };
}

function neem(s, c) {
  for (const st of [s.stapel, s.af]) {
    const i = st.indexOf(c);
    if (i >= 0) { st.splice(i, 1); return c; }
  }
  const j = s.open.indexOf(c);
  assert.notEqual(j, -1, 'deze kaart is niet vrij');
  s.open[j] = s.stapel.pop();
  return c;
}

// Legt kaart c op het bord van speler p, met boeken (e), bewaarde ideeën (b) en geciteerde kaarten (g).
function zet({ s }, p, r, c, { e = 0, b = 0, g = 0 } = {}) {
  neem(s, c);
  const onder = s.stapel.filter((x) => x >= 30).slice(0, g).map((x) => neem(s, x));
  s.sp[p].rijen[r].push({ c, e, b, g: onder, u: 0 });
}

function kies(M, f) {
  const i = M.s.dec.opt.findIndex(f);
  assert.notEqual(i, -1, `optie ontbreekt bij ${M.s.dec.k}`);
  M.doe(i);
}

// Laat de laatste speler zijn laatste blokje leggen: Spreken met een lege rij, bovenste kaart van de stapel.
function laatsteBeurt({ s, M }) {
  const p = (s.start + s.n - 1) % s.n;
  assert.equal(s.sp[p].rijen[2].length, 0);
  s.sp.forEach((q, i) => { q.blok = i === p ? 1 : 0; });
  s.st = [];
  s.dec = null;
  M.duw({ t: 'beurt', p });
  M.loop();
  kies(M, (o) => o.a === 'R' && o.r === 2);
  kies(M, (o) => o === 3);
}

const blauw = (ev) => ev.filter((e) => e.e === 'kracht' && e.kl === 'blauw');

// Een willekeurig, maar wettig gevuld bord voor elke speler: volle en lege rijen, met en zonder boeken.
function willekeurigSpel(X, nr) {
  const r = rng(77 + nr);
  const kans = (n) => Math.floor(r() * n);
  const s = nieuwSpel(X.R, { n: 3, seed: 500 + nr });
  for (const q of s.sp) {
    q.opzet = null;
    for (let rij = 0; rij < 3; rij++) {
      const lang = kans(6);
      while (q.rijen[rij].length < lang) {
        const i = s.stapel.findIndex((c) => X.R.kaarten[c].rijen.includes(rij));
        if (i < 0) break;
        const c = s.stapel.splice(i, 1)[0];
        q.rijen[rij].push({ c, e: r() < 0.3 ? 0 : kans(X.K[c].cap + 1), b: r() < 0.6 ? 0 : kans(4), g: s.stapel.splice(0, r() < 0.7 ? 0 : kans(4)), u: 0 });
      }
    }
    q.hand = s.stapel.splice(0, kans(10));
    q.idee = reeks(5).map(() => kans(3));
    q.bonus = s.bStapel.splice(0, 1 + kans(5));
    q.dp = kans(23);
  }
  return s;
}
const BORDEN = new Map(SETS.map((X) => [X, reeks(80).map((i) => willekeurigSpel(X, i))]));

// ---------------------------------------------------------------------------
// Punten verdelen voor een doel

test('doelen: 4-1-0, 5-2-1, 6-3-2 en 7-4-3 punten in ronde 1 tot 4', () => {
  for (const X of SETS) {
    PRIJS.forEach((prijs, r) => {
      assert.deepEqual(X.R.doelpunten[r], prijs);
      assert.deepEqual(verdeelDoelpunten([2, 9, 5], X.R.doelpunten[r]), [prijs[2], prijs[0], prijs[1]]);
    });
  }
});

test('doelen: gelijk op de eerste plaats deelt 1e + 2e plaats, naar onder afgerond, en de volgende is derde', () => {
  assert.deepEqual(PRIJS.map((p) => verdeelDoelpunten([3, 3, 1], p)), [[2, 2, 0], [3, 3, 1], [4, 4, 2], [5, 5, 3]]);
});

test('doelen: gelijk op de tweede plaats deelt 2e + 3e plaats, naar onder afgerond', () => {
  assert.deepEqual(PRIJS.map((p) => verdeelDoelpunten([1, 4, 1], p)), [[0, 4, 0], [1, 5, 1], [2, 6, 2], [3, 7, 3]]);
});

test('doelen: met drie, vier of vijf gelijk op de eerste plaats worden alle punten gedeeld', () => {
  assert.deepEqual(PRIJS.map((p) => verdeelDoelpunten([2, 2, 2], p)[0]), [1, 2, 3, 4]);
  assert.deepEqual(PRIJS.map((p) => verdeelDoelpunten([2, 2, 2, 2], p)[3]), [1, 2, 2, 3]);
  assert.deepEqual(PRIJS.map((p) => verdeelDoelpunten([2, 2, 2, 2, 2], p)[4]), [1, 1, 2, 2]);
});

test('doelen: gelijk op de derde plaats deelt met de vierde plaats, die niets waard is', () => {
  assert.deepEqual(verdeelDoelpunten([9, 8, 3, 3], PRIJS[3]), [7, 4, 1, 1]);
  assert.deepEqual(verdeelDoelpunten([9, 4, 4, 4], PRIJS[2]), [6, 1, 1, 1]);
});

test('doelen: vierde en vijfde krijgen niets', () => {
  assert.deepEqual(verdeelDoelpunten([5, 4, 3, 2, 1], PRIJS[3]), [7, 4, 3, 0, 0]);
});

test('doelen: wie 0 heeft, krijgt geen punten, ook niet als tweede', () => {
  assert.deepEqual(verdeelDoelpunten([3, 0], PRIJS[3]), [7, 0]);
  assert.deepEqual(verdeelDoelpunten([0, 0, 0], PRIJS[3]), [0, 0, 0]);
  assert.deepEqual(verdeelDoelpunten([0, 2, 2], PRIJS[0]), [0, 2, 2]);
});

test('doelen: elke mogelijke stand met 2 tot 5 spelers geeft dezelfde punten als een eigen verdeling', () => {
  for (let n = 2; n <= 5; n++) {
    for (let k = 0; k < 5 ** n; k++) {
      const tel = reeks(n).map((i) => Math.floor(k / 5 ** i) % 5);
      for (const prijs of PRIJS) assert.deepEqual(verdeelDoelpunten(tel, prijs), verdeel(tel, prijs), `${tel} bij ${prijs}`);
    }
  }
});

// ---------------------------------------------------------------------------
// Wat elk doel telt

const vogel = (naam) => {
  const c = WIN.K.findIndex((v) => v.naam === naam);
  assert.notEqual(c, -1, naam);
  return c;
};

// Een bord dat met de hand is nageteld. Sternesten: Baltimore Oriole en Burrowing Owl. Geen nest: Brown-Headed Cowbird.
function voorbeeldBord() {
  const T = begin(WIN.R);
  zet(T, 0, 0, vogel('Acorn Woodpecker'), { e: 2, b: 2 }); // cavity, 5 punten
  zet(T, 0, 0, vogel('Baltimore Oriole'), { e: 1 }); // ster, 9 punten
  zet(T, 0, 0, vogel('Red Crossbill')); // bowl, 6 punten
  zet(T, 0, 1, vogel('Burrowing Owl'), { e: 3, b: 1 }); // ster, 5 punten
  zet(T, 0, 1, vogel('Brown-Headed Cowbird')); // geen nest, 3 punten
  zet(T, 0, 1, vogel('Northern Bobwhite'), { e: 4 }); // ground, 5 punten
  zet(T, 0, 1, vogel('Inca Dove'), { e: 1 }); // platform, 2 punten
  zet(T, 0, 2, vogel('Mallard'), { e: 2, g: 2 }); // ground, 0 punten
  zet(T, 0, 2, vogel('Osprey')); // platform, 5 punten
  return T;
}
const NAGETELD = {
  '[bird] in [forest]': 3, '[bird] in [grassland]': 4, '[bird] in [wetland]': 2, 'total [bird]': 9,
  '[egg] in [forest]': 3, '[egg] in [grassland]': 8, '[egg] in [wetland]': 2,
  'sets of [egg][egg][egg] in [wetland][grassland][forest]': 2,
  '[egg] in [cavity]': 6, '[egg] in [ground]': 10, '[egg] in [platform]': 5, '[egg] in [bowl]': 4,
  '[cavity] [bird] with [egg]': 3, '[ground] [bird] with [egg]': 4, '[platform] [bird] with [egg]': 3, '[bowl] [bird] with [egg]': 2,
};

test('doelen: het met de hand getelde voorbeeldbord klopt voor alle 16 doelen van Wingspan', () => {
  const { s } = voorbeeldBord();
  const uit = Object.fromEntries(WIN.R.doelen.map((d) => [officieleTekst(d), telDoel(WIN.R, s, 0, d)]));
  assert.deepEqual(uit, NAGETELD);
});

for (const X of SETS) {
  X.R.doelen.forEach((d, i) => {
    test(`doel ${X.naam}: ${X.doeltekst(d)}`, () => {
      const uit = [];
      for (const s of BORDEN.get(X)) {
        s.sp.forEach((q, p) => {
          const eigen = X.doel[i](q);
          assert.equal(telDoel(X.R, s, p, d), eigen);
          uit.push(eigen);
        });
      }
      assert.ok(uit.includes(0) && new Set(uit).size > 3, 'te weinig verschillende borden');
    });
  });
}

test('doelen: een ster (eclectisch) telt mee voor elke nestsoort, een kaart zonder nest voor geen enkele', () => {
  for (const X of SETS) {
    const soorten = X.R.doelen.filter((d) => d.tel === 'tradBoek' || d.tel === 'boekenTrad');
    assert.equal(soorten.length, 8);
    const T = begin(X.R);
    zet(T, 0, 1, X.K.findIndex((v, c) => v.nest === 'ster' && v.cap >= 2 && X.R.kaarten[c].rijen.includes(1)), { e: 2 });
    assert.deepEqual(soorten.map((d) => telDoel(X.R, T.s, 0, d)), soorten.map((d) => (d.tel === 'tradBoek' ? 1 : 2)));
  }
  const T = begin(WIN.R);
  zet(T, 0, 1, vogel('Brown-Headed Cowbird'));
  T.s.sp[0].rijen[1][0].e = 1; // kan in het echt niet, maar zo zien we dat het nest de doorslag geeft
  for (const d of WIN.R.doelen.filter((x) => x.tel === 'tradBoek' || x.tel === 'boekenTrad')) assert.equal(telDoel(WIN.R, T.s, 0, d), 0);
});

test('doelen: geciteerde kaarten en kaarten in de hand tellen niet als vogel', () => {
  for (const X of SETS) {
    const T = begin(X.R);
    zet(T, 0, 1, X.K.findIndex((v, c) => v.nest === 0 && v.cap >= 1 && X.R.kaarten[c].rijen.includes(1)), { e: 1, g: 5 });
    T.s.sp[0].hand = T.s.stapel.splice(0, 6);
    const uit = X.R.doelen.map((d) => telDoel(X.R, T.s, 0, d));
    assert.ok(uit.every((v) => v <= 1), `${uit}`);
  }
});

// ---------------------------------------------------------------------------
// Acht dubbelzijdige tegels

test('tegels: de acht tegels van Wingspan zijn de officiële acht, met dezelfde voor- en achterkant', () => {
  const paar = (t) => t.slice().sort().join(' / ');
  const motor = WIN.R.tegels.map((t) => paar(t.map((i) => officieleTekst(WIN.R.doelen[i]))));
  assert.deepEqual(motor.sort(), TEGELS_WINGSPAN.map(paar).sort());
});

test('tegels: de Academie heeft dezelfde acht paren als Wingspan', () => {
  const vorm = (X) => X.R.tegels.map((t) => t.map((i) => `${X.R.doelen[i].tel}${X.R.doelen[i].x ?? ''}`).sort().join('/')).sort();
  assert.deepEqual(vorm(ACA), vorm(WIN));
});

test('tegels: elk van de 16 doelen staat op precies één tegelkant', () => {
  for (const X of SETS) assert.deepEqual(X.R.tegels.flat().sort((a, b) => a - b), reeks(16));
});

test('tegels: er komen vier verschillende tegels in het spel, elke kant even vaak', () => {
  for (const X of SETS) {
    const tegelVan = X.R.doelen.map((_, i) => X.R.tegels.findIndex((t) => t.includes(i)));
    const vaak = new Array(16).fill(0);
    const eerst = new Array(16).fill(0);
    for (let seed = 1; seed <= 3000; seed++) {
      const { doelen } = nieuwSpel(X.R, { n: 2, seed });
      assert.equal(doelen.length, 4);
      assert.equal(new Set(doelen.map((d) => tegelVan[d])).size, 4, 'twee kanten van dezelfde tegel');
      doelen.forEach((d) => { vaak[d]++; });
      eerst[doelen[0]]++;
    }
    // Verwacht: elk doel in 1 op 4 spellen (750), en in 1 op 16 spellen in ronde 1 (188).
    assert.ok(vaak.every((v) => v > 620 && v < 880), `${vaak}`);
    assert.ok(eerst.every((v) => v > 110 && v < 270), `${eerst}`);
  }
});

// ---------------------------------------------------------------------------
// Einde van de ronde

test('einde ronde: ronde r telt het doel op tegel r, met de punten van ronde r', () => {
  const R = proefset([{}, {}, {}]);
  for (let ronde = 0; ronde < 4; ronde++) {
    // Drie andere doelen waarvoor niemand iets heeft, en op plaats `ronde` het aantal denkers in Lezen.
    const doelen = [9, 11, 13, 15];
    doelen[ronde] = R.doelen.findIndex((d) => d.tel === 'rij' && d.x === 0);
    const T = begin(R, { ronde, doelen });
    zet(T, 0, 0, 0);
    zet(T, 0, 0, 1);
    zet(T, 1, 0, 2);
    laatsteBeurt(T);
    assert.deepEqual(T.s.uitslag, [{ tel: [2, 1], pt: [PRIJS[ronde][0], PRIJS[ronde][1]] }]);
    assert.deepEqual(T.s.sp.map((q) => q.dp), [PRIJS[ronde][0], PRIJS[ronde][1]]);
  }
});

test('einde ronde: de punten van de vier doelen tellen op', () => {
  const R = proefset([{}, {}, {}, {}, {}, {}]);
  const T = begin(R, { n: 3, doelen: [0, 0, 0, 0] });
  [0, 0, 0, 1, 1, 2].forEach((p, c) => zet(T, p, 0, c));
  for (let r = 0; r < 4; r++) laatsteBeurt(T);
  assert.deepEqual(T.s.sp.map((q) => q.dp), [4 + 5 + 6 + 7, 1 + 2 + 3 + 4, 0 + 1 + 2 + 3]);
  assert.deepEqual(T.s.eind.map((e) => e.doelen), [22, 10, 6]);
});

test('einde ronde: groenblauwe krachten werken voor het doel geteld wordt', () => {
  const R = proefset([{ code: 'blauw boek hier' }, {}]);
  const T = begin(R, { doelen: [R.doelen.findIndex((d) => d.tel === 'boekenRij' && d.x === 1), 0, 2, 4] });
  zet(T, 0, 1, 0);
  zet(T, 1, 1, 1);
  laatsteBeurt(T);
  assert.deepEqual(T.s.uitslag[0], { tel: [1, 0], pt: [4, 0] });
});

test('einde ronde: het doel wacht op de keuzes van alle groenblauwe krachten', () => {
  const R = proefset([{ code: 'blauw +*' }, { code: 'blauw +*' }]);
  const T = begin(R);
  zet(T, 1, 0, 0);
  zet(T, 0, 0, 1);
  laatsteBeurt(T);
  assert.deepEqual([T.s.dec.k, T.s.dec.p, T.s.uitslag.length], ['soort', 0, 0]);
  T.M.doe(2);
  assert.deepEqual([T.s.dec.k, T.s.dec.p, T.s.uitslag.length], ['soort', 1, 0]);
  T.M.doe(4);
  assert.equal(T.s.uitslag.length, 1);
  assert.deepEqual([T.s.sp[0].idee, T.s.sp[1].idee], [[0, 0, 1, 0, 0], [0, 0, 0, 0, 1]]);
});

test('einde ronde: groenblauwe krachten gaan in beurtvolgorde vanaf de startspeler', () => {
  const R = proefset(reeks(6).map(() => ({ code: 'blauw +M' })));
  for (let start = 0; start < 3; start++) {
    const T = begin(R, { n: 3, start });
    [[0, 1], [1, 0], [2, 1], [0, 0], [1, 1], [2, 0]].forEach(([p, r], c) => zet(T, p, r, c));
    laatsteBeurt(T);
    const wie = [0, 0, 1, 1, 2, 2].map((k) => (start + k) % 3);
    assert.deepEqual(blauw(T.ev).map((e) => e.p), wie);
    assert.ok(T.s.sp.every((q) => q.idee[4] === 2));
  }
});

test('einde ronde: groenblauwe krachten werken in elke ronde, ook in ronde 4 voor de eindtelling', () => {
  const R = proefset([{ code: 'blauw bewaar M' }, { code: 'blauw boek hier' }]);
  const T = begin(R);
  zet(T, 0, 0, 0);
  zet(T, 0, 1, 1);
  for (let r = 1; r <= 4; r++) {
    laatsteBeurt(T);
    assert.deepEqual([T.s.sp[0].rijen[0][0].b, T.s.sp[0].rijen[1][0].e], [r, r]);
  }
  assert.equal(T.s.fase, 'einde');
  assert.deepEqual([T.s.eind[0].opgeslagen, T.s.eind[0].eieren], [4, 4]);
});

test('einde ronde: een denker die in de laatste beurt aangesteld wordt, doet meteen mee', () => {
  const R = proefset([{ code: 'blauw boek hier' }]);
  const T = begin(R);
  T.s.sp[1].hand.push(neem(T.s, 0));
  T.s.sp.forEach((q, i) => { q.blok = i; });
  T.s.st = [];
  T.s.dec = null;
  T.M.duw({ t: 'beurt', p: 1 });
  T.M.loop();
  kies(T.M, (o) => o.a === 'A' && o.r === 1);
  assert.equal(T.s.uitslag.length, 1);
  assert.equal(T.s.sp[1].rijen[1][0].e, 1);
});

test('einde ronde: bruine, witte, roze en gele krachten werken dan niet', () => {
  const R = proefset(['+M', 'wit trek 2', 'roze A0 +M', 'geel rij L'].map((code) => ({ code })));
  const T = begin(R);
  [0, 1, 2, 3].forEach((c) => zet(T, 0, 0, c));
  laatsteBeurt(T);
  assert.equal(T.ev.filter((e) => e.e === 'kracht').length, 0);
  assert.deepEqual([T.s.sp[0].idee, T.s.sp[0].hand], [[0, 0, 0, 0, 0], []]);
});

test('einde ronde: een groenblauwe kracht werkt niet bij de actie van haar rij', () => {
  const R = proefset([{ code: 'blauw +M' }]);
  const T = begin(R);
  zet(T, 0, 1, 0);
  assert.equal(T.s.dec.p, 0);
  kies(T.M, (o) => o.a === 'R' && o.r === 1);
  while (T.s.dec.k !== 'hoofd') T.M.doe(0);
  assert.equal(blauw(T.ev).length, 0);
  assert.equal(T.s.sp[0].idee[4], 0);
});

test('einde ronde: elke groenblauwe denker van de Academie doet wat op zijn kaart staat', () => {
  const lijst = ACA.K.map((d, c) => ({ ...d, c })).filter((d) => d.code.startsWith('blauw '));
  assert.ok(lijst.length > 0);
  for (const { c, naam, rijen, code } of lijst) {
    const T = begin(RA);
    const r = 'LSP'.indexOf(rijen[0]);
    zet(T, 0, r, c);
    laatsteBeurt(T);
    while (T.s.dec.k !== 'hoofd') T.M.doe(T.s.dec.opt.length - 1);
    const q = T.s.sp[0];
    const uit = { boek: q.rijen[r][0].e, bewaard: q.rijen[r][0].b, idee: q.idee, hand: q.hand.length };
    const verwacht = { boek: 0, bewaard: 0, idee: [0, 0, 0, 0, 0], hand: 0 };
    const [, wat, a] = code.split(' ');
    if (wat === 'boek' && a === 'hier') verwacht.boek = 1;
    else if (wat === 'bewaar') verwacht.bewaard = 1;
    else if (wat === 'trek') verwacht.hand = Number(a);
    else if (wat === '+*') verwacht.idee[4] = 1; // de laatste optie gekozen
    else if (/^\+[WOILM]$/.test(wat)) verwacht.idee['WOILM'.indexOf(wat[1])] = 1;
    else assert.fail(`onbekende groenblauwe kracht ${code}`);
    assert.deepEqual(uit, verwacht, naam);
    assert.equal(blauw(T.ev).length, 1, naam);
  }
});

test('einde ronde: een vol boekenrek krijgt er geen boek bij', () => {
  const R = proefset([{ code: 'blauw boek hier', cap: 2 }]);
  const T = begin(R);
  zet(T, 0, 1, 0, { e: 2 });
  laatsteBeurt(T);
  assert.equal(T.s.sp[0].rijen[1][0].e, 2);
});

test('einde ronde: de drie open kaarten gaan weg en worden vervangen, na de groenblauwe krachten', () => {
  const R = proefset([{ code: 'blauw trek 1' }]);
  const T = begin(R);
  zet(T, 0, 0, 0);
  const oud = T.s.open.slice();
  laatsteBeurt(T);
  assert.deepEqual([T.s.dec.k, T.s.dec.p, T.s.open], ['trek', 0, oud], 'de oude open kaarten liggen er nog');
  kies(T.M, (o) => o === 1);
  assert.deepEqual(T.s.sp[0].hand, [oud[1]]);
  assert.ok(T.s.af.includes(oud[0]) && T.s.af.includes(oud[2]) && !T.s.af.includes(oud[1]));
  assert.equal(T.s.open.filter((c) => c >= 0 && !oud.includes(c)).length, 3);
});

test('einde ronde: daarna 7, 6 en 5 blokjes, en de startspeler schuift een plaats door', () => {
  const T = begin(RA, { n: 3, start: 1 });
  assert.deepEqual([T.s.dec.p, T.s.sp.map((q) => q.blok)], [1, [8, 8, 8]]);
  for (const [r, blok] of [[1, 7], [2, 6], [3, 5]]) {
    laatsteBeurt(T);
    assert.equal(T.s.ronde, r);
    assert.deepEqual(T.s.sp.map((q) => q.blok), [blok, blok, blok]);
    assert.deepEqual([T.s.start, T.s.dec.p, T.s.dec.k], [(1 + r) % 3, (1 + r) % 3, 'hoofd']);
  }
});

test('einde ronde: ieder kiest zelf in welke volgorde zijn groenblauwe krachten werken', () => {
    const R = proefset([{ code: 'blauw +*' }, { code: 'blauw trek 1' }]);
    const T = begin(R);
    zet(T, 0, 0, 0);
    zet(T, 0, 2, 1);
    laatsteBeurt(T);
    // Er is nog niets gebeurd: de speler moet ook met de tweede kracht kunnen beginnen.
    assert.equal(T.s.dec.p, 0);
    assert.notEqual(T.s.dec.k, 'soort', 'de motor begint zelf met de kracht in Lezen');
  });

// ---------------------------------------------------------------------------
// Einde van het spel en eindscore

test('einde spel: na ronde 4 is het gedaan, zonder nieuwe open kaarten of beurten', () => {
  for (const X of SETS) {
    const T = begin(X.R, { n: 4, ronde: 3 });
    assert.ok(T.s.sp.every((q) => q.blok === 5));
    laatsteBeurt(T);
    assert.deepEqual([T.s.fase, T.s.dec, T.s.st, T.s.open], ['einde', null, [], [-1, -1, -1]]);
    assert.equal(T.s.eind.length, 4);
    assert.throws(() => T.M.doe(0));
    assert.deepEqual(JSON.parse(JSON.stringify(T.s.eind)), T.s.eind);
  }
});

test('eindscore: het met de hand getelde voorbeeldbord geeft 72 punten', () => {
  const { s } = voorbeeldBord();
  const q = s.sp[0];
  q.dp = 9;
  q.idee = [1, 0, 2, 0, 0];
  q.bonus = ['Falconer', 'Bird Feeder', 'Oologist'].map((n) => WIN.R.bonussen.findIndex((b) => b.naam === n));
  // Falconer: 1 roofvogel = 2. Bird Feeder: 6 zaadeters = 3. Oologist: 6 vogels met een ei = 0 (vanaf 7).
  assert.deepEqual(eindscore(WIN.R, s, 0), {
    totaal: 72, kaarten: 40, bonus: 5, doelen: 9, eieren: 13, opgeslagen: 3, geciteerd: 2, overig: 0, rest: 3,
  });
});

test('eindscore: 1 punt per boek, per bewaard idee en per geciteerde kaart', () => {
  const R = proefset([{ vp: 0 }]);
  for (const [zo, wat] of [[{ e: 4 }, 'eieren'], [{ b: 4 }, 'opgeslagen'], [{ g: 4 }, 'geciteerd']]) {
    const T = begin(R);
    zet(T, 0, 0, 0, zo);
    const e = eindscore(R, T.s, 0);
    assert.deepEqual([e[wat], e.totaal], [4, 4]);
  }
});

test('eindscore: een geciteerde kaart is 1 punt waard, haar eigen punten tellen niet', () => {
  const T = begin(WIN.R);
  zet(T, 0, 1, vogel('Song Sparrow')); // 0 punten
  T.s.sp[0].rijen[1][0].g = [neem(T.s, vogel('Bald Eagle'))]; // 9 punten
  assert.equal(eindscore(WIN.R, T.s, 0).totaal, 1);
});

test('eindscore: overgebleven ideeën en kaarten in de hand zijn geen punten waard', () => {
  const T = begin(RA);
  T.s.sp[0].idee = [3, 2, 1, 0, 4];
  T.s.sp[0].hand = T.s.stapel.splice(0, 7);
  const e = eindscore(RA, T.s, 0);
  assert.deepEqual([e.totaal, e.rest], [0, 10]);
});

test('eindscore: elke bonuskaart die je houdt telt mee, die van een ander niet', () => {
  const T = begin(WIN.R);
  zet(T, 0, 1, vogel('Northern Bobwhite'), { e: 6 });
  const nr = (n) => WIN.R.bonussen.findIndex((b) => b.naam === n);
  T.s.sp[0].bonus = [nr('Breeding Manager')];
  T.s.sp[1].bonus = [nr('Historian')];
  assert.equal(eindscore(WIN.R, T.s, 0).bonus, 1);
  zet(T, 0, 0, vogel("Steller's Jay"));
  assert.equal(eindscore(WIN.R, T.s, 0).bonus, 1);
  T.s.sp[0].bonus.push(nr('Historian'), nr('Omnivore Specialist'));
  assert.equal(eindscore(WIN.R, T.s, 0).bonus, 1 + 2 + 2);
  assert.equal(eindscore(WIN.R, T.s, 1).bonus, 0);
});

for (const X of SETS) {
  test(`eindscore: 240 willekeurige borden (${X.naam}) geven per categorie dezelfde punten als de eigen teller`, () => {
    for (const s of BORDEN.get(X)) s.sp.forEach((q, p) => assert.deepEqual(eindscore(X.R, s, p), eigenTelling(X, q)));
  });
}

test('tussenstand: alles op het bord en de doelen, zonder bonus en zonder gele krachten', () => {
  for (const X of SETS) {
    for (const s of BORDEN.get(X)) {
      s.sp.forEach((q, p) => {
        const t = eigenTelling(X, q);
        assert.equal(tussenstand(X.R, s, p), t.totaal - t.bonus - t.overig);
      });
    }
  }
});

test('winnaars: de meeste punten wint, ook met minder ideeën over', () => {
  assert.deepEqual(winnaars([{ totaal: 70, rest: 9 }, { totaal: 71, rest: 0 }, { totaal: 40, rest: 12 }]), [1]);
});

test('winnaars: bij gelijke punten wint wie de meeste ideeën over heeft', () => {
  assert.deepEqual(winnaars([{ totaal: 71, rest: 1 }, { totaal: 71, rest: 3 }, { totaal: 70, rest: 8 }]), [1]);
});

test('winnaars: ook gelijk in ideeën, dan delen ze de overwinning', () => {
  assert.deepEqual(winnaars([{ totaal: 71, rest: 3 }, { totaal: 50, rest: 3 }, { totaal: 71, rest: 3 }]), [0, 2]);
  assert.deepEqual(winnaars([{ totaal: 5, rest: 0 }, { totaal: 5, rest: 0 }]), [0, 1]);
});

test('winnaars: bewaarde ideeën op kaarten beslissen niet mee bij een gelijke stand', () => {
  const R = proefset([{ vp: 0 }, { vp: 3 }]);
  const T = begin(R, { ronde: 3, doelen: [9, 9, 9, 9] });
  zet(T, 0, 0, 0, { b: 3 });
  zet(T, 1, 0, 1);
  T.s.sp[1].idee = [1, 0, 0, 0, 0];
  laatsteBeurt(T);
  assert.deepEqual(T.s.eind.map((e) => [e.totaal, e.rest]), [[3, 0], [3, 1]]);
  assert.deepEqual(winnaars(T.s.eind), [1]);
});

// ---------------------------------------------------------------------------
// De 26 bonuskaarten van Wingspan

const opEenBord = (c) => ({ sp: [{ rijen: [[{ c, e: 0, b: 0, g: [], u: 0 }], [], []], hand: [], idee: [0, 0, 0, 0, 0] }] });

test('bonuskaarten: het zijn precies de 26 kaarten van de eerste editie', () => {
  assert.deepEqual(WIN.R.bonussen.map((b) => b.naam).sort(), Object.keys(BONUSKAARTEN).sort());
  assert.equal(Object.keys(BONUSKAARTEN).length, 26);
});

WIN.R.bonussen.forEach((b, i) => {
  const [tekst, kaart] = BONUSKAARTEN[b.naam];
  test(`bonuskaart ${b.naam}: ${tekst}`, () => {
    const hoogste = tekst.includes('+') || tekst.includes('per') ? 15 : 5; // één rij: hoogstens 5 vogels
    for (let n = 0; n <= hoogste; n++) assert.equal(bonusPunten(b, n), opschrift(tekst)(n), `${n} kaarten`);
    if (kaart) {
      // Elke vogel apart: de motor, de eigen voorwaarde en het kruisje in de gegevens zeggen hetzelfde.
      const kolom = b.naam === 'Omnivore Specialist' ? 'Omnivore Expert' : b.naam;
      WIN.K.forEach((v, c) => {
        assert.equal(telBonus(WIN.R, opEenBord(c), 0, b), kaart(v) ? 1 : 0, v.naam);
        assert.equal(kaart(v), v.kruis(kolom), v.naam);
      });
    }
    let verschillend = 0;
    for (const s of BORDEN.get(WIN)) {
      verschillend = Math.max(verschillend, ...s.sp.map((q, p) => {
        assert.equal(telBonus(WIN.R, s, p, b), WIN.bonus[i].aantal(q));
        return WIN.bonus[i].aantal(q);
      }));
    }
    assert.ok(verschillend > 1, 'te weinig verschillende borden');
  });
});

test('bonuskaarten: enkel vogels op je bord tellen, niet die in je hand of onder een kaart', () => {
  for (const X of SETS) {
    const T = begin(X.R);
    T.s.sp[0].hand = T.s.stapel.splice(0, 40);
    zet(T, 0, 1, X.K.findIndex((v, c) => X.R.kaarten[c].rijen.includes(1) && v.cap === 0) >= 0
      ? X.K.findIndex((v, c) => X.R.kaarten[c].rijen.includes(1) && v.cap === 0)
      : X.K.findIndex((v, c) => X.R.kaarten[c].rijen.includes(1) && !T.s.sp[0].hand.includes(c)), { g: 20 });
    for (const b of X.R.bonussen) if (!b.hand) assert.ok(telBonus(X.R, T.s, 0, b) <= 1, b.naam);
  }
});

// ---------------------------------------------------------------------------
// De 26 levenswerken van de Academie

test('levenswerken: er zijn er 26, elk met een eigen telling in deze test', () => {
  assert.deepEqual(RA.bonussen.map((b) => b.naam).sort(), Object.keys(LEVENSWERK).sort());
  assert.equal(RA.bonussen.length, 26);
});

RA.bonussen.forEach((b, i) => {
  test(`levenswerk ${b.naam}: ${b.tekst}`, () => {
    const [tekst, kaart] = LEVENSWERK[b.naam];
    assert.match(b.tekst, tekst);
    if (kaart) {
      ACA.K.forEach((d, c) => assert.equal(telBonus(RA, opEenBord(c), 0, b), kaart(d) ? 1 : 0, d.naam));
      assert.ok(ACA.K.filter(kaart).length >= 15, 'te weinig denkers voor dit levenswerk');
    }
    for (const s of BORDEN.get(ACA)) s.sp.forEach((q, p) => assert.equal(telBonus(RA, s, p, b), ACA.bonus[i].aantal(q)));
  });
});

test('levenswerken: per denker een vast bedrag, of de hoogste trap die je haalt', () => {
  for (const b of RA.bonussen) {
    assert.ok(b.per ? !b.trap : b.trap.length > 0, b.naam);
    for (let n = 0; n <= 15; n++) assert.equal(bonusPunten(b, n), puntenVan(b)(n), `${b.naam} bij ${n}`);
    if (!b.trap) continue;
    // Oplopende trappen: net onder de eerste niets, vanaf elke trap precies dat bedrag.
    assert.equal(bonusPunten(b, b.trap[0][0] - 1), 0);
    b.trap.forEach(([min, pt], k) => {
      assert.equal(bonusPunten(b, min), pt);
      if (k) assert.ok(min > b.trap[k - 1][0] && pt > b.trap[k - 1][1], b.naam);
    });
  }
});

test('levenswerken: elke trap is haalbaar (een rij heeft 5 plaatsen)', () => {
  for (const naam of ['Meester-Lezer', 'Meester-Schrijver', 'Redenaar']) {
    assert.ok(RA.bonussen.find((b) => b.naam === naam).trap.every(([min]) => min <= 5), naam);
  }
});

test('levenswerken: het woord op de kaart beslist wie meetelt', () => {
  // Wie de kaart leest, moet zonder uitzoekwerk zien of een denker meetelt.
  for (const [naam, woord] of [['Kroniekschrijver', /\bciteer/i], ['Vrij Onderzoek', /^(Out of the box denken|Kritiek|Navolging):/]]) {
    const b = RA.bonussen.find((x) => x.naam === naam);
    const mis = RA.kaarten.filter((k) => k.kracht && k.kracht.kl !== 'geel' && woord.test(krachtTekst(k.kracht)) !== b.kaart(k)).map((k) => k.naam);
    assert.deepEqual(mis, [], naam);
  }
});

// ---------------------------------------------------------------------------
// Gele krachten van de Academie

// Speelt de eindtelling van een klein bord met een gele denker (kaart 0) en geeft de punten van die kracht.
function geelVan(code, vul, eigen = []) {
  const R = proefset([{ code, ...(eigen[0] ?? {}) }, ...reeks(16).map((i) => eigen[i + 1] ?? {})]);
  const T = begin(R, { ronde: 3 });
  vul(T, (c, r, zo) => zet(T, 0, r, c, zo));
  const e = eindscore(R, T.s, 0);
  assert.equal(geelPunten(R, T.s, 0, ...zoekKaart(T.s.sp[0], 0), R.kaarten[0].kracht.op[0]), e.overig);
  assert.equal(e.totaal, e.kaarten + e.bonus + e.doelen + e.eieren + e.opgeslagen + e.geciteerd + e.overig);
  return e.overig;
}
const zoekKaart = (q, c) => {
  for (let r = 0; r < 3; r++) { const i = q.rijen[r].findIndex((x) => x.c === c); if (i >= 0) return [r, i]; }
  throw new Error('kaart ligt niet op het bord');
};

test('geel: 1 punt per denker in een rij, de denker zelf inbegrepen', () => {
  assert.equal(geelVan('geel rij L', (T, leg) => { leg(0, 0); leg(1, 0); leg(2, 0); leg(3, 1); leg(4, 2); }), 3);
  assert.equal(geelVan('geel rij P', (T, leg) => { leg(0, 0); leg(1, 0); leg(4, 2); }), 1);
});

test('geel: 1 punt per kaart in je hand, met een maximum', () => {
  const met = (n) => geelVan('geel hand 4', (T, leg) => { leg(0, 0); T.s.sp[0].hand = T.s.stapel.splice(0, n); });
  assert.deepEqual([0, 3, 4, 9].map(met), [0, 3, 4, 4]);
});

test('geel: 1 punt per overgebleven idee, met een maximum; bewaarde ideeën tellen daar niet bij', () => {
  const met = (idee, b = 0) => geelVan('geel idee 4', (T, leg) => { leg(0, 0, { b }); T.s.sp[0].idee = idee; });
  assert.deepEqual([met([0, 0, 0, 0, 0], 3), met([1, 0, 2, 0, 0]), met([2, 2, 2, 0, 1])], [0, 3, 4]);
});

test('geel: 2 punten per denker in je kortste rij', () => {
  const met = (a, b, c) => geelVan('geel kortste 2', (T, leg) => {
    let k = 0;
    [a, b, c].forEach((n, r) => { for (let i = 0; i < n; i++) leg(k++, r); });
  });
  assert.deepEqual([met(1, 0, 4), met(3, 1, 4), met(2, 2, 2), met(5, 5, 5)], [0, 2, 4, 10]);
});

test('geel: 1 punt per 2 geciteerde kaarten in heel je academie, met een maximum', () => {
  const met = (g, h) => geelVan('geel citaten 2 5', (T, leg) => { leg(0, 0, { g }); leg(1, 2, { g: h }); });
  assert.deepEqual([met(0, 1), met(1, 1), met(2, 3), met(5, 5), met(9, 6)], [0, 1, 2, 5, 5]);
});

test('geel: 1 punt extra per boek op de denker zelf', () => {
  assert.equal(geelVan('geel boekenhier', (T, leg) => { leg(0, 1, { e: 3 }); leg(1, 1, { e: 5 }); }), 3);
});

test('geel: 1 punt per 4 boeken in heel je academie', () => {
  const met = (e, f) => geelVan('geel boeken 4', (T, leg) => { leg(0, 1, { e }); leg(1, 2, { e: f }); });
  assert.deepEqual([met(3, 0), met(2, 2), met(4, 3), met(6, 6)], [0, 1, 1, 3]);
});

test('geel: 1 punt per traditie; een eclectische denker vult hoogstens één ontbrekende traditie aan', () => {
  const met = (...trads) => geelVan('geel tradities', (T, leg) => { trads.forEach((_, i) => leg(i, i % 3)); }, trads.map((trad) => ({ trad })));
  assert.deepEqual([met(2), met(2, 2, 2), met(2, 4), met(0, 1, 2), met(0, 1, 4, 4), met(0, 1, 2, 3, 4, 4)], [1, 1, 2, 3, 4, 4]);
});

test('geel: elke gele denker van de Academie is hierboven beschreven, met dezelfde tekst als code', () => {
  const lijst = ACA.K.map((d, c) => ({ ...d, c })).filter((d) => d.code.startsWith('geel '));
  assert.ok(lijst.length > 0);
  const TEKST = {
    rij: /^1 punt per denker in \{r[012]\}\.$/, hand: /^1 punt per \{kaart\} in je hand \(hoogstens (\d+) punten\)\.$/,
    idee: /^1 punt per idee dat je over hebt \(hoogstens (\d+) punten\)\.$/, kortste: /^(\d+) punten per denker in je kortste rij\.$/,
    citaten: /^1 punt per (\d+) geciteerde kaarten in je academie \(hoogstens (\d+) punten\)\.$/, boekenhier: /^1 punt extra per \{boek\} op deze denker\.$/,
    boeken: /^1 punt per (\d+) \{boek\} in je academie\.$/, tradities: /^1 punt per traditie in je academie \(hoogstens 4\)\. Een \{tX\} denker telt hier voor 1 traditie die je nog mist\.$/,
  };
  for (const { c, naam, code } of lijst) {
    const [, wat, ...getallen] = code.split(' ');
    const m = krachtTekst(RA.kaarten[c].kracht).match(TEKST[wat]);
    assert.ok(m, `${naam}: ${code}`);
    if (wat !== 'rij') assert.deepEqual(m.slice(1), getallen, naam);
    else assert.ok(m[0].includes(`{r${'LSP'.indexOf(getallen[0])}}`), naam);
    // En op 240 willekeurige borden, telkens op de eerste plaats van zijn rij.
    const r = 'LSP'.indexOf(ACA.K[c].rijen[0]);
    for (const s of BORDEN.get(ACA)) {
      s.sp.forEach((q, p) => {
        const x = { c, e: Math.min(ACA.K[c].cap, p), b: 0, g: [], u: 0 };
        const zo = { sp: s.sp.map((y, i) => (i === p ? { ...y, rijen: y.rijen.map((rij, k) => (k === r ? [x, ...rij.slice(1)] : rij)) } : y)) };
        assert.equal(geelPunten(RA, zo, p, r, 0, RA.kaarten[c].kracht.op[0]), eigenGeel(ACA.K, zo.sp[p], x), naam);
      });
    }
  }
});

// ---------------------------------------------------------------------------
// 200 willekeurige partijen per set, volledig nageteld

function speelMee(X, nr) {
  const n = 2 + (nr % 4);
  const r = rng(9000 + nr);
  const ev = [];
  const s = nieuwSpel(X.R, { n, seed: 100 + nr });
  const M = new Motor(X.R, s, ev);
  for (let p = 0; p < n; p++) M.doeOpzet(p, willekeurigeOpzet(M, p, r));
  const v = { n, start: s.start, rondes: [], standen: 0, s };
  const dp = new Array(n).fill(0);
  while (s.fase === 'spel') {
    const { k, opt } = s.dec;
    // In de helft van de partijen stelt iedereen aan zodra het kan: zo komen er ook volle borden voor.
    const speel = k === 'hoofd' && nr % 2 === 1 && opt[0].a === 'A';
    M.doe(Math.floor(r() * (speel ? opt.length - 3 : opt.length)));
    const ronde = v.rondes.length;
    if (s.uitslag.length > ronde) {
      // Tussen het tellen van het doel en de volgende keuze verandert er niets op de borden.
      const start = (v.start + ronde) % n;
      const tel = s.sp.map((q) => X.doel[s.doelen[ronde]](q));
      const pt = verdeel(tel, PRIJS[ronde]);
      pt.forEach((x, p) => { dp[p] += x; });
      const kleur = reeks(n).map((i) => (start + i) % n)
        .flatMap((p) => bord(s.sp[p]).filter((x) => /^blauw /.test(X.K[x.c].code ?? '')).map((x) => `${p}:${x.c}`));
      v.rondes.push({ start, uitslag: { tel, pt }, blauw: kleur, ev: ev.splice(0) });
    }
    s.sp.forEach((q, p) => {
      const t = dp[p] + som(bord(q).map((x) => X.K[x.c].vp + x.e + x.b + x.g.length));
      assert.equal(tussenstand(X.R, s, p), t);
      v.standen++;
    });
  }
  v.eigen = s.sp.map((q, p) => eigenTelling(X, q, dp[p]));
  return v;
}

for (const X of SETS) {
  let klaar = null;
  const partijen = () => (klaar ??= reeks(200).map((nr) => speelMee(X, nr)));

  test(`200 partijen (${X.naam}): de eindscores kloppen per categorie met de eigen teller`, () => {
    for (const { s, eigen } of partijen()) {
      assert.deepEqual(s.eind, eigen);
      s.sp.forEach((_, p) => assert.deepEqual(eindscore(X.R, s, p), eigen[p]));
    }
  });

  test(`200 partijen (${X.naam}): elke ronde klopt de telling en de verdeling van het doel`, () => {
    for (const { s, rondes } of partijen()) assert.deepEqual(s.uitslag, rondes.map((r) => r.uitslag));
  });

  test(`200 partijen (${X.naam}): 8, 7, 6 en 5 beurten per speler, telkens vanaf de volgende startspeler`, () => {
    for (const { n, rondes } of partijen()) {
      assert.equal(rondes.length, 4);
      // De eerste beurt van een ronde start in dezelfde stap als het doel van de vorige ronde.
      const beurten = rondes.flatMap((r) => r.ev.filter((e) => e.e === 'beurt').map((e) => e.p));
      const verwacht = [8, 7, 6, 5].flatMap((k, r) => reeks(k * n).map((i) => (rondes[r].start + i) % n));
      assert.deepEqual(beurten, verwacht);
    }
  });

  test(`200 partijen (${X.naam}): elke groenblauwe kracht werkt één keer per ronde, na de laatste beurt en voor het doel`, () => {
    let keer = 0;
    for (const { rondes } of partijen()) {
      for (const r of rondes) {
        const laatste = r.ev.findLastIndex((e) => e.e === 'eindeBeurt');
        const doel = r.ev.findIndex((e) => e.e === 'doel');
        const waar = r.ev.map((e, i) => (e.e === 'kracht' && e.kl === 'blauw' ? i : -1)).filter((i) => i >= 0);
        // De volgorde van de spelers ligt vast, binnen een academie kiest de speler zelf.
        assert.deepEqual(waar.map((i) => r.ev[i].p), r.blauw.map((x) => +x.split(':')[0]));
        assert.deepEqual(waar.map((i) => `${r.ev[i].p}:${r.ev[i].c}`).sort(), r.blauw.slice().sort());
        assert.ok(waar.every((i) => i > laatste && i < doel));
        keer += waar.length;
      }
    }
    if (X === WIN) assert.equal(keer, 0, 'het basisspel heeft geen groenblauwe krachten');
    else assert.ok(keer > 50, `maar ${keer} keer gebeurd`);
  });

  test(`200 partijen (${X.naam}): winnaars en gelijke standen kloppen`, () => {
    for (const { s, eigen } of partijen()) assert.deepEqual(winnaars(s.eind), besten(eigen));
  });

  test(`200 partijen (${X.naam}): alle categorieën, doelen en gelijke standen kwamen echt voor`, () => {
    const alle = partijen();
    const scores = alle.flatMap((v) => v.eigen);
    for (const wat of ['kaarten', 'bonus', 'doelen', 'eieren', 'opgeslagen', 'geciteerd', ...(X === ACA ? ['overig'] : [])]) {
      assert.ok(scores.filter((e) => e[wat] > 0).length > 20, wat);
    }
    assert.equal(new Set(alle.flatMap((v) => v.s.doelen)).size, 16);
    const tel = alle.flatMap((v) => v.rondes.map((r) => r.uitslag.tel));
    assert.ok(tel.filter((t) => t.filter((x) => x === Math.max(...t)).length > 1 && Math.max(...t) > 0).length > 20, 'gelijke stand');
    assert.ok(tel.filter((t) => t.includes(0)).length > 20, 'iemand met 0');
    assert.ok(som(alle.map((v) => v.standen)) > 50000);
  });
}
