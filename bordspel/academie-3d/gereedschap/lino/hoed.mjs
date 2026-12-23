// Hoofddeksels en pruiken als 3D-vormen (hoofdmaat), en brillen als lijn voor de ogen.
import { INKT, PAPIER, Pad, STD, V, ell, glad, grens, kap, klem, lint, lijnOp, mix, smax, smin, snee, vlak } from './kit.mjs';
import { VELD, haar } from './haar.mjs';

const { abs, atan2, cos, hypot, max, min, sin, PI } = Math;
const vouw = (f) => { const c = cos(f); return c > 0 ? c ** .8 : -((-c) ** 1.4); };
const schedel = (P, dik, hoog) => (x, y, z) => ell(x, y, z, 0, .31 + hoog * .5, -.10, P.schedelB + dik, P.schedelH + hoog, P.schedelZ + dik);
const om = (helling = 0) => (x, y, z) => [z, helling * x, -x];

export const HOED = {
  /** Tulband. hoog/breed: volume; n: windingen; kruis: windingen kruisen vooraan; punt: mutsje dat bovenuit steekt; staart: -1, 1 of 0 */
  tulband(P0, { hoog = .30, breed = .20, n = 5, kruis = true, amp = .035, punt = 0, staart = 0, rand = .40, tint = 'wit', punttint = 'kleur' } = {}) {
    const P = { ...STD, ...P0 }; const g = grens([[0, rand], [45, rand - .08], [75, rand - .24], [100, rand - .34], [140, rand - .50], [180, rand - .60]]);
    const fase = (x, y, z) => { const h = y - .28; return kruis ? 2 * PI * n * (h * .62 + (z > 0 ? .30 : .12) * abs(x) * (x < .06 ? 1 : -1) * .9) : 2 * PI * n * (h * .75 + .22 * x); };
    const d = [{ groef: (x, y, z) => cos(fase(x, y, z)), f: (x, y, z) => { let e = ell(x, y, z, 0, .50 + hoog * .32, -.10, P.schedelB + breed, .46 + hoog * .75, P.schedelZ + breed * .8); if (e > .4) return e - .06; e = smax(e, (g(x, z) - y) * .7, .06); return e < .15 ? e - amp * vouw(fase(x, y, z)) : e; }, veld: (x, y, z) => { const s = kruis ? (x < .06 ? -1 : 1) * (z > 0 ? 1 : .4) : -.35; return [abs(z) + .25, s * .48 * (abs(z) + .25), -x * .6]; }, tint, afstand: 5.5, lang: [24, 90], soort: 'hoed' }];
    if (punt) d.push({ f: (x, y, z) => ell(x, y, z, 0, .92 + hoog * .7, -.10, .30, .16 + punt, .32), veld: VELD.naar(0, 1.6 + hoog + punt, -.1), tint: punttint, soort: 'hoed' });
    if (staart) { const s = staart; d.push({ f: (x, y, z) => { if (y > .7 || y < -2) return .3; const e = kap(x, y, (z + .02) * 1.0, s * .62, .22, -.12, s * .74, -1.45, .10, .09, .135); return e - .012 * cos(26 * (x - s * .68)); }, veld: () => [s * .07, -1, .1], tint, afstand: 6, lang: [40, 120], soort: 'hoed' }); }
    return d;
  },
  /** Kap of sluier rond het hoofd: laat het gelaat vrij. val: hoe laag de stof hangt; wijd: afstand tot het hoofd; opening, top: breedte en hoogte van het gelaat */
  sluier(P0, { val = -1.5, wijd = .13, opening = .54, top = .62, n = 9, amp = .040, tint = 'donker' } = {}) {
    const P = { ...STD, ...P0 }; const g = (x, y, z) => vouw(n * atan2(x, z + .3) + .7 * sin(2.4 * y));
    return [{ f: (x, y, z) => {
      if (y < val - .5) return .4;
      let e = schedel(P, wijd, wijd)(x, y, z); e = smin(e, kap(x, y, z, 0, 0, -.18, 0, val + .3, -.26, P.schedelB + wijd * .8, P.schedelB + wijd + .22), .22);
      if (e > .4) return e - .06;
      const open = hypot(x / opening, (y + .10) / (y > -.10 ? top + .10 : 9)) - 1;
      e = smax(e, z > -.12 ? -open * .42 : -.4, .04); e = smax(e, (val - y) * .8, .04);
      return e < .15 ? e - amp * g(x, y, z) * glad(.62, -.1, y) : e;
    }, groef: (x, y, z) => g(x, y, z) * glad(.62, -.1, y), veld: (x, y) => (y > .55 ? [x * 1.6, -.5, -.6] : [x * .22, -1, 0]), tint, lang: [60, 190], soort: 'stof' }];
  },
  /** Witte doek strak rond gelaat en hals, onder een sluier */
  wimpel(P0, { opening = .44, top = .50, val = -1.80, tint = 'licht' } = {}) {
    const P = { ...STD, ...P0 }; const g = (x, y, z) => vouw(7 * atan2(x, z + .2) + 1.4 * sin(3 * y + 2 * x)) * glad(-.55, -.95, y);
    return [{ f: (x, y, z) => {
      if (y > .9 || y < val - .4) return .4;
      let e = smin(schedel(P, .035, .02)(x, y, z), kap(x, y, z, 0, -.42, .10, 0, val, -.12, .55, .66), .2); e = smax(e, (val - y) * .8, .04);
      if (z > -.1) e = smax(e, -(hypot(x / opening, (y + .16) / (y > -.16 ? top + .16 : .84)) - 1) * .40, .03);
      return e < .12 ? e - .030 * g(x, y, z) : e;
    }, groef: g, veld: (x, y) => [x * .5 + .25 * sin(4 * y), -1, 0], tint, afstand: 9, lang: [26, 80], soort: 'stof' }];
  },
  /** Linnen muts met geplooide rand (18e en 19e eeuw). lint: strik onder de kin in de steunkleur */
  kanten(P0, { wijd = .10, opening = .56, top = .60, onder = -.62, tint = 'licht', linten = true } = {}) {
    const P = { ...STD, ...P0 }; const S = schedel(P, wijd, wijd + .05); const rand = (x, y) => hypot(x / opening, (y + .06) / (top + .06)) - 1;
    const hoek = (x, y) => atan2(x, y + .06);
    const d = [{ f: (x, y, z) => { if (y < onder - .3) return .4; let e = S(x, y, z); if (e > .4) return e - .05; const r = rand(x, y); e -= .05 * glad(.34, .05, abs(r - .12)) * (z > -.2 ? 1 : 0); e = smax(e, z > -.15 ? -r * .42 : -.4, .02); e = smax(e, (onder - .12 * z - y) * .8, .04); return e < .14 ? e - .020 * cos(26 * hoek(x, y)) * glad(.42, .0, r) * (z > -.3 ? 1 : 0) - .012 * vouw(8 * atan2(x, z + .3) + y) : e; }, groef: (x, y, z) => (rand(x, y) < .36 && z > -.3 ? cos(26 * hoek(x, y)) : .4), veld: (x, y, z) => (rand(x, y) < .4 ? [x, y + .06, 0] : [x * 1.2, y - .2, -z - .4]), tint, afstand: 7, lang: [10, 60], soort: 'stof' }];
    if (linten) d.push({ f: (x, y, z) => { if (y > -.2 || y < -1.0) return .3; const F = hypot(abs(x) - mix(.50, .10, klem((-.35 - y) / .62, 0, 1)), 0); return max(F - .055, abs(z - mix(.16, .50, klem((-.35 - y) / .62, 0, 1))) - .06, -1.0 - y) * .7; }, veld: (x) => [x < 0 ? 1 : -1, -1.4, 0], tint: 'kleur', afstand: 7, soort: 'stof' });
    return d;
  },
  /** Geleerdenmuts met neergeslagen rand (Erasmus, More) */
  muts(P0, { hoog = .10, rand = .52, flap = .55, breed = .10, tint = 'donker' } = {}) {
    const P = { ...STD, ...P0 }; const g = grens([[0, rand], [40, rand - .08], [62, rand - .30], [78, rand - flap * .9], [100, rand - flap * 1.15], [130, rand - flap * 1.1], [180, rand - flap]]);
    return [{ f: (x, y, z) => { let e = smin(schedel(P, .10, .06)(x, y, z), ell(x, y, z, 0, .86, -.08, .62 + breed, .16 + hoog, .72 + breed), .10); e = smax(e, (g(x, z) - y) * .7, .04); return e < .1 ? e - .012 * vouw(9 * atan2(x, z) + 3 * y) : e; }, veld: (x, y, z) => (y > .8 ? [z, 0, -x] : [x * .2, -1, 0]), tint, afstand: 6.5, lang: [16, 50], soort: 'hoed' }];
  },
  /** Baret of platte muts, schuin. kant: naar welke zijde ze zakt */
  baret(P0, { kant = 1, breed = .22, hoog = .16, rand = .62, tint = 'donker' } = {}) {
    const P = { ...STD, ...P0 }; const g = grens([[0, rand], [60, rand - .14], [100, rand - .26], [180, rand - .3]]);
    return [{ f: (x, y, z) => { const a = -.24 * kant; const X = x * cos(a) - (y - .8) * sin(a); const Y = x * sin(a) + (y - .8) * cos(a); let e = smin(ell(X, Y, z, kant * .10, .06, -.06, P.schedelB + breed, hoog, P.schedelZ + breed * .8), schedel(P, .06, .03)(x, y, z), .07); e = smax(e, (g(x, z) - y) * .7, .03); return e; }, veld: (x, y, z) => [z + .3, 0, -x], tint, afstand: 6, lang: [18, 60], soort: 'hoed' }];
  },
  /** Hoed met rand. hoog: bol, wijd: rand */
  hoed(P0, { hoog = .55, wijd = .42, y0 = .56, rond = .5, helling = .06, tint = 'donker', lint: band = 'licht' } = {}) {
    const P = { ...STD, ...P0 }; const B = P.schedelB + .07; const Z = P.schedelZ + .05;
    const plat = (x, y, z) => y - y0 - helling * z - .10 * (x / (B + wijd)) ** 2;
    const d = [{ f: (x, y, z) => { const r = hypot(x / (B + wijd), (z + .1) / (Z + wijd)); return max(abs(plat(x, y, z)) - .024, (r - 1) * .8) * .8; }, veld: (x, y, z) => [z + .1, 0, -x], tint, afstand: 6, lang: [20, 80], soort: 'hoed' },
      { f: (x, y, z) => { const t = klem((y - y0) / hoog, 0, 1); const q = mix(1, 1 - .24 * rond, t); const r = hypot(x / (B * q), (z + .1) / (Z * q)); return smax((r - 1) * .7, max(y - y0 - hoog - helling * z, y0 - .04 - y + helling * z), .12 * rond + .02) * .9; }, veld: (x, y, z) => [z + .1, 0, -x], tint, afstand: 6, lang: [16, 60], soort: 'hoed' }];
    if (band) d.push({ f: (x, y, z) => { const r = hypot(x / (B * 1.015), (z + .1) / (Z * 1.015)); return max(abs((r - 1) * .7) - .012, abs(y - y0 - .075 - helling * z) - .055); }, veld: (x, y, z) => [z + .1, 0, -x], tint: band === 'licht' ? 'wit' : band, afstand: 7, soort: 'hoed' });
    return d;
  },
  /** Band rond het haar (Griekse haarband, diadeem). y: hoogte vooraan; helling: zakt naar achteren */
  band(P0, { y: h = .62, helling = .35, breed = .045, dik = .10, hoog = .08, tint = 'wit' } = {}) {
    const P = { ...STD, ...P0 }; const S = schedel(P, dik, hoog);
    return [{ f: (x, y, z) => max(abs(S(x, y, z)) - .022, abs(y - h - helling * (z - .6)) * .9 - breed) * .9, veld: om(0), tint, afstand: 7, lang: [16, 50], soort: 'hoed' }];
  },
  /** Bontmuts */
  bontmuts(P0, { hoog = .22, breed = .16, rand = .50, tint = 'blond' } = {}) {
    const P = { ...STD, ...P0 }; const g = grens([[0, rand], [60, rand - .10], [100, rand - .22], [180, rand - .34]]);
    return [{ f: (x, y, z) => { const q = klem((y - rand) / .9, 0, 1); const r = hypot(x / (P.schedelB + breed * (1 + .3 * q)), (z + .08) / (P.schedelZ + breed * .8)); let e = smax((r - 1) * .72, y - rand - .44 - hoog - .05 * z, .22); if (e > .4) return e - .1; e = smax(e, (g(x, z) - y) * .7, .10); return e - .022 * sin(15 * x + 2 * sin(9 * y)) * sin(15 * y + 2 * sin(8 * z)); }, veld: (x, y, z) => [x * 1.2, y - .7 + .3 * sin(9 * x), z * .5 + .3 * cos(8 * x)], tint, afstand: 4.6, lang: [5, 13], rafel: { d: 5, uit: [2, 6] }, soort: 'haar' }];
  },
  /** Stoffen muts van een Chinese geleerde; vleugels: ambtenarenhoed uit de Ming-tijd */
  geleerde(P0, { rand = .66, hoog = .40, breed = .02, vleugels = false, linten = false, tint = 'donker' } = {}) {
    const P = { ...STD, ...P0 }; const B = P.schedelB + breed; const y1 = rand + hoog;
    const d = [{ f: (x, y, z) => { const q = klem((y - rand) / hoog, 0, 1); const b = B * mix(1.04, .74, q); const zz = z + .10; const e = smax(smax(abs(x) - b, abs(zz) - b * 1.10, .22), smax(rand - .02 - y - .05 * z, y - y1 - .10 * (z < 0 ? .8 : -.2), .05), .08); return min(e * .85, smax(ell(x, y, z, 0, .31, -.10, P.schedelB + .055, P.schedelH + .06, P.schedelZ + .055), abs(y - rand - .02 - .05 * z) - .07, .03)); }, veld: (x, y) => (y < rand + .10 ? [1, 0, 0] : [x * .1, 1, 0]), tint, afstand: 6.5, lang: [14, 44], soort: 'hoed' }];
    if (vleugels) d.push({ f: (x, y, z) => { const a = abs(x); if (a < .5 || abs(z + .45) > .4) return .2; const e = hypot(max(abs(a - 1.18) - .44, 0) , (y - rand - .10)) - .085; return max(e, abs(z + .42) - .02); }, veld: () => [1, 0, 0], tint, afstand: 7, soort: 'hoed' });
    if (linten) d.push({ f: (x, y, z) => { if (y > rand + .1 || y < -1.7) return .3; const a = abs(x); return max(abs(a - .72 - .05 * (rand - y)) - .045, abs(z + .15) - .02, -1.25 - y) * .8; }, veld: () => [0, -1, 0], tint: 'kleur', afstand: 7, soort: 'hoed' });
    return d;
  },
  /** Wit hoofddeksel met twee hoorntjes en afhangende doek (Bourgondische tijd) */
  hoorntjes(P0, { tint = 'wit' } = {}) {
    const P = { ...STD, ...P0 };
    return [{ f: (x, y, z) => { if (y < -1.2) return .4; const a = abs(x); let e = smin(ell(a, y, z, .46, .92, -.12, .34, .36, .40), ell(x, y, z, 0, .66, -.16, P.schedelB + .07, .30, P.schedelZ + .04), .16); e = smin(e, kap(a, y, z, .70, .70, -.22, .86, -.86, -.30, .16, .22), .16); if (z > 0) e = smax(e, -(hypot(x / .54, (y + .06) / .66) - 1) * .42, .03); return e < .12 ? e - .014 * vouw(11 * (a - .3 * y)) : e; }, veld: (x, y) => (y > .6 ? [x < 0 ? 1 : -1, -.6, 0] : [x * .2, -1, 0]), tint, afstand: 7, lang: [24, 90], soort: 'hoed' }];
  },
  /** Kalotje boven op het hoofd */
  kalot(P0, { rand = .70, dik = .09, hoog = .08, achter = .35, tint = 'donker' } = {}) {
    const P = { ...STD, ...P0 }; const S = schedel(P, dik, hoog);
    return [{ f: (x, y, z) => smax(S(x, y, z), (rand + achter * z * .6 - y) * .8, .03), veld: (x, y, z) => [x, 0, z + .1], tint, afstand: 6, lang: [14, 44], soort: 'hoed' }];
  },
  /** Haarknot boven op het hoofd met bandje (China) of diep in de nek; plek [x,y,z] */
  knot(P0, { plek = [0, 1.10, -.12], r = .20, hoog = .20, tint = 'donker', ring = 'kleur' } = {}) {
    const [a, b, c] = plek; const d = [{ f: (x, y, z) => ell(x, y, z, a, b, c, r, hoog, r) - .010 * cos(12 * atan2(x - a, z - c)), veld: VELD.naar(a, b + hoog * 1.2, c), tint, afstand: 4.6, lang: [10, 34], soort: 'haar' }];
    if (ring) d.push({ f: (x, y, z) => hypot(hypot(x - a, z - c) - r * .84, (y - b + hoog * .62) * .8) - .040, veld: om(0), tint: ring, afstand: 6, soort: 'hoed' });
    return d;
  },
  /** Lauwerkrans of krans van bladeren */
  krans(P0, { y: h = .60, helling = .30, n = 15, tint = 'kleur' } = {}) {
    const P = { ...STD, ...P0 }; const S = schedel(P, .10, .08); const st = 2 * PI / (n * 2);
    return [{ f: (x, y, z) => { const s = S(x, y, z); if (abs(s) > .3) return abs(s) - .1; const v = y - h - helling * (z - .6); const a = atan2(x, z); const m = Math.round(a / st); const q = a - m * st; const o = m % 2 ? 1 : -1; const u = q * .72; const w = v - o * .055; const c = cos(.7); const t = sin(.7) * o * (x < 0 ? -1 : 1); return max(hypot((u * c + w * t) / .125, (-u * t + w * c) / .048) - 1, 0) * .05 + max(hypot((u * c + w * t) / .125, (-u * t + w * c) / .048) - 1, -1) * .012 + max(abs(s - .02) - .02, 0); }, veld: om(0), tint, afstand: 5, soort: 'hoed' }];
  },
};

// ---- pruiken: haar met een vaste snit ----------------------------------------------------------
/** soort: 'lang' (allongepruik, 17e eeuw), 'rollen' (18e eeuw, rollen boven de oren), 'kort' (eenvoudig met staart) */
export function pruik(P0, { soort = 'rollen', tint = 'wit', rollen = 2, hoog = .12, lang = -1.35, ...o } = {}) {
  const P = { ...STD, ...P0 };
  if (soort === 'lang') return [haar(P, { lijn: 'punt', dik: .16, hoog: hoog + .06, val: { tot: lang, uit: .22, dik: .25, z: .02, golf: 1.1, naar: .08 }, veld: VELD.scheiding(0, .2), krul: { sterkte: 1.15, freq: 7 }, bobbel: [.17, .045], ribbel: null, tint, lang: [12, 40], ...o })];
  const d = [haar(P, { lijn: [[0, .66], [20, .66], [36, .62], [48, .46], [58, .22], [66, .02], [76, -.10], [90, -.16], [120, -.40], [150, -.60], [180, -.70]], dik: .09, hoog, veld: VELD.achterover(.25), ribbel: { as: 'z', n: 12, amp: .012 }, tint, lang: [20, 60], ...o })];
  const y0 = soort === 'kort' ? -.02 : .06;
  for (const s of [-1, 1]) for (let i = 0; i < (soort === 'kort' ? 1 : rollen); i++) {
    const y1 = y0 - i * .25;
    d.push({ f: (x, y, z) => { const X = x - s * (.75 + .02 * i); const Y = y - y1; const q = hypot(X, Y); return max(hypot(max(q - .105, 0), 0) + min(q - .105, 0), abs(z + .08) - .34) * .9 - .012 + .012 * cos(8 * atan2(X, Y) + 9 * z); }, veld: (x, y) => [y - y1, -(x - s * .75), 0], tint, afstand: 4.6, lang: [8, 30], soort: 'haar' });
  }
  d.push({ f: (x, y, z) => { if (y > .1 || y < -1.8) return .3; return kap(x, y, z, 0, -.45, -.82, .10, -1.25, -.72, .15, .10); }, veld: () => [0, -1, 0], tint, soort: 'haar' });
  return d;
}

// ---- bril --------------------------------------------------------------------------------------
/**
 * vorm: 'rond' 'ovaal' 'rechthoek' 'hoorn' (dik, afgerond) 'kat' 'piloot' 'half' (enkel bovenrand zwaar) 'smal'
 * b, h: halve breedte en hoogte van een glas; dik: randdikte; z: afstand voor het gelaat; glas: 'glans' 'donker' of null
 */
export function bril(k, S, { vorm = 'rond', b, h, dik, y = -.015, z = .775, x: mx = 0, glas = 'glans', kleur = INKT, poot = true, brug = .02, onder } = {}) {
  const V0 = { rond: [.155, .155, .020, 2, 1], ovaal: [.165, .120, .018, 2.2, 1], rechthoek: [.185, .115, .030, 4.5, 1], hoorn: [.185, .150, .046, 3, 1], kat: [.185, .125, .036, 2.8, 1], piloot: [.195, .165, .016, 2.6, 1], half: [.185, .130, .018, 3.2, 1], smal: [.165, .085, .020, 3.5, 1] }[vorm];
  const B = b ?? V0[0]; const H = h ?? V0[1]; const D = dik ?? V0[2]; const e = V0[3]; const P = k.P; const uit = []; const near = P.gier < 0 ? 1 : -1;
  const Z = (x) => z - .30 * max(0, abs(x) - .10) ** 1.5 * 1.6; const q = (x, v, dz = 0) => k.naarBeeld(x, v, Z(x) + dz);
  const rand = (s, u) => Array.from({ length: 20 }, (_, i) => { const a = i / 20 * 2 * PI; const c = cos(a); const n = sin(a); let vx = Math.sign(c) * abs(c) ** (2 / e) * (B + u); let vy = Math.sign(n) * abs(n) ** (2 / e) * (H + u); if (vorm === 'kat' && n > 0) vy += .055 * klem(c, 0, 1) ** 2; if (vorm === 'piloot') { vy -= .02; if (n < 0) vx *= 1 - .14 * abs(n); } const X = P.oogX + B * .02 + mx + vx; const p = q(s * X, y + vy); return [p[0], p[1]]; });
  const p = new Pad();
  for (const s of [-1, 1]) {
    if (glas === 'donker') uit.push(V(INKT, vlak(rand(s, 0))));
    vlak(rand(s, D * .5), p); vlak(rand(s, -D * .5), p);
  }
  uit.push(V(kleur, p, 'fill-rule="evenodd" '));
  const l = new Pad(); const m = (s, x, v, w) => { const t = q(s * x, v); return [t[0], t[1], w * P.S]; };
  if (vorm === 'half' || vorm === 'hoorn' || vorm === 'kat') for (const s of [-1, 1]) lint([.06, .3, .55, .8, .97].map((t) => { const x = P.oogX + mx - B + 2 * B * t; const c = 2 * t - 1; return m(s, x, y + H * (1 - abs(c) ** e) ** (1 / e) + (vorm === 'kat' ? .05 * klem(c, 0, 1) ** 2 : 0), (vorm === 'half' ? .055 : .05) * (t < .1 || t > .9 ? .6 : 1)); }), l);
  const bx = P.oogX + mx - B; lint([m(-1, bx, y + H * .28, D * 1.1), [...q(0, y + H * .28 + brug + .012, .02).slice(0, 2), D * P.S], m(1, bx, y + H * .28, D * 1.1)], l);
  if (poot) { const x1 = P.oogX + mx + B; const a = q(near * x1, y + H * .38); const c = k.naarBeeld(near * .60, y + .05, .30); const d = k.naarBeeld(near * .655, y + .0, -.06); lint([[a[0], a[1], D * 1.3 * P.S], [c[0], c[1], D * 1.2 * P.S], [d[0], d[1], D * P.S]], l); }
  uit.push(V(kleur, l));
  if (glas) { const g = new Pad(); for (const s of [-1, 1]) { const a = q(s * P.oogX - B * .62, y + H * .10); const c = q(s * P.oogX - B * .18, y + H * .74); snee(g, a[0], a[1], c[0], c[1], glas === 'donker' ? 3.4 : 2.2, .10); if (glas === 'donker') { const a2 = q(s * P.oogX - B * .30, y - H * .10); const c2 = q(s * P.oogX + B * .10, y + H * .55); snee(g, a2[0], a2[1], c2[0], c2[1], 2, .10); } } uit.push(V(glas === 'donker' ? PAPIER : onder ?? PAPIER, g)); }
  void S; void lijnOp; return uit.join('');
}
