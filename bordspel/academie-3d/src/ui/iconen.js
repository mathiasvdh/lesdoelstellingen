// Alle tekens van het spel als pad in een vak van 512 op 512. Dezelfde paden dienen in HTML (als sprite)
// en in de 3D-texturen (als Path2D), zodat een teken er overal hetzelfde uitziet.
import { GAME_ICONS } from './iconenlijst.js';

const cirkel = (x, y, r, om = 0) => (om
  ? `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
  : `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`);
const ellips = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 1 1 ${2 * a} 0a${a} ${b} 0 1 1 ${-2 * a} 0z`;
const recht = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;
const rond = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;

function ster(n, R, r, x = 256, y = 256) {
  let d = '';
  for (let i = 0; i < 2 * n; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const q = i % 2 ? r : R;
    d += `${i ? 'L' : 'M'}${(x + q * Math.cos(a)).toFixed(1)} ${(y + q * Math.sin(a)).toFixed(1)}`;
  }
  return `${d}z`;
}
// Schulprand voor de puntenmedaille.
function schulp(n, R, x = 256, y = 256) {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = (2 * Math.PI * i) / n;
    const px = (x + R * Math.cos(a)).toFixed(1);
    const py = (y + R * Math.sin(a)).toFixed(1);
    const s = (R * Math.sin(Math.PI / n) * 1.12).toFixed(1);
    d += i ? `A${s} ${s} 0 0 1 ${px} ${py}` : `M${px} ${py}`;
  }
  return `${d}z`;
}

export const PAD = {
  ...GAME_ICONS,
  // Ideeën
  O: `M256 96C132 96 48 190 16 256c32 66 116 160 240 160s208-94 240-160C464 190 380 96 256 96zM256 142c88 0 152 62 184 114-32 52-96 114-184 114S104 308 72 256c32-52 96-114 184-114z${cirkel(256, 256, 88)}${cirkel(286, 226, 26, 1)}`,
  I: `${ellips(256, 190, 158, 174)}${ellips(256, 190, 118, 134)}M212 366h88l22 116a22 22 0 0 1-22 26h-88a22 22 0 0 1-22-26zM196 206l74-104h34l-92 130zM222 250l92-130h20l-94 134z`,
  L: `M236 8h40v44h-40z${cirkel(256, 104, 58)}${cirkel(256, 104, 22, 1)}M206 154l46 26L118 484l-34 20-2-40zM306 154l-46 26 134 304 34 20 2-40zM166 300c58 36 122 36 180 0l16 38c-68 42-144 42-212 0z`,
  M: `${cirkel(256, 256, 236)}${cirkel(256, 256, 194, 1)}${ellips(256, 256, 104, 194)}${ellips(256, 256, 66, 178)}${cirkel(256, 256, 40)}`,
  idee: ster(8, 240, 118),
  // Voorwerpen
  boek: 'M118 40h262a34 34 0 0 1 34 34v364a34 34 0 0 1-34 34H132a48 48 0 0 1-48-48V74a34 34 0 0 1 34-34zM132 404a22 22 0 0 0 0 44h252v-44zM164 118v36h180v-36zM164 182v26h124v-26z',
  kaart: `${rond(92, 28, 328, 456, 34)}${cirkel(256, 200, 66, 1)}M146 392c4-76 50-110 110-110s106 34 110 110z`,
  steen: `${rond(48, 48, 416, 416, 78)}${ster(8, 142, 70)}`,
  punt: schulp(14, 214),
  // Tradities
  tC: `${cirkel(256, 256, 236)}${cirkel(256, 256, 188, 1)}${cirkel(256, 256, 140)}${cirkel(256, 256, 94, 1)}${cirkel(256, 256, 46)}`,
  tE: [0, 1, 2].flatMap((a) => [0, 1, 2].map((b) => cirkel(92 + 164 * a, 92 + 164 * b, 58))).join(''),
  tD: 'M20 76l204 180L20 436zM492 76v360L288 256z',
  tN: `${recht(32, 40, 448, 70)}${recht(32, 402, 448, 70)}${recht(76, 134, 72, 244)}${recht(220, 134, 72, 244)}${recht(364, 134, 72, 244)}`,
  tX: 'M242 18v210H32zM270 18v210h210zM242 494V284H32zM270 494V284h210z',
  // Bediening
  ja: 'M40 270l64-68 104 98L410 82l66 64-266 288z',
  nee: 'M96 40l160 160L416 40l56 56-160 160 160 160-56 56-160-160L96 472l-56-56 160-160L40 96z',
  plus: 'M214 60h84v154h154v84H298v154h-84V298H60v-84h154z',
  min: 'M60 214h392v84H60z',
  terug: 'M210 60v104c150 6 250 96 262 268-60-92-140-136-262-138v106L30 230z',
  lamp: `${rond(196, 410, 120, 28, 14)}${rond(212, 452, 88, 28, 14)}M256 32a152 152 0 0 0-92 273c18 14 30 34 32 56l2 21h116l2-21c2-22 14-42 32-56a152 152 0 0 0-92-273zM176 178a84 84 0 0 1 80-80v34a50 50 0 0 0-46 46z`,
  vraag: 'M158 176c0-70 44-112 106-112 60 0 102 38 102 94 0 44-22 70-58 94-28 18-36 30-36 60v18h-62v-26c0-46 16-70 52-94 26-18 36-30 36-50 0-22-14-36-36-36-24 0-40 18-40 52zM210 374h64v66h-64z',
  stop: 'M128 128h256v256H128z',
  pijlL: 'M330 60l58 58-138 138 138 138-58 58L134 256z',
  pijlR: 'M182 60l-58 58 138 138-138 138 58 58 196-196z',
  mens: `${cirkel(256, 148, 104)}M56 470c4-128 88-192 200-192s196 64 200 192z`,
  mensen: `${cirkel(178, 172, 88)}M12 456c3-112 74-168 166-168s163 56 166 168z${cirkel(368, 140, 70)}M316 268c16-10 34-14 52-14c74 0 130 44 132 134h-128c-10-52-30-92-56-120z`,
  oog: 'M256 112C140 112 58 196 24 256c34 60 116 144 232 144s198-84 232-144c-34-60-116-144-232-144zm0 48a96 96 0 1 1 0 192 96 96 0 0 1 0-192zm0 48a48 48 0 1 0 0 96 48 48 0 0 0 0-96z',
  tandwiel: `${ster(8, 250, 168)}${cirkel(256, 256, 84, 1)}`,
  geluid: 'M40 188h92L256 80v352L132 324H40zM318 164c52 44 52 140 0 184l-28-36c28-30 28-82 0-112zM384 100c92 80 92 232 0 312l-28-36c66-62 66-178 0-240z',
  stil: 'M40 188h92L256 80v352L132 324H40zM320 190l34-34 54 54 54-54 34 34-54 54 54 54-34 34-54-54-54 54-34-34 54-54z',
  scherm: 'M40 40h160v56H96v104H40zM312 40h160v160h-56V96H312zM40 312h56v104h104v56H40zM416 312h56v160H312v-56h104z',
  draai: 'M40 200h400a32 32 0 0 1 32 32v200a32 32 0 0 1-32 32H72a32 32 0 0 1-32-32zM96 248v168h288V248zM408 308v48h32v-48zM150 60c96-24 190 0 250 70l34-30 6 100-100-8 34-30c-48-54-124-72-202-50z',
  lijst: 'M40 90h60v60H40zM140 96h332v48H140zM40 226h60v60H40zM140 232h332v48H140zM40 362h60v60H40zM140 368h332v48H140z',
  stem: 'M96 96h320a40 40 0 0 1 40 40v180a40 40 0 0 1-40 40H250l-110 92v-92H96a40 40 0 0 1-40-40V136a40 40 0 0 1 40-40zM128 160v36h256v-36zM128 236v36h180v-36z',
  vlag: 'M96 40h44v432H96zM160 64c60-24 110-20 160 6 44 22 84 22 128 4v200c-44 18-84 18-128-4-50-26-100-30-160-6z',
  zoek: `${cirkel(210, 210, 170)}${cirkel(210, 210, 114, 1)}M322 362l40-40 126 126-40 40z`,
  net: 'M256 20a236 236 0 1 0 0 472 236 236 0 0 0 0-472zm-24 60v84h-68c14-44 38-74 68-84zm48 0c30 10 54 40 68 84h-68zM118 132c-10 10-18 20-26 32h26zm276 0v32h26c-8-12-16-22-26-32zM70 210h78c-2 30-2 62 0 92H70a190 190 0 0 1 0-92zm126 0h36v92h-36c-2-30-2-62 0-92zm84 0h36c2 30 2 62 0 92h-36zm84 0h78a190 190 0 0 1 0 92h-78c2-30 2-62 0-92zM92 348h26v32c-10-10-18-20-26-32zm72 0h68v84c-30-10-54-40-68-84zm116 0h68c-14 44-38 74-68 84zm114 0h26c-8 12-16 22-26 32z',
};

// HTML: één sprite in de pagina, daarna <svg class="i"><use href="#i-..."></svg>
export function plaatsSprite(doc = document) {
  if (doc.getElementById('sprite')) return;
  const d = doc.createElement('div');
  d.id = 'sprite';
  d.hidden = true;
  d.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg">${Object.entries(PAD).map(([k, p]) => `<symbol id="i-${k}" viewBox="0 0 512 512"><path fill-rule="evenodd" d="${p}"/></symbol>`).join('')}</svg>`;
  doc.body.prepend(d);
}
export const icoon = (k, klas = '') => `<svg class="i ${klas}" viewBox="0 0 512 512" aria-hidden="true"><use href="#i-${String(k).replace(/\W/g, '')}"/></svg>`;

// Canvas: teken een icoon met het midden op (x, y) en breedte b.
const paden2 = new Map();
export function tekenIcoon(c, k, x, y, b, kleur) {
  let p = paden2.get(k);
  if (!p) { p = new Path2D(PAD[k]); paden2.set(k, p); }
  c.save();
  c.translate(x - b / 2, y - b / 2);
  c.scale(b / 512, b / 512);
  c.fillStyle = kleur;
  c.fill(p, 'evenodd');
  c.restore();
}
