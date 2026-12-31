// Maakt ../ontwerpdocument.md, ../analyse-wingspan-mapping.md en ../balans-analyse.md.
//   node gereedschap/documenten.mjs
// Alle cijfers komen uit de kaartensets en uit de metingen in sim/uitslagen.
import { writeFileSync } from 'node:fs';
import { BEURTEN, BOEKKOST, DOELPUNTEN, OPBRENGST } from '../src/engine/motor.js';
import { TEGELS } from '../src/data/set.js';
import { IDEENAAM, IDEESYMBOOL, KLEUR, RONDENAAM, platteTekst } from '../src/data/tekst.js';
import { A, ALLEN, AUTOMAAT, KLEUREN, KLEURWOORD, MECHANIEKEN, METING, NIVEAUS, OUD, RIJNAAM, RIJSOORT, TRADNAAM, VOORRAAD, W, ZOEKER, gem, nl, plus, protocol, tel } from './cijfers.mjs';

const cel = (t) => String(t).replace(/\|/g, '/');
const tabel = (kop, rijen) => [`| ${kop.map(cel).join(' | ')} |`, `|${kop.map(() => '---').join('|')}|`, ...rijen.map((r) => `| ${r.map(cel).join(' | ')} |`)].join('\n');
const lijst = (xs) => xs.map((x) => `- ${x}`).join('\n');
const HERKOMST = (wat) => `> Dit document komt uit het spel zelf (\`node gereedschap/documenten.mjs\` in de map \`academie-3d\`). ${wat}`;
const pct = (n, tot = 170) => `${nl((100 * n) / tot)}%`;
const kleur = (R) => tel(R, (k) => k.kracht?.kl ?? 'geen');
const kA = kleur(A); const kW = kleur(W);
const naam = (id) => { const k = A.kaarten.find((x) => x.id === id); if (!k) throw new Error(`geen denker ${id}`); return k.naam; };
const N = [2, 3, 4, 5];
const SOORT = (soort) => A.kaarten.filter((k) => k.soort === soort).length;

// ------------------------------------------------------------------ analyse-wingspan-mapping.md
const WOORD = { ja: 'zoals Wingspan', deels: 'deels', nee: 'ontbrak of week af' };
const telOud = (ok) => MECHANIEKEN.flatMap((g) => g[1]).filter((x) => x.ok === ok).length;
const totaal = MECHANIEKEN.flatMap((g) => g[1]).length;
const perKost = (R) => { const h = {}; for (const k of R.kaarten) (h[k.kostTot] ||= []).push(k.vp); return h; };
const pkA = perKost(A); const pkW = perKost(W);
const soorten = [0, 1, 2, 3, 4].map((i) => gem(A.kaarten.map((k) => k.kost[i])) * 170);
const vrij = gem(A.kaarten.map((k) => k.wild)) * 170;
const reeks = (rij) => OPBRENGST[rij];
const ruil = (rij, i) => (i % 2 ? ['kaart → idee', 'idee → boek', 'boek → kaart'][rij] : '');

const mapping = `# Wingspan → De Academie: volledige mechaniekenanalyse

${HERKOMST('De beweringen over de oude app zijn nagekeken in de code van `app/klassiek`.')}

Van de ${totaal} mechanieken hieronder werkten er in de oude app ${telOud('ja')} zoals in Wingspan, ${telOud('deels')} deels en ${telOud('nee')} niet. In de nieuwe versie zitten ze er allemaal in. Waar "eigen invulling" staat, wijkt De Academie met opzet af.

---

## 1. Alle mechanieken naast elkaar

${MECHANIEKEN.map(([kop, rijen]) => `### ${kop}\n\n${tabel(['Mechaniek', 'Wingspan', 'Oude app', 'Stand oude app', 'Nieuwe versie'], rijen.map((x) => [x.m, x.w, x.o, WOORD[x.ok], `${x.n}${x.eigen ? ' (eigen invulling)' : ''}`]))}`).join('\n\n')}

---

## 2. Rij-progressie

De opbrengst hangt af van het aantal denkers dat er al staat.

${tabel(['Denkers in de rij', 'Lezen: ideeën', 'Schrijven: boeken', 'Spreken: kaarten', 'Ruilen'], [0, 1, 2, 3, 4, 5].map((i) => [i, reeks(0)[i], reeks(1)[i], reeks(2)[i], ruil(0, i) ? [0, 1, 2].map((r) => ruil(r, i)).join(', ') : '']))}

Bij Spreken kies je voor elke kaart opnieuw: een open kaart of de stapel.

---

## 3. Boekkosten per kolom

${tabel(['Kolom', 1, 2, 3, 4, 5], [['Boekkosten', ...BOEKKOST]])}

De speler haalt die boeken weg bij denkers naar keuze.

---

## 4. Nestsoorten → traditie

${tabel(['Traditie', 'Betekenis', 'Aantal denkers', 'Voorbeelden'], [
    [0, 'innerlijke reflectie en metafysica'], [1, 'observatie, wetenschap en ervaring'], [2, 'dialoog, synthese en tegenstelling'], [3, 'ethiek en politiek, hoe het moet zijn'], [4, 'over de grenzen heen'],
  ].map(([t, b]) => [TRADNAAM[t], b, A.kaarten.filter((k) => k.trad === t).length, A.kaarten.filter((k) => k.trad === t).filter((_, i, a) => i % Math.ceil(a.length / 5) === 0).slice(0, 5).map((k) => k.naam).join(', ')]))}

Een eclectische denker telt bij elke traditie mee, zoals een sternest in Wingspan. Tradities tellen voor denkrichtingen, levenswerken en sommige krachten.

---

## 5. Vleugelwijdte → geboortejaar

In een eerdere versie had elke filosoof een invloed van 1 tot 9. Dat getal is weg. Het rangschikte denkers op belang en daar bestaat geen eerlijke meetlat voor. Het geboortejaar is een feit, is op te zoeken en geeft de jacht een betekenis:

${lijst([
    `**Navolging**: draai de bovenste kaart om. Is die denker later geboren dan het jaartal op de kaart? Dan schuif je de kaart eronder. Zo wordt ${naam(7)} gelezen door wie na hem kwam.`,
    '**Kritiek**: hetzelfde, maar dan voor wie vroeger geboren is. Een denker geeft kritiek op voorgangers.',
  ])}

---

## 6. Krachttypes

${tabel(['Kleur', 'Wingspan', 'De Academie', 'Wanneer', 'Aantal in Wingspan', 'Aantal in De Academie'], [
    ['bruin', 'When activated'], ['wit', 'When played'], ['roze', 'Once between turns'], ['blauw', 'End of round (uitbreiding)'], ['geel', 'Game end (uitbreiding)'],
  ].map(([k, w]) => [KLEURWOORD[k], w, KLEUR[k].naam, KLEUR[k].uitleg, kW[k] || 0, kA[k]]))}

Wingspan heeft ook ${kW.geen} vogels zonder kracht. In De Academie heeft elke denker een kracht, met een zin die uitlegt wat die met het werk van de denker te maken heeft.

---

## 7. Terminologie

${tabel(['Eerdere versie', 'Nu'], [['Tijdens Onderzoek', 'Tijdens de beurt'], ['Tussen beurten', 'Tijdgeest'], ['Bij Aanstelling', 'Bij aanstelling'], ['n.v.t.', 'Einde van de ronde'], ['n.v.t.', 'Einde van het spel'], ['Referentie', 'geciteerde kaart'], ['Opgeslagen idee', 'bewaard idee'], ['Invloed', 'geboortejaar']])}

---

## 8. Mechanieken die er nu bij zijn

${lijst([
    '**Bewaren** (Wingspan: cache). Een idee op een denker is 1 punt waard, maar je kan er niet meer mee betalen.',
    '**Navolging, Kritiek en Out of the box denken** (Wingspan: roofvogels). Je hebt geluk nodig: de bovenste kaart of de stenen beslissen.',
    '**Ruilen** bij 1, 3 en 5 denkers in een rij.',
    '**Herhalen**: een denker gebruikt de bruine kracht van een andere denker.',
    '**Een extra denker aanstellen** met een witte kracht.',
    `**Krachten voor iedereen**: op ${ALLEN.a} denkers (Wingspan: ${ALLEN.w}). ${naam(89)} geeft alle spelers een idee Ethiek.`,
    '**Roze krachten die werken**: ze letten op wat een ander doet, bijvoorbeeld een denker aanstellen in Lezen.',
  ])}

---

## 9. Open kaarten

${lijst(['Er liggen altijd 3 kaarten open.', 'Neem je er een, dan wordt de plaats op het einde van je beurt aangevuld.', 'Aan het einde van elke ronde worden alle 3 de kaarten vervangen.'])}

---

## 10. Eindscore

${tabel(['Bron', 'Punten'], [['Denkers', 'waarde op de kaart'], ['Boeken', '1 per boek'], ['Geciteerde kaarten', '1 per kaart'], ['Bewaarde ideeën', '1 per idee op een denker'], ['Denkrichtingen', 'volgens je plaats, per ronde'], ['Levenswerk', 'volgens de trap op de kaart'], ['Gele krachten', 'volgens de kaart'], ['Overgebleven ideeën', 'enkel bij een gelijke stand']])}

---

## 11. De kaartensets naast elkaar

${tabel(['', 'Wingspan', 'De Academie'], [
    ['Kaarten', W.kaarten.length, A.kaarten.length],
    ['Punten per kaart, gemiddeld', nl(gem(W.kaarten.map((k) => k.vp)), 2), nl(gem(A.kaarten.map((k) => k.vp)), 2)],
    ['Plaats voor eieren of boeken, gemiddeld', nl(gem(W.kaarten.map((k) => k.cap)), 2), nl(gem(A.kaarten.map((k) => k.cap)), 2)],
    ...[0, 1, 2, 3].map((k) => [`Kost ${k}`, `${pkW[k].length} kaarten, ${nl(gem(pkW[k]))} punten`, `${pkA[k].length} kaarten, ${nl(gem(pkA[k]))} punten`]),
    ['Bonuskaarten', W.bonussen.length, A.bonussen.length], ['Doelen per ronde', W.doelen.length, A.doelen.length],
  ])}
`;

// ------------------------------------------------------------------ balans-analyse.md
const m = (n, s, f, d = 1) => nl(f(METING[n][s]), d);
const vergelijk = (kop, f, d = 1, na = '') => [kop, ...N.flatMap((n) => [`${m(n, 'w', f, d)}${na}`, `${m(n, 'a', f, d)}${na}`])];
const KOP = ['', ...N.flatMap((n) => [`${n} sp. Wingspan`, `${n} sp. Academie`])];
const en = (xs) => xs.join(', ').replace(/, ([^,]*)$/, ' en $1');
const aantal = en(N.map((n) => `${nl(METING[n].a.partijen, 0)} met ${n}`));
const P = protocol();
const uitslagP = (x) => (x.gehaald === null ? 'geen streefwaarde' : x.gehaald ? 'gehaald' : 'niet gehaald');
const kracht = (R, s, n) => { const u = METING[n][s]; return [...u.kaarten].filter((x) => x.g >= 60).sort((x, y) => y.d - x.d); };
const spreiding = (s, n) => { const xs = kracht(null, s, n); const mm = gem(xs.map((x) => x.d)); const ruis = gem(xs.map((x) => (100 ** 2 * (1 / n) * (1 - 1 / n)) / x.g)); return Math.sqrt(Math.max(0, gem(xs.map((x) => (x.d - mm) ** 2)) - ruis)); };
const top = (R, s, n, a, b) => kracht(R, s, n).slice(a, b).map((x) => `${R.kaarten[x.c].naam} (${plus(x.d, 0)})`).join(', ');
// Hoe zeker zijn de lijsten met sterkste en zwakste kaarten? De marge hangt af van hoe vaak een kaart gespeeld is.
const marge = () => {
  const xs = [[A, 'a'], [W, 'w']].flatMap(([R, s]) => { const k = kracht(R, s, 2); return [...k.slice(0, 10), ...k.slice(-10)].map((x) => ({ naam: R.kaarten[x.c].naam, d: x.d, g: x.g, f: 98 / Math.sqrt(x.g) })); });
  const g = xs.map((x) => x.g); const f = xs.map((x) => x.f); const toeval = xs.filter((x) => Math.abs(x.d) < x.f).map((x) => x.naam);
  return `Deze kaarten zijn ${Math.min(...g)} tot ${Math.max(...g)} keer gespeeld. De foutenmarge is ${nl(Math.min(...f), 0)} tot ${nl(Math.max(...f), 0)} procentpunt naar boven of onder.${toeval.length ? ` Bij ${en(toeval)} kan het verschil toeval zijn.` : ''}`;
};
const NIV = { student: 'Student', docent: 'Docent', professor: 'Professor' };
const zelf = (nv, n) => NIVEAUS.find((x) => x.wat === 'zelf' && x.niveau === nv && x.spelers === n);
const duel = (a, b) => NIVEAUS.find((x) => x.wat === 'duel' && x.a === a && x.b === b);
const wintVan = (nv, extra) => { const x = AUTOMAAT.find((y) => y.niveau === nv); return x ? `${nl((100 * gem(x.ik.map((v, i) => (v > x.au[i] + extra ? 1 : v === x.au[i] + extra ? 0.5 : 0)))), 0)}%` : ''; };
const VR = (n, nv, wat) => VOORRAAD.find((x) => x.spelers === n && x.niveau === nv && x.wat.startsWith(wat));

const rijTel = (R) => R.kaarten.filter((k) => k.rijen.length === 1).length; const ENKEL = rijTel(A); const ENKELW = rijTel(W);
const zoals = (ok) => (ok ? 'zoals Wingspan' : 'wijkt af van Wingspan'); const goed = (ok) => (ok ? 'geen probleem' : 'let op');
const dicht = (f, marge, n = 4) => Math.abs(f(METING[n].a) - f(METING[n].w)) <= marge;
const VIER = ['Common Raven', 'Chihuahuan Raven', 'Killdeer', 'Franklin\'s Gull']; const vogels = kracht(W, 'w', 2); const plaats = VIER.map((v) => vogels.findIndex((x) => W.kaarten[x.c].naam.replace('\u2019', '\'') === v) + 1);
if (plaats.some((x) => !x)) throw new Error(`vogel niet gevonden: ${plaats}`);
const E = protocol().find((x) => x.test === 'E');
const balans = `# De Academie - Balansanalyse en testgids

${HERKOMST('De metingen staan in `sim/uitslagen`.')}

Computerspelers speelden Wingspan en De Academie duizenden keren, met dezelfde spelmotor en dezelfde soort speler. Per spel waren dat ${aantal} spelers. De computerspeler leerde elk spel door tegen zichzelf te spelen.

---

## 1. Verdeling over de tijd en de tradities

${(() => { const V = [['voor 500', -9999, 500], ['500 tot 1400', 500, 1400], ['1400 tot 1600', 1400, 1600], ['1600 tot 1700', 1600, 1700], ['1700 tot 1800', 1700, 1800], ['1800 tot 1900', 1800, 1900], ['vanaf 1900', 1900, 9999]]; return tabel(['Geboren', 'Denkers', 'Aandeel', ...TRADNAAM], V.map(([t, a, b]) => { const ks = A.kaarten.filter((k) => k.geboren >= a && k.geboren < b); return [t, ks.length, pct(ks.length), ...[0, 1, 2, 3, 4].map((i) => ks.filter((k) => k.trad === i).length)]; })); })()}

Van de 170 denkers zijn er ${A.kaarten.filter((k) => k.kenmerk.includes('v')).length} vrouwen en ${A.kaarten.filter((k) => k.kenmerk.includes('u')).length} denkers die buiten Europa, de VS en Canada geboren zijn. De stroming van elke denker staat in de Denkersgids van het spel.

---

## 2. Verdeling per krachttype

${tabel(['Krachttype', 'Wingspan', 'De Academie', 'Aandeel'], [...KLEUREN, 'geen'].map((k) => [KLEURWOORD[k], kW[k] || 0, kA[k] || 0, pct(kA[k] || 0)]))}

De groenblauwe en gele krachten bestaan in Wingspan enkel in de uitbreidingen.

---

## 3. Kosten en punten

${tabel(['Kost', 'Wingspan: kaarten', 'Wingspan: punten', 'Academie: kaarten', 'Academie: punten', 'Academie: laagste en hoogste'], [0, 1, 2, 3].map((k) => [k, pkW[k].length, nl(gem(pkW[k])), pkA[k].length, nl(gem(pkA[k])), `${Math.min(...pkA[k])} tot ${Math.max(...pkA[k])}`]))}

De oude formule (kost x 2,5 + 1) gaf kaarten van 8 tot 10 punten bij kost 3. Dat was te veel: ook in Wingspan zijn zulke kaarten gemiddeld maar ${nl(gem(pkW[3]))} punten waard. De punten zeggen niets over hoe belangrijk een denker is.

---

## 4. Verdeling per vaardigheid

${tabel(['Rijen op de kaart', 'Wingspan', 'De Academie'], RIJSOORT.map(([k, t]) => [t, tel(W, (x) => x.rijen.join(''))[k] || 0, tel(A, (x) => x.rijen.join(''))[k] || 0]))}

In de eerste versie pasten 80 kaarten in alle drie de rijen en nog eens 80 in Lezen en Schrijven. Dan maakt de keuze van een rij weinig uit. Nu passen er ${ENKEL} in een enkele rij (Wingspan ${ENKELW}).

---

## 5. Ideeën in de kosten

${tabel(['Idee', 'Keer gevraagd', 'Aandeel'], [...IDEENAAM.map((n, i) => [`${IDEESYMBOOL[i]} (${n})`, Math.round(soorten[i]), pct(soorten[i], soorten.reduce((x, y) => x + y) + vrij)]), ['naar keuze', Math.round(vrij), pct(vrij, soorten.reduce((x, y) => x + y) + vrij)]])}

---

## 6. Het testprotocol, uitgevoerd

De testen A tot E stonden al in dit document. Enkel de meting van de eerste denker in de eerste 3 beurten is nieuw. Hieronder staan de uitkomsten bij 4 spelers (${nl(METING[4].a.partijen, 0)} partijen).

${tabel(['Test', 'Wat er gemeten is', 'Doel', 'De Academie', 'Wingspan', 'Uitkomst'], P.map((x) => [x.test, x.vraag, x.doel, x.a, x.w, uitslagP(x)]))}

${lijst([
    `**A. Begin.** Een speler stelt gemiddeld ${nl(METING[4].a.begin.inRonde[0])} denkers aan in ronde 1. In Wingspan is dat ${nl(METING[4].w.begin.inRonde[0])}.`,
    `**B. Motor.** Het doel van 2 krachten per beurt ligt hoger dan wat Wingspan zelf haalt: ${nl(METING[4].w.bruinPerBeurt[2], 2)} in ronde 3 en ${nl(METING[4].w.bruinPerBeurt[3], 2)} in ronde 4. De Academie haalt ${nl(METING[4].a.bruinPerBeurt[2], 2)} en ${nl(METING[4].a.bruinPerBeurt[3], 2)}. Het doel is losgelaten, want hoger mikken geeft een ander spel dan Wingspan.`,
    `**D. Roze.** Met 2 spelers werken ${nl(METING[2].a.rozePerPartij)} roze krachten per spel, met 3 spelers ${nl(METING[3].a.rozePerPartij)} en met 5 spelers ${nl(METING[5].a.rozePerPartij)}. Hoe meer spelers, hoe meer een roze kracht waard is. In Wingspan is dat ook zo.`,
    `**E. Bouwstijlen.** Een bord telt als breed als de rijen hoogstens 1 denker verschillen. Anders telt de langste rij. Zijn twee rijen samen het langst, dan telt het bord als twee rijen. De zwakste stijl wint ${E.a}, in Wingspan ${E.w}.`,
  ])}

${tabel(['Bouwstijl (4 spelers)', 'Wingspan: borden', 'Wingspan: wint', 'Academie: borden', 'Academie: wint'], Object.keys(METING[4].a.stijl).map((k) => [k, `${nl(METING[4].w.stijl[k].deel)}%`, `${nl(METING[4].w.stijl[k].wint)}%`, `${nl(METING[4].a.stijl[k].deel)}%`, `${nl(METING[4].a.stijl[k].wint)}%`]))}

Bij 4 spelers wint een gemiddeld bord 25% van de partijen.

---

## 7. Aandachtspunten

${tabel(['Vraag', 'Meting', 'Oordeel'], [
    ['Zitten spelers vast met dure kaarten?', `${nl(METING[4].a.begin.binnenDrie)}% stelt in de eerste 3 beurten een denker aan (Wingspan ${nl(METING[4].w.begin.binnenDrie)}%)`, goed(METING[4].a.begin.binnenDrie > 90)],
    ['Loopt een sterke start uit de hand?', `wie na ronde 1 voorstaat, wint ${nl(METING[4].a.leiderWint[0])}% (Wingspan ${nl(METING[4].w.leiderWint[0])}%)`, zoals(dicht((u) => u.leiderWint[0], 5))],
    ['Wisselt de leiding?', `${nl(METING[4].a.leiderswissels)} keer per spel met 4 (Wingspan ${nl(METING[4].w.leiderswissels)})`, zoals(dicht((u) => u.leiderswissels, 1))],
    ['Heeft de startspeler voordeel?', `wint ${nl(METING[4].a.perStoel[0].winst)}% met 4 spelers (eerlijk is 25%)`, goed(Math.abs(METING[4].a.perStoel[0].winst - 25) <= 3)],
    ['Zijn er te sterke of te zwakke kaarten?', `spreiding ${nl(spreiding('a', 2))} procentpunt (Wingspan ${nl(spreiding('w', 2))})`, zoals(spreiding('a', 2) <= spreiding('w', 2) + 1)],
  ])}

### Sterkste en zwakste kaarten

Hoeveel procentpunt vaker wint wie deze kaart speelt (2 spelers)?

${lijst([
    `De Academie, sterkst: ${top(A, 'a', 2, 0, 10)}.`,
    `De Academie, zwakst: ${top(A, 'a', 2, -10)}.`,
    `Wingspan, sterkst: ${top(W, 'w', 2, 0, 10)}.`,
    `Wingspan, zwakst: ${top(W, 'w', 2, -10)}.`,
  ])}

${marge()}

Bij een eerste meting sprongen enkele denkers eruit. De waarden van 23 denkers zijn daarna bijgesteld. ${naam(138)} bijvoorbeeld paste in twee rijen en won te vaak: hij hoort nu enkel nog in Spreken.

Voor Wingspan bestaat een [analyse van 4500 partijen op Board Game Arena](https://boardgamegeek.com/thread/3447665/more-stats-from-analysing-4500-wingspan-games-on-b). Die noemt ${en(VIER)} de sterkste vogels. In deze meting staan ze op plaats ${en(plaats)} van de ${vogels.length} vogels die minstens 60 keer gespeeld zijn.

---

## 8. Alle cijfers per spelersaantal

${tabel(KOP, [
    vergelijk('Gemiddelde score', (u) => u.score.gemiddeld), vergelijk('Standaardafwijking', (u) => u.score.sd), vergelijk('Score van de winnaar', (u) => u.winnaar),
    vergelijk('Voorsprong op de tweede', (u) => u.marge.gemiddeld), vergelijk('Verschil eerste en laatste', (u) => u.eersteLaatste),
    vergelijk('Punten: kaarten', (u) => u.aandeel.kaarten, 1, '%'), vergelijk('Punten: eieren of boeken', (u) => u.aandeel.eieren, 1, '%'), vergelijk('Punten: doelen', (u) => u.aandeel.doelen, 1, '%'),
    vergelijk('Punten: onder een kaart', (u) => u.aandeel.geciteerd, 1, '%'), vergelijk('Punten: bonuskaart', (u) => u.aandeel.bonus, 1, '%'), vergelijk('Punten: op een kaart bewaard', (u) => u.aandeel.opgeslagen, 1, '%'),
    vergelijk('Beurten: kaart spelen', (u) => u.acties.aanstellen, 1, '%'), vergelijk('Beurten: voedsel of ideeën', (u) => u.acties.lezen, 1, '%'), vergelijk('Beurten: eieren of boeken', (u) => u.acties.schrijven, 1, '%'), vergelijk('Beurten: kaarten trekken', (u) => u.acties.spreken, 1, '%'),
    vergelijk('Kaarten op het bord', (u) => u.kaartenGespeeld.gemiddeld), vergelijk('Leiderswissels', (u) => u.leiderswissels),
    vergelijk('Startspeler wint', (u) => u.perStoel[0].winst, 1, '%'), vergelijk('Roze krachten per spel', (u) => u.rozePerPartij), vergelijk('Bruine krachten per speler', (u) => u.bruinPerSpeler),
  ])}

${ZOEKER ? `### De oude app naast Wingspan en de nieuwe versie

De oude app draait niet op de nieuwe spelmotor. Daarom speelde een ander soort computerspeler de drie versies met 2 spelers: een zoeker, die mogelijke zetten uitprobeert. In de oude app probeert hij elke zet ${OUD.zoeker.instellingen.zoeker.k} keer uit. In de andere twee begint hij met 8 keer en probeert hij de beste zetten vaker. Met ${OUD.veel.instellingen.zoeker.k} pogingen per zet haalt hij in de oude app gemiddeld ${nl(OUD.veel.score.gemiddeld, 0)} punten.

${tabel(['', 'Wingspan', 'Oude app', 'Nieuwe versie'], [
    ['Partijen', ZOEKER.w.partijen, OUD.zoeker.partijen, ZOEKER.a.partijen],
    ...[['Gemiddelde score', (u) => nl(u.score.gemiddeld)], ['Standaardafwijking', (u) => nl(u.score.sd)], ['Voorsprong op de tweede', (u) => nl(u.marge.gemiddeld)], ['Beurten: Lezen of voedsel', (u) => `${nl(u.acties.lezen)}%`], ['Beurten: Schrijven of eieren', (u) => `${nl(u.acties.schrijven)}%`], ['Startspeler wint', (u) => `${nl(u.perStoel[0].winst)}%`], ['Leider na ronde 1 wint', (u) => `${nl(u.leiderWint[0])}%`], ['Roze krachten per spel', (u) => nl(u.rozePerPartij)]].map(([t, f]) => [t, f(ZOEKER.w), f(OUD.zoeker), f(ZOEKER.a)]),
  ])}

Bij ${nl(ZOEKER.a.partijen, 0)} partijen heeft een winstkans een foutenmarge van ongeveer ${nl(196 * Math.sqrt(0.24 / ZOEKER.a.partijen), 0)} procentpunt naar boven of onder. De tabel met 2 tot 5 spelers hierboven is nauwkeuriger, want daar zijn het duizenden partijen.

Bij deze computerspeler heeft de startspeler een klein voordeel in de oude app (${nl(OUD.zoeker.perStoel[0].winst)}%) en in de nieuwe versie (${nl(ZOEKER.a.perStoel[0].winst)}%). Bij de computerspeler die het spel zelf leerde, is dat voordeel er niet: ${nl(METING[2].a.perStoel[0].winst)}% in ${nl(METING[2].a.partijen, 0)} partijen.` : ''}

---

## 9. Computerspelers en Automaat

${tabel(['Niveau in het spel', 'Gemiddeld met 2', 'Gemiddeld met 3', 'Gemiddeld met 4'], ['student', 'docent', 'professor'].map((nv) => [NIV[nv], ...[2, 3, 4].map((n) => (zelf(nv, n) ? nl(zelf(nv, n).gemiddeld) : ''))]))}

${lijst([duel('docent', 'student'), duel('professor', 'docent'), duel('professor', 'student')].filter(Boolean).map((d) => (d.wint === 100 ? `${NIV[d.a]} won alle ${d.partijen} partijen tegen ${NIV[d.b]}.` : `${NIV[d.a]} wint ${nl(d.wint, 0)}% van de partijen tegen ${NIV[d.b]} (${d.partijen} partijen, foutenmarge ${nl(d.fout, 0)} procentpunt).`)))}

Speel je aan tafel in je eentje, dan speel je tegen de Automaat (zie de spelregels). Zo vaak wint een speler:

${tabel(['Niveau van de Automaat', 'Beginner (zoals Student)', 'Geoefend (zoals Docent)', 'Sterk (zoals Professor)'], [['Student', -20], ['Docent', 0], ['Professor', 20], ['Decaan', 30]].map(([t, x]) => [`${t} (${x > 0 ? `+${x}` : x < 0 ? `\u2212${-x}` : 'geen verschil'})`, wintVan('student', x), wintVan('docent', x), wintVan('professor', x)]))}

---

## 10. Aanpassingen per spelersaantal

${tabel(['Spelers', 'Aanpassing'], [[1, 'tegen de Automaat aan tafel, of tegen 1, 2 of 3 computerspelers op de computer'], [2, 'geen: ook de tweede plaats van een denkrichting krijgt punten'], [3, 'geen'], [4, 'geen'], [5, 'geen extra open kaart meer; dat hoeft in Wingspan ook niet']])}

${VR(5, 'docent', 'boeken') ? `Met 5 geoefende spelers (zoals Docent) liggen er in 95% van de partijen hoogstens ${VR(5, 'docent', 'boeken').p95} boeken tegelijk op tafel. Met 5 heel sterke spelers (zoals Professor) is dat ${VR(5, 'professor', 'boeken')?.p95 ?? ''}. In de doos zitten er 120. Raken ze toch op, dan gebruik je iets anders als boek, want de voorraad is onbeperkt. Voor de ideeën volstaan 75 fiches meestal, 15 van elke soort. Met 5 spelers is een soort in ongeveer ${nl(VR(5, 'docent', 'soort op').deel, 0)}% van de partijen even op.` : ''}

---

## 11. Wat deze cijfers niet zeggen

${lijst([
    'Computerspelers voelen geen spanning en vergeten geen kracht. Of het spel leuk is en of de uitleg duidelijk is, zie je enkel aan tafel.',
    `Echte spelers halen in Wingspan gemiddeld [71 tot 90 punten](https://boardgamegeek.com/thread/3447665/more-stats-from-analysing-4500-wingspan-games-on-b), afhankelijk van hun niveau. De computerspeler zit daar met ${nl(METING[2].w.score.gemiddeld)} tussen.`,
    'De winstkans per kaart hangt ook af van wie de kaart kiest. Wie al voorstaat, kan dure kaarten makkelijker betalen. Daardoor lijken die sterker dan ze zijn.',
    'De computerspeler leerde De Academie voor de waarden van 23 denkers bijgesteld zijn. Hij speelt die kaarten misschien iets minder goed dan zou kunnen.',
  ])}
`;

// ------------------------------------------------------------------ ontwerpdocument.md
const D = (t) => { const x = platteTekst(t.replace(/^\{boek\}/, 'boeken')); return x.charAt(0).toUpperCase() + x.slice(1); };
const ontwerp = `# De Academie - Ontwerpdocument

## Bordspel met de mechanieken van Wingspan, vertaald naar de wereld van de filosofie

${HERKOMST('De volledige regels staan in `spelregels.md`, alle kaarten in `denkers.md`.')}

---

## 1. Het concept

Spelers bouwen een **Academie** op. Ze stellen denkers aan, verzamelen ideeën, schrijven boeken en laten denkers elkaar citeren. In plaats van vogels in biotopen verzamelt de speler **filosofen** in drie vaardigheden: **Lezen**, **Schrijven** en **Spreken**. Het spel is een engine-builder: elke denker maakt een rij sterker.

${tabel(['Eigenschap', 'Waarde'], [['Aantal spelers', '1 tot 5'], ['Speelduur', '40 tot 70 minuten (schatting, nog te meten aan tafel)'], ['Leeftijd', '14+'], ['Taal', 'Nederlands'], ['Rondes', `4, met ${BEURTEN.join(', ').replace(/, (\d)$/, ' en $1')} beurten`]])}

---

## 2. De kernmechanieken

${tabel(['Wingspan', 'De Academie', 'Functie'], [
    ['Voedsel', '**Ideeën**', 'waarmee je denkers betaalt'], ['Eieren', '**Boeken**', 'punten, en nodig om verder in een rij te komen'], ['Biotopen', '**Vaardigheden** (Lezen, Schrijven, Spreken)', 'de drie rijen van het bord'],
    ['Vogels', '**Denkers**', 'kaarten met een eigen kracht'], ['Voederhuisje', '**De Bibliotheek**', 'waar de ideeën vandaan komen'], ['Kaarten trekken', '**Dialoog**', 'nieuwe denkers leren kennen'],
    ['Nestsoort', '**Traditie**', 'voor doelen en levenswerken'], ['Vleugelwijdte', '**Geboortejaar**', 'voor Navolging en Kritiek'], ['Kaarten onder een vogel', '**Citeren**', '1 punt per kaart'], ['Voedsel op een vogel', '**Bewaren**', '1 punt per idee'],
    ['Doel per ronde', '**Denkrichting**', 'gemeenschappelijk doel'], ['Bonuskaart', '**Levenswerk**', 'eigen doel'], ['Automa', '**Automaat**', 'alleen spelen'],
  ])}

De volledige vergelijking staat in \`analyse-wingspan-mapping.md\`.

---

## 3. De vijf ideeën

${tabel(['Symbool', 'Naam', 'Domein', 'Kleur'], [['Weegschaal', 'Ethiek', 'recht, politiek, moraalfilosofie', 'goud'], ['Oog', 'Waarneming', 'wetenschap, kennisleer', 'blauw'], ['Spiegel', 'Identiteit', 'antropologie, existentialisme, mensbeeld', 'paars'], ['Passer', 'Logica', 'structuur, taalfilosofie, wiskunde', 'groen'], ['Sfeer', 'Metafysica', 'ontologie, het universele, kosmologie', 'wit']])}

### De Bibliotheek

${lijst(['Vijf stenen met de vijf symbolen en een zijde met het Wilde Idee.', 'Een gepakte steen blijft weg tot de Bibliotheek leeg is, zoals bij het voederhuisje.'])}

---

## 4. Het spelersbord

${[
    [0, 'De ongelezen wereld is een onontgonnen wereld.', 'ideeën pakken uit de Bibliotheek'],
    [1, 'Een filosoof zonder oeuvre is als een boom zonder wortels.', 'boeken leggen op denkers'],
    [2, 'In de dialoog wordt de waarheid geboren.', 'nieuwe kaarten trekken'],
  ].map(([r, motto, actie]) => `### ${RIJNAAM[r]}\n\n> *"${motto}"*\n\n${lijst([`**Actie:** ${actie}`, `**Opbrengst bij 0 tot 5 denkers:** ${OPBRENGST[r].join(', ')}`, `**Denkers die enkel hier passen:** ${A.kaarten.filter((k) => k.rijen.join('') === String(r)).length}, bijvoorbeeld ${A.kaarten.filter((k) => k.rijen.join('') === String(r)).filter((_, i, a) => i % Math.ceil(a.length / 4) === 0).slice(0, 4).map((k) => k.naam).join(', ')}`])}`).join('\n\n')}

---

## 5. De denkerskaarten

### Wat er op een kaart staat

${lijst(['bovenaan de tekening van de denker, over de volle breedte', 'een band in de kleur van de traditie, met de naam, de jaartallen, de geboorteplaats en het teken van de traditie', 'een strook met de kost in ideeën, de rijen waar de denker past, het aantal boeken dat erop past en de punten', 'de kracht in haar eigen kleur, kort zoals op een kaart van Wingspan: wanneer ze werkt, haar naam als ze er een heeft, wat je doet en een zin over de denker', 'onderaan een filosofische vraag bij de denker'])}

Klik je op de kaart, dan lees je het kernbegrip met het kernidee, het citaat, de uitleg, waar het citaat vandaan komt en de volledige geboorteplaats. Daar staan ook de kenmerken die meetellen voor een levenswerk, bijvoorbeeld "vrouw" of "schreef ook literair werk". Een kaart die meetelt voor jouw levenswerk, krijgt tijdens het spel een zegel.

De eerste versie had citaten. Veel daarvan waren verdacht of niet te controleren. Nu heeft elke kaart een nieuw citaat, met de bron erbij: ${SOORT('letterlijk')} letterlijk, ${SOORT('naar de denker (vrij of ingekort)')} naar de denker, ${SOORT('toegeschreven')} toegeschreven en ${SOORT('over de denker')} over de denker.

### Krachten

${tabel(['Kleur', 'Naam', 'Aantal', 'Wanneer'], KLEUREN.map((k) => [KLEURWOORD[k], KLEUR[k].naam, kA[k], KLEUR[k].uitleg]))}

---

## 6. Spelverloop

${tabel(['Ronde', 'Naam', 'Beurten per speler', 'Punten voor de eerste, tweede en derde'], BEURTEN.map((b, i) => [i + 1, RONDENAAM[i], b, DOELPUNTEN[i].join(', ')]))}

Een speler doet per beurt een van vier acties: een denker aanstellen, Lezen, Schrijven of Spreken. Bij de laatste drie werken daarna de bruine krachten in die rij, van rechts naar links.

---

## 7. Punten

${tabel(['Bron', 'Punten', 'Aandeel bij 4 computerspelers'], [['Denkers', 'waarde op de kaart', 'kaarten'], ['Boeken', '1 per boek', 'eieren'], ['Denkrichtingen', 'volgens je plaats', 'doelen'], ['Citeren', '1 per kaart', 'geciteerd'], ['Levenswerk', 'volgens de kaart', 'bonus'], ['Bewaarde ideeën', '1 per idee', 'opgeslagen'], ['Gele krachten', 'volgens de kaart', 'overig']].map(([a, b, c]) => [a, b, `${nl(METING[4].a.aandeel[c])}%`]))}

---

## 8. Denkrichtingen

Er zijn ${TEGELS.length} tegels met twee kanten. Per spel gebruik je er 4.

${tabel(['Doel', 'Wat telt'], A.doelen.map((d) => [d.naam, D(d.tekst)]))}

---

## 9. Levenswerken

${tabel(['Levenswerk', 'Wat telt'], A.bonussen.map((b) => [b.naam, D(b.tekst)]))}

---

## 10. Wie zit er in het spel

${lijst([
    `${A.kaarten.length} denkers, van ${naam(1)} tot nu. De volledige lijst staat in \`denkers.md\`.`,
    'Hoofdstuk 11 van de eerste versie noemde vier mogelijke uitbreidingen: oosterse, islamitische, Afrikaanse en politieke filosofie. Denkers uit die vier groepen zitten in het basisspel.',
    'De feiten zijn in december 2026 nagekeken met zoekresultaten op het web, niet in de boeken zelf. Wie nog leeft, moet je voor het drukken opnieuw nakijken.',
    'Van veel denkers uit de oudheid en de middeleeuwen bestaat geen portret dat tijdens hun leven gemaakt is. Hun beeld is een verbeelding.',
  ])}

---

## 11. De computerversie

${lijst([
    'Draait in de browser, als een bestand, ook zonder internet.',
    'Drie terrassen in 3D: achteraan Lezen, in het midden Schrijven, vooraan Spreken. Naast het bord staan de Bibliotheek en de open kaarten.',
    'Het decor en het licht veranderen per ronde.',
    'In je eentje tegen 1, 2 of 3 computerspelers op drie niveaus, samen op een toestel, of online met een code.',
    'De computer en het spel aan tafel volgen dezelfde regels en kaarten. Enkel alleen spelen verschilt: aan tafel is er de Automaat, op de computer zijn er computerspelers.',
  ])}

---

## 12. Componentenlijst

De lijst staat in \`spelregels.md\` bij "In de doos". Tegenover de eerste versie zijn er 120 boek-fiches in plaats van 75: in de simulaties lagen er met 5 spelers vaak meer dan 75 op tafel.
`;

for (const [bestand, t] of [['analyse-wingspan-mapping.md', mapping], ['balans-analyse.md', balans], ['ontwerpdocument.md', ontwerp]]) {
  const mis = t.match(/undefined|NaN|\{\w+\}/g);
  if (mis) throw new Error(`${bestand}: ${[...new Set(mis)].join(' ')}`);
  const uit = process.env.UIT ? `${process.env.UIT}/${bestand}` : new URL(`../../${bestand}`, import.meta.url);
  writeFileSync(uit, t);
  console.log(`${bestand}: ${t.split('\n').length} regels`);
}
