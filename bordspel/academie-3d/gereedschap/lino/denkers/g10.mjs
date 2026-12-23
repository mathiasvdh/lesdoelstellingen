// Tweede helft 20e eeuw: Frankfurt, Parijs, Oxford en Amerika
import { INKT, PAPIER, Pad, STD, V, ell, glad, hoofd, kap, klem, lint, mix, poly, smax, vlak } from '../kit.mjs';
import { draai } from '../haar.mjs';
import { MOTIEF } from '../motief.mjs';

const { PI, abs, atan2, cos, exp, hypot, max, sin } = Math;

// ---- eigen bouwstenen van deze groep ----------------------------------------------------------
/**
 * Haar dat vanaf de haarlijn geleidelijk dikker wordt, met een haarlijn die links en rechts mag verschillen. Zo oogt het niet als een muts.
 *  voor   [[hoek, y], ...] de haarlijn tussen -56 (links in beeld) en 56; opzij komt een vaste lijn rond het oor, of met lang: over het oor
 *  zij, hoog, achter  dikte opzij, bovenop en achteraan; aanzet: afstand waarover het haar op dikte komt; bult: [[x, y, z, straal, dikte], ...]
 *  kam    'achter' (naar achteren gekamd) of 'opzij' (vanaf een scheiding op x0); n: aantal lokken, golf: onregelmaat, tand: happen uit de haarlijn
 */
const dos = ({ voor, lang = 0, zij = .07, hoog = .11, achter = .10, aanzet = .20, kam = 'achter', x0 = 0, n = 13, amp = .014, tand = .025, golf = .3, bult = [], krul = null, ...rest } = {}) => (L, P) => {
  const p = { ...STD, ...P }; const F = hoofd({ ...p, oor: 0 }); const Z = lang ? [[62, .06], [74, -.12 - lang * .5], [90, -.16 - lang], [112, -.28 - lang], [142, -.52 - lang * .3], [180, -.64]] : [[62, .10], [72, -.10], [82, -.18], [89, -.02], [97, .10], [110, .04], [124, -.28], [142, -.52], [180, -.64]];
  const lijn = [...Z.map(([a, y]) => [-a, y]).reverse(), ...voor, ...Z];
  const g = (a) => { let i = 1; while (i < lijn.length - 1 && a > lijn[i][0]) i++; const [b, u] = lijn[i - 1]; const [c, v] = lijn[i]; const t = klem((a - b) / (c - b), 0, 1); return u + (v - u) * t * t * (3 - 2 * t); };
  // lokken en kamrichting liggen in dezelfde vlakken: naar achteren rond een as van voor naar achter, opzij rond een as van oor tot oor
  const kruin = (x) => abs(x - x0); const lok = kam === 'achter' ? (x, y, z) => n * atan2(x - x0, y + .35) + golf * sin(4 * z + 2 * x) : (x, y, z) => 3 * n * (atan2(z + .15, y + .35) + .12 * kruin(x)) + golf * sin(4 * x + 2 * z);
  const v = kam === 'achter' ? (x, y, z) => { const k = .15 + 1.2 * glad(.2, -.7, z); return [-(x - x0) * k, -(y + .35) * k, -1]; } : (x, y, z) => { const k = .15 + 1.7 * max(0, kruin(x) - .12); return [x < x0 ? -1 : 1, -(y + .35) * k, -(z + .15) * k]; };
  const f = (x, y, z) => {
    const e = ell(x, y, z, 0, .30, -.08, 1.0, 1.10, 1.15); if (e > .3) return e;
    const c = cos(lok(x, y, z)); const h = y - g(atan2(x, z) * 180 / PI) - tand * c;
    let t = mix(mix(zij, achter, glad(.1, -.5, z)), hoog, glad(.35, .95, y)) + amp * c; for (const [u, q, w, r, d] of bult) t += d * exp(-((x - u) ** 2 + (y - q) ** 2 + (z - w) ** 2) / (r * r));
    if (kam === 'opzij') t -= .045 * exp(-(((x - x0) / .035) ** 2)) * glad(.50, .72, y) * glad(-.6, -.1, z);
    return (F(x, y, z) - (h > 0 ? -.012 + (t + .012) * glad(0, aanzet, h) : -.012 + h * .4)) * .8;
  };
  return [{ f, veld: krul ? draai(v, krul.sterkte, krul.freq) : v, soort: 'haar', tint: 'wit', rafel: rest.tint ? {} : false, lang: [24, 80], ...rest }];
};
/** Vilthoed met een deuk over de lengte en een golvende rand die vooraan zakt */
const vilthoed = ({ y0 = .48, hoog = .66, wijd = .44, tint = 'donker', band = 'kleur' } = {}) => (L, P) => {
  const p = { schedelB: .665, schedelZ: .80, ...P }; const B = p.schedelB + .06; const Z = p.schedelZ + .04; const m = (x, z) => y0 + .20 * (x / (B + wijd)) ** 2 - .06 * klem((z + .1) / (Z + wijd), 0, 1) ** 2;
  return [{ f: (x, y, z) => max(abs(y - m(x, z)) - .028, (hypot(x / (B + wijd), (z + .1) / (Z + wijd * .8)) - 1) * .8) * .8, veld: (x, y, z) => [z + .1, 0, -x], tint, afstand: 6, lang: [20, 80], soort: 'hoed' },
    { f: (x, y, z) => { const t = klem((y - y0) / hoog, 0, 1); const q = 1 - .24 * t; const r = hypot(x / (B * q), (z + .1) / (Z * q)) - 1; let e = smax(r * .7, max(y - y0 - hoog + .10 * z, y0 - .08 - y), .14); e = smax(e, -kap(x, y, z, 0, y0 + hoog + .10, -1.2, 0, y0 + hoog - .06, 1.0, .17, .17), .10); return smax(e, -ell(abs(x), y, z, B * .88, y0 + hoog * .98, Z * .66, .20, .30, .36), .14) * .85; }, veld: (x, y, z) => [z + .1, .15 * x, -x], tint, afstand: 6, lang: [16, 60], soort: 'hoed' },
    { f: (x, y, z) => { const r = hypot(x / (B * .985), (z + .1) / (Z * .985)); return max(abs((r - 1) * .7) - .016, abs(y - m(x, z) - .11) - .075); }, veld: (x, y, z) => [z + .1, 0, -x], tint: band, afstand: 7, soort: 'hoed' }];
};
/** Trolleyprobleem: het spoor splitst zich achter het hoofd, links komt de tram, rechts staat iemand */
const trolley = (S) => {
  const x0 = 200; const uit = []; const Z = new Pad(); const W = new Pad();
  const baan = (s) => [[0, 500], [s * 40, 345], [s * 105, 262], [s * 119, 170], [s * 112, 60], [s * 110, -20]].map(([x, y]) => [x0 + x, y]);
  for (const s of [-1, 1]) {
    const p = baan(s); for (const d of [-13, 13]) lint(p.map(([x, y]) => [x + d, y, 5]), Z);
    for (let y = 8; y < 300; y += 17) { let j = p.length - 2; while (j > 0 && p[j][1] < y) j--; const t = (y - p[j][1]) / (p[j + 1][1] - p[j][1]); const x = mix(p[j][0], p[j + 1][0], t); poly([[x - 22, y - 2.8], [x + 22, y - 2.8], [x + 22, y + 2.8], [x - 22, y + 2.8]], W); }
  }
  uit.push(V(PAPIER, W), V(INKT, Z));
  return uit.join('') + tram(S, 89, 66, 37);
};
/** Tram van voren */
const tram = (S, x, y, r) => {
  const q = (p) => p.map(([u, v, w]) => [x + u * r, y + v * r, w]); const rh = (u0, v0, u1, v1, b = .16) => q([[u0 + b, v0], [u1 - b, v0], [u1, v0 + b], [u1, v1 - b], [u1 - b, v1], [u0 + b, v1], [u0, v1 - b], [u0, v0 + b]]);
  return V(S, poly(rh(-1.04, -1.26, 1.04, 1.34, .3))) + V(INKT, poly(rh(-.90, -1.12, .90, 1.02, .26))) + V(INKT, poly(q([[-.66, 1.0], [-.34, 1.0], [-.34, 1.24], [-.66, 1.24]]))) + V(INKT, poly(q([[.34, 1.0], [.66, 1.0], [.66, 1.24], [.34, 1.24]])))
    + V(PAPIER, poly(rh(-.70, -.66, -.04, .06, .08))) + V(PAPIER, poly(rh(.04, -.66, .70, .06, .08))) + V(PAPIER, poly(rh(-.42, -.98, .42, -.78, .06))) + V(PAPIER, vlak(q([[0, .28], [.20, .48], [0, .68], [-.20, .48]]))) + V(S, poly(rh(-.76, .80, .76, .90, .03)));
};

/** Het raam van Iris Murdoch: een groot kozijn achter het hoofd, met de torenvalk in de ruit rechtsboven */
const valkenraam = (S) => {
  const I = new Pad(); const W = new Pad(); const bar = (x0, y0, x1, y1, P) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], P);
  bar(-10, -10, 60, 500, I); bar(340, -10, 410, 500, I); bar(50, -10, 350, 22, I); bar(244, 10, 256, 150, I); bar(50, 146, 350, 158, I); bar(50, 330, 350, 500, I);
  for (const [a, b, c, d] of [[54, 16, 54, 334], [346, 16, 346, 334], [54, 16, 346, 16]]) lint([[a, b, 2.6], [c, d, 2.6]], W);
  const valk = MOTIEF.vogel(S, { x: 301, y: 76, r: 39 }); return { svg: V(INKT, I) + V(PAPIER, W) + valk.svg, vrij: valk.vrij };
};
/** Dominorij: links vallen de stenen tegen elkaar, rechts staan ze nog te wachten; elke steen los van de volgende */
const dominorij = (S, { y = 299, b = 16, h = 58, vallend = [64, 92, 119], staand = [306, 327, 348] } = {}) => {
  const hoek = vallend.map(() => .16); const kier = 3;
  for (let i = vallend.length - 2; i >= 0; i--) { const q = hoek[i + 1]; const vrij = (a) => (vallend[i + 1] - b * cos(q) - vallend[i] - h * sin(a)) * cos(q) + (-b * sin(q) + h * cos(a)) * sin(q); let a = .05; while (vrij(a) > kier && a < 1.4) a += .005; hoek[i] = a; }
  const steen = (x, a, rand, P) => { const op = (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)]; poly([op(-b - rand, rand), op(rand, rand), op(rand, -h - rand), op(-b - rand, -h - rand)], P); return op; };
  const uit = [];
  [...vallend.map((x, i) => [x, hoek[i]]), ...staand.map((x) => [x, 0])].forEach(([x, a], i) => {
    const Z = new Pad(); const I = new Pad(); const W = new Pad(); steen(x, a, 2.6, Z); const op = steen(x, a, 0, I); const streep = [op(-b + 2.6, -h / 2), op(-2.6, -h / 2)]; lint(streep.map((p) => [...p, 2]), W);
    const oog = (u, v) => { const [X, Y] = op(-b / 2 + u, v); vlak(Array.from({ length: 8 }, (_, j) => [X + 2.3 * cos(j * PI / 4), Y + 2.3 * sin(j * PI / 4)]), W); };
    for (const [half, n] of [[-h * .25, 1 + i % 3], [-h * .75, 1 + (i * 2 + 1) % 3]]) { if (n % 2) oog(0, half); if (n > 1) { oog(-3.6, half - 6.5); oog(3.6, half + 6.5); } }
    uit.push(V(S, Z), V(INKT, I), V(PAPIER, W));
  });
  return uit.join('');
};
// een motief met omgekeerde inkt: papier waar zwart stond
const negatief = (m) => ({ ...m, svg: m.svg.replaceAll(INKT, '#inkt').replaceAll(PAPIER, INKT).replaceAll('#inkt', PAPIER) });

export default {
  74: { naam: 'Habermas', inkt: 'zee', kop: ['lang', 'oud', 'neusgroot', { gier: 18, knik: 1, mondB: .22, kinB: .185, kaakX: .425, halsR: .37, vleugelX: .115, oorX: .65 }], ogen: { zwaar: .35, wal: .6 }, wenkbrauw: ['borstel', { dik: .8, licht: 'wit' }], hoed: dos({ voor: [[-52, .32], [-40, .56], [-27, .74], [-16, .74], [0, .62], [20, .52], [38, .40], [52, .24]], kam: 'opzij', x0: -.26, zij: .09, hoog: .12, achter: .13, golf: .5, bult: [[.10, .85, .40, .35, .06]], licht: .8 }), haarkleur: 'wit', rimpels: { voorhoofd: 2, neuslip: 1.2, kraai: 1 }, kleed: ['pak', { jas: 'donker', das: 'open' }], motief: [['ballon', { x: 309, y: 50, r: 39 }], ['ballon', { x: 88, y: 74, r: 37, spiegel: true, kleur: 's' }], ['ballon', { x: 321, y: 176, r: 29, kleur: 's' }]] },
  75: { naam: 'Foucault', inkt: 'lavendel', kop: ['mondbreed', 'lipdun', { gier: -10, knik: 1, schedelH: .72, wang: .20, jukX: .43, kaakX: .40, kinB: .15, kinH: .125, brauw: .07, holte: .5, mondB: .275 }], mond: { krul: .05 }, bril: { vorm: 'rechthoek', b: .195, h: .125, dik: .024 }, haar: 'kaal', rimpels: { voorhoofd: 2, neuslip: 1.2, kraai: 1 }, kleed: ['coltrui', { trui: 'licht', jas: 'donker' }], grond: ['leeg'], motief: [['panopticum']] },
  76: { naam: 'Derrida', inkt: 'terracotta', huid: 'midden', kop: ['neusgroot', 'brauwzwaar', 'hoekig', { gier: 16, knik: 1, neusZ: 1.01 }], ogen: { zwaar: .4, wal: .4 }, wenkbrauw: ['zwaar', { licht: null }], hoed: dos({ voor: [[-52, .30], [-40, .56], [-24, .72], [0, .66], [24, .72], [40, .56], [52, .30]], zij: .13, hoog: .29, achter: .27, aanzet: .40, n: 20, golf: .8, amp: .022, licht: .82, krul: { sterkte: .18, freq: 4 }, bult: [[-.50, .66, -.1, .34, .05], [.50, .66, -.1, .34, .05]] }), haarkleur: 'wit', rimpels: { voorhoofd: 2, neuslip: 1.2 }, kleed: ['pak', { jas: 'donker', das: 'open', hemd: 'kleur' }], grond: ['leeg'], motief: [['woorden', { doorhalen: true }]] },
  77: { naam: 'Deleuze', inkt: 'mos', kop: ['smal', 'mager', 'oud', 'neusgroot', { gier: -18, knik: 1, neusY: -.36 }], ogen: { zwaar: .7, wal: .6 }, wenkbrauw: ['zwaar', { dik: .8 }], haar: ['halflang', { boven: [[0, .40], [60, .38], [100, .30], [180, .24]], dik: .05, hoog: 0, val: { tot: -.62, uit: .05, dik: .12, golf: 1 } }], haarkleur: 'grijs', hoed: vilthoed(), rimpels: { neuslip: 1.2, wang: 1 }, kleed: ['pak', { jas: 'donker', das: 'geen' }], kraag: ['sjaal', { tint: 'licht' }], grond: ['leeg'], motief: [['rizoom']] },
  78: { naam: 'Lyotard', inkt: 'oker', kop: ['mager', 'lang', 'oud', 'neusgroot', { gier: 20, knik: 2, holte: .9, S: 104 }], ogen: { zwaar: .5, wal: .8 }, wenkbrauw: ['gewoon', { dik: .9 }], hoed: dos({ tint: 'grijs', licht: 1.5, voor: [[-52, .30], [-40, .46], [-26, .50], [-8, .56], [8, .70], [20, .80], [34, .66], [52, .32]], kam: 'opzij', x0: .26, zij: .08, hoog: .10, golf: .9, bult: [[-.12, .80, .42, .34, .06]] }), haarkleur: 'grijs', rimpels: { voorhoofd: 3, neuslip: 1.5, wang: 1.3, kraai: 1 }, kleed: ['hemd', { hemd: 'licht', open: .20 }], grond: ['leeg'], motief: [['mozaiek']] },
  79: { naam: 'Rorty', inkt: 'staal', kop: ['vol', 'oud', 'breed', 'neusbreed', { gier: -18, knik: 2, wang: .29, S: 109 }], ogen: { zwaar: .6, wal: .7 }, wenkbrauw: ['borstel', { licht: null }], hoed: dos({ voor: [[-52, .36], [-40, .60], [-28, .76], [-10, .70], [8, .66], [22, .74], [34, .72], [46, .46], [54, .30]], kam: 'opzij', x0: .24, zij: .09, hoog: .15, achter: .12, aanzet: .24, golf: .8, licht: .82, bult: [[-.12, .88, .35, .40, .06]] }), haarkleur: 'wit', rimpels: { voorhoofd: 2, neuslip: 1.3 }, kleed: ['pak', { jas: 'donker', das: 'stropdas' }], motief: [['spiegel', { x: 315, y: 80, r: 47 }], ['masker', { x: 88, y: 66, r: 41 }]] },
  80: { naam: 'Zizek', inkt: 'rood', kop: ['breed', 'neusbreed', { gier: 14, knik: 0 }], ogen: { zwaar: .35, wal: .7 }, wenkbrauw: ['zorg', { dik: 1.1 }], hoed: dos({ tint: 'grijs', voor: [[-54, .20], [-46, .34], [-38, .36], [-30, .52], [-22, .44], [-13, .58], [-4, .50], [6, .62], [15, .66], [26, .60], [34, .46], [42, .44], [54, .16]], lang: .12, kam: 'opzij', x0: .20, zij: .13, hoog: .15, achter: .18, aanzet: .14, n: 11, golf: 1.8, amp: .028, tand: .04, krul: { sterkte: .4, freq: 4 } }), haarkleur: 'grijs', baard: ['vol', { lang: .04, breed: 1.15, punt: .1, dik: [.04, .09] }], snor: 'vol', kleed: ['trui', { trui: 'kleur' }], grond: ['schuin'], motief: [['film', { x: 322 }], ['film', { x: 78 }]] },
  86: { naam: 'Rawls', inkt: 'staal', kop: ['mager', 'lang', 'smal', 'oud', 'neusgroot', { gier: -16, knik: 1, S: 105 }], ogen: { zwaar: .2 }, bril: { vorm: 'half', b: .195, h: .155 }, hoed: dos({ tint: 'grijs', voor: [[-52, .34], [-40, .58], [-26, .68], [-8, .72], [10, .80], [24, .88], [38, .70], [52, .36]], kam: 'opzij', x0: .28, zij: .045, hoog: .06, achter: .07, golf: .5, n: 15 }), haarkleur: 'grijs', rimpels: { neuslip: 1.2, voorhoofd: 2 }, kleed: ['pak', { jas: 'grijs', das: 'stropdas' }], grond: ['leeg'], motief: [['sluier', { r: 92, y: 196 }]] },
  87: { naam: 'Nozick', inkt: 'kastanje', kop: ['hoekig', 'neusrecht', 'brauwzwaar', 'kuiltje', { gier: 18, knik: 0 }], wenkbrauw: ['zwaar', { dik: 1.1 }], mond: { krul: .03 }, hoed: dos({ tint: 'zwart', voor: [[-54, .22], [-42, .46], [-30, .62], [-20, .66], [-4, .56], [16, .50], [34, .44], [44, .34], [54, .18]], kam: 'opzij', x0: -.24, zij: .10, hoog: .19, achter: .16, aanzet: .20, golf: 1.2, amp: .02, bult: [[.10, .90, .40, .36, .07]], krul: { sterkte: .3, freq: 4 } }), haarkleur: 'zwart', kleed: ['coltrui', { trui: 'donker', jas: 'grijs' }], motief: [['burcht', { x: 320, y: 186, r: 42 }], ['sleutel', { x: 84, y: 92, r: 55 }]] },
  91: { naam: 'Iris Murdoch', inkt: 'mos', kop: ['vrouw', 'rond', 'neuswip', { gier: 14, knik: 1, wang: .275, kaakX: .43, neusZ: .955, mondB: .225, oor: 0 }], ogen: { zwaar: .5, wal: .4 }, wenkbrauw: ['recht', { dik: .7 }], hoed: dos({ tint: 'grijs', voor: [[-54, .02], [-45, .20], [-37, .22], [-30, .38], [-22, .30], [-13, .42], [-5, .32], [5, .44], [13, .34], [23, .44], [31, .28], [40, .26], [54, .02]], lang: .24, kam: 'opzij', x0: .12, zij: .13, hoog: .13, achter: .17, aanzet: .12, n: 12, golf: 1.5, amp: .024, tand: .035, krul: { sterkte: .3, freq: 5 } }), haarkleur: 'grijs', rimpels: { neuslip: 1 }, kleed: ['trui', { trui: 'donker' }], grond: ['lucht'], motief: [valkenraam] },
  92: { naam: 'Philippa Foot', inkt: 'pruim', kop: ['vrouw', 'lang', 'mager', 'neusrecht', { gier: -18, knik: 1, adams: 0, halsR: .30, juk: .125, holte: .6, kinB: .13, lipBoven: .032, lipOnder: .042, wal: .6 }], ogen: { zwaar: .35, wal: .4 }, wenkbrauw: ['boog', { dik: .8 }], hoed: dos({ voor: [[-50, .30], [-38, .52], [-22, .66], [0, .66], [22, .70], [38, .54], [50, .30]], x0: .10, zij: .08, hoog: .14, achter: .15, aanzet: .26, n: 15, golf: .8, licht: .82 }), haarkleur: 'wit', rimpels: { neuslip: 1, kraai: 1 }, kleed: ['trui', { trui: 'donker', kraagje: 'licht', vhals: .5 }], grond: ['leeg'], motief: [trolley] },
  136: { naam: 'Davidson', inkt: 'olijf', kop: ['hoekig', 'oud', 'voorhoofd', 'neushaak', { gier: 18, knik: 0, oorX: .65 }], ogen: { zwaar: .3, wal: .7 }, wenkbrauw: ['borstel', { dik: .8, licht: 'wit' }], hoed: dos({ voor: [[-52, .44], [-42, .70], [-30, .90], [-10, .82], [14, .80], [30, .88], [42, .70], [52, .44]], x0: -.12, zij: .07, hoog: .10, achter: .12, n: 20, golf: .5, licht: .82 }), haarkleur: 'wit', rimpels: { voorhoofd: 3, neuslip: 1.4, kraai: 1, wang: 1 }, kleed: ['hemd', { hemd: 'kleur', open: .18 }], grond: ['schuinop'], motief: [(S) => dominorij(S)] },
  137: { naam: 'Kuhn', inkt: 'oker', kop: ['breed', 'rond', 'voorhoofd', 'neusgroot', { gier: -14, knik: 2 }], ogen: { wal: .5 }, wenkbrauw: 'recht', bril: { vorm: 'half', b: .19, h: .145 }, hoed: dos({ tint: 'donker', voor: [[-52, .44], [-42, .72], [-30, .94], [-12, .90], [8, .86], [24, .92], [40, .74], [52, .44]], x0: .1, zij: .06, hoog: .05, achter: .09, n: 18, golf: .4 }), haarkleur: 'donker', rimpels: { voorhoofd: 2, neuslip: 1.2 }, kleed: ['pak', { jas: 'donker', das: 'stropdas' }], motief: [['eendkonijn', { x: 312, y: 56, r: 42 }], (S) => negatief(MOTIEF.eendkonijn(S, { x: 91, y: 82, r: 40, draai: 66 }))] },
  145: { naam: 'MacIntyre', inkt: 'terracotta', kop: ['oud', 'kort', 'neusbreed', { gier: 16, knik: 2, wang: .28, kaakX: .44 }], ogen: { zwaar: .5, wal: .6 }, wenkbrauw: ['borstel', { dik: .8, licht: 'wit' }], bril: { vorm: 'ovaal', b: .18, h: .135, dik: .024 }, haar: ['krans', { dik: .07, licht: .8 }], haarkleur: 'wit', rimpels: { voorhoofd: 3, neuslip: 1.3 }, kleed: ['trui', { trui: 'donker', kraagje: 'licht' }], motief: [['zuilen', { y: 186, r: 88, gebroken: 1, plek: [-1.28, 1.38] }]] },
};
