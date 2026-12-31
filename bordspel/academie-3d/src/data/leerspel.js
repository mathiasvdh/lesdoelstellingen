// Het leerspel: wat vastligt en wat de tips zeggen. Het rekenwerk staat in spel/leerspel.js (ronde 1) en spel/raad.js (daarna).
//
// Denkers staan hier met hun nummer uit denkers.js, denkrichtingen en levenswerken met hun naam uit set.js. Komen er kaarten bij, dan
// verandert er niets: die komen helemaal onderaan de stapel. Verdwijnt er een kaart die hier staat, dan faalt test/leerspel.test.mjs.
//
// In de teksten staat een denker als {d4} en een levenswerk als {w:De Klassieken}. Zo klopt de naam ook als die in de Excel verandert:
// zie metNamen in namen.js.
//
// De tips zijn tekst van het spel. Bij elke tip staat een denker met portret en naam, liefst een die zelf doet waarover het gaat (wie:
// het nummer van die denker). Het zijn dus geen uitspraken van die denker. Een tip heeft hoogstens drie korte zinnen.

// --- De vaste start ---
export const START = {
  ik: { kaarten: [4, 10, 8, 43, 50], hou: [4, 10, 8], ideeen: 'WM', werken: ['De Klassieken', 'De Moralist'], werk: 'De Klassieken' }, // Heraclitus, Epicurus, Aristoteles, Kant, Marx
  vos: { kaarten: [98, 9, 97, 33, 39], hou: [98, 9, 97], ideeen: 'WI', werken: ['Wereldburger', 'Redenaar'], werk: 'Wereldburger' }, // Laozi, Diogenes, Confucius, Spinoza, Voltaire
  open: [1, 63, 60], // Thales, Arendt, Sartre
  boven: [7, 29, 30, 118, 15, 68], // Plato, Montaigne, Francis Bacon, Hildegard van Bingen, Marcus Aurelius, Popper
  // De rest van de stapel, de eerste bovenaan. De eerste veertien zijn gekozen: samen tonen ze alle soorten krachten.
  onder: [
    38, 19, 82, 107, 61, 94, 3, 36, 58, 17, 119, 11, 103, 137, 12, 169, 114, 105, 20, 44, 108, 40, 91, 160,
    81, 89, 141, 42, 117, 28, 106, 46, 120, 16, 80, 31, 149, 35, 143, 85, 59, 52, 24, 122, 159, 131, 75, 90,
    14, 92, 127, 18, 151, 34, 51, 155, 129, 150, 87, 116, 102, 152, 156, 133, 121, 79, 56, 41, 170, 22, 111, 167,
    126, 99, 115, 161, 138, 72, 100, 148, 48, 65, 62, 26, 153, 154, 74, 139, 70, 64, 45, 163, 146, 88, 144, 57,
    135, 13, 21, 166, 158, 37, 49, 104, 27, 113, 47, 140, 112, 145, 83, 110, 147, 125, 164, 54, 76, 53, 5, 96,
    6, 109, 32, 55, 95, 86, 77, 132, 130, 84, 142, 128, 93, 69, 134, 168, 67, 25, 123, 73, 136, 78, 162, 165,
    157, 71, 2, 23, 124, 66, 101,
  ],
  stenen: 'WOOIM',
  denkrichtingen: ['Het Oeuvre', 'De Polymath', 'De Ethische School', 'Het Gedrukte Woord'],
  werken: ['De Stem van het Volk', 'Ken Jezelf', 'De Metafysicus', 'Kroniekschrijver', 'De Logicus', 'Verboden Denkers', 'De Dialecticus', 'Bibliothecaris', 'Dichters en Denkers', 'Meester-Lezer', 'De Boekenplank', 'Vrij Onderzoek', 'De Natuurfilosoof', 'De Rechtvaardige', 'De Stad der Vrouwen', 'De Empirist', 'Universeel Genie', 'De Waarnemer', 'Tijdgenoten', 'De Verzamelaar', 'Meester-Schrijver', 'Diep Denken'],
  toeval: 3882, // met deze startwaarde vallen de stenen in ronde 1 zoals de tips het zeggen
};

// --- Voor de start ---
export const WELKOM = ['Je bouwt een academie vol denkers en speelt tegen Vos. Wie na vier rondes de meeste punten heeft, wint.', 'Ronde 1 spelen we samen: klik telkens op wat een gele rand heeft. Vanaf ronde 2 kies je zelf en krijg je tips.'];
export const STARTTIP = { wie: 60, kop: 'Je startkeuze', tekst: 'Hou {d4}, {d10} en {d8}, met de ideeën {W} en {M}. Daarmee betaal je straks de eerste twee. Een levenswerk geeft punten op het einde: neem {w:De Klassieken}, want deze drie denkers zijn geboren voor 1600.' };

// --- Ronde 1, keuze per keuze ---
// p: 0 is de speler, 1 is Vos. k: de soort keuze van de motor. Verder wat er gekozen wordt: een denker, een rij, een idee, of niets
// (dan ruilt de speler niet of gebruikt hij de kracht niet).
// tip: wat de speler best doet (kop) en waarom (tekst). doe: hoe je dat doet, voor de vraagbalk. zin: wat Vos doet.
const [LEZEN, SCHRIJVEN, SPREKEN] = [0, 1, 2];
const STEEN = (t) => [`Pak {${t}}`, 'Klik op de steen met de gele rand.'];
export const RONDE1 = [
  // Beurt 1
  { p: 0, k: 'hoofd', denker: 4, rij: LEZEN, doe: ['Kies {d4} in je hand', 'Kies daarna de plaats met de gele rand in {r0}.'],
    tip: { wie: 169, kop: 'Stel {d4} aan in {r0}', tekst: 'Dat kost 1 {M}, en dat idee heb je. De kracht van {d4} werkt voortaan telkens als je {r0} kiest. Zo krijg je sneller ideeën om denkers te betalen.' } },
  { p: 1, k: 'hoofd', denker: 98, rij: LEZEN, zin: 'Vos stelt {d98} aan in {r0}. {d98} kost niets.' },
  // Beurt 2
  { p: 0, k: 'hoofd', denker: 10, rij: SPREKEN, doe: ['Kies {d10} in je hand', 'Kies daarna de plaats met de gele rand in {r2}.'],
    tip: { wie: 11, kop: 'Stel {d10} aan in {r2}', tekst: 'Dat kost 1 {W}, en dat idee heb je. Met {d10} trek je voortaan 1 kaart extra als je {r2} kiest. Meer kaarten geven je meer keuze.' } },
  { p: 1, k: 'hoofd', denker: 9, rij: SPREKEN, zin: 'Vos stelt {d9} aan in {r2}. Ook {d9} kost niets.' },
  // Beurt 3
  { p: 0, k: 'hoofd', rij: LEZEN, doe: ['Kies {r0}', 'Klik op {r0}, links op je bord.'],
    tip: { wie: 4, kop: 'Kies {r0}', tekst: 'Je ideeën zijn op, en je hebt ze nodig om denkers te betalen. De stenen in de Bibliotheek tonen welke ideeën er nu zijn. Je pakt er een, en daarna werkt de kracht van {d4}.' } },
  { p: 0, k: 'steen', idee: 'O', doe: STEEN('O'), tip: { wie: 4, kop: 'Pak {O}', tekst: 'Dat idee staat op de kaart van {d8}, en die stel je straks aan. Een steen die je pakt, gaat uit de Bibliotheek.' } },
  { p: 0, k: 'ruilKaart', doe: ['Ruil niet', 'Klik op de knop Niet ruilen.'], tip: { wie: 4, kop: 'Ruil niet', tekst: 'Voor een extra idee zou je {d8} afleggen. Die denker heb je nog nodig.' } },
  { p: 0, k: 'steen', idee: 'I', doe: STEEN('I'), tip: { wie: 4, kop: 'Pak {I}', tekst: '{d4} gooide alle stenen opnieuw. {d8} vraagt ook {L}, maar dat ligt er niet. Twee andere ideeën tellen straks samen als {L}.' } },
  { p: 1, k: 'hoofd', rij: LEZEN, zin: 'Vos kiest {r0} en pakt {W}. Door de kracht van {d98} komt daar {M} bij.' },
  { p: 1, k: 'steen', idee: 'W' },
  { p: 1, k: 'ruilKaart' },
  // Beurt 4
  { p: 0, k: 'hoofd', rij: SPREKEN, doe: ['Kies {r2}', 'Klik op {r2}, links op je bord.'],
    tip: { wie: 10, kop: 'Kies {r2}', tekst: 'Je hebt nog maar 1 kaart in je hand. Je neemt een open kaart of de bovenste van de stapel. Door de kracht van {d10} neem je er nog 1 extra.' } },
  { p: 0, k: 'trek', denker: 1, doe: ['Neem {d1}', 'Klik op de open kaart met de gele rand.'], tip: { wie: 1, kop: 'Neem {d1}', tekst: 'Een witte kracht werkt één keer: op het moment dat je de denker aanstelt. Na {d1} mag je meteen nog een denker aanstellen in {r0}. Heb je er dan nog een voor die rij, dan spaar je een beurt uit.' } },
  { p: 0, k: 'trek', denker: 63, doe: ['Neem {d63}', 'Klik op de open kaart met de gele rand.'], tip: { wie: 63, kop: 'Neem {d63}', tekst: 'Een roze kracht werkt tijdens de beurt van een ander. Staat {d63} op je bord en kiest Vos {r2}, dan trek jij een kaart. {d63} is ook 6 punten waard.' } },
  { p: 1, k: 'hoofd', rij: SCHRIJVEN, zin: 'Vos kiest {r1} en legt 2 boeken: 1 op {d98} en 1 op {d9}.' },
  { p: 1, k: 'leg', denker: 98 },
  // Beurt 5
  { p: 0, k: 'hoofd', rij: SCHRIJVEN, doe: ['Kies {r1}', 'Klik op {r1}, links op je bord.'],
    tip: { wie: 8, kop: 'Kies {r1}', tekst: 'Je legt 2 boeken op je denkers, en elk boek is 1 punt. Met boeken betaal je ook verdere plaatsen in een rij. Hoe langer een rij, hoe meer ze opbrengt.' } },
  { p: 0, k: 'leg', denker: 4, doe: ['Leg een boek op {d4}', 'Klik op {d4} op je bord.'], tip: { wie: 8, kop: 'Leg een boek op {d4}', tekst: 'Op die kaart past 1 boek. Het tweede boek komt daarna vanzelf op {d10}.' } },
  { p: 1, k: 'hoofd', rij: LEZEN, zin: 'Vos kiest {r0} en pakt 2 ideeën. Nu is de Bibliotheek leeg, dus worden alle stenen opnieuw gegooid.' },
  { p: 1, k: 'steen', idee: 'O' },
  { p: 1, k: 'ruilKaart' },
  { p: 1, k: 'steen', idee: 'M' },
  // Beurt 6
  { p: 0, k: 'hoofd', rij: LEZEN, doe: ['Kies {r0}', 'Klik op {r0}, links op je bord.'],
    tip: { wie: 94, kop: 'Kies {r0}', tekst: '{d8} kost {O}, {L} en nog 1 idee naar keuze. Voor {L} geef je 2 andere ideeën. Je hebt er dus 4 nodig, en je hebt er nu 2.' } },
  { p: 0, k: 'steen', idee: 'M', doe: STEEN('M'), tip: { wie: 94, kop: 'Pak {M}', tekst: 'Er ligt geen {L}, dus je spaart 2 andere ideeën. {M} heb je nog niet.' } },
  { p: 0, k: 'ruilKaart', doe: ['Ruil niet', 'Klik op de knop Niet ruilen.'], tip: { wie: 94, kop: 'Ruil niet', tekst: 'Je mag een kaart afleggen voor 1 extra idee. Je hebt je drie kaarten nog nodig.' } },
  { p: 0, k: 'steen', idee: 'W', doe: STEEN('W'), tip: { wie: 94, kop: 'Pak {W}', tekst: '{d4} gooide de stenen weer opnieuw. Met {W} heb je 4 ideeën, en dat is genoeg voor {d8}.' } },
  { p: 1, k: 'hoofd', rij: LEZEN, zin: 'Vos kiest {r0} en pakt {W}. Voor de kracht van {d98} ligt er geen {M} meer.' },
  { p: 1, k: 'steen', idee: 'W' },
  { p: 1, k: 'ruilKaart' },
  // Beurt 7
  { p: 0, k: 'hoofd', denker: 8, rij: SCHRIJVEN, doe: ['Kies {d8} in je hand', 'Kies daarna de plaats met de gele rand in {r1}.'],
    tip: { wie: 99, kop: 'Stel {d8} aan in {r1}', tekst: 'Je mist {L}, maar twee andere ideeën tellen samen als 1 idee dat je mist. Zo betaal je met je 4 ideeën. De kracht van {d8} legt telkens 1 boek extra als je {r1} kiest.' } },
  { p: 1, k: 'hoofd', rij: SCHRIJVEN, zin: 'Vos kiest {r1}, maar op {d98} en {d9} past geen boek meer. Die beurt levert niets op. Kijk dus eerst of er nog plaats is voor je boeken.' },
  // Beurt 8
  { p: 0, k: 'hoofd', rij: SCHRIJVEN, doe: ['Kies {r1}', 'Klik op {r1}, links op je bord.'],
    tip: { wie: 98, kop: 'Kies {r1}', tekst: 'Een bruine kracht werkt telkens als je de rij kiest waar de denker staat. Je legt 2 boeken, en {d8} legt er nog 1. Boeken in {r1} tellen ook voor de denkrichting van deze ronde.' } },
  ...[1, 2, 3].map(() => ({ p: 0, k: 'leg', denker: 8, doe: ['Leg een boek op {d8}', 'Klik op {d8} op je bord.'], tip: { wie: 98, kop: 'Leg de boeken op {d8}', tekst: 'Op die kaart passen 5 boeken. Boeken in {r1} tellen voor de denkrichting van deze ronde. Wie er het meest van heeft, krijgt de meeste punten.' } })),
  { p: 1, k: 'hoofd', rij: SPREKEN, zin: 'Vos kiest {r2} en neemt {d7}. Daarna is de ronde voorbij.' },
  { p: 1, k: 'trek', denker: 7 },
  { p: 1, k: 'ruilBoek' },
  { p: 1, k: 'kostIdee' },
];

// In het venster na ronde 1.
export const EINDETIP = { wie: 15, kop: 'Einde van de ronde', tekst: 'Nu telt de denkrichting van deze ronde. Jij hebt de meeste boeken in {r1}, dus je krijgt 4 punten. Er komen nieuwe open kaarten, en ronde 2 heeft 1 beurt minder.' };

// --- Vanaf ronde 2 ---
// Deze uitleg kwam in ronde 1 al aan bod. De andere stukken uit uitleg.js (LES) komen als de kracht voor het eerst werkt.
export const GEZIEN = ['stenen', 'kaarten', 'boeken', 'bruin'];
// De tips bij het begin van elke ronde.
export const RONDETIP = [
  [],
  [
    { wie: 6, kop: 'Nu kies je zelf', tekst: 'Alles met een gele rand mag. Het lampje toont wat de tip aanraadt. Met de knop "Tips uit" speel je zonder hulp.' },
    { wie: 42, kop: 'Ronde 2: bouw {r1} uit', tekst: 'Met 2 denkers in {r1} leg je 3 boeken in plaats van 2. Haal ideeën met {r0} en kaarten met {r2}. Stel dan nog een denker aan in {r1}.' },
  ],
  [{ wie: 130, kop: 'Ronde 3: bouw {r1} verder uit', tekst: 'Hoe meer denkers er in {r1} staan, hoe meer boeken je straks legt. Je hebt nog 6 beurten in deze ronde en 5 in de laatste. Zorg nu voor genoeg ideeën om je duurste denkers te betalen.' }],
  [{ wie: 107, kop: 'De laatste ronde', tekst: 'Je hebt nog 5 beurten. Leg nu vooral boeken, want elk boek is 1 punt. Ideeën en kaarten die je overhoudt, zijn meestal niets waard.' }],
];
// Wie een tip uitlegt. Elke denker doet het zelf: pakt ideeën, trekt kaarten, legt boeken of stelt er nog een denker bij aan. Zo komt er
// telkens een andere denker aan het woord.
export const UITLEGGERS = {
  lezen: [94, 85, 136, 38, 81, 33, 62, 132, 98],
  spreken: [3, 117, 137, 101, 162, 73, 138, 10, 78],
  schrijven: [91, 60, 42, 130, 95, 23, 58, 92, 34],
  aanstellen0: [65, 133, 169, 1],
  aanstellen1: [108, 47, 67, 169, 51],
  aanstellen2: [140, 11, 72, 169],
};
