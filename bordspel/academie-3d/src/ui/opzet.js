// De startkeuze: samen vijf kaarten en ideeën houden, en een levenswerk kiezen.
import { IDEENAAM, RONDENAAM } from '../data/tekst.js';
import { grotekaart, levenswerk } from './kaart.js';
import { denkervenster, venster } from './vensters.js';
import { prent } from './beelden.js';
import { el, ico, munt, rijk } from './basis.js';

// opzet = { kaarten: [5], bonus: [2] }. Geeft { kaarten, idee: [0/1 x 5], bonus }.
export function opzetvenster(R, opzet, { naam, doelen, alleen, rond = false }) {
  const kaarten = new Set(); const idee = [1, 1, 1, 1, 1]; let bonus = null;
  const status = el('p.opzet-status', { role: 'status', 'aria-live': 'polite' });
  const aantal = () => kaarten.size + idee.reduce((a, b) => a + b);
  const veel = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
  const kaartknop = opzet.kaarten.map((c) => {
    const b = el('button.kies-kaart', { type: 'button', 'aria-pressed': 'false', 'data-c': c, 'aria-label': `${R.kaarten[c].naam} houden` }, grotekaart(R, c, { werken: opzet.bonus }), el('span.vinkje', { 'aria-hidden': 'true' }, ico('ja')));
    b.addEventListener('click', () => { kaarten.has(c) ? kaarten.delete(c) : kaarten.add(c); teken(); });
    return b;
  });
  // De knop op de tekening toont de volledige kaart met de uitleg.
  const kaartvak = kaartknop.map((b, i) => el('div.kies-vak', {}, b, el('button.knop.rondje.meer', { type: 'button', title: 'Lees meer', 'aria-label': `Lees meer over ${R.kaarten[opzet.kaarten[i]].naam}`, onclick: () => denkervenster(R, opzet.kaarten[i], { werken: opzet.bonus }) }, ico('zoek'))));
  const ideeknop = idee.map((_, t) => {
    const b = el('button.kies-idee', { type: 'button', 'aria-pressed': 'true', 'aria-label': `${IDEENAAM[t]} houden` }, munt(t, { stil: true }), IDEENAAM[t]);
    b.addEventListener('click', () => { idee[t] = 1 - idee[t]; teken(); });
    return b;
  });
  const werkknop = opzet.bonus.map((b) => {
    const e = levenswerk(R, b, { knop: true });
    e.setAttribute('aria-pressed', 'false');
    e.addEventListener('click', () => { bonus = b; teken(); });
    return e;
  });
  const inhoud = el('div.opzet', {},
    el('div.opzet-doelen', {}, el('b', {}, 'De denkrichtingen van dit spel'), doelen.map((d, r) => el('span.opzet-doel', {}, prent(`pv:${R.doelen[d].sleutel}`), el('span', {}, el('small', {}, RONDENAAM[r]), rijk(R.doelen[d].tekst))))),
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
    const n = aantal();
    const nu = `Je houdt ${veel(kaarten.size, 'kaart', 'kaarten')} en ${veel(n - kaarten.size, 'idee', 'ideeën')}.`;
    status.textContent = !kaarten.size ? 'Je houdt nog geen denker. Tik op de denkers die je wil houden en leg even veel ideeën weg.' : n > 5 ? `${nu} Leg er nog ${n - 5} weg.` : n < 5 ? `${nu} Kies er nog ${5 - n} bij.` : bonus === null ? `${nu} Kies nog een levenswerk.` : nu;
    begin.disabled = n !== 5 || bonus === null;
  }
  teken();
  v.dialoog.querySelector('.kies-kaart').focus({ preventScroll: true });
  return v;
}
