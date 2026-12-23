// ============================================================
// Adapter: de bestaande engine van De Academie (app/klassiek) spelen zonder scherm.
//
// cards.js en game.js worden van schijf gelezen en uitgevoerd zoals ze zijn. Er wordt
// geen regel verbeterd: ook fouten in de engine spelen mee, want we meten hoe het spel
// vandaag werkelijk speelt.
//
// De spelflow zit in het echte spel voor een deel in ui.js. Die flow staat hier opnieuw,
// zonder scherm. Er zijn in ui.js twee verschillende flows:
//
//   solo (1 speler)       De engine doet elke klik meteen. Bij 3 en 5 filosofen in een
//                         rij wordt een ruil aangeboden (offerConversion). Bij een joker
//                         telt de keuze van de speler niet: confirmIdeas neemt altijd
//                         het idee waarvan de speler er het minst heeft.
//   samen (2 tot 4)       Alle klikken worden eerst verzameld en dan in een keer uitgevoerd
//                         door de host (executeAction). Er wordt nooit een ruil aangeboden.
//                         Bij een joker telt de keuze van de speler wel.
//
// In beide flows geldt de volgorde: opbrengst van de rij, dan de bruine krachten van
// rechts naar links, dan einde beurt (useTurn). useTurn sluit zelf de ronde af.
//
// test.mjs speelt dezelfde partijen ook met de echte ui.js en network.js in een
// nagemaakte browser, en vergelijkt na elke beurt de volledige toestand.
// ============================================================

import { readFileSync } from 'node:fs';

const KLASSIEK = new URL('../../../app/klassiek/', import.meta.url);
export const leesKlassiek = (naam) => readFileSync(new URL(naam, KLASSIEK), 'utf8');

// ------------------------------------------------------------
// Toeval: elke partij heeft een eigen generator met startwaarde (mulberry32, dezelfde
// als rng() in ../metrieken.mjs). De toestand is een getal, dus een kopie is eenvoudig.
// ------------------------------------------------------------
export class Toeval {
  constructor(seed) {
    this.a = seed | 0;
  }

  trek() {
    const a = (this.a + 0x6d2b79f5) | 0;
    this.a = a;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  geheel(n) {
    return Math.floor(this.trek() * n);
  }

  kies(lijst) {
    return lijst[Math.floor(this.trek() * lijst.length)];
  }

  kopie() {
    return new Toeval(this.a);
  }
}

// De geladen code krijgt een eigen Math. Alleen random is vervangen: dat trekt uit de
// generator van de partij die op dat moment een engine-functie oproept. shuffle() in
// game.js gebruikt Math.random en schudt dus vanzelf met dezelfde generator.
export const bron = { toeval: new Toeval(0) };
const EigenMath = {};
for (const k of Object.getOwnPropertyNames(Math)) EigenMath[k] = Math[k];
EigenMath.random = () => bron.toeval.trek();

const UITVOER = [
  'ALL_CARDS', 'Game', 'IDEA_TYPES', 'TURNS_PER_ROUND', 'BOOK_COST_PER_COLUMN', 'ROW_TO_SKILL',
  'LEZEN_BENEFITS', 'SCHRIJVEN_BENEFITS', 'SPREKEN_BENEFITS', 'ALL_ROUND_GOALS', 'ALL_LEVENSWERK', 'shuffle',
];
const klassiek = new Function(
  'Math',
  `${leesKlassiek('cards.js')}\n${leesKlassiek('game.js')}\nreturn { ${UITVOER.join(', ')} };`,
)(EigenMath);

export const {
  ALL_CARDS, Game, IDEA_TYPES, TURNS_PER_ROUND, BOOK_COST_PER_COLUMN, ROW_TO_SKILL,
  LEZEN_BENEFITS, SCHRIJVEN_BENEFITS, SPREKEN_BENEFITS, ALL_ROUND_GOALS, ALL_LEVENSWERK, shuffle,
} = klassiek;

export const RIJEN = ['lezen', 'schrijven', 'spreken'];
export const SOORTEN = ['aanstellen', 'lezen', 'schrijven', 'spreken'];
export const KAART_OP_ID = new Map(ALL_CARDS.map((c) => [c.id, c]));

// Alle partijen delen de functies van Game via het prototype. De toestand van een partij
// staat in eigen velden van een object dat van Motor erft. Enkel het logboek valt weg:
// dat is schermtekst en heeft geen invloed op de regels.
export const Motor = Object.create(Game);
Motor.addLog = () => {};

const KRACHTTYPES = ['bruin', 'roze', 'wit', 'groenblauw'];
const legeTellers = () => Object.fromEntries(KRACHTTYPES.map((t) => [t, { opgeroepen: 0, gewerkt: 0 }]));

const eis = (ok, tekst) => {
  if (!ok) throw new Error(`Onwettige keuze: ${tekst}`);
};

// ============================================================
// Een partij.
//
// Een speler wordt bestuurd door een "kiezer" met deze functies. Elke functie staat voor
// een klik in de interface en krijgt de partij en de stoel (0, 1, 2, 3).
//   opzet(partij, stoel)            { kaarten: [id], ideeen: [type], levenswerk: id }
//   actie(partij, stoel)            een element uit partij.hoofdacties()
//   steen(partij, stoel, gekozen)   { index, als }: dobbelsteen, en het type bij een joker
//   boek(partij, stoel, gekozen)    id van een kaart op het bord die een boek krijgt
//   kaart(partij, stoel, gekozen)   plaats in de open rij (0, 1, 2) of -1 voor de stapel
//   ruil(partij, stoel, soort)      ja of nee (enkel solo): 'kaart', 'idee' of 'boek' inleveren
//   ruilKaart / ruilIdee / ruilBoek wat er dan ingeleverd wordt
// "gekozen" bevat de eerdere klikken van dezelfde actie die nog niet uitgevoerd zijn.
// ============================================================
export class Partij {
  constructor({ n, seed, tellen = false }) {
    if (!(n >= 1 && n <= 4)) throw new Error('1 tot 4 spelers');
    this.n = n;
    this.seed = seed;
    this.solo = n === 1;
    this.toeval = new Toeval(seed);
    // De host staat altijd vooraan in de beurtvolgorde: stoel 0 begint elke ronde.
    this.ids = this.solo ? ['local'] : Array.from({ length: n }, (_, i) => `speler${i + 1}`);

    const G = Object.create(Motor);
    G.myId = this.ids[0];
    G.levenswerkOptions = {}; // init() maakt dit veld zelf niet leeg
    this.G = G;
    this.tellers = null;
    if (tellen) this.telKrachten();

    bron.toeval = this.toeval;
    const start = this.solo ? G.init('single') : G.init('multi', this.ids);
    this.startkaarten = this.ids.map((id) => start[id]);
    if (!this.solo) this.ids.forEach((id) => { G.players[id].name = id; });
  }

  // Telt hoe vaak de engine een kracht oproept en hoe vaak er dan ook iets gebeurt.
  // Veel krachtteksten worden door de engine niet herkend: die worden opgeroepen zonder gevolg.
  telKrachten() {
    this.tellers = legeTellers();
    const tellers = this.tellers;
    this.G.executePower = function telEnVoerUit(card, type, playerId) {
      const p = this.players[playerId];
      const som = () => IDEA_TYPES.reduce((a, t) => a + p.ideas[t], 0);
      const voor = [som(), p.hand.length, p.booksOnBoard, p.tuckedCards, p.cachedIdeas];
      const bieb = this.library;
      Motor.executePower.call(this, card, type, playerId);
      const na = [som(), p.hand.length, p.booksOnBoard, p.tuckedCards, p.cachedIdeas];
      tellers[type].opgeroepen++;
      if (bieb !== this.library || voor.some((x, i) => x !== na[i])) tellers[type].gewerkt++;
    };
  }

  // ---------- opzet ----------
  // Zoals het opzetscherm: kaarten + ideeën = 5, hoogstens 1 idee per type, 1 van 2 levenswerken.
  // De overige startkaarten verdwijnen uit het spel (ze gaan niet terug in de stapel).
  zetOp(stoel, { kaarten, ideeen, levenswerk }) {
    const id = this.ids[stoel];
    const start = this.startkaarten[stoel];
    const opties = this.G.levenswerkOptions[id];
    eis(new Set(kaarten).size === kaarten.length && kaarten.every((k) => start.some((c) => c.id === k)), 'startkaarten');
    eis(new Set(ideeen).size === ideeen.length && ideeen.every((t) => IDEA_TYPES.includes(t)), 'startideeën');
    eis(kaarten.length + ideeen.length === 5, 'kaarten + ideeën = 5');
    eis(opties.some((lw) => lw.id === levenswerk), 'levenswerk');
    const hand = start.filter((c) => kaarten.includes(c.id));
    const ideas = Object.fromEntries(IDEA_TYPES.map((t) => [t, ideeen.includes(t) ? 1 : 0]));
    bron.toeval = this.toeval;
    this.G.finishSetup(id, hand, ideas, levenswerk);
    if (this.G.allPlayersReady()) this.G.startPlaying();
  }

  levenswerkOpties(stoel) {
    return this.G.levenswerkOptions[this.ids[stoel]];
  }

  // ---------- vragen over de toestand ----------
  get klaar() {
    return this.G.gameOver;
  }

  get ronde() {
    return this.G.round;
  }

  get aanBeurt() {
    return this.G.currentPlayerIndex;
  }

  speler(stoel) {
    return this.G.players[this.ids[stoel]];
  }

  bord(stoel) {
    return this.G.getAllBoardCards(this.ids[stoel]);
  }

  metRuimte(stoel) {
    return this.bord(stoel).filter((c) => c.books < c.boek_capaciteit);
  }

  // Tussenstand zoals het scorebord van de interface die toont (met levenswerk en gele krachten).
  stand() {
    return this.ids.map((id) => this.G.calculateScore(id).total);
  }

  // Tussenstand op tafel: zonder levenswerk en gele krachten, want die tellen pas aan het einde.
  tafelstand() {
    return this.ids.map((id) => {
      const s = this.G.calculateScore(id);
      return s.total - s.levenswerkVP - s.gameEndVP;
    });
  }

  // Alles wat een speler nu mag aanklikken. Lezen, Schrijven en Spreken kunnen altijd,
  // ook als ze niets opleveren.
  hoofdacties(stoel = this.aanBeurt) {
    const id = this.ids[stoel];
    const acties = [];
    for (const kaart of this.G.players[id].hand) {
      for (const rij of RIJEN) {
        if (this.G.canPlacePhilosopher(kaart, rij, id)) acties.push({ soort: 'aanstellen', kaart: kaart.id, rij });
      }
    }
    acties.push({ soort: 'lezen' }, { soort: 'schrijven' }, { soort: 'spreken' });
    return acties;
  }

  // ---------- een beurt ----------
  voerUit(actie, kiezer) {
    const stoel = this.aanBeurt;
    eis(!this.klaar && this.G.phase === 'playing', 'de partij loopt niet');
    if (actie.soort === 'aanstellen') this.stelAan(stoel, actie);
    else if (actie.soort === 'lezen') this.lees(stoel, kiezer);
    else if (actie.soort === 'schrijven') this.schrijf(stoel, kiezer);
    else if (actie.soort === 'spreken') this.spreek(stoel, kiezer);
    else eis(false, `actie ${actie.soort}`);
  }

  // finishRowAction (solo) en het slot van executeAction (samen) doen hetzelfde.
  sluitRijActie(rij, id) {
    bron.toeval = this.toeval;
    this.G.activateBrownPowers(rij, id);
    this.G.useTurn(id);
  }

  // confirmPlace: de engine betaalt, plaatst, doet de witte kracht, dan de roze krachten
  // van de anderen, en sluit de beurt af.
  stelAan(stoel, { kaart, rij }) {
    const id = this.ids[stoel];
    const card = this.G.players[id].hand.find((c) => c.id === kaart);
    eis(card && this.G.canPlacePhilosopher(card, rij, id), `kaart ${kaart} in ${rij}`);
    bron.toeval = this.toeval;
    this.G.placePhilosopher(card, rij, id);
  }

  klikStenen(stoel, kiezer, aantal) {
    const gekozen = [];
    while (gekozen.length < aantal) {
      const { index, als } = kiezer.steen(this, stoel, gekozen);
      const steen = this.G.library[index];
      eis(steen !== undefined && !gekozen.some((k) => k.index === index), `dobbelsteen ${index}`);
      eis(steen === 'wild' ? IDEA_TYPES.includes(als) : als === steen, `type ${als}`);
      gekozen.push({ index, als });
    }
    return gekozen;
  }

  // startLezen, clickDie, confirmIdeas.
  lees(stoel, kiezer) {
    const G = this.G;
    const id = this.ids[stoel];
    const baat = G.getRowBenefit('lezen', id);
    const neem = (aantal) => {
      const gekozen = this.klikStenen(stoel, kiezer, aantal);
      bron.toeval = this.toeval;
      for (const { index, als } of gekozen) {
        const steen = G.library[index];
        // Solo: de gekozen soort bij een joker wordt door ui.js genegeerd.
        G.takeFromLibrary(index, this.solo && steen === 'wild' ? G.bestIdeaType(id) : als, id);
      }
    };
    neem(baat.ideas);
    if (this.solo && baat.conversion && G.players[id].hand.length > 0 && kiezer.ruil(this, stoel, 'kaart')) {
      const weg = kiezer.ruilKaart(this, stoel);
      const p = G.players[id];
      eis(p.hand.some((c) => c.id === weg), `kaart ${weg} inleveren`);
      p.hand = p.hand.filter((c) => c.id !== weg);
      neem(1);
    }
    this.sluitRijActie('lezen', id);
  }

  // startSchrijven, placeBookOnCard. Het aantal boeken is beperkt tot het aantal filosofen
  // met ruimte, niet tot de totale ruimte: met een filosoof kan er maar een boek per beurt bij.
  schrijf(stoel, kiezer) {
    const G = this.G;
    const id = this.ids[stoel];
    const baat = G.getRowBenefit('schrijven', id);
    const vrij = this.metRuimte(stoel).map((c) => c.id);
    if (vrij.length > 0) {
      const aantal = Math.min(baat.books, vrij.length);
      if (this.solo) {
        for (let i = 0; i < aantal; i++) this.legBoek(stoel, kiezer);
        if (baat.conversion && G.getTotalIdeas(id) > 0 && this.metRuimte(stoel).length > 0 && kiezer.ruil(this, stoel, 'idee')) {
          const type = kiezer.ruilIdee(this, stoel);
          eis(G.players[id].ideas[type] > 0, `idee ${type} inleveren`);
          G.players[id].ideas[type]--;
          this.legBoek(stoel, kiezer);
        }
      } else {
        // Het scherm werkt de boeken pas bij na het versturen. Een speler kan dus te vaak op
        // dezelfde kaart klikken. Wat er niet bij kan, gaat verloren.
        const doelen = [];
        while (doelen.length < aantal) {
          const doel = kiezer.boek(this, stoel, doelen);
          eis(vrij.includes(doel), `boek op kaart ${doel}`);
          doelen.push(doel);
        }
        for (const doel of doelen) G.placeBookOn(doel, id);
      }
    }
    this.sluitRijActie('schrijven', id);
  }

  legBoek(stoel, kiezer) {
    const doel = kiezer.boek(this, stoel, []);
    eis(this.G.placeBookOn(doel, this.ids[stoel]), `boek op kaart ${doel}`);
  }

  // startSpreken, pickOpenCard, drawFromDeckAction, afterCardsDone.
  spreek(stoel, kiezer) {
    const G = this.G;
    const id = this.ids[stoel];
    const baat = G.getRowBenefit('spreken', id);
    if (this.solo) {
      for (let i = 0; i < baat.cards; i++) this.neemKaart(stoel, kiezer);
      if (baat.conversion && G.players[id].booksOnBoard > 0 && kiezer.ruil(this, stoel, 'boek')) {
        const doel = kiezer.ruilBoek(this, stoel);
        const card = this.bord(stoel).find((c) => c.id === doel);
        eis(card && card.books > 0, `boek van kaart ${doel} inleveren`);
        card.books--;
        G.players[id].booksOnBoard--;
        this.neemKaart(stoel, kiezer);
      }
    } else {
      // De open rij wordt op het scherm niet bijgewerkt tussen twee klikken. Twee keer
      // dezelfde plaats aanklikken mag: de tweede keer is dat de nieuwe, onbekende kaart.
      const open = G.openCards.length;
      const gekozen = [];
      while (gekozen.length < baat.cards) {
        const k = kiezer.kaart(this, stoel, gekozen);
        eis(k === -1 || (k >= 0 && k < open), `open kaart ${k}`);
        gekozen.push(k);
      }
      for (const k of gekozen) {
        if (k >= 0) G.drawFromOpen(k, id);
        else G.drawFromDeck(id);
      }
    }
    this.sluitRijActie('spreken', id);
  }

  neemKaart(stoel, kiezer) {
    const id = this.ids[stoel];
    const k = kiezer.kaart(this, stoel, []);
    eis(k >= 0 ? this.G.drawFromOpen(k, id) : this.G.drawFromDeck(id), `kaart ${k} trekken`);
  }

  // ---------- kopie ----------
  // Kaarten in de stapel, de open rij en de hand worden door de engine nooit gewijzigd en
  // mogen gedeeld worden. Kaarten op het bord wel (boeken, geciteerd, bewaard): die worden
  // gekopieerd.
  kopie() {
    const q = Object.create(Partij.prototype);
    Object.assign(q, this);
    q.toeval = this.toeval.kopie();
    q.tellers = null;
    q.startkaarten = this.startkaarten.map((k) => [...k]);
    const van = this.G;
    const G = Object.create(Motor);
    for (const k of ['mode', 'round', 'turn', 'currentPlayerIndex', 'myId', 'gameOver', 'phase']) G[k] = van[k];
    for (const k of ['deck', 'openCards', 'library', 'turnOrder', 'roundGoals']) G[k] = [...van[k]];
    G.log = [];
    G.levenswerkOptions = Object.fromEntries(Object.entries(van.levenswerkOptions).map(([k, v]) => [k, [...v]]));
    G.roundGoalScores = Object.fromEntries(Object.entries(van.roundGoalScores).map(([k, v]) => [k, [...v]]));
    G.players = {};
    for (const [id, p] of Object.entries(van.players)) {
      G.players[id] = {
        ...p,
        hand: [...p.hand],
        ideas: { ...p.ideas },
        board: {
          lezen: p.board.lezen.map((c) => ({ ...c })),
          schrijven: p.board.schrijven.map((c) => ({ ...c })),
          spreken: p.board.spreken.map((c) => ({ ...c })),
        },
      };
    }
    q.G = G;
    return q;
  }

  // De volledige toestand als tekst, om te vergelijken.
  afdruk() {
    return JSON.stringify({ ...this.G.getState(), log: undefined, toeval: this.toeval.a });
  }
}

// ============================================================
// Een hele partij spelen en er een partijverslag van maken (zie ../metrieken.mjs).
//   bots       een kiezer per stoel, met een veld "naam"
//   naBeurt    wordt na elke beurt opgeroepen (voor controles)
// verloop en beurten bevatten de tafelstand, zoals in ../partij.mjs. Het scorebord van dit spel
// telt levenswerk en gele krachten al mee: die stand staat apart in scherm.
// Extra velden naast de afgesproken vorm: scherm, krachten (opgeroepen en gewerkt per type),
// doelen (punten per rondedoel), levenswerk (gekozen en gehaald), rest (wat overblijft).
// ============================================================
export function speelPartij({ n, seed, bots, naBeurt }) {
  const partij = new Partij({ n, seed, tellen: true });
  for (let s = 0; s < n; s++) partij.zetOp(s, bots[s].opzet(partij, s));

  const acties = Array.from({ length: n }, () => [0, 1, 2, 3].map(() => [0, 0, 0, 0]));
  const verloop = [];
  const beurten = [];
  const scherm = { verloop: [], beurten: [] };
  while (!partij.klaar) {
    const stoel = partij.aanBeurt;
    const ronde = partij.ronde;
    const actie = bots[stoel].actie(partij, stoel);
    partij.voerUit(actie, bots[stoel]);
    acties[stoel][ronde][SOORTEN.indexOf(actie.soort)]++;
    if (naBeurt) naBeurt(partij, stoel, actie);
    if (stoel === n - 1) { // iedereen heeft evenveel beurten, dus hier eindigt een tafelronde
      beurten.push(partij.tafelstand());
      scherm.beurten.push(partij.stand());
    }
    if (partij.ronde > ronde) {
      verloop.push(partij.tafelstand());
      scherm.verloop.push(partij.stand());
    }
  }

  const { G, ids, tellers } = partij;
  return {
    n,
    seed,
    eind: ids.map((id) => {
      const s = G.calculateScore(id);
      return {
        totaal: s.total,
        kaarten: s.philosopherVP,
        bonus: s.levenswerkVP,
        doelen: s.roundGoalVP,
        eieren: s.bookVP,
        opgeslagen: s.cachedVP,
        geciteerd: s.tuckVP,
        // De engine geeft alleen punten voor overgebleven ideeën via een gele kracht.
        overig: s.gameEndVP,
      };
    }),
    acties,
    rijen: ids.map((id) => RIJEN.map((r) => G.players[id].board[r].length)),
    verloop,
    beurten,
    // Enkel de keren dat er echt iets gebeurde. Hoe vaak de engine de kracht opriep staat in krachten.
    roze: tellers.roze.gewerkt,
    bruin: tellers.bruin.gewerkt,
    wit: tellers.wit.gewerkt,
    bots: bots.map((b) => b.naam),
    scherm,
    krachten: tellers,
    doelen: G.roundGoals.map((g, r) => ({ id: g.id, punten: ids.map((id) => G.roundGoalScores[id][r]) })),
    levenswerk: ids.map((id) => {
      const lw = G.players[id].levenswerk;
      return { id: lw.id, punten: G.scoreLevenswerkFn(lw, id) };
    }),
    rest: {
      stapel: G.deck.length,
      ideeen: ids.map((id) => G.getTotalIdeas(id)),
      hand: ids.map((id) => G.players[id].hand.length),
    },
  };
}
