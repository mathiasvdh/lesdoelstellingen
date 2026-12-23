// Beeld van een denker: een getekend portret als dat er is, anders het teken van de traditie.
import { TRADTEKEN } from '../data/tekst.js';
import { PORTRETTEN } from './portretten.js';
import { el, ico } from './basis.js';

const url = new Map();
export const heeftPortret = (k) => k.id in PORTRETTEN;
export function portretUrl(k) {
  if (!heeftPortret(k)) return null;
  if (!url.has(k.id)) url.set(k.id, URL.createObjectURL(new Blob([PORTRETTEN[k.id]], { type: 'image/svg+xml' })));
  return url.get(k.id);
}
export function portret(k) {
  const u = portretUrl(k);
  return u ? el('img', { src: u, alt: '', draggable: false }) : el('span.embleem', {}, ico(`t${TRADTEKEN[k.trad]}`));
}

// Portretten voor de 3D-texturen: eerst laden, dan tekenen.
const beelden = new Map();
export function laadPortretten(kaarten) {
  return Promise.all(kaarten.filter(heeftPortret).map((k) => new Promise((ja) => {
    const i = new Image();
    i.onload = () => { beelden.set(k.id, i); ja(); };
    i.onerror = () => ja();
    i.src = portretUrl(k);
  })));
}
// Vult het vak (x, y, b, h) met het gezicht. Een portret is 400 x 480, met de ogen rond hoogte 195.
// Op een bord is weinig plaats: daar is drie kwart van de breedte te zien, zodat het gezicht groot blijft.
const BREED = 304;
export function tekenPortret(c, k, x, y, b, h) {
  const i = beelden.get(k.id);
  if (!i) return false;
  const f = i.width / 400;
  const s = Math.max(b / BREED, h / 470);
  const sb = b / s; const sh = h / s;
  const sy = Math.min(480 - sh, Math.max(0, 200 - sh / 2));
  c.drawImage(i, (200 - sb / 2) * f, sy * f, sb * f, sh * f, x, y, b, h);
  return true;
}
