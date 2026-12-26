// Vertelt een gebeurtenis in een zin, voor de melding op het scherm en voor het logboek.
// Geeft '' als er niets te vertellen valt. `z` is het beeld van net voor de gebeurtenis.
import { IDEETEKEN, RONDENAAM } from '../data/tekst.js';
import { korteNaam } from '../data/namen.js';

const lijst = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} en ${a.at(-1)}`);
const t = (i) => (i === 5 ? '{idee}' : `{${IDEETEKEN[i]}}`);
// Waar denkers citeren, kritiek geven, navolging vinden en out of the box denken, volgens de rij: Lezen, Schrijven, Spreken.
const WAAR = ['in de marge van een boek', 'in een nieuw boek', 'in een toespraak'];

// Wie citeert wie? De later geboren denker citeert de vroegere, ook als dat de kaart is die onder de andere schuift. Zijn ze
// in hetzelfde jaar geboren, dan citeert de denker op het bord (a). Geeft [wie citeert, wie geciteerd wordt].
export const wieCiteert = (a, c) => (c.maat > a.maat ? [c, a] : [a, c]);

// De omgedraaide kaart c bij de kracht van denker a. Kritiek geef je op wie vroeger geboren is, navolging krijg je van wie
// later geboren is.
function toets(a, c, lukt, waar) {
  const [A, C] = [a, c].map(korteNaam); const kritiek = a.kracht.op.find((o) => o.o === 'jaag').voor !== undefined;
  if (lukt) return kritiek ? `${A} geeft kritiek op ${C} ${waar}.` : `${C} volgt ${A} na ${waar}.`;
  const geboren = c.maat === a.maat ? 'in hetzelfde jaar' : c.maat > a.maat ? 'later' : 'vroeger';
  return `${A} ${kritiek ? 'wil kritiek geven' : 'zoekt navolging'} ${waar}, maar ${C} is ${geboren} geboren.`;
}

// wie(p) geeft het onderwerp ("Jij" of een naam). In het Nederlands past het werkwoord bij allebei.
export function vertel(R, z, e, wie = (p) => z.sp[p].naam) {
  const kaart = (c) => (c >= 0 ? korteNaam(R.kaarten[c]) : 'een kaart');
  const op = (p, r, i) => { const x = z.sp[p].rijen[r][i]; return x ? kaart(x.c) : ''; };
  const denker = () => R.kaarten[z.sp[e.p].rijen[e.r][e.i].c];
  const N = e.p === undefined ? '' : wie(e.p);
  switch (e.e) {
    case 'ronde': return `${RONDENAAM[e.ronde]} begint. ${wie(e.start)} speelt eerst.`;
    case 'stelAan': return `${N} stelt ${kaart(e.c)} aan in {r${e.r}}.`;
    case 'plaats': return e.bis ? `${N} stelt ook ${kaart(e.c)} aan in {r${e.r}}.` : '';
    case 'actie': return `${N} kiest {r${e.r}}.`;
    case 'betaal': return `${N} betaalt ${e.x.flatMap((n, i) => Array.from({ length: n }, () => t(i))).join(' ')}.`;
    case 'idee': return e.van === 'bib' ? `${N} pakt ${e.z === 5 ? '{idee} en maakt er ' : ''}${t(e.t)}${e.z === 5 ? ' van' : ' uit de Bibliotheek'}.` : `${N} krijgt ${e.n > 1 ? `${e.n} ` : ''}${t(e.t)}.`;
    case 'ideeWeg': return `${N} geeft ${t(e.t)} af.`;
    case 'boek': return `${N} legt ${e.n} {boek} op ${op(e.p, e.r, e.i)}.`;
    case 'geenPlaats': return `${N} vindt geen plaats voor een {boek}.`;
    case 'boekWeg': return `${N} haalt 1 {boek} weg bij ${op(e.p, e.r, e.i)}.`;
    case 'bewaar': return `${N} bewaart ${t(e.t)} op ${op(e.p, e.r, e.i)}.`;
    case 'citeer': {
      if (e.van === 'toets') return ''; // de zin over de omgedraaide kaart zei al alles
      const [laat, vroeg] = wieCiteert(denker(), R.kaarten[e.c]);
      return `${korteNaam(laat)} citeert ${korteNaam(vroeg)} ${WAAR[e.r]}.`;
    }
    case 'trek': return `${N} ${e.van === 4 ? 'kiest' : 'trekt'} ${kaart(e.c)}.`;
    case 'weg': return `${N} legt ${kaart(e.c)} af${e.ruil ? ' en krijgt een extra idee' : ''}.`;
    case 'herrol': return `${N} gooit alle stenen opnieuw.`;
    case 'bibliotheek': return 'De Bibliotheek krijgt nieuwe stenen.';
    case 'openNieuw': return 'Er liggen 3 nieuwe open kaarten.';
    case 'schud': return 'De afgelegde kaarten vormen een nieuwe stapel.';
    case 'toets': return toets(denker(), R.kaarten[e.c], e.lukt, WAAR[e.r]);
    case 'worp':
      if (!e.worp.length) return `${korteNaam(denker())} wil out of the box denken ${WAAR[e.r]}, maar alle stenen liggen in de Bibliotheek.`;
      return `${korteNaam(denker())} denkt out of the box ${WAAR[e.r]}, op zoek naar ${t(e.soort)}: ${e.worp.map(t).join(' ')}. ${e.lukt ? 'Gevonden.' : 'Niets gevonden.'}`;
    case 'verplaats': return `${kaart(e.c)} verhuist naar {r${e.naar[0]}}.`;
    case 'bonus': return `${N} kiest een levenswerk.`;
    case 'verdeel': return `${N} verdeelt ${lijst(e.kaarten.map(kaart))}.`;
    case 'doel': return `Denkrichting ${R.doelen[e.doel].naam}: ${lijst(e.pt.map((n, p) => `${wie(p)} ${n}`))}.`;
    case 'einde': return 'Het spel is afgelopen.';
    default: return '';
  }
}
