// Beeld van een denker: de linosnede, of het teken van de traditie als die er niet is.
// De steunkleur van de prent is de kleur van de traditie, zodat kleur overal hetzelfde betekent.
import { TRADTEKEN } from '../data/tekst.js';
import { beeldUrl, canvasBeeld, heeftBeeld } from './beelden.js';
import { el, ico } from './basis.js';

export const TRADINKT = ['#9187c0', '#639bc1', '#d2625a', '#67a077', '#dd9644'];
export const heeftPortret = (k) => heeftBeeld(k.id);
export function portret(k) {
  const u = beeldUrl(k.id, TRADINKT[k.trad]);
  return u ? el('img', { src: u, alt: '', draggable: false, loading: 'lazy', decoding: 'async' }) : el('span.embleem', {}, ico(`t${TRADTEKEN[k.trad]}`));
}

// Zet een portret al klaar, zodat het er meteen staat als de kaart op tafel komt.
export const warmPortret = (k) => { canvasBeeld(k.id, TRADINKT[k.trad]); };

// Vult het vak (x, y, b, h) met het gezicht. Een portret is 400 x 480, met de ogen rond hoogte 195.
// Op een bord is weinig plaats: daar is drie kwart van de breedte te zien, zodat het gezicht groot blijft.
const BREED = 304;
export function tekenPortret(c, k, x, y, b, h, later) {
  const i = canvasBeeld(k.id, TRADINKT[k.trad], later);
  if (!i) return false;
  const f = i.width / 400;
  const s = Math.max(b / BREED, h / 470);
  const sb = b / s; const sh = h / s;
  const sy = Math.min(480 - sh, Math.max(0, 200 - sh / 2));
  c.drawImage(i, (200 - sb / 2) * f, sy * f, sb * f, sh * f, x, y, b, h);
  return true;
}
