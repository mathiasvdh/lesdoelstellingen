// Texturen voor plaquettes, kaarten en stenen, getekend op canvas met dezelfde tekens als de HTML-laag.
import * as THREE from 'three';
import { canvasBeeld } from '../ui/beelden.js';
import { tekenIcoon } from '../ui/iconen.js';
import { KLEUR } from './maten.js';
import { IDEETEKEN, TRADTEKEN, krachtPicto } from '../data/tekst.js';
import { korteNaam } from '../data/namen.js';

const LET = '"Vollkorn", Georgia, serif';
const TXT = '"Atkinson Hyperlegible Next", "Segoe UI", sans-serif';
const IDEEKLEUR = Object.fromEntries(IDEETEKEN.map((t, i) => [t, i]));

export function textuur(b, h, teken) {
  const c = document.createElement('canvas');
  c.width = b; c.height = h;
  teken(c.getContext('2d'), b, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function rond(c, x, y, b, h, r) { c.beginPath(); c.roundRect(x, y, b, h, r); }

// Patroon per traditie: kringen, raster, tegenover elkaar, zuilen, ruiten.
export function patroon(c, trad, x, y, b, h, kleur, lijn = 5) {
  c.save();
  c.beginPath(); c.rect(x, y, b, h); c.clip();
  c.strokeStyle = kleur; c.fillStyle = kleur; c.lineWidth = lijn;
  if (trad === 0) for (let r = 26; r < b + h; r += 26) { c.beginPath(); c.arc(x + b / 2, y + h * 0.52, r, 0, 7); c.stroke(); }
  else if (trad === 1) for (let i = x + 13; i < x + b; i += 26) for (let j = y + 13; j < y + h; j += 26) { c.beginPath(); c.arc(i, j, lijn, 0, 7); c.fill(); }
  else if (trad === 2) for (let i = -h; i < b + h; i += 30) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i + h / 2, y + h / 2); c.lineTo(x + i, y + h); c.stroke(); }
  else if (trad === 3) for (let i = x + 12; i < x + b; i += 26) c.fillRect(i, y, lijn * 1.6, h);
  else for (let i = -h; i < b + h; i += 30) { c.beginPath(); c.moveTo(x + i, y); c.lineTo(x + i + h, y + h); c.moveTo(x + i + h, y); c.lineTo(x + i, y + h); c.stroke(); }
  c.restore();
}

function pasTekst(c, t, max, van, tot, gewicht, font) {
  let g = van;
  for (; g > tot; g -= 1) { c.font = `${gewicht} ${g}px ${font}`; if (c.measureText(t).width <= max) break; }
  c.font = `${gewicht} ${g}px ${font}`;
  return g;
}
function regels(c, t, max) {
  const w = t.split(/(?<=-)|\s/);
  const uit = [];
  let r = '';
  for (const x of w) {
    const n = r ? `${r}${r.endsWith('-') ? '' : ' '}${x}` : x;
    if (r && c.measureText(n).width > max) { uit.push(r); r = x; } else r = n;
  }
  uit.push(r);
  return uit;
}

export function tekenPunten(c, x, y, b, vp, { vul = '#fffdf4', inkt = KLEUR.inkt } = {}) {
  tekenIcoon(c, 'punt', x + b * 0.03, y + b * 0.05, b * 1.02, 'rgba(0,0,0,.28)');
  tekenIcoon(c, 'punt', x, y, b, vul);
  c.fillStyle = inkt; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `800 ${b * 0.5}px ${LET}`;
  c.fillText(String(vp), x, y + b * 0.03);
}

export function tekenIdee(c, t, x, y, b) {
  const i = IDEEKLEUR[t];
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.arc(x + b * 0.03, y + b * 0.05, b / 2, 0, 7); c.fill();
  c.fillStyle = i === undefined ? '#22333b' : KLEUR.idee[i]; c.beginPath(); c.arc(x, y, b / 2, 0, 7); c.fill();
  tekenIcoon(c, t, x, y, b * 0.68, i === undefined ? '#fff' : KLEUR.ideeInkt[i]);
}

// Tekent de beeldtaal van een kracht vanaf x, verticaal gecentreerd op y. Geeft de breedte terug.
export function tekenPicto(c, delen, x, y, g, inkt, proef = false) {
  let px = x;
  for (const d of delen) {
    if (typeof d === 'string') {
      c.font = `700 ${d.length > 2 ? g * 0.62 : g * 0.86}px ${TXT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
      if (!proef) { c.fillStyle = inkt; c.fillText(d, px, y + g * 0.03); }
      px += c.measureText(d).width + g * 0.2;
    } else {
      if (!proef) {
        if (d.k in IDEEKLEUR || d.k === 'idee') tekenIdee(c, d.k, px + g / 2, y, g * 0.98);
        else tekenIcoon(c, d.k, px + g / 2, y, g * 0.92, inkt);
      }
      px += g * 1.12;
    }
  }
  return px - x;
}

// Plaquette van een denker op het bord. beeld: functie(c, x, y, b, h) die portret of embleem tekent.
export const PLAAT_PX = [540, 355];
export function tekenPlaat(c, b, h, k, beeld) {
  const kl = KLEUR.trad[k.trad];
  c.fillStyle = '#fffdf6'; c.fillRect(0, 0, b, h);
  const r = 9;
  c.fillStyle = kl; c.fillRect(r, r, b - 2 * r, h - 2 * r);
  const pb = 214; const ph = h - 2 * r - 78;
  c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(r, r, pb, ph);
  patroon(c, k.trad, r, r, pb, ph, 'rgba(255,255,255,.17)');
  c.save(); c.beginPath(); c.rect(r, r, pb, ph); c.clip();
  if (beeld) beeld(c, r, r, pb, ph);
  c.restore();
  // Naam
  const nx = r + pb + 18; const nb = b - nx - r - 12;
  c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  const naam = korteNaam(k.naam);
  const woorden = naam.split(/(?<=-)|\s/);
  const langst = woorden.reduce((a, x) => (x.length > a.length ? x : a), '');
  const g = pasTekst(c, langst, nb, 58, 25, 700, LET);
  const rg = regels(c, naam, nb);
  const y0 = r + 92 + (rg.length === 1 ? 62 : 44);
  rg.slice(0, 3).forEach((t, i) => c.fillText(t, nx, y0 + i * g * 0.98));
  // Punten rechtsboven, capaciteit ernaast als boekjes
  tekenPunten(c, b - r - 50, r + 52, 88, k.vp);
  for (let i = 0; i < k.cap; i++) tekenIcoon(c, 'boek', nx + 14 + i * 27, r + 44, 28, 'rgba(255,255,255,.92)');
  // Krachtband
  const kr = k.kracht;
  const ky = h - r - 78;
  c.fillStyle = kr ? KLEUR.kracht[kr.kl] : '#d9d4c5'; c.fillRect(r, ky, b - 2 * r, 78);
  if (kr) {
    const inkt = KLEUR.krachtInkt[kr.kl];
    c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(r, ky, 78, 78);
    tekenIcoon(c, kr.kl, r + 39, ky + 39, 52, inkt);
    const p = krachtPicto(kr);
    let gg = 50;
    const max = b - 2 * r - 78 - 24;
    while (gg > 24 && tekenPicto(c, p, 0, 0, gg, inkt, true) > max) gg -= 2;
    const w = tekenPicto(c, p, 0, 0, gg, inkt, true);
    tekenPicto(c, p, r + 78 + 12 + Math.max(0, (max - w) / 2), ky + 40, gg, inkt);
  }
}

// Lege plaats in een rij: kost in boeken en opbrengst van de rij op deze plek.
export function tekenPlek(c, b, h, r, i, { opbrengst, ruil, kost }) {
  c.fillStyle = KLEUR.rijLicht[r]; c.fillRect(0, 0, b, h);
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 6; c.setLineDash([22, 14]);
  c.strokeRect(14, 14, b - 28, h - 28); c.setLineDash([]);
  const inkt = KLEUR.rijDonker[r];
  const wat = ['steen', 'boek', 'kaart'][r];
  const g = 96;
  const br = opbrengst * (g + 10) - 10;
  for (let j = 0; j < opbrengst; j++) tekenIcoon(c, wat, b / 2 - br / 2 + g / 2 + j * (g + 10), h * 0.42, g, inkt);
  if (ruil) {
    const [van, naar] = [['kaart', 'steen'], ['idee', 'boek'], ['boek', 'kaart']][r];
    c.fillStyle = inkt; rond(c, b / 2 - 118, h - 118, 236, 66, 33); c.fill();
    c.fillStyle = '#fff'; c.font = `700 40px ${TXT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    tekenIcoon(c, van, b / 2 - 70, h - 85, 44, '#fff'); c.fillText('\u2192', b / 2, h - 86); tekenIcoon(c, naar, b / 2 + 70, h - 85, 44, '#fff');
  }
  if (kost) {
    c.fillStyle = 'rgba(255,255,255,.9)'; rond(c, 30, 28, 34 + kost * 40, 54, 14); c.fill();
    c.fillStyle = '#8a2f22'; c.font = `700 38px ${TXT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('\u2212', 38, 54);
    for (let j = 0; j < kost; j++) tekenIcoon(c, 'boek', 78 + j * 38, 55, 38, '#8a2f22');
  }
}

// Zijde van een steen.
export function tekenZijde(c, b, t) {
  c.fillStyle = t === 5 ? '#fff' : KLEUR.idee[t]; c.fillRect(0, 0, b, b);
  if (t === 5) {
    // De Wilde Idee: vijf kleuren rond een ster.
    for (let i = 0; i < 5; i++) {
      c.fillStyle = i === 4 ? '#cdd6da' : KLEUR.idee[i];
      c.beginPath(); c.moveTo(b / 2, b / 2); c.arc(b / 2, b / 2, b, -Math.PI / 2 + (i * 2 * Math.PI) / 5, -Math.PI / 2 + ((i + 1) * 2 * Math.PI) / 5); c.fill();
    }
    tekenIcoon(c, 'idee', b / 2, b / 2, b * 0.72, '#fff');
  } else tekenIcoon(c, IDEETEKEN[t], b / 2, b / 2, b * 0.7, KLEUR.ideeInkt[t]);
}

// Kleine staande kaart voor de open kaarten in de wereld.
export function tekenKaart(c, b, h, k, beeld) {
  c.fillStyle = '#fffdf6'; rond(c, 0, 0, b, h, 18); c.fill();
  const kl = KLEUR.trad[k.trad];
  const r = 12; const bh = h * 0.52;
  c.fillStyle = kl; c.fillRect(r, r, b - 2 * r, bh);
  patroon(c, k.trad, r, r, b - 2 * r, bh, 'rgba(255,255,255,.17)');
  c.save(); c.beginPath(); c.rect(r, r, b - 2 * r, bh); c.clip();
  if (beeld) beeld(c, r, r, b - 2 * r, bh);
  c.restore();
  // Kosten linksboven onder elkaar
  const kosten = [];
  k.kost.forEach((n, i) => { for (let j = 0; j < n; j++) kosten.push(IDEETEKEN[i]); });
  for (let j = 0; j < k.wild; j++) kosten.push('idee');
  kosten.forEach((t, i) => tekenIdee(c, t, r + 34, r + 36 + i * 58, 52));
  tekenPunten(c, b - r - 42, r + 44, 78, k.vp);
  c.fillStyle = KLEUR.inkt; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const naam = korteNaam(k.naam);
  const g = pasTekst(c, naam, b - 2 * r - 12, 48, 26, 700, LET);
  c.fillText(naam, b / 2, r + bh + 14 + g * 0.72);
  const rg = b * 0.17;
  k.rijen.forEach((q, i) => {
    const x = b / 2 + (i - (k.rijen.length - 1) / 2) * (rg + 14);
    c.fillStyle = KLEUR.rij[q]; rond(c, x - rg / 2, h - r - rg - 12 - 44, rg, rg, 10); c.fill();
    tekenIcoon(c, `r${q}`, x, h - r - rg / 2 - 12 - 44, rg * 0.72, '#fff');
  });
  c.fillStyle = k.kracht ? KLEUR.kracht[k.kracht.kl] : '#d9d4c5'; c.fillRect(r, h - r - 40, b - 2 * r, 40);
}

export function tekenRug(c, b, h, later) {
  c.fillStyle = '#fffdf6'; rond(c, 0, 0, b, h, 18); c.fill();
  const prent = canvasBeeld('rug', null, later);
  if (prent) {
    c.save(); rond(c, 10, 10, b - 20, h - 20, 9); c.clip(); c.drawImage(prent, 10, 10, b - 20, h - 20); c.restore();
    c.fillStyle = '#1e1a21'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${b * 0.112}px ${LET}`; c.fillText('De Academie', b / 2, h * 0.845);
    return;
  }
  c.fillStyle = '#17434d'; rond(c, 12, 12, b - 24, h - 24, 10); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 4; rond(c, 26, 26, b - 52, h - 52, 6); c.stroke();
  tekenIcoon(c, 'tempel', b / 2, h * 0.44, b * 0.52, '#f1d9a0');
  c.fillStyle = '#f1d9a0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${b * 0.11}px ${LET}`;
  c.fillText('De Academie', b / 2, h * 0.76);
}
export { TRADTEKEN };
