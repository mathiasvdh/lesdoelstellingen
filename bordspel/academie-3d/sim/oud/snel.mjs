// ============================================================
// Snelle kopie van een partij, voor bots die vooruitkijken.
//
// Een kopie van de echte engine (Partij.kopie) is juist maar traag: elke kracht wordt
// telkens opnieuw uit de kaarttekst gelezen. De zoeker speelt per partij tienduizenden
// partijen uit. Daarom staat hier dezelfde toestand in een platte rij getallen. Kopiëren
// is dan een enkele opdracht, en er is niets dat gedeeld en per ongeluk gewijzigd wordt.
//
// Dit bestand mag geen eigen regels hebben. Het volgt game.js en de flow uit adapter.mjs,
// met inbegrip van de fouten, en gebruikt het toeval in dezelfde volgorde. test.mjs speelt
// partijen op beide engines tegelijk en vergelijkt na elke beurt alle getallen. De gemeten
// partijen zelf lopen altijd op de echte engine.
// ============================================================

import {
  ALL_CARDS, ALL_LEVENSWERK, ALL_ROUND_GOALS, BOOK_COST_PER_COLUMN, IDEA_TYPES, Motor, RIJEN,
  LEZEN_BENEFITS, SCHRIJVEN_BENEFITS, SPREKEN_BENEFITS, ROW_TO_SKILL, TURNS_PER_ROUND,
} from './adapter.mjs';

export const AANTAL = ALL_CARDS.length;
export const NR_OP_ID = new Map(ALL_CARDS.map((c, i) => [c.id, i]));
export const JOKER = 5; // dobbelsteen 0 tot 4 is een idee, 5 is de joker

// ------------------------------------------------------------
// Plaatsen in de rij getallen.
// ------------------------------------------------------------
export const N = 0;
export const SOLO = 1;
export const RONDE = 2;
export const BEURT = 3; // stoel aan de beurt
export const KLAAR = 4;
export const TOEVAL = 5;
export const STAPEL_N = 6;
export const OPEN_N = 7;
export const OPEN = 8; // 3 kaarten
export const BIEB = 11; // 5 dobbelstenen
export const DOEL = 16; // 4 rondedoelen
export const STAPEL = 20;
export const SPELERS = STAPEL + AANTAL;
// Per speler, vanaf plaatsVan(stoel):
export const IDEE = 0; // 5 soorten
export const BLOKJES = 5;
export const BOEKEN = 6; // totaal op het bord
export const GECITEERD = 7;
export const DOELPUNTEN = 8;
export const LW = 9;
export const HAND_N = 10;
export const RIJ_N = 11; // 3 rijen
export const KAART = 14; // 3 x 5 plaatsen
export const GELEGD = 29; // boeken per plaats, 3 x 5
export const HAND = 44;
export const LENGTE = HAND + AANTAL;
export const plaatsVan = (stoel) => SPELERS + stoel * LENGTE;
export const nieuw = (n) => new Int32Array(SPELERS + n * LENGTE);

// ------------------------------------------------------------
// Kaarten als tabellen.
// ------------------------------------------------------------
export const TRADITIES = ['contemplatief', 'empirisch', 'dialectisch', 'normatief', 'eclectisch'];
const ECLECTISCH = 4;
export const TYPES = ['wit', 'bruin', 'roze', 'groenblauw', 'geel'];
export const [WIT, BRUIN, ROZE, GROENBLAUW, GEEL] = [0, 1, 2, 3, 4];
const tabel = (f, breedte = 1) => {
  const t = new Int32Array(AANTAL * breedte);
  ALL_CARDS.forEach((c, i) => { [f(c, i)].flat().forEach((x, j) => { t[i * breedte + j] = x; }); });
  return t;
};
export const VP = tabel((c) => c.vp);
export const CAP = tabel((c) => c.boek_capaciteit);
export const TRAD = tabel((c) => TRADITIES.indexOf(c.traditie));
export const INVLOED = tabel((c) => (c.invloed >= 5 ? 1 : 0));
export const TYPE = tabel((c) => TYPES.indexOf(c.kracht_type));
export const KOST_N = tabel((c) => c.kosten.length);
export const KOST = tabel((c) => IDEA_TYPES.map((t) => c.kosten.filter((k) => k === t).length), 5);
// De engine betaalt de soorten in de volgorde waarin ze op de kaart staan.
const KOST_VOLGORDE = tabel((c) => {
  const v = [...new Set(c.kosten)].map((t) => IDEA_TYPES.indexOf(t));
  return [0, 1, 2, 3, 4].map((i) => (i < v.length ? v[i] : -1));
}, 5);
// Rijen waarin de kaart mag, als bits: lezen 1, schrijven 2, spreken 4.
export const MAG = tabel((c) => RIJEN.reduce((a, r, i) => a | (c.vaardigheden.includes(ROW_TO_SKILL[r]) ? 1 << i : 0), 0));
export const KOLOMKOST = Int32Array.from(BOOK_COST_PER_COLUMN);
export const BAAT = Int32Array.from([
  ...LEZEN_BENEFITS.map((x) => x.ideas), ...SCHRIJVEN_BENEFITS.map((x) => x.books), ...SPREKEN_BENEFITS.map((x) => x.cards),
]); // rij * 6 + aantal filosofen
export const RUIL = Int32Array.from([...LEZEN_BENEFITS, ...SCHRIJVEN_BENEFITS, ...SPREKEN_BENEFITS].map((x) => (x.conversion ? 1 : 0)));
export const BEURTEN = Int32Array.from(TURNS_PER_ROUND);

// Wat een kracht echt doet, wordt niet uit de tekst overgetikt maar aan de engine zelf
// gevraagd: we voeren de echte executePower uit met basisfuncties die alleen noteren.
function meetKracht(card) {
  const soorten = [...IDEA_TYPES, 'willekeurig', 'keuze'];
  const uit = { trek: 0, boekZelf: 0, hergooi: 0 };
  const spion = Object.create(Motor);
  spion.drawCards = (n) => { uit.trek += n; };
  spion.autoPlaceBook = () => { uit.boekZelf++; return true; };
  spion.rollLibrary = () => { uit.hergooi++; };
  spion.randomIdeaType = () => 'willekeurig';
  spion.bestIdeaType = () => 'keuze';
  spion.findCardRow = () => 'lezen';
  spion.deck = Array(20).fill(null);
  const buur = { books: 0, boek_capaciteit: 99 };
  const p = {
    ideas: Object.fromEntries(soorten.map((s) => [s, 0])),
    board: { lezen: [buur], schrijven: [], spreken: [] },
    hand: [], booksOnBoard: 0, tuckedCards: 0, cachedIdeas: 0,
  };
  spion.players = { x: p };
  const zelf = { ...card, books: 0, tucked: 0, cached: 0 };
  spion.executePower(zelf, card.kracht_type, 'x');
  return { ...uit, ideeen: soorten.map((s) => p.ideas[s]), boekRij: buur.books, citeer: zelf.tucked, bewaar: zelf.cached };
}
const LEEG = { trek: 0, boekZelf: 0, hergooi: 0, ideeen: [0, 0, 0, 0, 0, 0, 0], boekRij: 0, citeer: 0, bewaar: 0 };
export const KRACHT = ALL_CARDS.map((c) => (c.kracht_type === 'geel' ? LEEG : meetKracht(c)));
if (KRACHT.some((k) => k.bewaar)) throw new Error('er is nu een kaart die ideeën bewaart: snel.mjs moet dat leren');
const K_VAST = tabel((c, i) => KRACHT[i].ideeen.slice(0, 5), 5);
const K_VAST_N = tabel((c, i) => KRACHT[i].ideeen.slice(0, 5).reduce((a, x) => a + x, 0));
const K_WILLEKEURIG = tabel((c, i) => KRACHT[i].ideeen[5]);
const K_KEUZE = tabel((c, i) => KRACHT[i].ideeen[6]);
export const K_IDEEEN = tabel((c, i) => KRACHT[i].ideeen.reduce((a, x) => a + x, 0));
export const K_TREK = tabel((c, i) => KRACHT[i].trek);
export const K_BOEK = tabel((c, i) => KRACHT[i].boekZelf);
export const K_BOEKRIJ = tabel((c, i) => KRACHT[i].boekRij);
export const K_CITEER = tabel((c, i) => KRACHT[i].citeer);
const K_HERGOOI = tabel((c, i) => KRACHT[i].hergooi);
const K_WERKT = tabel((c, i) => (K_IDEEEN[i] || K_TREK[i] || K_BOEK[i] || K_BOEKRIJ[i] || K_CITEER[i] || K_HERGOOI[i] ? 1 : 0));

const GEEL_TEKST = [
  'rij lezen', 'rij schrijven', 'rij spreken', 'per 2 boeken', 'dezelfde traditie als deze',
  'per 3 idee', 'elke rij', 'referenties', '4+ filosofen van dezelfde traditie',
];
export const GEELCODE = tabel((c) => (c.kracht_type === 'geel' ? GEEL_TEKST.findIndex((t) => c.kracht.toLowerCase().includes(t)) : -1));

export const DOELEN = ALL_ROUND_GOALS.map((g) => g.scoreFn);
export const LEVENSWERKEN = ALL_LEVENSWERK.map((g) => g.scoreFn);
const D = Object.fromEntries(DOELEN.map((s, i) => [s, i]));
const L = Object.fromEntries(LEVENSWERKEN.map((s, i) => [s, i]));

// ------------------------------------------------------------
// Toeval en kleine hulpfuncties.
// ------------------------------------------------------------
export function trek01(b) {
  const a = (b[TOEVAL] + 0x6d2b79f5) | 0;
  b[TOEVAL] = a;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const trekGeheel = (b, n) => Math.floor(trek01(b) * n);

function gooiBieb(b) {
  for (let i = 0; i < 5; i++) b[BIEB + i] = Math.floor(trek01(b) * 6);
}

// bestIdeaType: het idee waarvan de speler er het minst heeft, bij gelijke stand het eerste.
export function minsteIdee(b, P) {
  let t = 0;
  for (let i = 1; i < 5; i++) if (b[P + i] < b[P + t]) t = i;
  return t;
}

export function trekStapel(b, P) {
  if (b[STAPEL_N] > 0) {
    b[P + HAND + b[P + HAND_N]++] = b[STAPEL + --b[STAPEL_N]];
    return true;
  }
  return false;
}

export function trekOpen(b, P, i) {
  if (i < 0 || i >= b[OPEN_N]) return false;
  b[P + HAND + b[P + HAND_N]++] = b[OPEN + i];
  if (b[STAPEL_N] > 0) {
    b[OPEN + i] = b[STAPEL + --b[STAPEL_N]];
  } else {
    for (let j = i; j < b[OPEN_N] - 1; j++) b[OPEN + j] = b[OPEN + j + 1];
    b[OPEN_N]--;
  }
  return true;
}

// takeFromLibrary: het idee pakken en de dobbelsteen meteen opnieuw gooien.
export function neemSteen(b, P, i, als) {
  const steen = b[BIEB + i];
  b[P + (steen === JOKER ? als : steen)]++;
  b[BIEB + i] = Math.floor(trek01(b) * 6);
}

export function legBoekOp(b, P, plek) {
  if (b[P + GELEGD + plek] >= CAP[b[P + KAART + plek]]) return false;
  b[P + GELEGD + plek]++;
  b[P + BOEKEN]++;
  return true;
}

// autoPlaceBook: eerst op de kaart zelf, anders op de eerste kaart met ruimte.
function legBoekZelf(b, P, plek) {
  if (legBoekOp(b, P, plek)) return;
  for (let r = 0; r < 3; r++) {
    const k = b[P + RIJ_N + r];
    for (let i = 0; i < k; i++) if (legBoekOp(b, P, r * 5 + i)) return;
  }
}

// removeBooks: de engine kiest zelf, vanaf de eerste kaart in Lezen.
function haalBoeken(b, P, aantal) {
  for (let r = 0; r < 3; r++) {
    const k = b[P + RIJ_N + r];
    for (let i = 0; i < k; i++) {
      const plek = P + GELEGD + r * 5 + i;
      while (b[plek] > 0 && aantal > 0) {
        b[plek]--;
        b[P + BOEKEN]--;
        aantal--;
      }
      if (aantal <= 0) return;
    }
  }
}

// ------------------------------------------------------------
// Krachten, in de volgorde van executePower.
// ------------------------------------------------------------
function voerKrachtUit(b, P, plek) {
  const c = b[P + KAART + plek];
  if (!K_WERKT[c]) return;
  if (K_VAST_N[c]) for (let t = 0; t < 5; t++) b[P + t] += K_VAST[c * 5 + t];
  for (let i = K_WILLEKEURIG[c]; i > 0; i--) b[P + Math.floor(trek01(b) * 5)]++;
  for (let i = K_KEUZE[c]; i > 0; i--) b[P + minsteIdee(b, P)]++;
  for (let i = K_TREK[c]; i > 0; i--) trekStapel(b, P);
  if (K_BOEKRIJ[c]) {
    const r = Math.floor(plek / 5);
    for (let i = 0; i < b[P + RIJ_N + r]; i++) for (let j = K_BOEKRIJ[c]; j > 0; j--) legBoekOp(b, P, r * 5 + i);
  }
  for (let i = K_BOEK[c]; i > 0; i--) legBoekZelf(b, P, plek);
  for (let i = K_CITEER[c]; i > 0; i--) {
    if (b[STAPEL_N] > 0) {
      b[STAPEL_N]--;
      b[P + GECITEERD]++;
    }
  }
  if (K_HERGOOI[c]) gooiBieb(b);
}

function doeType(b, P, type) {
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < b[P + RIJ_N + r]; i++) if (TYPE[b[P + KAART + r * 5 + i]] === type) voerKrachtUit(b, P, r * 5 + i);
  }
}

// ------------------------------------------------------------
// Aanstellen.
// ------------------------------------------------------------
// canPlacePhilosopher telt het overschot over alle soorten samen. placePhilosopher kan bij een
// ruil alleen twee ideeën van dezelfde soort betalen. Wie een overschot van twee verschillende
// ideeën heeft, mag dus plaatsen en betaalt het tekort niet. Dat blijft hier zo.
export function kanBetalen(b, P, c) {
  let tekort = 0;
  let over = 0;
  for (let t = 0; t < 5; t++) {
    const d = b[P + t] - KOST[c * 5 + t];
    if (d < 0) tekort -= d;
    else over += d;
  }
  return tekort === 0 || over >> 1 >= tekort;
}

export function kanAanstellen(b, P, c, rij) {
  if (!((MAG[c] >> rij) & 1)) return false;
  const k = b[P + RIJ_N + rij];
  if (k >= 5 || b[P + BOEKEN] < KOLOMKOST[k]) return false;
  return kanBetalen(b, P, c);
}

function betaal(b, P, c) {
  for (let i = 0; i < 5; i++) {
    const t = KOST_VOLGORDE[c * 5 + i];
    if (t < 0) return;
    const nodig = KOST[c * 5 + t];
    const recht = Math.min(b[P + t], nodig);
    b[P + t] -= recht;
    let rest = nodig - recht;
    for (let u = 0; u < 5 && rest > 0; u++) {
      while (rest > 0 && b[P + u] >= 2) {
        b[P + u] -= 2;
        rest--;
      }
    }
  }
}

// h is de plaats van de kaart in de hand.
export function stelAan(b, P, h, rij) {
  const c = b[P + HAND + h];
  betaal(b, P, c);
  const k = b[P + RIJ_N + rij];
  if (KOLOMKOST[k] > 0) haalBoeken(b, P, KOLOMKOST[k]);
  const eind = P + HAND + --b[P + HAND_N];
  for (let i = P + HAND + h; i < eind; i++) b[i] = b[i + 1];
  const plek = rij * 5 + k;
  b[P + KAART + plek] = c;
  b[P + GELEGD + plek] = 0;
  b[P + RIJ_N + rij]++;
  if (TYPE[c] === WIT) voerKrachtUit(b, P, plek);
  if (!b[SOLO]) {
    for (let s = 0; s < b[N]; s++) if (plaatsVan(s) !== P) doeType(b, plaatsVan(s), ROZE);
  }
  sluitBeurt(b, P);
}

// ------------------------------------------------------------
// Einde van een rij-actie, een beurt en een ronde.
// ------------------------------------------------------------
export function sluitRijActie(b, P, rij) {
  for (let i = b[P + RIJ_N + rij] - 1; i >= 0; i--) {
    if (TYPE[b[P + KAART + rij * 5 + i]] === BRUIN) voerKrachtUit(b, P, rij * 5 + i);
  }
  sluitBeurt(b, P);
}

function sluitBeurt(b, P) {
  b[P + BLOKJES]--;
  const n = b[N];
  let nog = false;
  for (let s = 0; s < n; s++) if (b[plaatsVan(s) + BLOKJES] > 0) nog = true;
  if (!nog) {
    sluitRonde(b);
    return;
  }
  do b[BEURT] = (b[BEURT] + 1) % n; while (b[plaatsVan(b[BEURT]) + BLOKJES] <= 0);
}

function sluitRonde(b) {
  const n = b[N];
  const doel = b[DOEL + b[RONDE]];
  for (let s = 0; s < n; s++) b[plaatsVan(s) + DOELPUNTEN] += doelScore(b, plaatsVan(s), doel);
  for (let s = 0; s < n; s++) doeType(b, plaatsVan(s), GROENBLAUW);
  b[OPEN_N] = 0;
  while (b[OPEN_N] < 3 && b[STAPEL_N] > 0) b[OPEN + b[OPEN_N]++] = b[STAPEL + --b[STAPEL_N]];
  b[RONDE]++;
  if (b[RONDE] >= 4) {
    b[KLAAR] = 1;
    return;
  }
  b[BEURT] = 0;
  for (let s = 0; s < n; s++) b[plaatsVan(s) + BLOKJES] = BEURTEN[b[RONDE]];
}

// ------------------------------------------------------------
// Punten.
// ------------------------------------------------------------
function tel(b, P, f) {
  let x = 0;
  for (let r = 0; r < 3; r++) for (let i = 0; i < b[P + RIJ_N + r]; i++) if (f(b[P + KAART + r * 5 + i], b[P + GELEGD + r * 5 + i])) x++;
  return x;
}
const metBoek = (b, P, trad) => tel(b, P, (c, boeken) => boeken > 0 && (TRAD[c] === trad || TRAD[c] === ECLECTISCH));
const kleinsteRij = (b, P) => Math.min(b[P + RIJ_N], b[P + RIJ_N + 1], b[P + RIJ_N + 2]);

export function doelScore(b, P, doel) {
  switch (doel) {
    case D.spreken_count: return b[P + RIJ_N + 2];
    case D.books_count: return b[P + BOEKEN];
    case D.empirisch_books: return metBoek(b, P, 1);
    case D.contemplatief_books: return metBoek(b, P, 0);
    case D.lezen_count: return b[P + RIJ_N];
    case D.tucked_count: return b[P + GECITEERD];
    case D.schrijven_count: return b[P + RIJ_N + 1];
    case D.cached_count: return 0;
    case D.dialectisch_books: return metBoek(b, P, 2);
    case D.normatief_books: return metBoek(b, P, 3);
    case D.min_row: return kleinsteRij(b, P);
    case D.high_influence: return tel(b, P, (c) => INVLOED[c]);
    default: throw new Error(`onbekend doel ${doel}`);
  }
}

const perTraditie = (b, P) => TRADITIES.map((_, t) => tel(b, P, (c) => TRAD[c] === t));

export function levenswerkScore(b, P) {
  switch (b[P + LW]) {
    case L.same_traditie_4: return Math.max(...perTraditie(b, P)) >= 4 ? 5 : 0;
    case L.lezen_4: return b[P + RIJ_N] >= 4 ? 5 : 0;
    case L.all_tradities: return perTraditie(b, P).slice(0, 4).every((x) => x > 0) ? 7 : 0;
    case L.books_8: return b[P + BOEKEN] >= 8 ? 5 : 0;
    case L.tucked_5: return b[P + GECITEERD] >= 5 ? 5 : 0;
    case L.all_rows_3: return kleinsteRij(b, P) >= 3 ? 8 : 0;
    case L.free_4: return tel(b, P, (c) => KOST_N[c] === 0) >= 4 ? 4 : 0;
    case L.expensive_3: return tel(b, P, (c) => KOST_N[c] >= 3) >= 3 ? 7 : 0;
    case L.schrijven_4: return b[P + RIJ_N + 1] >= 4 ? 5 : 0;
    case L.spreken_4: return b[P + RIJ_N + 2] >= 4 ? 5 : 0;
    case L.empirisch_3: return tel(b, P, (c) => TRAD[c] === 1) >= 3 ? 5 : 0;
    case L.dialectisch_3: return tel(b, P, (c) => TRAD[c] === 2) >= 3 ? 5 : 0;
    case L.cached_4: return 0;
    case L.full_books_3: return tel(b, P, (c, boeken) => CAP[c] > 0 && boeken >= CAP[c]) >= 3 ? 5 : 0;
    default: throw new Error(`onbekend levenswerk ${b[P + LW]}`);
  }
}

function geleScore(b, P, c) {
  switch (GEELCODE[c]) {
    case 0: return b[P + RIJ_N];
    case 1: return b[P + RIJ_N + 1];
    case 2: return b[P + RIJ_N + 2];
    case 3: return b[P + BOEKEN] >> 1;
    case 4: return tel(b, P, (x) => TRAD[x] === TRAD[c]);
    case 5: return Math.floor((b[P] + b[P + 1] + b[P + 2] + b[P + 3] + b[P + 4]) / 3);
    case 6: return kleinsteRij(b, P) > 0 ? 2 : 0;
    case 7: return b[P + GECITEERD] >> 1;
    case 8: return Math.max(...perTraditie(b, P)) >= 4 ? 2 : 0;
    default: return 0;
  }
}

// calculateScore(...).total
export function punten(b, P) {
  let som = b[P + BOEKEN] + b[P + GECITEERD] + b[P + DOELPUNTEN] + levenswerkScore(b, P);
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < b[P + RIJ_N + r]; i++) {
      const c = b[P + KAART + r * 5 + i];
      som += VP[c];
      if (TYPE[c] === GEEL) som += geleScore(b, P, c);
    }
  }
  return som;
}

// ------------------------------------------------------------
// Van de echte engine naar de rij getallen.
// ------------------------------------------------------------
const GOAL_NR = new Map(ALL_ROUND_GOALS.map((g, i) => [g.id, i]));
const LW_NR = new Map(ALL_LEVENSWERK.map((g, i) => [g.id, i]));

export function uitPartij(partij, b = nieuw(partij.n)) {
  const { G, ids, n } = partij;
  b[N] = n;
  b[SOLO] = partij.solo ? 1 : 0;
  b[RONDE] = G.round;
  b[BEURT] = G.currentPlayerIndex;
  b[KLAAR] = G.gameOver ? 1 : 0;
  b[TOEVAL] = partij.toeval.a;
  b[STAPEL_N] = G.deck.length;
  G.deck.forEach((c, i) => { b[STAPEL + i] = NR_OP_ID.get(c.id); });
  b[OPEN_N] = G.openCards.length;
  G.openCards.forEach((c, i) => { b[OPEN + i] = NR_OP_ID.get(c.id); });
  G.library.forEach((t, i) => { b[BIEB + i] = t === 'wild' ? JOKER : IDEA_TYPES.indexOf(t); });
  G.roundGoals.forEach((g, i) => { b[DOEL + i] = GOAL_NR.get(g.id); });
  ids.forEach((id, s) => {
    const p = G.players[id];
    const P = plaatsVan(s);
    IDEA_TYPES.forEach((t, i) => { b[P + i] = p.ideas[t]; });
    b[P + BLOKJES] = p.cubesLeft;
    b[P + BOEKEN] = p.booksOnBoard;
    b[P + GECITEERD] = p.tuckedCards;
    b[P + DOELPUNTEN] = G.roundGoalScores[id].reduce((x, y) => x + y, 0);
    b[P + LW] = LW_NR.get(p.levenswerkId);
    b[P + HAND_N] = p.hand.length;
    p.hand.forEach((c, i) => { b[P + HAND + i] = NR_OP_ID.get(c.id); });
    RIJEN.forEach((rij, r) => {
      b[P + RIJ_N + r] = p.board[rij].length;
      p.board[rij].forEach((c, i) => {
        b[P + KAART + r * 5 + i] = NR_OP_ID.get(c.id);
        b[P + GELEGD + r * 5 + i] = c.books;
      });
    });
  });
  return b;
}

// Alleen wat betekenis heeft (lege plaatsen kunnen oude getallen bevatten), om te vergelijken.
export function inhoud(b) {
  const lijst = (van, k) => [...b.subarray(van, van + k)];
  return JSON.stringify({
    kop: lijst(0, STAPEL_N), stapel: lijst(STAPEL, b[STAPEL_N]), open: lijst(OPEN, b[OPEN_N]), rest: lijst(BIEB, STAPEL - BIEB),
    spelers: Array.from({ length: b[N] }, (_, s) => {
      const P = plaatsVan(s);
      return {
        kop: lijst(P, KAART),
        hand: lijst(P + HAND, b[P + HAND_N]),
        rijen: [0, 1, 2].map((r) => [lijst(P + KAART + r * 5, b[P + RIJ_N + r]), lijst(P + GELEGD + r * 5, b[P + RIJ_N + r])]),
      };
    }),
  });
}

// Wat een speler niet kan weten, opnieuw verdelen. De stapel en de handen van de anderen
// worden samen geschud, de dobbelstenen krijgen een nieuwe startwaarde, en de doelen van de
// volgende rondes worden opnieuw geloot (het scherm toont enkel het doel van deze ronde).
// Zo kijkt een bot die vooruit speelt niet stiekem in de stapel of in andermans hand.
const pot = new Int32Array(AANTAL);
export function schudOnbekend(b, stoel, startwaarde) {
  b[TOEVAL] = startwaarde;
  const m = b[STAPEL_N];
  let k = m;
  for (let i = 0; i < m; i++) pot[i] = b[STAPEL + i];
  for (let s = 0; s < b[N]; s++) {
    if (s === stoel) continue;
    const P = plaatsVan(s);
    for (let i = 0; i < b[P + HAND_N]; i++) pot[k++] = b[P + HAND + i];
  }
  for (let i = k - 1; i > 0; i--) {
    const j = Math.floor(trek01(b) * (i + 1));
    const x = pot[i];
    pot[i] = pot[j];
    pot[j] = x;
  }
  for (let i = 0; i < m; i++) b[STAPEL + i] = pot[i];
  k = m;
  for (let s = 0; s < b[N]; s++) {
    if (s === stoel) continue;
    const P = plaatsVan(s);
    for (let i = 0; i < b[P + HAND_N]; i++) b[P + HAND + i] = pot[k++];
  }
  for (let r = b[RONDE] + 1; r < 4; r++) {
    let doel;
    let dubbel;
    do {
      doel = Math.floor(trek01(b) * DOELEN.length);
      dubbel = false;
      for (let q = 0; q < r; q++) if (b[DOEL + q] === doel) dubbel = true;
    } while (dubbel);
    b[DOEL + r] = doel;
  }
}
