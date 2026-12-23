// Islamitische, joodse en middeleeuwse denkers, India en de late renaissance
import { KRAAG, schuin, stof, vouw } from '../kleding.mjs';

const { abs, atan2, cos, hypot, max, min, sin, PI } = Math; const HK = -1.60; const G = PI / 180;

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
const buiten = (x, y, rx, ry = rx) => (a, b) => hypot((a - x) / rx, (b - y) / ry) < 1;

/** Kap van een pij: een zachte rol stof rond de hals, met de kap zelf in de nek */
const kap = (o = {}) => (L) => KRAAG.kap(L, o);

// ---- eigen motieven ----------------------------------------------------------------------------
/** Twee bogen, licht en donker, die elkaar onder dezelfde zon raken: geloof en rede */
const tweewegen = (S, K) => {
  const b = doek(K, S, 200, 190, 100); const w = (m) => [[-1.26, 1.7], [-1.26, .22], [-1.15, -.36], [-.84, -.86], [-.40, -1.24], [0, -1.48]].map(([u, v]) => [u * m, v]);
  b.lijn('i', w(1), .32).lijn('p', w(1), .21).lijn('i', w(-1), .32).lijn('p', w(-1).map(([u, v]) => [u * .97, v]), .05);
  for (const [u, v, a] of [[-1.26, 1.0, 0], [-1.26, .58, 0], [-1.25, .16, 6], [-1.15, -.36, 24], [-.86, -.84, 44], [-.44, -1.21, 54]]) b.snede('i', [u - .11 * cos(a * G), v - .11 * sin(a * G)], [u + .11 * cos(a * G), v + .11 * sin(a * G)], .045);
  b.rond('s', 0, -1.48, .31).rond('i', 0, -1.48, .235).rond('p', 0, -1.48, .185);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; b.snede('p', [cos(a) * .27, -1.48 + sin(a) * .27], [cos(a) * (i % 2 ? .37 : .43), -1.48 + sin(a) * (i % 2 ? .37 : .43)], .06); }
  return String(b);
};
/** Opengeklapt scheermes */
const scheermes = (S, K) => {
  const m = doek(K, S, 306, 160, 100, 21); m.poly('i', [[-.20, -1.14], [.24, -1.14], [.24, -.34], [.08, -.14], [.08, .10], [-.11, .10], [-.11, -.14], [-.20, -.24]]).poly('p', [[-.09, -1.07], [.185, -1.07], [.185, -.36], [.03, -.20], [-.09, -.25]]).lijn('s', [[.02, -1.07], [.02, -.24]], .055);
  const h = doek(K, S, 306, 160, 100, -13); h.lijn('i', [[0, -.10, .17], [.02, .30, .22], [.0, .74, .23], [-.10, 1.12, .15]]).snede('p', [-.03, .16], [-.05, .86], .055, .03).rond('p', 0, .0, .05).rond('p', -.075, 1.02, .035);
  return { svg: m + String(h), vrij: buiten(322, 162, 44, 124) };
};
/** Enso: een cirkel in een penseelstreek, open en leeg vanbinnen */
const enso = (S, K) => {
  const p = []; const n = 17; for (let i = 0; i < n; i++) { const t = i / (n - 1); const a = (112 + 328 * t) * G; const r = 1.46 + .05 * sin(5 * t + 1); p.push([cos(a) * r, sin(a) * r, .10 + .26 * sin(PI * Math.min(1, t * 2.2)) ** .7 * (t < .45 ? 1 : 0) + (t >= .45 ? .26 * (1 - (t - .45) / .55) ** .8 : 0)]); }
  const b = doek(K, S, 200, 186, 100); b.lijn('i', p);
  const baan = (a0, a1, r, d) => b.lijn('s', Array.from({ length: 6 }, (_, i) => { const a = (a0 + (a1 - a0) * i / 5) * G; return [cos(a) * r, sin(a) * r, d * sin(PI * (i + .15) / 5.3)]; }));
  baan(300, 420, 1.47, .035); baan(250, 372, 1.43, .028); baan(322, 432, 1.52, .025); baan(140, 205, 1.55, .030);
  return { svg: String(b), vrij: () => false };
};
/** Zwevende mens met zijn schaduw eronder, tussen enkele sterren */
const zwever = (S, K) => {
  const x = 330; const y = 198; const r = 63; const h = 8 * G;
  const zet = ([u, v, w]) => [x + (u * cos(h) - v * sin(h)) * r, y + (u * sin(h) + v * cos(h)) * r, w];
  const rechts = [[.05, -.74], [.19, -.69], [.33, -.56], [.44, -.28], [.56, .00, 1], [.47, .05, 1], [.33, -.18], [.24, -.38], [.17, -.10], [.18, .06], [.17, .46], [.12, .82], [.10, 1.16, 1], [.03, 1.14, 1], [.02, .70]];
  const links = [[-.03, 1.02, 1], [-.10, 1.04, 1], [-.13, .74], [-.18, .42], [-.18, .06], [-.17, -.10], [-.24, -.38], [-.33, -.16], [-.44, .10, 1], [-.53, .05, 1], [-.44, -.26], [-.33, -.56], [-.19, -.69], [-.05, -.74]];
  const kop = zet([0, -.94]); const b = doek(K, S, 0, 0, 1);
  b.vlak('i', [[302, 287], [326, 282], [350, 287], [326, 292]]);
  for (const [X, Y, R] of [[60, 70, 12], [98, 34, 6], [44, 170, 7], [84, 226, 9], [300, 34, 7], [342, 80, 10], [160, 20, 5], [30, 262, 5], [378, 140, 5], [250, 16, 4]]) b.poly('p', Array.from({ length: 8 }, (_, i) => { const a = i / 4 * PI - PI / 2; const e = i % 2 ? R * .28 : R; return [X + cos(a) * e, Y + sin(a) * e]; }));
  return b + K.cirkel(K.INKT, kop[0], kop[1], .155 * r + 4.5) + K.uitgespaard([...rechts, ...links].map(zet), K.INKT, { kleur: K.PAPIER, dik: 4.5 }) + K.cirkel(K.PAPIER, kop[0], kop[1], .155 * r);
};
/** Hangende glazen moskeelamp */
const lamp = (S, K) => {
  const b = doek(K, S, 336, 142, 53); const v = (m, d = 0) => [[-.58 - d, -.98 - d, 1], [.58 + d, -.98 - d, 1], [.30 + d, -.26], [.74 + d, .22], [.60 + d, .66], [.26 + d, .84], [.34 + d, 1.04 + d, 1], [-.34 - d, 1.04 + d, 1], [-.26 - d, .84], [-.60 - d, .66], [-.74 - d, .22], [-.30 - d, -.26]].map(([x, y, w]) => [x * m, y, w]);
  for (const u of [-.5, 0, .5]) b.lijn('i', [[u, -.96], [u * .5, -1.5], [0, -2.0]], .05); b.lijn('i', [[0, -1.98], [0, -2.5]], .07).rond('i', 0, -1.98, .10);
  b.vlak('i', v(1, .09)).vlak('p', v(1)).lijn('i', [[-.31, -.27], [0, -.22], [.31, -.27]], .07).lijn('i', [[-.71, .10], [0, .18], [.71, .10]], .05).lijn('i', [[-.62, .62], [0, .72], [.62, .62]], .06);
  b.vlak('i', [[0, -.86, 1], [.15, -.58], [.09, -.36], [-.09, -.36], [-.15, -.58]]).vlak('s', [[0, -.70, 1], [.07, -.53], [0, -.41], [-.07, -.53]]);
  for (const u of [-.44, -.15, .15, .44]) b.vlak('i', [[u, .27, 1], [u + .10, .42], [u, .58, 1], [u - .10, .42]]);
  return { svg: String(b), vrij: (x, y) => (abs(x - 336) < 52 && y > 80 && y < 206) || (abs(x - 336) < 32 && y < 84) };
};
/** Stad met koepels en minaretten links en rechts, vrij van het hoofd */
const koepelstad = (S, K) => {
  const b = doek(K, S, 0, 0, 1);
  const huis = (x0, x1, y) => b.poly('i', [[x0, 480], [x0, y], [x1, y], [x1, 480]]);
  const koepel = (x, y, w, h = w * 1.25) => b.vlak('i', [[x - w, y + 1, 1], [x - w * 1.08, y - h * .34], [x - w * .62, y - h * .78], [x, y - h * 1.12, 1], [x + w * .62, y - h * .78], [x + w * 1.08, y - h * .34], [x + w, y + 1, 1]]).snede('i', [x, y - h * 1.5], [x, y - h * .9], 4).snede('p', [x - w * .66, y - h * .16], [x - w * .22, y - h * .82], w * .16, .16);
  const minaret = (x, y, w = 9) => { huis(x - w, x + w, y); b.poly('i', [[x - w - 5, y + 34], [x + w + 5, y + 34], [x + w + 5, y + 42], [x - w - 5, y + 42]]); koepel(x, y, w, w * 1.7); };
  const raam = (x, y, w = 8, h = 17) => b.poly('p', [[x - w / 2, y + h], [x - w / 2, y + 5], [x, y], [x + w / 2, y + 5], [x + w / 2, y + h]]);
  huis(0, 132, 226); huis(268, 400, 232); minaret(104, 158); minaret(26, 128); koepel(64, 226, 30); minaret(296, 176); minaret(376, 150); koepel(336, 232, 27); huis(110, 140, 256); huis(262, 292, 262);
  for (const [x, y] of [[104, 208], [26, 182], [64, 244], [44, 244], [84, 244], [296, 226], [336, 250], [356, 250], [317, 250], [376, 204], [12, 250]]) raam(x, y);
  return { svg: String(b), vrij: (x, y) => y > 120 && (x < 140 || x > 262) };
};
/** Ommuurde stad met torens links en rechts, vrij van het hoofd */
const vrouwenstad = (S, K) => {
  const b = doek(K, S, 0, 0, 1);
  const muur = (x0, x1, y, d = 12) => { b.poly('i', [[x0, 480], [x0, y], [x1, y], [x1, 480]]); for (let x = x0; x < x1 - 2; x += d * 2) b.poly('i', [[x, y + 1], [x, y - 11], [min(x1, x + d), y - 11], [min(x1, x + d), y + 1]]); };
  const toren = (x, y, w, dak, m = 1) => { b.poly('i', [[x - w, 480], [x - w, y], [x + w, y], [x + w, 480]]).poly('i', [[x - w - 6, y], [x, y - dak], [x + w + 6, y]]).snede('p', [x - w + 1, y - 5], [x - 2, y - dak + 10], 4.5).snede('i', [x, y - dak - 26], [x, y - dak + 6], 5).poly('p', [[x + m, y - dak - 24], [x + m * 22, y - dak - 16], [x + m, y - dak - 8]]); };
  const raam = (x, y, w = 9, h = 20) => b.poly('p', [[x - w / 2, y + h], [x - w / 2, y + 5], [x - w / 5, y], [x + w / 5, y], [x + w / 2, y + 5], [x + w / 2, y + h]]);
  muur(-4, 130, 232); muur(270, 404, 238); toren(74, 142, 17, 58); toren(18, 196, 15, 46); toren(328, 118, 18, 60, -1); toren(384, 186, 15, 46, -1);
  for (const [x, y] of [[74, 160], [74, 206], [18, 214], [46, 250], [102, 250], [328, 138], [328, 184], [384, 206], [300, 256], [357, 256]]) raam(x, y);
  return { svg: String(b), vrij: (x, y) => y > 60 && (x < 130 || x > 270) };
};
/** Witte doek over twee hoorntjes, zoals Christine de Pizan ze draagt in haar eigen handschriften */
const hoorntooi = (L, P, K) => {
  const g = (x, y) => vouw(9 * atan2(abs(x) - .70, y - 1.42) + .8 * y);
  return [{ f: (x, y, z) => {
    if (y < -1.2) return .4; const a = abs(x);
    let e = K.ell(x, y, z, 0, .36, -.12, P.schedelB + .07, .69, .88);
    e = K.smin(e, K.kap(a, y, z, .40, .66, -.04, .66, 1.24, -.10, .25, .09), .12);
    e = K.smin(e, K.kap(a, y, z, .66, 1.24, -.10, .88, -.40, -.28, .07, .13), .16);
    e = K.smin(e, K.ell(a, y, z, .54, .16, -.36, .38, .86, .20), .14);
    if (z > -.25) e = K.smax(e, -(hypot(x / .55, (y + .10) / .68) - 1) * .42, .03);
    e = K.smax(e, (-.60 - .10 * a - y) * .8, .03);
    return e < .12 ? e - .014 * g(x, y) : e;
  }, groef: (x, y) => g(x, y), veld: (x, y) => [(x < 0 ? -1 : 1) * (abs(x) - .70), y - 1.42, 0], tint: 'wit', afstand: 7.5, lang: [24, 90], soort: 'hoed' }];
};
/** Jurk met wijde hals en een smalle witte rand */
const halsrand = (tint = 'kleur') => (L) => [stof(L, { dik: .040, hals: [.10, .62], tint: 'licht' }), stof(L, { dik: .085, hals: [-.04, .74], tint })];
/** Kring van mensen hand in hand; onderaan, achter de schouders, staat niemand */
const kring = (S, K) => {
  const n = 12; const b = doek(K, S, 200, 184, 138);
  for (let i = -4; i <= 4; i++) {
    const a = (i * 360 / n - 90) * G; const q = (u, h) => [cos(a) * (1 + h) - sin(a) * u, sin(a) * (1 + h) + cos(a) * u]; const kl = i % 2 ? 'i' : 'p'; const w = PI / n;
    b.rond(kl, ...q(0, .155), .052).vlak(kl, [q(-.045, .09), q(.045, .09), q(w * 1.02, -.005), q(w * .98, -.05), q(.055, .015), q(.055, -.04), q(.082, -.20), q(.026, -.20), q(0, -.07), q(-.026, -.20), q(-.082, -.20), q(-.055, -.04), q(-.055, .015), q(-w * .98, -.05), q(-w * 1.02, -.005)]);
  }
  return { svg: String(b), vrij: (x, y) => abs(hypot(x - 200, y - 184) - 138) < 34 };
};
/** Monnikskleed over een schouder; de andere schouder blijft bloot */
const kesa = (tint = 'kleur') => (L) => [stof(L, { omtrek: [[.30, HK + .55], [.70, HK + .30], [2.4, HK + .3], [2.4, -4.2], [-1.6, -4.2], [-1.25, -2.85], [-.70, HK - .92], [-.05, HK - .42], [.22, HK + .02]], dik: .10, hals: null, achter: false, zacht: .05, plooi: schuin({ hoek: 122, n: 5.5, amp: .045, golf: .7 }), tint })];
/** Lange oorlel, zoals op boeddhistische beelden */
const oorlel = (k, S, K) => {
  const z = k.P.gier < 0 ? 1 : -1; const q = (a, b, w) => { const m = K.oorPunt(k, z, a, b); return [m[0], m[1], w]; };
  const l = [[-.075, -.14], [-.055, -.30], [-.030, -.43], [.015, -.485], [.060, -.44], [.078, -.30], [.085, -.17]];
  return K.V(S, K.vlak([...l.map((p) => q(...p)), q(.04, -.10)])) + K.V(K.INKT, K.lint(l.map((p, i) => q(p[0], p[1], [.8, 2.4, 2.8, 3, 2.8, 2.4, .8][i]))));
};

/** Een veelhoek in een cirkel: meer hoeken komen dichterbij, maar vallen er nooit mee samen */
const benadering = (S, K) => {
  const b = doek(K, S, 200, 184, 148); const hoek = (n, r) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI - PI / 2; return [cos(a) * r, sin(a) * r]; });
  b.rond('i', 0, 0, 1.03).poly('p', hoek(8, 1)).poly('i', hoek(4, 1.0)).poly('s', hoek(4, .93));
  return { svg: String(b), vrij: buiten(200, 184, 160) };
};

export default {
  22: { naam: 'Averroes', inkt: 'oker', huid: 'midden', kop: ['hoekig', 'neusrecht', { gier: -17, knik: 2, rol: -2, brauw: .080, wal: .5, plooi: .8, schedelB: .68 }], wenkbrauw: ['recht', { dik: 1.15 }], rimpels: { frons: 1 }, hoed: ['tulband', { staart: 1 }], haarkleur: 'donker', baard: ['vol', { lang: .16, breed: 1.05, punt: .35 }], snor: 'gewoon', kleed: ['kaftan'], grond: ['leeg'], motief: [['hoefijzerboog', { r: 136, y: 170 }]] },
  23: { naam: 'Maimonides', inkt: 'staal', huid: 'midden', kop: ['lang', 'neusrecht', 'oogdiep', { gier: 17, knik: 3, wang: .20 }], ogen: { zwaar: .4 }, licht: { eiland: [150, 900, 500] }, wenkbrauw: 'zorg', hoed: ['tulband', { hoog: .12, breed: .22, n: 5, kruis: false, rand: .46 }], haarkleur: 'donker', baard: ['lang', { lang: .34, breed: 1.12, punt: .12 }], snor: 'vol', kleed: ['kaftan', { mantel: 'kleur' }], grond: ['leeg'], motief: [['schijf', { kleur: 'p', r: 134, stralen: 38, y: 162 }], ['schijf', { kleur: 'i', r: 125, stralen: 0, y: 162 }]] },
  101: { naam: 'Al-Kindi', inkt: 'terracotta', huid: 'midden', kop: ['breed', 'kort', 'neusbreed', { gier: -20, wang: .28 }], wenkbrauw: 'borstel', hoed: ['tulband', { hoog: .30, breed: .22, n: 4, punt: .26 }], haarkleur: 'zwart', baard: ['vol', { lang: .16, breed: 1.3, punt: 0 }], snor: 'vol', kleed: ['kaftan', { mantel: 'kleur', kleed: 'donker' }], motief: [['boek', { x: 332, y: 252, r: 35 }], ['wereld', { x: 332, y: 192, r: 33, lengte: 42, breedte: 24 }]] },
  102: { naam: 'Al-Farabi', inkt: 'zee', huid: 'midden', kop: ['smal', 'oogsmal', { gier: 16, knik: 1, wal: .6, plooi: .7 }], licht: { TH: .30, eiland: [400, 900, 700] }, wenkbrauw: ['recht', { dik: .9, licht: null }], hoed: ['tulband', { hoog: .14, breed: .14, n: 4, kruis: false, punt: .34 }], haarkleur: 'grijs', baard: ['ring', { lang: .34, breed: .85, punt: .75 }], snor: 'sikkel', kleed: ['kaftan', { mantel: 'donker', kleed: 'kleur' }], motief: [koepelstad], grond: ['lucht'] },
  103: { naam: 'Avicenna', inkt: 'lavendel', huid: 'midden', kop: ['neusrecht', 'ooggroot', { gier: -16, knik: 1, wang: .23, kinB: .14 }], wenkbrauw: ['boog', { dik: 1.5 }], hoed: ['tulband', { hoog: .36, breed: .22, n: 6 }], haarkleur: 'donker', baard: ['vol', { lang: .24, breed: .9, punt: .7 }], snor: 'gewoon', kleed: ['kaftan', { mantel: 'licht', kleed: 'kleur' }], motief: [zwever], grond: ['leeg'] },
  104: { naam: 'Al-Ghazali', inkt: 'mos', huid: 'midden', kop: ['mager', 'oud', 'smal', 'neusrecht', { gier: 20, knik: 6 }], ogen: { zwaar: .5 }, licht: { eiland: [150, 900, 500] }, wenkbrauw: 'zorg', rimpels: { neuslip: 1 }, hoed: ['tulband', { hoog: .26, breed: .16, n: 6, staart: -1 }], haarkleur: 'grijs', baard: ['lang', { lang: .42, breed: .95, punt: .5 }], snor: 'gewoon', kleed: ['kaftan', { mantel: 'licht', kleed: 'donker' }], motief: [lamp], grond: ['stralen', { x: 322, y: 130 }] },
  121: { naam: 'Ibn Khaldun', inkt: 'oker', huid: 'midden', kop: ['breed', 'neusrecht', { gier: 15, wang: .25 }], licht: { eiland: [150, 900, 500] }, wenkbrauw: ['zwaar', { dik: .8 }], hoed: ['tulband', { hoog: .22, breed: .24, n: 6, kruis: false }], haarkleur: 'grijs', baard: ['kort'], snor: 'gewoon', kleed: ['pij', { pij: 'licht', mantel: 'licht', kap: null }], kraag: kap({ tint: 'licht' }), grond: ['leeg'], motief: [kring] },
  24: { naam: 'Thomas van Aquino', inkt: 'staal', kop: ['vol', 'rond', { gier: -14, knik: 1, schedelB: .71, wang: .32, wangX: .355, wangY: -.46, kaakX: .465, kaak: .175, kinB: .20, kinH: .17, halsR: .48 }], ogen: { zwaar: .35 }, wenkbrauw: ['boog', { dik: 1.2 }], haar: 'tonsuur', haarkleur: 'donker', kleed: ['mantel', { mantel: 'donker', tuniek: 'licht', speld: false, open: [.62, -4.2] }], kraag: kap({ tint: 'licht' }), grond: ['leeg'], motief: [tweewegen] },
  25: { naam: 'Ockham', inkt: 'kastanje', kop: ['smal', 'mager', 'lang', 'neusrecht', { gier: 18, knik: 2, holte: .3 }], licht: { TH: .30, eiland: [150, 900, 500] }, wenkbrauw: ['recht', { dik: .8 }], haar: ['tonsuur', { dik: .05 }], haarkleur: 'donker', kleed: ['pij', { pij: 'kleur', kap: null }], kraag: kap({ tint: 'kleur' }), motief: [scheermes] },
  164: { naam: 'Roger Bacon', inkt: 'zee', kop: ['mager', 'oud', 'neusgroot', { gier: -20, knik: 4 }], wenkbrauw: 'borstel', rimpels: { voorhoofd: 2, kraai: 1 }, haar: 'tonsuur', haarkleur: 'grijs', baard: ['lang', { lang: .40, breed: 1.05, punt: .3 }], snor: 'gewoon', kleed: ['pij', { pij: 'donker', kap: null }], kraag: kap({}), grond: ['leeg'], motief: [['regenboog', { y: 228, r: 184 }], ['lens', { x: 326, y: 232, r: 50 }]] },
  119: { naam: 'Christine de Pizan', inkt: 'staal', kop: ['vrouw', 'jong', 'neusklein', 'ooggroot', { gier: -12, knik: 4, wang: .255, kinB: .115 }], licht: { T1: .09, TH: .28 }, mond: { krul: .03 }, wenkbrauw: 'fijn', hoed: hoorntooi, kleed: halsrand(), grond: ['leeg'], motief: [vrouwenstad] },
  120: { naam: 'Cusanus', inkt: 'rood', kop: ['vol', 'oud', 'neusgroot', { gier: -20, knik: 2, schedelB: .69 }], ogen: { zwaar: .5 }, haar: ['krans', { dik: .06 }], haarkleur: 'grijs', hoed: ['kalot', { tint: 'kleur', rand: .74, dik: .04, hoog: .03, achter: .2 }], rimpels: { voorhoofd: 2, neuslip: 1, kraai: 1 }, kleed: ['pij', { pij: 'kleur', mantel: 'kleur', kap: null }], kraag: kap({ tint: 'kleur' }), grond: ['leeg'], motief: [benadering] },
  100: { naam: 'Nagarjuna', inkt: 'leem', huid: 'donker', kop: ['neusrecht', 'lipvol', { gier: -12, knik: 4, oorX: .66, brauw: .055 }], ogen: { zwaar: .9 }, wenkbrauw: 'boog', mond: { krul: .025 }, haar: 'stoppels', licht: { TH: .78 }, gelaat: oorlel, kleed: kesa(), grond: ['leeg'], motief: [enso] },
  165: { naam: 'Campanella', inkt: 'terracotta', kop: ['breed', 'hoekig', 'neusbreed', 'brauwzwaar', { gier: -18, knik: 2, wang: .27 }], wenkbrauw: 'zwaar', haar: ['kort', { lijn: 'hoog' }], haarkleur: 'zwart', rimpels: { frons: 1.2, voorhoofd: 1, neuslip: .8 }, kleed: ['pij', { pij: 'licht', mantel: 'donker', kap: null }], kraag: kap({}), grond: ['leeg'], motief: [['zon']] },
};
