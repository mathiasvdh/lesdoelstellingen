// 19e eeuw
import { VELD, snor } from '../haar.mjs';
import { KLEED } from '../kleding.mjs';
import { MOTIEF } from '../motief.mjs';

// Geklede jas zonder de opstaande jaskraag, die met lusjes door de revers prikt
const jas = (o = {}) => (L) => KLEED.jas19(L, o).slice(0, -1);
const MOND = { glans: 0 };
const GRIJS = { licht: 1.4, basis: .3 }; // echt grijs haar: veel lichte strengen in de inkt
// Snor die voor een dikke baard uit ligt (z = hoeveel naar voren)
const snorvoor = (o, dz = .12) => (L, P) => { const s = snor(P, o); return [{ ...s, f: (x, y, z) => s.f(x, y, z - dz), veld: (x, y, z, ...n) => s.veld(x, y, z - dz, ...n) }]; };
const RUST = { eiland: [150, 1400, 900] }; // geen losse lichtvlek op de wang in de schaduw
const HELDER = { TH: .29 }; // minder halftoon, zodat de kaak zich aftekent tegen de grond

// Vallende dominostenen in een boog om het hoofd: wat er uit een idee volgt
const stenen = (S, K) => {
  const n = 19; let uit = ''; const vorm = (q, u) => [q(-8 - u, -u), q(8 + u, -u), q(8 + u, 44 + u), q(-8 - u, 44 + u)];
  for (let j = 0; j < n; j++) {
    const t = j / (n - 1); const a = Math.PI * (1.12 - 1.24 * t); const h = a - 1.12 * Math.max(0, 1 - t * 1.6) ** .7;
    const bx = 200 + 108 * Math.cos(a); const by = 186 - 130 * Math.sin(a); const u = [Math.cos(h), -Math.sin(h)]; const v = [-u[1], u[0]];
    const q = (x, y) => [bx + u[0] * y + v[0] * x, by + u[1] * y + v[1] * x]; const p = new K.Pad(); K.poly([q(-6, 21), q(6, 21), q(6, 23.6), q(-6, 23.6)], p);
    for (const [x, y] of j % 2 ? [[0, 11], [-3, 30], [3, 37]] : [[-3, 7], [3, 15], [0, 34]]) K.vlak([q(x - 2.3, y), q(x, y - 2.3), q(x + 2.3, y), q(x, y + 2.3)], p);
    uit += K.V(S, K.poly(vorm(q, 2.2))) + K.V(K.INKT, K.poly(vorm(q, 0))) + K.V(K.PAPIER, p);
  }
  return { svg: uit, vrij: (x, y) => { const r = Math.hypot((x - 200) / 110, (y - 184) / 128); return r > .9 && r < 1.5 && y < 270; } };
};
// Twee spoken die een mens boven zich plaatst: de staat met een kroon, God met een stralenkrans
const spoken = (S, K, k) => {
  const g = MOTIEF.spook(S, { x: 319, y: 140, r: 43 }, k); const h = MOTIEF.spook(S, { x: 90, y: 88, r: 35 }, k); const i = new K.Pad();
  K.poly([[300, 102], [297, 79], [308, 89], [319, 74], [330, 89], [341, 79], [338, 102]], i); const p = new K.Pad();
  for (let j = 0; j < 9; j++) { const a = Math.PI * (1.04 + .115 * j); K.snee(p, 90 + Math.cos(a) * 33, 74 + Math.sin(a) * 36, 90 + Math.cos(a) * 45, 74 + Math.sin(a) * 50, 5, 0); }
  return { svg: g.svg + h.svg + K.V(K.INKT, i) + K.V(K.PAPIER, p), vrij: (x, y) => g.vrij(x, y) || h.vrij(x, y) || Math.hypot(x - 90, y - 76) < 56 || Math.hypot(x - 319, y - 92) < 34 };
};
// Russische kerk met een uivormige koepel, en een gebroken ketting
const kerk = (S, K, k) => {
  const i = new K.Pad(); const p = new K.Pad(); const s = new K.Pad();
  const ui = (x, y, r) => { K.vlak([[x - r * .55, y, 1], [x - r, y - r * .80], [x - r * .72, y - r * 1.55], [x - r * .20, y - r * 2.15], [x, y - r * 2.75, 1], [x + r * .20, y - r * 2.15], [x + r * .72, y - r * 1.55], [x + r, y - r * .80], [x + r * .55, y, 1]], i);
    for (const [f, d] of [[-.52, .20], [-.05, .13]]) K.lint([[x + r * f * .8, y - r * .22, .4], [x + r * f * 1.05, y - r * .85, r * d], [x + r * f * .55, y - r * 1.75, .4]], p);
    const m = y - r * 2.7; const w = Math.max(2.4, r * .12); for (const [x0, y0, x1, y1] of [[0, 0, 0, -r * 1.15], [-r * .32, -r * .72, r * .32, -r * .72], [-r * .17, -r * .98, r * .17, -r * .98], [-r * .24, -r * .46, r * .24, -r * .30]]) K.lint([[x + x0, m + y0, w], [x + x1, m + y1, w]], i); };
  ui(324, 168, 24); K.poly([[310, 164], [338, 164], [338, 206], [310, 206]], i); K.poly([[295, 206], [353, 206], [353, 350], [295, 350]], i); ui(304, 212, 9); ui(344, 212, 9);
  for (const x of [316, 327]) K.vlak([[x, 176], [x + 2.6, 172], [x + 5.2, 176], [x + 5.2, 198, 1], [x, 198, 1]], p); for (const x of [301, 319, 337]) K.vlak([[x, 236], [x + 5, 226], [x + 10, 236], [x + 10, 270, 1], [x, 270, 1]], x === 319 ? s : p);
  const c = MOTIEF.ketting(S, { x: 78, y: 40, r: 34, n: 6, gebroken: 5 }, k);
  return { svg: K.V(K.INKT, i) + K.V(K.PAPIER, p) + K.V(S, s) + c.svg, vrij: (x, y) => x > 276 && y > 70 || c.vrij(x, y) };
};
// Links maan en ster, rechts het raderwerk: berekening verdringt het geheim
const onttovering = (S, K, k) => {
  const d = [MOTIEF.maan(S, { x: 82, y: 106, r: 31, fase: .78 }, k), MOTIEF.ster(S, { x: 112, y: 44, r: 20, punten: 4, kleur: 'p', diep: .30 }, k), MOTIEF.ster(S, { x: 72, y: 178, r: 14, punten: 4, kleur: 'p', diep: .30 }, k), MOTIEF.tandraadjes(S, { plek: [[312, 92, 36], [276, 38, 20], [328, 164, 23]] }, k)];
  return { svg: d.map((q) => q.svg).join(''), vrij: (x, y) => d.some((q) => q.vrij(x, y)) };
};

// Een figuur die van de ene rots naar de andere springt, met zijn baan van stippen over het hoofd
const sprong = (S, K) => {
  const i = new K.Pad(); const p = new K.Pad(); const [X, Y] = [85, 122];
  K.poly([[-10, 238], [88, 240], [98, 264], [80, 304], [103, 364], [90, 500], [-10, 500]], i);
  K.poly([[410, 139], [314, 144], [307, 174], [324, 224], [302, 294], [317, 500], [410, 500]], i);
  for (const l of [[12, 248, 74, 249], [22, 276, 70, 290], [8, 316, 64, 325], [332, 153, 400, 151], [336, 186, 390, 175], [332, 246, 386, 236]]) K.snee(p, ...l, 5);
  const rond = (x, y, r) => K.poly(Array.from({ length: 16 }, (_, n) => [x + r * Math.cos(n * Math.PI / 8), y + r * Math.sin(n * Math.PI / 8)]), p);
  for (const [x, y] of [[126, 66], [160, 44], [200, 33], [242, 38], [282, 62], [314, 100]]) rond(x, y, 5.2);
  rond(X + 10, Y - 33, 8.5);
  for (const l of [[[7, -25, 9], [2, -10, 12], [-4, 6, 10]], [[6, -20, 6], [19, -23, 5.5], [33, -33, 4]], [[4, -20, 6], [-11, -20, 5.5], [-21, -8, 4]], [[-3, 4, 9], [15, 3, 8], [33, 11, 5]], [[-4, 4, 9], [-16, 17, 8], [-35, 20, 5]]]) K.lint(l.map(([x, y, w]) => [X + x, Y + y, w]), p);
  return K.V(K.INKT, i) + K.V(K.PAPIER, p);
};
export default {
  110: { naam: 'Thoreau', inkt: 'mos', kop: ['neushaak', 'neusgroot', 'mondklein', { gier: -20, knik: 1 }], licht: HELDER, ogen: { zwaar: .3 }, wenkbrauw: 'zorg', haar: ['golvend', { lijn: 'laag', dik: .115, hoog: .08, krul: { sterkte: .7, freq: 5 }, bobbel: [.2, .03], veld: VELD.scheiding(.22, .3) }], haarkleur: 'donker', baard: ['rand', { dik: [.06, .11], lang: .16, breed: 1.1, punt: .1 }], kleed: jas({ jas: 'kleur', vest: 'licht', das: 'strik', daskleur: 'donker' }), motief: [['hut', { x: 314, y: 58, r: 39 }], ['munt', { x: 90, y: 60, r: 36, door: true }]] },
  50: { naam: 'Marx', inkt: 'rood', kop: ['breed', 'neusbreed', 'brauwzwaar', { gier: -14, knik: 2 }], wenkbrauw: ['zwaar', { licht: null }], mond: false, haar: ['wild', { lijn: 'hoog', dik: .30, hoog: .11, krul: { sterkte: .5, freq: 4.5 }, bobbel: [.24, .045], veld: VELD.achterover(.9), lang: [18, 64] }], haarkleur: 'wit', baard: ['lang', { lang: .42, breed: 1.85, punt: .15, dik: [.10, .20], krul: { sterkte: .6, freq: 5 }, bobbel: [.20, .03], lip: false }], hoed: snorvoor({ soort: 'vol', tint: 'donker', dik: 1.45 }, .22), kleed: jas({ jas: 'donker', vest: 'donker', das: 'zwart' }), grond: ['leeg'], motief: [['tandrad', { r: 160 }]] },
  51: { naam: 'Engels', inkt: 'kastanje', kop: ['smal', 'lang', 'neusrecht', { gier: 18, knik: 0 }], licht: RUST, mond: MOND, haar: ['scheiding', { kant: 1, lijn: 'inham', dik: .05, hoog: .08 }], haarkleur: 'donker', baard: ['lang', { lang: .58, breed: 1.65, punt: .05, dik: [.08, .17], krul: { sterkte: .35, freq: 5 }, bobbel: [.22, .02] }], snor: ['vol', { dik: 1.2 }], kleed: ['pak', { jas: 'donker', vest: 'donker', das: 'geen', revers: 'breed' }], grond: ['leeg'], motief: [['fabriek']] },
  53: { naam: 'Kierkegaard', inkt: 'lavendel', kop: ['smal', 'jong', 'neusgroot', 'ooggroot', 'lipvol', 'kinspits', { gier: -20, knik: 2 }], licht: HELDER, haar: ['kuif', { dik: .085, hoog: .15, bollen: [[.04, 1.0, .44, .46, .26, .26, .18]], krul: { sterkte: .3, freq: 4 }, bobbel: [.3, .02], veld: VELD.van(-.5, .55, .75) }], haarkleur: 'donker', kleed: jas({ jas: 'donker', vest: 'licht', das: 'plastron' }), grond: ['leeg'], motief: sprong },
  54: { naam: 'Nietzsche', inkt: 'staal', kop: [{ gier: -24, knik: 3, cx: 208, voorhoofd: .03, slaap: .8, brauw: .105, brauwY: .135, brauwZ: .03, kas: .14, neusZ: 1.0, bult: .03, punt: .086, wang: .20, holte: .5, juk: .125, kinB: .24, kinH: .15, kinZ: .60, kuil: .1, halsR: .335 }], licht: { TH: .22 }, wenkbrauw: { haren: 7, p: [[.055, .085, .05], [.16, .135, .088], [.29, .175, .084], [.42, .155, .058], [.54, .085, .010]] }, haar: ['achterover', { lijn: 'inham', dik: .12, hoog: .19 }], haarkleur: 'donker', snor: ['hang', { dik: 1.6, breed: 1.12 }], mond: false, rimpels: { frons: 1 }, kleed: jas({ jas: 'donker', vest: 'kleur', das: 'zwart' }), grond: ['leeg'], motief: [['ringen', { n: 1, van: 1.02, dik: .05, wissel: null, draai: 90 }], ['bergen']] },
  129: { naam: 'Stirner', inkt: 'zee', kop: ['smal', 'voorhoofd', 'kinspits', 'lipdun', { gier: 26, knik: 1, neusZ: 1.0, punt: .068 }], licht: { ...RUST, ...HELDER }, bril: { vorm: 'ovaal', b: .14, h: .095 }, haar: ['hoogvoorhoofd', { dik: .05, hoog: .03, bollen: [[.55, -.20, .02, .09, .36, .15, .08], [-.55, -.20, .02, .09, .36, .15, .08]], ...GRIJS }], haarkleur: 'grijs', baard: null, kleed: jas({ jas: 'donker', vest: 'licht', das: 'zwart' }), motief: spoken },
  130: { naam: 'Dostojevski', inkt: 'oker', kop: ['mager', 'lang', 'oogdiep', 'voorhoofd', 'neusbreed', { gier: -18, knik: 4 }], wenkbrauw: 'zorg', mond: MOND, haar: ['scheiding', { kant: 1, lijn: 'hoog', dik: .05, hoog: .04 }], haarkleur: 'donker', baard: ['lang', { lang: .58, breed: .95, punt: .4, dik: [.03, .11], laag: .5 }], snor: 'vol', rimpels: { voorhoofd: 2, frons: 1, wang: 1 }, kleed: ['pak', { jas: 'grijs', vest: 'donker', das: 'open', revers: 'breed' }], grond: ['regen'], motief: kerk },
  55: { naam: 'Peirce', inkt: 'olijf', kop: ['breed', 'neusrecht', 'oogdiep', 'brauwzwaar', { gier: 16, knik: 1 }], licht: RUST, mond: MOND, haar: ['achterover', { dik: .09, lijn: 'punt' }], haarkleur: 'donker', baard: ['lang', { lang: .44, breed: 1.45, punt: .15, dik: [.09, .16], krul: { sterkte: .8, freq: 6 }, bobbel: [.18, .03] }], snor: 'vol', kleed: ['pak', { jas: 'donker', vest: 'licht', das: 'strik', daskleur: 'donker', revers: 'sjaal' }], grond: ['leeg'], motief: stenen },
  56: { naam: 'William James', inkt: 'zee', kop: ['mager', 'neusrecht', 'voorhoofd', { gier: 18, knik: 1 }], licht: RUST, mond: MOND, wenkbrauw: 'zwaar', haar: ['terugwijkend', { lijn: 'hoog', dik: .05, hoog: .05, ...GRIJS }], haarkleur: 'grijs', baard: ['kort', { dik: [.035, .085], ...GRIJS }], snor: ['vol', { dik: 1.1 }], rimpels: { kraai: 1 }, kleed: ['pak', { jas: 'grijs', vest: 'grijs', das: 'stropdas' }], motief: [['kompas', { x: 94, y: 62, r: 44 }]] },
  111: { naam: 'Simmel', inkt: 'pruim', kop: ['smal', 'neusgroot', 'voorhoofd', { gier: -14, knik: 2, kaakX: .37 }], licht: HELDER, haar: ['hoogvoorhoofd'], haarkleur: 'grijs', baard: ['ring', { lang: .22, breed: .7, punt: .8, dik: [.03, .07] }], snor: ['krul', { dik: 1.2 }], mond: MOND, kleed: ['pak', { jas: 'donker', vest: 'licht', das: 'strik', daskleur: 'donker' }], grond: ['leeg'], motief: [['stad', { hoog: 1.1 }]] },
  112: { naam: 'Max Weber', inkt: 'staal', kop: ['breed', 'hoekig', 'brauwzwaar', { gier: -16, knik: 3, halsR: .44 }], wenkbrauw: 'frons', mond: MOND, haar: ['kort', { lijn: 'inham', dik: .035, hoog: .03 }], haarkleur: 'donker', baard: ['vol', { lang: .12, breed: 1.05, punt: .3, dik: [.04, .10] }], snor: ['vol', { dik: 1.15 }], rimpels: { frons: 1 }, kleed: ['pak', { jas: 'donker', vest: 'donker', das: 'stropdas', daskleur: 'zwart', revers: 'breed' }], motief: onttovering },
  131: { naam: 'Bergson', inkt: 'oker', kop: ['mager', 'voorhoofd', 'ooggroot', 'lipdun', { gier: 18, knik: 1, schedelB: .67 }], licht: HELDER, haar: ['krans', { dik: .035 }], haarkleur: 'grijs', snor: ['borstel', { dik: 1.1, breed: 1.4 }], wenkbrauw: ['zwaar', { licht: null }], rimpels: { voorhoofd: 1 }, kleed: ['pak', { jas: 'donker', vest: 'donker', das: 'stropdas', daskleur: 'donker' }], grond: ['leeg'], motief: [['klok', { uur: 7, min: 52, plaat: 's' }]] },
  66: { naam: 'Frege', inkt: 'lavendel', kop: ['breed', 'neusrecht', { gier: -6, knik: 2 }], mond: MOND, haar: ['kort', { lijn: 'inham', ...GRIJS }], haarkleur: 'grijs', baard: ['lang', { lang: .36, breed: 1.25, punt: .3, dik: [.07, .14], ...GRIJS }], snor: ['vol', { tint: 'donker' }], kleed: ['pak', { jas: 'donker', vest: 'donker', das: 'strik', daskleur: 'donker', revers: 'smal' }], motief: [['ster', { x: 91, y: 66, r: 41, punten: 8, kleur: 'p', diep: .36 }], ['ster', { x: 309, y: 66, r: 41, punten: 8, kleur: 'i', diep: .36 }]] },
  57: { naam: 'Dewey', inkt: 'terracotta', kop: ['lang', 'neusrecht', 'oud', { gier: -12, knik: 3, kinB: .17, holte: .15 }], licht: HELDER, bril: { vorm: 'rond', b: .15, h: .14 }, haar: ['middenscheiding', { dik: .10, hoog: .08, krul: { sterkte: .3, freq: 5 }, bobbel: [.24, .02], ...GRIJS }], haarkleur: 'grijs', snor: ['vol', { dik: 1.3, breed: 1.05 }], mond: MOND, rimpels: { neuslip: 1, voorhoofd: 1 }, kleed: ['pak', { jas: 'grijs', vest: 'donker', das: 'stropdas', daskleur: 'donker' }], motief: [['gereedschap', { x: 312, y: 74, r: 48 }], ['boek', { x: 88, y: 60, r: 40 }]] },
  58: { naam: 'Husserl', inkt: 'kastanje', kop: ['smal', 'lang', 'voorhoofd', 'oud', 'neusrecht', { gier: -18, knik: 3 }], bril: { vorm: 'ovaal', b: .15, h: .11 }, haar: ['hoogvoorhoofd', GRIJS], haarkleur: 'grijs', baard: ['vol', { lang: .28, breed: 1.0, punt: .5, dik: [.04, .12], ...GRIJS }], snor: ['vol', { dik: .9, ...GRIJS }], mond: MOND, kleed: ['pak', { jas: 'donker', vest: 'donker', das: 'strik', daskleur: 'donker' }], motief: [['haakjes', { r: 128 }]] },
};
