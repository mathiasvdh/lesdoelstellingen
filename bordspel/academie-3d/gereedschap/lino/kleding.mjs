// Kleding als patroondelen op een 3D-romp. Elk kledingstuk is een lijst delen {f, veld, tint, ...}.
// Lijfmaat: x naar beeldrechts, y omhoog, z naar de kijker. HK = halskuiltje (y = -1.60), de schouders
// lopen tot x = +-1.4, de onderrand van het beeld ligt rond y = -3. Voorpanden teken je dus als een
// veelhoek in (x,y) met x tussen -1.8 en 1.8 en y tussen -1.2 en -3.2.
import { PAPIER, STD, ell, glad, hoofd, kap, klem, lijfVan, mix, smax, smin } from './kit.mjs';

const { abs, atan2, cos, hypot, max, min, sin, PI, sqrt } = Math;
export const HK = -1.60;

/** Maakt de gedeelde rekenplaats voor een denker: hoofd en romp worden per punt maar een keer berekend. */
export function maakLijf(P0) {
  const P = { ...STD, schouder: 1, ...P0 }; const L = lijfVan(P); const F = hoofd(P);
  let a = NaN; let b = NaN; let c = NaN; const q = [0, 0, 0, 0];
  const op = (x, y, z) => { if (x !== a || y !== b || z !== c) { a = x; b = y; c = z; const n = L.naar(x, y, z); q[0] = n[0]; q[1] = n[1]; q[2] = n[2]; q[3] = L.romp(n[0], n[1], n[2]); } return q; };
  // richting in lijfmaat omzetten naar een kamrichting in hoofdmaat
  const veld = (g) => (x, y, z) => { const n = L.naar(x, y, z); return L.uit(...g(n[0], n[1], n[2])); };
  return { P, L, F, op, veld };
}
// afstand tot een veelhoek in het vlak (negatief = binnen)
export function veelhoek(p) {
  const n = p.length;
  return (x, y) => {
    let d = 1e9; let s = 1;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const ex = p[j][0] - p[i][0]; const ey = p[j][1] - p[i][1]; const wx = x - p[i][0]; const wy = y - p[i][1];
      const t = klem((wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-9), 0, 1); const bx = wx - ex * t; const by = wy - ey * t; d = min(d, bx * bx + by * by);
      const c1 = y >= p[i][1]; const c2 = y < p[j][1]; const c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s;
    }
    return s * sqrt(d);
  };
}
export const vouw = (f) => { const c = cos(f); return c > 0 ? c ** .8 : -((-c) ** 1.4); };
/** Plooien. van: [x,y] waar ze samenkomen, n: aantal in een halve cirkel, amp: diepte, golf: onregelmaat */
export const uitwaaier = ({ van = [0, -.9], n = 9, amp = .03, golf = .35, vanaf = .25 } = {}) => ({
  amp,
  h: (x, y) => { const dx = x - van[0]; const dy = van[1] - y; const r = hypot(dx, dy); return amp * vouw(n * 2 * atan2(dx, dy) + golf * sin(3 * r + 2 * x)) * glad(vanaf, vanaf + .8, r); },
  veld: (x, y) => [x - van[0], y - van[1], 0],
});
/** Schuine plooien, zoals een toga over de schouder. hoek in graden: 90 = recht naar beneden */
export const schuin = ({ hoek = 60, n = 5, amp = .035, golf = .5, bocht = .15 } = {}) => {
  const a = hoek * PI / 180; const c = cos(a); const s = sin(a);
  return { amp, h: (x, y) => amp * vouw(2 * PI * n / 2 * ((x * s + y * c) + bocht * (x * c - y * s) ** 2) + golf * sin(2.2 * (x * c - y * s))), veld: (x, y) => { const u = x * c - y * s; const b = 2 * bocht * u; return [c - b * s, -s - b * c, 0]; } };
};
const GEEN = { h: null, veld: (x) => [x * .25, -1, 0] };
// mouwen en schouders van een jas: de sneden lopen over de schouder en dan langs de arm
export const MOUW = { h: null, veld: (x, y) => { const s = x < 0 ? -1 : 1; return [s * 1.3 * klem((y - (HK - .62)) / .5, 0, 1) * glad(.3, .8, abs(x)) + x * .07, -1, 0]; } };
const armen = (x) => .10 + .90 * glad(.70, 1.0, abs(x));
const reverslicht = (x, y) => .55 * glad(HK - .9, HK - .1, y);

/**
 * Een stuk stof op de romp.
 *  omtrek   veelhoek in lijfmaat, enkel op de voorkant; spiegel: teken alleen x>0, links komt vanzelf
 *  dik      afstand tot de huid (.03 hemd, .06 jas, .09 revers)
 *  hals     [hoogte, helling]: de stof stopt onder y = HK + hoogte - helling*z (halsuitsnijding); null = geen
 *  open     [breedte boven, y onderaan]: V-uitsnijding vooraan
 *  plooi    uitwaaier(...) of schuin(...)
 *  achter   ook op de rug (standaard zonder omtrek wel)
 */
export function stof(L, { omtrek = null, spiegel = false, dik = .05, hals = [.07, .5], open = null, plooi = GEEN, achter = !omtrek, zacht = .02, bol = 0, veld = null, zone = null, ...rest } = {}) {
  const V = omtrek ? veelhoek(omtrek) : null;
  const f = (x, y, z) => {
    if (y > -.35) return y + .5;
    const [X, Y, Z, r] = L.op(x, y, z); let d = r - dik;
    if (d > .5) return d - .1;
    if (hals) d = smax(d, (Y - (HK + hals[0] - hals[1] * Z)) * .8, zacht);
    if (V) { const e = V(spiegel ? abs(X) : X, Y); d = Z > -.45 || !achter ? smax(d, e * .9, zacht) : d; if (!achter) d = max(d, (-.55 - Z) * .8); if (bol) d -= bol * glad(.0, .12, -e); }
    if (open && Z > -.4) { const w = open[0] * klem((Y - open[1]) / (HK + .1 - open[1]), 0, 1.6); d = smax(d, (w - abs(X)) * .8, zacht); }
    if (plooi.h && d < .2) d -= plooi.h(X, Y, Z);
    return d;
  };
  const lijf = (g) => (x, y, z) => { const n = L.L.naar(x, y, z); return g(n[0], n[1], n[2]); };
  return { f, veld: L.veld(veld || plooi.veld), soort: 'stof', ...(plooi.h ? { groef: lijf((X, Y) => plooi.h(X, Y) / plooi.amp) } : {}), ...(zone ? { zone: lijf(zone) } : {}), ...rest };
}
/** Ring rond de hals: boord, col of kraag. onder/boven in lijfmaat ten opzichte van HK, aan de voorkant; helling zakt naar voren */
export function boord(L, { onder = -.02, boven = .22, dik = .05, helling = .35, wijd = 0, open = 0, plooi = null, zacht = .02, ...rest } = {}) {
  const [a, b] = L.L.hals; const R = L.P.halsR;
  const f = (x, y, z) => {
    if (y > -.35 || y < -2.4) return .4;
    const [X, Y, Z] = L.op(x, y, z); const t = klem((HK + boven - Y) / (boven - onder), 0, 1);
    let d = abs(kap(X, Y, Z, a[0], a[1], a[2], b[0], b[1] - .4, b[2], R, R * 1.05) - dik - wijd * t) - .016;
    d = smax(d, (Y - (HK + boven - helling * Z)) * .85, zacht); d = smax(d, (HK + onder - helling * Z - Y) * .85, zacht);
    if (open) d = smax(d, (open - hypot(X, max(0, -Z)) * (Z > 0 ? 1 : 9)) * .8, zacht);
    if (plooi && d < .1) d -= plooi(X, Y, Z);
    return d;
  };
  return { f, veld: L.veld((X, Y, Z) => [-(Z + .3), 0, X]), soort: 'stof', ...rest };
}

// ---- kant-en-klare kledingstukken -------------------------------------------------------------
const JAS = { donker: { tint: 'donker' }, kleur: { tint: 'kleur' }, licht: { tint: 'licht' }, grijs: { tint: 'grijs' }, zwart: { tint: 'zwart' } };
const KORT = { lang: [14, 44] };
const jasplooi = MOUW;

export const KLEED = {
  /** Pak. jas/hemd/vest: 'donker' 'kleur' 'licht' 'grijs'; das: 'stropdas' 'strik' 'open' 'col' 'geen'; revers: 'smal' 'breed' 'sjaal' */
  pak(L, { jas = 'donker', hemd = 'licht', vest = null, das = 'stropdas', daskleur = 'kleur', revers = 'smal', diep = -2.75, strepen = false } = {}) {
    const d = []; const b = revers === 'breed' ? .74 : .62;
    d.push(stof(L, { dik: .035, hals: [.10, .5], ...JAS[hemd] }));
    if (das === 'col') d.push(boord(L, { onder: -.12, boven: .34, dik: .055, ...JAS[hemd] }));
    else if (das !== 'geen') {
      const o = das === 'open' ? .10 : 0;
      d.push(boord(L, { onder: -.05, boven: .20, dik: .045, open: das === 'open' ? .16 : 0, tint: hemd === 'kleur' ? 'kleur' : hemd === 'donker' ? 'donker' : 'wit' }));
      d.push(stof(L, { omtrek: [[.015 + o, HK + .10], [.20 + o, HK + .30], [.42, HK + .30], [.47, HK + .02], [.33 + o * .5, HK - .22]], spiegel: true, dik: .085, hals: null, ...JAS[hemd] }));
    }
    if (vest) d.push(stof(L, { dik: .055, hals: [.0, .5], open: [.34, HK - .72], ...JAS[vest], knopen: { x: 0, y: [HK - .86, HK - 1.10, HK - 1.34], r: .035 } }));
    if (das === 'stropdas') {
      d.push(stof(L, { omtrek: [[-.055, HK - .10], [.055, HK - .10], [.15, HK - 1.35], [0, HK - 1.55], [-.15, HK - 1.35]], dik: vest ? .05 : .075, hals: null, ...JAS[daskleur], veld: strepen ? () => [1, -.7, 0] : (x) => [x * .1, -1, 0] }));
      d.push(stof(L, { omtrek: [[-.105, HK + .11], [.105, HK + .11], [.062, HK - .11], [-.062, HK - .11]], dik: .115, hals: null, ...JAS[daskleur] }));
    } else if (das === 'strik') {
      d.push(stof(L, { omtrek: [[.03, HK + .06], [.20, HK + .14], [.34, HK + .15], [.36, HK - .11], [.20, HK - .08], [.03, HK - .02]], spiegel: true, dik: .115, hals: null, ...JAS[daskleur], veld: (x) => [x < 0 ? -1 : 1, .1, 0] }));
      d.push(stof(L, { omtrek: [[-.05, HK + .09], [.05, HK + .09], [.05, HK - .05], [-.05, HK - .05]], dik: .145, hals: null, ...JAS[daskleur] }));
    }
    d.push(stof(L, { dik: .085, hals: [.34, .55], open: [.40, diep], plooi: jasplooi, zone: armen, ...JAS[jas] }));
    const R = revers === 'sjaal' ? [[.24, HK + .34], [.46, HK + .22], [.60, HK - .10], [.56, HK - .45], [.02, diep + .02], [.02, diep + .10], [.28, HK - .3]]
      : [[.24, HK + .34], [.47, HK + .20], [b - .02, HK - .10], [b - .14, HK - .20], [b + .02, HK - .24], [b - .02, HK - .42], [.03, diep - .02], [.0, diep + .08], [.30, HK - .2]];
    d.push(stof(L, { omtrek: R, spiegel: true, dik: .115, hals: null, ...JAS[jas], zone: reverslicht, naad: jas === 'donker' || jas === 'grijs' ? PAPIER : null, veld: (x) => [x < 0 ? .45 : -.45, -1, 0] }));
    return d;
  },
  /** Hemdkraag: twee punten die op het hemd liggen. open: hoe ver de punten uiteen staan */
  hemdkraag(L, { tint = 'licht', open = .10, dik = .085, lang = .44, breed = 1, smal = 0 } = {}) {
    const o = open;
    return [boord(L, { onder: -.04, boven: .24, dik: .05, open: o > .05 ? o + .06 : 0, ...JAS[tint] }),
      stof(L, { omtrek: [[.02 + o * .6, HK + .06], [.20, HK + .38], [.46 * breed, HK + .40], [(.60 - smal) * breed, HK + .02], [(.26 + o * .8) * breed, HK - lang + .06]], spiegel: true, dik, hals: null, zacht: .012, ...JAS[tint] })];
  },
  /** Coltrui, al dan niet met jasje */
  coltrui(L, { trui = 'donker', jas = null, hoog = .46 } = {}) {
    const romp = stof(L, { dik: .05, hals: [.34, .5] }); const col = boord(L, { onder: -.06, boven: hoog, dik: .075, wijd: .05, helling: .28 }); const om = boord(L, { onder: hoog - .22, boven: hoog + .01, dik: .105, wijd: .04, helling: .28, zacht: .05 });
    const rib = (x, y, z) => { const [X, Y, Z] = L.op(x, y, z); return Y > HK - .05 ? .004 * cos(26 * atan2(X, Z + .28)) * glad(HK - .05, HK + .06, Y) : 0; };
    const trits = { ...JAS[trui], soort: 'stof' };
    const d = [{ f: (x, y, z) => { const e = smin(romp.f(x, y, z), col.f(x, y, z), .06); return e < .12 ? e - rib(x, y, z) : e; }, veld: L.veld((x, y) => (y > HK - .08 ? [0, -1, 0] : MOUW.veld(x, y))), ...(jas ? {} : { zone: (x, y, z) => { const n = L.L.naar(x, y, z); return n[1] > HK - .08 ? .8 : .30 + .70 * armen(n[0]); } }), ...trits },
      { f: (x, y, z) => { const e = om.f(x, y, z); return e < .12 ? e - rib(x, y, z) : e; }, veld: L.veld(() => [0, -1, 0]), lang: [8, 22], ...trits }];
    if (jas) d.push(...KLEED.pak(L, { jas, das: 'geen', hemd: trui }).slice(1));
    return d;
  },
  /** Trui of T-shirt met ronde hals; kraagje: hemdkraag erboven */
  trui(L, { trui = 'kleur', hals = .22, kraagje = null, vhals = 0 } = {}) {
    const d = []; const k = kraagje ? 1 : 0; if (k) d.push(stof(L, { dik: .035, hals: [.10, .5], ...JAS[kraagje] }));
    d.push(stof(L, { dik: .06, hals: [hals, .66], ...(vhals ? { open: [.30, HK - vhals] } : {}), plooi: jasplooi, zone: (x) => .35 + .65 * armen(x), ...JAS[trui] }));
    if (!vhals) d.push(boord(L, { onder: hals - .10, boven: hals + .02, dik: .075, wijd: .05, helling: .66, zacht: .03, lang: [6, 12], ...JAS[trui], veld: L.veld((X, Y) => [X * .5, 1, 0]) }));
    if (k) d.push(...KLEED.hemdkraag(L, { tint: kraagje, dik: .125, open: vhals ? .06 : .04, lang: .40 }));
    return d;
  },
  /** Hemd of blouse met open kraag */
  hemd(L, { hemd = 'licht', open = .16, diep = HK - .62, breed = 1 } = {}) {
    return [stof(L, { dik: .035, hals: [.34, .55], open: [.10 + open, diep], plooi: uitwaaier({ van: [0, -.7], n: 6, amp: .018, vanaf: .8 }), ...JAS[hemd], knopen: { x: 0, y: [diep - .12, diep - .42, diep - .72], r: .03 } }),
      ...KLEED.hemdkraag(L, { tint: hemd, open, breed })];
  },
  /** Jurk of blouse met ronde of vierkante hals; kraag: 'geen' 'kant' 'bubi' */
  jurk(L, { stof: s = 'kleur', hals = .30, wijd = .1, kraag = 'geen', vierkant = false, hoog = 0, naad = false } = {}) {
    const d = [stof(L, { dik: .035, hals: vierkant ? null : [hals, .5 + wijd], ...(vierkant ? { omtrek: [[-2.2, -1.0], [-.62, -1.0], [-.50, HK - .42], [.50, HK - .42], [.62, -1.0], [2.2, -1.0], [2.2, -4], [-2.2, -4]], achter: true } : {}), plooi: uitwaaier({ van: [0, -.7], n: 7, amp: .02, vanaf: .7 }), ...JAS[s] })];
    // hoge gesloten kraag (rond 1900), met een smalle kanten rand
    if (hoog) {
      const col = boord(L, { onder: -.10, boven: hoog, dik: .055, wijd: .05, helling: .30 }); const lijf = d.pop(); const f0 = lijf.f; const v0 = lijf.veld; const op = L.veld(() => [0, -1, 0]);
      d.push({ ...lijf, f: (x, y, z) => smin(f0(x, y, z), col.f(x, y, z), .07), veld: (x, y, z) => (y > -1.42 ? op(x, y, z) : v0(x, y, z)) }, boord(L, { onder: hoog - .05, boven: hoog + .035, dik: .075, helling: .30, plooi: (X, Y, Z) => .012 * cos(30 * atan2(X, Z + .28)), ...JAS[s === 'licht' ? 'kleur' : 'licht'], veld: L.veld(() => [0, -1, 0]) }));
    }
    if (naad) d.push(stof(L, { omtrek: [[-.035, HK - .05], [.035, HK - .05], [.035, -4.2], [-.035, -4.2]], dik: .05, hals: null, ...JAS[s], knopen: { x: 0, y: [HK - .25, HK - .55, HK - .85, HK - 1.15], r: .035 } }));
    if (kraag === 'bubi') d.push(stof(L, { omtrek: [[.015, HK - .02], [.10, HK + .10], [.30, HK + .28], [.50, HK + .22], [.60, HK - .02], [.46, HK - .22], [.20, HK - .26]], spiegel: true, dik: .075, hals: null, ...JAS[s === 'licht' ? 'kleur' : 'licht'] }));
    if (kraag === 'kant') d.push(stof(L, { omtrek: Array.from({ length: 25 }, (_, i) => { const t = i / 24; const a = PI * (t * 1.16 - .08); const r = .74 + (i % 2 ? .06 : 0); return [cos(a) * r, HK + .10 - sin(a) * r * .72]; }).concat([[-.5, HK + .5], [.5, HK + .5]]), dik: .07, hals: [hals + .03, .5], ...JAS.licht, veld: (x, y) => [x, y - HK - .1, 0] }));
    return d;
  },
  /** Rok uit de 19e eeuw met hoge kraag. das: 'plastron' (geknoopte halsdoek) 'strik' 'zwart' */
  jas19(L, { jas = 'donker', vest = 'licht', das = 'plastron', kraag = 1, diep = -2.55, daskleur = 'licht' } = {}) {
    const d = [stof(L, { dik: .035, hals: [.10, .5], ...JAS.licht })];
    // hemdpunten langs de kaak
    d.push(boord(L, { onder: .10, boven: .46, dik: .05, open: .20, ...JAS.licht }));
    d.push(boord(L, { onder: -.06, boven: .34, dik: .075, wijd: .03, ...JAS[das === 'zwart' ? 'donker' : daskleur] }));
    if (das === 'plastron') d.push(stof(L, { omtrek: [[.0, HK + .16], [.16, HK + .14], [.26, HK - .20], [.22, HK - .62], [0, HK - .70]], spiegel: true, dik: .11, hals: null, plooi: uitwaaier({ van: [0, HK + .35], n: 7, amp: .022, vanaf: .05 }), ...JAS[daskleur] }), stof(L, { omtrek: [[-.10, HK + .17], [.10, HK + .17], [.11, HK + .0], [-.11, HK + .0]], dik: .15, hals: null, ...JAS[daskleur] }));
    else d.push(stof(L, { omtrek: [[.02, HK + .13], [.18, HK + .22], [.36, HK + .20], [.38, HK - .08], [.20, HK - .04], [.02, HK + .02]], spiegel: true, dik: .125, hals: null, ...JAS[das === 'zwart' ? 'donker' : daskleur], veld: (x) => [x < 0 ? -1 : 1, .1, 0] }), stof(L, { omtrek: [[-.06, HK + .15], [.06, HK + .15], [.06, HK + .0], [-.06, HK + .0]], dik: .155, hals: null, ...JAS[das === 'zwart' ? 'donker' : daskleur] }));
    if (vest) d.push(stof(L, { dik: .06, hals: [-.02, .5], open: [.30, HK - .62], ...JAS[vest], knopen: { x: 0, y: [HK - .74, HK - .96, HK - 1.18], r: .035 } }));
    d.push(stof(L, { dik: .09, hals: [.36, .55], open: [.44, diep], plooi: jasplooi, zone: armen, ...JAS[jas] }));
    d.push(stof(L, { omtrek: [[.36, HK + .60], [.56, HK + .46], [.80, HK - .02], [.66, HK - .16], [.80, HK - .24], [.70, HK - .56], [.06, diep], [.02, diep + .1], [.34, HK - .30]], spiegel: true, dik: .13 * kraag, hals: null, ...JAS[jas], zone: reverslicht, naad: jas === 'donker' || jas === 'grijs' ? PAPIER : null, veld: (x) => [x < 0 ? .35 : -.35, -1, 0] }));
    d.push(boord(L, { onder: .02, boven: .42, dik: .16, wijd: .08, open: .42, ...JAS[jas] }));
    return d;
  },
  /** Rok en vest uit de 18e eeuw, met kanten jabot of gladde halsdoek */
  rok18(L, { jas = 'kleur', vest = 'licht', jabot = true, diep = -3.3 } = {}) {
    const d = [stof(L, { dik: .035, hals: [.10, .5], ...JAS.licht }), boord(L, { onder: -.04, boven: .30, dik: .06, ...JAS.licht })];
    if (vest) d.push(stof(L, { dik: .055, hals: [-.02, .5], open: [.26, HK - .95], ...JAS[vest], knopen: { x: .0, y: [HK - 1.02, HK - 1.2, HK - 1.38], r: .035 } }));
    if (jabot) d.push(stof(L, { omtrek: [[.0, HK + .10], [.12, HK + .08], [.24, HK - .20], [.20, HK - .30], [.30, HK - .55], [.22, HK - .62], [.26, HK - .88], [0, HK - .98]], spiegel: true, dik: .10, hals: null, plooi: uitwaaier({ van: [0, HK + .30], n: 9, amp: .03, vanaf: .05 }), ...JAS.licht }));
    d.push(stof(L, { dik: .085, hals: [.30, .55], open: [.50, diep], plooi: jasplooi, zone: armen, ...JAS[jas], knopen: { x: .60, y: [HK - .55, HK - .80, HK - 1.05, HK - 1.30], r: .045 } }));
    d.push(boord(L, { onder: -.06, boven: .14, dik: .12, wijd: .10, open: .40, ...JAS[jas] }));
    return d;
  },
  /** Wit gewaad of tunica met mantel over een schouder (oudheid). bloot: blote schouder aan die kant */
  toga(L, { mantel = 'donker', tuniek = 'licht', over = 1, bloot = false } = {}) {
    const d = []; const s = over;
    if (!bloot) d.push(stof(L, { dik: .035, hals: [.0, .62], plooi: uitwaaier({ van: [0, -.8], n: 9, amp: .026, vanaf: .55 }), ...JAS[tuniek] }));
    const o = [[.30, HK + .55], [.70, HK + .30], [2.4, HK + .3], [2.4, -4.2], [-1.6, -4.2], [-1.30, -2.75], [-.70, HK - .92], [-.05, HK - .42], [.22, HK + .02]].map(([x, y]) => [s * x, y]);
    d.push(stof(L, { omtrek: o, dik: .10, hals: null, achter: true, zacht: .05, plooi: schuin({ hoek: s > 0 ? 122 : 58, n: 5.5, amp: .045, golf: .7 }), ...JAS[mantel],  }));
    return d;
  },
  /** Mantel over beide schouders, vooraan open, met speld */
  mantel(L, { mantel = 'donker', tuniek = 'licht', open = [.46, -3.4], speld = true, hals = [.10, .55] } = {}) {
    const d = [stof(L, { dik: .035, hals: [.0, .6], plooi: uitwaaier({ van: [0, -.8], n: 9, amp: .026, vanaf: .5 }), ...JAS[tuniek] })];
    d.push(stof(L, { dik: .12, hals, open, zacht: .05, plooi: uitwaaier({ van: [0, -.35], n: 11, amp: .045, vanaf: .7 }), ...JAS[mantel], ...(speld ? { knopen: { x: .34, y: [HK - .16], r: .085 } } : {}) }));
    return d;
  },
  /** Gewaad met gekruiste kraag (China, Japan). rand: kleur van de kraagband */
  kruisgewaad(L, { gewaad = 'donker', rand = 'licht', onder = 'licht' } = {}) {
    const band = (s, w, dik, t) => stof(L, { omtrek: [[s * .22, HK + .62], [s * (.22 + w), HK + .62], [s * (.40 + w), HK + .10], [-s * .55, HK - 1.55], [-s * (.55 + w), HK - 1.40]].map((q) => q), dik, hals: null, ...JAS[t], veld: () => [-s * .55, -1, 0] });
    return [stof(L, { dik: .035, hals: [.08, .6], open: [.26, HK - .5], ...JAS[onder] }), stof(L, { dik: .08, hals: [.16, .6], open: [.34, HK - .95], plooi: uitwaaier({ van: [0, -.5], n: 9, amp: .035, vanaf: .8 }), ...JAS[gewaad] }), band(-1, .20, .10, rand), band(1, .20, .125, rand)];
  },
  /** Kaftan of gewaad met openvallende mantel en ronde hals (Arabische en joodse geleerden) */
  kaftan(L, { mantel = 'donker', kleed = 'licht', sjerp = false } = {}) {
    const d = [stof(L, { dik: .04, hals: [.10, .5], plooi: uitwaaier({ van: [0, -.8], n: 8, amp: .024, vanaf: .5 }), ...JAS[kleed] }), boord(L, { onder: -.02, boven: .12, dik: .06, ...JAS[kleed] })];
    if (sjerp) d.push(stof(L, { omtrek: [[-2, HK - 1.0], [2, HK - 1.0], [2, HK - 1.35], [-2, HK - 1.35]], dik: .08, hals: null, ...JAS.kleur, veld: () => [1, 0, 0] }));
    d.push(stof(L, { dik: .13, hals: [.22, .55], open: [.52, -4.4], zacht: .05, plooi: uitwaaier({ van: [0, -.3], n: 10, amp: .045, vanaf: .8 }), ...JAS[mantel] }));
    return d;
  },
  /** Pij. kap: kap ligt op de rug (rug) of niet; schouderkap over de borst */
  pij(L, { pij = 'donker', kap: k = 'rug', scapulier = null, schoudermantel = true, mantel = pij } = {}) {
    const d = [stof(L, { dik: .06, hals: [.12, .5], plooi: uitwaaier({ van: [0, -.6], n: 10, amp: .035, vanaf: .6 }), ...JAS[pij] })];
    if (scapulier) d.push(stof(L, { omtrek: [[-.62, HK + .2], [.62, HK + .2], [.62, -4.2], [-.62, -4.2]], dik: .10, hals: [.08, .5], plooi: uitwaaier({ van: [0, -.2], n: 9, amp: .025, vanaf: .8 }), ...JAS[scapulier] }));
    if (schoudermantel) d.push(stof(L, { omtrek: Array.from({ length: 17 }, (_, i) => { const a = PI * i / 16; return [cos(a) * 1.75, HK + .15 - sin(a) * .95]; }).concat([[-1.75, HK + 1], [1.75, HK + 1]]), dik: .15, hals: [.16, .5], achter: true, zacht: .05, plooi: uitwaaier({ van: [0, -.7], n: 9, amp: .04, vanaf: .5 }), ...JAS[mantel] }));
    if (k === 'rug') d.push(boord(L, { onder: -.04, boven: .30, dik: .13, wijd: .24, helling: .75, zacht: .05, ...JAS[mantel] }));
    return d;
  },
  /** Tabberd met brede bontkraag (15e en 16e eeuw) */
  tabberd(L, { tabberd = 'donker', bont = 'kleur', onder = 'zwart', hemd = true } = {}) {
    const d = [stof(L, { dik: .05, hals: [.10, .5], ...JAS[onder] })];
    if (hemd) d.push(boord(L, { onder: .02, boven: .20, dik: .05, ...JAS.licht }));
    d.push(stof(L, { dik: .10, hals: [.10, .55], open: [.40, -3.6], plooi: uitwaaier({ van: [0, -.4], n: 10, amp: .04, vanaf: .9 }), ...JAS[tabberd] }));
    d.push(stof(L, { omtrek: [[.30, HK + .55], [.62, HK + .42], [.98, HK - .05], [.92, HK - .60], [.62, -3.3], [.16, -3.4], [.30, HK - .3]], spiegel: true, dik: .17, hals: null, zacht: .05, ...JAS[bont], rafel: { d: 5, uit: [2, 5] }, veld: (x, y) => [x < 0 ? -.5 : .5, -1 + .3 * sin(9 * y), 0] }));
    return d;
  },
};
// Losse kragen voor over een ander kledingstuk
export const KRAAG = {
  molensteen: (L, { breed = .62, n = 26 } = {}) => ({ f: (x, y, z) => { if (y > -.5 || y < -2.3) return .4; const [X, Y, Z] = L.op(x, y, z); const a = atan2(X, Z + .25); const r = hypot(X, Z + .25); const h = .075 + .045 * sin(n * a); let d = max(abs(Y - (HK + .30 - .22 * Z) - .05 * sin(n * a + 1.2) * glad(.3, .7, r)) - h, r - (L.P.halsR + breed)) * .55; d = max(d, L.P.halsR * .9 - r); return d; }, veld: L.veld((X, Y, Z) => [X, 0, Z + .25]), soort: 'stof', tint: 'wit' }),
  plat: (L, { breed = .95, lang = .62, tint = 'wit' } = {}) => stof(L, { omtrek: [[.0, HK + .04], [.06, HK + .20], [.30, HK + .50], [breed, HK + .28], [breed + .10, HK - lang * .75], [.55, HK - lang], [.10, HK - lang * .92]], spiegel: true, dik: .16, hals: [.18, .5], tint, veld: (x) => [x * .5, -1, 0] }),
  bef: (L, { lang = .62 } = {}) => stof(L, { omtrek: [[.025, HK + .10], [.09, HK + .10], [.20, HK - lang], [.03, HK - lang]], spiegel: true, dik: .16, hals: null, tint: 'wit' }),
  /** Omgeslagen sjaal: twee windingen met plooien, en een hangend eind (kant -1 of 1, 0 = geen) */
  sjaal: (L, { tint = 'kleur', dik = .13, los = 0, kant = 1, hoog = 0 } = {}) => {
    const ring = (y0, R, r, scheef) => (X, Y, Z) => { const q = hypot(X * .96, Z + .27); const a = atan2(X, Z + .27); const yc = HK + y0 + hoog - .40 * (Z + .05) + scheef * X; return hypot((q - R - L.P.halsR) * 1.0, (Y - yc) * .78) - r + .016 * vouw(10 * (Y - yc) / r * .55 + 2.2 * a) ; };
    const A = ring(.24, .10, dik, .10); const B = ring(.02, .19, dik * 1.06, -.16);
    const f = (g) => (x, y, z) => { if (y > -.3 || y < -2.6) return .4; const [X, Y, Z] = L.op(x, y, z); return g(X, Y, Z) * .8; };
    const veld = (s) => L.veld((X, Y, Z) => [Z + .27, s * .45, -X]); const o = { soort: 'stof', tint, zacht: 0, lang: [20, 70] };
    const d = [{ f: f(A), veld: veld(-1), ...o }, { f: f(B), veld: veld(1), ...o }];
    if (los) d.push(stof(L, { omtrek: [[kant * .16, HK + .02], [kant * .56, HK + .0], [kant * .66, HK - los], [kant * .24, HK - los - .04]], dik: .20, hals: null, zacht: .05, plooi: { h: (X, Y) => .018 * vouw(17 * (X - kant * .4) + .8 * Y), amp: .018, veld: () => [kant * .1, -1, 0] }, tint }));
    return d;
  },
  /** Kap van een pij: een zachte rol stof rond de hals, met de kap zelf in de nek. Geef de pij dan kap: null */
  kap: (L, { tint = 'donker', r = .13, R = .20, y0 = .06, helling = .62 } = {}) => [
    { f: (x, y, z) => { if (y > -.55 || y < -2.7) return .4; const [X, Y, Z] = L.op(x, y, z); const d = (Y - HK - y0 + helling * (Z + .05)) * .62; const q = r * (1 + .5 * Math.min(1, Math.max(0, (.1 - Z) / .6))); let e = hypot(hypot(X * .94, Z + .27) - R - L.P.halsR, d) - q; if (e < .15) e += .016 * vouw(9 * d / q * .6 + 2.4 * abs(atan2(X, Z + .27))); return e * .8; }, veld: L.veld((X, Y, Z) => [Z + .27, 0, -X]), soort: 'stof', tint, lang: [24, 80] },
    { f: (x, y, z) => { if (y > -.2 || y < -2.6) return .4; const [X, Y, Z] = L.op(x, y, z); return hypot(X / .74, (Y - HK - .42) / .40, (Z + .80) / .26) * .26 - .26; }, veld: L.veld((X) => [X, -1.2 * abs(X), 0]), soort: 'stof', tint },
  ],
  /** Halssnoer: kralen worden als bolletjes getekend waar geen haar voor hangt */
  parels: (L, { n = 17, r = .050, laag = 0, breed = .50 } = {}) => ({ kralen: Array.from({ length: n }, (_, i) => { const t = i / (n - 1) * 2 - 1; return [t * breed, HK + .16 - laag - (.40) * (1 - t * t) ** .8 + .10, r * (1 - .18 * abs(t))]; }) }),
};
void PAPIER; void ell; void mix;
