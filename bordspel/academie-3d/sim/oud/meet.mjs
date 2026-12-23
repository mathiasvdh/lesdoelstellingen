// ============================================================
// Metingen met de bestaande De Academie (app/klassiek).
//
//   node meet.mjs                       alle metingen, daarna het overzicht
//   node meet.mjs zoeker-2 zoeker-3     enkel deze metingen
//   node meet.mjs overzicht             enkel het overzicht van wat al in uitslag/ staat
//   opties: --partijen=400 --k=200 --epsilon=0.1 --werkers=2 --van=1
//
// <bot>-<spelers>      iedereen aan tafel speelt met dezelfde bot
// <bot>-tegen-<bot>    vaardigheidsproef met 2 spelers. Elke startwaarde wordt twee keer gespeeld,
//                      met gewisselde stoelen.
//
// Elke gemeten partij loopt op de echte engine en wordt na elke beurt nagekeken (controle.mjs).
// Een partij hangt enkel af van haar startwaarde en van de bots. Het aantal werkers verandert
// dus niets aan de uitslag.
// ============================================================

import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { ALL_LEVENSWERK, ALL_ROUND_GOALS, leesKlassiek, speelPartij } from './adapter.mjs';
import { maakBot, STANDAARD_K } from './bots.mjs';
import { maakControle } from './controle.mjs';
import { ACTIES, CATEGORIEEN, gem, pct, sd, vatSamen, winstDeel } from '../metrieken.mjs';

const MAX_WERKERS = 3; // er loopt nog ander werk op deze machine
const EERSTE = 50_000_001; // startwaarden vanaf hier zijn niet gebruikt om de bots te ijken
const UITSLAG = new URL('./uitslag/', import.meta.url);

// Aantal partijen per meting. Bij een proef is dat het aantal partijen, niet het aantal paren.
const METINGEN = {
  'willekeurig-2': 2000,
  'vuistregel-2': 2000,
  'vuistregel-3': 2000,
  'vuistregel-4': 2000,
  'zoeker-2': 240,
  'zoeker-3': 99,
  'vuistregel-tegen-willekeurig': 2000,
  'zoeker-tegen-vuistregel': 240,
};

const rond = (x, d = 2) => (Number.isFinite(x) ? Math.round(x * 10 ** d) / 10 ** d : null);

// ------------------------------------------------------------
// Partijen spelen, verdeeld over werkers.
// ------------------------------------------------------------
function speelEen({ seed, bots }, opties) {
  const spelers = bots.map((soort, stoel) => maakBot(soort, seed * 4 + stoel, opties[soort]));
  const controle = maakControle();
  const verslag = speelPartij({ n: bots.length, seed, bots: spelers, naBeurt: controle.naBeurt });
  controle.eind(verslag);
  return verslag;
}

if (!isMainThread) {
  parentPort.on('message', ({ partijen, opties }) => {
    parentPort.postMessage(partijen.map((p) => speelEen(p, opties)));
  });
}

// partijen: lijst van { seed, bots }. Geeft de partijverslagen in dezelfde volgorde terug.
export async function speelReeks(partijen, { opties = {}, werkers = MAX_WERKERS, stuk = 25 } = {}) {
  const uit = new Array(partijen.length);
  const aantal = Math.max(1, Math.min(werkers, MAX_WERKERS));
  let volgende = 0;
  const groep = Array.from({ length: aantal }, () => new Worker(new URL(import.meta.url)));
  try {
    await Promise.all(groep.map((w) => new Promise((ja, nee) => {
      let van = 0;
      const geef = () => {
        if (volgende >= partijen.length) {
          ja();
          return;
        }
        van = volgende;
        volgende = Math.min(partijen.length, van + stuk);
        w.postMessage({ partijen: partijen.slice(van, volgende), opties });
      };
      w.on('message', (verslagen) => {
        verslagen.forEach((v, i) => { uit[van + i] = v; });
        geef();
      });
      w.on('error', nee);
      geef();
    })));
  } finally {
    await Promise.all(groep.map((w) => w.terminate()));
  }
  return uit;
}

// ------------------------------------------------------------
// Samenvatten.
// ------------------------------------------------------------
// Cijfers die enkel voor dit spel gelden, naast de gedeelde cijfers van vatSamen.
function vatExtraSamen(partijen) {
  const perPartij = (f) => rond(gem(partijen.map(f)));
  const krachten = {};
  for (const type of Object.keys(partijen[0].krachten)) {
    krachten[type] = {
      opgeroepenPerPartij: perPartij((p) => p.krachten[type].opgeroepen),
      gewerktPerPartij: perPartij((p) => p.krachten[type].gewerkt),
    };
  }
  const doelen = {};
  for (const g of ALL_ROUND_GOALS) {
    const x = partijen.flatMap((p) => p.doelen.filter((d) => d.id === g.id));
    doelen[g.naam] = { keer: x.length, gemiddeld: rond(gem(x.flatMap((d) => d.punten))) };
  }
  const levenswerken = {};
  const stoelen = partijen.flatMap((p) => p.levenswerk);
  for (const lw of ALL_LEVENSWERK) {
    const x = stoelen.filter((s) => s.id === lw.id);
    levenswerken[lw.naam] = { gekozen: x.length, gehaaldProcent: rond(100 * gem(x.map((s) => (s.punten > 0 ? 1 : 0))), 1) };
  }
  const scherm = vatSamen(partijen.map((p) => ({ ...p, ...p.scherm })));
  return {
    gelijkeStandProcent: rond(100 * gem(partijen.map((p) => (Math.max(...winstDeel(p.eind)) < 1 ? 1 : 0))), 1),
    krachten,
    doelen,
    levenswerken,
    overAanHetEinde: {
      stapel: perPartij((p) => p.rest.stapel),
      stapelLeegProcent: rond(100 * gem(partijen.map((p) => (p.rest.stapel === 0 ? 1 : 0))), 1),
      ideeenPerSpeler: perPartij((p) => gem(p.rest.ideeen)),
      handPerSpeler: perPartij((p) => gem(p.rest.hand)),
    },
    // Dezelfde cijfers met de stand van het scorebord, dat levenswerk en gele krachten al meetelt.
    metSchermstand: { tussenstand: scherm.tussenstand, leiderswissels: scherm.leiderswissels, leiderWint: scherm.leiderWint },
  };
}

// Vaardigheidsproef. Partij 2j en 2j + 1 hebben dezelfde startwaarde en gewisselde stoelen: de eerste
// bot zit eerst op stoel 0, dan op stoel 1. De foutmarge rekent met het gemiddelde per paar.
function vatProefSamen(partijen, [a, b], info) {
  const stoel = (i) => i % 2;
  const winst = partijen.map((p, i) => 100 * winstDeel(p.eind)[stoel(i)]);
  const marge = partijen.map((p, i) => p.eind[stoel(i)].totaal - p.eind[1 - stoel(i)].totaal);
  const cijfer = (xs) => {
    const paren = xs.filter((_, i) => i % 2 === 0).map((x, j) => (x + xs[2 * j + 1]) / 2);
    return { gemiddeld: rond(gem(xs)), foutmarge: rond((1.96 * sd(paren)) / Math.sqrt(paren.length)) };
  };
  const vanBot = (bot, wissel) => {
    const eind = partijen.map((p, i) => p.eind[wissel ? 1 - stoel(i) : stoel(i)]);
    const acties = partijen.map((p, i) => p.acties[wissel ? 1 - stoel(i) : stoel(i)]);
    return {
      bot,
      score: rond(gem(eind.map((e) => e.totaal))),
      categorie: Object.fromEntries(CATEGORIEEN.map((c) => [c, rond(gem(eind.map((e) => e[c])))])),
      acties: Object.fromEntries(ACTIES.map((x, k) => [x, rond((100 / 26) * gem(acties.map((s) => s.reduce((t, r) => t + r[k], 0))), 1)])),
    };
  };
  return {
    ...info,
    spelers: 2,
    partijen: partijen.length,
    winstProcent: cijfer(winst),
    marge: { ...cijfer(marge), sd: rond(sd(marge)), p10: rond(pct(marge, 0.1), 1), mediaan: rond(pct(marge, 0.5), 1), p90: rond(pct(marge, 0.9), 1) },
    perStoel: [0, 1].map((s) => ({
      winstProcent: rond(gem(winst.filter((_, i) => stoel(i) === s)), 1),
      marge: rond(gem(marge.filter((_, i) => stoel(i) === s))),
    })),
    perBot: [vanBot(a, false), vanBot(b, true)],
  };
}

// ------------------------------------------------------------
// Een meting: spelen, samenvatten en wegschrijven.
// ------------------------------------------------------------
const vingerafdruk = (naam) => createHash('sha256').update(leesKlassiek(naam)).digest('hex').slice(0, 12);

async function meet(naam, keuze) {
  const proef = naam.split('-tegen-');
  const isProef = proef.length === 2;
  const [, bot, n] = naam.match(/^([a-z]+)-([1-4])$/) ?? [];
  if (!isProef && !bot) throw new Error(`onbekende meting ${naam}`);
  const soorten = isProef ? proef : [bot];
  const zoekt = soorten.includes('zoeker');

  let aantal = keuze.partijen ?? METINGEN[naam] ?? (zoekt ? 100 : 1000);
  if (isProef) aantal += aantal % 2;
  const van = keuze.van ?? EERSTE;
  const partijen = Array.from({ length: aantal }, (_, i) => {
    if (!isProef) return { seed: van + i, bots: Array(Number(n)).fill(bot) };
    return { seed: van + (i >> 1), bots: i % 2 ? [proef[1], proef[0]] : proef };
  });
  const opties = { zoeker: { k: keuze.k ?? STANDAARD_K, uitspeelEpsilon: 0.15 }, vuistregel: { epsilon: keuze.epsilon ?? 0 } };
  const werkers = Math.min(keuze.werkers ?? MAX_WERKERS, MAX_WERKERS);

  const begin = performance.now();
  const verslagen = await speelReeks(partijen, { opties, werkers, stuk: zoekt ? 1 : 25 });
  const seconden = (performance.now() - begin) / 1000;

  const info = {
    spel: 'De Academie, bestaande versie (app/klassiek)',
    meting: naam,
    bot: isProef ? `${proef[0]} tegen ${proef[1]}` : bot,
    instellingen: Object.fromEntries(soorten.filter((s) => opties[s]).map((s) => [s, opties[s]])),
    startwaarden: [partijen[0].seed, partijen[aantal - 1].seed],
    engine: { 'cards.js': vingerafdruk('cards.js'), 'game.js': vingerafdruk('game.js') },
    tijd: { seconden: rond(seconden, 1), werkers, partijenPerSeconde: rond(aantal / seconden, 1) },
  };
  const uit = isProef ? vatProefSamen(verslagen, proef, info) : { ...vatSamen(verslagen, info), extra: vatExtraSamen(verslagen) };
  mkdirSync(UITSLAG, { recursive: true });
  writeFileSync(new URL(`${naam}.json`, UITSLAG), `${JSON.stringify(uit, null, 2)}\n`);
  console.log(`${naam}: ${aantal} partijen in ${seconden.toFixed(1)} s, alle controles in orde`);
}

// ------------------------------------------------------------
// Overzicht op het scherm.
// ------------------------------------------------------------
function tabel(titel, kolommen, rijen) {
  const vakken = [[titel, ...kolommen.map((k) => k.kop)]];
  for (const [naam, f] of rijen) vakken.push([naam, ...kolommen.map((k) => (f ? String(f(k.u) ?? '') : ''))]);
  const breed = vakken[0].map((_, i) => Math.max(...vakken.map((v) => v[i].length)));
  console.log();
  for (const v of vakken) console.log(v.map((x, i) => (i ? x.padStart(breed[i] + 2) : x.padEnd(breed[i]))).join('').trimEnd());
}

function overzicht() {
  const volgorde = Object.keys(METINGEN);
  const plaats = (naam) => (volgorde.includes(naam) ? volgorde.indexOf(naam) : volgorde.length);
  const alle = readdirSync(UITSLAG).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))
    .sort((x, y) => plaats(x) - plaats(y) || x.localeCompare(y))
    .map((naam) => ({ kop: naam, u: JSON.parse(readFileSync(new URL(`${naam}.json`, UITSLAG), 'utf8')) }));

  const gewoon = alle.filter(({ u }) => u.score);
  const RIJ = ['Lezen', 'Schrijven', 'Spreken'];
  if (gewoon.length) {
    tabel('Zelfde bot voor iedereen', gewoon, [
      ['partijen', (u) => u.partijen],
      ['score gemiddeld', (u) => `${u.score.gemiddeld} ±${u.score.foutmarge}`],
      ['score sd', (u) => u.score.sd],
      ['score p10 / mediaan / p90', (u) => `${u.score.p10}/${u.score.mediaan}/${u.score.p90}`],
      ['score van de winnaar', (u) => u.winnaar],
      ['verschil eerste en tweede', (u) => u.marge.gemiddeld],
      ['verschil eerste en laatste', (u) => u.eersteLaatste],
      ['PUNTEN PER SPELER'],
      ...CATEGORIEEN.map((c) => [`  ${c}`, (u) => `${u.categorie[c]} (${u.aandeel[c]}%)`]),
      ['ACTIES IN PROCENT'],
      ...ACTIES.map((a) => [`  ${a}`, (u) => u.acties[a]]),
      ...[0, 1, 2, 3].map((r) => [`  ronde ${r + 1}, zelfde volgorde`, (u) => ACTIES.map((a) => Math.round(u.actiesPerRonde[r][a])).join('/')]),
      ['BORD'],
      ['  denkers per speler', (u) => `${u.kaartenGespeeld.gemiddeld} (sd ${u.kaartenGespeeld.sd})`],
      ...RIJ.map((naam, r) => [`  in ${naam}`, (u) => u.rijen[r]]),
      ['VERLOOP'],
      ['  winst per stoel in procent', (u) => u.perStoel.map((s) => Math.round(s.winst)).join('/')],
      ['  leiderswissels', (u) => u.leiderswissels],
      ['  leider na ronde 1/2/3 wint', (u) => u.leiderWint.map((x) => Math.round(x)).join('/')],
      ['  tafelstand na ronde 1 tot 4', (u) => u.tussenstand.map((x) => Math.round(x)).join('/')],
      ['  gelijke eerste plaats in %', (u) => u.extra.gelijkeStandProcent],
      ['KRACHTEN'],
      ['  roze met gevolg, per partij', (u) => u.rozePerPartij],
      ['  roze opgeroepen, per partij', (u) => u.extra.krachten.roze.opgeroepenPerPartij],
      ['  bruin met gevolg, per speler', (u) => u.bruinPerSpeler],
      ['  wit met gevolg, per partij', (u) => u.extra.krachten.wit.gewerktPerPartij],
      ['SAMENHANG MET WINNEN'],
      ...CATEGORIEEN.map((c) => [`  punten ${c}`, (u) => u.samenhang[c]]),
      ...ACTIES.map((a) => [`  keren ${a}`, (u) => u.samenhangActie[a]]),
      ['OVER AAN HET EINDE'],
      ['  ideeën per speler', (u) => u.extra.overAanHetEinde.ideeenPerSpeler],
      ['  kaarten in de hand', (u) => u.extra.overAanHetEinde.handPerSpeler],
      ['  kaarten in de stapel', (u) => u.extra.overAanHetEinde.stapel],
      ['  stapel leeg in % van de partijen', (u) => u.extra.overAanHetEinde.stapelLeegProcent],
      ['partijen per seconde', (u) => u.tijd.partijenPerSeconde],
    ]);
  }
  const proeven = alle.filter(({ u }) => u.winstProcent);
  if (proeven.length) {
    tabel('Vaardigheidsproef, 2 spelers', proeven, [
      ['partijen', (u) => u.partijen],
      ['winst van de eerste bot in %', (u) => `${u.winstProcent.gemiddeld} ±${u.winstProcent.foutmarge}`],
      ['  op stoel 1 en stoel 2', (u) => u.perStoel.map((s) => s.winstProcent).join(' en ')],
      ['marge gemiddeld', (u) => `${u.marge.gemiddeld} ±${u.marge.foutmarge}`],
      ['marge p10 / mediaan / p90', (u) => `${u.marge.p10}/${u.marge.mediaan}/${u.marge.p90}`],
      ['scores', (u) => u.perBot.map((b) => b.score).join(' en ')],
      ...CATEGORIEEN.map((c) => [`  punten ${c}`, (u) => u.perBot.map((b) => b.categorie[c]).join(' en ')]),
      ['partijen per seconde', (u) => u.tijd.partijenPerSeconde],
    ]);
  }
}

if (isMainThread && process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const woorden = process.argv.slice(2);
  const keuze = {};
  for (const w of woorden.filter((x) => x.startsWith('--'))) {
    const [, naam, waarde] = w.match(/^--(partijen|k|epsilon|werkers|van)=([\d.]+)$/) ?? [];
    if (!naam) throw new Error(`onbekende optie ${w}`);
    keuze[naam] = Number(waarde);
  }
  const namen = woorden.filter((x) => !x.startsWith('--'));
  if (namen[0] !== 'overzicht') {
    for (const naam of namen.length ? namen : Object.keys(METINGEN)) await meet(naam, keuze);
  }
  overzicht();
}
