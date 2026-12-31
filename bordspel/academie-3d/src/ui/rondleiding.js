// Uitleg op het scherm zelf: een onderdeel in het licht, met een korte tekst ernaast. Een vraagteken op het bord of een keuze uit de
// lijst toont één onderdeel. De rondleiding toont ze allemaal na elkaar. De teksten staan in data/uitleg.js.
import { platteTekst } from '../data/tekst.js';
import { korteNaam, metNamen } from '../data/namen.js';
import { LES, ONDERDEEL, RIJDEEL, RONDLEIDING, TEKEN } from '../data/uitleg.js';
import { portret } from './portret.js';
import { tekenbeeld } from './info.js';
import { venster } from './vensters.js';
import { $, $$, el, ico, leeg, munt, rijk } from './basis.js';

const denker = (R, id) => R.kaarten.find((k) => k.id === id);
// Het portret van de denker die iets toont, met zijn naam eronder.
export const denkerbeeld = (R, id) => { const k = denker(R, id); return el(`span.denkerbeeld.t${'CEDNX'[k.trad]}`, { 'aria-hidden': 'true' }, el('span.beeld', {}, portret(k))); };
export const denkernaam = (R, id) => korteNaam(denker(R, id));

// k: een onderdeel van het scherm ('hand'), een rij ('rij0') of een kracht ('les:kritiek').
const deel = (k) => (k.startsWith('les:') ? LES[k.slice(4)] : ONDERDEEL[k] ?? RIJDEEL[+k.at(-1)]);

// Plaats van het tekstvak bij het verlichte vak v: eronder, erboven of ernaast. Is er nergens plaats, dan
// nemen we de rand waar het vak het minst bedekt wordt. Zo staat de tekst altijd volledig in beeld.
function plek(v, b, h) {
  const m = 12; const ruim = 14;
  const klem = (x, max) => Math.max(m, Math.min(x, max - m));
  if (!v) return [(innerWidth - b) / 2, klem(innerHeight * 0.3, innerHeight - h)];
  const x = klem((v.l + v.r) / 2 - b / 2, innerWidth - b);
  if (v.b + ruim + h <= innerHeight - m) return [x, v.b + ruim];
  if (v.t - ruim - h >= m) return [x, v.t - ruim - h];
  const y = klem((v.t + v.b) / 2 - h / 2, innerHeight - h);
  if (v.l - ruim - b >= m) return [v.l - ruim - b, y];
  if (v.r + ruim + b <= innerWidth - m) return [v.r + ruim, y];
  // Bedekt de tekst hoe dan ook een stuk, dan liefst rechts: links staan de naam van een rij en wat ze nu opbrengt. Een andere
  // plaats wint pas als ze veel minder bedekt.
  const dekt = ([q, w]) => Math.max(0, Math.min(q + b, v.r) - Math.max(q, v.l)) * Math.max(0, Math.min(w + h, v.b) - Math.max(w, v.t));
  return [[innerWidth - b - m, y], [x, innerHeight - h - m], [x, m], [m, y]].reduce((beste, p) => (dekt(p) < 0.5 * dekt(beste) ? p : beste));
}

// enkel: toon enkel dit onderdeel. nu: een zin over de stand van dit moment. Geeft dan 'lijst' als de speler nog iets anders wil weten.
// volgers: wat de 3D-wereld bij elke beweging roept. Gaat het bord net terug naar het volledige beeld, dan gaat het licht mee.
export async function rondleiding(laag, { R, lees = null, enkel = null, nu = '', volgers = new Set() } = {}) {
  const vorig = document.activeElement;
  const gat = el('div.gat');
  const tekst = el('div.gids-tekstvak', { role: 'dialog', 'aria-modal': 'true', 'aria-label': enkel ? 'Uitleg' : 'Rondleiding' });
  const dek = el('div.rondleiding', {}, gat, tekst);
  laag.append(dek);
  // Tab blijft binnen het tekstvak, Esc stopt de uitleg.
  dek.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') dek.kies(99);
    if (e.key !== 'Tab') return;
    const k = $$('button', tekst); e.preventDefault();
    k[(k.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + k.length) % k.length].focus();
  });
  // Onderdelen die er nu niet zijn, zoals een lege Bibliotheek, slaan we over.
  const vakVan = (s) => {
    const v = (s.bij || []).flatMap((q) => [...laag.querySelectorAll(q)]).filter((e) => !e.hidden && e.offsetWidth).map((e) => e.getBoundingClientRect());
    return v.length ? { l: Math.min(...v.map((r) => r.left)) - 8, t: Math.min(...v.map((r) => r.top)) - 8, r: Math.max(...v.map((r) => r.right)) + 8, b: Math.max(...v.map((r) => r.bottom)) + 8 } : null;
  };
  const stappen = enkel ? [deel(enkel)] : RONDLEIDING.filter((s) => !s.bij || vakVan(s));
  const veel = !!$('.spelers.veel', laag); // met veel spelers toont de balk minder
  const zin = (x) => (typeof x === 'function' ? x(veel) : x ?? '');
  const bijMaat = () => requestAnimationFrame(() => dek.zet && dek.zet());
  addEventListener('resize', bijMaat); volgers.add(bijMaat);
  let i = 0; let stap = 0;
  while (i >= 0 && i < stappen.length) {
    const s = stappen[i]; const laatste = i === stappen.length - 1;
    const uitleg = metNamen(R, [zin(s.tekst), zin(s.meer), nu].filter(Boolean).join(' '));
    const knop = (tekst2, waarde, hoofd = false) => el(`button.knop${hoofd ? '.hoofd' : ''}`, { type: 'button', onclick: () => dek.kies(waarde) }, tekst2);
    stap = await new Promise((ja) => {
      dek.kies = ja;
      leeg(tekst).append(enkel ? '' : el('p.stapteller', {}, `${i + 1} van ${stappen.length}`),
        el('div.gids-kop', {}, s.wie ? denkerbeeld(R, s.wie) : null, el('div', {}, el('h3', {}, s.kop), s.wie ? el('p.gids-wie', {}, denkernaam(R, s.wie)) : null)),
        el('p', {}, rijk(uitleg)),
        s.tekens && enkel ? el('ul.tekenlijst', {}, s.tekens.map((k) => el('li', {}, tekenbeeld(k), el('p', {}, el('b', {}, TEKEN[k].naam), ' ', rijk(TEKEN[k].kort ?? TEKEN[k].tekst))))) : '',
        el('div.knoppen', {}, i ? knop('Vorige', -1) : null, laatste ? null : knop('Overslaan', 99), enkel ? knop('Andere uitleg', 'lijst') : null,
          lees ? el('button.knop', { type: 'button', 'aria-label': 'Lees voor', onclick: () => lees(`${s.kop}. ${platteTekst(uitleg)}`) }, ico('geluid')) : null,
          knop(enkel ? 'Verder spelen' : laatste ? 'Aan de slag' : 'Volgende', 1, true)));
      const zet = () => {
        const v = s.bij ? vakVan(s) : null;
        Object.assign(gat.style, v ? { left: `${v.l}px`, top: `${v.t}px`, width: `${v.r - v.l}px`, height: `${v.b - v.t}px`, opacity: 1 } : { left: '50%', top: '50%', width: '0', height: '0', opacity: 1 });
        gat.classList.toggle('dicht', !v); // zonder onderdeel is het hele scherm donkerder
        const [x, y] = plek(v, tekst.offsetWidth, tekst.offsetHeight);
        Object.assign(tekst.style, { left: `${x}px`, top: `${y}px` });
      };
      zet();
      dek.zet = zet;
      $('.hoofd', tekst).focus({ preventScroll: true });
    });
    if (stap === 'lijst') break;
    i = stap === 99 ? -1 : i + stap;
  }
  removeEventListener('resize', bijMaat); volgers.delete(bijMaat);
  dek.remove();
  if (vorig?.isConnected) vorig.focus({ preventScroll: true });
  return stap === 'lijst' ? 'lijst' : null;
}

// De lijst waaruit je een onderdeel of een kracht kiest. Geeft de sleutel, 'alles' voor de volledige rondleiding, of null.
const beeldVan = { rijen: () => el('span.drierij', {}, [0, 1, 2].map((r) => el(`span.rij.r${r}`, {}, ico(`r${r}`)))), ideeen: () => munt('idee', { stil: true }), ronde: () => el('span.blokjes', {}, el('i'), el('i'), el('i.op')) };
export function uitleglijst(R) {
  const knop = (k, beeld, ...kids) => el('button.uitlegkeuze', { type: 'button', onclick: () => v.dicht(k) }, el('span.uitlegbeeld', { 'aria-hidden': 'true' }, beeld), el('span', {}, kids));
  const v = venster('Waarover wil je uitleg?', [
    el('section', {}, el('h3', {}, 'Op het scherm'), el('div.uitlegrooster', {}, Object.entries(ONDERDEEL).map(([k, x]) => knop(k, beeldVan[k]?.() ?? ico(x.icoon), x.kop)))),
    el('section', {}, el('h3', {}, 'Krachten en stukken'), el('div.uitlegrooster', {}, Object.entries(LES).map(([k, x]) => knop(`les:${k}`, denkerbeeld(R, x.wie), x.kop)))),
    el('div.uitlegrooster.alles', {}, knop('alles', ico('vraag'), 'Volledige rondleiding', el('small', {}, 'Alle onderdelen van het scherm na elkaar'))),
  ], { klas: 'uitlegvenster' });
  $('.uitlegkeuze', v.dialoog).focus({ preventScroll: true });
  return v;
}
