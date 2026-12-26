// Beeld van een denker: de tekening, of het teken van de traditie als die er niet is.
import { TRADTEKEN } from '../data/tekst.js';
import { beeldUrl, canvasBeeld, gezichtX, heeftBeeld, scherpBeeld } from './beelden.js';
import { el, ico } from './basis.js';

export const heeftPortret = (k) => heeftBeeld(k.id);
// --gx zegt waar het gezicht zit. In een smal vak schuift de tekening daarmee tot het hoofd in het midden staat.
// groot: vervang de kleine tekening door de scherpe zodra die er is.
export function portret(k, { groot = false } = {}) {
  const u = beeldUrl(k.id);
  if (!u) return el('span.embleem', {}, ico(`t${TRADTEKEN[k.trad]}`));
  const i = el('img', { src: u, alt: '', draggable: false, decoding: 'async', stijl: { '--gx': gezichtX(k.id) } });
  if (groot) scherpBeeld(k.id).then((s) => { if (s) i.src = s; });
  return i;
}

// Zet een portret al klaar, zodat het er meteen staat als de kaart op tafel komt.
export const warmPortret = (k) => { canvasBeeld(k.id); };

// Vult het vak (x, y, b, h) met de tekening. Een tekening is 420 op 228. Is het vak smaller, dan schuift het gezicht
// naar het midden. Is het breder, dan valt er onderaan een strook weg: het hoofd blijft heel.
export function tekenPortret(c, k, x, y, b, h, later) {
  const i = canvasBeeld(k.id, later);
  if (!i) return false;
  const s = Math.max(b / i.width, h / i.height);
  const sb = b / s; const sh = h / s;
  const sx = Math.min(i.width - sb, Math.max(0, gezichtX(k.id) * i.width - sb / 2));
  c.imageSmoothingQuality = 'high';
  c.drawImage(i, sx, 0, sb, sh, x, y, b, h);
  return true;
}
