// Alle linosneden: denkers, dieren, levenswerken, paradigmaverschuivingen, rondes, titel en kaartrug.
// Het pakket komt van gereedschap/beelden.mjs. Een prent is zwart, papier en een steunkleur die hier ingevuld wordt.
import PAK from './beelden.bin';
import { el, ico } from './basis.js';

let prenten = {};
const url = new Map();

// Uitpakken bij de start. Lukt dat niet (heel oude browser), dan toont het spel tekens in plaats van prenten.
export async function laadBeelden() {
  try {
    const rauw = Uint8Array.from(atob(PAK), (c) => c.charCodeAt(0));
    prenten = JSON.parse(await new Response(new Blob([rauw]).stream().pipeThrough(new DecompressionStream('deflate'))).text());
  } catch { prenten = {}; }
}
export const heeftBeeld = (sleutel) => sleutel in prenten;
export function beeldUrl(sleutel, steun = null) {
  const p = prenten[sleutel];
  if (!p) return null;
  const [maat, inhoud] = [p.slice(0, p.indexOf('|')).split(' '), p.slice(p.indexOf('|') + 1)];
  const kleur = steun || maat[2];
  const q = `${sleutel}|${kleur}`;
  if (!url.has(q)) url.set(q, URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${maat[0]}" height="${maat[1]}" viewBox="0 0 ${maat[0]} ${maat[1]}">${inhoud.replaceAll('~', kleur)}</svg>`], { type: 'image/svg+xml' })));
  return url.get(q);
}
// Een prent als <img>. Zonder prent geeft het null, zodat de plek leeg blijft.
export function prent(sleutel, { steun = null, klas = '', alt = '' } = {}) {
  const u = beeldUrl(sleutel, steun);
  return u ? el(`img.prent${klas ? `.${klas}` : ''}`, { src: u, alt, draggable: false, decoding: 'async' }) : null;
}
// Het dier van een speler, gedrukt in de kleur van die speler.
const DIERINKT = ['#e0604f', '#5b8bd6', '#d69a2c', '#4fa679', '#a878cc'];
export const dier = (naam, kleur = 0) => prent(`dier:${naam}`, { steun: DIERINKT[kleur] }) || ico(naam);
// Een prent als beeld voor een canvas. Is ze nog niet geladen, dan komt ze later: bij() wordt dan opgeroepen.
const beelden = new Map();
export function canvasBeeld(sleutel, steun, bij) {
  const u = beeldUrl(sleutel, steun);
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
