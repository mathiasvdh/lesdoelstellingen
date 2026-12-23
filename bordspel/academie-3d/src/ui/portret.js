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
// Vult het vak (x, y, b, h) met het portret, met het gezicht in beeld.
export function tekenPortret(c, k, x, y, b, h) {
  const i = beelden.get(k.id);
  if (!i) return false;
  const s = Math.max(b / i.width, h / i.height);
  const bb = i.width * s; const hh = i.height * s;
  c.drawImage(i, x + (b - bb) / 2, y + (h - hh) * 0.12, bb, hh);
  return true;
}
