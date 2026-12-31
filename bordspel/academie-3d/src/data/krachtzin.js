// Wat een kracht doet, in gewone zinnen voor de tips van het leerspel. Daarin staat altijd bij welke denker het hoort en wanneer het
// gebeurt. De tekst op de kaart zelf komt uit tekst.js. Een leerspel is altijd tegen een andere speler, Vos.
import { IDEETEKEN, TRADTEKEN, krachtTekst } from './tekst.js';

const klein = (z) => z.charAt(0).toLowerCase() + z.slice(1);
const groot = (z) => z.charAt(0).toUpperCase() + z.slice(1);
const soort = (t) => [].concat(t).map((x) => `{${IDEETEKEN[x]}}`).join(' of ');
const trad = (t) => `{t${TRADTEKEN[t]}}`;
const kaarten = (n = 1) => `${n} ${n === 1 ? 'kaart' : 'kaarten'}`;
const boeken = (n = 1) => `${n} ${n === 1 ? 'boek' : 'boeken'}`;
const ideeen = (n = 1) => `${n} ${n === 1 ? 'idee' : 'ideeën'} naar keuze`;

// Wat krijg je als je iets afgeeft, een boek weghaalt of een kaart citeert? ook: het komt boven op een punt.
export function voorTerug([op], zelf, ook = '') {
  switch (op.o) {
    case 'idee': return `Je krijgt er ${ook}${op.t === '*' ? ideeen(op.n) : soort(op.t)} voor.`;
    case 'trek': return `Je trekt er ${ook}${kaarten(op.n)} voor.`;
    case 'boek': return op.op === 'hier' ? `Er komt dan ook 1 boek op ${zelf}.` : `Je legt er ${op.n} terug.`;
    case 'citeerStapel': return `Je citeert er ${kaarten(op.n)} voor, en dat zijn ${op.n} punten.`;
    default: return '';
  }
}

// Een of twee stukken: wat er gebeurt, met het werkwoord vooraan, en soms een zin die erbij hoort.
// je: 'jij' tijdens de beurt van een ander. met: 'met Laozi ' of niets. door: 'door Dewey ' of niets. zelf: de naam van de denker.
// op1: hoe de kaart zelf heet in deze zin. nu: wanneer, bv. 'meteen '. extra: bij een bruine kracht komt het boven op wat de rij geeft.
export function gevolg(ops, { je = 'je', met = '', door = '', zelf = '', op1 = zelf, nu = '', extra = false, telkens = 'telkens ' } = {}) {
  const [op] = ops; const wie = `${je} ${met}${nu}`; const ook = extra ? 'ook ' : ''; const erbij = extra ? ' extra' : '';
  switch (op.o) {
    case 'hergooi': return [`gooi ${wie}alle stenen opnieuw en pak ${je} 1 idee${erbij}`];
    case 'ververs': return [`vervang ${wie}de 3 open kaarten en trek ${je} 1 kaart${erbij}`];
    case 'idee':
      if (op.alle) return [`pak ${wie}alle ${soort(op.t)} uit de Bibliotheek`];
      if (op.uit === 'bib') return [op.t === '*' ? `pak ${wie}1 idee${erbij} uit de Bibliotheek` : `pak ${wie}${ook}1 ${soort(op.t)} uit de Bibliotheek, als het er ligt`];
      return [`krijg ${wie}${ook}${op.t === '*' ? ideeen(op.n) : `${op.n || 1} ${soort(op.t)}`}`];
    case 'trek': return op.weg ? [`trek ${wie}${kaarten(op.n)}${erbij}`, 'Op het einde van je beurt leg je er 1 af.'] : [`trek ${wie}${kaarten(op.n)}${erbij}`];
    case 'boek':
      if (op.op === 'hier') return [`komt er ${nu}${ook}${boeken(op.n)} op ${op1}`];
      return [`leg ${wie}${boeken(op.n)}${op.trad === undefined ? erbij : ` op een ${trad(op.trad)} denker`}`];
    case 'boekElk': return [`leg ${wie}1 boek op elke ${op.rij === undefined ? `${trad(op.trad)} denker` : `denker in {r${op.rij}}`}`];
    case 'bewaar': return [`bewaar ${wie}1 ${soort(op.t)}`, `Dat is ${telkens}1 punt.`];
    case 'citeerHand': return [`mag ${wie}een kaart uit je hand citeren, en dat is 1 punt`, voorTerug(op.dan, zelf, 'ook ')];
    case 'jaag': return [op.voor === undefined ? `zoek ${wie}navolging` : `geef ${wie}kritiek`, 'Lukt het, dan is dat 1 punt.'];
    case 'gooi': return [`denk ${wie}out of the box`, `Valt ${soort(op.t)} of het Wilde Idee, dan is dat 1 punt.`];
    case 'ruilBoek': return [`mag ${wie}1 boek weghalen${op.ander ? ' bij een andere denker' : ''}`, voorTerug(op.dan, zelf)];
    case 'ruilIdee': return op.dan[0].o === 'idee' ? [`mag ${wie}1 idee ruilen voor een ander idee`] : [`mag ${wie}1 ${op.t === '*' ? 'idee' : soort(op.t)} afgeven`, voorTerug(op.dan, zelf)];
    case 'elkBib': return [`pakt elke speler ${door}1 idee uit de Bibliotheek`, 'Jij kiest wie begint.'];
    case 'herhaal': return [`herhaal ${wie}de bruine kracht van een andere denker in die rij`];
    case 'bonus': return [`krijg ${je} er ${met}${nu}een levenswerk bij`, 'Je kiest er 1 uit 2.'];
    case 'verdeel': return [`trek ${wie}3 kaarten`, 'Jij kiest eerst, dan Vos, en de kaart die overblijft, is ook voor jou.'];
    case 'allen': {
      const [d] = op.doe;
      if (d.o === 'trek') return [`trekt elke speler ${door}1 kaart${erbij}`];
      if (d.o === 'idee') return [`krijgt elke speler ${door}1 ${soort(d.t)}`];
      return [`legt elke speler ${door}1 boek op een ${trad(d.trad)} denker`, `Jij legt er nog 1 op een andere ${trad(d.trad)} denker.`];
    }
    default: return [];
  }
}

// Wanneer werkt een roze kracht? Begint met het werkwoord: 'kiest Vos {r2}'.
const alsVos = (bij) => {
  if (bij === 'S') return 'kiest Vos {r1}';
  if (bij === 'P') return 'kiest Vos {r2}';
  if (bij[0] === 'A') return `stelt Vos een denker aan in {r${bij[1]}}`;
  if (bij[0] === 'L') return `pakt Vos ${soort(+bij[1])} met {r0}`;
  return 'lukt kritiek, navolging of out of the box denken bij Vos';
};

// De zinnen over de kracht van een denker, of een lege lijst. hand: de speler krijgt de kaart pas, dus ze ligt nog niet op het bord.
// r: de rij waar de denker staat of komt, of null als dat nog niet vastligt. laatste: het is de laatste ronde.
export function krachtZinnen(kracht, naam, { hand = false, r = null, laatste = false } = {}) {
  if (!kracht) return [];
  const { kl, op, bij } = kracht; const staat = `Staat ${naam} op je bord`; const [ronde, telkens] = laatste ? ['op het einde van de ronde', ''] : ['op het einde van elke ronde', 'telkens '];
  const zin = (begin, delen) => (delen.length ? [`${begin} ${delen[0]}.`, delen[1]].filter(Boolean) : []);
  const met = `met ${naam} `; const door = `door ${naam} `;
  switch (kl) {
    case 'geel': return [`Met ${naam} op je bord krijg je op het einde ${klein(krachtTekst({ ...kracht, tekst: null }).split(/\.(?:\s|$)/)[0]).replace(/(\d+) \{boek\}/, '$1 boeken').replace('{boek}', 'boek').replace('{kaart}', 'kaart').replace('deze denker', naam)}.`];
    case 'wit':
      if (op[0].o === 'speel') return [`${hand ? `Stel je ${naam} aan, dan` : 'Daarna'} mag je meteen nog een denker aanstellen${op[0].rij.length === 1 ? ` in {r${op[0].rij[0]}}` : ''}, als je die kan betalen.`];
      return zin(hand ? `Stel je ${naam} aan, dan` : `Met ${naam}`, gevolg(op, { nu: 'meteen ', zelf: naam }));
    case 'blauw':
      return hand ? zin(`${staat}, dan`, gevolg(op, { nu: `${ronde} `, zelf: naam, op1: 'die kaart', telkens })) : zin(groot(ronde), gevolg(op, { met, zelf: naam, telkens }));
    case 'roze':
      return hand ? zin(`${staat} en ${alsVos(bij)}, dan`, gevolg(op, { je: 'jij', zelf: naam })) : zin(`${groot(alsVos(bij))}, dan`, gevolg(op, { je: 'jij', met, zelf: naam }));
    default:
      if (op[0].o === 'verplaats') return [`Je mag ${naam} later gratis naar een andere rij verplaatsen, zolang die kaart achteraan ligt.`];
      if (op[0].o === 'minste') return zin(`Kies je {r${op[0].rij}} en heb je daar de minste denkers, dan`, gevolg(op[0].doe, { met, zelf: naam, extra: true }));
      if (r === null) return zin(`Kies je de rij waar ${naam} staat, dan`, gevolg(op, { zelf: naam, op1: 'die kaart', extra: true }));
      return hand ? zin(`${staat} en kies je {r${r}}, dan`, gevolg(op, { zelf: naam, op1: 'die kaart', extra: true })) : zin(`Kies je {r${r}}, dan`, gevolg(op, { met, door, zelf: naam, extra: true }));
  }
}
