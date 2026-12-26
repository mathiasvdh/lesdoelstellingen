// De borden waaruit een speler kan kiezen: namen, rijkleuren en hoe een lege plaats eruitziet.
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
export const STANDAARDBORD = 0;

export const BORDSTIJL = {
  1: {
    nr: 1, naam: BORDNAAM[1],
    // Een vel kalkpapier over de tekening: je ziet de plek erdoor, en de tekens blijven leesbaar.
    plek(c, b, h, r, i, x) {
      c.clearRect(0, 0, b, h);
      c.fillStyle = 'rgba(253,250,241,.16)'; vak(c, 5, 5, b - 10, h - 10, 12); c.fill();
      const br = Math.max(150, x.opbrengst * 53 + 70);
      const g = c.createRadialGradient(0, 0, 10, 0, 0, 100); g.addColorStop(0, 'rgba(253,250,241,.84)'); g.addColorStop(0.55, 'rgba(253,250,241,.66)'); g.addColorStop(1, 'rgba(253,250,241,0)');
      c.save(); c.translate(b / 2, h * 0.42); c.scale(br / 100, 1.02); c.fillStyle = g; c.fillRect(-100, -100, 200, 200); c.restore();
      c.strokeStyle = PAPIER; c.lineWidth = 9; vak(c, 8, 8, b - 16, h - 16, 10); c.stroke();
      c.strokeStyle = 'rgba(74,54,46,.5)'; c.lineWidth = 2.5; vak(c, 14, 14, b - 28, h - 28, 7); c.stroke();
      tekens(c, b, h, r, x, { inkt: ['#1f4d57', '#83371f', '#465a1d'][r] });
    },
  },
  2: {
    nr: 2, naam: BORDNAAM[2],
    // Een rij heeft hier geen kleur. Je herkent ze aan het teken, de naam en de lijnen: staand, liggend of rond.
    kleur: { rij: ['#4b423c', '#4b423c', '#4b423c'], rijDonker: ['#3a332e', '#3a332e', '#3a332e'], rijLicht: ['#efe8d9', '#efe8d9', '#efe8d9'] },
    dicht: true, decorkleur: 0.3, lucht: 0.5,
    // Een blad uit het schetsboek, met op elk blad een andere schets.
    plek(c, b, h, r, i, x) {
      c.fillStyle = '#f3ecdd'; c.fillRect(0, 0, b, h);
      c.fillStyle = PAPIER; losseRand(c, 9, 9, b - 18, h - 18, r * 5 + i); c.fill();
      const s = this.los.schetsen; const sb = s.width / 5; const sh = s.height / 3; const m = 1.0;
      c.globalAlpha = 0.86; c.drawImage(s, i * sb, r * sh, sb, sh, (b - b * m) / 2, (h - b * m * (sh / sb)) / 2, b * m, b * m * (sh / sb)); c.globalAlpha = 1;
      const br = Math.max(96, x.opbrengst * 53 + 34);
      const g = c.createRadialGradient(0, 0, 10, 0, 0, 100); g.addColorStop(0, 'rgba(253,250,241,.86)'); g.addColorStop(0.66, 'rgba(253,250,241,.55)'); g.addColorStop(1, 'rgba(253,250,241,0)');
      c.save(); c.translate(b / 2, h * 0.42); c.scale(br / 100, 0.8); c.fillStyle = g; c.fillRect(-100, -100, 200, 200); c.restore();
      c.strokeStyle = 'rgba(92,78,70,.62)'; c.lineWidth = 3; losseRand(c, 10, 10, b - 20, h - 20, r * 5 + i); c.stroke();
      c.strokeStyle = 'rgba(92,78,70,.26)'; c.lineWidth = 2; losseRand(c, 17, 17, b - 34, h - 34, r * 3 + i + 40); c.stroke();
      tekens(c, b, h, r, x, { inkt: '#3a332e' });
    },
  },
  3: {
    nr: 3, naam: BORDNAAM[3],
    // Diepe, gedempte kleuren uit de kledij van de denkers. De gronden van de portretten zijn allemaal licht, dus een denker steekt af.
    kleur: { rij: ['#525d74', '#7b6a60', '#69683f'], rijDonker: ['#3c465b', '#5b4b43', '#4d4c2c'], rijLicht: ['#cfd5de', '#ddd3ca', '#dddcc0'] },
    vorm: true,
    // Elke lege plaats is een voorwerp van papier: een open boek, een vel of een tekstballon.
    plek(c, b, h, r, i, x) {
      c.clearRect(0, 0, b, h);
      c.drawImage(this.los[['boek', 'blad', 'ballon'][r]], 0, 0, b, h);
      tekens(c, b, h, r, x, { inkt: ['#3c465b', '#5b4b43', '#4d4c2c'][r], kx: [42, 118, 42][r], ky: [36, 34, 30][r], yr: [h - 88, h - 85, h - 96][r], y: [0.44, 0.44, 0.39][r] });
    },
  },
};
