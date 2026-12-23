// Midden 20e eeuw
import { boord, stof, schuin } from '../kleding.mjs';

const { abs, atan2, cos, floor, hypot, max, min, sign, sin, PI } = Math; const HK = -1.60; const G = PI / 180;

/** Klein tekenblad voor eigen motieven: (0,0) is het midden, 1 is r beeldpunten. Kleuren: i inkt, p papier, s steunkleur */
const doek = (K, S, x, y, r, draai = 0) => {
  const c = cos(draai * G); const s = sin(draai * G); const kl = { i: K.INKT, p: K.PAPIER, s: S }; let uit = '';
  const t = ([u, v, w]) => [x + (u * c - v * s) * r, y + (u * s + v * c) * r, w];
  const b = {
    vlak: (q, p) => { uit += K.V(kl[q], K.vlak(p.map(t))); return b; },
    poly: (q, p) => { uit += K.V(kl[q], K.poly(p.map(t))); return b; },
    rond: (q, u, v, a, w = 0) => { const m = t([u, v]); uit += K.cirkel(kl[q], m[0], m[1], a * r, w * r); return b; },
    lijn: (q, p, d = .07) => { uit += K.V(kl[q], K.lint(p.map(([u, v, w]) => { const m = t([u, v]); return [m[0], m[1], (w ?? d) * r]; }))); return b; },
    snede: (q, a, z, d = .06, bocht = 0) => { const p = new K.Pad(); const m = t(a); const n = t(z); K.snee(p, m[0], m[1], n[0], n[1], d * r, bocht); uit += K.V(kl[q], p); return b; },
    toString: () => uit,
  };
  return b;
};

// ---- kleding -----------------------------------------------------------------------------------
/** Regenjas met opgezette kraag en schouderlussen */
const regenjas = (tint = 'licht') => (L, P, K) => [
  stof(L, { dik: .035, hals: [.10, .5], tint: 'licht' }), boord(L, { onder: -.05, boven: .20, dik: .045, tint: 'wit' }),
  stof(L, { omtrek: [[.015, HK + .10], [.20, HK + .30], [.42, HK + .30], [.47, HK + .02], [.33, HK - .22]], spiegel: true, dik: .085, hals: null, tint: 'licht' }),
  stof(L, { omtrek: [[-.055, HK - .10], [.055, HK - .10], [.13, HK - 1.2], [0, HK - 1.3], [-.13, HK - 1.2]], dik: .075, hals: null, tint: 'donker', veld: (x) => [x * .1, -1, 0] }),
  stof(L, { omtrek: [[-.105, HK + .11], [.105, HK + .11], [.062, HK - .11], [-.062, HK - .11]], dik: .115, hals: null, tint: 'donker' }),
  stof(L, { dik: .10, hals: [.30, .55], open: [.40, HK - .95], tint, veld: (x, y) => [sign(x || 1) * 1.2 * max(0, min(1, (y - HK + .62) / .5)) * min(1, max(0, (abs(x) - .3) / .5)) + x * .07, -1, 0], knopen: { x: .42, y: [HK - 1.02, HK - 1.30], r: .055 } }),
  stof(L, { omtrek: [[.40, HK + .22], [.70, HK + .10], [1.10, HK - .36], [.80, HK - .46], [.96, HK - .62], [.10, HK - 1.02], [.02, HK - .92], [.34, HK - .2]], spiegel: true, dik: .14, hals: null, tint, veld: (x) => [x < 0 ? .45 : -.45, -1, 0] }),
  { f: (x, y, z) => { if (y > .1 || y < -2.4) return .4; const [X, Y, Z] = L.op(x, y, z); const t = K.klem((Y - HK + .1) / .85, 0, 1); const q = hypot(X * .94, Z + .27); let d = abs(q - K.mix(.50, .78, t)) - .035; d = K.smax(d, (Y - HK - .74 + .10 * Z) * .8, .03); d = K.smax(d, (HK - .30 - Y) * .8, .03); d = K.smax(d, (.62 + .42 * t - atan2(abs(X), Z + .27)) * q * .8, .02); return d * .8; }, veld: L.veld((X) => [X * .3, 1, 0]), soort: 'stof', tint, lang: [16, 50] },
  stof(L, { omtrek: [[.88, HK + .16], [1.44, HK + .02], [1.44, HK - .16], [.92, HK - .02], [.82, HK + .07]], spiegel: true, dik: .15, hals: null, tint }),
];
// ---- haar --------------------------------------------------------------------------------------
/** Vlecht die als een kroon van oor tot oor over het hoofd ligt. vorm: het volume, lokken: de gevlochten strengen erbovenop */
const vlechtlijn = (P, a, { dik = .09, hoog = .07, z0 = .14, helling = .22 }) => { let q = .5; let w = 1.3; for (let i = 0; i < 24; i++) { const m = (q + w) / 2; const y = .2 + cos(a) * m; const z = z0 + helling * (y - .9); const e = hypot(sin(a) * m / (P.schedelB + dik), (y - .31 - hoog * .5) / (P.schedelH + hoog), (z + .10) / (P.schedelZ + dik)); if (e < 1) q = m; else w = m; } const y = .2 + cos(a) * q; return [sin(a) * q, y, z0 + helling * (y - .9)]; };
const vlecht = { vorm: (o = {}) => (L, P, K) => {
  const { dik = .09, hoog = .07, z0 = .14, helling = .22, r = .13 } = o; const Q = { ...K.STD, ...P };
  return [{ f: (x, y, z) => { if (y < -.05) return .3; const e = K.ell(x, y, z, 0, .31 + hoog * .5, -.10, Q.schedelB + dik, Q.schedelH + hoog, Q.schedelZ + dik); const a = abs(atan2(x, y - .2)); const d = hypot(e, (z - z0 - helling * (y - .9)) * .86) - r * (1 - .40 * K.glad(.7, 1.5, a)); return max(d, (.10 - y) * .7) * .85; }, veld: (x, y) => { const a = atan2(x, y - .2); return [cos(a), -sin(a), 0]; }, tint: 'donker', soort: 'haar', rafel: false }];
}, lokken: (o = {}) => (k, S, K) => {
  const { r = .13, n = 11, van = -1.32, tot = 1.32 } = o; const p = []; const m = n * 2; let uit = '';
  const op = (t, w) => { const a = van + (tot - van) * t; const c = vlechtlijn(k.P, a, o); const h = vlechtlijn(k.P, a + .02, o); const A = k.naarBeeld(...c); const B = k.naarBeeld(...h); const l = hypot(B[0] - A[0], B[1] - A[1]) || 1; const nx = (B[1] - A[1]) / l; const ny = -(B[0] - A[0]) / l; const b = r * k.S * (1 - .40 * K.glad(.7, 1.5, abs(a))); return [A[0] + nx * b * (w + .30), A[1] + ny * b * (w + .30)]; };
  for (let i = 0; i < m; i++) { const z = i % 2 ? 1 : -1; const t = (i + .2) / m; const d = 1 / m; p.push([[op(t - d * .3, -z * .15), op(t + d * .5, z * .75), op(t + d * 1.7, z * 1.02), op(t + d * 2.5, z * .55), op(t + d * 2.7, -z * .12), op(t + d * 1.2, -z * .30)].filter((_, j) => j < 6), [op(t + d * .5, z * .25), op(t + d * 1.3, z * .62), op(t + d * 2.0, z * .55)], [op(t + d * .9, z * .02), op(t + d * 1.6, z * .28), op(t + d * 2.2, z * .20)]]); }
  for (const [v, g, h] of p) { uit += K.uitgespaard(v, K.PAPIER, { kleur: K.INKT, dik: 1.5 }); const q = new K.Pad(); K.guts(g.map((a, i) => [a[0], a[1], [1, 2.6, .8][i]]), q); K.guts(h.map((a, i) => [a[0], a[1], [.8, 2, .6][i]]), q); uit += K.V(K.PAPIER, q); }
  return uit;
} };
/** Middenscheiding: een smalle lijn van de haarlijn naar de kruin */
const scheiding = ({ dik = .09, hoog = .07, van = .56, tot = .86 } = {}) => (k, S, K) => { const P = k.P; return K.V(K.PAPIER, K.lint(Array.from({ length: 7 }, (_, i) => { const t = (van + (tot - van) * i / 6) * PI / 2; const q = k.naarBeeld(0, .31 + hoog * .5 + (P.schedelH + hoog) * sin(t), -.09 + (P.schedelZ + dik) * cos(t)); return [q[0], q[1], [.8, 2.6, 3, 3, 2.6, 1.8, .5][i]]; }))); };

/** Kente over een schouder; de andere schouder blijft bloot */
const doekOverSchouder = (tint = 'kleur') => (L) => [stof(L, { afstand: 22, omtrek: [[.30, HK + .55], [.70, HK + .30], [2.4, HK + .3], [2.4, -4.2], [-1.6, -4.2], [-1.25, -2.85], [-.70, HK - .92], [-.05, HK - .42], [.22, HK + .02]], dik: .10, hals: null, achter: false, zacht: .05, plooi: schuin({ hoek: 122, n: 5.5, amp: .045, golf: .7 }), tint })];
/** Geweven banen met strepen en blokken van kentestof, getekend op kledingstuk nr */
const kente = (nr = 0) => (k, S, K) => {
  const L = K.lijfVan(k.P); const z = K.zichtveld(k, nr); const D = k.deel; const c = cos(32 * G); const s = sin(32 * G); const B = .42; const H = .38; const uit = [];
  const veld = (f) => (i) => { if (z[i] < 0) return z[i]; const n = L.naar(D.pos[i * 3], D.pos[i * 3 + 1], D.pos[i * 3 + 2]); const u = (n[0] * c + n[1] * s) / B; const a = floor(u); const v = (n[0] * s - n[1] * c) / H + (a % 2 ? .5 : 0); const b = floor(v); return min(z[i], f(u - a, v - b, (b % 2 + 2) % 2) * 107 * .38); };
  const teken = (kl, f) => uit.push(K.V(kl, k.vorm(veld(f), { min: 14, eps: .4 })));
  teken(K.INKT, (u, v, m) => (m ? min(min(u, 1 - u) - .09, .050 - abs(((v * 4) % 1) - .5) / 4) : min(min(u, 1 - u) - .07, min(v, 1 - v) - .05)));
  teken(K.PAPIER, (u, v, m) => (m ? -.2 : .27 - abs(u - .5) - abs(v - .5)));
  return uit.join('');
};
/** Bril met een smalle lichte rand erachter, zodat het montuur ook in de schaduw leesbaar blijft */
const randbril = (vorm, b, h, dik) => [{ vorm, b, h, dik: dik + .035, kleur: '#f5ecd9', glas: null, brug: .02 }, { vorm, b, h, dik }];

// ---- eigen motieven ----------------------------------------------------------------------------
/** Wegwijzer achter het hoofd: borden in alle richtingen */
const kruispunt = (S, K) => {
  const b = doek(K, S, 200, 0, 1); b.poly('i', [[-9, 4], [0, -4], [9, 4], [9, 300], [-9, 300]]).snede('p', [-3, 8], [-3, 60], 3.4);
  const bord = (y, m, u0, u1, h = 19, d = 0) => { const p = (e) => [[m * (u0 - e), y - h - e], [m * (u1 - 22 + e * .4), y - h - e], [m * (u1 + e * 1.6), y], [m * (u1 - 22 + e * .4), y + h + e], [m * (u0 - e), y + h + e]].map(([a, c]) => [a, c + d * a * m / 100]); b.poly('i', p(5)).poly('p', p(0)); };
  bord(38, 1, -62, 98, 17, -4); bord(104, -1, 40, 152, 19, 5); bord(142, 1, 40, 152, 19, -6); bord(212, -1, 40, 148, 18, -8);
  for (const [x0, x1, y] of [[-44, 62, 33], [-20, 40, 43], [-128, -100, 101], [-122, -104, 113], [100, 126, 131], [104, 122, 142], [-126, -100, 206], [-120, -104, 218]]) b.snede('i', [x0, y], [x1, y - (x1 - x0) * .02], 3.6);
  return { svg: String(b), vrij: (x, y) => abs(y - 130) < 116 && (abs(x - 200) > 90) || (abs(x - 200) < 110 && y < 64) };
};
/** Knipvel: een papieren jurk met vouwlipjes, en de schaar */
const knipvel = (S, K) => {
  const b = doek(K, S, 330, 160, 56); const jurk = [[.20, -.98, 1], [.42, -.90, 1], [.70, -.50, 1], [.46, -.34, 1], [.34, -.52], [.26, -.06], [.36, .34], [.74, 1.06, 1], [0, 1.18], [-.74, 1.06, 1], [-.36, .34], [-.26, -.06], [-.34, -.52], [-.46, -.34, 1], [-.70, -.50, 1], [-.42, -.90, 1], [-.20, -.98, 1], [0, -.80]];
  const lip = (x, y, a, w = .15, h = .22) => { const c = cos(a * G); const s = sin(a * G); const p = (e) => [[-w - e, .06], [-w * .8 - e, -h - e], [w * .8 + e, -h - e], [w + e, .06]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]); b.poly('i', p(.055)).poly('p', p(0)); };
  lip(.31, -.96, 14); lip(-.31, -.96, -14); lip(.34, -.02, 84); lip(-.34, -.02, -84); lip(.60, .70, 68); lip(-.60, .70, -68);
  const groot = jurk.map(([x, y, w]) => [x * 1.10, y * 1.055 + .005, w]); b.vlak('i', groot).vlak('p', jurk);
  b.lijn('s', [[-.25, -.04], [0, .02], [.25, -.04]], .10); for (const u of [-.30, 0, .30]) b.snede('i', [u * .5, .22], [u * 1.25, .98], .05); b.snede('i', [-.10, -.62], [-.12, -.18], .04).snede('i', [.10, -.62], [.12, -.18], .04);
  const c = doek(K, S, 78, 150, 52, 0);
  for (const m of [-1, 1]) c.lijn('i', [[m * .30, -1.12, .05], [m * .14, -.50, .17], [0, 0, .16], [-m * .20, .42, .12]], .12).rond('i', -m * .34, .74, .27, .14);
  c.rond('p', 0, .02, .05);
  for (let i = 0; i < 6; i++) c.poly('p', [[-.045, -2.5 + i * .24], [.045, -2.5 + i * .24], [.045, -2.36 + i * .24], [-.045, -2.36 + i * .24]]);
  return { svg: b + String(c), vrij: (x, y) => abs(x - 330) < 62 && abs(y - 160) < 82 || abs(x - 78) < 36 && y < 220 };
};
/** De steen van Sisyphus op een steile helling */
const sisyphus = (S, K) => {
  const b = doek(K, S, 0, 0, 1); b.poly('i', [[120, 345], [406, 27], [406, 484], [120, 484]]);
  for (const [x, y, l] of [[392, 74, 30], [380, 112, 34], [392, 142, 40], [352, 140, 30], [366, 178, 44], [330, 180, 34], [390, 214, 36], [340, 220, 40], [312, 218, 26], [370, 254, 36]]) b.snede('p', [x, y], [x - l * .66, y + l * .74], 4);
  const R = (r, l) => l.map(([u, v]) => [316 + u * r, 58 + v * r]); const rand = [[-.42, -.98], [.40, -.94], [.94, -.44], [1.0, .30], [.56, .90], [-.24, 1.0], [-.86, .60], [-1.0, -.12], [-.80, -.66]];
  b.poly('i', R(45, rand)).poly('p', R(38, rand)).poly('i', R(38, [[.40, -.94], [.94, -.44], [1.0, .30], [.56, .90], [.34, .40], [.22, -.36]])).poly('s', R(38, [[.27, .46], [.47, .94], [-.24, 1.0], [-.86, .60], [-.36, .50]]));
  b.lijn('i', R(38, [[-1.0, -.12], [-.40, .06], [-.36, .50]]), 3).lijn('i', R(38, [[.22, -.36], [-.40, .06]]), 3).snede('p', R(38, [[.62, -.44]])[0], R(38, [[.50, .06]])[0], 4).snede('p', R(38, [[.80, -.10]])[0], R(38, [[.62, .44]])[0], 4).snede('i', R(38, [[-.56, -.62]])[0], R(38, [[-.10, -.70]])[0], 3);
  return { svg: String(b), vrij: (x, y) => hypot(x - 317, y - 59) < 56 || (x - 120) * 318 + (y - 345) * 286 > -4000 };
};
/** Vergrootglas op het raderwerk */
const ontleding = (S, K) => {
  const b = doek(K, S, 328, 146, 49); const rad = (x, y, r, n, q, d = 0) => { const p = []; for (let i = 0; i < n * 4; i++) { const a = (i + d) / (n * 4) * 2 * PI; const e = i % 4 < 2 ? r * 1.0 : r * .78; p.push([x + cos(a) * e, y + sin(a) * e]); } b.poly(q, p); };
  b.lijn('i', [[.38, .86], [.74, 2.0]], .30).rond('i', 0, 0, 1.0).rond('p', 0, 0, .82);
  rad(-.14, -.12, .50, 9, 'i'); b.rond('p', -.14, -.12, .17); rad(.40, .40, .29, 7, 'i', 1.2); b.rond('p', .40, .40, .10);
  b.snede('p', [-.62, -.68], [-.90, -.28], .06, -.15);
  return { svg: String(b), vrij: (x, y) => hypot(x - 328, y - 146) < 62 || abs(x - 356) < 22 && y > 146 && y < 262 };
};
/** Twee horizonnen die in elkaar schuiven */
const horizonnen = (S, K) => {
  const r = 122; const d = 62; const y0 = 138; const b = doek(K, S, 200, y0, 1); const h = Math.acos(d / r); const ks = (m, a0, a1, q = r) => Array.from({ length: 25 }, (_, i) => { const a = a0 + (a1 - a0) * i / 24; return [m * d + cos(a) * q, sin(a) * q]; });
  b.rond('i', -d, 0, r + 4).rond('i', d, 0, r + 4).rond('p', -d, 0, r).rond('i', d, 0, r);
  b.poly('s', [...ks(-1, -h, h), ...ks(1, PI - h, PI + h)]);
  return { svg: String(b), vrij: (x, y) => hypot(x - 200 - d, y - y0) < r + 12 || hypot(x - 200 + d, y - y0) < r + 12, b };
};
/** Doelwit met een pijl in de roos */
const doelwit = (S, K) => {
  const b = doek(K, S, 322, 148, 56); b.rond('i', 0, 0, 1).rond('p', 0, 0, .81).rond('i', 0, 0, .60).rond('p', 0, 0, .39).rond('i', 0, 0, .18);
  const a = doek(K, S, 322, 148, 56, 16); a.lijn('s', [[0, -.05], [0, -1.9]], .24).lijn('i', [[0, 0, .10], [0, -2.0, .10]], .10);
  for (const m of [-1, 1]) a.poly('i', [[0, -1.62], [m * .26, -1.84], [m * .26, -2.30], [0, -2.08]]).snede('p', [m * .07, -1.80], [m * .20, -1.96], .05).snede('p', [m * .07, -1.98], [m * .20, -2.12], .05);
  return { svg: b + String(a), vrij: (x, y) => hypot(x - 322, y - 148) < 64 || abs(x - 340) < 26 && y < 100 };
};
/** Zware ketting die halverwege breekt */
const breuk = (x, y1, m = 1) => (S, K) => {
  const b = doek(K, S, x, 0, 1); const ring = (y, a = 0, open = null) => { const h = (e, f) => Array.from({ length: 24 }, (_, i) => { const t = i / 24 * 2 * PI; const u = cos(t) * e; const v = sin(t) * e + Math.sign(sin(t)) * f; const q = a * G; return [u * cos(q) - v * sin(q), y + u * sin(q) + v * cos(q)]; }); b.poly('i', h(19, 12)).poly('s', h(8.5, 12)); if (open) { const q = open * G; b.poly('s', [[0, y], [cos(q - .30) * 44, y + sin(q - .30) * 44], [cos(q + .30) * 44, y + sin(q + .30) * 44]]); } b.snede('p', [-13.5 * cos(a * G), y + 12 - 13.5 * sin(a * G)], [-13.5 * cos(a * G) + 5, y - 20], 3.4); };
  const staaf = (y, l = 17) => b.poly('i', [[-6.5, y - l], [6.5, y - l], [6.5, y + l], [-6.5, y + l]]).snede('p', [-2, y - l + 5], [-2, y + l - 5], 3);
  let y = y1; ring(y, m * 16, m > 0 ? 62 : 118); y -= 44; staaf(y + 1); y -= 43; while (y > -40) { ring(y); y -= 43; staaf(y); y -= 43; }
  y = y1 + 78; b.lijn('i', [[m * 12, y - 22, 11], [m * 20, y - 4, 12], [m * 14, y + 14, 12]], 12); y += 30; ring(y + 8, m * -14); staaf(y + 50, 15);
  for (const [u, v, p, q] of [[-26, 30, -40, 40], [24, 34, 40, 46], [-20, 48, -34, 62], [2, 38, 2, 52]]) b.snede('p', [u, y1 + v], [p, y1 + q], 4);
  return { svg: String(b), vrij: (X) => abs(X - x) < 32 };
};

export default {
  60: { naam: 'Sartre', inkt: 'olijf', kop: ['rond', 'kort', 'neusbreed', 'lipvol', { gier: 13, knik: 1, halsR: .44, wang: .28, wal: .7 }], licht: { T1: .07, TH: .26, eiland: [150, 900, 500] }, ogen: { zwaar: .35, links: { blik: [-.018, 0] }, rechts: { blik: [.010, 0] } }, bril: randbril('rond', .168, .160, .042), haar: ['scheiding', { kant: 1, lijn: 'inham', dik: .04, hoog: .03 }], haarkleur: 'donker', rimpels: { voorhoofd: 2, neuslip: 1 }, kleed: ['pak', { jas: 'donker', vest: 'kleur', das: 'stropdas', daskleur: 'donker' }], grond: ['leeg'], motief: [kruispunt] },
  61: { naam: 'De Beauvoir', inkt: 'rood', kop: ['vrouw', { gier: -14, knik: 2, rol: 2, juk: .122, jukX: .42, jukY: -.12, wang: .195, holte: .2, neusZ: .965, oorX: .60 }], licht: { T1: .11, TH: .31 }, ogen: { zwaar: .3 }, mond: { krul: .02 }, wenkbrauw: ['gewoon', { dik: .8, licht: null }], haar: ['gescheiden', { dik: .085, hoog: .05 }], haarkleur: 'donker', hoed: vlecht.vorm(), voor: (...a) => scheiding({ tot: .80 })(...a) + vlecht.lokken()(...a), kleed: ['hemd', { hemd: 'licht', open: .06, diep: -1.9 }], grond: ['leeg'], motief: [knipvel] },
  62: { naam: 'Camus', inkt: 'staal', kop: ['smal', 'lang', 'mondbreed', { gier: -19, knik: 2, holte: .35, plooi: .9, oorX: .645, neusZ: .985 }], licht: { T1: .08, TH: .33 }, mond: { krul: .03 }, haar: ['achterover', { dik: .06, hoog: .10, lijn: 'inham' }], haarkleur: 'zwart', rimpels: { voorhoofd: 2, neuslip: 1 }, kleed: regenjas(), grond: ['schuinop'], motief: [sisyphus] },
  63: { naam: 'Arendt', inkt: 'zee', kop: ['vrouw', 'oogdiep', { gier: -15, knik: 1, rol: 2, wang: .24, kaakX: .41, kaak: .120, wal: .7, plooi: .8, jukX: .42, neusZ: .985, punt: .074 }], licht: { T1: .11, TH: .33 }, ogen: { zwaar: .5 }, haar: ['scheiding', { kant: -1, dik: .15, hoog: .13, krul: { sterkte: .8, freq: 4.5 }, bobbel: [.22, .014], val: { tot: -.28, uit: .08, dik: .14, golf: .9 } }], haarkleur: 'donker', kleed: ['pak', { jas: 'donker', das: 'open' }], grond: ['leeg'], motief: [['kast']] },
  81: { naam: 'Merleau-Ponty', inkt: 'pruim', kop: ['smal', 'lang', 'neusgroot', 'mondbreed', { gier: 14, knik: 1, wal: .9, plooi: .8, holte: .25 }], licht: { eiland: [150, 900, 500] }, ogen: { zwaar: .4 }, haar: ['achterover', { lijn: 'hoog', dik: .05, hoog: .06 }], haarkleur: 'zwart', rimpels: { voorhoofd: 1, neuslip: 1 }, kleed: ['pak', { jas: 'donker', das: 'stropdas', strepen: true }], motief: [['hand', { x: 322, y: 140, r: 48 }], ['hand', { x: 78, y: 160, r: 48, spiegel: true }]] },
  94: { naam: 'Fanon', inkt: 'kastanje', huid: 'donker', kop: ['afrika', 'jong', { gier: -13, knik: 2, rol: -1, schedelB: .685, wang: .275, wangX: .325, kaakX: .465, kaakY: -.54, kaak: .145, kinB: .225, kinH: .140, brauw: .076, brauwY: .155, halsR: .405, fisH: .052 }], licht: { T1: .16, TH: .80 }, haar: 'kroes', snor: ['dun', { tint: 'zwart' }], kleed: ['pak', { jas: 'donker', das: 'stropdas' }], grond: ['leeg'], motief: [breuk(324, 128, 1), breuk(76, 168, -1)] },
  160: { naam: 'Nkrumah', inkt: 'oker', huid: 'donker', kop: ['afrika', 'voorhoofd', 'breed', 'hoekig', { gier: 14, knik: 0 }], licht: { T1: .18, TH: .82 }, wenkbrauw: ['gewoon', { dik: 1.2 }], rimpels: { neuslip: .8 }, haar: ['kroes', { lijn: 'hoog', dik: .04, hoog: .04 }], kleed: doekOverSchouder(), voor: kente(0), grond: ['leeg'], motief: [['ster', { r: 172 }]] },
  71: { naam: 'Adorno', inkt: 'terracotta', kop: ['rond', 'vol', 'ooggroot', { gier: -14, knik: 2, wal: .9, schedelB: .70, wang: .30 }], ogen: { zwaar: .3 }, wenkbrauw: 'zorg', bril: { vorm: 'hoorn', b: .195, h: .155, dik: .056 }, haar: ['krans', { dik: .05 }], haarkleur: 'donker', rimpels: { neuslip: 1 }, kleed: ['pak', { jas: 'donker', das: 'stropdas', daskleur: 'donker' }], grond: ['leeg'], motief: [['plaat']] },
  72: { naam: 'Horkheimer', inkt: 'lavendel', kop: ['breed', 'hoekig', 'oud', 'kinbreed', { gier: 18, knik: 0, wang: .28 }], licht: { eiland: [150, 900, 500] }, wenkbrauw: ['zwaar', { licht: null }], haar: ['terugwijkend', { lijn: 'hoog', dik: .06, hoog: .04 }], haarkleur: 'wit', rimpels: { voorhoofd: 2, neuslip: 1.2 }, kleed: ['pak', { jas: 'kleur', das: 'stropdas', daskleur: 'donker' }], motief: [ontleding] },
  73: { naam: 'Marcuse', inkt: 'oker', kop: ['hoekig', 'oud', { gier: -20, knik: 0 }], wenkbrauw: 'borstel', haar: ['achterover', { dik: .08, hoog: .12, lijn: 'inham' }], haarkleur: 'wit', rimpels: { voorhoofd: 2, neuslip: 1.3, kraai: 1 }, kleed: ['pak', { jas: 'kleur', das: 'stropdas', daskleur: 'donker' }], grond: ['leeg'], motief: [['streepjescode']] },
  84: { naam: 'Gadamer', inkt: 'mos', kop: ['lang', 'voorhoofd', 'oud', 'neusgroot', { gier: 16, knik: 2, oorX: .66, kinB: .17, kinH: .15, wang: .23 }], licht: { eiland: [150, 900, 500] }, wenkbrauw: ['zorg', { dik: 1.25 }], haar: ['terugwijkend', { lijn: [[0, .86], [15, .88], [30, .88], [42, .72], [52, .46], [62, .18], [72, -.06], [82, -.16], [88, -.02], [96, .12], [110, .06], [122, -.25], [140, -.50], [180, -.62]], dik: .07, hoog: .03 }], haarkleur: 'wit', rimpels: { voorhoofd: 3, neuslip: 1.2, kraai: 1 }, kleed: ['pak', { jas: 'kleur', vest: 'donker', das: 'stropdas', daskleur: 'licht' }], grond: ['leeg'], motief: [horizonnen] },
  82: { naam: 'Levinas', inkt: 'kastanje', kop: ['rond', 'neusbreed', { gier: -10, knik: 1, plooi: .8, wal: .6 }], mond: { krul: .05 }, bril: { vorm: 'hoorn', b: .20, h: .155, dik: .050 }, haar: ['terugwijkend', { lijn: 'hoog', dik: .05, hoog: .04 }], haarkleur: 'grijs', rimpels: { voorhoofd: 1, neuslip: 1, kraai: 1.2 }, kleed: ['pak', { jas: 'donker', das: 'stropdas' }], grond: ['leeg'], motief: [['profielen']] },
  83: { naam: 'Ricoeur', inkt: 'staal', kop: ['lang', 'mager', 'oud', 'neusgroot', 'mondbreed', { gier: 18, knik: 1 }], licht: { T1: .09, TH: .28, eiland: [150, 900, 500] }, mond: { krul: .05 }, bril: randbril('rechthoek', .195, .145, .028), haar: ['scheiding', { kant: 1, lijn: 'inham' }], haarkleur: 'wit', rimpels: { voorhoofd: 2, neuslip: 1.2, kraai: 1.2 }, kleed: ['pak', { jas: 'donker', vest: 'kleur', das: 'stropdas', daskleur: 'donker' }], grond: ['leeg'], motief: [['boek', { x: 200, y: 160, r: 182 }]] },
  93: { naam: 'Anscombe', inkt: 'leem', kop: ['vrouw', 'breed', { gier: 15, knik: 2, wang: .27, wangY: -.42, halsR: .33, wal: .8, plooi: .3, brauw: .055, adams: 0, oor: 0, lipOnder: .060, kinB: .16 }], licht: { T1: .09, TH: .30, eiland: [150, 900, 500] }, ogen: { zwaar: .35 }, wenkbrauw: ['recht', { dik: .9 }], haar: ['gescheiden', { dik: .12, hoog: .06, krul: { sterkte: .35, freq: 5 }, bobbel: [.2, .014] }], haarkleur: 'grijs', hoed: ['knot', { plek: [-.50, -.36, -.60], r: .33, hoog: .30, ring: null, tint: 'grijs' }], voor: scheiding({ dik: .12, hoog: .06 }), kleed: ['trui', { trui: 'donker', hals: .16 }], motief: [doelwit] },
};
