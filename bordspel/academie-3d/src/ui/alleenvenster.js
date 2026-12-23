// Venster om alleen te spelen: hoeveel computers, en hoe sterk ze zijn.
import { NIVEAUS } from '../spel/computer.js';
import { TEGEN, standVan, tafelAlleen, tegenstanders } from '../spel/alleen.js';
import { AVATARS, venster } from './vensters.js';
import { ikrij } from './lobby.js';
import { dier, prent } from './beelden.js';
import { bewaard, el, leeg } from './basis.js';

// Geeft de lijst met spelers, 'rondleiding' of null.
export function alleenvenster() {
  const ik = { naam: '', avatar: 'uil', ...bewaard.lees('ik', {}) };
  const keuze = { tegen: 1, niveau: 'student', ...bewaard.lees('alleen', {}) };
  const standen = bewaard.lees('alleen-stand', {});
  const van = Math.floor(Math.random() * AVATARS.length);
  const kaart = (groep, x, ...kids) => el('label.keuzekaart', {}, el('input', { type: 'radio', name: groep, value: x, checked: keuze[groep] === x, onchange: () => { keuze[groep] = x; teken(); } }), el('span.keuze-in', {}, kids));
  const groepjes = TEGEN.map(() => el('span.groepje', { 'aria-hidden': 'true' }));
  const stand = NIVEAUS.map(() => el('small.niveau-stand'));
  const teken = () => {
    TEGEN.forEach((n, i) => leeg(groepjes[i]).append(...tegenstanders(AVATARS, ik.avatar, n, van).map(([k], j) => el('span.avatar', { stijl: { '--kl': `var(--sp${j + 1})` } }, dier(k, j + 1)))));
    NIVEAUS.forEach((x, i) => { const s = standVan(standen, { ...keuze, niveau: x.k }); stand[i].textContent = s.gespeeld ? `Jij: ${s.gewonnen} van ${s.gespeeld} gewonnen, beste score ${s.beste}` : 'Nog niet gespeeld'; });
  };
  const klaar = () => {
    bewaard.zet('ik', { naam: ik.naam.trim(), avatar: ik.avatar }); bewaard.zet('alleen', keuze);
    return tafelAlleen({ ...keuze, naam: ik.naam.trim(), avatar: ik.avatar }, AVATARS, van);
  };
  teken();
  const v = venster('Alleen spelen', [
    ikrij(ik, teken),
    el('fieldset', {}, el('legend', {}, 'Tegen hoeveel computers?'), el('div.kaartkeuze', {}, TEGEN.map((n, i) => kaart('tegen', n, groepjes[i], el('b', {}, n === 1 ? '1 computer' : `${n} computers`))))),
    el('fieldset', {}, el('legend', {}, 'Hoe sterk spelen ze?'), el('div.kaartkeuze', {}, NIVEAUS.map((x, i) => kaart('niveau', x.k,
      prent(`niveau:${x.k}`), el('b', {}, x.naam, el('i', {}, x.graad)), el('span.niveau-uitleg', {}, x.uitleg), el('small', {}, `Haalt gemiddeld ${x.punten} punten`), stand[i])))),
    Object.keys(standen).length ? null : el('p.klein', {}, 'Eerste keer? ', el('button.link', { type: 'button', onclick: () => v.dicht('rondleiding') }, 'Volg de rondleiding')),
  ], { klas: 'alleenvenster', knoppen: [['Start', klaar, true, 'pijlR']] });
  return v;
}
