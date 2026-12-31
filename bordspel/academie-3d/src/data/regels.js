// De spelregels, als opgebouwde tekst. Het spel toont ze in het venster Spelregels en
// gereedschap/regels.mjs maakt er ../spelregels.md van. Zo zegt het document altijd wat het spel doet.
//
// Blokken: tekst (alinea), { lijst: [] }, { stappen: [] }, { tabel: { kop: [], rijen: [[]] } }.
import { BEURTEN, BOEKKOST, DOELPUNTEN, OPBRENGST, RUIL } from '../engine/motor.js';
import { KLEUR, RONDENAAM, TRADTEKEN, TRADUITLEG } from './tekst.js';

const n = [0, 1, 2, 3, 4, 5];
export const REGELS = [
  { k: 'doel', kop: 'Waar het om draait', blokken: [
    'Je bouwt aan een eigen academie. Je stelt denkers aan, verzamelt ideeën, schrijft boeken en laat denkers elkaar citeren. Wie na vier rondes de meeste punten heeft, wint.',
    'Je bord heeft drie rijen: {r0}, {r1} en {r2}. In elke rij is plaats voor vijf denkers. Hoe meer denkers in een rij, hoe meer die rij opbrengt.',
  ] },
  { k: 'start', kop: 'Zo begin je', blokken: [
    { stappen: [
      'Je krijgt 5 denkers en 5 ideeën, van elke soort 1. Daarvan hou je er samen 5. Hou je 3 kaarten, dan hou je dus 2 ideeën. De andere denkers leg je af, de andere ideeën gaan terug naar de voorraad.',
      'Je krijgt 2 levenswerken en houdt er 1. Dat is je eigen doel voor het einde van het spel. De andere spelers zien het niet.',
      'Er zijn vier denkrichtingen, een per ronde. Die doelen gelden voor iedereen en liggen van bij het begin open.',
      'Het toeval kiest wie begint. Elke ronde schuift de eerste beurt een speler op.',
    ] },
  ] },
  { k: 'beurt', kop: 'Jouw beurt', blokken: [
    'Je doet een van deze vier acties. Daarna is de volgende speler aan de beurt, met de klok mee.',
    { lijst: [
      'Een denker aanstellen uit je hand.',
      '{r0}: ideeën pakken uit de Bibliotheek.',
      '{r1}: boeken leggen op je denkers.',
      '{r2}: een dialoog voeren en nieuwe kaarten trekken.',
    ] },
    { tabel: { kop: ['Ronde', 'Beurten per speler'], rijen: BEURTEN.map((b, i) => [RONDENAAM[i], b]) } },
  ] },
  { k: 'aanstellen', kop: 'Een denker aanstellen', blokken: [
    { stappen: [
      'Kies een denker uit je hand en een rij waar die denker thuishoort. Dat zie je aan de tekens op de kaart.',
      'De denker komt op de eerste vrije plaats van links in die rij.',
      'Betaal de ideeën op de kaart. Je mag elk idee ook betalen met twee ideeën naar keuze. Een ster betaal je met een idee naar keuze. Staat er "of" tussen de ideeën, dan betaal je er een van.',
      `Betaal de boeken voor de plaats: ${n.slice(0, 5).map((i) => `plaats ${i + 1} kost ${BOEKKOST[i]}`).join(', ')}. Je haalt die weg bij denkers naar keuze.`,
      'Heeft de denker een witte kracht? Die werkt nu, een keer.',
    ] },
  ] },
  { k: 'rijen', kop: 'Lezen, Schrijven en Spreken', blokken: [
    'Tel hoeveel denkers er al in de rij staan. Dat bepaalt wat je krijgt.',
    { tabel: { kop: ['Denkers in de rij', '{r0}', '{r1}', '{r2}', 'Ruilen'], rijen: n.map((i) => [i, OPBRENGST[0][i] === 1 ? '1 idee' : `${OPBRENGST[0][i]} ideeën`, `${OPBRENGST[1][i]} {boek}`, `${OPBRENGST[2][i]} {kaart}`, RUIL[i] ? 'ja' : '']) } },
    'Op elke denker past een vast aantal boeken. Dat aantal staat op de kaart. Past een boek nergens meer, dan krijg je het niet.',
    'Trek je een kaart, neem dan een open kaart of de bovenste van de stapel. Dat kies je voor elke kaart opnieuw. De open kaarten worden pas aangevuld op het einde van de beurt.',
    'Bij 1, 3 en 5 denkers mag je ook een keer ruilen. Bij {r0} leg je een kaart af en pak je een extra idee uit de Bibliotheek. Bij {r1} geef je een idee af en leg je een extra boek. Bij {r2} haal je een boek weg en trek je een extra kaart.',
    'Daarna werken de bruine krachten in die rij, van rechts naar links. Een kracht die iets kost of ook een ander helpt, mag je weigeren.',
  ] },
  { k: 'bibliotheek', kop: 'De Bibliotheek', blokken: [
    'In de Bibliotheek liggen vijf stenen. Elke steen toont een idee. Een zijde is het Wilde Idee: dat telt als elk idee dat je wil.',
    { lijst: [
      'Pak je een idee, dan krijg je een fiche van dat idee uit de voorraad. De steen gaat uit de Bibliotheek en ligt er daarna naast. Bij het Wilde Idee kies je zelf welk idee je krijgt.',
      'Is de Bibliotheek leeg, dan worden alle vijf de stenen opnieuw gegooid.',
      'Tonen alle stenen die er liggen hetzelfde, of ligt er nog maar 1? Dan mag je alle vijf de stenen opnieuw gooien voor je pakt.',
    ] },
  ] },
  { k: 'krachten', kop: 'Krachten', blokken: [
    'De kleur zegt wanneer een kracht werkt.',
    { tabel: { kop: ['Kleur', 'Wanneer'], rijen: [['bruin', 'Bruin'], ['wit', 'Wit'], ['roze', 'Roze'], ['blauw', 'Groenblauw'], ['geel', 'Geel']].map(([k, naam]) => [`{${k}} ${naam}: ${KLEUR[k].naam}`, KLEUR[k].uitleg]) } },
    'Kiest een andere speler een rij, dan werkt je Tijdgeest na de opbrengst en het ruilen, en voor de bruine krachten van die speler. Een idee uit een bruine kracht telt dus niet mee. Stelt een andere speler een denker aan, dan werkt je Tijdgeest na de witte kracht. Reageert je Tijdgeest op out of the box denken, kritiek of navolging, dan werkt die meteen als het lukt.',
    'Werkt de Tijdgeest van meer spelers tegelijk, dan begint de speler links van wie aan de beurt is.',
    'Enkele woorden komen vaak terug:',
    { lijst: [
      'Citeren: schuif een kaart onder een denker. Een geciteerde kaart is 1 punt waard en doet verder niets meer.',
      'Voorraad: ideeën en boeken die van niemand zijn. Er zijn er altijd genoeg.',
      'Bewaren: leg een idee op een denker. Een bewaard idee is 1 punt waard. Je kan er niet meer mee betalen.',
      'Navolging en Kritiek: draai de bovenste kaart van de stapel om. Navolging zoekt een denker die later geboren is, Kritiek een denker die vroeger geboren is. Lukt het, dan citeert je denker die kaart. Lukt het niet, dan leg je ze af.',
      'Out of the box denken: gooi de stenen die niet in de Bibliotheek liggen. Valt het gezochte idee of het Wilde Idee, dan bewaar je 1 keer het gezochte idee. De stenen blijven daarna naast de Bibliotheek. Liggen alle stenen in de Bibliotheek, dan lukt het niet.',
      'Herhalen: kies een andere denker in deze rij met een bruine kracht en voer die kracht uit. Een kracht die zelf herhaalt, mag je niet kiezen. Staat er een naam of "deze denker" in de kracht, dan is dat de denker van wie je de kracht herhaalt: boeken, ideeën en kaarten komen bij die denker.',
    ] },
  ] },
  { k: 'tradities', kop: 'Tradities', blokken: [
    'Een traditie is een manier van denken. Elke denker hoort bij een traditie. Denkrichtingen, levenswerken en sommige krachten letten daarop.',
    { tabel: { kop: ['Wie', 'Wat ze doen'], rijen: TRADTEKEN.map((t, i) => [`{t${t}} denkers`, TRADUITLEG[i]]) } },
  ] },
  { k: 'ronde', kop: 'Einde van een ronde', blokken: [
    { stappen: [
      'De groenblauwe krachten werken.',
      'De denkrichting van deze ronde wordt geteld. Wie er het meest van heeft, krijgt de meeste punten. Wie er geen heeft, krijgt niets.',
      'De drie open kaarten worden vervangen en de volgende speler begint de nieuwe ronde.',
    ] },
    { tabel: { kop: ['Ronde', 'Eerste', 'Tweede', 'Derde'], rijen: DOELPUNTEN.map((d, i) => [RONDENAAM[i], ...d]) } },
    `De vierde en de vijfde krijgen niets. Zijn spelers gelijk, dan nemen ze samen zoveel plaatsen in als ze met spelers zijn. Tel de punten van die plaatsen op en deel ze, naar beneden afgerond. Een voorbeeld: in ${RONDENAAM[0]} zijn twee spelers samen eerste. Ze delen ${DOELPUNTEN[0][0]} en ${DOELPUNTEN[0][1]}, dus elk krijgt ${Math.floor((DOELPUNTEN[0][0] + DOELPUNTEN[0][1]) / 2)} punten. De volgende speler is derde.`,
  ] },
  { k: 'punten', kop: 'Punten tellen', blokken: [
    { lijst: [
      'De punten op je denkers.',
      '1 punt per boek, per geciteerde kaart en per bewaard idee.',
      'De punten van de vier denkrichtingen.',
      'De punten van je levenswerken. Door een kracht kan je er meer dan een hebben.',
      'De punten van gele krachten.',
    ] },
    'Bij een gelijke stand wint wie de meeste ideeën over heeft. Bewaarde ideeën tellen daarbij niet mee. Is ook dat gelijk, dan winnen die spelers samen.',
  ] },
  { k: 'denkers', kop: 'Over de denkers', blokken: [
    'De punten op een kaart zeggen niets over hoe belangrijk een denker is. Ze houden het spel in evenwicht.',
    'Op elke kaart staat een filosofische vraag. Klik je op de kaart, dan lees je het citaat tussen «» en het kernidee. Waar het citaat vandaan komt, staat daar ook, en achteraan in de leerlingenhandleiding. Het kernidee is een samenvatting in eigen woorden. De zin onder de kracht zegt wat die met de denker te maken heeft.',
    'Van veel denkers uit de oudheid en de middeleeuwen bestaat geen portret dat tijdens hun leven gemaakt is. Hun beeld is dan een verbeelding.',
  ] },
];
