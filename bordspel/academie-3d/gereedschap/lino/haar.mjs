// Haar, baard en snor als 3D-vormen op het hoofd, met strengen die eroverheen lopen.
// Een deel is {f, veld, ...}: f = afstandsfunctie in hoofdmaat, veld = kamrichting in hoofdmaat.
// Hoofdmaat: kruin y=1, ogen y=0, kin y=-1; x naar beeldrechts; z naar de kijker.
import { HUIDZ, INKT, PAPIER, Pad, STD, V, deelvlak, ell, gelijk, glad, grens, guts, hoofd, kap, klem, mix, smax, smin, tussen, zichtveld } from './kit.mjs';
import { graveer, tint } from './gravure.mjs';

const { abs, atan2, cos, hypot, max, min, sin, PI } = Math;
const az = (x, z) => atan2(abs(x), z) * 180 / PI;

// ---- kamrichtingen -------------------------------------------------------------------------
export const VELD = {
  naar: (a, b, c) => (x, y, z) => [a - x, b - y, c - z],
  van: (a, b, c) => (x, y, z) => [x - a, y - b, z - c],
  langs: (a, b, c) => () => [a, b, c],
  achterover: (val = .45) => (x) => [.2 * x, -val * abs(x) / .6, -1],
  vooruit: () => (x, y) => [.15 * x, y > .55 ? -.25 : -1, y > .55 ? 1 : .35],
  scheiding: (x0 = -.25, achter = .35) => (x, y) => { const s = x < x0 ? -1 : 1; return [s * (y > .2 ? 1 : .15), -.3 - 2.4 * max(0, abs(x - x0) - .22), -achter]; },
  neer: (uit = .15) => (x) => [x * uit, -1, 0],
};
// golf of krul: draai de richting rond de huid heen
const ruis = (x, y, z, f) => sin(f * x + 1.3 * sin(f * .7 * y + 2)) + sin(f * 1.1 * y + 1.7 * sin(f * .6 * z + 1)) + sin(f * .9 * z + 1.1 * sin(f * .8 * x));
export const draai = (veld, sterkte, freq) => (x, y, z, nx, ny, nz) => {
  const v = veld(x, y, z, nx, ny, nz); const a = sterkte * ruis(x, y, z, freq) / 2; const c = cos(a); const s = sin(a);
  const k = v[0] * nx + v[1] * ny + v[2] * nz; const t = [v[0] - k * nx, v[1] - k * ny, v[2] - k * nz];
  const u = [ny * t[2] - nz * t[1], nz * t[0] - nx * t[2], nx * t[1] - ny * t[0]];
  return [t[0] * c + u[0] * s, t[1] * c + u[1] * s, t[2] * c + u[2] * s];
};
// lokken: ribbels dwars op de kamrichting, zodat het licht breekt
const ribbel = ({ as = 'y', n = 16, amp = .012, golf = 0 } = {}) => (as === 'z'
  ? (x, y, z) => amp * cos(n * atan2(x, y + .35) + golf * sin(5 * z)) : as === 'x'
    ? (x, y, z) => amp * cos(n * atan2(z, y + .3) + golf * sin(5 * x)) : (x, y, z) => amp * cos(n * atan2(x, z + .05) + golf * sin(5 * y)));
const bobbel = (maat, amp) => { const f = PI / maat; return (x, y, z) => amp * sin(f * x + 1.1 * sin(f * .5 * y)) * sin(f * y + 1.2 * sin(f * .5 * z)) + amp * .6 * sin(f * z + sin(f * .6 * x)); };

// ---- haargrenzen: hoogte van de haarlijn per hoek (0 = voor, 90 = opzij, 180 = achter) ------
export const LIJN = {
  normaal: [[0, .60], [18, .60], [34, .56], [46, .42], [56, .22], [64, .06], [72, -.10], [82, -.18], [88, -.02], [96, .12], [110, .06], [122, -.25], [140, -.50], [180, -.62]],
  laag: [[0, .53], [20, .545], [34, .52], [45, .40], [55, .22], [64, .04], [72, -.10], [82, -.18], [88, -.02], [96, .12], [110, .06], [122, -.25], [140, -.50], [180, -.62]],
  punt: [[0, .52], [8, .57], [20, .66], [32, .66], [44, .50], [54, .28], [63, .08], [72, -.10], [82, -.18], [88, -.02], [96, .12], [110, .06], [122, -.25], [140, -.50], [180, -.62]],
  inham: [[0, .62], [12, .66], [24, .82], [34, .86], [44, .70], [54, .40], [62, .16], [72, -.08], [82, -.16], [88, -.02], [96, .12], [110, .06], [122, -.25], [140, -.50], [180, -.62]],
  hoog: [[0, .80], [15, .82], [30, .84], [42, .70], [52, .44], [62, .18], [72, -.06], [82, -.16], [88, -.02], [96, .12], [110, .06], [122, -.25], [140, -.50], [180, -.62]],
  vrouw: [[0, .62], [12, .60], [26, .52], [40, .38], [52, .20], [62, .02], [74, -.14], [90, -.24], [110, -.34], [140, -.55], [180, -.65]],
  pony: [[0, .31], [20, .30], [36, .27], [48, .14], [60, -.04], [74, -.22], [90, -.32], [110, -.40], [140, -.55], [180, -.65]],
};

/**
 * Haar op het hoofd.
 *  lijn      naam uit LIJN of een eigen lijst; verhoog: verschuif de haarlijn vooraan omhoog
 *  dik, hoog volume opzij en bovenop
 *  boven     lijst [[hoek,y]..]: enkel haar onder deze lijn (kale kruin). 'krans' is een kant-en-klare lijst
 *  bollen    extra volumes [[x,y,z,rx,ry,rz,overgang],...], niet door de haarlijn afgesneden
 *  val       lang haar: {tot: y van het einde, uit: naar buiten, dik, z, kanten:[-1,1], golf}
 *  veld      kamrichting; krul: {sterkte, freq}; ribbel: {as,n,amp,golf}; bobbel: [maat, amp]
 */
export function haar(P0, { lijn = 'normaal', verhoog = 0, dik = .06, hoog = .06, boven = null, bollen = [], val = null, veld = VELD.scheiding(), krul = null, ribbel: rib = {}, bobbel: bob = null, rond = .035, ...rest } = {}) {
  const P = { ...STD, ...P0 };
  let l = typeof lijn === 'string' ? LIJN[lijn] : lijn;
  if (verhoog) l = l.map(([a, y]) => [a, a < 58 ? y + verhoog * (1 - a / 58) : y]);
  const g = grens(l);
  const b = boven === 'krans' ? [[0, -1], [52, -1], [60, .02], [68, .24], [82, .38], [104, .46], [135, .54], [180, .60]] : boven;
  const gb = b ? grens(b) : null;
  const r = rib ? ribbel(rib) : null; const o = bob ? bobbel(...bob) : null;
  const f = (x, y, z) => {
    let d = smin(ell(x, y, z, 0, .31 + hoog * .5, -.10, P.schedelB + dik, P.schedelH + hoog, P.schedelZ + dik), ell(x, y, z, 0, .36, .22 + P.voorhoofd, .57 + dik * .8, .46 + hoog, .50 + dik * .6), .16);
    if (d < .5) d = smax(d, (g(x, z) - y) * .7, rond);
    if (gb && d < .5) d = smax(d, (y - gb(x, z)) * .7, rond);
    for (const q of bollen) d = smin(d, ell(x, y, z, q[0], q[1], q[2], q[3], q[4], q[5]), q[6] ?? .12);
    if (val) {
      const { tot = -1.3, uit = .06, dik: vd = .17, z: vz = -.08, kanten = [-1, 1], naar = 0 } = val;
      for (const s of kanten) {
        const e = min(kap(x, y, z, s * .56, .22, vz, s * (.66 + uit * .4), -.42, vz + .02, vd * .8, vd), kap(x, y, z, s * (.66 + uit * .4), -.42, vz + .02, s * (.62 + uit), tot, vz + .10 + naar, vd, vd * .78));
        d = smin(d, e, .14);
      }
      if (val.achter !== false) d = smin(d, ell(x, y, z, 0, (tot - .2) / 2, -.42, .62 + uit * .6, abs(tot + .2) / 2 + .30, .26), .12);
    }
    if (d < .12) { if (r) d -= r(x, y, z); if (o) d -= o(x, y, z); }
    return d;
  };
  let v = veld;
  if (val) { const v0 = veld; const gf = val.golf ?? .5; v = (x, y, z, ...n) => { const a = v0(x, y, z, ...n); const t = glad(.10, -.30, y); return [mix(a[0], x * .10 + gf * .5 * sin(5.5 * y + 2), t), mix(a[1], -1, t), mix(a[2], 0, t)]; }; }
  if (krul) v = draai(v, krul.sterkte ?? 1, krul.freq ?? 6);
  return { f, veld: v, soort: 'haar', ...rest };
}

// ---- baard en snor ---------------------------------------------------------------------------
/**
 *  soort   'stoppels' | 'kort' | 'vol' | 'lang' | 'sik' (enkel kin) | 'ring' (zonder wangen) | 'rand' (kinrand, geen snor)
 *  lang    verlenging onder de kin; breed: breedte onderaan (1 = kaak); punt: 0 breed, 1 spits
 *  dik     dikte op wang en kin [wang, kin]; laag: wanglijn lager (0..1)
 */
export function baard(P0, { soort = 'vol', lang = .25, breed = 1, punt = .4, dik = null, laag = 0, veld = null, krul = null, golf = .25, ribbel: rib = { n: 15, amp: .014 }, bobbel: bob = null, lip = true, ...rest } = {}) {
  const P = { ...STD, ...P0 }; const F = hoofd(P);
  const D = dik || { stoppels: [.012, .016], kort: [.025, .045], vol: [.05, .13], lang: [.05, .13], sik: [.02, .06], ring: [.03, .07], rand: [.05, .10] }[soort];
  const W = soort === 'sik' ? [[0, -.70], [12, -.70], [22, -.80], [32, -1.0], [60, -1.4], [180, -1.5]]
    : soort === 'ring' ? [[0, -.46], [16, -.46], [23, -.52], [31, -.66], [42, -.84], [60, -1.0], [180, -1.2]]
      : soort === 'rand' ? [[0, -.88], [16, -.86], [30, -.74], [44, -.56], [58, -.34], [68, -.14], [76, .04], [86, .04], [96, -.3], [180, -.8]]
        : [[0, -.455], [14, -.455], [21, -.50], [29, -.45], [40, -.32], [52, -.20], [64, -.08], [74, .03], [84, .03], [96, -.25], [120, -.6], [180, -.9]];
  const w = grens(W.map(([a, y]) => [a, a > 18 && a < 70 ? y - laag * .22 : y]));
  const r = rib ? ribbel({ as: 'y', ...rib }) : null; const o = bob ? bobbel(...bob) : null;
  const my = P.mondY; const kz = P.kinZ; const ky = P.kinY; const L = soort === 'stoppels' || soort === 'kort' ? 0 : lang;
  const f = (x, y, z) => {
    if (y > .25 || y < ky - .6 - L * 1.3 && L > 0) return .4;
    const a = az(x, z);
    let d = F(x, y, z) - mix(D[0], D[1], glad(-.30, ky, y));
    if (L > 0) {
      const onder = ky - .06 - L; const bx = .34 * breed; const bp = mix(bx * .85, .07, punt);
      d = smin(d, kap(x * .92, y, z, 0, ky + .10, kz - .20, 0, onder + bp, kz - .20 + min(.2, L * .25), bx, bp), .18);
    }
    d = smax(d, (y - w(x, z)) * .75, .035);
    if (lip) d = smax(d, -ell(x, y, z, 0, my - .012, .86, .185, .062, .30), .025);
    if (r && d < .1) d -= r(x, y, z) * glad(-.2, -.6, y); if (o && d < .1) d -= o(x, y, z);
    void a; return d;
  };
  const pt = ky - .2 - L * 1.25;
  let v = veld || ((x, y, z) => { const s = glad(-.5, pt, y) * punt; return [mix(x * .42, -x * 1.1, s) + golf * .4 * sin(7 * y + 4 * x), -1, .12]; });
  if (krul) v = draai(v, krul.sterkte ?? 1, krul.freq ?? 7);
  return { f, veld: v, soort: 'baard', ...rest };
}

export function snor(P0, { soort = 'gewoon', dik = 1, breed = 1, hoog = 0, lang = 0, ribbel: rib = null, krul = null, ...rest } = {}) {
  const P = { ...STD, ...P0 }; const F = hoofd(P); const m = (P.neusY - .105 + P.mondY + .035) / 2 + hoog;
  const K = {
    gewoon: [[.015, .012, .050], [.15, -.018, .052], [.29, -.105, .016]],
    dun: [[.02, -.010, .020], [.14, -.022, .024], [.25, -.065, .008]],
    vol: [[.015, .010, .066], [.17, -.040, .074], [.34, -.175, .026]],
    hang: [[.015, .000, .076], [.18, -.075, .100], [.33, -.270, .046]],
    lang: [[.015, .010, .050], [.20, -.050, .052], [.33, -.26, .040], [.34, -.60, .016]],
    krul: [[.015, .005, .050], [.19, -.045, .052], [.34, -.030, .030], [.42, .060, .012]],
    borstel: [[.01, .000, .046], [.07, -.004, .048], [.125, -.014, .040]],
    sikkel: [[.015, .010, .040], [.18, -.030, .040], [.30, -.13, .030], [.33, -.26, .012]],
  }[soort].map(([x, y, q], i, a) => [x * breed, m + y - lang * (i / (a.length - 1)) ** 2, q * dik]);
  const N = K.map(([x, y, q]) => [x, y, HUIDZ(F, x, y) + q * .30, q]);
  const r = rib ? ribbel(rib) : (x, y) => .006 * cos(26 * atan2(y - m - .25, abs(x) + .02));
  const f = (x, y, z) => {
    const ax = abs(x); if (y > m + .3 || y < m - 1.1 || z < .1) return .4;
    let d = 9; for (let i = 1; i < N.length; i++) { const a = N[i - 1]; const b = N[i]; d = smin(d, kap(ax, y, z, a[0], a[1], a[2], b[0], b[1], b[2], a[3], b[3]), .03); }
    return d < .1 ? d - r(x, y, z) : d;
  };
  const veld0 = (x, y) => { const ax = abs(x); let i = 1; while (i < N.length - 1 && ax > N[i][0]) i++; const a = N[i - 1]; const b = N[i]; const s = x < 0 ? -1 : 1; return [s * (b[0] - a[0] + .02), b[1] - a[1] - .05 - (m + .02 - y) * .35, b[2] - a[2]]; };
  return { f, veld: krul ? draai(veld0, krul.sterkte ?? .8, krul.freq ?? 9) : veld0, soort: 'snor', ...rest };
}

// ---- tekenen ---------------------------------------------------------------------------------
const zichtbaar = (k, nr) => (x, y) => { const i = k.ix(x, y); return i >= 0 && k.deel.id[i] === nr && k.deel.toon[i] >= 0 && (k.huid.toon[i] < 0 || k.huid.diep[i] > k.deel.diep[i] - .012); };
// richting van de kam in het beeld
export const kamRichting = (k, veld) => (x, y) => {
  const i = k.ix(x, y); if (i < 0 || k.deel.toon[i] < 0) return null;
  const { R, deel: D } = k; const p = [D.pos[i * 3], D.pos[i * 3 + 1], D.pos[i * 3 + 2]]; const q = [D.nm[i * 3], D.nm[i * 3 + 1], D.nm[i * 3 + 2]];
  const n = [0, 1, 2].map((j) => R[0][j] * q[0] + R[1][j] * q[1] + R[2][j] * q[2]);
  const v = veld(p[0], p[1], p[2], n[0], n[1], n[2]); const s = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
  const t = [v[0] - s * n[0], v[1] - s * n[1], v[2] - s * n[2]];
  const X = R[0][0] * t[0] + R[0][1] * t[1] + R[0][2] * t[2]; const Y = -(R[1][0] * t[0] + R[1][1] * t[1] + R[1][2] * t[2]); const l = hypot(X, Y);
  return l < 1e-4 ? null : [X / l, Y / l];
};
// korte strengen die over de rand van het haar steken, zodat de rand niet geknipt oogt
export function rafels(k, nr, veld, { kleur = INKT, d = 7, in: binnen = 7, uit = [2, 6], dik = 2.2, kans = .85, huidrand = true, buitenrand = true } = {}) {
  const pad = new Pad(); const D = k.deel; const H = k.huid; const r = kamRichting(k, veld);
  const veldf = (i) => (D.toon[i] < 0 ? D.rand[i] : D.id[i] !== nr ? -1 : H.toon[i] < 0 ? D.rand[i] : min(D.rand[i], (H.diep[i] - D.diep[i] + .012) * 60));
  for (const c0 of k.lijn(veldf, 60, 3)) {
    const c = gelijk(c0, d); const n = c.length;
    c.forEach((q, i) => {
      if (tussen(0, 1) > kans) return;
      const a = c[(i + n - 1) % n]; const b = c[(i + 1) % n]; const l = hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = (b[1] - a[1]) / l; let ny = -(b[0] - a[0]) / l;
      const j = k.ix(q[0] + nx * 3, q[1] + ny * 3); if (j >= 0 && veldf(j) >= 0) { nx = -nx; ny = -ny; }
      const buiten = k.ix(q[0] + nx * 4, q[1] + ny * 4); const ophuid = buiten >= 0 && H.toon[buiten] >= 0;
      if (ophuid ? !huidrand : !buitenrand) return;
      const e = r(q[0] - nx * 3, q[1] - ny * 3) || r(q[0] - nx * 6, q[1] - ny * 6); if (!e) return;
      let s = e[0] * nx + e[1] * ny; if (abs(s) < .22) return; const z = s < 0 ? -1 : 1; s = abs(s);
      const U = tussen(...uit) * klem(s * 1.4, .4, 1); const ex = e[0] * z; const ey = e[1] * z; const bo = tussen(-.12, .12);
      const pt = (t, w) => [q[0] + ex * t - ey * t * t * bo * .06, q[1] + ey * t + ex * t * t * bo * .06, w];
      guts([pt(-binnen, dik), pt(-binnen * .4, dik), pt(0, dik * .95), pt(U * .5, dik * .6), pt(U, .3)], pad);
    });
  }
  return V(kleur, pad);
}
/**
 * Stof: een vlak met lange, spits toelopende sneden langs de plooien.
 *  groef(x,y,z)  -1 in het dal van een plooi, 1 op de rug; zone(x,y,z) 0..1: waar mag er gesneden worden
 *  kans          aandeel sneden in de steunkleur; naad: kleur van het lijntje rond het deel
 */
const STOF = {
  donker: (S) => ({ grond: INKT, licht: PAPIER, half: S, kans: .42, drempel: [.18, 0, .74], dik: [.8, 4.2], afstand: 8.4 }),
  zwart: (S) => ({ grond: INKT, licht: S, half: S, kans: .5, drempel: [.26, 0, .85], dik: [.7, 2.8], afstand: 9 }),
  grijs: (S) => ({ grond: INKT, licht: PAPIER, half: S, kans: .3, drempel: [.05, 0, .5], dik: [1, 3], afstand: 5 }),
  licht: (S) => ({ grond: PAPIER, licht: INKT, half: S, kans: .55, keer: true, drempel: [.46, 0, 1.0], dik: [.7, 3.6], afstand: 7.5 }),
  kleur: (S) => ({ grond: S, licht: INKT, half: PAPIER, kans: .001, keer: true, drempel: [.40, 0, 1.0], dik: [.7, 3.8], afstand: 7, glans: true }),
};
STOF.wit = STOF.licht; STOF.blond = STOF.kleur;
export function snijStof(k, nr, steun, { tint: tn = 'donker', veld = VELD.neer(), lang = [70, 190], rand = null, naad = null, licht = 1, meest = 260, snede = null, groef = null, zone = null, dal = null, ...eigen } = {}) {
  if (!k.deel) return '';
  const T = { ...STOF[tn](steun), ...eigen, ...(snede ? { dik: snede } : {}) }; const ri = kamRichting(k, veld); const D = k.deel;
  const op = (f) => (x, y) => { const i = k.ix(x, y); return f(D.pos[i * 3], D.pos[i * 3 + 1], D.pos[i * 3 + 2]); };
  const g = groef && op(groef); const z = zone && op(zone);
  const lt = (x, y) => {
    let t = max(0, D.toonOp(x, y)) * licht; const b = z ? z(x, y) : 1;
    if (T.keer) { t = klem(t * 1.25, 0, 1); if (g) t *= 1 - .62 * glad(.1, -.85, g(x, y)); return 1 - (1 - t) * b; }
    return (g ? t * (.22 + .78 * glad(-.25, .7, g(x, y))) : t) * b;
  };
  const vlak = String(deelvlak(k, nr)); if (!vlak) return '';
  const uit = []; const om = rand ?? (T.grond === INKT ? 1.8 : 2.2);
  if (om) uit.push(V(naad ?? (T.grond === INKT ? steun : INKT), deelvlak(k, nr, { uit: om })));
  uit.push(V(T.grond, vlak));
  const basis = { binnen: zichtbaar(k, nr), richting: ri, lang, meest, afstand: T.afstand, kort: 12, stop: .5 };
  // het dal van een diepe plooi als doorlopende lijn
  if (groef && dal) { const v = zichtveld(k, nr); uit.push(V(T.grond === INKT ? steun : INKT, k.vorm((i) => (v[i] < 0 ? v[i] : min(v[i] - .6, (-(dal - .10 * D.t[i]) - groef(D.pos[i * 3], D.pos[i * 3 + 1], D.pos[i * 3 + 2])) * 9)), { min: 14, eps: .4 }))); }
  const s = graveer({ ...basis, licht: lt, dik: T.dik, drempel: T.drempel, keer: T.keer, kans: T.kans });
  if (T.glans) { const h = graveer({ ...basis, licht: (x, y) => max(0, D.toonOp(x, y)) * (g ? .5 + .5 * g(x, y) : 1) * (z ? z(x, y) : 1), afstand: T.afstand * 1.9, dik: [.6, 2.6], drempel: [.46, 0, .9], kans: .001, meest: 60 }); uit.push(V(PAPIER, h.licht)); }
  uit.push(V(T.half, s.half), V(T.licht, s.licht));
  return uit.join('');
}
/** Snijdt deel nr van het hoofd k. o: tint, veld, afstand, lang, dik, rafel ({} of false), licht (factor), meest */
export function snijDeel(k, nr, steun, { tint: tn = 'donker', veld = VELD.neer(), lang = [18, 70], rafel = {}, rand = null, licht = 1, basis = 0, meest = 420, snede = null, groef = null, ...eigen } = {}) {
  if (!k.deel) return '';
  const T = { ...tint(tn === 'kleur' && eigen.soort === 'hoed' ? 'blond' : tn, steun), ...eigen, ...(snede ? { dik: snede } : {}) }; const ri = kamRichting(k, veld); const lt = (x, y) => max(0, k.deel.toonOp(x, y)) * licht + basis;
  const vlak = String(deelvlak(k, nr)); if (!vlak) return '';
  const uit = []; const om = rand ?? (T.grond === INKT ? 0 : 2.2);
  if (rafel) uit.push(rafels(k, nr, veld, { kleur: T.grond === INKT ? INKT : T.grond, ...rafel }));
  if (om) uit.push(V(INKT, deelvlak(k, nr, { uit: om })));
  uit.push(V(T.grond, vlak));
  // dalen tussen windingen of rollen als doorlopende lijn, dikker in de schaduw
  if (groef) { const v = zichtveld(k, nr); const Q = k.deel; uit.push(V(T.grond === INKT ? steun : INKT, k.vorm((i) => (v[i] < 0 ? v[i] : min(v[i] + .4, (-.93 + .30 * (1 - klem(Q.t[i] * 1.3, 0, 1)) - groef(Q.pos[i * 3], Q.pos[i * 3 + 1], Q.pos[i * 3 + 2])) * 9)), { min: 10, eps: .4 }))); }
  const g = graveer({ binnen: zichtbaar(k, nr), richting: ri, licht: lt, lang, meest, afstand: T.afstand, dik: T.dik, drempel: T.drempel, keer: T.keer, ...(eigen.ruw ? { ruw: eigen.ruw } : {}) });
  uit.push(V(T.half, g.half), V(T.licht, g.licht));
  if (T.glans) { const h = graveer({ binnen: zichtbaar(k, nr), richting: ri, licht: lt, lang: [lang[0], lang[1] * .7], afstand: T.afstand * 1.8, dik: [.6, 1.9], drempel: [T.glans[0], T.glans[0], T.glans[1]], meest: 120 }); uit.push(V(PAPIER, h.licht)); }
  return uit.join('');
}
