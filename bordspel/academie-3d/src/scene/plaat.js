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

function pasTekst(c, t, max, van, tot, gewicht, font) {
  let g = van;
  for (; g > tot; g -= 1) { c.font = `${gewicht} ${g}px ${font}`; if (c.measureText(t).width <= max) break; }
  c.font = `${gewicht} ${g}px ${font}`;
  return g;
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

// Band met de naam in de kleur van de traditie, met rechts het teken ervan.
function tekenNaam(c, k, x, y, b, h, max) {
  c.fillStyle = KLEUR.trad[k.trad]; c.fillRect(x, y, b, h);
  const g = h * 0.56; tekenIcoon(c, `t${TRADTEKEN[k.trad]}`, x + b - h * 0.5, y + h / 2, g, 'rgba(255,255,255,.95)');
  const naam = korteNaam(k); const ruim = b - h * 1.12;
  const f = pasTekst(c, naam, ruim, max, 18, 700, LET);
  c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillText(naam, x + h * 0.24, y + h / 2 + f * 0.33);
}
// Beeldtaal van de kracht, zo groot als het vak toelaat.
function tekenKracht(c, k, x, y, b, h, kop) {
  const kr = k.kracht;
  c.fillStyle = kr ? KLEUR.kracht[kr.kl] : '#d9d4c5'; c.fillRect(x, y, b, h);
  if (!kr) return;
  const inkt = KLEUR.krachtInkt[kr.kl]; const l = kop ? h : 0;
  if (kop) { c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x, y, h, h); tekenIcoon(c, kr.kl, x + h / 2, y + h / 2, h * 0.68, inkt); }
  const p = krachtPicto(kr); let g = h * 0.66; const max = b - l - h * 0.32;
  while (g > h * 0.3 && tekenPicto(c, p, 0, 0, g, inkt, true) > max) g -= 2;
  const w = tekenPicto(c, p, 0, 0, g, inkt, true);
  tekenPicto(c, p, x + l + h * 0.16 + Math.max(0, (max - w) / 2), y + h / 2 + 1, g, inkt);
}
// De tekening van een denker in een vak, met een effen grond tot ze geladen is.
function tekenVak(c, k, x, y, b, h, beeld) {
  c.save(); c.beginPath(); c.rect(x, y, b, h); c.clip();
  c.fillStyle = KLEUR.trad[k.trad]; c.fillRect(x, y, b, h);
  if (beeld) beeld(c, x, y, b, h);
  c.restore();
}

// Plaquette van een denker op het bord, met dezelfde opbouw als de grote kaart: tekening, naam, kracht.
// beeld: functie(c, x, y, b, h) die de tekening tekent.
export const PLAAT_PX = [540, 355];
export function tekenPlaat(c, b, h, k, beeld) {
  c.fillStyle = '#fffdf6'; c.fillRect(0, 0, b, h);
  const r = 9; const bb = b - 2 * r; const kh = 70; const nh = 66; const ph = h - 2 * r - kh - nh;
  tekenVak(c, k, r, r, bb, ph, beeld);
  // Hoeveel boeken er op deze denker passen
  if (k.cap) {
    const w = 20 + k.cap * 27; c.fillStyle = 'rgba(251,250,245,.94)'; rond(c, r + 12, r + 12, w, 40, 12); c.fill();
    for (let i = 0; i < k.cap; i++) tekenIcoon(c, 'boek', r + 12 + 23.5 + i * 27, r + 32, 27, '#8a5a33');
  }
  tekenPunten(c, b - r - 50, r + 50, 88, k.vp);
  tekenNaam(c, k, r, r + ph, bb, nh, 52);
  tekenKracht(c, k, r, r + ph + nh, bb, kh, true);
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

// Kleine staande kaart voor de open kaarten in de wereld, met dezelfde opbouw als een kaart in de hand.
export function tekenKaart(c, b, h, k, beeld) {
  c.fillStyle = '#fffdf6'; rond(c, 0, 0, b, h, 18); c.fill();
  const r = 12; const bb = b - 2 * r; const ph = h * 0.485; const nh = 56; const kh = 56; const sh = h - 2 * r - ph - nh - kh;
  tekenVak(c, k, r, r, bb, ph, beeld);
  // Kosten linksboven onder elkaar
  const kosten = [];
  k.kost.forEach((n, i) => { for (let j = 0; j < n; j++) kosten.push(IDEETEKEN[i]); });
  for (let j = 0; j < k.wild; j++) kosten.push('idee');
  if (kosten.length) { c.fillStyle = 'rgba(251,250,245,.94)'; rond(c, r + 6, r + 6, 58, 6 + kosten.length * 54, 29); c.fill(); }
  kosten.forEach((t, i) => tekenIdee(c, t, r + 35, r + 36 + i * 54, 50));
  tekenPunten(c, b - r - 42, r + 44, 78, k.vp);
  tekenNaam(c, k, r, r + ph, bb, nh, 42);
  // Rijen en boeken
  const y = r + ph + nh; const rechts = b - r - 12 - sh * 0.66;
  // Drie rijtekens worden wat smaller, zodat het aantal boeken ernaast past.
  c.font = `700 ${sh * 0.62}px ${TXT}`; const vrij = rechts - c.measureText(String(k.cap)).width - r - 20;
  const g = Math.min(sh * 0.72, (vrij - 7 * (k.rijen.length - 1)) / k.rijen.length);
  c.fillStyle = '#ece6d6'; c.fillRect(r, y, bb, sh);
  k.rijen.forEach((q, i) => {
    const x = r + 10 + i * (g + 7);
    c.fillStyle = KLEUR.rij[q]; rond(c, x, y + (sh - g) / 2, g, g, 9); c.fill();
    tekenIcoon(c, `r${q}`, x + g / 2, y + sh / 2, g * 0.74, '#fff');
  });
  c.fillStyle = KLEUR.inkt; c.textAlign = 'right'; c.textBaseline = 'middle'; c.font = `700 ${sh * 0.62}px ${TXT}`;
  c.fillText(String(k.cap), rechts, y + sh / 2 + 2); tekenIcoon(c, 'boek', b - r - 10 - sh * 0.3, y + sh / 2, sh * 0.6, '#8a5a33');
  tekenKracht(c, k, r, y + sh, bb, kh, false);
}

export function tekenRug(c, b, h, later) {
  c.fillStyle = '#fffdf6'; rond(c, 0, 0, b, h, 18); c.fill();
  const prent = canvasBeeld('rug', later);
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
