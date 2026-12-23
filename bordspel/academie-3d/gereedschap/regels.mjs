// Maakt ../spelregels.md en ../denkers.md uit de regels en kaarten van het spel zelf.
//   node gereedschap/regels.mjs
// Pas dus nooit de documenten aan: verander src/data/regels.js, set.js, denkers.js of spelwaarden.js.
import { writeFileSync } from 'node:fs';
import { bonusPunten } from '../src/engine/motor.js';
import { REGELS } from '../src/data/regels.js';
import { TEGELS, maakAcademie } from '../src/data/set.js';
import { IDEENAAM, IDEESYMBOOL, KLEUR, RIJNAAM, TRADNAAM, jaartal, krachtTekst, platteTekst } from '../src/data/tekst.js';

const R = maakAcademie();
const p = (t) => platteTekst(String(t));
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
  ['Boek-fiches', 75, 'om op denkers te leggen'],
  ['Paradigmaverschuivingen', TEGELS.length, 'tegels met twee kanten, dus 16 doelen'],
  ['Levenswerken', R.bonussen.length, 'eigen doelen voor het einde van het spel'],
  ['Blokjes', 40, '8 per speler, om je beurten bij te houden'],
  ['Startspelerteken', 1, 'voor wie de ronde begint'],
]);

const TAFEL = `## Aan tafel klaarzetten

${[
    'Zet de Bibliotheek in het midden en gooi de vijf stenen erin.',
    'Leg de idee-fiches per soort en de boeken klaar. Raken fiches op, gebruik dan iets anders: de voorraad is onbeperkt.',
    'Schud de denkerskaarten. Leg er 3 open naast de Bibliotheek. De rest is de stapel.',
    'Schud de tegels met paradigmaverschuivingen, draai ze willekeurig om en leg er 4 op een rij, een per ronde.',
    'Elke speler neemt een bord en 8 blokjes van een kleur.',
    'Kies willekeurig wie begint. Die krijgt het startspelerteken.',
  ].map((x, i) => `${i + 1}. ${x}`).join('\n')}

Met de blokjes tel je je beurten. Kies je een rij, zet dan een blokje op de eerste lege plaats van die rij en schuif het naar links langs je denkers. Het blokje blijft links van de rij staan tot de ronde voorbij is. Stel je een denker aan, zet dan een blokje boven je bord. Na elke ronde leg je een blokje op de paradigmaverschuiving, op de plaats die je haalde. Daardoor heb je elke ronde een beurt minder.`;

const trap = (b) => (b.per ? `${b.per} ${b.per === 1 ? 'punt' : 'punten'} per stuk` : b.trap.map(([n, v], i, a) => `${i + 1 < a.length ? (a[i + 1][0] - 1 > n ? `${n} tot ${a[i + 1][0] - 1}` : n) : `${n} of meer`}: ${v} punten`).join(', '));
for (const b of R.bonussen) if (!b.per) for (const [n, v] of b.trap) if (bonusPunten(b, n) !== v) throw new Error(`Trap klopt niet: ${b.naam}`);

const WOORDEN = [
  ['Academie', 'je eigen bord met drie rijen'],
  ['Denker', 'een kaart met een filosoof of wetenschapper'],
  ['Idee', 'grondstof waarmee je denkers betaalt'],
  ['Wilde Idee', 'telt als elk idee dat je wil'],
  ['Bibliotheek', 'de toren met de vijf stenen'],
  ['Boek', '1 punt waard, en nodig om verder in een rij te komen'],
  ['Citeren', 'een kaart onder een denker schuiven, voor 1 punt'],
  ['Bewaren', 'een idee op een denker leggen, voor 1 punt'],
  ['Dialoog', 'nieuwe kaarten trekken met Spreken'],
  ['Paradigmaverschuiving', 'het doel van een ronde, voor alle spelers'],
  ['Levenswerk', 'je eigen doel, voor het einde van het spel'],
  ['Traditie', `de manier van denken: ${TRADNAAM.slice(0, 4).join(', ')}. Een ${TRADNAAM[4]}e denker telt bij alle vier mee`],
];

const doc = `# De Academie - Spelregels

> Dit document komt rechtstreeks uit het spel (\`node gereedschap/regels.mjs\` in de map \`academie-3d\`). Pas het niet met de hand aan.

De Academie is een spel voor 1 tot 5 spelers vanaf 14 jaar. Een spel duurt 40 tot 70 minuten.

${hoofdstuk('doel')}

## De vijf ideeën

${tabel(['Idee', 'Symbool'], IDEENAAM.map((n, i) => [n, IDEESYMBOOL[i]]))}

## In de doos

${DOOS}

${TAFEL}

${['start', 'beurt', 'aanstellen', 'rijen', 'bibliotheek', 'krachten', 'ronde', 'punten'].map(hoofdstuk).join('\n\n')}

## De paradigmaverschuivingen

Elke tegel heeft twee kanten. Er komen er vier in het spel, een per ronde.

${tabel(['Tegel', 'Voorkant', 'Achterkant'], TEGELS.map(([a, b], i) => [i + 1, `${R.doelen[a].naam}: ${R.doelen[a].tekst.replace(/^\{boek\}/, 'boeken')}`, `${R.doelen[b].naam}: ${R.doelen[b].tekst.replace(/^\{boek\}/, 'boeken')}`]))}

## De levenswerken

${tabel(['Levenswerk', 'Wat telt', 'Punten'], R.bonussen.map((b) => [b.naam, b.tekst, trap(b)]))}

## Woordenlijst

${tabel(['Woord', 'Betekenis'], WOORDEN)}

${hoofdstuk('denkers')}
`;

const jaren = (k) => `${k.ca === 'ca' ? 'ca. ' : ''}${jaartal(k.geboren)}${k.overleden === null ? '' : ` tot ${jaartal(k.overleden)}`}`;
const kost = (k) => {
  if (!k.kostTot) return 'niets';
  const d = k.kost.flatMap((n, i) => (n ? [`${n > 1 ? `${n} ` : ''}${IDEENAAM[i]}`] : []));
  if (k.wild) d.push(`${k.wild} naar keuze`);
  return d.join(k.of ? ' of ' : ', ');
};
const lijst = `# De Academie - De 170 denkers

> Dit document komt rechtstreeks uit het spel (\`node gereedschap/regels.mjs\` in de map \`academie-3d\`). Pas het niet met de hand aan.

De punten op een kaart zeggen niets over hoe belangrijk een denker is. Het kernidee is een samenvatting in eigen woorden en geen citaat.

${R.kaarten.map((k) => `## ${k.naam}

${[
    `${jaren(k)}, ${k.plaats}. Kernwerk: ${k.werk}${k.werkjaar ? ` (${k.werkjaar})` : ''}.`,
    `- **${k.begrip}**: ${k.kernidee}`,
    `- Traditie: ${TRADNAAM[k.trad]}. Rij: ${k.rijen.map((r) => RIJNAAM[r]).join(', ')}. Kost: ${kost(k)}. Punten: ${k.vp}. Boeken: ${k.cap}.`,
    k.kracht ? `- ${KLEUR[k.kracht.kl].naam}: ${p(krachtTekst(k.kracht))}` : '- Geen kracht.',
    k.kracht && k.waarom ? `- Waarom deze kracht: ${k.waarom}` : null,
  ].filter(Boolean).join('\n')}`).join('\n\n')}
`;

for (const [naam, t] of [['spelregels.md', doc], ['denkers.md', lijst]]) {
  const rest = t.match(/\{\w+\}/g);
  if (rest) throw new Error(`${naam}: teken zonder tekst ${[...new Set(rest)].join(' ')}`);
  writeFileSync(new URL(`../../${naam}`, import.meta.url), t);
  console.log(`${naam}: ${t.split('\n').length} regels`);
}
