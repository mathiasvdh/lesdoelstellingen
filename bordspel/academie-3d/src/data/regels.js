// De spelregels, als opgebouwde tekst. Het spel toont ze in het venster Spelregels en
// gereedschap/regels.mjs maakt er ../spelregels.md van. Zo zegt het document altijd wat het spel doet.
//
// Blokken: tekst (alinea), { lijst: [] }, { stappen: [] }, { tabel: { kop: [], rijen: [[]] } }.
import { BEURTEN, BOEKKOST, DOELPUNTEN, OPBRENGST, RUIL } from '../engine/motor.js';
import { KLEUR, RONDENAAM } from './tekst.js';

const n = [0, 1, 2, 3, 4, 5];
export const REGELS = [
  { k: 'doel', kop: 'Waar het om draait', blokken: [
    'Je bouwt aan een eigen academie. Je stelt denkers aan, verzamelt ideeën, schrijft boeken en laat denkers elkaar citeren. Wie na vier rondes de meeste punten heeft, wint.',
    'Je bord heeft drie rijen: {r0}, {r1} en {r2}. In elke rij is plaats voor vijf denkers. Hoe meer denkers in een rij, hoe meer die rij opbrengt.',
  ] },
  { k: 'start', kop: 'Zo begin je', blokken: [
    { stappen: [
      'Je krijgt 5 denkers en 5 ideeën, van elke soort 1. Daarvan hou je er samen 5. Hou je 3 kaarten, dan hou je dus 2 ideeën.',
      'Je krijgt 2 levenswerken en houdt er 1. Dat is je eigen doel voor het einde van het spel. De andere spelers zien het niet.',
      'Er zijn vier paradigmaverschuivingen, een per ronde. Die doelen gelden voor iedereen en liggen van bij het begin open.',
      'Het toeval kiest wie begint. Elke ronde schuift de eerste beurt een speler op.',
    ] },
  ] },
  { k: 'beurt', kop: 'Jouw beurt', blokken: [
    'Je doet een van deze vier acties. Daarna is de volgende speler aan de beurt.',
    { lijst: [
      'Een denker aanstellen uit je hand.',
      '{r0}: ideeën pakken uit de Bibliotheek.',
      '{r1}: boeken leggen op je denkers.',
      '{r2}: nieuwe kaarten trekken.',
    ] },
    { tabel: { kop: ['Ronde', 'Beurten per speler'], rijen: BEURTEN.map((b, i) => [RONDENAAM[i], b]) } },
  ] },
  { k: 'aanstellen', kop: 'Een denker aanstellen', blokken: [
    { stappen: [
      'Kies een denker uit je hand en een rij waar die denker thuishoort. Dat zie je aan de tekens op de kaart.',
      'De denker komt op de eerste vrije plaats van links in die rij.',
      'Betaal de ideeën op de kaart. Mis je een idee? Dan tellen twee andere ideeën samen als het idee dat je mist.',
      `Betaal de boeken voor de plaats: ${n.slice(0, 5).map((i) => `plaats ${i + 1} kost ${BOEKKOST[i]}`).join(', ')}. Je haalt die weg bij denkers naar keuze.`,
      'Heeft de denker een witte kracht? Die werkt nu, een keer.',
    ] },
  ] },
  { k: 'rijen', kop: 'Lezen, Schrijven en Spreken', blokken: [
    'Tel hoeveel denkers er al in de rij staan. Dat bepaalt wat je krijgt.',
    { tabel: { kop: ['Denkers in de rij', '{r0}', '{r1}', '{r2}', 'Ruilen'], rijen: n.map((i) => [i, OPBRENGST[0][i] === 1 ? '1 idee' : `${OPBRENGST[0][i]} ideeën`, `${OPBRENGST[1][i]} {boek}`, `${OPBRENGST[2][i]} {kaart}`, RUIL[i] ? 'ja' : '']) } },
    'Bij 1, 3 en 5 denkers mag je ook een keer ruilen. Bij {r0} geef je een kaart af voor een extra idee, bij {r1} een idee voor een extra boek en bij {r2} een boek voor een extra kaart.',
    'Daarna werken de bruine krachten in die rij, van rechts naar links. Een kracht die iets kost of ook een ander helpt, mag je weigeren.',
  ] },
  { k: 'bibliotheek', kop: 'De Bibliotheek', blokken: [
    'In de Bibliotheek liggen vijf stenen. Elke steen toont een idee. Een zijde is het Wilde Idee: dat telt als elk idee dat je wil.',
    { lijst: [
      'Pak je een idee, dan gaat die steen uit de Bibliotheek.',
      'Is de Bibliotheek leeg, dan worden alle stenen opnieuw gegooid.',
      'Tonen alle stenen die er liggen hetzelfde, of ligt er nog maar 1? Dan mag je alles opnieuw gooien voor je pakt.',
    ] },
  ] },
  { k: 'krachten', kop: 'Krachten', blokken: [
    'De kleur zegt wanneer een kracht werkt.',
    { tabel: { kop: ['Kleur', 'Wanneer'], rijen: [['bruin', 'Bruin'], ['wit', 'Wit'], ['roze', 'Roze'], ['blauw', 'Groenblauw'], ['geel', 'Geel']].map(([k, naam]) => [`{${k}} ${naam}: ${KLEUR[k].naam}`, KLEUR[k].uitleg]) } },
    'Enkele woorden komen vaak terug:',
    { lijst: [
      'Citeren: schuif een kaart onder een denker. Een geciteerde kaart is 1 punt waard en doet verder niets meer.',
      'Bewaren: leg een idee op een denker. Een bewaard idee is 1 punt waard. Je kan er niet meer mee betalen.',
      'Navolging en Kritiek: draai de bovenste kaart van de stapel om. Navolging zoekt een denker die later geboren is, Kritiek een denker die vroeger geboren is. Lukt het, dan citeert je denker die kaart.',
      'Onderzoek: gooi de stenen die niet in de Bibliotheek liggen. Valt het gezochte idee, dan bewaar je er 1.',
    ] },
  ] },
  { k: 'ronde', kop: 'Einde van een ronde', blokken: [
    { stappen: [
      'De groenblauwe krachten werken.',
      'De paradigmaverschuiving van deze ronde wordt geteld. Wie er het meest van heeft, krijgt de meeste punten. Wie er geen heeft, krijgt niets.',
      'De drie open kaarten worden vervangen en de volgende speler begint de nieuwe ronde.',
    ] },
    { tabel: { kop: ['Ronde', 'Eerste', 'Tweede', 'Derde'], rijen: DOELPUNTEN.map((d, i) => [RONDENAAM[i], ...d]) } },
    'Bij een gelijke stand tel je de punten van die plaatsen samen en deel je ze, naar beneden afgerond.',
  ] },
  { k: 'punten', kop: 'Punten tellen', blokken: [
    { lijst: [
      'De punten op je denkers.',
      '1 punt per boek, per geciteerde kaart en per bewaard idee.',
      'De punten van de vier paradigmaverschuivingen.',
      'De punten van je levenswerk.',
      'De punten van gele krachten.',
    ] },
    'Bij een gelijke stand wint wie de meeste ideeën over heeft.',
  ] },
  { k: 'denkers', kop: 'Over de denkers', blokken: [
    'De punten op een kaart zeggen niets over hoe belangrijk een denker is. Ze houden het spel in evenwicht.',
    'De zin over het kernidee is een samenvatting in eigen woorden en geen citaat. Bij elke denker staat waarom die net deze kracht heeft.',
    'Van veel denkers uit de oudheid en de middeleeuwen bestaat geen portret dat tijdens hun leven gemaakt is. Hun beeld is dan een verbeelding.',
  ] },
];
