// Oude Grieken
import { smax } from '../kit.mjs';
import { VELD } from '../haar.mjs';
import { HK, schuin, stof, uitwaaier } from '../kleding.mjs';
import { MOTIEF } from '../motief.mjs';

const { hypot, max } = Math;
// Halsopening als een ovaal van voren gezien: b = halve breedte, diep = hoe ver onder het halskuiltje
const halsgat = (L, d, b, diep, cy = .46) => ({ ...d, f: (x, y, z) => { const e = d.f(x, y, z); if (e > .3) return e; const [X, Y] = L.op(x, y, z); return smax(e, (1 - hypot(X / b, max(0, HK + cy - Y) / (cy + diep))) * .42, .025); } });
// Himation: een doek over een schouder, met of zonder chiton eronder. over: 1 beeldrechts, -1 beeldlinks
const himation = ({ mantel = 'donker', chiton = 'licht', over = 1, bloot = false, amp = .045, n = 5.5, b = .50, diep = .02, hals = [.60, .24] } = {}) => (L) => {
  const o = [[-.02, HK + 1.4], [2.4, HK + 1.4], [2.4, -4.2], [-1.6, -4.2], [-1.30, -2.75], [-.70, HK - .92], [-.05, HK - .42], [.10, HK]].map(([x, y]) => [over * x, y]);
  return [bloot ? null : halsgat(L, stof(L, { dik: .035, hals: null, plooi: uitwaaier({ van: [0, -.8], n: 9, amp: .026, vanaf: .55 }), tint: chiton }), ...hals),
    halsgat(L, stof(L, { omtrek: o, dik: .10, hals: null, achter: false, zacht: .05, plooi: schuin({ hoek: over > 0 ? 122 : 58, n, amp, golf: .7 }), tint: mantel }), b, diep)];
};
// Mond op een volle, lichte baard: een onderlip en een mondlijn, zonder gat in de baard
const lip = (o = {}) => (k, S, K) => K.mond(k, { boven: null, onder: S, glans: 0, schaduw: 0, b: .15, ho: .062, dik: .026, ...o });
// Lachende mond met tanden, over de baard heen
const lach = (k, S, K) => {
  const y = k.P.mondY; const b = .205; const Q = (kleur, p) => K.V(kleur, K.vlak(K.vlakOp(k, p.map(([x, v, h]) => [x * b, y + v, h]))));
  return Q(S, [[-.80, -.045, 1], [0, -.095], [.80, -.045, 1], [.5, -.135], [0, -.165], [-.5, -.135]]) + Q(K.INKT, [[-1.12, .075, 1], [-.5, .030], [0, .018], [.5, .030], [1.12, .075, 1], [.66, -.072], [0, -.118], [-.66, -.072]])
    + Q(K.PAPIER, [[-.86, .040, 1], [-.42, .012], [0, .002], [.42, .012], [.86, .040, 1], [.56, -.026], [0, -.046], [-.56, -.026]]);
};
// Weegschaal waarvan het hoofd het midden is: de balk boven, een schaal aan elke kant
const balans = (S, K) => {
  const i = new K.Pad(); const p = new K.Pad(); const L = (q, d, pad = i) => K.lint(q.map(([x, y]) => [x, y, d]), pad);
  L([[78, 47], [200, 43], [322, 47]], 7); L([[200, 30], [200, 90]], 9); K.poly([[200, 18], [209, 30], [200, 42], [191, 30]], i);
  for (const x of [82, 318]) { L([[x, 47], [x - 22, 124]], 2.4); L([[x, 47], [x + 22, 124]], 2.4); K.vlak([[x - 30, 122, 1], [x + 30, 122, 1], [x + 18, 142], [x - 18, 142]], i); K.snee(p, x - 20, 128, x + 5, 135, 4, .1); }
  return { svg: K.V(K.INKT, i) + K.V(K.PAPIER, p), vrij: (x, y) => Math.abs(Math.abs(x - 200) - 118) < 38 && y > 30 && y < 152 || y > 22 && y < 58 && Math.abs(x - 200) < 140 };
};
const paardengod = (S, K, k) => { const m = MOTIEF.schijf(S, { x: 302, y: 68, r: 41, stralen: 14 }, k); return { svg: m.svg + MOTIEF.paard(S, { x: 305, y: 75, r: 35 }, k).svg, vrij: m.vrij }; };
const MOND = { glans: 0 };
const GRIJS = { licht: 1.4, basis: .3 }; // echt grijs haar: veel lichte strengen in de inkt
// Vuur, water, lucht en aarde (een kiem), groter dan het kant-en-klare motief
const vier = (S, K, k) => {
  const p = new K.Pad(); const i = new K.Pad(); const h = new K.Pad(); const d = [MOTIEF.vuur(S, { x: 86, y: 66, r: 42 }, k), MOTIEF.kiem(S, { x: 323, y: 214, r: 33 }, k)];
  K.vlak([[77, 168, 1], [98, 210], [101, 230], [77, 250], [53, 230], [56, 210]], i); K.snee(h, 64, 228, 74, 195, 5, .12);
  for (const [v, w] of [[-25, .72], [0, 1], [25, .78]]) K.lint([[-42, 4, .4], [-13, -5, 5], [13, 5, 5], [32, -5, 5], [28, -17, 5], [18, -13, .4]].map(([x, y, q]) => [316 + x * w, 66 + v + y, q]), p);
  return { svg: d.map((q) => q.svg).join('') + K.V(K.INKT, i) + K.V(K.PAPIER, h) + K.V(K.PAPIER, p), vrij: (x, y) => [[86, 66], [323, 214], [77, 210], [316, 66]].some((q) => Math.hypot(q[0] - x, q[1] - y) < 56) };
};
// Losse atomen, groot en klein, alleen in de vrije ruimte: nergens half achter hoofd of schouder
const atomen = (S, K) => {
  const v = [new K.Pad(), new K.Pad()]; const z = []; let s = 11; const los = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; };
  for (let t = 0; t < 6000 && z.length < 34; t++) {
    const [x, y, r] = [los(12, 388), los(12, 330), los(6, 15)];
    if (hypot((x - 200) / (102 + r), (y - 172) / (124 + r)) > 1 && y + r < (Math.abs(x - 200) < 145 ? 276 : 312) && z.every((c) => hypot(x - c[0], y - c[1]) > r + c[2] + 6)) z.push([x, y, r]);
  }
  z.forEach(([x, y, r], i) => { const n = [14, 4, 14, 3][i % 4]; K.poly(Array.from({ length: n }, (_, j) => [x + r * Math.sin(j / n * 2 * Math.PI), y - r * Math.cos(j / n * 2 * Math.PI)]), v[i % 3 ? 1 : 0]); });
  return K.V(K.INKT, v[0]) + K.V(K.PAPIER, v[1]);
};
const RUST = { eiland: [150, 1400, 900] }; // geen losse lichtvlek op de wang in de schaduw

export default {
  1: { naam: 'Thales', inkt: 'staal', kop: ['breed', 'neusrecht', 'oud', { gier: -18, knik: 1 }], wenkbrauw: 'zwaar', mond: MOND, haar: ['golvend', { lijn: 'punt', dik: .13, hoog: .09, krul: { sterkte: .7, freq: 5 }, ...GRIJS }], haarkleur: 'grijs', baard: ['lang', { lang: .34, breed: 1.3, punt: .2, dik: [.07, .15], krul: { sterkte: .6, freq: 6 }, bobbel: [.18, .02], ...GRIJS }], snor: 'vol', rimpels: { voorhoofd: 2, kraai: 1 }, kleed: himation({ mantel: 'donker', over: -1 }), grond: ['lucht'], motief: [['water', { y0: 248 }]] },
  2: { naam: 'Anaximander', inkt: 'pruim', kop: ['smal', 'neushaak', { gier: 22, knik: 3 }], mond: MOND, licht: RUST, haar: ['halflang', { val: { tot: -.62, uit: .02, dik: .12, golf: .5 } }], haarkleur: 'donker', baard: ['lang', { lang: .34, breed: .9, punt: .8 }], snor: 'dun', hoed: ['band', { y: .66, dik: .125, hoog: .12, breed: .028, helling: .25 }], kleed: himation({ mantel: 'licht', chiton: 'kleur' }), grond: ['leeg'], motief: [['ringen', { n: 3, van: .84, dik: .05, open: 75, draai: 14 }]] },
  3: { naam: 'Pythagoras', inkt: 'mos', kop: ['breed', 'neusrecht', 'oud', { gier: -14, cx: 194 }], mond: MOND, haar: null, haarkleur: 'grijs', hoed: ['tulband', { hoog: .16, breed: .13, n: 6, kruis: false, rand: .50 }], baard: ['lang', { lang: .58, breed: 1.05, punt: .35, krul: { sterkte: .7, freq: 7 }, ...GRIJS }], snor: ['vol', GRIJS], rimpels: { neuslip: 1 }, kleed: himation({ mantel: 'licht' }), motief: [['tetraktys', { x: 314, y: 56, r: 38 }], ['harp', { x: 86, y: 58, r: 38 }]] },
  4: { naam: 'Heraclitus', inkt: 'zee', kop: ['mager', 'oud', 'oogdiep', { gier: 20, knik: 10 }], licht: RUST, ogen: { blik: [0, -.015], zwaar: .3 }, wenkbrauw: 'zorg', mond: { ...MOND, krul: -.035 }, haar: ['lang', { lijn: 'inham', dik: .12, hoog: .10, val: { tot: -1.05, uit: .10, dik: .17, golf: 1.2 }, krul: { sterkte: .6, freq: 4 }, bobbel: [.24, .03] }], haarkleur: 'donker', baard: ['lang', { lang: .52, breed: 1.2, punt: .4, krul: { sterkte: .9, freq: 7 }, bobbel: [.14, .02] }], snor: 'vol', rimpels: { voorhoofd: 3, frons: 1 }, kleed: himation({ mantel: 'donker', over: -1 }), grond: ['leeg'], motief: [['stroom']] },
  5: { naam: 'Parmenides', inkt: 'roze', kop: ['lang', 'voorhoofd', 'neusrecht', { gier: -22 }], mond: false, haar: ['halflang', { lijn: 'punt', dik: .12, hoog: .10, val: { tot: -.55, uit: .02, dik: .12, golf: .8 }, krul: { sterkte: .3, freq: 4 } }], haarkleur: 'wit', baard: ['lang', { lang: .36, breed: 1.05, punt: .35, krul: { sterkte: .4, freq: 6 }, lip: false }], snor: 'gewoon', rimpels: { voorhoofd: 1 }, kleed: himation({ mantel: 'licht', chiton: 'kleur' }), grond: ['schuin'], motief: [['schijf', { r: 154, kleur: 'p' }], ['schijf', { r: 144, kleur: 'i' }]], voor: lip() },
  6: { naam: 'Socrates', inkt: 'terracotta', kop: [{ gier: -18, knik: 1, rol: 3, schedelB: .72, slaap: .35, wang: .27, wangX: .335, jukX: .45, juk: .135, kaakX: .46, kaak: .14, brauw: .088, brauwY: .175, neusY: -.285, neusZ: .945, wip: .05, brugZ: -.04, punt: .105, puntB: 1.3, vleugelX: .130, vleugel: .081, oogR: .118, fisB: .148, fisH: .064, wal: 1, plooi: .9, lipOnder: .064, halsR: .42 }], mond: MOND, haar: 'kranskrul', haarkleur: 'grijs', baard: ['lang', { lang: .30, breed: 1.35, punt: .3, dik: [.08, .16], krul: { sterkte: .9, freq: 7 }, bobbel: [.14, .022] }], snor: 'vol', rimpels: { voorhoofd: 3, frons: 1, kraai: 1 }, kleed: himation({ mantel: 'donker', bloot: true }), motief: [['tekens', { t: '?', x: 84, y: 88, r: 47 }], ['tekens', { t: '?', x: 316, y: 88, r: 47 }]] },
  7: { naam: 'Plato', inkt: 'oker', kop: ['breed', 'voorhoofd', 'neusrecht', { gier: 20, knik: 3 }], licht: { ...RUST, TH: .29 }, wenkbrauw: 'frons', mond: MOND, haar: ['kort', { lijn: 'laag', veld: VELD.vooruit(), ribbel: { as: 'y', n: 22, amp: .014 }, dik: .075, hoog: .06, lang: [16, 50] }], haarkleur: 'grijs', baard: ['lang', { lang: .46, breed: 1.25, punt: .25 }], snor: 'hang', rimpels: { voorhoofd: 2 }, kleed: himation({ mantel: 'licht', over: -1 }), grond: ['leeg'], motief: [['grot']] },
  8: { naam: 'Aristoteles', inkt: 'lavendel', kop: ['smal', 'neusrecht', 'oogsmal', { gier: -22 }], mond: MOND, haar: ['kort', { lijn: [[0, .56], [10, .60], [22, .72], [34, .76], [46, .58], [56, .28], [64, .08], [72, -.10], [82, -.18], [88, -.02], [96, .12], [110, .06], [122, -.25], [140, -.50], [180, -.62]], veld: VELD.vooruit(), ribbel: { as: 'y', n: 24, amp: .012 }, dik: .055, hoog: .04 }], haarkleur: 'donker', baard: ['vol', { lang: .06, breed: 1, dik: [.035, .08] }], snor: 'gewoon', rimpels: { voorhoofd: 2 }, kleed: himation({ mantel: 'donker' }), grond: ['lucht'], motief: balans },
  9: { naam: 'Diogenes', inkt: 'leem', kop: ['mager', 'oud', 'neusgroot', { gier: 14, knik: -1 }], licht: RUST, wenkbrauw: 'borstel', mond: { ...MOND, krul: .03 }, haar: ['wild', { lijn: 'hoog', dik: .18, hoog: .12, krul: { sterkte: .5, freq: 4 }, bobbel: [.24, .04], val: { tot: -.50, uit: .05, dik: .14, golf: 1.2 }, veld: VELD.neer(.6), lang: [18, 70], ...GRIJS }], haarkleur: 'grijs', baard: ['lang', { lang: .42, breed: 1.3, punt: .3, krul: { sterkte: .9, freq: 6 }, bobbel: [.18, .026], ...GRIJS }], snor: 'vol', rimpels: { voorhoofd: 3, kraai: 1 }, kleed: himation({ mantel: 'donker', bloot: true, over: -1 }), motief: [['lantaarn', { x: 317, y: 74, r: 48 }], ['ton', { x: 76, y: 232, r: 34 }]] },
  10: { naam: 'Epicurus', inkt: 'olijf', kop: ['lang', 'mager', 'neushaak', 'neusgroot', { gier: -20, brauwY: .175, cx: 188 }], mond: MOND, haar: ['golvend', { lijn: 'laag', veld: VELD.vooruit(), dik: .11, hoog: .08, krul: { sterkte: .6, freq: 5 }, bobbel: [.2, .03], bollen: [[.56, -.40, -.10, .13, .28, .20, .10], [-.56, -.40, -.10, .13, .28, .20, .10]], ...GRIJS }], haarkleur: 'grijs', baard: ['lang', { lang: .66, breed: .9, punt: .3, krul: { sterkte: .5, freq: 5 }, ...GRIJS }], snor: 'gewoon', rimpels: { neuslip: 1, wang: 1 }, kleed: himation({ mantel: 'licht', chiton: 'kleur' }), motief: [['boom', { x: 334, y: 196, r: 112 }]] },
  11: { naam: 'Zeno', inkt: 'kastanje', huid: 'midden', kop: ['mager', 'lang', { gier: 18, knik: 5, rol: 6 }], wenkbrauw: 'frons', mond: MOND, haar: ['kort', { lijn: 'inham' }], haarkleur: 'grijs', baard: ['vol', { lang: .20, breed: .95, punt: .5 }], snor: 'gewoon', rimpels: { frons: 1, neuslip: .8 }, kleed: himation({ mantel: 'licht', bloot: true, over: -1, b: .60 }), grond: ['leeg'], motief: [['stoa']] },
  113: { naam: 'Democritus', inkt: 'rood', kop: ['rond', 'neusbreed', { gier: -16, knik: -3, wangY: -.33, wang: .29 }], ogen: { zwaar: .5 }, wenkbrauw: 'boog', haar: ['krullen', { lijn: 'inham' }], haarkleur: 'donker', baard: ['vol', { lang: .16, breed: 1.1, krul: { sterkte: .9, freq: 8 }, bobbel: [.13, .02] }], snor: 'gewoon', mond: false, rimpels: { kraai: 1.2, voorhoofd: 2, neuslip: 1 }, kleed: himation({ mantel: 'donker' }), grond: ['leeg'], motief: atomen, voor: lach },
  114: { naam: 'Empedocles', inkt: 'pruim', kop: ['smal', 'neusrecht', { gier: 14, knik: -2 }], licht: RUST, mond: MOND, haar: ['lang', { krul: { sterkte: .7, freq: 5 }, dik: .06, hoog: .04, val: { tot: -1.3, uit: .10, dik: .16, golf: .9 } }], haarkleur: 'donker', hoed: ['krans', { y: .60, tint: 'wit', n: 13 }], baard: ['vol', { lang: .28, breed: .95, punt: .5 }], snor: 'gewoon', kleed: ['mantel', { mantel: 'kleur' }], motief: vier },
  115: { naam: 'Xenophanes', inkt: 'mos', kop: ['smal', 'oud', 'neushaak', { gier: -18, knik: 2, cx: 186 }], mond: false, haar: 'krans', haarkleur: 'wit', baard: ['lang', { lang: .52, breed: .85, punt: .6, lip: false }], snor: 'gewoon', rimpels: { voorhoofd: 3, neuslip: 1 }, kleed: himation({ mantel: 'donker', over: -1 }), motief: paardengod, voor: lip({ b: .13 }) },
};
