// Maakt ../spelregels.md en ../denkers.md uit de regels en kaarten van het spel zelf.
//   node gereedschap/regels.mjs
// Pas dus nooit de documenten aan: verander src/data/regels.js, set.js, denkers.js of spelwaarden.js.
import { writeFileSync } from 'node:fs';
import { bonusPunten } from '../src/engine/motor.js';
import { REGELS } from '../src/data/regels.js';
import { TEGELS } from '../src/data/set.js';
import { IDEENAAM, IDEESYMBOOL, KENMERK, KLEUR, RIJNAAM, TRADNAAM, jaartal, krachtTekst, platteTekst } from '../src/data/tekst.js';
import { korteNaam } from '../src/data/namen.js';
import { A as R, AUTOMAAT, gem } from './cijfers.mjs';

const p = (t) => platteTekst(String(t));
const begin = (t) => { const s = p(t.replace(/^\{boek\}/, 'boeken')); return s.charAt(0).toUpperCase() + s.slice(1); };
const cel = (t) => p(t).replace(/\|/g, '/');
const tabel = (kop, rijen) => [`| ${kop.map(cel).join(' | ')} |`, `|${kop.map(() => '---').join('|')}|`, ...rijen.map((r) => `| ${r.map(cel).join(' | ')} |`)].join('\n');

function blok(b) {
  if (typeof b === 'string') return p(b);
  if (b.lijst) return b.lijst.map((x) => `- ${p(x)}`).join('\n');
  if (b.stappen) return b.stappen.map((x, i) => `${i + 1}. ${p(x)}`).join('\n');
  if (b.tabel) return tabel(b.tabel.kop, b.tabel.rijen);
  throw new Error('onbekend blok');
}
const hoofdstuk = (k) => { const r = REGELS.find((x) => x.k === k); return `## ${r.kop}\n\n${r.blokken.map(blok).join('\n\n')}`; };

const DOOS = tabel(['Wat', 'Aantal', 'Waarvoor'], [
  ['Denkerskaarten', R.kaarten.length, 'elke denker komt een keer voor'],
  ['Spelersborden', 5, 'drie rijen van vijf plaatsen'],
  ['Stenen', 5, 'elke zijde toont een idee, de zesde zijde is het Wilde Idee'],
  ['Bibliotheek', 1, 'toren om de stenen in te gooien, met een bak'],
  ['Idee-fiches', 75, '15 van elke soort'],
  ['Boek-fiches', 120, 'om op denkers te leggen'],
  ['Denkrichtingen', TEGELS.length, 'tegels met twee kanten, dus 16 doelen'],
  ['Levenswerken', R.bonussen.length, 'eigen doelen voor het einde van het spel'],
  ['Blokjes', 40, '8 per speler, om je beurten bij te houden'],
  ['Startspelerteken', 1, 'voor wie de ronde begint'],
]);

const TAFEL = `## Aan tafel klaarzetten

${[
    'Zet de Bibliotheek in het midden en gooi de vijf stenen erin.',
    'Leg de idee-fiches per soort en de boeken klaar. Raken fiches op, gebruik dan iets anders: de voorraad is onbeperkt.',
    'Schud de denkerskaarten. Leg er 3 open naast de Bibliotheek. De rest is de stapel. Kaarten die je aflegt, komen ernaast op een aflegstapel. Is de stapel leeg, schud dan de aflegstapel. Dat is de nieuwe stapel.',
    'Schud de tegels met denkrichtingen, draai ze willekeurig om en leg er 4 op een rij, een per ronde.',
    'Schud de levenswerken en leg ze gedekt op een stapel.',
    'Elke speler neemt een bord en 8 blokjes van een kleur.',
    'Kies willekeurig wie begint. Die krijgt het startspelerteken.',
  ].map((x, i) => `${i + 1}. ${x}`).join('\n')}

Met de blokjes tel je je beurten. Kies je een rij, zet dan een blokje op de eerste lege plaats van die rij en schuif het naar links langs je denkers. Is de rij vol, begin dan bij de vijfde denker. Het blokje blijft links van de rij staan tot de ronde voorbij is. Stel je een denker aan, zet dan een blokje boven je bord. Na elke ronde leg je een blokje op de denkrichting, op de plaats die je haalde. Haalde je geen plaats, leg het blokje dan naast de tegel. Daardoor heb je elke ronde een beurt minder.`;

// Alleen spelen aan tafel. De punten per niveau komen uit sim/automaat.mjs.
const ALLEEN = `## Alleen spelen aan tafel

Je speelt tegen de Automaat. Hij heeft een eigen bord en 8 blokjes, maar geen kaarten in de hand, geen ideeën en geen levenswerk. Jij speelt met de gewone regels. Kies vooraf een niveau.

Is de Automaat aan de beurt, leg dan een van zijn blokjes weg en draai de bovenste kaart van de stapel om. De traditie van die denker zegt wat hij doet.

${tabel(['Traditie', 'De Automaat', 'Wat je doet'], [
    ['contemplatief of eclectisch', 'stelt aan', 'Leg de kaart op zijn bord, in een rij die op de kaart staat. Kies de rij met de minste denkers. Is het gelijk, neem dan de bovenste. Hij betaalt niets.'],
    ['empirisch', 'leest', 'Neem uit de Bibliotheek een steen weg met een idee uit de kost van de kaart. Ligt dat er niet, neem dan met je ogen dicht een steen weg.'],
    ['normatief', 'schrijft', 'Leg 2 boeken op zijn denkers. Elk boek komt op de denker waar nog het meeste plaats is.'],
    ['dialectisch', 'spreekt', 'Leg de open kaart met de meeste punten gedekt naast zijn bord.'],
  ])}

${[
    'Stelt hij niet aan, of is er geen plaats meer in de rijen van de denker? Leg de omgedraaide kaart dan op de aflegstapel.',
    'Zijn twee keuzes even goed? Neem dan de bovenste rij, en daarin wat het meest links ligt. Passen er twee stenen, neem dan het idee dat eerst op de kaart staat.',
    'Het Wilde Idee telt voor hem niet als een idee uit de kost. Hij gooit de stenen enkel opnieuw als de Bibliotheek leeg is.',
    'De krachten van zijn denkers werken niet.',
    'Jouw roze krachten werken tijdens zijn beurt zoals bij een gewone speler.',
    `Geeft een van jouw krachten iets aan andere spelers, dan krijgt hij niets. Bij ${korteNaam(R.kaarten.find((k) => k.kracht.op[0].o === 'verdeel'))} trek je 3 kaarten: jij houdt er 2 en legt er 1 af. Kijkt een kracht wie de minste denkers in een rij heeft, dan tel je hem wel mee.`,
    'De denkrichtingen tel je zoals bij twee spelers.',
  ].map((x) => `- ${x}`).join('\n')}

Op het einde krijgt de Automaat de punten op zijn denkers, 1 punt per boek, 1 punt per gedekte kaart en zijn punten voor de denkrichtingen. Dan volgt het niveau.

${tabel(['Niveau', 'De Automaat krijgt'], [['Student', '20 punten minder'], ['Docent', 'wat hij heeft'], ['Professor', '20 punten meer'], ['Decaan', '30 punten meer']])}

Ter vergelijking: op niveau Docent haalt de Automaat gemiddeld ongeveer ${Math.round(gem(AUTOMAAT.find((x) => x.niveau === 'docent').au))} punten. In de computerversie speel je in je eentje tegen 1, 2 of 3 computerspelers.`;

const trap = (b) => (b.per ? `${b.per} ${b.per === 1 ? 'punt' : 'punten'} per stuk` : b.trap.map(([n, v], i, a) => `${i + 1 < a.length ? (a[i + 1][0] - 1 > n ? `${n} tot ${a[i + 1][0] - 1}` : n) : `${n} of meer`}: ${v} punten`).join(', '));
for (const b of R.bonussen) if (!b.per) for (const [n, v] of b.trap) if (bonusPunten(b, n) !== v) throw new Error(`Trap klopt niet: ${b.naam}`);

const WOORDEN = [
  ['Academie', 'je eigen bord met drie rijen'],
  ['Denker', 'een kaart met een filosoof of wetenschapper'],
  ['Aanstellen', 'een denker uit je hand op je bord leggen'],
  ['Idee', 'grondstof waarmee je denkers betaalt'],
  ['Wilde Idee', 'telt als elk idee dat je wil'],
  ['Bibliotheek', 'de toren met de vijf stenen'],
  ['Boek', '1 punt waard, en nodig om verder in een rij te komen'],
  ['Citeren', 'een kaart onder een denker schuiven, voor 1 punt'],
  ['Bewaren', 'een idee op een denker leggen, voor 1 punt'],
  ['Dialoog', 'wat je voert als je Spreken kiest: je trekt nieuwe kaarten'],
  ['Aflegstapel', 'de stapel met kaarten die afgelegd zijn'],
  ['Voorraad', 'fiches en boeken die van niemand zijn'],
  ['Denkrichting', 'het doel van een ronde, voor alle spelers'],
  ['Levenswerk', 'je eigen doel, voor het einde van het spel'],
  ['Traditie', `de manier van denken: ${TRADNAAM.slice(0, 4).join(', ')}. Een ${TRADNAAM[4]}e denker telt bij alle vier mee`],
];

// De levenswerken die van een kenmerk afhangen, met de namen van wie meetelt.
const KENMERKEN = Object.keys(KENMERK).map((c) => {
  const b = R.bonussen.find((x) => x.beeld === c); if (!b) throw new Error(`Geen levenswerk voor kenmerk ${c}`);
  return `- **${b.naam}** (${KENMERK[c]}): ${R.kaarten.filter(b.kaart).map((k) => k.naam).join(', ')}.`;
}).join('\n');

const doc = `# De Academie - Spelregels

> Dit document komt rechtstreeks uit het spel (\`node gereedschap/regels.mjs\` in de map \`academie-3d\`). Pas het niet met de hand aan.

De Academie is een spel voor 1 tot 5 spelers vanaf 14 jaar. Een spel duurt naar schatting 40 tot 70 minuten.

${hoofdstuk('doel')}

## De vijf ideeën

${tabel(['Idee', 'Symbool'], [...IDEENAAM.map((n, i) => [n, IDEESYMBOOL[i]]), ['Wilde Idee', 'ster']])}

Een ster in de kost van een denker is een idee naar keuze.

## In de doos

${DOOS}

${TAFEL}

${['start', 'beurt', 'aanstellen', 'rijen', 'bibliotheek', 'krachten', 'tradities', 'ronde', 'punten'].map(hoofdstuk).join('\n\n')}

${ALLEEN}

## De denkrichtingen

Elke tegel heeft twee kanten. Er komen er vier in het spel, een per ronde.

${tabel(['Tegel', 'Voorkant', 'Achterkant'], TEGELS.map(([a, b], i) => [i + 1, ...[a, b].map((x) => `${R.doelen[x].naam}: ${begin(R.doelen[x].tekst)}`)]))}

## De levenswerken

${tabel(['Levenswerk', 'Wat telt', 'Punten'], R.bonussen.map((b) => [b.naam, b.tekst, trap(b)]))}

Vijf levenswerken kijken naar het leven van een denker. Enkel wat bij Kenmerken staat, telt mee: je leest de kenmerken van een denker als je op de kaart klikt. Dit zijn de denkers per levenswerk:

${KENMERKEN}

## Woordenlijst

${tabel(['Woord', 'Betekenis'], WOORDEN)}

${hoofdstuk('denkers')}
`;

const jaren = (k) => {
  const voor = { ca: 'ca. ', trad: 'Volgens de overlevering ' }[k.ca] || '';
  if (k.overleden === null) return `${voor ? `${voor}geboren` : 'Geboren'} in ${jaartal(k.geboren)}`;
  return `${voor}${jaartal(k.geboren)} tot ${jaartal(k.overleden)}`;
};
const kost = (k) => {
  if (!k.kostTot) return 'niets';
  const d = k.kost.flatMap((n, i) => (n ? [`${n > 1 ? `${n} ` : ''}${IDEENAAM[i]}`] : []));
  if (k.wild) d.push(`${k.wild} naar keuze`);
  return d.join(k.of ? ' of ' : ', ');
};
const lijst = `# De Academie - De 170 denkers

> Dit document komt rechtstreeks uit het spel (\`node gereedschap/regels.mjs\` in de map \`academie-3d\`). Pas het niet met de hand aan.

De punten op een kaart zeggen niets over hoe belangrijk een denker is. Het kernidee is een samenvatting in eigen woorden. Het citaat staat tussen «», met de bron en de soort erbij. Bij de kracht staat de volledige regel. Op de kaart staat ze korter, met de zin over de denker eronder.

${R.kaarten.map((k) => `## ${k.naam}

${[
    `${`${jaren(k)}${k.plaats ? `, ${k.plaats}` : ''}`.replace(/\.$/, '')}.${k.werk ? ` Kernwerk: ${k.werk}${k.werkjaar ? ` (${k.werkjaar})` : ''}.` : ''}`,
    `- Citaat: «${k.citaat}»`,
    `- Bron: ${k.bron} Soort: ${k.soort}.`,
    `- Vraag: ${k.vraag}`,
    `- **${k.begrip}**: ${k.kernidee}`,
    `- Traditie: ${TRADNAAM[k.trad]}. Rij: ${k.rijen.map((r) => RIJNAAM[r]).join(', ')}. Kost: ${kost(k)}. Punten: ${k.vp}. Boeken: ${k.cap}.`,
    k.kracht ? `- ${KLEUR[k.kracht.kl].naam}: ${p(krachtTekst(k.kracht))}` : '- Geen kracht.',
    k.kracht ? `- Zin over de denker, onder de kracht: ${k.aanloop}` : null,
    k.kracht && k.waarom && k.waarom !== k.aanloop ? `- Waarom deze kracht: ${k.waarom}` : null,
    k.kenmerk.length ? `- Kenmerken: ${k.kenmerk.map((c) => KENMERK[c]).join('; ')}.` : null,
  ].filter(Boolean).join('\n')}`).join('\n\n')}
`;

for (const [naam, t] of [['spelregels.md', doc], ['denkers.md', lijst]]) {
  const rest = t.match(/\{\w+\}/g);
  if (rest) throw new Error(`${naam}: teken zonder tekst ${[...new Set(rest)].join(' ')}`);
  writeFileSync(new URL(`../../${naam}`, import.meta.url), t);
  console.log(`${naam}: ${t.split('\n').length} regels`);
}
