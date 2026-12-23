// Hedendaagse denkers, deel 1
import { VELD } from '../haar.mjs';
import { HK, schuin, stof, uitwaaier } from '../kleding.mjs';
import { MOTIEF } from '../motief.mjs';

const { cos, sin, PI } = Math;
// Grijs en bijna wit haar op een donkere grond met brede lichte sneden: leest als haar, een wit vlak met een rand oogt als een muts
const GRIJS = { tint: 'grijs', licht: 1.7, basis: .10, snede: [1.4, 3.6], afstand: 4.6 };
const WIT = { tint: 'grijs', licht: 2.2, basis: .16, snede: [1.8, 3.9], afstand: 4.6 };
// kleine vlekken op de huid blijven weg; T1 lager = zachtere schaduw
const NET = { eiland: [420, 520, 260] };

/** Eenvoudige tekendoek in beeldmaat voor de eigen motieven: i = inkt, p = papier, s = steunkleur */
const doek = (S, K) => { const kl = { i: K.INKT, p: K.PAPIER, s: S }; const uit = []; const d = {
  vlak: (c, p) => { uit.push(K.V(kl[c], K.vlak(p))); return d; }, poly: (c, p) => { uit.push(K.V(kl[c], K.poly(p))); return d; },
  rond: (c, x, y, r, s = r) => d.vlak(c, Array.from({ length: 10 }, (_, i) => [x + cos(i / 5 * PI) * r, y + sin(i / 5 * PI) * s])),
  lijn: (c, p, w) => { uit.push(K.V(kl[c], K.lint(p.map((q) => [q[0], q[1], q[2] ?? w])))); return d; }, svg: () => uit.join('') }; return d; };
/** Grote weegschaal achter het hoofd: een varken en een mens wegen even zwaar */
const balans = (S, K) => {
  const d = doek(S, K); const y = 46; const w = 152; const X = [76, 324];
  d.lijn('i', [[X[0], y], [200, y - 8], [X[1], y]], 9).rond('i', 200, 34, 13);
  for (const x of X) d.rond('i', x, y, 7).lijn('i', [[x, y], [x - 19, y + 54], [x - 37, w]], 2.8).lijn('i', [[x, y], [x + 19, y + 54], [x + 37, w]], 2.8).vlak('i', [[x - 44, w, 1], [x + 44, w, 1], [x + 30, w + 17], [x, w + 23], [x - 30, w + 17]]).lijn('p', [[x - 30, w + 7], [x - 5, w + 13], [x + 11, w + 13]], 2.4);
  // varken, naar binnen gekeerd
  const v = ([a, b, c]) => [X[0] + (a - 64) * .92, b - 4, c];
  d.vlak('p', [[30, 126], [40, 116], [62, 113], [76, 117], [80, 108, 1], [86, 116], [96, 124], [101, 126, 1], [101, 135, 1], [92, 138], [84, 143], [83, 155, 1], [75, 155, 1], [73, 145], [52, 146], [50, 155, 1], [41, 155, 1], [39, 144], [31, 138]].map(v)).rond('i', ...v([86, 124]).slice(0, 2), 1.9).lijn('p', [[31, 126], [24, 122], [26, 116], [21, 115]].map(v), 2.6);
  // mens
  const m = ([a, b, c]) => [X[1] + a, b - 4, c];
  d.rond('p', X[1], 91, 10.5).vlak('p', [[-12, 112], [0, 108], [12, 112], [19, 134, 1], [12, 136, 1], [9, 126], [9, 155, 1], [2, 155, 1], [0, 138], [-2, 155, 1], [-9, 155, 1], [-9, 126], [-12, 136, 1], [-19, 134, 1]].map(m));
  return { svg: d.svg() };
};
/** Schilderij van 'het Oosten' in een zware lijst: palm, minaret, duinen en maan */
const oostenInLijst = (S, K, k) => {
  const l = MOTIEF.lijst(S, { x: 200, y: 168, r: 140 }, k); const d = doek(S, K); const b = 341;
  d.vlak('p', [[67, b, 1], [67, 262, 1], [110, 246], [160, 262], [240, 268], [300, 250], [333, 258, 1], [333, b, 1]]);
  // palm
  d.lijn('i', [[84, 270, 9], [87, 210, 7], [96, 152, 5]]);
  for (const [a, e] of [[-34, 14], [-30, -10], [-10, -26], [16, -24], [32, -6], [30, 18]]) d.lijn('i', [[96, 150, 3], [96 + a * .55, 150 + e * .7 - 9, 9], [96 + a, 150 + e + 6, .6]]);
  // minaret met koepel
  d.poly('i', [[303, 272], [303, 138], [321, 138], [321, 272]]).poly('i', [[297, 146], [327, 146], [323, 158], [301, 158]]).vlak('i', [[301, 138, 1], [300, 126], [312, 104, 1], [324, 126], [323, 138, 1]]).lijn('i', [[312, 108], [312, 92]], 2.6);
  d.lijn('p', [[312, 172], [312, 190]], 4).lijn('p', [[312, 206], [312, 224]], 4);
  d.rond('p', 108, 78, 15).rond('s', 115, 74, 13);
  return { svg: l.svg + d.svg(), vrij: l.vrij };
};
/** Pianotoetsen over de volle breedte, tot achter de schouders */
const klavier = (S, K) => {
  const d = doek(S, K); d.poly('p', [[0, 0], [400, 0], [400, 480], [0, 480]]);
  for (let i = 0; i <= 10; i++) d.lijn('i', [[i * 44 - 20, 0], [i * 44 - 20, 480]], 2.6);
  for (let i = 0; i <= 10; i++) if (![3, 7].includes(i)) d.poly('i', [[i * 44 - 34, 0], [i * 44 - 6, 0], [i * 44 - 6, 196], [i * 44 - 34, 196]]);
  return { svg: d.svg() };
};
/** Hart met een prijskaartje eraan */
const hartMetPrijs = (S, K, k) => MOTIEF.hart(S, { x: 310, y: 74, r: 44 }, k).svg + MOTIEF.prijskaart(S, { x: 326, y: 148, r: 34, draai: 12 }, k).svg;
/** Sari: doek schuin over de linkerschouder, met een sierrand */
const sari = ({ doek: t = 'kleur', rand = 'licht', blouse = 'donker' } = {}) => (L) => {
  const rnd = [[.60, HK + .54], [.56, HK + .04], [.30, HK - .42], [-.34, HK - .98], [-1.10, HK - 1.42], [-1.9, -3.35]];
  const over = stof(L, { omtrek: [...rnd, [-1.9, -4.4], [2.6, -4.4], [2.6, HK + .3], [1.0, HK + .42]], dik: .09, hals: null, achter: true, zacht: .04, plooi: schuin({ hoek: 126, n: 6, amp: .035, golf: .5 }), tint: t }); const f = over.f;
  over.f = (x, y, z) => { const [X, , Z] = L.op(x, y, z); return Z < -.25 ? Math.max(f(x, y, z), -.1 - X) : f(x, y, z); }; // op de rug enkel achter de bedekte schouder
  return [stof(L, { dik: .035, hals: [.02, .62], tint: blouse, plooi: uitwaaier({ van: [0, -.8], n: 8, amp: .02, vanaf: .6 }) }), over,
    stof(L, { omtrek: [...rnd, [-1.9, -3.50], [-1.03, HK - 1.55], [-.25, HK - 1.11], [.41, HK - .51], [.70, HK - .02], [.74, HK + .50]], dik: .15, hals: null, tint: rand, veld: () => [-.8, -.6, 0] })];
};

export default {
  88: { naam: 'Nussbaum', inkt: 'oker', kop: ['vrouw', 'mondbreed', 'neusrecht', { gier: 14, knik: 0, schedelB: .64, kaakX: .395, kaakY: -.56, kaak: .108, kinB: .14, kinH: .12, neusZ: .985, punt: .066, vleugel: .052, jukX: .435, juk: .122, brauw: .05, wal: .4, plooi: .5, fisH: .064, S: 106 }], licht: { ...NET, T1: .08 }, mond: { krul: .07 }, wenkbrauw: ['fijn', { dik: 1.5 }], rimpels: { neuslip: .45, kraai: .5 }, haar: ['langvrouw', { lijn: [[0, .66], [14, .62], [28, .52], [42, .34], [54, .14], [64, -.02], [76, -.16], [90, -.24], [110, -.34], [140, -.55], [180, -.65]], dik: .14, hoog: .11, veld: VELD.scheiding(-.3, .2), krul: { sterkte: .55, freq: 5 }, bobbel: [.26, .032], val: { tot: -1.05, uit: .14, dik: .20, golf: 1.5 } }], haarkleur: 'blond', kleed: ['pak', { jas: 'kleur', das: 'geen' }], kraag: ['parels', { laag: -.10 }], motief: [['schijf', { y: 168, r: 136 }], ['ranken', { r: 86, y: 178, kleur: 'i' }]], grond: ['leeg'] },
  89: { naam: 'Peter Singer', inkt: 'zee', kop: ['mager', 'lang', 'voorhoofd', 'oud', 'neusgroot', { gier: 18, knik: 1, oorX: .655, holte: .85 }], licht: NET, ogen: { zwaar: .2 }, wenkbrauw: ['gewoon', { dik: .8 }], haar: ['krans', { dik: .055, hoog: 0, ...GRIJS }], haarkleur: 'grijs', rimpels: { voorhoofd: 3, neuslip: 1.1, kraai: 1, wang: 1 }, mond: { krul: .025 }, kleed: ['hemd', { hemd: 'kleur', open: .16 }], grond: ['leeg'], motief: [balans] },
  90: { naam: 'Judith Butler', inkt: 'pruim', kop: ['smal', 'hoekig', 'neusrecht', 'lipdun', { gier: -14, knik: 1, brauw: .06, adams: 0, halsR: .33, holte: .6, wal: .7, jukX: .42, kaakX: .41, kinB: .15, neusZ: 1.0, slaap: .7, plooi: .8, S: 105 }], licht: { ...NET, T1: .10 }, ogen: { zwaar: .35 }, wenkbrauw: ['recht', { dik: 1.05 }], rimpels: { neuslip: 1, voorhoofd: 1, frons: .8 }, haar: ['scheiding', { kant: 1, lijn: 'punt', dik: .08, hoog: .13, ...GRIJS }], haarkleur: 'grijs', kleed: ['pak', { jas: 'zwart', das: 'open', hemd: 'donker' }], motief: [['masker', { x: 312, y: 80, r: 43 }], ['masker', { x: 86, y: 112, r: 40, droef: true }]] },
  134: { naam: 'Kripke', inkt: 'staal', kop: ['breed', 'neusgroot', 'vol', { gier: 20, knik: 3, wal: 1, S: 104 }], licht: NET, ogen: { zwaar: .45 }, wenkbrauw: ['borstel', { dik: .9 }], haar: ['wild', { lijn: 'hoog', dik: .20, hoog: .11 }], haarkleur: 'grijs', baard: ['lang', { lang: .34, breed: 1.7, punt: .05, dik: [.12, .20], krul: { sterkte: .9, freq: 7 }, bobbel: [.15, .034] }], snor: ['vol', { dik: 1.3 }], rimpels: { voorhoofd: 2 }, kleed: ['trui', { trui: 'donker', kraagje: 'licht' }], motief: [['wereld', { x: 316, y: 58, r: 34 }], ['wereld', { x: 328, y: 154, r: 26, draai: 60 }], ['wereld', { x: 84, y: 60, r: 34, draai: 180 }], ['wereld', { x: 72, y: 160, r: 27, draai: 110 }]] },
  135: { naam: 'Putnam', inkt: 'terracotta', kop: ['oud', 'breed', 'voorhoofd', { gier: -18, knik: 1, wang: .25, holte: .2 }], licht: NET, mond: { krul: .04, glans: 0 }, wenkbrauw: ['boog', { dik: 1.1 }], haar: ['terugwijkend', { lijn: 'hoog', dik: .10, hoog: .03, ...WIT }], haarkleur: 'wit', baard: ['kort', { dik: [.03, .07], ...WIT }], snor: ['vol', { dik: .85, ...WIT }], rimpels: { voorhoofd: 3, kraai: 1.2 }, kleed: ['pak', { jas: 'donker', das: 'open' }], motief: [['wereld', { x: 318, y: 78, r: 36 }], ['wereld', { x: 82, y: 78, r: 36 }]] },
  138: { naam: 'Dennett', inkt: 'olijf', kop: ['vol', 'breed', 'oud', { gier: 16, knik: 1, holte: 0, wang: .30, S: 108 }], licht: NET, bril: { vorm: 'ovaal' }, wenkbrauw: ['zwaar', { dik: .9 }], haar: ['krans', { dik: .02, hoog: 0, ...WIT }], haarkleur: 'wit', baard: ['lang', { lang: .36, breed: 1.65, punt: .1, dik: [.07, .18], bobbel: [.2, .03], golf: .6, ...WIT }], snor: ['vol', { dik: 1.3, ...WIT }], rimpels: { voorhoofd: 2, kraai: 1 }, kleed: ['trui', { trui: 'donker', kraagje: 'licht' }], grond: ['leeg'], motief: [['theater']] },
  139: { naam: 'Chomsky', inkt: 'mos', kop: ['lang', 'oud', 'neusgroot', 'lipdun', { gier: -20, knik: 3, wang: .235, wangY: -.46, kaakX: .405, plooi: 1.2, wal: 1.1 }], licht: { ...NET, T1: .09 }, ogen: { zwaar: .3 }, bril: { vorm: 'ovaal', b: .185, h: .145, dik: .018, y: -.03 }, wenkbrauw: ['gewoon', { dik: .9 }], haar: ['scheiding', { kant: -1, lijn: 'punt', dik: .12, hoog: .12, krul: { sterkte: .35, freq: 5 }, bobbel: [.24, .016], ...GRIJS }], haarkleur: 'grijs', rimpels: { voorhoofd: 2, neuslip: 1.4, wang: 1.2 }, kleed: ['trui', { trui: 'donker', kraagje: 'licht' }], motief: [['boomdiagram']] },
  140: { naam: 'Cornel West', inkt: 'kastanje', huid: 'donker', licht: { ...NET, T1: .10, TH: .84 }, kop: ['afrika', 'smal', { gier: 16, knik: 0 }], bril: { vorm: 'hoorn', dik: .034 }, mond: { krul: .04 }, haar: ['afro', { dik: .36, hoog: .32, tint: 'grijs' }], baard: ['ring', { lang: .16, breed: 1, punt: .4, tint: 'grijs' }], snor: ['vol', { tint: 'zwart', dik: .8 }], kleed: ['pak', { jas: 'donker', vest: 'donker', das: 'stropdas', daskleur: 'donker' }], kraag: [], grond: ['leeg'], motief: [klavier] },
  141: { naam: 'bell hooks', inkt: 'terracotta', huid: 'donker', kop: ['afrika', 'rond', 'vrouw', { gier: -14, knik: 0, wang: .28, wangX: .32, kaakX: .40, kinB: .145, kinH: .125, vleugelX: .110, vleugel: .068, punt: .080, lipBoven: .050, lipOnder: .064, mondB: .235, brauw: .045, halsR: .32, plooi: .7, S: 105 }], licht: { ...NET, TH: .76 }, mond: { krul: .055 }, wenkbrauw: ['boog', { dik: .8 }], haar: ['afro', { dik: .16, hoog: .18 }], kleed: ['trui', { trui: 'donker' }], kraag: [['sjaal', { tint: 'kleur', dik: .15 }]], grond: ['leeg'], motief: [['vlechtwerk']] },
  142: { naam: 'Spivak', inkt: 'leem', huid: 'midden', kop: ['vrouw', 'lipvol', 'ooggroot', { gier: 18, knik: 0, schedelB: .66, jukX: .44, juk: .125, kaakX: .41, kinB: .16, neusZ: .985, punt: .078, vleugelX: .098, vleugel: .060, wal: .8, plooi: .9, halsR: .34 }], licht: { ...NET, TH: .56 }, ogen: { zwaar: .15 }, haar: ['stoppels', { dik: .04, hoog: .045, bobbel: [.09, .008], ...WIT, afstand: 4, lang: [4, 9] }], haarkleur: 'grijs', wenkbrauw: ['boog', { dik: 1.1, licht: null }], rimpels: { neuslip: 1 }, kleed: sari(), motief: [['ballon', { x: 310, y: 72, r: 45, leeg: true }], ['ballon', { x: 84, y: 94, r: 39, spiegel: true }]] },
  143: { naam: 'Edward Said', inkt: 'oker', huid: 'midden', kop: ['smal', 'neusrecht', 'brauwzwaar', { gier: -20, knik: 1, neusZ: 1.02, jukX: .41, kinB: .16, wal: .6 }], licht: NET, wenkbrauw: ['zwaar', { dik: .85 }], haar: ['scheiding', { kant: 1, lijn: 'punt', dik: .10, hoog: .15 }], haarkleur: 'grijs', baard: ['kort', { dik: [.010, .035], rafel: { buitenrand: false } }], snor: ['gewoon', { dik: .9 }], rimpels: { voorhoofd: 1, frons: .8 }, kleed: ['pak', { jas: 'donker', das: 'stropdas' }], grond: ['leeg'], motief: [oostenInLijst] },
  144: { naam: 'Charles Taylor', inkt: 'lavendel', kop: ['lang', 'oud', 'neusgroot', 'brauwzwaar', { gier: 18, knik: 1, kinH: .15, kinB: .17, mondB: .25, S: 109 }], licht: NET, mond: { krul: .04 }, wenkbrauw: ['borstel', { licht: 'wit', lichten: 6, dik: 1.1 }], haar: ['scheiding', { kant: -1, lijn: 'punt', dik: .07, hoog: .11, ...WIT }], haarkleur: 'wit', rimpels: { voorhoofd: 3, neuslip: 1.3, kraai: 1.2, wang: 1 }, kleed: ['pak', { jas: 'donker', das: 'stropdas' }], grond: ['leeg'], motief: [['profielen']] },
  146: { naam: 'Michael Sandel', inkt: 'rood', kop: ['smal', 'voorhoofd', 'neusrecht', 'hoekig', { gier: -18, knik: 1, kaakX: .42, kinB: .18, mondB: .25, wal: .4, masseter: .8 }], licht: { ...NET, T1: .09 }, mond: { krul: .04 }, wenkbrauw: ['recht', { dik: 1.1 }], haar: ['krans', { dik: .055, hoog: .01, boven: [[0, -1], [44, -1], [52, .20], [62, .46], [82, .62], [104, .68], [135, .72], [180, .76]] }], haarkleur: 'grijs', rimpels: { neuslip: .9, voorhoofd: 1 }, kleed: ['pak', { jas: 'donker', das: 'stropdas' }], motief: [hartMetPrijs, ['prijskaart', { x: 80, y: 108, r: 44, draai: -14 }]] },
  147: { naam: 'Amartya Sen', inkt: 'oker', huid: 'midden', kop: ['oud', 'neusgroot', 'neusbreed', { gier: -24, knik: 3, schedelB: .66, wang: .28, wangX: .33, wangY: -.48, holte: .1, kaakX: .435, plooi: 1.2, wal: 1.1, oorX: .655, neusZ: 1.0, S: 109 }], licht: { ...NET, T1: .10 }, mond: { krul: .03 }, haar: ['scheiding', { kant: 1, lijn: 'hoog', dik: .04, hoog: .04, ...GRIJS }], haarkleur: 'grijs', wenkbrauw: ['zwaar', { licht: null, dik: .95 }], rimpels: { voorhoofd: 3, neuslip: 1.3, kraai: 1 }, kleed: ['pak', { jas: 'donker', das: 'stropdas' }], grond: ['lucht'], motief: [['vogel', { x: 312, y: 64, r: 46 }], ['vogel', { x: 88, y: 84, r: 40 }], ['vogel', { x: 324, y: 150, r: 30 }]] },
};
