// De borden waaruit een speler kan kiezen: hun namen en hoe een lege plaats eruitziet. De kleur van een rij blijft op elk bord
// dezelfde, want ze staat ook op de kaarten, in de Denkersgids en in de uitleg.
import { tekenIcoon } from '../ui/iconen.js';

const TXT = '"Atkinson Hyperlegible Next", "Segoe UI", sans-serif';
const PAPIER = '#fdfaf1';
const WAT = ['steen', 'boek', 'kaart'];
const RUILT = [['kaart', 'steen'], ['idee', 'boek'], ['boek', 'kaart']];
const vak = (c, x, y, b, h, r) => { c.beginPath(); c.roundRect(x, y, b, h, r); };

// Wat elke lege plaats zegt: de opbrengst in het midden, het ruilen eronder en de kost in boeken linksboven.
function tekens(c, b, h, r, { opbrengst, ruil, kost }, { inkt, y = 0.42, yr = h - 85, x = b / 2, g = 96, kx = 30, ky = 28, pil = inkt }) {
  const br = opbrengst * (g + 10) - 10;
  for (let j = 0; j < opbrengst; j++) tekenIcoon(c, WAT[r], x - br / 2 + g / 2 + j * (g + 10), h * y, g, inkt);
  if (ruil) {
    c.fillStyle = pil; vak(c, x - 118, yr - 33, 236, 66, 33); c.fill();
    c.fillStyle = '#fff'; c.font = `700 40px ${TXT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    tekenIcoon(c, RUILT[r][0], x - 70, yr, 44, '#fff'); c.fillText('\u2192', x, yr - 1); tekenIcoon(c, RUILT[r][1], x + 70, yr, 44, '#fff');
  }
  if (kost) {
    c.fillStyle = 'rgba(255,253,247,.94)'; vak(c, kx, ky, 34 + kost * 40, 54, 14); c.fill();
    c.fillStyle = '#8a2f22'; c.font = `700 38px ${TXT}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('\u2212', kx + 8, ky + 26);
    for (let j = 0; j < kost; j++) tekenIcoon(c, 'boek', kx + 48 + j * 38, ky + 27, 38, '#8a2f22');
  }
}

// Een vak met een rand die een beetje uit de losse hand getekend is.
function losseRand(c, x, y, b, h, zaad) {
  const w = (a) => Math.sin(a * 12.9898 + zaad * 78.233) * 1.6;
  c.beginPath(); c.moveTo(x + w(1), y + w(2));
  for (const [i, px, py] of [[3, x + b * 0.5, y], [4, x + b, y], [5, x + b, y + h * 0.5], [6, x + b, y + h], [7, x + b * 0.5, y + h], [8, x, y + h], [9, x, y + h * 0.5]]) c.lineTo(px + w(i), py + w(i + 10));
  c.closePath();
}

export const BORDNAAM = ['Effen', 'Drie plekken', 'Schetsboek', 'Stof en papier'];
// Het bord voor wie zelf niets koos: 0, 1, 2 of 3.
export const STANDAARDBORD = 2;

export const BORDSTIJL = {
  1: {
    nr: 1, naam: BORDNAAM[1],
    // Een vel kalkpapier voor de tekening: je ziet de plek er nog net door, en de denkers blijven het eerste wat je ziet.
    glas: true,
    plek(c, b, h, r, i, x) {
      c.clearRect(0, 0, b, h);
      c.fillStyle = 'rgba(253,250,241,.66)'; losseRand(c, 8, 8, b - 16, h - 16, r * 5 + i); c.fill();
      c.strokeStyle = 'rgba(84,62,50,.72)'; c.lineWidth = 6; losseRand(c, 8, 8, b - 16, h - 16, r * 5 + i); c.stroke();
      c.strokeStyle = 'rgba(253,250,241,.9)'; c.lineWidth = 5; losseRand(c, 15, 15, b - 30, h - 30, r * 5 + i); c.stroke();
      tekens(c, b, h, r, x, { inkt: ['#1a4450', '#732b16', '#3a4a17'][r] });
    },
  },
  2: {
    nr: 2, naam: BORDNAAM[2],
    // De lijnen verschillen per rij: staand, liggend of rond. Het decor, de lucht en de tafel zijn hier grijzer.
    dicht: true, decorkleur: 0.3, grijs: 0.5,
    // Een blad uit het schetsboek, met in de hoek van elk blad een andere schets.
    plek(c, b, h, r, i, x) {
      c.fillStyle = '#f3ecdd'; c.fillRect(0, 0, b, h);
      c.fillStyle = PAPIER; losseRand(c, 9, 9, b - 18, h - 18, r * 5 + i); c.fill();
      // Naast een ruilbalk is er enkel plaats voor een smalle schets: die staat dan meer naar rechts.
      const s = this.los.schetsen; const sb = s.width / 5; const sh = s.height / 3;
      c.globalAlpha = 0.9; c.drawImage(s, i * sb, r * sh, sb, sh, (i % 2 ? 463 : 424) - 124.5, 190, 249, 164); c.globalAlpha = 1;
      c.strokeStyle = 'rgba(92,78,70,.62)'; c.lineWidth = 3; losseRand(c, 10, 10, b - 20, h - 20, r * 5 + i); c.stroke();
      c.strokeStyle = 'rgba(92,78,70,.26)'; c.lineWidth = 2; losseRand(c, 17, 17, b - 34, h - 34, r * 3 + i + 40); c.stroke();
      tekens(c, b, h, r, x, { inkt: '#3a332e' });
    },
  },
  3: {
    nr: 3, naam: BORDNAAM[3],
    // Diepe, gedempte kleuren uit de kledij van de denkers. De gronden van de portretten zijn allemaal licht, dus een denker steekt af.
    vorm: true,
    // Elke lege plaats is een voorwerp van papier: een open boek, een vel of een tekstballon.
    plek(c, b, h, r, i, x) {
      c.clearRect(0, 0, b, h);
      c.drawImage(this.los[['boek', 'blad', 'ballon'][r]], 0, 0, b, h);
      // Een zweem van het kleed, zodat de lege plaatsen minder licht zijn dan de denkers.
      c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.42; c.fillStyle = ['#a9b4c3', '#bfae9d', '#b9b78f'][r]; c.fillRect(0, 0, b, h); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      tekens(c, b, h, r, x, { inkt: ['#303a4e', '#483a33', '#36361c'][r], kx: [42, 118, 42][r], ky: [36, 34, 30][r], yr: [h - 88, h - 85, h - 96][r], y: [0.44, 0.44, 0.39][r] });
    },
  },
};
