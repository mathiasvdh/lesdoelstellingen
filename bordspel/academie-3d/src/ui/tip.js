// De tips van het leerspel: een denker met portret en naam, wat je best doet en waarom. Het vak staat naast het bord, op een plaats waar
// het niets bedekt (zie plaatsing.js). De teksten staan in data/leerspel.js en data/uitleg.js.
import { platteTekst } from '../data/tekst.js';
import { denkerbeeld, denkernaam } from './rondleiding.js';
import { dier } from './beelden.js';
import { el, ico, leeg, rijk } from './basis.js';

// Wie er aan het woord is: een denker (wie: het nummer), of een speler (die net aan de beurt is).
const hoofd = (R, tip, spelers) => {
  const sp = tip.speler === undefined ? null : spelers[tip.speler];
  return el('div.gids-kop', {}, sp ? el('span.avatar', { 'aria-hidden': 'true', stijl: { '--kl': `var(--sp${sp.kleur})` } }, dier(sp.avatar, sp.kleur)) : denkerbeeld(R, tip.wie),
    el('div', {}, sp ? null : el('p.gids-wie', {}, denkernaam(R, tip.wie)), el('h3', {}, rijk(tip.kop))));
};

// Vult het tipvak. tip: { wie of speler, kop, tekst, net }. net: bij uitleg over een kracht, bij wie ze net werkte. verder: de tip is uitleg die je wegtikt. uit: zet de tips uit.
export function vulTip(vak, R, tip, spelers, { lees = null, verder = null, uit = null } = {}) {
  const knop = (tekst, doen, klas = '') => el(`button.knop.klein${klas}`, { type: 'button', onclick: doen }, tekst);
  leeg(vak).append(hoofd(R, tip, spelers), tip.net ? el('p.tip-net', {}, tip.net) : '', el('p.tip-tekst', {}, rijk(tip.tekst)),
    lees || verder || uit ? el('div.tip-knoppen', {},
      uit ? knop('Tips uit', uit) : null,
      lees ? el('button.knop.klein.voorlees', { type: 'button', 'aria-label': 'Lees voor', onclick: () => lees([platteTekst(tip.kop) + '.', tip.net, platteTekst(tip.tekst)].filter(Boolean).join(' ')) }, ico('geluid')) : null,
      verder ? knop('Verder', verder, '.hoofd') : null) : '');
}

// Dezelfde tip als strook in een venster, bij de startkeuze en bij de uitslag van een ronde.
export const tipstrook = (R, tip) => el('div.tipstrook', { role: 'note' }, denkerbeeld(R, tip.wie), el('p', {}, el('small', {}, denkernaam(R, tip.wie)), el('b', {}, rijk(tip.kop)), ' ', rijk(tip.tekst)));
