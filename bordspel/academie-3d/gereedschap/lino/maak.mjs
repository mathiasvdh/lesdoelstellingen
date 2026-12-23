// Zet een beschrijving om in een linosnede.
//   maak({ id, inkt, kop, huid, ogen, wenkbrauw, neus, mond, rimpels, haar, haarkleur, snor, baard, hoed, bril, kleed, kraag, grond, motief, voor }) -> svg
// Alles is in HANDLEIDING.md beschreven, met de namen die je kunt gebruiken.
import * as K from './kit.mjs';
import { graveer, maskerVan } from './gravure.mjs';
import { baard, snijDeel, snijStof, snor } from './haar.mjs';
import { KLEED, KRAAG, maakLijf } from './kleding.mjs';
import { HOED, bril } from './hoed.mjs';
import { BRAUW, TYPE, kapsel } from './typen.mjs';
import { MOTIEF, gronden } from './motief.mjs';

const { INKT, PAPIER, V, Pad, guts, tussen } = K;
const lijst = (a) => (a === undefined || a === null || a === false ? [] : Array.isArray(a) && typeof a[0] !== 'string' ? a : [a]);

// De drukinkten: elk portret heeft er een, naast zwart en papier.
export const INKTEN = {
  terracotta: '#c9603a', oker: '#d8973a', rood: '#cc4f43', staal: '#6f95a8', zee: '#4e8f8a', kastanje: '#b26a3b',
  olijf: '#8f9449', pruim: '#a06a86', leem: '#c98b5b', lavendel: '#8288b4', mos: '#639263', roze: '#d88a7d',
};
export const MAAT = { S: 107, cy: 188, cx: 200, schouder: 1 };

const RIMPEL = {
  voorhoofd: [[[-.40, .42, .003], [-.20, .46, .016], [-.02, .44, .014], [.10, .43, .003]], [[.0, .50, .003], [.18, .53, .015], [.34, .52, .014], [.46, .47, .003]], [[-.32, .57, .003], [-.08, .60, .015], [.16, .59, .013], [.34, .60, .003]]],
  frons: [[[-.030, .19, .003], [-.040, .26, .017], [-.028, .33, .003]], [[.040, .19, .003], [.050, .25, .016], [.042, .32, .003]]],
  kraai: [[[.46, .015, .003], [.52, .045, .013], [.565, .09, .003]], [[.47, -.04, .003], [.53, -.045, .012], [.575, -.03, .003]], [[-.46, .015, .003], [-.52, .045, .013], [-.565, .09, .003]], [[-.47, -.04, .003], [-.53, -.045, .012], [-.575, -.03, .003]]],
  neuslip: [[[.165, -.36, .003], [.235, -.46, .016], [.275, -.58, .014], [.27, -.68, .003]], [[-.165, -.36, .003], [-.235, -.46, .016], [-.275, -.58, .014], [-.27, -.68, .003]]],
  wang: [[[.40, -.42, .003], [.45, -.52, .013], [.43, -.64, .003]], [[-.40, -.42, .003], [-.45, -.52, .013], [-.43, -.64, .003]]],
};

// korte vorm: 'naam' of ['naam', {...}] of {...}
const kort = (q, sleutel) => (typeof q === 'string' ? { [sleutel]: q } : Array.isArray(q) ? { [sleutel]: q[0], ...(q[1] || {}) } : q);
export function maten(kop) {
  const uit = {}; for (const q of Array.isArray(kop) ? kop : [kop || {}]) { const t = typeof q === 'string' ? TYPE[q] : q; if (!t) throw new Error(`Onbekend gezichtstype ${q}`); Object.assign(uit, t); }
  return uit;
}
export function maak(s, { stap = 2 } = {}) {
  const S = INKTEN[s.inkt] || s.inkt; if (!S) throw new Error(`Onbekende inkt bij ${s.id}: ${s.inkt}`);
  const P = { ...MAAT, ...maten(s.kop) }; const L = maakLijf(P); const donker = s.huid === 'donker' || s.huid === 'midden';
  K.zaai((s.id || 1) * 131 + 7);
  // alles wat op het lijf en het hoofd zit
  const d = []; const kralen = [];
  const bij = (x) => { for (const q of lijst(x)) if (q) (Array.isArray(q) ? bij(q) : q.kralen ? kralen.push(...q.kralen) : d.push(q)); };
  const roep = (B, q, ...a) => (typeof q === 'function' ? q(L, P, K) : B[q[0]] ? B[q[0]](...a, q[1] || {}) : (() => { throw new Error(`Onbekend bij ${s.id}: ${q[0]}`); })());
  if (s.kleed) bij(roep(KLEED, s.kleed, L));
  for (const q of lijst(s.kraag)) bij(roep(KRAAG, q, L));
  const hk = s.haarkleur;
  if (s.haar) bij(kapsel(P, s.haar, hk));
  for (const q of lijst(s.hoed)) bij(typeof q === 'function' ? q(L, P, K) : HOED[q[0]](P, q[1] || {}));
  if (s.baard) bij(baard(P, { ...(hk ? { tint: hk } : {}), ...kort(s.baard, 'soort') }));
  if (s.snor) bij(snor(P, { ...(hk ? { tint: hk } : {}), ...kort(s.snor, 'soort') }));
  const k = K.maakKop(P, { delen: d, stap, zachtheid: 1 });
  const H = k.huid; const D = k.deel; const uit = [];
  const omtrek = (u) => (i) => Math.max(H.toon[i] < 0 ? H.rand[i] : 9, D ? (D.toon[i] < 0 ? D.rand[i] : 9) : -9) + u;
  const figuur = (x, y) => { const i = k.ix(x, y); return i >= 0 && omtrek(7)(i) > 0; };
  // 1. grond met losse sneden, 2. motief
  const vakken = []; let motief = '';
  for (const q of lijst(s.motief)) { const m = typeof q === 'function' ? q(S, K, k) : MOTIEF[q[0]](S, q[1] || {}, k); if (typeof m === 'string') motief += m; else { motief += m.svg; if (m.vrij) vakken.push(m.vrij); } }
  const g = lijst(s.grond || ['schuin']);
  uit.push(gronden(g[0][0], g[0][1] || {}, (x, y) => !figuur(x, y) && !vakken.some((f) => f(x, y)), S), motief);
  // 3. een dunne kier in de grondkleur maakt het hoofd los van wat erachter staat
  if (motief && s.kier !== 0) uit.push(V(S, k.vorm(omtrek(s.kier ?? 5), { min: 200, eps: .8, glad: 4 })));
  // 4. huid en gelaat
  const TH = s.huid === 'donker' ? .70 : s.huid === 'midden' ? .47 : .36;
  uit.push(K.huid(k, { steun: S, donker, T1: donker ? .16 : .15, TH, sneden: { d: 8, lang: 24, dik: .42 }, ...(s.licht || {}) }));
  const z = P.gier < 0 ? 1 : -1; const kleur = donker ? S : S;
  if (k.P.oor) uit.push(K.oor(k, z, { vul: kleur, rand: .02 }));
  const w = { ...(hk === 'wit' ? { licht: 'wit' } : hk === 'grijs' ? { licht: 'wit' } : {}), ...(typeof s.wenkbrauw === 'string' ? { p: s.wenkbrauw } : Array.isArray(s.wenkbrauw) ? { p: s.wenkbrauw[0], ...s.wenkbrauw[1] } : s.wenkbrauw || {}) }; if (typeof w.p === 'string') { if (!BRAUW[w.p]) throw new Error(`Onbekende wenkbrauw ${w.p}`); w.p = BRAUW[w.p]; } const bdik = (w.dik ?? 1); const punt = (p) => p.map(([x, y, q]) => [x, y + (w.hoger ?? 0) + (w.schuin ?? 0) * (x - .29), q * bdik]);
  const std = BRAUW.gewoon;
  for (const q of [-1, 1]) uit.push(K.oog(k, q, { ...(s.ogen || {}), ...((s.ogen || {})[q < 0 ? 'links' : 'rechts'] || {}) }), K.brauw(k, q, { haren: 5, snij: w.licht === 'wit' ? PAPIER : w.licht === 'kleur' ? S : null, lichten: w.licht ? 5 : 0, ...w, p: punt(w.p || std) }));
  if (s.rimpels) for (const [n, m] of Object.entries(s.rimpels)) uit.push(K.rimpels(k, donker ? INKT : INKT, ...RIMPEL[n].slice(0, n === 'voorhoofd' ? m : undefined).map((l) => l.map(([x, y, q]) => [x, y, q * (n === 'voorhoofd' ? 1 : m)]))));
  uit.push(K.neusrug(k), K.neus(k, { vleugels: [z], ...(s.neus || {}) }));
  if (s.mond !== false) uit.push(K.mond(k, { boven: donker ? INKT : S, onder: S, licht: donker ? PAPIER : PAPIER, ...(s.mond || {}) }));
  if (s.gelaat) uit.push(s.gelaat(k, S, K));
  for (const q of lijst(s.bril)) uit.push(bril(k, S, typeof q === 'string' ? { vorm: q } : q));
  // 5. kleding, haar, baard en hoed: elk deel is al afgedekt waar iets anders ervoor zit
  d.forEach((q, i) => {
    const { knopen, ...o } = q;
    uit.push(q.soort === 'stof' ? snijStof(k, i, S, o) : snijDeel(k, i, S, { rafel: q.soort === 'hoed' ? false : {}, ...o }));
    if (knopen) for (const y of knopen.y) { const n = L.L.uit(knopen.x, y, 0); const c = k.naarBeeld(...n); const j = k.ix(c[0], c[1]); const licht = q.tint === 'licht' || q.tint === 'kleur' || q.tint === 'wit'; if (j >= 0 && D.id[j] === i) uit.push(K.cirkel(licht ? INKT : PAPIER, c[0], c[1], knopen.r * P.S), K.cirkel(licht ? S : INKT, c[0], c[1], knopen.r * P.S * .5)); }
  });
  for (const [x, y, r] of kralen) { const c = k.naarBeeld(...L.L.uit(x, y, .3)); const j = k.ix(c[0], c[1]); if (j >= 0 && !(D && D.toon[j] >= 0 && d[D.id[j]].soort !== 'stof')) uit.push(K.cirkel(INKT, c[0], c[1], r * P.S + 1.6), K.cirkel(PAPIER, c[0], c[1], r * P.S), K.cirkel(S, c[0] + r * P.S * .30, c[1] + r * P.S * .34, r * P.S * .36)); }
  if (s.voor) uit.push(s.voor(k, S, K));
  void graveer; void maskerVan; void guts; void tussen; void Pad;
  return K.blad(S, uit.filter(Boolean).join(''));
}
