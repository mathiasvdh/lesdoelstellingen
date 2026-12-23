// China en de renaissance
import { INKT, PAPIER, ell, glad, kap, klem, lijfVan, lint, mix, smax, smin } from '../kit.mjs';
import { HK, KLEED, KRAAG, MOUW, stof, uitwaaier } from '../kleding.mjs';
import { MOTIEF } from '../motief.mjs';

const { abs, atan2, cos, hypot, max, min, sin } = Math;

// ---- eigen bouwstenen van deze groep ----------------------------------------------------------
/** Veelhoek rond een gebroken lijn [[x, y, halve breedte], ...]: een band die overal even breed blijft */
const strook = (p) => { const l = []; const r = []; p.forEach(([x, y, w], i) => { const a = p[max(0, i - 1)]; const b = p[min(p.length - 1, i + 1)]; const h = hypot(b[0] - a[0], b[1] - a[1]) || 1; const nx = (b[1] - a[1]) / h * w; const ny = -(b[0] - a[0]) / h * w; l.push([x + nx, y + ny]); r.unshift([x - nx, y - ny]); }); return [...l, ...r]; };
/** Chinees gewaad: de kraagbanden liggen rond de hals en kruisen op de borst, de linkerpand boven (voor de kijker een y) */
const hanfu = ({ gewaad = 'donker', rand = 'licht', onder = 'licht', breed = .125 } = {}) => (L) => {
  const band = (s, dx, w, dik, tint) => stof(L, { omtrek: strook([[.66, .70], [.53 + dx, .28], [.27 + dx, -.20], [-.08 + dx, -.70], [-.80 + dx, -1.70]].map(([x, y]) => [s * x, HK + y, w])), dik, hals: null, zacht: .012, tint, veld: (x, y) => (y > HK ? [s * -.25, -1, 0] : [s * -.7, -1, 0]) });
  return [stof(L, { dik: .035, hals: [.06, .6], open: [.30, HK - .5], tint: onder }), stof(L, { dik: .08, hals: [.26, .6], open: [.50, HK - 1.0], plooi: uitwaaier({ van: [0, -.5], n: 9, amp: .035, vanaf: .8 }), tint: gewaad }),
    band(-1, -.17, .07, .085, onder), band(1, -.17, .07, .092, onder), band(-1, 0, breed, .105, rand), band(1, 0, breed, .13, rand)];
};
/** Haarknot in een doekje of kroontje, met een haarpen dwars erdoor */
const kroontje = ({ y: h = 1.08, z: d = -.14, b = .21, hoog = .22, tint = 'kleur', pen = 'wit' } = {}) => () => [
  { f: (x, y, z) => { const q = klem((y - h) / hoog, 0, 1); const w = b * (1 + .16 * q); return smax(smax(abs(x) - w, abs(z - d) - w, .10), abs(y - h - hoog * .4) - hoog * .62, .05) * .9; }, veld: () => [0, 1, 0], tint, afstand: 6, lang: [10, 26], soort: 'hoed' },
  ...(pen ? [{ f: (x, y, z) => kap(x, y, z, -.44, h + hoog * .32, d, .44, h + hoog * .44, d, .026, .038), veld: () => [1, 0, 0], tint: pen, afstand: 9, soort: 'hoed' }] : [])];
/** Naden als dunne lijn op een donkere muts: d = afstand tot de naad */
const naad = (f) => (x, y, z) => min(1, -1 + (f(x, y, z) / .05) ** 2);
/** Haar enkel onder de rand van een hoed: hoogte vooraan, opzij en achter */
const onderrand = (v, z = v - .06, a = v - .14) => [[0, v], [55, z], [100, a], [180, a - .06]];
/** Tabberd die hoger tegen de hals sluit, zodat er geen huid door de naad met het bont schijnt */
const tabberd = (o = {}) => (L) => { const d = KLEED.tabberd(L, o); d.splice(-2, 1, stof(L, { dik: .10, hals: [.36, .55], open: [.40, -3.6], plooi: uitwaaier({ van: [0, -.4], n: 10, amp: .04, vanaf: .9 }), tint: o.tabberd || 'donker' })); return d; };
/** Wambuis uit de 16e eeuw: hoog gesloten, knopen in het midden */
const wambuis = (tint = 'donker') => (L) => [stof(L, { dik: .07, hals: [.16, .5], plooi: MOUW, zone: (x) => .12 + .88 * klem((abs(x) - .55) / .4, 0, 1), tint, knopen: { x: 0, y: [HK - .30, HK - .55, HK - .80, HK - 1.05, HK - 1.30], r: .045 } })];
/** Ambtsketen over de schouders: grote en kleine schakels om en om */
const keten = ({ n = 25, r = .060, breed = .98, diep = .84, y = .16, medaille = .13 } = {}) => () => ({ kralen: [...Array.from({ length: n }, (_, i) => { const t = i / (n - 1) * 2 - 1; return [t * breed, HK + y - diep * (1 - abs(t) ** 2.4), i % 2 ? r * .52 : r]; }), [0, HK + y - diep - medaille * .9, medaille]] });
/** De ketting van Thomas More: schakels in de vorm van een S, met een roos eraan */
const essenketen = (k, S, K) => {
  const { uit: naar } = lijfVan(k.P); const op = (t) => { const c = k.naarBeeld(...naar(t * .97, HK + .14 - .80 * (1 - abs(t) ** 2.4), .30)); return [c[0], c[1]]; };
  const zwart = new K.Pad(); const wit = new K.Pad(); const n = 15; const r = 11.5;
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n * 2 - 1; if (abs(t) < .09) continue; const [x, y] = op(t); const a = op(t - .02); const b = op(t + .02); const h = hypot(b[0] - a[0], b[1] - a[1]); const c = (b[0] - a[0]) / h; const s = (b[1] - a[1]) / h;
    const lus = (d) => [[.52, -.40], [.08, -.62], [-.38, -.36], [0, 0], [.38, .36], [-.08, .62], [-.52, .40]].map(([u, v]) => [x + (u * c - v * s) * r, y + (u * s + v * c) * r, d]);
    lint(lus(8.4), zwart); lint(lus(4), wit);
  }
  const [x, y] = op(0); return K.V(INKT, zwart) + K.V(PAPIER, wit) + MOTIEF.roos(S, { x, y: y + 14, r: 17 }).svg;
};
/** Molensteenkraag met zichtbare plooien */
const plooikraag = (o) => (L) => { const m = KRAAG.molensteen(L, o); const n = o.n ?? 26; return { ...m, tint: 'licht', groef: (x, y, z) => { const [X, , Z] = L.op(x, y, z); return sin(n * atan2(X, Z + .25)); }, dal: .86 }; };
/** Hoge muts van een geleerde: volgt het hoofd, met naden; vleugels: ambtenarenhoed uit de Ming-tijd, achteraan hoger */
const geleerdenkap = ({ rand = .56, hoog = .58, wijd = .05, smal = .12, trede = 0, vleugels = false, linten = false, bol = .12, tint = 'donker' } = {}) => (L, P) => {
  const p = { schedelB: .665, schedelZ: .80, ...P }; const B = p.schedelB + wijd; const Z = p.schedelZ * .92 + wijd; const rond = (x, y, z, h) => hypot(x / (B * (1 - smal * h)), (z + .10) / (Z * (1 - smal * h))) - 1;
  const kapje = (x, y, z) => { const h = klem((y - rand) / hoog, 0, 1); let e = smax(rond(x, y, z, h) * .70, y - rand - hoog * (trede ? .62 : 1) + .06 * z, bol); if (trede) e = smin(e, smax(hypot(x / (B * .74), (z + .42) / .40) * .40 - .40, y - rand - hoog, .10), .03); return smax(e, (rand - .20 * klem(-z + .1, 0, 1) - y) * .8, .03) * .9; };
  const uit = [{ f: kapje, veld: (x, y) => (y < rand + .09 ? [1, 0, 0] : [x * .12, 1, 0]), tint, afstand: 6.2, lang: [16, 60], soort: 'hoed', groef: naad((x, y, z) => min(abs(y - rand - .115 - .03 * z), trede ? 9 : max(abs(abs(x) - .17), y > rand + .115 ? 0 : 1))) }];
  if (vleugels) uit.push({ f: (x, y, z) => { const a = abs(x); if (a < .45 || abs(z + .40) > .5) return .25; const u = klem((a - .98) / .50, -1, 1); return max(hypot(max(abs(a - 1.02) - .40, 0), (y - rand - .14 + .05 * (a - .6)) * (1 + .5 * u * u)) - .105, abs(z + .40) - .02) * .8; }, veld: (x) => [x < 0 ? -1 : 1, -.05, 0], tint, afstand: 6.5, lang: [20, 60], soort: 'hoed' });
  if (linten) uit.push({ f: (x, y, z) => { const a = abs(x); if (y > .75 || y < -1.35 || a > 1.3) return .3; const m = .63 + .11 * glad(.55, .10, y) - .04 * glad(-.2, -1.2, y); return max(abs(a - m) - .058 - .02 * glad(.4, -1.1, y), abs(z + .30) - .025, -1.12 - y, y - .60) * .7; }, veld: () => [0, -1, 0], tint: 'kleur', afstand: 7, lang: [30, 90], soort: 'hoed' });
  return uit;
};
/** Stoppels van een dag: korte sneetjes op kaak, kin en bovenlip */
const stoppels = (k, S, K) => {
  const H = k.huid; const pad = new K.Pad(); const P = k.P;
  for (let Y = 190; Y < 330; Y += 5.4) for (let X = 90; X < 310; X += 5.8) {
    const u = X + K.tussen(-1.9, 1.9); const v = Y + K.tussen(-1.9, 1.9); const i = k.ix(u, v); if (i < 0 || H.toon[i] < 0 || H.id[i] !== 0) continue;
    const x = H.pos[i * 3]; const y = H.pos[i * 3 + 1]; const a = abs(x);
    if (H.pos[i * 3 + 2] < .0 || y < -1.02 || y > (a > .28 ? -.47 + .30 * klem((a - .28) / .30, 0, 1) : -.465) || hypot(x / (P.mondB * 1.12), (y - P.mondY + .01) / .095) < 1) continue;
    K.guts([[u, v, 1.5], [u + .5, v + 2.4, 1.7], [u + .7, v + 4.8, .6]], pad);
  }
  return K.V(INKT, pad);
};
/** Monnikskap: puntig, valt open op de schouders, met plooien die de opening volgen */
const monnikskap = ({ opening = .53, top = .66, wijd = .15, val = -1.78, tint = 'donker' } = {}) => (L, P) => {
  const p = { schedelB: .665, schedelH: .69, schedelZ: .80, ...P }; const r = (x, y) => (y > -.10 ? hypot(x / opening, (y + .10) / (top + .10)) : abs(x) / mix(opening, .27, glad(-.35, -1.55, y))) - 1;
  return [{ f: (x, y, z) => {
    if (y < val - .4) return .4;
    let e = ell(x, y, z, 0, .31 + wijd * .5, -.10, p.schedelB + wijd, p.schedelH + wijd, p.schedelZ + wijd); e = smin(e, kap(x, y, z, 0, 0, -.18, 0, val + .1, -.16, p.schedelB + wijd * .7, p.schedelB + wijd + .22), .22);
    e = smin(e, kap(x, y, z, 0, .85, -.05, 0, 1.13, -.40, .42, .11), .25); if (e > .3) return e;
    if (y < -.8) e = smax(e, L.op(x, y, z)[3] - mix(.20, .75, glad(-1.62, -.85, y)), .10);
    if (z > -.12) { const q = r(x, y); e = smax(e, -q * .42, .03); e -= .035 * glad(.20, .05, abs(q - .10)); }
    return smax(e, (val - y) * .8, .05);
  }, groef: (x, y, z) => (z > -.35 ? cos(8.5 * r(x, y) - .9 + .5 * sin(3 * atan2(x, y + .1))) : .3), dal: .9, veld: (x, y) => (y > -.10 ? [(y + .10) / (top + .10) ** 2, -x / (opening * opening), 0] : [x * .2, -1, 0]), tint, lang: [30, 110], soort: 'stof' }];
};
// een motief met omgekeerde inkt: papier waar zwart stond
const negatief = (m) => { const s = typeof m === 'string' ? m : m.svg; const om = s.replaceAll(INKT, '#inkt').replaceAll(PAPIER, INKT).replaceAll('#inkt', PAPIER); return typeof m === 'string' ? om : { ...m, svg: om }; };

export default {
  97: { naam: 'Confucius', inkt: 'terracotta', huid: 'licht', kop: ['oostazie', 'breed', 'oud', 'voorhoofd', { gier: 15, knik: 3, wang: .235, kinB: .19, mondB: .25 }], ogen: { zwaar: .45, wal: .5 }, wenkbrauw: ['borstel', { dik: .8 }], haar: ['achterover', { lijn: 'hoog', dik: .045, hoog: .05 }], haarkleur: 'grijs', hoed: kroontje({ tint: 'donker', b: .23, hoog: .24 }), baard: ['lang', { lang: .62, breed: 1.05, punt: .30, dik: [.02, .09] }], snor: ['lang', { dik: 1.1 }], rimpels: { voorhoofd: 2, kraai: 1 }, kleed: hanfu({ gewaad: 'donker', rand: 'licht' }), motief: [['bloesem', { x: 326, y: 110, r: 104, spiegel: true }], ['bloesem', { x: 60, y: 130, r: 90 }]] },
  98: { naam: 'Laozi', inkt: 'zee', kop: ['oostazie', 'oud', 'voorhoofd', 'mager', { gier: -16, knik: 5, schedelH: .80, oorX: .66 }], ogen: { zwaar: .7, wal: .6 }, wenkbrauw: ['borstel', { haren: 9, dik: 1.1 }], haar: ['krans', { knot: 'achter' }], haarkleur: 'wit', baard: ['lang', { lang: .95, breed: .9, punt: .45, dik: [.02, .10] }], snor: ['lang', { dik: 1.7 }], rimpels: { voorhoofd: 3, kraai: 1 }, kleed: hanfu({ gewaad: 'kleur', rand: 'donker' }), grond: ['leeg'], motief: [['bergen', { toppen: [[62, 130], [344, 104]], voet: 330 }], ['water', { y0: 268, n: 12 }]] },
  99: { naam: 'Zhuangzi', inkt: 'staal', kop: ['oostazie', 'smal', 'lang', 'jong', { gier: 18, knik: 0 }], ogen: { zwaar: .9 }, wenkbrauw: ['boog', { dik: .9, hoger: .02 }], haar: ['lang', { dik: .05, hoog: .08, lijn: 'normaal', veld: undefined, val: { tot: -1.15, uit: .02, dik: .09, golf: .7 }, knot: 'hoog' }], haarkleur: 'zwart', baard: ['sik', { lang: .34, breed: .34, punt: .8, dik: [0, .04] }], snor: ['sikkel', { dik: .7 }], mond: { krul: .04 }, kleed: hanfu({ gewaad: 'licht', rand: 'donker', onder: 'licht' }), motief: [['vlinder']] },
  161: { naam: 'Mencius', inkt: 'mos', kop: ['oostazie', 'rond', 'neusbreed', { gier: -18, knik: 2, brugZ: -.03 }], ogen: { zwaar: .3 }, wenkbrauw: ['recht', { dik: 1.1 }], haar: ['kort', { boven: onderrand(.56), dik: .035, hoog: 0 }], haarkleur: 'zwart', hoed: geleerdenkap({ rand: .55, hoog: .74, wijd: .05, trede: 1, linten: true }), baard: ['ring', { lang: .36, breed: .9, punt: .35, dik: [.02, .07] }], snor: ['lang', { dik: 1 }], kleed: hanfu({ gewaad: 'donker', rand: 'kleur', onder: 'licht' }), motief: [['kiem', { x: 85, y: 68, r: 35 }], ['kiem', { x: 81, y: 196, r: 31 }], ['kiem', { x: 315, y: 60, r: 34 }], ['kiem', { x: 324, y: 186, r: 27 }]] },
  162: { naam: 'Xunzi', inkt: 'oker', kop: ['oostazie', 'hoekig', 'oud', 'mager', { gier: 20, knik: 3 }], ogen: { zwaar: .3, wal: .5 }, wenkbrauw: ['frons', { dik: 1.1 }], haar: ['achterover', { dik: .05, hoog: .05 }], haarkleur: 'wit', hoed: kroontje({ tint: 'donker', b: .19, hoog: .30, pen: 'donker' }), baard: ['sik', { lang: .70, breed: .60, punt: .6, dik: [.01, .05] }], snor: ['lang', { dik: 1 }], rimpels: { frons: 1, neuslip: 1, voorhoofd: 1 }, kleed: hanfu({ gewaad: 'kleur', rand: 'donker', onder: 'licht' }), motief: [['vat', { x: 310, y: 62, r: 37 }], ['vat', { x: 80, y: 180, r: 29 }]] },
  169: { naam: 'Wang Yangming', inkt: 'olijf', kop: ['oostazie', 'smal', 'mager', 'lang', { gier: -14, knik: 2 }], ogen: { zwaar: .4 }, wenkbrauw: ['boog', { dik: 1 }], haar: ['kort', { boven: onderrand(.50), dik: .02, hoog: 0 }], haarkleur: 'zwart', hoed: geleerdenkap({ rand: .54, hoog: .74, wijd: .04, trede: 1, vleugels: true }), baard: ['sik', { lang: .62, breed: .30, punt: .8, dik: [0, .03] }], snor: ['lang', { dik: .7 }], kleed: hanfu({ gewaad: 'donker', rand: 'licht' }), grond: ['leeg'], motief: [(S) => negatief(MOTIEF.bamboe(S, { plek: [-1.40, -1.80, 1.36, 1.74] }))] },
  26: { naam: 'Machiavelli', inkt: 'rood', kop: ['mager', 'smal', 'neusrecht', 'kinspits', { gier: 15, knik: 1, S: 104, juk: .118, jukX: .41, jukY: -.13, holte: .45, wang: .18, lipBoven: .024, lipOnder: .032, mondB: .235, oogX: .264, bult: .02, punt: .066 }], ogen: { zwaar: .35, blik: [.014, .004] }, wenkbrauw: ['boog', { dik: 1 }], mond: { krul: .055 }, haar: ['kort', { lijn: [[0, .64], [9, .67], [20, .84], [32, .89], [43, .72], [53, .42], [62, .14], [72, -.08], [82, -.16], [88, -.02], [96, .12], [110, .06], [122, -.25], [140, -.50], [180, -.62]], dik: .03, hoog: .035 }], haarkleur: 'zwart', rimpels: { neuslip: 1 }, kleed: ['kaftan', { mantel: 'donker', kleed: 'kleur' }], motief: [['burcht', { x: 314, y: 150, r: 50 }], ['kroon', { x: 93, y: 58, r: 39 }]] },
  27: { naam: 'Erasmus', inkt: 'oker', kop: ['mager', 'smal', 'oud', 'neusgroot', 'lipdun', { gier: -28, knik: 5, neusZ: 1.05, punt: .072, neusY: -.375, bult: .035, wip: -.02, kinZ: .665, kinB: .12, mondB: .24 }], ogen: { zwaar: .7, wal: .5, blik: [-.010, -.010] }, wenkbrauw: ['boog', { dik: .8 }], haar: ['halflang', { boven: onderrand(.47, .46, .38), dik: .045, hoog: 0, val: { tot: -.32, uit: .02, dik: .07, golf: .5 } }], haarkleur: 'grijs', hoed: ['muts', { breed: -.02, hoog: .07, rand: .54, flap: .40 }], rimpels: { neuslip: 1.2, kraai: 1, voorhoofd: 1, wang: 1 }, kleed: tabberd({ bont: 'kleur' }), motief: [['boek', { x: 308, y: 46, r: 39 }], ['veer', { x: 78, y: 120, r: 54 }]] },
  28: { naam: 'Thomas More', inkt: 'zee', kop: ['hoekig', 'neusrecht', { gier: 24, knik: 1, wang: .235, neusY: -.355, neusZ: 1.0, kinB: .19, lipBoven: .03, lipOnder: .042 }], ogen: { zwaar: .3, wal: .3 }, wenkbrauw: ['recht', { dik: .9 }], haar: ['kort', { boven: onderrand(.48, .46, .40), dik: .07, hoog: 0 }], haarkleur: 'donker', hoed: ['muts', { breed: .17, hoog: .02, rand: .55, flap: .32 }], gelaat: stoppels, rimpels: { frons: 1, neuslip: 1 }, kleed: tabberd({ bont: 'kleur' }), voor: essenketen, grond: ['lucht'], motief: [['eiland', { y: 230 }]] },
  29: { naam: 'Montaigne', inkt: 'leem', kop: ['lang', 'voorhoofd', 'neushaak', { gier: -20, knik: 2 }], ogen: { zwaar: .35 }, haar: ['krans', { dik: .05 }], haarkleur: 'donker', baard: ['sik', { lang: .12, breed: .6, punt: .6 }], snor: ['krul', { dik: .9 }], rimpels: { voorhoofd: 1 }, kleed: wambuis('donker'), kraag: [plooikraag({ breed: .56 }), keten({ n: 19, breed: .80, diep: .72, y: -.10, r: .056 })], motief: [['spiegel', { x: 315, y: 82, r: 47 }], ['burcht', { x: 80, y: 156, r: 42 }]] },
  30: { naam: 'Francis Bacon', inkt: 'staal', kop: ['lang', 'neusrecht', { gier: 18, knik: 1, S: 101, cy: 200 }], ogen: { zwaar: .3 }, wenkbrauw: 'boog', haar: ['halflang', { boven: onderrand(.46, .42, .36), dik: .05, hoog: 0, val: { tot: -.50, uit: .05, dik: .14, golf: .9 } }], haarkleur: 'donker', hoed: ['hoed', { y0: .47, hoog: .92, wijd: .44, rond: .55, helling: .14, lint: 'kleur' }], baard: ['sik', { lang: .26, breed: .75, punt: .6 }], snor: ['krul', { dik: 1 }], kleed: wambuis('donker'), kraag: [plooikraag({ breed: .64 })], motief: [['schip', { x: 309, y: 72, r: 41 }], ['bij', { x: 83, y: 60, r: 31 }]] },
  105: { naam: 'Giordano Bruno', inkt: 'lavendel', kop: ['jong', 'smal', 'neusrecht', { gier: -16, knik: -1 }], ogen: { blik: [.01, .012] }, haar: ['krullen', { dik: .03, hoog: .03 }], haarkleur: 'zwart', snor: ['dun', { dik: 1.5 }], baard: ['sik', { lang: .02, breed: .5 }], hoed: monnikskap(), kleed: ['pij', { pij: 'licht', mantel: 'donker', scapulier: 'licht', kap: null }], grond: ['leeg'], motief: [['banen', { n: 5, r: 158, bollen: [40, 160, 222, 320, 246] }], ['sterren', { n: 22 }]] },
  106: { naam: 'Galilei', inkt: 'kastanje', kop: ['breed', 'neusgroot', 'oud', 'voorhoofd', { gier: 20, knik: 0 }], ogen: { zwaar: .3, wal: .6 }, wenkbrauw: 'borstel', haar: ['kort', { lijn: 'hoog', verhoog: .04, dik: .03, hoog: .02 }], haarkleur: 'grijs', baard: ['vol', { lang: .34, breed: 1.25, punt: .25, dik: [.018, .12], tint: 'wit' }], snor: ['vol', { tint: 'grijs', dik: 1.1 }], rimpels: { voorhoofd: 2, kraai: 1 }, kleed: wambuis('donker'), kraag: ['plat', { breed: .72, lang: .36 }], motief: [['telescoop', { x: 314, y: 218, r: 36, draai: -50 }], ['maan', { x: 314, y: 58, r: 34 }], ['bollen', { vast: [[82, 100, 17], [60, 136, 6], [106, 68, 5], [114, 126, 5], [58, 72, 5]] }]] },
  166: { naam: 'Pico della Mirandola', inkt: 'pruim', kop: ['jong', 'lang', 'neushaak', 'kinspits', { gier: -30, knik: 1 }], haar: ['lang', { boven: onderrand(.64, .62, .56), dik: .10, hoog: .02, val: { tot: -1.35, uit: .16, dik: .20, golf: 1.2 } }], haarkleur: 'kleur', hoed: geleerdenkap({ rand: .58, hoog: .50, wijd: .11, smal: .04, bol: .26, tint: 'kleur' }), kleed: tabberd({ tabberd: 'kleur', bont: 'donker' }), motief: [['ladder', { x: 319, helling: 4 }], ['vogel', { x: 95, y: 50, r: 41 }]] },
};
