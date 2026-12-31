// Alle uitleg over het scherm, de tekens en de krachten, op één plaats. Het infovenster bij een teken, de symbolenlijst in de
// Spelregels, de vraagtekens op het bord, de rondleiding en het leerspel halen hun tekst hier.
// In teksten staan tekens tussen accolades ({W}, {boek}, {r0}) voor pictogrammen. Zie tekst.js.
import { IDEENAAM, KLEUR, RIJNAAM, TRADNAAM, TRADTEKEN, TRADUITLEG } from './tekst.js';

const groot = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// Zinnen die op meer dan een plaats staan.
const TWEEVOOREEN = 'Mis je een idee, dan tellen twee andere samen als het idee dat je mist.';
const BEURTEN = 'Elk vol blokje is een beurt die je in deze ronde nog hebt.';

// --- Tekens ---
// Per teken de naam, wat het betekent en wat je ermee doet, in hoogstens twee korte zinnen (test/uitleg.test.mjs).
// kort: genoeg in een lijst waar de rest erboven al staat.
const idee = (i, wat) => ({ naam: IDEENAAM[i], tekst: `${wat} Je betaalt er denkers mee.`, kort: wat });
const rij = (r, wat) => ({ naam: RIJNAAM[r], tekst: `${wat} Hoe meer denkers in deze rij, hoe meer ze opbrengt.` });
export const TEKEN = {
  // Ideeën
  W: idee(0, 'Nadenken over goed en kwaad.'),
  O: idee(1, 'Kennis die je opdoet met je zintuigen.'),
  I: idee(2, 'Nadenken over wie je bent.'),
  L: idee(3, 'Nadenken over juist redeneren.'),
  M: idee(4, 'Nadenken over wat er bestaat.'),
  idee: { naam: 'Idee naar keuze', tekst: 'Hier past elk idee. Jij kiest welk.' },
  wild: { naam: 'Wilde Idee', tekst: 'Telt als elk idee. Pak je deze steen, dan kies je zelf welk idee je krijgt.' },
  // Rijen
  r0: rij(0, 'Hier pak je ideeën uit de Bibliotheek.'),
  r1: rij(1, 'Hier leg je boeken op je denkers.'),
  r2: rij(2, 'Hier trek je nieuwe kaarten.'),
  // Stukken
  boek: { naam: 'Boek', tekst: 'Je legt boeken op je denkers met {r1}. Elk boek is 1 punt, en je betaalt er verdere plaatsen in een rij mee.' },
  kaart: { naam: 'Kaart', tekst: 'Een denker voor in je hand. Je trekt kaarten met {r2}.' },
  steen: { naam: 'Steen', tekst: 'Een steen toont een idee uit de Bibliotheek. Je pakt hem met {r0}.' },
  punt: { naam: 'Punten', tekst: 'Zoveel punten is deze denker waard. Wie op het einde de meeste punten heeft, wint.' },
  zegel: { naam: 'Levenswerk', tekst: 'Je eigen doel voor het einde van het spel. Staat dit zegel op een kaart, dan telt die denker mee.' },
  // Tradities
  ...Object.fromEntries(TRADTEKEN.map((t, i) => [`t${t}`, { naam: groot(TRADNAAM[i]), tekst: `Deze denkers ${TRADUITLEG[i]}.${i < 4 ? ' Sommige denkrichtingen, levenswerken en krachten letten hierop.' : ''}` }])),
  // Wanneer een kracht werkt
  ...Object.fromEntries(Object.entries(KLEUR).map(([k, x]) => [k, { naam: x.naam, tekst: x.uitleg }])),
  // Enkel op de kaart
  in0: { naam: 'Past in Lezen', tekst: 'Je mag deze denker aanstellen in {r0}.' },
  in1: { naam: 'Past in Schrijven', tekst: 'Je mag deze denker aanstellen in {r1}.' },
  in2: { naam: 'Past in Spreken', tekst: 'Je mag deze denker aanstellen in {r2}.' },
  plaats: { naam: 'Plaats voor boeken', tekst: 'Zoveel boeken passen er op deze denker. Elk boek is 1 punt.' },
  elk: { naam: 'Elke speler', tekst: 'Deze kracht geeft ook de andere spelers iets.' },
  mens: { naam: 'Denker', tekst: 'Je mag meteen nog een denker aanstellen. Je betaalt de gewone kosten.' },
  krachtpunt: { naam: 'Punten op het einde', tekst: 'Zoveel punten krijg je op het einde van het spel, telkens voor wat erachter staat.' },
  krachtzegel: { naam: 'Levenswerk erbij', tekst: 'Je krijgt er een levenswerk bij: nog een eigen doel voor het einde van het spel.' },
  // Enkel op het bord
  op0: { naam: 'Opbrengst', tekst: 'Zoveel ideeën pak je met {r0}. Enkel de eerste lege plaats in de rij telt.' },
  op1: { naam: 'Opbrengst', tekst: 'Zoveel boeken leg je met {r1}. Enkel de eerste lege plaats in de rij telt.' },
  op2: { naam: 'Opbrengst', tekst: 'Zoveel kaarten trek je met {r2}. Enkel de eerste lege plaats in de rij telt.' },
  ruil0: { naam: 'Ruilen', tekst: 'Staat dit teken op de eerste lege plaats en kies je {r0}, dan mag je ook 1 kaart afleggen voor 1 extra idee.' },
  ruil1: { naam: 'Ruilen', tekst: 'Staat dit teken op de eerste lege plaats en kies je {r1}, dan mag je ook 1 idee afgeven voor 1 extra boek.' },
  ruil2: { naam: 'Ruilen', tekst: 'Staat dit teken op de eerste lege plaats en kies je {r2}, dan mag je ook 1 boek weghalen voor 1 extra kaart.' },
  prijs: { naam: 'Prijs in boeken', tekst: 'Zoveel boeken haal je weg als je hier een denker aanstelt. Je kiest zelf bij wie.' },
  stapel: { naam: 'Stapel', tekst: 'Met {r2} trek je de bovenste kaart van de stapel. Of je neemt een open kaart.' },
  koers: { naam: '2 voor 1', tekst: TWEEVOOREEN },
  beurten: { naam: 'Beurten', tekst: BEURTEN },
  tafelpunten: { naam: 'Punten op tafel', tekst: 'Zoveel punten heeft deze speler nu. Het levenswerk en de gele krachten komen er op het einde bij.' },
  voorraad: { naam: 'Ideeën', tekst: 'Zoveel ideeën heeft deze speler om denkers mee te betalen.' },
  handkaarten: { naam: 'Kaarten', tekst: 'Zoveel kaarten heeft deze speler in de hand.' },
  // Knoppen
  menu: { naam: 'Menu', tekst: 'Hier kies je het bord, het tempo en het geluid. Je kan er ook stoppen: het spel wordt bewaard.' },
  logboek: { naam: 'Logboek', tekst: 'Alles wat er al gebeurd is, beurt per beurt.' },
  uitleg: { naam: 'Uitleg', tekst: 'Kies zelf waarover je uitleg wil.' },
  plus: { naam: 'Inzoomen', tekst: 'Je ziet het bord groter.' },
  min: { naam: 'Uitzoomen', tekst: 'Je ziet weer meer van het bord.' },
  lamp: { naam: 'Tips', tekst: 'Zet de tips van het leerspel aan of uit.' },
};
// De symbolenlijst in de Spelregels.
export const SYMBOLEN = [
  ['Ideeën', ['W', 'O', 'I', 'L', 'M', 'idee', 'wild']],
  ['Tradities', TRADTEKEN.map((t) => `t${t}`)],
  ['Rijen', ['r0', 'r1', 'r2']],
  ['Stukken', ['boek', 'kaart', 'steen', 'punt', 'zegel']],
  ['Krachten', ['wit', 'bruin', 'roze', 'blauw', 'geel']],
];

// Wat een kaart onder een denker en een bewaard idee waard zijn. De grote kaart zegt het erbij, bij elke kracht die dat doet
// (krachtLevert in tekst.js). Het is dezelfde regel als in de Spelregels, bij Krachten en bij Punten tellen.
export const WAARD = {
  onder: 'Elke kaart onder een denker is 1 punt waard.',
  bewaard: 'Elk bewaard idee is 1 punt waard. Je kan er niet meer mee betalen.',
};

// --- Onderdelen van het scherm ---
// De volgorde is die van de lijst achter het vraagteken.
// bij: wat er oplicht. tekst: hoogstens twee korte zinnen. meer: wat de uitleg en de rondleiding er nog bij zeggen. Hangt een
// tekst van het scherm af, dan is het een functie. tekens: de pictogrammen van dit onderdeel. Die komen in een lijst onder de
// uitleg, zodat ook wie met het toetsenbord speelt ze allemaal kan lezen.
const welkom = { kop: 'Welkom in je academie', bij: null, tekst: 'Je bouwt een school van denkers. Elke denker brengt punten en een kracht mee.', meer: 'Deze rondleiding duurt ongeveer een minuut.' };
export const ONDERDEEL = {
  rijen: { kop: 'Drie rijen', icoon: 'tempel', bij: ['.plekken .rijbord', '.plekken .slot'], tekst: 'In {r0} verzamel je ideeën, in {r1} schrijf je boeken en in {r2} trek je kaarten. In elke rij passen vijf denkers.', meer: 'De eerste lege plaats in een rij toont wat die rij nu opbrengt.' },
  hand: { kop: 'Je hand', icoon: 'kaart', bij: ['.hand .hk', '.hand-leeg'], tekst: 'Dit zijn de denkers die je kan aanstellen. Linksboven op een kaart staat de prijs in ideeën, rechtsboven de punten.', meer: 'De tekens onderaan zeggen in welke rij de denker past en hoeveel boeken erop kunnen. Ga over een kaart of tik erop om ze groot te lezen. Klik je op een denker op tafel, dan lees je er meer over.' },
  ideeen: { kop: 'Je ideeën', icoon: 'idee', bij: ['.ideeen'], tekst: `Hiermee betaal je denkers. ${TWEEVOOREEN}`, meer: 'Je tikt hier de ideeën aan die je geeft.', tekens: ['W', 'O', 'I', 'L', 'M'] },
  bibliotheek: { kop: 'De Bibliotheek', icoon: 'steen', bij: ['.plekken .steen'], tekst: 'De stenen tonen welke ideeën er nu zijn. Je pakt ze met {r0}.', meer: 'De ster is het Wilde Idee: dat telt als elk idee. Is de Bibliotheek leeg, dan worden de vijf stenen opnieuw gegooid.' },
  open: { kop: 'Open kaarten en stapel', icoon: 'boeken', bij: ['.plekken .open'], tekst: 'Met {r2} neem je een open kaart of de bovenste van de stapel.', meer: 'Na elke ronde komen er drie nieuwe open kaarten.' },
  doelen: { kop: 'Denkrichtingen', icoon: 'vlag', bij: ['.doelen'], tekst: 'Elke ronde heeft een denkrichting: een doel voor alle spelers, zoals boeken in {r1}. Wie daar op het einde van de ronde het meest van heeft, krijgt de meeste punten.', meer: 'Het doel van deze ronde heeft een donkere rand. Het getal toont hoeveel jij er nu van hebt.' },
  werken: { kop: 'Je levenswerk', icoon: 'zegel', bij: ['.werken'], tekst: 'Dit doel ken jij alleen. Het telt op het einde van het spel.', meer: 'Staat er een zegel op een kaart, dan telt die denker ervoor mee.' },
  ronde: { kop: 'Beurten', icoon: 'terug', bij: ['.ronde'], tekst: BEURTEN, meer: 'Na vier rondes is het spel gedaan.' },
  spelers: { kop: 'De spelers', icoon: 'mensen', bij: ['.spelers'], tekens: ['tafelpunten', 'voorraad', 'handkaarten'], tekst: (veel) => (veel ? 'Je ziet hoeveel punten elke speler op tafel heeft. Klik op een speler om de academie van die speler te bekijken.' : 'Je ziet de punten op tafel, de ideeën en het aantal kaarten van elke speler. Klik op een speler om de academie van die speler te bekijken.'), meer: (veel) => `${veel ? 'Dan lees je ook hoeveel ideeën en kaarten die heeft. ' : ''}Is het jouw beurt, dan staat je eigen bord er weer.` },
  vraag: { kop: 'Jouw keuze', icoon: 'ja', bij: ['.vraag'], tekst: 'Hier staat altijd wat je kan doen. Wat een gele rand heeft, kan je aanklikken.', meer: 'Wil je eerst uitleg bij een teken met een gele rand? Ga erover met de muis, of hou er je vinger even op.' },
  zoom: { kop: 'Dichterbij kijken', icoon: 'zoek', bij: ['.zoom'], tekst: 'Met plus en min zoom je in en uit. Dat kan ook met het wiel van de muis, of door met twee vingers te knijpen.', meer: 'Sleep het bord om een ander deel te zien. Met de vinger tik je twee keer op het bord om weer alles te zien.' },
};
// De volgorde van de volledige rondleiding.
export const RONDLEIDING = [welkom, ...['rijen', 'hand', 'ideeen', 'bibliotheek', 'open', 'zoom', 'doelen', 'werken', 'spelers', 'ronde'].map((k) => ONDERDEEL[k]), { ...ONDERDEEL.vraag, meer: 'Begin met een denker aan te stellen, of kies {r0} als je nog ideeën mist.' }];
// Een vraagteken bij een rij opent de uitleg van die rij, met haar tekens.
export const RIJDEEL = [0, 1, 2].map((r) => ({ kop: RIJNAAM[r], icoon: `r${r}`, bij: [`.plekken .rijbord.r${r}`, `.plekken .slot.r${r}`], tekst: TEKEN[`r${r}`].tekst, tekens: [`op${r}`, `ruil${r}`, 'prijs'] }));

// --- Krachten en stukken, uitgelegd met een denker die het zelf doet ---
// wie: het nummer van de denker in denkers.js. De tekst is van het spel, geen uitspraak van de denker. Hoogstens drie korte zinnen.
// {d4} wordt de naam van die denker: zie metNamen in namen.js.
export const LES = {
  stenen: { kop: 'Stenen pakken', wie: 4, tekst: 'Elke steen toont een idee. Pak je er een, dan gaat die steen uit de Bibliotheek. Daarna gooit {d4} alle stenen opnieuw en pak je er nog 1.' },
  kaarten: { kop: 'Kaarten trekken', wie: 10, tekst: 'Je neemt een open kaart of trekt de bovenste van de stapel. {d10} laat je er telkens 1 extra trekken.' },
  boeken: { kop: 'Boeken', wie: 8, tekst: 'Elk boek is 1 punt. Je betaalt er ook verdere plaatsen in een rij mee. {d8} legt er telkens 1 extra.' },
  bruin: { kop: 'Tijdens de beurt', wie: 98, tekst: 'Een bruine kracht werkt telkens als je de rij kiest waar de denker staat. Staan er meer in die rij, dan werken ze van rechts naar links. {d98} pakt zo {M} als het er ligt.' },
  wit: { kop: 'Bij aanstelling', wie: 1, tekst: 'Een witte kracht werkt één keer, op het moment dat je de denker aanstelt. Na {d1} mag je meteen nog een denker aanstellen in {r0}.' },
  roze: { kop: 'Tijdgeest', wie: 63, tekst: 'Een roze kracht werkt tijdens de beurt van een ander. Staat {d63} op je bord, dan trek jij een kaart als een andere speler {r2} kiest.' },
  blauw: { kop: 'Einde van de ronde', wie: 15, tekst: 'Na de laatste beurt werken de groenblauwe krachten. Op {d15} komt dan 1 {boek}. Daarna telt de denkrichting van deze ronde.' },
  geel: { kop: 'Einde van het spel', wie: 43, tekst: 'Een gele kracht geeft punten op het einde van het spel. Met {d43} krijg je 2 punten per denker in je kortste rij.' },
  navolging: { kop: 'Navolging', wie: 7, tekst: 'Je draait de bovenste kaart van de stapel om. Is die denker later geboren dan {d7}, dan schuift de kaart onder hem. Dat is 1 punt.' },
  kritiek: { kop: 'Kritiek', wie: 68, tekst: 'Je draait de bovenste kaart van de stapel om. Is die denker vroeger geboren dan {d68}, dan schuift de kaart onder hem. Dat is 1 punt.' },
  citeren: { kop: 'Citeren', wie: 29, tekst: 'Je schuift een kaart uit je hand onder je denker. Die kaart is 1 punt waard. Bij {d29} krijg je er een idee voor terug.' },
  onderzoek: { kop: 'Out of the box denken', wie: 30, tekst: 'Je gooit de stenen die niet in de Bibliotheek liggen. Valt het gezochte idee of het Wilde Idee, dan bewaar je 1 keer het gezochte idee. {d30} zoekt {O}.' },
  bewaren: { kop: 'Bewaren', wie: 118, tekst: 'Een bewaard idee ligt op je denker en is 1 punt waard. Je kan er niet meer mee betalen. {d118} bewaart telkens {M}.' },
};
