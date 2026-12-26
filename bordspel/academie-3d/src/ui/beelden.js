// Alle tekeningen: denkers, dieren, levenswerken, denkrichtingen, rondes, titel en kaartrug.
// Het pakket komt van gereedschap/beelden.py: eerst de lijst, daarna de beelden zelf. In het pakket zit een kleine
// versie van elke denker. Op de website haalt een grote kaart de scherpe tekening uit de map denkers.
import PAK from './beelden.bin';
import { el, ico, opSite } from './basis.js';

let lijst = {}; let data = null;
const url = new Map();

// Uitpakken bij de start. Lukt dat niet (heel oude browser), dan toont het spel tekens in plaats van tekeningen.
export async function laadBeelden() {
  try {
    data = Uint8Array.from(atob(PAK), (c) => c.charCodeAt(0));
    const n = new DataView(data.buffer).getUint32(0, true);
    lijst = JSON.parse(new TextDecoder().decode(data.subarray(4, 4 + n)));
    data = data.subarray(4 + n);
  } catch { lijst = {}; }
}
export const heeftBeeld = (sleutel) => sleutel in lijst;
export function beeldUrl(sleutel) {
  const p = lijst[sleutel];
  if (!p) return null;
  if (!url.has(sleutel)) url.set(sleutel, URL.createObjectURL(new Blob([data.subarray(p[0], p[0] + p[1])], { type: 'image/webp' })));
  return url.get(sleutel);
}
// Waar het gezicht van een denker zit, van links (0) naar rechts (1).
export const gezichtX = (id) => lijst[id]?.[4] ?? 0.5;

// De scherpe versie van een denker, naast de app op de website. Geeft niets als ze er niet is.
const scherp = new Map();
export function scherpBeeld(id) {
  const bestand = lijst[id]?.[5];
  if (!bestand || !opSite()) return Promise.resolve(null);
  if (!scherp.has(id)) scherp.set(id, new Promise((klaar) => { const i = new Image(); i.onload = () => klaar(i.src); i.onerror = () => klaar(null); i.src = bestand; }));
  return scherp.get(id);
}

// Een prent als <img>. Zonder prent geeft het null, zodat de plek leeg blijft.
export function prent(sleutel, { klas = '', alt = '' } = {}) {
  const u = beeldUrl(sleutel);
  return u ? el(`img.prent${klas ? `.${klas}` : ''}`, { src: u, alt, draggable: false, decoding: 'async' }) : null;
}
// Het dier van een speler, geschilderd in de kleur van die speler.
export const dier = (naam, kleur = 0) => prent(`dier:${naam}:${kleur}`) || ico(naam);
// Een prent als beeld voor een canvas. Is ze nog niet geladen, dan komt ze later: bij() wordt dan opgeroepen.
const beelden = new Map();
export function canvasBeeld(sleutel, bij) {
  const u = beeldUrl(sleutel);
  if (!u) return null;
  let b = beelden.get(u);
  if (b && b.klaar) return b.i;
  if (!b) {
    b = { i: new Image(), klaar: false, wacht: [] };
    beelden.set(u, b);
    b.i.onload = () => { b.klaar = true; b.wacht.splice(0).forEach((f) => f()); };
    b.i.src = u;
  }
  if (bij) b.wacht.push(bij);
  return null;
}
