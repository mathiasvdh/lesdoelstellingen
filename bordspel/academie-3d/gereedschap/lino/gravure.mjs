// Fijne gutssneden: een vlak vullen met strengen die een richting volgen en breder worden waar licht valt.
// Dezelfde snede dient voor haar, baard, hoeden en kleding. Zo lijkt alles door dezelfde hand gesneden.
import { INKT, PAPIER, Pad, V, guts, klem, lint, tussen, vlak, vereenvoudig, zacht } from './kit.mjs';

const { hypot, max, min, sin, cos, PI, abs, round, floor } = Math;
const B = 400; const H = 480;

// Een streng als pad: korte bochten in twee krommen, sterk gebogen strengen als lint.
function streng(p, pad) {
  const n = p.length;
  if (n < 3) return;
  let draai = 0;
  for (let i = 2; i < n; i++) {
    const a = Math.atan2(p[i - 1][1] - p[i - 2][1], p[i - 1][0] - p[i - 2][0]);
    const b = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]);
    draai += abs(Math.atan2(sin(b - a), cos(b - a)));
  }
  if (draai < 1.15) { guts(p, pad); return; }
  const m = min(9, max(5, round(draai * 2.4)));
  const q = Array.from({ length: m }, (_, i) => p[round(i * (n - 1) / (m - 1))].slice());
  q[0][2] = q[m - 1][2] = .3;
  lint(q, pad);
}

/**
 * Vult een gebied met strengen.
 *  binnen(x,y)    hoort dit punt erbij?
 *  richting(x,y)  [dx,dy] of null
 *  licht(x,y)     0 (donker) tot 1 (vol licht)
 *  afstand        ruimte tussen twee strengen, in beeldpunten
 *  lang           kortste en langste streng
 *  dik            dunste en dikste snede
 *  drempel        [vanaf hier half, vanaf hier licht, vanaf hier volle breedte]
 *  kans           kans dat een hele streng in de steunkleur komt (voor stof); 0 = kleur volgt het licht
 *  keer           true: de strengen worden juist dikker in het donker (voor wit haar en licht linnen)
 * Geeft {licht, half}: twee paden. half is de snede in de steunkleur.
 */
export function graveer({ binnen, richting, licht, vak = [0, 0, B, H], afstand = 4.6, lang = [16, 62], dik = [.7, 2.5],
  drempel = [.16, .34, .8], keer = false, kans = 0, ruw = .28, stop = .55, stap = 1.5, kiem = null, meest = 420, kort = 5, pads = null }) {
  const uit = pads || { licht: new Pad(), half: new Pad() };
  const af = new Float32Array(B * H).fill(99);
  const ruimte = afstand;
  const plek = (x, y) => (x < 0 || y < 0 || x >= B || y >= H ? -1 : floor(y) * B + floor(x));
  const mag = (x, y) => { const i = plek(x, y); return i >= 0 && binnen(x, y); };
  const stempel = (x, y) => {
    const r = Math.ceil(ruimte); const X = floor(x); const Y = floor(y);
    for (let j = max(0, Y - r); j <= min(H - 1, Y + r); j++) for (let i = max(0, X - r); i <= min(B - 1, X + r); i++) {
      const d = hypot(i + .5 - x, j + .5 - y); const q = j * B + i; if (d < af[q]) af[q] = d;
    }
  };
  let aantal = 0;
  const wacht = [];
  const loop = (x, y, s, L) => {
    const p = []; let gx = 0; let gy = 0;
    for (let l = 0; l < L; l += stap) {
      const r = richting(x, y); if (!r) break;
      let dx = r[0] * s; let dy = r[1] * s;
      if (l && dx * gx + dy * gy < -.2) break;
      const m = richting(x + dx * stap / 2, y + dy * stap / 2);
      if (m) { dx = m[0] * s; dy = m[1] * s; }
      x += dx * stap; y += dy * stap; gx = dx; gy = dy;
      const i = plek(x, y);
      if (i < 0 || !binnen(x, y) || af[i] < ruimte * stop) break;
      p.push([x, y]);
    }
    return p;
  };
  const poog = (x, y) => {
    const i = plek(x, y);
    if (i < 0 || af[i] < ruimte * .92 || !mag(x, y)) return false;
    const L = tussen(lang[0], lang[1]) / 2;
    const a = loop(x, y, -1, L * tussen(.6, 1.4)).reverse(); const b = loop(x, y, 1, L * tussen(.6, 1.4));
    const p = [...a, [x, y], ...b];
    if (p.length * stap < kort) { af[i] = 0; return false; }
    for (const q of p) stempel(q[0], q[1]);
    aantal++;
    const eigen = tussen(1 - ruw, 1 + ruw);
    // breedte per punt, en dan opdelen in stukken met dezelfde kleur
    const zijde = kans && tussen(0, 1) < kans ? -1 : 1;
    const w = p.map((q) => {
      const t = klem(licht(q[0], q[1]) * eigen, 0, 1);
      if (kans) { const d = keer ? 1 - t : t; return d < drempel[0] ? 0 : zijde * (dik[0] + (dik[1] - dik[0]) * klem((d - drempel[0]) / (drempel[2] - drempel[0]), 0, 1)); }
      if (keer) { const d = 1 - t; return d < drempel[0] ? 0 : d < drempel[1] ? -(dik[0] + (dik[1] - dik[0]) * .5 * (d - drempel[0]) / (drempel[1] - drempel[0])) : dik[0] + (dik[1] - dik[0]) * klem((d - drempel[1]) / (drempel[2] - drempel[1]), 0, 1); }
      if (t < drempel[0]) return 0;
      if (t < drempel[1]) return -(dik[0] + (dik[1] - dik[0]) * .55 * (t - drempel[0]) / (drempel[1] - drempel[0]));
      return dik[0] + (dik[1] - dik[0]) * klem((t - drempel[1]) / (drempel[2] - drempel[1]), 0, 1);
    });
    let s0 = 0;
    const teken = (a0, b0, kl) => {
      const n = b0 - a0 + 1; if (n * stap < kort) return;
      streng(p.slice(a0, b0 + 1).map((q, j) => { const u = n > 1 ? j / (n - 1) : .5; return [q[0], q[1], abs(w[a0 + j]) * (.35 + .65 * sin(PI * klem(u, .06, .94)))]; }), kl > 0 ? uit.licht : uit.half);
    };
    for (let j = 1; j <= p.length; j++) if (j === p.length || Math.sign(w[j]) !== Math.sign(w[s0])) { if (w[s0]) teken(max(0, s0 - 1), min(p.length - 1, j), w[s0]); s0 = j; }
    // buren links en rechts zijn de volgende kandidaten: zo liggen strengen netjes naast elkaar
    for (let j = 2; j < p.length; j += 6) { const c = p[max(0, j - 1)]; const d = p[min(p.length - 1, j + 1)]; const l = hypot(d[0] - c[0], d[1] - c[1]) || 1; const nx = -(d[1] - c[1]) / l; const ny = (d[0] - c[0]) / l; const r = ruimte * tussen(.98, 1.16); wacht.push([p[j][0] + nx * r, p[j][1] + ny * r], [p[j][0] - nx * r, p[j][1] - ny * r]); }
    return true;
  };
  const leeg = () => { while (wacht.length && aantal < meest) { const k = floor(tussen(0, min(wacht.length, 6))); const [x, y] = wacht.splice(k, 1)[0]; poog(x, y); } };
  if (kiem) for (const q of kiem) { poog(q[0], q[1]); leeg(); }
  // daarna de rest van het vlak aftasten
  const rest = [];
  for (let y = vak[1]; y < vak[3]; y += 4) for (let x = vak[0]; x < vak[2]; x += 4) if (mag(x, y)) rest.push([x + tussen(-1.6, 1.6), y + tussen(-1.6, 1.6)]);
  for (let i = rest.length - 1; i > 0; i--) { const j = floor(tussen(0, i + .999)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  for (const q of rest) { if (aantal >= meest) break; if (poog(q[0], q[1])) leeg(); }
  return uit;
}

// Masker uit een veelhoek: snel opzoeken of een punt erin ligt, en de afstand tot de rand (ruw).
export function maskerVan(punten) {
  const m = new Uint8Array(B * H);
  const p = punten;
  for (let y = 0; y < H; y++) {
    const kruis = [];
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i]; const b = p[j]; if ((a[1] > y + .5) !== (b[1] > y + .5)) kruis.push((b[0] - a[0]) * (y + .5 - a[1]) / (b[1] - a[1]) + a[0]); }
    kruis.sort((a, b) => a - b);
    for (let k = 0; k + 1 < kruis.length; k += 2) for (let x = max(0, Math.ceil(kruis[k] - .5)); x < min(B, kruis[k + 1] - .5); x++) m[y * B + x] = 1;
  }
  return (x, y) => x >= 0 && y >= 0 && x < B && y < H && m[floor(y) * B + floor(x)] === 1;
}

// Kleuren per soort haar of stof. grond = het vlak, licht en half = de sneden erin.
export function tint(naam, steun) {
  switch (naam) {
    case 'zwart': return { grond: INKT, licht: PAPIER, half: steun, drempel: [.20, .42, .95], dik: [.6, 2.1], afstand: 4.9 };
    case 'donker': return { grond: INKT, licht: PAPIER, half: steun, drempel: [.14, .32, .85], dik: [.7, 2.4], afstand: 4.6 };
    case 'grijs': return { grond: INKT, licht: PAPIER, half: steun, drempel: [.06, .17, .62], dik: [1, 3], afstand: 4.5 };
    case 'wit': return { grond: PAPIER, licht: INKT, half: steun, keer: true, drempel: [.10, .42, .98], dik: [.9, 3.4], afstand: 5 };
    case 'kleur': return { grond: INKT, licht: steun, half: steun, drempel: [.05, .14, .6], dik: [1, 3.1], afstand: 4.5, glans: [.52, .9] };
    case 'blond': return { grond: steun, licht: INKT, half: INKT, keer: true, drempel: [.16, .34, .95], dik: [.8, 3], afstand: 5, glans: [.5, .92] };
    default: throw new Error(`Onbekende tint ${naam}`);
  }
}
export { vlak, vereenvoudig, zacht };
