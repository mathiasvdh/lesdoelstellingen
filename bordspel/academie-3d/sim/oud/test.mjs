// ============================================================
// Controles op de meetopstelling. Draaien met: node test.mjs
//
// 1. Elke partij klopt: geen negatieve ideeën, boeken nooit boven de capaciteit, totaal = som
//    van de categorieën = Game.calculateScore, 26 beurten per speler (zie controle.mjs).
// 2. Partijen zijn herhaalbaar en een kopie staat los van het origineel.
// 3. De adapter speelt dezelfde partij als de echte interface (ui.js en network.js).
// 4. De snelle kopie waarmee de bots vooruitkijken volgt de echte engine.
// ============================================================

import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_CARDS, ALL_LEVENSWERK, ALL_ROUND_GOALS, IDEA_TYPES, Partij, RIJEN, ROW_TO_SKILL, speelPartij, Toeval,
} from './adapter.mjs';
import { maakBot, REGELS } from './bots.mjs';
import { maakControle } from './controle.mjs';
import { speelReeks } from './meet.mjs';
import { Tafel } from './nepbrowser.mjs';
import * as S from './snel.mjs';
import { rng, vatSamen } from '../metrieken.mjs';

const KAARTEN_VOORAF = JSON.stringify(ALL_CARDS);
const AANTALLEN = [1, 2, 3, 4];
const DEELKEUZES = ['steen', 'boek', 'kaart', 'ruil', 'ruilKaart', 'ruilIdee', 'ruilBoek'];

const reeks = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const zelfdeBots = (soort, n, seed, opties) => reeks(n, (s) => maakBot(soort, seed * 4 + s, opties));

function zetOp(partij, bots) {
  bots.forEach((bot, s) => partij.zetOp(s, bot.opzet(partij, s)));
}

// Een kiezer die alle deelkeuzes noteert, om dezelfde beurt elders na te spelen.
function opnemer(bot, kliks) {
  return Object.fromEntries(DEELKEUZES.map((k) => [k, (partij, stoel, x) => {
    const keuze = bot[k](partij, stoel, x);
    kliks.push([k, k === 'ruil' ? [x, keuze] : keuze]);
    return keuze;
  }]));
}

function speelGecontroleerd({ n, seed, bots }) {
  const c = maakControle();
  const verslag = speelPartij({ n, seed, bots, naBeurt: c.naBeurt });
  c.eind(verslag);
  return verslag;
}

function speelTotEinde(partij, bots) {
  while (!partij.klaar) {
    const s = partij.aanBeurt;
    partij.voerUit(bots[s].actie(partij, s), bots[s]);
  }
}

// ------------------------------------------------------------
// 1. Elke partij klopt
// ------------------------------------------------------------
test('alle controles kloppen in partijen met elke bot en elk aantal spelers', () => {
  for (const n of AANTALLEN) {
    for (let seed = 1; seed <= 250; seed++) {
      speelGecontroleerd({ n, seed, bots: zelfdeBots('willekeurig', n, seed) });
      speelGecontroleerd({ n, seed, bots: zelfdeBots('vuistregel', n, seed) });
      speelGecontroleerd({ n, seed, bots: zelfdeBots('vuistregel', n, seed, { epsilon: 0.3 }) });
    }
    for (let seed = 1; seed <= 5; seed++) {
      speelGecontroleerd({ n, seed, bots: reeks(n, (s) => (s % 2 ? maakBot('willekeurig', seed + s) : maakBot('zoeker', seed + s, { k: 3 }))) });
    }
  }
});

test('de controles vinden een fout als die er is', () => {
  const knoei = {
    'een negatief aantal ideeën': (p) => { p.speler(0).ideas.oog = -1; },
    'te veel boeken': (p) => { const c = p.bord(0)[0]; p.speler(0).booksOnBoard += c.boek_capaciteit + 1 - c.books; c.books = c.boek_capaciteit + 1; },
    'een foute boekenteller': (p) => { p.speler(0).booksOnBoard++; },
    'een dubbele kaart': (p) => { p.speler(1).hand.push(p.G.deck[0]); },
    'een kaart in de verkeerde rij': (p) => {
      const fout = p.G.deck.find((c) => !c.vaardigheden.includes(ROW_TO_SKILL.lezen));
      p.G.deck = p.G.deck.filter((d) => d.id !== fout.id);
      p.speler(0).board.lezen.push({ ...fout, books: 0, tucked: 0, cached: 0 });
    },
  };
  for (const [naam, doe] of Object.entries(knoei)) {
    const c = maakControle();
    const partij = new Partij({ n: 2, seed: 3 });
    const bots = zelfdeBots('vuistregel', 2, 3);
    zetOp(partij, bots);
    while (partij.bord(0).length < 2) {
      const s = partij.aanBeurt;
      partij.voerUit(bots[s].actie(partij, s), bots[s]);
      c.naBeurt(partij);
    }
    doe(partij);
    assert.throws(() => c.naBeurt(partij), /Controle mislukt/, naam);
  }
  const verslag = speelGecontroleerd({ n: 2, seed: 4, bots: zelfdeBots('vuistregel', 2, 4) });
  const c = maakControle();
  speelPartij({ n: 2, seed: 4, bots: zelfdeBots('vuistregel', 2, 4), naBeurt: c.naBeurt });
  verslag.eind[1].overig++;
  assert.throws(() => c.eind(verslag), /Controle mislukt/, 'een fout totaal');
});

test('onwettige kliks worden geweigerd', () => {
  const partij = new Partij({ n: 2, seed: 5 });
  const [a, b, ...rest] = partij.startkaarten[0].map((c) => c.id);
  const levenswerk = partij.levenswerkOpties(0)[0].id;
  const weiger = (f) => assert.throws(f, /Onwettige keuze/);
  weiger(() => partij.zetOp(0, { kaarten: [a, b], ideeen: IDEA_TYPES.slice(0, 2), levenswerk })); // 4 in plaats van 5
  weiger(() => partij.zetOp(0, { kaarten: [a, a], ideeen: IDEA_TYPES.slice(0, 3), levenswerk }));
  weiger(() => partij.zetOp(0, { kaarten: [a, b], ideeen: ['oog', 'oog', 'passer'], levenswerk }));
  weiger(() => partij.zetOp(0, { kaarten: [a, partij.startkaarten[1][0].id], ideeen: IDEA_TYPES.slice(0, 3), levenswerk }));
  weiger(() => partij.zetOp(0, { kaarten: [a, b, ...rest], ideeen: [], levenswerk: 'bestaat niet' }));
  for (const s of [0, 1]) partij.zetOp(s, { kaarten: partij.startkaarten[s].map((c) => c.id), ideeen: [], levenswerk: partij.levenswerkOpties(s)[0].id });
  const voor = partij.afdruk();
  const wettig = partij.hoofdacties(0);
  for (const kaart of partij.speler(0).hand.map((c) => c.id)) {
    for (const rij of RIJEN) {
      if (!wettig.some((x) => x.kaart === kaart && x.rij === rij)) weiger(() => partij.voerUit({ soort: 'aanstellen', kaart, rij }, {}));
    }
  }
  weiger(() => partij.voerUit({ soort: 'lezen' }, { steen: () => ({ index: 7, als: 'oog' }) }));
  weiger(() => partij.voerUit({ soort: 'spreken' }, { kaart: () => 3 }));
  assert.equal(partij.afdruk(), voor);
});

// ------------------------------------------------------------
// 2. Herhaalbaar en los van elkaar
// ------------------------------------------------------------
test('de generator is dezelfde als rng in metrieken.mjs', () => {
  for (const seed of [0, 1, 12345, 50_000_001, -7]) {
    const a = new Toeval(seed);
    const b = rng(seed);
    for (let i = 0; i < 1000; i++) assert.equal(a.trek(), b());
  }
});

test('dezelfde startwaarde geeft dezelfde partij, een andere startwaarde niet', () => {
  for (const [soort, opties] of [['willekeurig'], ['vuistregel'], ['vuistregel', { epsilon: 0.3 }], ['zoeker', { k: 4 }]]) {
    for (const n of AANTALLEN) {
      for (const seed of [11, 12, 13]) {
        const speel = (startwaarde) => speelPartij({ n, seed: startwaarde, bots: zelfdeBots(soort, n, seed, opties) });
        const eerste = speel(seed);
        assert.deepEqual(speel(seed), eerste);
        assert.notDeepEqual({ ...speel(seed + 100), seed }, eerste);
      }
    }
  }
});

test('de uitslag hangt niet af van het aantal werkers', async () => {
  const partijen = reeks(24, (i) => ({ seed: 900 + i, bots: i % 2 ? ['zoeker', 'vuistregel'] : ['vuistregel', 'willekeurig', 'zoeker'] }));
  const opties = { zoeker: { k: 3 } };
  const een = await speelReeks(partijen, { opties, werkers: 1, stuk: 5 });
  const drie = await speelReeks(partijen, { opties, werkers: 3, stuk: 1 });
  assert.deepEqual(drie, een);
  assert.deepEqual(een.map((v) => v.seed), partijen.map((p) => p.seed));
});

test('een kopie beïnvloedt het origineel niet, en speelt met dezelfde keuzes dezelfde partij', () => {
  for (const n of AANTALLEN) {
    for (let seed = 1; seed <= 25; seed++) {
      const partij = new Partij({ n, seed });
      const bots = zelfdeBots('willekeurig', n, seed);
      zetOp(partij, bots);
      for (let beurt = 0; beurt < (seed * 7) % (26 * n); beurt++) {
        const s = partij.aanBeurt;
        partij.voerUit(bots[s].actie(partij, s), bots[s]);
      }
      const voor = partij.afdruk();
      const kopie = partij.kopie();
      assert.equal(kopie.afdruk(), voor);
      const zelfdeKeuzes = bots.map((b) => Object.assign(maakBot('willekeurig', 0), { t: b.t.kopie() }));
      speelTotEinde(kopie, zelfdeKeuzes);
      assert.equal(partij.afdruk(), voor, 'het origineel is veranderd');
      const eindKopie = kopie.afdruk();
      speelTotEinde(partij, bots);
      assert.equal(partij.afdruk(), eindKopie, 'de kopie speelde een andere partij');
      assert.equal(kopie.afdruk(), eindKopie, 'de kopie is veranderd door het origineel');
    }
  }
});

test('vooruitkijken verandert niets aan de partij', () => {
  for (const n of AANTALLEN) {
    const partij = new Partij({ n, seed: 21 });
    const bots = zelfdeBots('zoeker', n, 21, { k: 2 });
    zetOp(partij, bots);
    while (!partij.klaar) {
      const s = partij.aanBeurt;
      const voor = partij.afdruk();
      const actie = bots[s].actie(partij, s);
      assert.equal(partij.afdruk(), voor);
      assert.equal(S.inhoud(bots[s].b), S.inhoud(S.uitPartij(partij)));
      partij.voerUit(actie, bots[s]);
    }
  }
});

// ------------------------------------------------------------
// 3. Dezelfde partij als de interface
// ------------------------------------------------------------
test('de adapter speelt beurt na beurt dezelfde partij als de echte interface', async (t) => {
  let beurten = 0;
  let ruilen = 0;
  let leeg = 0;
  for (const n of AANTALLEN) {
    for (let seed = 1; seed <= 8; seed++) {
      const partij = new Partij({ n, seed });
      const tafel = await Tafel.open(n, seed);
      const bots = zelfdeBots(seed <= 5 ? 'willekeurig' : 'vuistregel', n, seed);
      for (let s = 0; s < n; s++) {
        const keuze = bots[s].opzet(partij, s);
        partij.zetOp(s, keuze);
        await tafel.zetOp(s, keuze);
      }
      if (n > 1 && seed % 2 === 0) { // ook met een stapel die leeg raakt
        partij.G.deck.length = 15;
        tafel.schermen[0].Game.deck.length = 15;
      }
      assert.equal(partij.afdruk(), tafel.afdruk(), 'na de opzet');
      while (!partij.klaar) {
        const s = partij.aanBeurt;
        const waar = `${n} spelers, startwaarde ${seed}, beurt ${beurten}`;
        assert.deepEqual(partij.hoofdacties(s), tafel.hoofdacties(s), waar);
        const actie = bots[s].actie(partij, s);
        const kliks = [];
        partij.voerUit(actie, opnemer(bots[s], kliks));
        await tafel.speel(s, actie, kliks);
        assert.equal(partij.afdruk(), tafel.afdruk(), waar);
        ruilen += kliks.filter(([k]) => k === 'ruil').length;
        beurten++;
      }
      if (partij.G.deck.length === 0) leeg++;
      for (let s = 1; s < n; s++) assert.equal(tafel.afdruk(s).replace(/"myId":"[^"]*"/, ''), tafel.afdruk().replace(/"myId":"[^"]*"/, ''), 'scherm van een medespeler');
    }
  }
  assert.ok(ruilen > 0 && leeg > 0);
  t.diagnostic(`${beurten} beurten gelijk, ${ruilen} keer een ruil aangeboden (enkel solo), stapel leeg in ${leeg} partijen`);
});

// ------------------------------------------------------------
// 4. De snelle kopie volgt de engine
// ------------------------------------------------------------
const plekVan = (b, P, id) => {
  const nr = S.NR_OP_ID.get(id);
  return reeks(15, (i) => i).find((i) => i % 5 < b[P + S.RIJ_N + Math.floor(i / 5)] && b[P + S.KAART + i] === nr);
};
const handplaats = (b, P, id) => b.subarray(P + S.HAND, P + S.HAND + b[P + S.HAND_N]).indexOf(S.NR_OP_ID.get(id));

// Speelt genoteerde kliks na op de snelle kopie, in dezelfde volgorde.
function speelNa(b, P, actie, kliks) {
  if (actie.soort === 'aanstellen') {
    S.stelAan(b, P, handplaats(b, P, actie.kaart), RIJEN.indexOf(actie.rij));
    return;
  }
  for (const [soort, keuze] of kliks) {
    if (soort === 'steen') {
      const joker = b[S.BIEB + keuze.index] === S.JOKER;
      S.neemSteen(b, P, keuze.index, b[S.SOLO] && joker ? S.minsteIdee(b, P) : IDEA_TYPES.indexOf(keuze.als));
    } else if (soort === 'boek') S.legBoekOp(b, P, plekVan(b, P, keuze));
    else if (soort === 'kaart') {
      if (keuze >= 0) S.trekOpen(b, P, keuze);
      else S.trekStapel(b, P);
    } else if (soort === 'ruilKaart') {
      const h = handplaats(b, P, keuze);
      b.copyWithin(P + S.HAND + h, P + S.HAND + h + 1, P + S.HAND + b[P + S.HAND_N]);
      b[P + S.HAND_N]--;
    } else if (soort === 'ruilIdee') b[P + IDEA_TYPES.indexOf(keuze)]--;
    else if (soort === 'ruilBoek') {
      b[P + S.GELEGD + plekVan(b, P, keuze)]--;
      b[P + S.BOEKEN]--;
    }
  }
  S.sluitRijActie(b, P, RIJEN.indexOf(actie.soort));
}

test('de snelle kopie volgt de engine bij willekeurig spel, ook met een lege stapel', (t) => {
  let beurten = 0;
  let leeg = 0;
  const gespeeld = new Set();
  const doelen = new Set();
  const levenswerken = new Set();
  for (const n of AANTALLEN) {
    for (let seed = 1; seed <= 350; seed++) {
      const partij = new Partij({ n, seed: seed * 7919 + n });
      const bots = zelfdeBots('willekeurig', n, seed);
      zetOp(partij, bots);
      if (n > 1 && seed % 4 === 0) partij.G.deck.length = 20;
      const b = S.uitPartij(partij);
      while (!partij.klaar) {
        const s = partij.aanBeurt;
        const P = S.plaatsVan(s);
        const waar = `${n} spelers, startwaarde ${partij.seed}`;
        const echt = partij.hoofdacties(s).filter((a) => a.kaart).map((a) => handplaats(b, P, a.kaart) * 3 + RIJEN.indexOf(a.rij));
        const snel = reeks(b[P + S.HAND_N] * 3, (i) => i).filter((i) => S.kanAanstellen(b, P, b[P + S.HAND + Math.floor(i / 3)], i % 3));
        assert.deepEqual(snel, echt, `wettige acties, ${waar}`);
        const actie = bots[s].actie(partij, s);
        const kliks = [];
        partij.voerUit(actie, opnemer(bots[s], kliks));
        speelNa(b, P, actie, kliks);
        if (actie.kaart) gespeeld.add(actie.kaart);
        assert.equal(S.inhoud(b), S.inhoud(S.uitPartij(partij)), waar);
        assert.deepEqual(reeks(n, (i) => S.punten(b, S.plaatsVan(i))), partij.stand(), `punten, ${waar}`);
        beurten++;
      }
      if (partij.G.deck.length === 0) leeg++;
      partij.G.roundGoals.forEach((g) => doelen.add(g.id));
      partij.ids.forEach((_, s) => levenswerken.add(partij.speler(s).levenswerk.id));
    }
  }
  assert.equal(gespeeld.size, ALL_CARDS.length, 'niet elke kaart is gespeeld');
  assert.equal(doelen.size, ALL_ROUND_GOALS.length, 'niet elk rondedoel kwam voor');
  assert.equal(levenswerken.size, ALL_LEVENSWERK.length, 'niet elk levenswerk kwam voor');
  assert.ok(leeg > 0);
  t.diagnostic(`${beurten} beurten gelijk, alle ${gespeeld.size} kaarten gespeeld, stapel leeg in ${leeg} partijen`);
});

test('vuistregel maakt op beide engines dezelfde keuzes', (t) => {
  let beurten = 0;
  let leeg = 0;
  for (const n of AANTALLEN) {
    for (let seed = 1; seed <= 200; seed++) {
      const partij = new Partij({ n, seed: seed * 13 + n });
      const bots = zelfdeBots('vuistregel', n, seed);
      zetOp(partij, bots);
      const b = S.uitPartij(partij);
      while (!partij.klaar) {
        const s = partij.aanBeurt;
        partij.voerUit(bots[s].actie(partij, s), bots[s]);
        REGELS.beurt(b, 0);
        assert.equal(S.inhoud(b), S.inhoud(S.uitPartij(partij)), `${n} spelers, startwaarde ${partij.seed}`);
        beurten++;
      }
      if (partij.G.deck.length === 0) leeg++;
    }
  }
  t.diagnostic(`${beurten} beurten gelijk, stapel leeg in ${leeg} partijen`);
});

test('schudOnbekend verandert enkel wat de speler niet kan zien', () => {
  const zichtbaar = (b, stoel) => {
    const x = JSON.parse(S.inhoud(b));
    x.kop[S.TOEVAL] = 0;
    x.stapel = x.stapel.length;
    x.rest.splice(5 + b[S.RONDE] + 1); // 5 dobbelstenen en de doelen tot en met deze ronde
    x.spelers.forEach((q, s) => { if (s !== stoel) q.hand = q.hand.length; });
    return x;
  };
  const verborgen = (b, stoel) => {
    const x = JSON.parse(S.inhoud(b));
    return [...x.stapel, ...x.spelers.filter((_, s) => s !== stoel).flatMap((q) => q.hand)].sort((p, q) => p - q);
  };
  for (const n of AANTALLEN) {
    for (let seed = 1; seed <= 20; seed++) {
      const partij = new Partij({ n, seed });
      const bots = zelfdeBots('vuistregel', n, seed);
      zetOp(partij, bots);
      let anders = 0;
      while (!partij.klaar) {
        const s = partij.aanBeurt;
        const b = S.uitPartij(partij);
        const c = b.slice();
        S.schudOnbekend(c, s, seed * 1000 + partij.ronde);
        assert.deepEqual(zichtbaar(c, s), zichtbaar(b, s));
        assert.deepEqual(verborgen(c, s), verborgen(b, s));
        assert.equal(new Set(c.subarray(S.DOEL, S.DOEL + 4)).size, 4, 'twee keer hetzelfde doel');
        if (S.inhoud(c) !== S.inhoud(b)) anders++;
        partij.voerUit(bots[s].actie(partij, s), bots[s]);
      }
      assert.ok(anders > 20 * n);
    }
  }
});

// ------------------------------------------------------------
// Tot slot
// ------------------------------------------------------------
test('de samenvatting heeft een cijfer op elke plaats', () => {
  const kijk = (x, pad) => {
    if (x === null || (typeof x === 'number' && !Number.isFinite(x))) assert.fail(`geen cijfer bij ${pad}`);
    if (typeof x === 'object') for (const [k, v] of Object.entries(x)) if (k !== 'scoreSamen') kijk(v, `${pad}.${k}`);
  };
  for (const n of [2, 3, 4]) kijk(vatSamen(reeks(60, (i) => speelPartij({ n, seed: i, bots: zelfdeBots('vuistregel', n, i) }))), `${n} spelers`);
});

test('de kaarten van het spel zelf zijn na al deze partijen onaangeroerd', () => {
  assert.equal(JSON.stringify(ALL_CARDS), KAARTEN_VOORAF);
});
