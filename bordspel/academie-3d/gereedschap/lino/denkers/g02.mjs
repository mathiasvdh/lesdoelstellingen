// Late oudheid, Rome en vroege middeleeuwen
import { VELD } from '../haar.mjs';
import { zoneGelaat } from '../kit.mjs';
import { HK, boord, stof } from '../kleding.mjs';
import { HOED } from '../hoed.mjs';
import { MOTIEF } from '../motief.mjs';

const { abs, atan2, cos, hypot, max, min, sin } = Math;
// haarlijn: eigen verloop vooraan, met een korte nek
const lijn = (...voor) => [...voor, [64, .06], [72, -.10], [82, -.18], [88, -.02], [96, .12], [110, .10], [122, -.12], [140, -.34], [180, -.48]];

const oren = (x, y, z, a, b, c) => [[x, y, z, a, b, c], [-x, y, z, a, b, c]]; // haar aan weerszijden, over de oren

/** Zacht licht op een jong gelaat: geen sneden of losse vlekjes op de verlichte kaak */
const zachtlicht = (TH = .32, T1 = .11) => ({ TH, T1, eiland: [300, 300, 260], sneden: { d: 8, lang: 24, dik: .42, zone: (p, id) => (id === 0 && p[0] < -.12 && p[1] < -.38 ? 0 : zoneGelaat(p, id)) } });

// ---- eigen delen: kleding en hoofddeksels van de kerk --------------------------------------------
/** Mijter van een bisschop: loopt uit op een punt, met een band onderaan en een band in het midden */
const mijter = ({ rand = .50, hoog = 1.10, wijd = .10 } = {}) => (L, P, K) => {
  const Q = { ...K.STD, ...P }; const B = Q.schedelB + wijd; const onder = (z) => rand + .16 * (z - .70);
  const f = (x, y, z) => {
    const t = K.klem((y - rand) / hoog, 0, .985); const w = B * (1 + .06 * K.glad(0, .4, t)) * (1 - K.klem((t - .38) / .62, 0, 1) ** 1.6); const d = (Q.schedelZ + .06) * (1 - .78 * t);
    return max((hypot(x / w, (z + .10) / d) - 1) * min(w, d) * .55, (onder(z) - y) * .8, (y - rand - hoog) * .8);
  };
  const o = { soort: 'hoed', lang: [30, 90] };
  return [{ f, veld: (x) => [x * .4, -1, 0], tint: 'wit', afstand: 8, ...o },
    { f: (x, y, z) => max(f(x, y, z) - .022, abs(y - onder(z) - .085) - .085), veld: (x, y, z) => [z + .1, 0, -x], tint: 'kleur', ...o },
    { f: (x, y, z) => max(f(x, y, z) - .022, abs(x) - .070, -z, onder(z) + .17 - y), veld: () => [0, -1, 0], tint: 'kleur', ...o }];
};
/** Sierband van een koorkap, om de hals en langs de voorkant, met een gesp op de borst; eronder een witte halsdoek */
const koorband = (L) => [
  boord(L, { onder: -.30, boven: .30, dik: .10, helling: .20, open: 0, tint: 'wit' }),
  stof(L, { omtrek: [[.24, HK + .60], [.70, HK + .60], [.96, HK + .34], [.62, HK - .02], [.50, HK - .20], [.44, -3.6], [.18, -3.6], [.22, HK - .20]], spiegel: true, dik: .17, hals: null, tint: 'licht' }),
  stof(L, { omtrek: [[-.26, HK - .32], [.26, HK - .32], [.26, HK - .62], [-.26, HK - .62]], dik: .23, hals: null, tint: 'donker', naad: '#f5ecd9', zone: () => 0, knopen: { x: 0, y: [HK - .47], r: .075 } })];
/** Pallium van een aartsbisschop: witte wollen band in een Y met zwarte kruisjes */
const pallium = (L) => {
  const kruis = (x, y, r = .125) => stof(L, { omtrek: [[-.8, 3], [.8, 3], [.8, .8], [3, .8], [3, -.8], [.8, -.8], [.8, -3], [-.8, -3], [-.8, -.8], [-3, -.8], [-3, .8], [-.8, .8]].map(([a, b]) => [x + a * r / 3, y + b * r / 3]), dik: .235, hals: null, tint: 'donker', rand: .1, zone: () => 0, zacht: .005 });
  return [stof(L, { omtrek: [[.54, HK + .55], [.86, HK + .40], [.94, HK + .02], [.70, HK - .36], [.13, HK - .80], [0, HK - .80], [0, HK - .52], [.50, HK - .16], [.64, HK + .06]], spiegel: true, dik: .20, hals: null, tint: 'wit' }),
    stof(L, { omtrek: [[-.13, HK - .70], [.13, HK - .70], [.14, -3.9], [-.14, -3.9]], dik: .205, hals: null, tint: 'wit' }),
    kruis(.62, HK - .20), kruis(-.62, HK - .20), kruis(0, HK - .92)];
};
/** Linnen doek die het gelaat strak omsluit, ook over het voorhoofd */
const wimpel = ({ opening = .44, top = .44, val = -1.80 } = {}) => (L, P, K) => {
  const F = K.hoofd({ ...K.STD, ...P, oor: 0 }); const vouw = (q) => { const c = cos(q); return c > 0 ? c ** .8 : -((-c) ** 1.4); };
  const g = (x, y, z) => vouw(7 * atan2(x, z + .2) + 1.4 * sin(3 * y + 2 * x)) * K.glad(-.75, -1.1, y);
  return [{ f: (x, y, z) => {
    if (y > 1.2 || y < val - .4) return .4;
    let e = K.smin(F(x, y, z) - .030, K.kap(x, y, z, 0, -.50, .06, 0, val, -.12, .48, .64), .16); e = K.smax(e, (val - y) * .8, .04);
    if (z > -.1) e = K.smax(e, -(hypot(x / opening, (y + .16) / (y > -.16 ? top + .16 : .80)) - 1) * .40, .02);
    return e < .12 ? e - .030 * g(x, y, z) : e;
  }, groef: g, veld: (x, y) => [x * .5 + .2 * sin(4 * y), -1, 0], tint: 'licht', afstand: 9, lang: [26, 80], soort: 'stof' }];
};
/** Sluier die als een doek over het hoofd valt, met een lichte zoom */
const doek = (o) => (L, P) => HOED.sluier(P, o).map((d) => ({ ...d, veld: (x) => [x * .3, -1, 0], afstand: 13, drempel: [.30, 0, .9], lang: [80, 200], naad: '#f5ecd9', rand: 2.2 }));
/** De mens als maat: een figuur met gespreide armen in een cirkel en een vierkant */
const maatmens = ({ x, y, r }) => (S, K, k) => {
  const z = r * .69; const p = new K.Pad(); const zij = (a, b, c, d) => K.lint([[x + a * z, y + b * z, r * .09], [x + c * z, y + d * z, r * .09]], p);
  zij(-1.06, -1, 1.06, -1); zij(-1.06, 1, 1.06, 1); zij(-1, -1, -1, 1); zij(1, -1, 1, 1);
  return { svg: K.cirkel(K.INKT, x, y, r * 1.06) + K.cirkel(K.PAPIER, x, y, r * .95) + K.V(S, p) + MOTIEF.mens(S, { x, y: y - r * .05, r: r * .78, schijf: false }, k).svg, vrij: (a, b) => hypot(a - x, b - y) < r * 1.2 };
};

export default {
  116: { naam: 'Protagoras', inkt: 'zee', kop: ['breed', 'hoekig', 'neusrecht', { gier: 21, knik: 1, brauw: .080, mondB: .24 }], ogen: { zwaar: .15 }, wenkbrauw: 'recht', haar: ['krullen', { lijn: 'normaal', dik: .11, hoog: .08 }], haarkleur: 'donker', hoed: ['band', { y: .66, breed: .040, helling: .30, dik: .13, hoog: .09 }], baard: ['vol', { lang: .12, breed: 1.1, krul: { sterkte: 1, freq: 9 }, bobbel: [.12, .020] }], snor: 'gewoon', kleed: ['toga', { mantel: 'licht', over: -1 }], motief: [['meetlat', { x: 324 }], maatmens({ x: 91, y: 62, r: 36 })] },
  117: { naam: 'Gorgias', inkt: 'lavendel', kop: ['mager', 'oud', 'neushaak', { gier: -20, knik: 0, kas: .15 }], ogen: { zwaar: .3, wal: 1 }, haar: ['krans', { dik: .10, lijn: lijn([0, .60], [44, .42], [56, .22]), rand: 1.6 }], haarkleur: 'wit', baard: ['lang', { lang: .42, breed: .95, punt: .55, dik: [.06, .14], rand: 1.6 }], snor: ['lang', { dik: 1.35, breed: 1.05, rand: 1.2, hoog: -.02 }], mond: { glans: 0 }, wenkbrauw: 'borstel', rimpels: { voorhoofd: 3, frons: 1, kraai: 1 }, kleed: ['mantel', { mantel: 'kleur' }], motief: [['ballon', { x: 98, y: 82, r: 44, leeg: true, spiegel: true }], ['bliksem', { x: 98, y: 75, r: 19 }], ['ballon', { x: 313, y: 74, r: 33 }]] },
  12: { naam: 'Cicero', inkt: 'terracotta', kop: ['breed', 'vol', 'oud', 'neusgroot', 'lipdun', { gier: -18, knik: 2, wang: .285, kinB: .19, halsR: .42 }], ogen: { zwaar: .2, wal: .8 }, haar: ['kort', { lijn: lijn([0, .74], [12, .75], [24, .87], [34, .87], [44, .68], [54, .40], [60, .20]), dik: .045, hoog: .045, veld: VELD.vooruit() }], haarkleur: 'grijs', rimpels: { voorhoofd: 3, neuslip: 1.3, kraai: 1 }, kleed: ['toga', { mantel: 'licht' }], motief: [['weegschaal', { x: 303, y: 62, r: 40 }], ['wereld', { x: 86, y: 78, r: 36 }]] },
  13: { naam: 'Seneca', inkt: 'pruim', kop: ['vol', 'rond', 'oud', 'neusbreed', 'mondklein', { gier: 17, knik: 3, wang: .325, kaak: .175, kinB: .205, kinH: .16, halsR: .47 }], ogen: { zwaar: .35, wal: 1 }, mond: { krul: -.020 }, haar: ['krans', { dik: .05, lijn: lijn([0, .60], [56, .22]) }], haarkleur: 'grijs', rimpels: { voorhoofd: 3, neuslip: 1.4, frons: 1, kraai: 1 }, kleed: ['toga', { mantel: 'donker', over: -1 }], motief: [['zandloper', { x: 311, y: 72, r: 47 }]] },
  14: { naam: 'Epictetus', inkt: 'olijf', kop: ['mager', 'oud', 'neushaak', 'lang', { gier: -16, knik: 4 }], ogen: { zwaar: .2, wal: 1 }, mond: { glans: 0 }, haar: ['halflang', { lijn: 'inham', dik: .07, hoog: .05, val: { tot: -.42, uit: -.02, dik: .10, golf: 1 }, krul: { sterkte: .5, freq: 6 } }], haarkleur: 'grijs', baard: ['lang', { lang: .46, breed: 1.0, punt: .65 }], snor: 'vol', rimpels: { voorhoofd: 3, kraai: 1 }, kleed: ['toga', { mantel: 'donker', bloot: true }], motief: [['hand', { x: 306, y: 78, r: 44 }], ['ketting', { x: 86, y: 52, gebroken: 2, r: 38 }]] },
  15: { naam: 'Marcus Aurelius', inkt: 'rood', kop: ['smal', 'lang', 'neusrecht', 'ooggroot', { gier: 18, knik: 2, jukX: .40 }], ogen: { zwaar: .55 }, wenkbrauw: 'boog', haar: ['krullen', { dik: .15, hoog: .20, lijn: 'normaal' }], haarkleur: 'donker', baard: ['vol', { lang: .26, breed: 1.0, punt: .3, krul: { sterkte: 1, freq: 9 }, bobbel: [.12, .026] }], snor: 'vol', kleed: ['mantel', { mantel: 'kleur', tuniek: 'donker' }], grond: ['leeg'], motief: [['lauwer', { r: 128 }]] },
  16: { naam: 'Plotinus', inkt: 'oker', kop: ['lang', 'voorhoofd', 'mager', 'oogdiep', 'neusrecht', { gier: -14, knik: -4, schedelB: .62 }], ogen: { blik: [0, .018] }, wenkbrauw: 'zorg', mond: { glans: 0 }, haar: ['krans', { dik: .05, lijn: lijn([0, .60], [56, .22]) }], haarkleur: 'donker', baard: ['vol', { lang: .20, breed: .85, punt: .5 }], snor: 'gewoon', rimpels: { voorhoofd: 3 }, kleed: ['toga', { mantel: 'licht' }], grond: ['leeg'], motief: [['schijf', { r: 118, y: 172, stralen: 26 }]] },
  17: { naam: 'Hypatia', inkt: 'zee', kop: ['vrouw', 'neusrecht', 'ooggroot', { gier: 13, knik: 2, rol: -2, halsR: .285, schouderB: 1.22 }], licht: zachtlicht(.30), wenkbrauw: 'boog', haar: ['gescheiden', { knot: [0, 1.10, -.34], dik: .10, hoog: .08, krul: { sterkte: .5, freq: 6 }, bobbel: [.18, .018], bollen: oren(.60, .10, -.12, .12, .22, .30) }], haarkleur: 'donker', hoed: ['band', { y: .78, breed: .034, dik: .115, hoog: .09 }], kleed: ['toga', { mantel: 'donker', over: -1 }], grond: ['kring', { y: 176 }], motief: [['astrolabium', { y: 176, r: 142 }]] },
  18: { naam: 'Augustinus', inkt: 'kastanje', huid: 'donker', licht: { TH: .78 }, kop: ['neusrecht', 'oud', { gier: 16, knik: 2, cy: 200, S: 104, juk: .125 }], ogen: { wal: .6 }, wenkbrauw: 'zorg', haar: ['krans', { dik: .06, krul: { sterkte: 1, freq: 9 }, rand: 1.6 }], haarkleur: 'wit', hoed: mijter(), baard: ['lang', { lang: .34, breed: 1.05, punt: .35, krul: { sterkte: .5, freq: 7 }, rand: 1.6 }], snor: ['lang', { dik: 1.35, breed: 1.05, rand: 1.2, hoog: -.02 }], mond: { glans: 0 }, kleed: ['mantel', { mantel: 'kleur', tuniek: 'licht', open: [.40, -3.4], speld: false }], kraag: [koorband], motief: [['hart', { x: 316, y: 236, r: 37 }], ['vuur', { x: 316, y: 192, r: 24 }], ['boek', { x: 81, y: 240, r: 30 }]] },
  19: { naam: 'Boëthius', inkt: 'staal', kop: ['smal', 'mager', 'neusrecht', { gier: -20, knik: 5, neusZ: .98, wal: .6 }], ogen: { blik: [0, -.012], zwaar: .3, wal: .6 }, haar: ['kort', { lijn: lijn([0, .52], [12, .50], [24, .53], [36, .46], [48, .34], [58, .16]), dik: .055, hoog: .045, veld: VELD.vooruit(), krul: { sterkte: .35, freq: 6 } }], haarkleur: 'donker', wenkbrauw: 'zorg', rimpels: { neuslip: 1, voorhoofd: 2 }, mond: { krul: -.014, glans: 0 }, kleed: ['mantel', { mantel: 'donker', tuniek: 'licht' }], grond: ['leeg'], motief: [['rad', { r: 136 }]] },
  20: { naam: 'Anselmus', inkt: 'mos', kop: ['lang', 'oud', 'mager', 'lipdun', { gier: 18, knik: 1, neusZ: 1.0 }], ogen: { zwaar: .3, wal: 1 }, haar: ['tonsuur', { dik: .06, licht: 1.7 }], haarkleur: 'grijs', rimpels: { voorhoofd: 3, neuslip: 1.2, wang: 1, kraai: 1 }, kleed: ['pij', { pij: 'donker' }], kraag: [pallium], motief: [['ladder', { x: 318, helling: 6 }], ['ladder', { x: 78, helling: -6 }]] },
  21: { naam: 'Abaelardus', inkt: 'terracotta', kop: ['jong', 'hoekig', 'kuiltje', 'lipvol', { gier: -20, knik: -2 }], wenkbrauw: 'zwaar', mond: { krul: .02 }, haar: ['tonsuur', { dik: .12, krul: { sterkte: .9, freq: 8 }, bobbel: [.13, .020] }], haarkleur: 'donker', kleed: ['pij', { pij: 'kleur' }], motief: [['tekens', { t: '?', x: 86, y: 80, r: 42, dik: .30 }], ['boek', { x: 309, y: 66, r: 36 }]] },
  118: { naam: 'Hildegard', inkt: 'mos', kop: ['vrouw', 'neusrecht', 'rond', { gier: 14, knik: -2, halsR: .32 }], ogen: { blik: [0, .016], wal: .6 }, rimpels: { neuslip: .7 }, hoed: [wimpel(), doek({ wijd: .15, opening: .60, top: .66 })], kleed: ['pij', { pij: 'donker', kap: null, schoudermantel: false }], grond: ['leeg'], motief: [['ranken', { r: 80, y: 196 }]] },
  163: { naam: 'Duns Scotus', inkt: 'leem', kop: ['mager', 'lang', 'neusgroot', 'kinspits', { gier: -10, knik: 8, holte: .9 }], ogen: { blik: [0, -.018], zwaar: .5 }, haar: ['tonsuur', { dik: .05, boven: [[0, .68], [40, .70], [90, .74], [180, .80]] }], haarkleur: 'donker', rimpels: { voorhoofd: 2, wang: 1 }, kleed: ['pij', { pij: 'grijs', kap: null }], kraag: ['kap', { tint: 'grijs' }], grond: ['leeg'], motief: [['vingerafdruk']] },
};
