// De startkeuze: samen vijf kaarten en ideeën houden, en een levenswerk kiezen.
import { IDEENAAM, RONDENAAM } from '../data/tekst.js';
import { DOELPUNTEN } from '../engine/motor.js';
import { PLAATS, startregel } from '../spel/vragen.js';
import { grotekaart, levenswerk } from './kaart.js';
import { denkervenster, raadlamp, venster } from './vensters.js';
import { prent } from './beelden.js';
import { tipstrook } from './tip.js';
import { el, ico, leeg, munt, rijk } from './basis.js';

// Wat een denkrichting opbrengt voor de eerste, tweede en derde plaats. De plaats staat naast de medaille, want niet iedereen
// ziet goud, zilver en brons.
const medailles = (punten) => el('div.medailles', {}, punten.map((n, i) => {
  const tekst = `${PLAATS[i]} plaats ${n} ${n === 1 ? 'punt' : 'punten'}`;
  return el(`span.medaille.m${i + 1}`, { role: 'img', 'aria-label': tekst, title: tekst }, el('small', {}, `${i + 1}e`), el('b', {}, n));
}));

// opzet = { kaarten: [5], bonus: [2] }. Geeft { kaarten, idee: [0/1 x 5], bonus }.
// Alles staat eerst uit: de speler tikt aan wat hij houdt. De regel onderaan telt mee.
// leer: { tip, keuze } in het leerspel. Dan kan enkel de aangeraden keuze.
export function opzetvenster(R, opzet, { naam, doelen, alleen, rond = false, leer = null }) {
  const kaarten = new Set(); const idee = [0, 0, 0, 0, 0]; let bonus = null;
  const status = el('p.opzet-status', { role: 'status', 'aria-live': 'polite' });
  const kaartknop = opzet.kaarten.map((c) => {
    const b = el('button.kies-kaart', { type: 'button', 'aria-pressed': 'false', 'data-c': c, 'aria-label': `${R.kaarten[c].naam} houden` }, grotekaart(R, c, { werken: opzet.bonus }), el('span.vinkje', { 'aria-hidden': 'true' }, ico('ja')));
    b.addEventListener('click', () => { kaarten.has(c) ? kaarten.delete(c) : kaarten.add(c); teken(); });
    return b;
  });
  // De knop op de tekening toont de volledige kaart met de uitleg.
  const kaartvak = kaartknop.map((b, i) => el('div.kies-vak', {}, b, el('button.knop.rondje.meer', { type: 'button', title: 'Lees meer', 'aria-label': `Lees meer over ${R.kaarten[opzet.kaarten[i]].naam}`, onclick: () => denkervenster(R, opzet.kaarten[i], { werken: opzet.bonus }) }, ico('zoek'))));
  const ideeknop = idee.map((_, t) => {
    const b = el('button.kies-idee', { type: 'button', 'aria-pressed': 'false', 'aria-label': `${IDEENAAM[t]} houden` }, munt(t, { stil: true }), IDEENAAM[t], el('span.vinkje', { 'aria-hidden': 'true' }, ico('ja')));
    b.addEventListener('click', () => { idee[t] = 1 - idee[t]; teken(); });
    return b;
  });
  const werkknop = opzet.bonus.map((b) => {
    const e = levenswerk(R, b, { knop: true });
    e.setAttribute('aria-pressed', 'false'); e.append(el('span.vinkje', { 'aria-hidden': 'true' }, ico('ja')));
    e.addEventListener('click', () => { bonus = b; teken(); });
    return e;
  });
  if (leer) {
    const raad = (knop, wel) => { if (wel) { knop.classList.add('aangeraden'); knop.append(raadlamp()); } else { knop.setAttribute('aria-disabled', 'true'); knop.addEventListener('click', (e) => e.stopImmediatePropagation(), true); } };
    kaartknop.forEach((b) => raad(b, leer.keuze.kaarten.includes(+b.dataset.c))); ideeknop.forEach((b, t) => raad(b, leer.keuze.idee[t] > 0)); werkknop.forEach((b, j) => raad(b, opzet.bonus[j] === leer.keuze.bonus));
  }
  const inhoud = el('div.opzet', {},
    leer ? tipstrook(R, leer.tip) : el('div.opzet-doelen', {},
      el('div.opzet-doelkop', {}, el('h3', {}, 'De denkrichtingen van dit spel'), el('p', {}, 'Eén per ronde. Wie er op het einde van die ronde het meest van heeft, krijgt de meeste punten.')),
      doelen.map((d, r) => el('div.opzet-doel', {}, prent(`pv:${R.doelen[d].sleutel}`), el('div', {}, el('small', {}, RONDENAAM[r]), rijk(R.doelen[d].tekst), medailles(DOELPUNTEN[r]))))),
    el('div.opzet-kaarten', { role: 'group', 'aria-label': 'Denkers' }, kaartvak),
    el('div.opzet-onder', {},
      el('div', {}, el('h3', {}, 'Ideeën'), el('div.opzet-idee', { role: 'group', 'aria-label': 'Ideeën' }, ideeknop)),
      el('div', {}, el('h3', {}, 'Kies 1 levenswerk'), el('div.opzet-werk', { role: 'group', 'aria-label': 'Levenswerk' }, werkknop))));
  const v = venster(alleen ? 'Kies je eerste denkers' : `${naam}, kies je eerste denkers`, inhoud,
    { onder: `Hou samen 5 kaarten en ideeën. Met de ideeën betaal je je denkers.${rond ? ' Twijfel je? Hou 2 denkers en 3 ideeën die op die kaarten staan. Daarna begint de rondleiding.' : ''}`, klas: 'opzetvenster', breed: true, sluitbaar: false, knoppen: [['Begin', () => ({ kaarten: [...kaarten], idee: idee.slice(), bonus }), true]] });
  const begin = v.dialoog.querySelector('footer .hoofd');
  begin.before(status);
  function teken() {
    kaartknop.forEach((b) => b.setAttribute('aria-pressed', kaarten.has(+b.dataset.c)));
    ideeknop.forEach((b, t) => b.setAttribute('aria-pressed', !!idee[t]));
    werkknop.forEach((b, j) => b.setAttribute('aria-pressed', opzet.bonus[j] === bonus));
    const { kop, uitleg, klaar } = startregel(kaarten.size, idee.reduce((a, b) => a + b), bonus !== null);
    leeg(status).append(el('b', {}, kop), ` ${uitleg}`);
    begin.disabled = !klaar;
  }
  teken();
  v.dialoog.querySelector('.kies-kaart:not([aria-disabled])').focus({ preventScroll: true });
  return v;
}
