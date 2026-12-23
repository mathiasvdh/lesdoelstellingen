// ============================================================
// Drie soorten bots voor de bestaande De Academie.
//
//   willekeurig   kiest gelijk verdeeld uit de wettige hoofdacties (elke combinatie van kaart
//                 en rij is een aparte optie, plus Lezen, Schrijven en Spreken) en willekeurig
//                 in alle deelkeuzes.
//   vuistregel    vaste regels (zie maakRegels), met een instelbare kans epsilon op een
//                 willekeurige hoofdactie.
//   zoeker        speelt elke mogelijke hoofdactie K keer uit met vuistregel (epsilon 0,15)
//                 voor alle spelers en kiest de actie met het beste gemiddelde verschil met de
//                 sterkste tegenstander.
//
// Een bot is een "kiezer" zoals beschreven in adapter.mjs. Elke bot heeft een eigen
// toevalsgenerator, los van die van de partij.
//
// De bots weten alleen wat een speler op het scherm kan zien: dus niet welke rondedoelen
// nog komen, welke kaarten in de stapel zitten of wat de anderen in de hand hebben.
// Ze kennen wel de echte werking van de krachten, dus ook welke kaartteksten niets doen.
// ============================================================

import { ALL_CARDS, ALL_LEVENSWERK, IDEA_TYPES, RIJEN, Toeval } from './adapter.mjs';
import * as S from './snel.mjs';

const {
  AANTAL, BIEB, BLOKJES, BOEKEN, CAP, DOEL, GELEGD, HAND, HAND_N, JOKER, KAART, KLAAR, KOLOMKOST, KOST, KOST_N,
  LW, MAG, N, NR_OP_ID, OPEN, OPEN_N, RIJ_N, RONDE, SOLO, STAPEL_N, TRAD, TYPE, VP, BRUIN, WIT, ROZE, GROENBLAUW, GEEL,
  BAAT, BEURT, BEURTEN, K_BOEK, K_BOEKRIJ, K_CITEER, K_IDEEEN, K_TREK, GEELCODE, INVLOED, RUIL, plaatsVan, trek01,
} = S;

// ============================================================
// Willekeurig
// ============================================================
export class Willekeurig {
  constructor(seed) {
    this.naam = 'willekeurig';
    this.t = new Toeval(seed);
  }

  // Elke combinatie van 5 uit de 10 (5 kaarten en 5 ideeën) is even waarschijnlijk.
  opzet(partij, stoel) {
    const tien = [...partij.startkaarten[stoel].map((c) => c.id), ...IDEA_TYPES];
    for (let i = 9; i > 0; i--) {
      const j = this.t.geheel(i + 1);
      [tien[i], tien[j]] = [tien[j], tien[i]];
    }
    const vijf = tien.slice(0, 5);
    return {
      kaarten: vijf.filter((x) => typeof x === 'number'),
      ideeen: vijf.filter((x) => typeof x === 'string'),
      levenswerk: this.t.kies(partij.levenswerkOpties(stoel)).id,
    };
  }

  actie(partij, stoel) {
    return this.t.kies(partij.hoofdacties(stoel));
  }

  steen(partij, stoel, gekozen) {
    const bieb = partij.G.library;
    const index = this.t.kies(bieb.map((_, i) => i).filter((i) => !gekozen.some((k) => k.index === i)));
    return { index, als: bieb[index] === 'wild' ? this.t.kies(IDEA_TYPES) : bieb[index] };
  }

  boek(partij, stoel) {
    return this.t.kies(partij.metRuimte(stoel)).id;
  }

  kaart(partij) {
    return this.t.geheel(partij.G.openCards.length + 1) - 1;
  }

  ruil() {
    return this.t.trek() < 0.5;
  }

  ruilKaart(partij, stoel) {
    return this.t.kies(partij.speler(stoel).hand).id;
  }

  ruilIdee(partij, stoel) {
    return this.t.kies(IDEA_TYPES.filter((t) => partij.speler(stoel).ideas[t] > 0));
  }

  ruilBoek(partij, stoel) {
    return this.t.kies(partij.bord(stoel).filter((c) => c.books > 0)).id;
  }
}

// ============================================================
// Vuistregels
//
// Waarde van een kaart = gedrukte punten (met de punten voor het doel van deze ronde en een
//   stap naar het levenswerk) + opbrengst van de kracht maal het aantal keer dat die nog kan
//   afgaan + ruimte voor boeken - de kost in ideeën en boeken.
//
// Ronde 1 tot 3, in deze volgorde:
//   1. aanstellen als de beste kaart die nu kan genoeg waard is voor deze ronde
//   2. een rij activeren die nu al veel oplevert (veel bruine krachten of veel boeken)
//   3. Lezen als er ideeën ontbreken voor een goede kaart in de hand
//   4. Schrijven als er alleen boeken ontbreken voor de kolomkost
//   5. Spreken als er geen bruikbare kaart in de hand zit
// Ronde 4: wat nu de meeste punten geeft, aanstellen of een rij (meestal Schrijven), tenzij
//   sparen voor een goede kaart per beurt meer opbrengt.
//
// De regels werken op de snelle kopie (snel.mjs), zodat de zoeker er partijen mee kan
// uitspelen. Een hoofdactie is hier een getal: plaats in de hand * 3 + rij voor aanstellen,
// en -1, -2, -3 voor Lezen, Schrijven en Spreken.
// ============================================================
const LEZEN = -1;
const SCHRIJVEN = -2;
const SPREKEN = -3;

// Eigen beurten die nog komen na de huidige ronde.
const NA = [0, 1, 2, 3].map((r) => BEURTEN.slice(r + 1).reduce((a, x) => a + x, 0));

const D = Object.fromEntries(S.DOELEN.map((s, i) => [s, i]));
const L = Object.fromEntries(S.LEVENSWERKEN.map((s, i) => [s, i]));
const DRIE = AANTAL * 3; // een waarde per kaart en rij

// Rondedoelen over een traditie met boeken: welke traditie, of -1. Eclectisch telt altijd mee.
const DOELTRAD = Int32Array.from(S.DOELEN, () => -1);
[D.contemplatief_books, D.empirisch_books, D.dialectisch_books, D.normatief_books].forEach((d, t) => { DOELTRAD[d] = t; });
const pastBij = (c, trad) => TRAD[c] === trad || TRAD[c] === 4;

// Punten die een plaatsing toevoegt aan een rondedoel. In deze engine is de score van een
// rondedoel gewoon het aantal zelf.
const DOELWINST = new Float64Array(S.DOELEN.length * DRIE);
for (let d = 0; d < S.DOELEN.length; d++) {
  for (let c = 0; c < AANTAL; c++) {
    for (let r = 0; r < 3; r++) {
      let w = 0;
      if (d === D.lezen_count) w = r === 0 ? 1 : 0;
      else if (d === D.schrijven_count) w = r === 1 ? 1 : 0;
      else if (d === D.spreken_count) w = r === 2 ? 1 : 0;
      else if (d === D.high_influence) w = INVLOED[c];
      else if (d === D.min_row) w = 1 / 3;
      else if (DOELTRAD[d] >= 0 && CAP[c] > 0 && pastBij(c, DOELTRAD[d])) w = 0.8;
      DOELWINST[d * DRIE + c * 3 + r] = w;
    }
  }
}

// Levenswerken die vragen om een aantal kaarten van een soort: hoeveel, voor hoeveel punten,
// en welke plaatsing telt mee. Voor de andere levenswerken stuurt de bot niet bij.
const LW_NODIG = new Int32Array(S.LEVENSWERKEN.length);
const LW_STAP = new Float64Array(S.LEVENSWERKEN.length);
const LW_TELT = new Uint8Array(S.LEVENSWERKEN.length * DRIE);
for (const [lw, nodig, punten, past] of [
  [L.lezen_4, 4, 5, (c, r) => r === 0],
  [L.schrijven_4, 4, 5, (c, r) => r === 1],
  [L.spreken_4, 4, 5, (c, r) => r === 2],
  [L.empirisch_3, 3, 5, (c) => TRAD[c] === 1],
  [L.dialectisch_3, 3, 5, (c) => TRAD[c] === 2],
  [L.expensive_3, 3, 7, (c) => KOST_N[c] >= 3],
  [L.free_4, 4, 4, (c) => KOST_N[c] === 0],
]) {
  LW_NODIG[lw] = nodig;
  LW_STAP[lw] = punten / nodig;
  for (let c = 0; c < AANTAL; c++) for (let r = 0; r < 3; r++) LW_TELT[lw * DRIE + c * 3 + r] = past(c, r) ? 1 : 0;
}

// De gewichten zijn niet met de hand gekozen. Ze zijn geijkt met zelfspel: telkens speelde een
// groep kandidaten duizenden partijen met 2 spelers tegen de vorige versie, op de snelle kopie,
// en gingen we verder met de beste (cross-entropy). Alleen "roze" is een vaste schatting.
export const GEWICHTEN = {
  idee: 1.32, // waarde van een idee
  kaart: 1.75, // waarde van een getrokken kaart
  boek: 0.5, // waarde van een boek uit een kracht
  ruimte: 0.17, // waarde van een plaats voor een boek
  ideekost: 1.8, // prijs van een betaald idee
  boekkost: 0.72, // prijs van een betaald boek
  plek: [0.62, 1.44, -0.62], // prijs van een plaats in een rij
  overvloed: 0.21, // hoe sterk de waarde van een idee daalt met de voorraad ideeën
  handvloed: 0.13, // hoe sterk de waarde van een kaart daalt met het aantal kaarten in de hand
  omslag: 14.29, // onder dit aantal resterende beurten daalt de waarde van ideeën, kaarten en ruimte
  rijdeel: [0.02, 0.44, 0.27], // deel van de latere beurten waarin een rij gebruikt wordt
  trouw: 0.47, // hoeveel vaker een rij gebruikt wordt als haar bruine krachten al sterk zijn
  roze: 0.35, // aanstellingen per beurt van een tegenstander
  doel: 0.52, // gewicht van punten voor het rondedoel
  levenswerk: 0.68, // gewicht van een stap naar het levenswerk
  geel: 0.75, // gewicht van de geschatte gele punten
  wacht: 2.13, // aftrek per ontbrekend idee of boek
  drempel: [4.16, 3.73, 3.12, -1.02], // regel 1: genoeg waard om nu aan te stellen, per ronde
  motor: [3.57, 5.41, 4.78], // regel 2: genoeg opbrengst om een rij te activeren, per ronde
  goed: [1.02, 6, 5.03], // regel 3 en 4: goed genoeg om voor te sparen, per ronde
  handvol: 5, // regel 5: met zoveel kaarten in de hand niet meer trekken
  stapel: 4.34, // geschatte waarde van een onbekende kaart
  stapelRest: 0.02, // en hoeveel die hoger ligt per beurt die nog komt
  opzetIdee: 3.46, // opzet: waarde van een startidee
  opzetTekort: 2.05, // opzet: aftrek per idee dat ontbreekt om alle gehouden kaarten te betalen
  opzetDaling: 0.45, // opzet: elke volgende kaart telt minder
};

// Punten die een gele kaart en een levenswerk gemiddeld opleveren. Gemeten met deze bot in 14.000
// partijen met 2 spelers, waarbij het levenswerk geloot werd. Volgorde van GEELCODE en van
// ALL_LEVENSWERK. Intellectueel Kapitalist is in deze engine niet haalbaar (geen enkele kaart
// bewaart ideeën), en De Verzamelaar haalde deze bot zo goed als nooit.
const GEEL_SCHAT = [2.2, 4.3, 3.6, 12.2, 2.7, 3.1, 2, 5, 1.4];
export const LW_SCHAT = [3.3, 2.4, 5, 5, 4.1, 3.8, 0, 5, 4.6, 4, 3.7, 3.1, 0, 4.5];

export function maakRegels(aanpassing = {}) {
  const g = { ...GEWICHTEN, ...aanpassing };
  const deelSom = g.rijdeel[0] + g.rijdeel[1] + g.rijdeel[2];

  // Punten die een kracht per keer opbrengt (citeren en boeken).
  const punt = new Float64Array(AANTAL);
  for (let c = 0; c < AANTAL; c++) punt[c] = K_CITEER[c] + K_BOEK[c] * g.boek;

  // ---------- het bord bekijken ----------
  // Deze waarden gelden voor de speler en de toestand van de laatste oproep van weeg().
  let ronde = 0;
  let rest = 0; // eigen beurten na deze
  let mf = 1; // wat materiaal nog waard is, van 0 tot 1
  let voorraad = 0; // alle ideeën samen
  let ideePrijs = 0;
  let ideeWaarde = 0;
  let kaartWaarde = 0;
  let doelPlaats = 0; // plaats van het huidige rondedoel in DOELWINST
  let boekWaarde = 1;
  let boekPrijs = 1;
  let ruimteWaarde = 0;
  let vrij = 0; // vrije plaatsen voor boeken
  let ontvangers = 0; // filosofen met ruimte
  let lwPlaats = -1; // plaats van het levenswerk in LW_TELT, of -1 als er niets te winnen is
  let lwStap = 0;
  let anderen = 0;
  const vrijInRij = new Int32Array(3);
  const rijWaarde = new Float64Array(3); // wat een rij activeren nu oplevert
  const rijKeer = new Float64Array(3); // hoe vaak de rij nog gebruikt zal worden

  function bekijkBord(b, P) {
    ronde = b[RONDE];
    rest = NA[ronde] + b[P + BLOKJES] - 1;
    mf = rest >= g.omslag ? 1 : rest / g.omslag;
    voorraad = b[P] + b[P + 1] + b[P + 2] + b[P + 3] + b[P + 4];
    const fi = mf / (1 + g.overvloed * voorraad);
    ideePrijs = g.ideekost * fi;
    ideeWaarde = g.idee * fi;
    kaartWaarde = g.kaart * mf / (1 + g.handvloed * b[P + HAND_N]);
    anderen = b[N] - 1;
    const doel = b[DOEL + ronde];
    doelPlaats = doel * DRIE;
    const extra = doel === D.books_count ? g.doel : 0;
    boekWaarde = 1 + extra;
    boekPrijs = g.boekkost + extra;
    ruimteWaarde = g.ruimte * mf;

    const lw = b[P + LW];
    let gehaald = 0;
    vrij = 0;
    ontvangers = 0;
    for (let r = 0; r < 3; r++) {
      const k = b[P + RIJ_N + r];
      let w = 0;
      let open = 0;
      let perOpen = 0;
      for (let i = 0; i < k; i++) {
        const c = b[P + KAART + r * 5 + i];
        const ruimte = CAP[c] - b[P + GELEGD + r * 5 + i];
        if (ruimte > 0) {
          vrij += ruimte;
          open++;
        }
        if (TYPE[c] === BRUIN) {
          w += punt[c] + K_IDEEEN[c] * ideeWaarde + K_TREK[c] * kaartWaarde;
          perOpen += K_BOEKRIJ[c];
        }
        gehaald += LW_TELT[lw * DRIE + c * 3 + r];
      }
      ontvangers += open;
      vrijInRij[r] = open;
      rijWaarde[r] = w + perOpen * open * boekWaarde;
    }
    lwPlaats = gehaald < LW_NODIG[lw] ? lw * DRIE : -1;
    lwStap = LW_STAP[lw] * g.levenswerk;
    let som = 0;
    for (let r = 0; r < 3; r++) som += rijKeer[r] = g.rijdeel[r] * (1 + g.trouw * rijWaarde[r]);
    for (let r = 0; r < 3; r++) rijKeer[r] *= rest * deelSom / som;
    rijWaarde[0] += BAAT[b[P + RIJ_N]] * ideeWaarde;
    rijWaarde[1] += Math.min(BAAT[6 + b[P + RIJ_N + 1]], ontvangers) * boekWaarde;
    rijWaarde[2] += BAAT[12 + b[P + RIJ_N + 2]] * kaartWaarde;
  }

  // ---------- een kaart beoordelen ----------
  let kNu = 0; // waarde in de beste rij waar de kaart nu kan
  let kRij = 0;
  let kStraks = 0; // waarde in de beste rij waarvoor nog iets ontbreekt
  let kIdee = 0; // ontbrekende ideeën
  let kBoek = 0; // ontbrekende boeken

  function beoordeel(b, P, c) {
    kNu = -1e9;
    kStraks = -1e9;
    const tekort = Math.max(0, KOST[c * 5] - b[P]) + Math.max(0, KOST[c * 5 + 1] - b[P + 1])
      + Math.max(0, KOST[c * 5 + 2] - b[P + 2]) + Math.max(0, KOST[c * 5 + 3] - b[P + 3])
      + Math.max(0, KOST[c * 5 + 4] - b[P + 4]);
    const over = voorraad - KOST_N[c] + tekort;
    const geruild = Math.min(tekort, over >> 1); // twee voor een
    const mist = tekort - geruild;
    const type = TYPE[c];
    const perKeer = punt[c] + K_IDEEEN[c] * ideeWaarde + K_TREK[c] * kaartWaarde;
    let v = VP[c] + CAP[c] * ruimteWaarde - (KOST_N[c] + geruild) * ideePrijs;
    if (type === WIT) v += perKeer;
    else if (type === GROENBLAUW) v += (4 - ronde) * perKeer;
    else if (type === ROZE) v += anderen * rest * g.roze * perKeer;
    else if (type === GEEL) v += GEEL_SCHAT[GEELCODE[c]] * g.geel;

    for (let r = 0; r < 3; r++) {
      if (!((MAG[c] >> r) & 1)) continue;
      const k = b[P + RIJ_N + r];
      if (k >= 5) continue;
      const kost = KOLOMKOST[k];
      let w = v - kost * boekPrijs - g.plek[r] * mf + DOELWINST[doelPlaats + c * 3 + r] * g.doel;
      if (type === BRUIN) w += rijKeer[r] * perKeer;
      if (K_BOEKRIJ[c]) w += (vrijInRij[r] + 1) * boekWaarde * (type === BRUIN ? rijKeer[r] * 0.6 : 1);
      if (lwPlaats >= 0 && LW_TELT[lwPlaats + c * 3 + r]) w += lwStap;
      const mistBoek = Math.max(0, kost - b[P + BOEKEN]);
      if (mist === 0 && mistBoek === 0) {
        if (w > kNu) {
          kNu = w;
          kRij = r;
        }
      } else if (mistBoek <= vrij) {
        w -= g.wacht * (mist + mistBoek);
        if (w > kStraks) {
          kStraks = w;
          kIdee = mist;
          kBoek = mistBoek;
        }
      }
    }
  }

  // ---------- de hand wegen ----------
  let nuV = 0; // beste kaart die nu kan
  let nuA = 0; // de hoofdactie daarvoor
  let straksV = 0; // beste kaart waarvoor nog iets ontbreekt
  let straksIdee = 0;
  let straksBoek = 0;
  let wensV = 0; // beste kaart waarvoor ideeën ontbreken: daarvoor kiezen we dobbelstenen
  let wensC = -1;

  function weeg(b, P) {
    bekijkBord(b, P);
    nuV = -1e9;
    nuA = SPREKEN;
    straksV = -1e9;
    straksIdee = 0;
    straksBoek = 0;
    wensV = -1e9;
    wensC = -1;
    const k = b[P + HAND_N];
    for (let h = 0; h < k; h++) {
      const c = b[P + HAND + h];
      beoordeel(b, P, c);
      if (kNu > nuV) {
        nuV = kNu;
        nuA = h * 3 + kRij;
      }
      if (kStraks > straksV) {
        straksV = kStraks;
        straksIdee = kIdee;
        straksBoek = kBoek;
      }
      if (kIdee > 0 && kStraks > wensV) {
        wensV = kStraks;
        wensC = c;
      }
    }
  }

  // ---------- de hoofdactie (roep eerst weeg() op) ----------
  function kies(b, P) {
    let m = 1; // de rij die nu het meest oplevert, bij gelijke stand Schrijven
    if (rijWaarde[0] > rijWaarde[m]) m = 0;
    if (rijWaarde[2] > rijWaarde[m]) m = 2;
    if (ronde === 3) {
      if (nuV >= rijWaarde[m] + g.drempel[3]) return nuA;
      const beurten = Math.ceil(straksIdee / BAAT[b[P + RIJ_N]]) + (straksBoek > 0 ? 1 : 0);
      if (beurten > 0 && beurten <= rest && straksV / (beurten + 1) > rijWaarde[m]) return straksIdee > 0 ? LEZEN : SCHRIJVEN;
      return -1 - m;
    }
    if (nuV >= g.drempel[ronde]) return nuA;
    if (rijWaarde[m] >= g.motor[ronde]) return -1 - m;
    if (straksV >= g.goed[ronde]) return straksIdee > 0 ? LEZEN : SCHRIJVEN;
    return b[P + HAND_N] >= g.handvol ? -1 - m : SPREKEN;
  }

  // ---------- deelkeuzes (roep eerst weeg() op) ----------
  // Een dobbelsteen: eerst wat ontbreekt voor de beste kaart in de hand, dan waar de hele hand
  // het meest om vraagt. "bezet" zijn bits van stenen die al gekozen zijn, "extra" de ideeën
  // die daarbij horen. Geeft steen * 8 + type.
  const wens = new Float64Array(5);
  function kiesSteen(b, P, bezet, extra) {
    for (let t = 0; t < 5; t++) wens[t] = -0.5 * (b[P + t] + extra[t]);
    for (let h = 0; h < b[P + HAND_N]; h++) {
      const c = b[P + HAND + h];
      for (let t = 0; t < 5; t++) wens[t] += KOST[c * 5 + t] * 0.5;
    }
    let top = 0;
    for (let t = 0; t < 5; t++) {
      if (wensC >= 0 && KOST[wensC * 5 + t] > b[P + t] + extra[t]) wens[t] += 100;
      if (wens[t] > wens[top]) top = t;
    }
    const joker = b[SOLO] ? S.minsteIdee(b, P) : top; // solo kiest de engine zelf
    let beste = -1;
    let besteW = -1e9;
    for (let i = 0; i < 5; i++) {
      if ((bezet >> i) & 1) continue;
      const w = b[BIEB + i] === JOKER ? wens[joker] - 0.01 : wens[b[BIEB + i]];
      if (w > besteW) {
        besteW = w;
        beste = i;
      }
    }
    return beste * 8 + (b[BIEB + beste] === JOKER ? joker : b[BIEB + beste]);
  }

  // Een boek: op de filosoof met de meeste ruimte, zodat er zoveel mogelijk filosofen blijven
  // die nog een boek kunnen krijgen. Een eerste boek gaat liefst naar de traditie van het
  // rondedoel. "extra" zijn boeken die al gepland zijn. Geeft de plaats op het bord.
  function kiesBoek(b, P, extra) {
    const trad = DOELTRAD[b[DOEL + b[RONDE]]];
    let beste = -1;
    let besteW = -1e9;
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < b[P + RIJ_N + r]; i++) {
        const plek = r * 5 + i;
        const c = b[P + KAART + plek];
        const ligt = b[P + GELEGD + plek] + extra[plek];
        let w = CAP[c] - ligt;
        if (w <= 0) continue;
        if (trad >= 0 && ligt === 0 && pastBij(c, trad)) w += 10;
        if (w > besteW) {
          besteW = w;
          beste = plek;
        }
      }
    }
    return beste;
  }

  // Een kaart: de beste open kaart als die beter is dan een onbekende, anders de stapel (-1).
  function kiesKaart(b, P, bezet) {
    let beste = -1;
    let besteW = b[STAPEL_N] > 0 ? g.stapel + g.stapelRest * rest : -2e9;
    for (let i = 0; i < b[OPEN_N]; i++) {
      if ((bezet >> i) & 1) continue;
      beoordeel(b, P, b[OPEN + i]);
      const w = Math.max(kNu, kStraks);
      if (w > besteW) {
        besteW = w;
        beste = i;
      }
    }
    return beste;
  }

  // Ruilen (enkel solo), geeft wat er ingeleverd wordt of -1. Een kaart voor een idee als een
  // goede kaart op ideeën wacht en de hand groot genoeg is: de slechtste kaart gaat weg. Een
  // idee voor een boek als er een idee over is na wat de hand vraagt, in de laatste beurten
  // altijd. Een boek voor een kaart nooit: een boek is een punt.
  function kiesRuil(b, P, soort) {
    let beste = -1;
    if (soort === 'kaart') {
      if (b[P + HAND_N] < 4 || wensC < 0) return -1;
      let laagst = 1e10;
      for (let h = 0; h < b[P + HAND_N]; h++) {
        beoordeel(b, P, b[P + HAND + h]);
        const w = Math.max(kNu, kStraks);
        if (w < laagst) {
          laagst = w;
          beste = h;
        }
      }
    } else if (soort === 'idee') {
      let meest = ronde === 3 && rest <= 1 ? -1e9 : 0;
      for (let t = 0; t < 5; t++) {
        if (b[P + t] === 0) continue;
        let vraag = 0;
        for (let h = 0; h < b[P + HAND_N]; h++) vraag = Math.max(vraag, KOST[b[P + HAND + h] * 5 + t]);
        if (b[P + t] - vraag > meest) {
          meest = b[P + t] - vraag;
          beste = t;
        }
      }
    }
    return beste;
  }

  // ---------- een hoofdactie uitvoeren op de snelle kopie, met de deelkeuzes van hierboven ----------
  // Zelfde volgorde als Partij.lees, schrijf en spreek in adapter.mjs. Roep eerst weeg() op.
  const extra = new Int32Array(15);
  const lijst = new Int32Array(5);

  function neemStenen(b, P, aantal) {
    extra.fill(0);
    let bezet = 0;
    for (let i = 0; i < aantal; i++) {
      const k = kiesSteen(b, P, bezet, extra);
      lijst[i] = k;
      bezet |= 1 << (k >> 3);
      extra[k & 7]++;
    }
    for (let i = 0; i < aantal; i++) S.neemSteen(b, P, lijst[i] >> 3, b[SOLO] ? S.minsteIdee(b, P) : lijst[i] & 7);
    extra.fill(0);
  }

  function neemKaarten(b, P, aantal) {
    if (b[SOLO]) {
      for (let i = 0; i < aantal; i++) {
        if (i > 0) weeg(b, P); // solo zit de vorige kaart al in de hand
        const k = kiesKaart(b, P, 0);
        if (k >= 0) S.trekOpen(b, P, k);
        else S.trekStapel(b, P);
      }
      return;
    }
    let bezet = 0;
    for (let i = 0; i < aantal; i++) {
      lijst[i] = kiesKaart(b, P, bezet);
      if (lijst[i] >= 0) bezet |= 1 << lijst[i];
    }
    for (let i = 0; i < aantal; i++) {
      if (lijst[i] >= 0) S.trekOpen(b, P, lijst[i]);
      else S.trekStapel(b, P);
    }
  }

  function voerUit(b, P, actie) {
    if (actie >= 0) {
      S.stelAan(b, P, Math.floor(actie / 3), actie % 3);
      return;
    }
    const rij = -1 - actie;
    const plaats = rij * 6 + b[P + RIJ_N + rij];
    const ruil = b[SOLO] && RUIL[plaats];
    if (rij === 0) {
      neemStenen(b, P, BAAT[plaats]);
      if (ruil) {
        weeg(b, P);
        const h = kiesRuil(b, P, 'kaart');
        if (h >= 0) {
          const eind = P + HAND + --b[P + HAND_N];
          for (let i = P + HAND + h; i < eind; i++) b[i] = b[i + 1];
          weeg(b, P);
          neemStenen(b, P, 1);
        }
      }
    } else if (rij === 1) {
      const aantal = Math.min(BAAT[plaats], ontvangers);
      for (let i = 0; i < aantal; i++) S.legBoekOp(b, P, kiesBoek(b, P, extra));
      if (ruil && aantal > 0 && vrij > aantal) {
        const t = kiesRuil(b, P, 'idee');
        if (t >= 0) {
          b[P + t]--;
          S.legBoekOp(b, P, kiesBoek(b, P, extra));
        }
      }
    } else {
      neemKaarten(b, P, BAAT[plaats]);
    }
    S.sluitRijActie(b, P, rij);
  }

  // ---------- een partij verder uitspelen ----------
  const opties = new Int32Array(DRIE);
  function wettig(b, P) {
    let k = 0;
    for (let h = 0; h < b[P + HAND_N]; h++) {
      const c = b[P + HAND + h];
      if (!S.kanBetalen(b, P, c)) continue;
      for (let r = 0; r < 3; r++) if (S.kanAanstellen(b, P, c, r)) opties[k++] = h * 3 + r;
    }
    opties[k++] = LEZEN;
    opties[k++] = SCHRIJVEN;
    opties[k++] = SPREKEN;
    return k;
  }

  function beurt(b, epsilon) {
    const P = plaatsVan(b[BEURT]);
    weeg(b, P);
    if (epsilon > 0 && trek01(b) < epsilon) voerUit(b, P, opties[Math.floor(trek01(b) * wettig(b, P))]);
    else voerUit(b, P, kies(b, P));
  }

  function speelUit(b, epsilon) {
    while (!b[KLAAR]) beurt(b, epsilon);
  }

  // ---------- opzet ----------
  // Weeg alle 32 combinaties van startkaarten. De overige plaatsen worden ideeën, eerst wat de
  // gehouden kaarten het meest vragen. Van de twee levenswerken wint het hoogste totaal.
  const leeg = S.nieuw(4);
  const waarde = new Float64Array(5);
  const vraag = new Int32Array(5);
  function opzet(kaarten, levenswerken, n) {
    const P = plaatsVan(0);
    let top = -1e9;
    let topMasker = 0;
    let topLw = 0;
    for (const lw of levenswerken) {
      leeg[N] = n;
      leeg[SOLO] = n === 1 ? 1 : 0;
      leeg[P + BLOKJES] = BEURTEN[0];
      leeg[P + LW] = lw;
      for (let r = 0; r < 4; r++) leeg[DOEL + r] = D.cached_count; // het rondedoel is nog onbekend
      for (let t = 0; t < 5; t++) leeg[P + t] = 9; // elke kaart betaalbaar: we wegen alleen de waarde
      bekijkBord(leeg, P);
      for (let i = 0; i < 5; i++) {
        beoordeel(leeg, P, kaarten[i]);
        waarde[i] = kNu;
      }
      for (let masker = 0; masker < 32; masker++) {
        let k = 0;
        vraag.fill(0);
        for (let i = 0; i < 5; i++) {
          if (!((masker >> i) & 1)) continue;
          k++;
          for (let t = 0; t < 5; t++) vraag[t] += KOST[kaarten[i] * 5 + t];
        }
        let totaal = LW_SCHAT[lw] + (5 - k) * g.opzetIdee;
        for (let i = 0; i < 5; i++) {
          if (!((masker >> i) & 1)) continue;
          let beter = 0; // gehouden kaarten die meer waard zijn
          for (let j = 0; j < 5; j++) if ((masker >> j) & 1 && (waarde[j] > waarde[i] || (waarde[j] === waarde[i] && j < i))) beter++;
          totaal += waarde[i] * g.opzetDaling ** beter;
        }
        let gevraagd = 0;
        let soorten = 0;
        for (let t = 0; t < 5; t++) {
          gevraagd += vraag[t];
          if (vraag[t] > 0) soorten++;
        }
        totaal -= (gevraagd - Math.min(soorten, 5 - k)) * g.opzetTekort;
        if (totaal > top) {
          top = totaal;
          topMasker = masker;
          topLw = lw;
        }
      }
    }
    const houd = kaarten.filter((_, i) => (topMasker >> i) & 1);
    vraag.fill(0);
    for (const c of houd) for (let t = 0; t < 5; t++) vraag[t] += KOST[c * 5 + t];
    const ideeen = [0, 1, 2, 3, 4].sort((x, y) => vraag[y] - vraag[x]).slice(0, 5 - houd.length);
    return { kaarten: houd, ideeen, lw: topLw };
  }

  return { gewichten: g, weeg, kies, kiesSteen, kiesBoek, kiesKaart, kiesRuil, voerUit, wettig, opties, beurt, speelUit, opzet };
}

export const REGELS = maakRegels();

// ------------------------------------------------------------
// Vuistregel als kiezer in een echte partij. De echte toestand wordt bij elke klik omgezet
// naar de snelle vorm, zodat de keuzes precies dezelfde zijn als in de uitgespeelde partijen.
// ------------------------------------------------------------
export class Vuistregel {
  constructor(seed, { epsilon = 0, regels = REGELS } = {}) {
    this.naam = 'vuistregel';
    this.t = new Toeval(seed);
    this.epsilon = epsilon;
    this.regels = regels;
  }

  kijk(partij, stoel) {
    this.b = S.uitPartij(partij, this.b);
    this.P = plaatsVan(stoel);
    this.regels.weeg(this.b, this.P);
    return this.b;
  }

  opzet(partij, stoel) {
    const nrs = partij.startkaarten[stoel].map((c) => NR_OP_ID.get(c.id));
    const lws = partij.levenswerkOpties(stoel).map((lw) => ALL_LEVENSWERK.indexOf(lw));
    const k = this.regels.opzet(nrs, lws, partij.n);
    return {
      kaarten: k.kaarten.map((c) => ALL_CARDS[c].id),
      ideeen: k.ideeen.map((t) => IDEA_TYPES[t]),
      levenswerk: ALL_LEVENSWERK[k.lw].id,
    };
  }

  // Van het getal van een hoofdactie naar de vorm van partij.hoofdacties().
  vertaal(a) {
    if (a < 0) return { soort: RIJEN[-1 - a] };
    return { soort: 'aanstellen', kaart: ALL_CARDS[this.b[this.P + HAND + Math.floor(a / 3)]].id, rij: RIJEN[a % 3] };
  }

  actie(partij, stoel) {
    if (this.epsilon > 0 && this.t.trek() < this.epsilon) return this.t.kies(partij.hoofdacties(stoel));
    this.kijk(partij, stoel);
    return this.vertaal(this.regels.kies(this.b, this.P));
  }

  steen(partij, stoel, gekozen) {
    const b = this.kijk(partij, stoel);
    let bezet = 0;
    const extra = new Int32Array(5);
    for (const { index, als } of gekozen) {
      bezet |= 1 << index;
      extra[IDEA_TYPES.indexOf(als)]++;
    }
    const k = this.regels.kiesSteen(b, this.P, bezet, extra);
    return { index: k >> 3, als: IDEA_TYPES[k & 7] };
  }

  boek(partij, stoel, gekozen) {
    const b = this.kijk(partij, stoel);
    const extra = new Int32Array(15);
    for (let plek = 0; plek < 15; plek++) {
      if (plek % 5 < b[this.P + RIJ_N + Math.floor(plek / 5)]) {
        extra[plek] = gekozen.filter((id) => NR_OP_ID.get(id) === b[this.P + KAART + plek]).length;
      }
    }
    return ALL_CARDS[b[this.P + KAART + this.regels.kiesBoek(b, this.P, extra)]].id;
  }

  kaart(partij, stoel, gekozen) {
    const b = this.kijk(partij, stoel);
    return this.regels.kiesKaart(b, this.P, gekozen.reduce((x, k) => (k >= 0 ? x | (1 << k) : x), 0));
  }

  ruil(partij, stoel, soort) {
    this.inruil = this.regels.kiesRuil(this.kijk(partij, stoel), this.P, soort);
    return this.inruil >= 0;
  }

  ruilKaart() {
    return ALL_CARDS[this.b[this.P + HAND + this.inruil]].id;
  }

  ruilIdee() {
    return IDEA_TYPES[this.inruil];
  }

  ruilBoek() {
    throw new Error('vuistregel ruilt nooit een boek');
  }
}

// ------------------------------------------------------------
// Zoeker. Opzet en deelkeuzes zijn die van vuistregel. De hoofdactie wordt gezocht.
// ------------------------------------------------------------
// K = 120: 200 partijen met 2 zoekers duren enkele minuten op 3 werkers. Tegen vuistregel was
// de marge bij K = 60, 120 en 240 ongeveer 16, 19 en 21 punten, telkens met een foutmarge van 4.
export const STANDAARD_K = 120;

export class Zoeker extends Vuistregel {
  constructor(seed, { k = STANDAARD_K, uitspeelEpsilon = 0.15, regels = REGELS } = {}) {
    super(seed, { regels });
    this.naam = 'zoeker';
    this.k = k;
    this.uitspeelEpsilon = uitspeelEpsilon;
  }

  actie(partij, stoel) {
    const { regels } = this;
    const b = this.kijk(partij, stoel);
    const P = this.P;
    const aantal = regels.wettig(b, P);
    const acties = Array.from(regels.opties.subarray(0, aantal));
    const som = new Float64Array(aantal);
    this.basis ??= new Int32Array(b.length);
    this.werk ??= new Int32Array(b.length);
    const { basis, werk } = this;
    const n = b[N];
    for (let i = 0; i < this.k; i++) {
      // Elke actie krijgt dezelfde verdeling van het onbekende: dat maakt vergelijken eerlijker.
      basis.set(b);
      S.schudOnbekend(basis, stoel, Math.floor(this.t.trek() * 4294967296) | 0);
      for (let a = 0; a < aantal; a++) {
        werk.set(basis);
        regels.weeg(werk, P);
        regels.voerUit(werk, P, acties[a]);
        regels.speelUit(werk, this.uitspeelEpsilon);
        let ander = n > 1 ? -1e9 : 0;
        for (let s = 0; s < n; s++) if (s !== stoel) ander = Math.max(ander, S.punten(werk, plaatsVan(s)));
        som[a] += S.punten(werk, P) - ander;
      }
    }
    let beste = 0;
    for (let a = 1; a < aantal; a++) if (som[a] > som[beste]) beste = a;
    return this.vertaal(acties[beste]);
  }
}

export function maakBot(soort, seed, opties = {}) {
  if (soort === 'willekeurig') return new Willekeurig(seed);
  if (soort === 'vuistregel') return new Vuistregel(seed, opties);
  if (soort === 'zoeker') return new Zoeker(seed, opties);
  throw new Error(`onbekende bot ${soort}`);
}
