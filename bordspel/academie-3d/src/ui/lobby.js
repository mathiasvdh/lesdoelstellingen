// Vensters om samen online te spelen: maken of meedoen, en de wachtkamer.
import { AVATARS, venster } from './vensters.js';
import { NIVEAUS } from '../spel/computer.js';
import { nettecode } from '../net/online.js';
import { dier } from './beelden.js';
import { bewaard, el, ico, leeg } from './basis.js';

// Eigen naam en dier, bewaard voor de volgende keer.
export function ikrij(ik, bij = null) {
  const knop = el('button.avatar', { type: 'button', title: 'Ander dier', onclick: () => { ik.avatar = AVATARS[(AVATARS.findIndex(([k]) => k === ik.avatar) + 1) % AVATARS.length][0]; teken(); if (bij) bij(); } });
  const teken = () => { leeg(knop).append(dier(ik.avatar)); knop.setAttribute('aria-label', `Jouw dier: ${AVATARS.find(([k]) => k === ik.avatar)[1]}. Klik voor een ander dier`); };
  teken();
  return el('div.ikrij', { stijl: { '--kl': 'var(--sp0)' } }, knop, el('label', {}, 'Jouw naam', el('input', { type: 'text', maxLength: 14, value: ik.naam, oninput: (e) => { ik.naam = e.target.value; } })));
}

// Geeft { wat: 'maak' | 'mee', naam, avatar, code } of null.
export function onlinevenster(code = '', melding = '') {
  const ik = { naam: '', avatar: 'uil', ...bewaard.lees('ik', {}) };
  const veld = el('input.codeveld', { type: 'text', value: nettecode(code), maxLength: 6, placeholder: 'ABCD', autocomplete: 'off', spellcheck: false, 'aria-label': 'Code van het spel', oninput: (e) => { e.target.value = nettecode(e.target.value); mee.disabled = e.target.value.length !== 4; }, onkeydown: (e) => { if (e.key === 'Enter' && !mee.disabled) mee.click(); } });
  const klaar = (wat) => () => { bewaard.zet('ik', { naam: ik.naam.trim(), avatar: ik.avatar }); v.dicht({ wat, naam: ik.naam.trim() || 'Speler', avatar: ik.avatar, code: veld.value }); };
  const mee = el('button.knop.hoofd', { type: 'button', disabled: veld.value.length !== 4, onclick: klaar('mee') }, ico('pijlR'), 'Meedoen');
  const v = venster('Samen online spelen', [
    melding ? el('p.waarschuwing', { role: 'alert' }, melding) : null,
    ikrij(ik),
    el('div.online-keuze', {},
      el('section', {}, el('h3', {}, 'Een spel maken'), el('p', {}, 'Je krijgt een code om door te geven. Het spel draait op jouw toestel, dus laat dit venster open.'), el('button.knop.hoofd', { type: 'button', onclick: klaar('maak') }, ico('tempel'), 'Spel maken')),
      el('section', {}, el('h3', {}, 'Meedoen'), el('p', {}, 'Typ de code die je kreeg van wie het spel maakte.'), el('div.coderij', {}, veld, mee))),
  ], { klas: 'onlinevenster' });
  if (code) veld.focus();
  return v;
}

export const spelersrij = (x, i, extra = null) => el('li', { stijl: { '--kl': `var(--sp${i})` } }, el('span.avatar', { 'aria-hidden': 'true' }, dier(x.avatar, i)), el('b', {}, x.naam), el('small', {}, x.soort === 'computer' ? `Computer: ${NIVEAUS.find((n) => n.k === x.niveau).naam}` : x.zelf ? 'jij' : ''), extra);

// Wachtkamer van wie het spel maakt. `spelers()` geeft de huidige lijst. Resultaat: 'start' of null.
export function wachtkamer({ code, link, spelers, erbij, weg }) {
  const lijst = el('ol.wachtlijst'); const zin = el('p', { role: 'status' });
  const niveau = el('select', { 'aria-label': 'Niveau van de computer' }, NIVEAUS.map((x) => el('option', { value: x.k, selected: x.k === 'docent' }, x.naam)));
  const erbijKnop = el('button.knop', { type: 'button', onclick: () => { erbij(niveau.value); teken(); } }, ico('mens'), 'Computer toevoegen');
  const kopieer = link ? el('button.knop', { type: 'button', onclick: async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(link); b.lastChild.textContent = 'Gekopieerd'; } catch { b.lastChild.textContent = link; } } }, ico('net'), 'Kopieer de link') : null;
  const v = venster('Wachtkamer', [
    el('div.codekaart', {}, el('span', {}, 'Code van dit spel'), el('b', { 'aria-label': code.split('').join(' ') }, code), kopieer),
    lijst, el('div.erbij', {}, niveau, erbijKnop), zin,
  ], { klas: 'wachtkamer', knoppen: [['Spel sluiten', null, false], ['Start', 'start', true, 'pijlR']], sluitbaar: false });
  const start = v.dialoog.querySelector('footer .hoofd');
  function teken() {
    const s = spelers();
    leeg(lijst).append(...s.map((x, i) => spelersrij(x, i, x.soort === 'computer' ? el('button.knop.rondje.stil', { type: 'button', 'aria-label': `${x.naam} weghalen`, onclick: () => { weg(x); teken(); } }, ico('nee')) : null)));
    erbijKnop.disabled = s.length >= 5; start.disabled = s.length < 2;
    zin.textContent = s.length < 2 ? 'Nog niemand anders. Geef de code door, of voeg een computer toe.' : s.length >= 5 ? 'Het spel is vol.' : `Er is nog plaats voor ${5 - s.length}.`;
  }
  teken();
  return Object.assign(v, { teken });
}

// Wachtkamer van wie meedoet.
export function wachtenOp() {
  const lijst = el('ol.wachtlijst'); const zin = el('p', { role: 'status' }, 'Je bent binnen. Het spel begint als de maker op Start drukt.');
  const v = venster('Wachtkamer', [zin, lijst], { klas: 'wachtkamer', knoppen: [['Weggaan', 'weg', false]], sluitbaar: false });
  return Object.assign(v, { teken: (spelers) => leeg(lijst).append(...spelers.map((x, i) => spelersrij(x, i))) });
}
