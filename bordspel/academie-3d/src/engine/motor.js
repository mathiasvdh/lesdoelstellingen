// De spelmotor. Eén motor draait elke regelset met dezelfde bouwstenen:
// De Academie (het spel) en het basisspel van Wingspan (enkel als ijkpunt in de simulaties).
//
// Opzet
// - De toestand `s` is gewone JSON. Opslaan, versturen, kopiëren en terugspoelen kan zonder omwegen.
// - Een stapel met taken (`s.st`) beschrijft wat er nog moet gebeuren. De motor werkt taken af tot
//   er een keuze nodig is. Die staat dan in `s.dec` met alle wettige opties in `s.dec.opt`.
// - `doe(i)` beantwoordt de keuze met optie i en werkt verder tot de volgende keuze.
// - Alle toeval loopt via `s.rng`, dus een partij is met dezelfde startwaarde exact te herhalen.
//
// Rijen: 0 = Lezen (ideeën), 1 = Schrijven (boeken), 2 = Spreken (kaarten).

export const LEZEN = 0;
export const SCHRIJVEN = 1;
export const SPREKEN = 2;
export const MAX_RIJ = 5;
export const BOEKKOST = [0, 1, 1, 2, 2];
// Opbrengst van een rijactie bij 0 tot 5 kaarten in de rij.
export const OPBRENGST = [
  [1, 1, 2, 2, 3, 3],
  [2, 2, 3, 3, 4, 4],
  [1, 1, 2, 2, 3, 3],
];
// Ruilen (kaart voor idee, idee voor boek, boek voor kaart) kan bij 1, 3 en 5 kaarten in de rij.
export const RUIL = [false, true, false, true, false, true];
export const BEURTEN = [8, 7, 6, 5];
export const DOELPUNTEN = [[4, 1, 0], [5, 2, 1], [6, 3, 2], [7, 4, 3]];
export const STENEN = 5;

const som = (a) => a[0] + a[1] + a[2] + a[3] + a[4];

// ---------------------------------------------------------------------------
// Inhoud (kaarten, doelen, bonussen) voorbereiden

export function maakSet(set) {
  const R = {
    zijden: [[0], [1], [2], [3], [4], [0, 1]],
    beurten: BEURTEN,
    doelpunten: DOELPUNTEN,
    ...set,
  };
  R.kaarten = set.kaarten.map((k, i) => ({
    ...k,
    i,
    rijen: k.rijen.slice(),
    kost: k.kost.slice(),
    wild: k.wild || 0,
    of: !!k.of,
    kostTot: k.of ? 1 : som(k.kost) + (k.wild || 0),
  }));
  // Bonussen met een vaste kaartvoorwaarde: vooraf per kaart uitgerekend.
  R.bonussen = set.bonussen.map((b, i) => ({
    ...b, i, past: b.kaart ? R.kaarten.map((k) => (b.kaart(k) ? 1 : 0)) : null,
  }));
  R.doelen = set.doelen.map((d, i) => ({ ...d, i }));
  // Welke zijden van de dobbelsteen kunnen welk idee geven.
  R.zijMasker = R.zijden.map((z) => z.reduce((m, t) => m | (1 << t), 0));
  return R;
}

// ---------------------------------------------------------------------------
// Toestand

export function nieuwSpel(R, { n = 2, seed = 1, namen = [] } = {}) {
  const s = {
    v: 1, set: R.naam, n, rng: seed >>> 0, ronde: 0, start: 0, aan: 0, beurt: 0,
    fase: 'opzet', st: [], dec: null,
    stapel: R.kaarten.map((_, i) => i), af: [], open: [-1, -1, -1],
    bStapel: R.bonussen.map((_, i) => i), bAf: [],
    doelen: [], uitslag: [], bib: [], weg: 0, pakt: 0, eind: null,
    sp: [],
  };
  const M = new Motor(R, s);
  M.schud(s.stapel);
  M.schud(s.bStapel);
  // Vier van de acht tegels, telkens met een willekeurige kant boven.
  const tegels = R.tegels.slice();
  M.schud(tegels);
  for (let r = 0; r < 4; r++) s.doelen.push(tegels[r][M.kans() < 0.5 ? 0 : 1]);
  M.gooiAlles();
  s.start = Math.floor(M.kans() * n);
  for (let p = 0; p < n; p++) {
    const kaarten = [];
    for (let i = 0; i < 5; i++) kaarten.push(s.stapel.pop());
    s.sp.push({
      naam: namen[p] || `Speler ${p + 1}`, idee: [0, 0, 0, 0, 0], hand: [], bonus: [],
      rijen: [[], [], []], blok: 0, dp: 0,
      opzet: { kaarten, bonus: [s.bStapel.pop(), s.bStapel.pop()] },
    });
  }
  for (let i = 0; i < 3; i++) s.open[i] = s.stapel.pop();
  return s;
}

const kloonSlot = (x) => ({ c: x.c, e: x.e, b: x.b, g: x.g.length ? x.g.slice() : x.g, u: x.u });
export function kloon(s) {
  const sp = new Array(s.n);
  for (let p = 0; p < s.n; p++) {
    const q = s.sp[p];
    sp[p] = {
      naam: q.naam, idee: q.idee.slice(), hand: q.hand.slice(), bonus: q.bonus.slice(),
      rijen: [q.rijen[0].map(kloonSlot), q.rijen[1].map(kloonSlot), q.rijen[2].map(kloonSlot)],
      blok: q.blok, dp: q.dp, opzet: q.opzet,
    };
  }
  return {
    v: s.v, set: s.set, n: s.n, rng: s.rng, ronde: s.ronde, start: s.start, aan: s.aan, beurt: s.beurt,
    fase: s.fase, st: s.st.slice(), dec: s.dec,
    stapel: s.stapel.slice(), af: s.af.slice(), open: s.open.slice(),
    bStapel: s.bStapel.slice(), bAf: s.bAf.slice(),
    doelen: s.doelen, uitslag: s.uitslag.slice(), bib: s.bib.slice(), weg: s.weg, pakt: s.pakt, eind: s.eind,
    sp,
  };
}

// ---------------------------------------------------------------------------
// Betalen

// Kan deze kaart betaald worden met deze ideeën? Twee ideeën tellen samen als één idee naar keuze.
export function betaalbaar(k, f) {
  const tot = som(f);
  if (k.kostTot === 0) return true;
  if (k.of) {
    for (let i = 0; i < 5; i++) if (k.kost[i] && f[i]) return true;
    return tot >= 2;
  }
  let tekort = 0;
  let direct = 0;
  for (let i = 0; i < 5; i++) {
    const c = k.kost[i];
    const d = c < f[i] ? c : f[i];
    direct += d;
    tekort += c - d;
  }
  return tot - direct >= k.wild + 2 * tekort;
}

// Hoeveel ideeën komen we tekort (0 = betaalbaar). Ruwe maat voor bots.
export function tekort(k, f) {
  const tot = som(f);
  if (k.kostTot === 0) return 0;
  if (k.of) {
    for (let i = 0; i < 5; i++) if (k.kost[i] && f[i]) return 0;
    return tot >= 2 ? 0 : 1;
  }
  let te = 0;
  let direct = 0;
  for (let i = 0; i < 5; i++) {
    const d = Math.min(k.kost[i], f[i]);
    direct += d;
    te += k.kost[i] - d;
  }
  const over = tot - direct - k.wild;
  if (over >= 2 * te) return 0;
  if (over < 0) return te - over;
  return Math.ceil((2 * te - over) / 2);
}

// Klopt deze betaling precies (niets te veel, niets te weinig)?
export function geldigeBetaling(k, x) {
  return Array.isArray(x) && x.length === 5 && x.every((v) => Number.isInteger(v) && v >= 0) && precies(k, x);
}

function precies(k, x) {
  const tot = som(x);
  if (k.of) {
    if (tot === 1) return x.some((v, i) => v && k.kost[i]);
    return tot === 2 && !x.some((v, i) => v && k.kost[i]);
  }
  let te = 0;
  let direct = 0;
  for (let i = 0; i < 5; i++) {
    const d = Math.min(k.kost[i], x[i]);
    direct += d;
    te += k.kost[i] - d;
  }
  return tot - direct === k.wild + 2 * te;
}

// Alle manieren om precies te betalen, goedkoopste eerst.
export function betalingen(k, f) {
  if (k.kostTot === 0) return [[0, 0, 0, 0, 0]];
  const uit = [];
  const x = [0, 0, 0, 0, 0];
  const max = 2 * k.kostTot;
  const loop = (i, tot) => {
    if (i === 5) {
      if (precies(k, x)) uit.push(x.slice());
      return;
    }
    for (let v = 0; v <= f[i] && tot + v <= max; v++) {
      x[i] = v;
      loop(i + 1, tot + v);
    }
    x[i] = 0;
  };
  loop(0, 0);
  uit.sort((a, b) => som(a) - som(b));
  return uit;
}

// Snelle automatische betaling: eerst wat gevraagd is, daarna van de soort waarvan het meest over is.
export function besteBetaling(k, f, waarde = null) {
  const over = f.slice();
  const x = [0, 0, 0, 0, 0];
  const nut = waarde || [1, 1, 1, 1, 1];
  const slechtste = () => {
    let b = -1;
    let bv = 1e9;
    for (let i = 0; i < 5; i++) {
      if (!over[i]) continue;
      const v = nut[i] - 0.18 * over[i];
      if (v < bv) { bv = v; b = i; }
    }
    return b;
  };
  if (k.kostTot === 0) return x;
  if (k.of) {
    let b = -1;
    let bv = 1e9;
    for (let i = 0; i < 5; i++) {
      if (!k.kost[i] || !f[i]) continue;
      const v = nut[i] - 0.18 * f[i];
      if (v < bv) { bv = v; b = i; }
    }
    if (b >= 0) { x[b] = 1; return x; }
    for (let j = 0; j < 2; j++) { const w = slechtste(); if (w < 0) return null; x[w]++; over[w]--; }
    return x;
  }
  let nog = k.wild;
  for (let i = 0; i < 5; i++) {
    const d = Math.min(k.kost[i], f[i]);
    x[i] += d;
    over[i] -= d;
    nog += 2 * (k.kost[i] - d);
  }
  while (nog-- > 0) {
    const w = slechtste();
    if (w < 0) return null;
    x[w]++;
    over[w]--;
  }
  return x;
}

export const boekenOp = (sp) => {
  let t = 0;
  for (const rij of sp.rijen) for (const x of rij) t += x.e;
  return t;
};

// ---------------------------------------------------------------------------
// De motor

export class Motor {
  constructor(R, s, gebeurtenissen = null) {
    this.R = R;
    this.s = s;
    this.ev = gebeurtenissen; // lijst waarin de interface kan meelezen, of null
  }

  // --- toeval ---
  kans() {
    const s = this.s;
    s.rng = (s.rng + 0x6d2b79f5) | 0;
    let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  schud(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.kans() * (i + 1));
      const x = a[i];
      a[i] = a[j];
      a[j] = x;
    }
    return a;
  }

  gooiSteen() { return Math.floor(this.kans() * 6); }

  gooiAlles() {
    const s = this.s;
    s.bib = [];
    for (let i = 0; i < STENEN; i++) s.bib.push(this.gooiSteen());
    s.bib.sort((a, b) => a - b);
    if (this.ev) this.ev.push({ e: 'bibliotheek', stenen: s.bib.slice() });
  }

  // --- hulpjes ---
  kaart(c) { return this.R.kaarten[c]; }

  slot(p, r, i) { return this.s.sp[p].rijen[r][i]; }

  meld(x) { if (this.ev) this.ev.push(x); }

  hoortBij(c, trad) {
    const t = this.R.kaarten[c].trad;
    return t === trad || t === 4;
  }

  vraag(p, k, opt, extra) {
    // Eén mogelijkheid is geen keuze.
    if (opt.length === 1 && !(extra && extra.altijd)) {
      const d = { k, p, opt, ...extra };
      this[`na_${k}`](d, opt[0], null);
      return;
    }
    this.s.dec = { k, p, opt, ...extra };
  }

  doe(i, extra = null) {
    const d = this.s.dec;
    if (!d) throw new Error('Er is geen keuze te maken');
    const o = d.opt[i];
    if (o === undefined) throw new Error(`Ongeldige keuze ${i} bij ${d.k}`);
    if (extra && o.a === 'A') this.keurBetaling(d.p, o, extra);
    this.s.dec = null;
    this[`na_${d.k}`](d, o, extra);
    this.loop();
  }

  // Keurt een betaling vooraf. Zo laat een fout nooit een half uitgevoerde beurt na.
  keurBetaling(p, o, { betaal, boeken }) {
    const q = this.s.sp[p];
    if (betaal && (!geldigeBetaling(this.kaart(o.c), betaal) || betaal.some((v, i) => v > q.idee[i]))) throw new Error('Ongeldige betaling');
    if (!boeken) return;
    if (boeken.length > BOEKKOST[q.rijen[o.r].length]) throw new Error('Te veel boeken');
    const over = q.rijen.map((rij) => rij.map((x) => x.e));
    for (const [r, i] of boeken) {
      if (!over[r] || !over[r][i]) throw new Error('Geen boek op die plaats');
      over[r][i]--;
    }
  }

  loop() {
    const s = this.s;
    while (!s.dec && s.fase === 'spel') {
      const t = s.st.pop();
      if (!t) throw new Error('Lege takenstapel tijdens het spel');
      this[`t_${t.t}`](t);
    }
  }

  duw(t) { this.s.st.push(t); }

  // --- voorraden ---
  trekStapel() {
    const s = this.s;
    if (!s.stapel.length) {
      if (!s.af.length) return -1;
      s.stapel = s.af;
      s.af = [];
      this.schud(s.stapel);
      this.meld({ e: 'schud' });
    }
    return s.stapel.pop();
  }

  trekBonus() {
    const s = this.s;
    if (!s.bStapel.length) {
      if (!s.bAf.length) return -1;
      s.bStapel = s.bAf;
      s.bAf = [];
      this.schud(s.bStapel);
    }
    return s.bStapel.pop();
  }

  krijg(p, t, n, van, bij, z) {
    this.s.sp[p].idee[t] += n;
    if (p === this.s.aan) this.s.pakt |= 1 << t;
    this.meld({ e: 'idee', p, t, n, van, bij, z });
  }

  legBoek(p, r, i, n = 1, bij = null) {
    const x = this.slot(p, r, i);
    const kan = Math.min(n, this.kaart(x.c).cap - x.e);
    if (kan <= 0) return 0;
    x.e += kan;
    this.meld({ e: 'boek', p, r, i, n: kan, bij });
    return kan;
  }

  citeer(p, r, i, c, van) {
    const x = this.slot(p, r, i);
    x.g = x.g.concat(c);
    this.meld({ e: 'citeer', p, r, i, c, van });
  }

  // --- opzet ---
  // keuze = { kaarten: [kaartnummers die je houdt], idee: [0/1 per soort], bonus: bonusnummer }
  opzetGeldig(p, keuze) {
    const o = this.s.sp[p].opzet;
    if (this.s.fase !== 'opzet' || !o || o.klaar) return false;
    const k = keuze.kaarten;
    if (new Set(k).size !== k.length || !k.every((c) => o.kaarten.includes(c))) return false;
    if (keuze.idee.length !== 5 || !keuze.idee.every((v) => v === 0 || v === 1)) return false;
    return k.length + som(keuze.idee) === 5 && o.bonus.includes(keuze.bonus);
  }

  doeOpzet(p, keuze) {
    const s = this.s;
    if (!this.opzetGeldig(p, keuze)) throw new Error('Ongeldige opzet');
    const q = s.sp[p];
    q.hand = keuze.kaarten.slice();
    q.idee = keuze.idee.slice();
    q.bonus = [keuze.bonus];
    for (const c of q.opzet.kaarten) if (!q.hand.includes(c)) s.af.push(c);
    for (const b of q.opzet.bonus) if (b !== keuze.bonus) s.bAf.push(b);
    q.opzet = { klaar: true };
    this.meld({ e: 'opzet', p });
    if (s.sp.every((x) => x.opzet && x.opzet.klaar)) {
      for (const x of s.sp) x.opzet = null;
      s.fase = 'spel';
      this.beginRonde();
      this.loop();
    }
  }

  beginRonde() {
    const s = this.s;
    for (const q of s.sp) q.blok = this.R.beurten[s.ronde];
    this.meld({ e: 'ronde', ronde: s.ronde, start: s.start });
    this.duw({ t: 'beurt', p: s.start });
  }

  // --- beurt ---
  // Alle wettige manieren om nu een kaart uit te spelen (in bepaalde rijen).
  speelOpties(p, rijen = [0, 1, 2]) {
    const q = this.s.sp[p];
    const boeken = boekenOp(q);
    const opt = [];
    for (let h = 0; h < q.hand.length; h++) {
      const k = this.R.kaarten[q.hand[h]];
      let kan = -1;
      for (const r of k.rijen) {
        if (!rijen.includes(r)) continue;
        const len = q.rijen[r].length;
        if (len >= MAX_RIJ || boeken < BOEKKOST[len]) continue;
        if (kan < 0) kan = betaalbaar(k, q.idee) ? 1 : 0;
        if (kan) opt.push({ a: 'A', c: k.i, r });
      }
    }
    return opt;
  }

  t_beurt(t) {
    const s = this.s;
    const q = s.sp[t.p];
    s.aan = t.p;
    s.beurt++;
    s.weg = 0;
    s.pakt = 0;
    for (const rij of q.rijen) for (const x of rij) x.u = 0;
    this.meld({ e: 'beurt', p: t.p, blok: q.blok });
    const opt = this.speelOpties(t.p);
    opt.push({ a: 'R', r: 0 }, { a: 'R', r: 1 }, { a: 'R', r: 2 });
    s.dec = { k: 'hoofd', p: t.p, opt };
  }

  na_hoofd(d, o, extra) {
    const s = this.s;
    const q = s.sp[d.p];
    q.blok--;
    this.duw({ t: 'eindeBeurt', p: d.p });
    if (o.a === 'A') {
      this.meld({ e: 'stelAan', p: d.p, c: o.c, r: o.r });
      this.duw({ t: 'aanstellen', p: d.p, c: o.c, r: o.r, extra });
      return;
    }
    const len = q.rijen[o.r].length;
    this.meld({ e: 'actie', p: d.p, r: o.r, n: OPBRENGST[o.r][len], len });
    // Volgorde: opbrengst, ruil, roze krachten van de anderen, eigen bruine krachten.
    this.duw({ t: 'bruin', p: d.p, r: o.r, i: len - 1 });
    this.duw({ t: 'roze', p: d.p, w: o.r === 0 ? 'L' : o.r === 1 ? 'S' : 'P' });
    if (RUIL[len]) this.duw({ t: 'ruil', p: d.p, r: o.r });
    const n = OPBRENGST[o.r][len];
    if (o.r === 0) this.duw({ t: 'steen', p: d.p, n });
    else if (o.r === 1) this.duw({ t: 'leg', p: d.p, n });
    else this.duw({ t: 'trek', p: d.p, n });
  }

  t_eindeBeurt(t) {
    const s = this.s;
    if (s.weg > 0 && s.sp[t.p].hand.length) {
      s.weg--;
      this.duw(t);
      this.vraag(t.p, 'weg', s.sp[t.p].hand.slice(), {});
      return;
    }
    s.weg = 0;
    for (let i = 0; i < 3; i++) {
      if (s.open[i] < 0) {
        s.open[i] = this.trekStapel();
        this.meld({ e: 'open', plek: i, c: s.open[i] });
      }
    }
    this.meld({ e: 'eindeBeurt', p: t.p });
    const v = (t.p + 1) % s.n;
    if (s.sp[v].blok > 0) this.duw({ t: 'beurt', p: v });
    else this.duw({ t: 'eindeRonde' });
  }

  na_weg(d, c) {
    const q = this.s.sp[d.p];
    q.hand.splice(q.hand.indexOf(c), 1);
    this.s.af.push(c);
    this.meld({ e: 'weg', p: d.p, c });
  }

  // --- einde ronde en einde spel ---
  t_eindeRonde() {
    const s = this.s;
    this.duw({ t: 'scoorRonde' });
    // Groenblauwe krachten, in beurtvolgorde vanaf de startspeler.
    for (let k = s.n - 1; k >= 0; k--) this.duw({ t: 'blauw', p: (s.start + k) % s.n, klaar: [] });
  }

  // Krachten met een vast gevolg gaan vanzelf eerst. Blijven er meer over, dan kiest de speler de volgorde.
  t_blauw(t) {
    const kracht = (x) => this.kaart(x.c).kracht;
    const opt = plekken(this.s.sp[t.p], (x) => kracht(x) && kracht(x).kl === 'blauw' && !t.klaar.includes(x.c));
    if (!opt.length) return;
    const vast = opt.find(([r, i]) => kracht(this.slot(t.p, r, i)).op.every((o) => o.o === 'bewaar'
      || (o.o === 'boek' && o.op === 'hier') || (o.o === 'idee' && o.uit !== 'bib' && typeof o.t === 'number')));
    if (vast) this.na_blauw({ p: t.p, taak: t }, vast);
    else this.vraag(t.p, 'blauw', opt, { taak: t });
  }

  na_blauw(d, o) {
    this.duw({ ...d.taak, klaar: d.taak.klaar.concat(this.slot(d.p, o[0], o[1]).c) });
    this.duw({ t: 'kracht', p: d.p, r: o[0], i: o[1] });
  }

  t_scoorRonde() {
    const s = this.s;
    const d = this.R.doelen[s.doelen[s.ronde]];
    const tel = s.sp.map((_, p) => telDoel(this.R, s, p, d));
    const pt = verdeelDoelpunten(tel, this.R.doelpunten[s.ronde]);
    pt.forEach((x, p) => { s.sp[p].dp += x; });
    s.uitslag.push({ tel, pt });
    this.meld({ e: 'doel', ronde: s.ronde, doel: d.i, tel, pt });
    for (let i = 0; i < 3; i++) if (s.open[i] >= 0) s.af.push(s.open[i]);
    s.ronde++;
    if (s.ronde >= 4) {
      s.open = [-1, -1, -1];
      s.fase = 'einde';
      s.eind = s.sp.map((_, p) => eindscore(this.R, s, p));
      this.meld({ e: 'einde', eind: s.eind });
      return;
    }
    for (let i = 0; i < 3; i++) s.open[i] = this.trekStapel();
    this.meld({ e: 'openNieuw', open: s.open.slice() });
    s.start = (s.start + 1) % s.n;
    this.beginRonde();
  }

  // --- aanstellen ---
  t_aanstellen(t) {
    const s = this.s;
    const q = s.sp[t.p];
    const k = this.kaart(t.c);
    let x = t.extra && t.extra.betaal;
    if (!x) {
      const opt = betalingen(k, q.idee);
      if (opt.length > 1) {
        s.dec = { k: 'betaal', p: t.p, opt, c: t.c, r: t.r, t };
        return;
      }
      x = opt[0];
    }
    this.betaalEnPlaats(t, x);
  }

  na_betaal(d, o) { this.betaalEnPlaats(d.t, o); }

  betaalEnPlaats(t, x) {
    const q = this.s.sp[t.p];
    for (let i = 0; i < 5; i++) q.idee[i] -= x[i];
    this.meld({ e: 'betaal', p: t.p, x, c: t.c });
    this.duw({ t: 'plaats', p: t.p, c: t.c, r: t.r, bis: t.bis });
    const n = BOEKKOST[q.rijen[t.r].length];
    if (n) this.duw({ t: 'boekkost', p: t.p, n, eieren: t.extra && t.extra.boeken });
  }

  t_boekkost(t) {
    if (t.n <= 0) return;
    const q = this.s.sp[t.p];
    if (t.eieren && t.eieren.length) {
      const [r, i] = t.eieren[0];
      this.duw({ ...t, n: t.n - 1, eieren: t.eieren.slice(1) });
      this.neemBoek(t.p, r, i);
      return;
    }
    const opt = plekken(q, (x) => x.e > 0);
    this.duw({ ...t, n: t.n - 1 });
    this.vraag(t.p, 'boekkost', opt, { n: t.n });
  }

  na_boekkost(d, o) { this.neemBoek(d.p, o[0], o[1]); }

  neemBoek(p, r, i) {
    this.slot(p, r, i).e--;
    this.meld({ e: 'boekWeg', p, r, i });
  }

  t_plaats(t) {
    const q = this.s.sp[t.p];
    q.hand.splice(q.hand.indexOf(t.c), 1);
    const rij = q.rijen[t.r];
    rij.push({ c: t.c, e: 0, b: 0, g: [], u: 0 });
    const i = rij.length - 1;
    this.meld({ e: 'plaats', p: t.p, c: t.c, r: t.r, i, ...(t.bis ? { bis: 1 } : {}) });
    this.duw({ t: 'roze', p: t.p, w: `A${t.r}` });
    const kr = this.kaart(t.c).kracht;
    if (kr && kr.kl === 'wit') this.duw({ t: 'kracht', p: t.p, r: t.r, i });
  }

  // --- ideeën uit de Bibliotheek ---
  // t: { p, n, f: masker van toegelaten soorten (of niets), bewaar: [r,i] als bewaren op die kaart mag }
  t_steen(t) {
    if (t.n <= 0) return;
    const s = this.s;
    if (!s.bib.length) this.gooiAlles();
    const opt = [];
    const gelijk = s.bib.every((z) => z === s.bib[0]);
    for (let k = 0; k < s.bib.length; k++) {
      const z = s.bib[k];
      if (k && s.bib[k - 1] === z) continue; // gesorteerd: elke zijde één keer
      for (const soort of this.R.zijden[z]) if (!t.f || t.f & (1 << soort)) opt.push({ z, t: soort });
    }
    if (gelijk) {
      if (!opt.length) opt.push({ niks: 1 });
      opt.push({ her: 1 });
    }
    if (!opt.length) return;
    this.vraag(t.p, 'steen', opt, { n: t.n, taak: t, bij: t.bij });
  }

  na_steen(d, o) {
    const t = d.taak;
    if (o.niks) return;
    if (o.her) {
      this.meld({ e: 'herrol', p: d.p });
      this.gooiAlles();
      this.duw(t);
      return;
    }
    this.neemSteen(d.p, o.z, o.t, t.bij);
    if (t.n > 1) this.duw({ ...t, n: t.n - 1 });
    if (t.bewaar) this.duw({ t: 'magBewaren', p: d.p, r: t.bewaar[0], i: t.bewaar[1], soort: o.t });
  }

  neemSteen(p, z, soort, bij) {
    const s = this.s;
    s.bib.splice(s.bib.indexOf(z), 1);
    this.krijg(p, soort, 1, 'bib', bij, z);
    if (!s.bib.length) this.gooiAlles();
  }

  t_magBewaren(t) {
    this.vraag(t.p, 'bewaren', [1, 0], { soort: t.soort, r: t.r, i: t.i });
  }

  na_bewaren(d, o) {
    if (!o) return;
    this.s.sp[d.p].idee[d.soort]--;
    this.slot(d.p, d.r, d.i).b++;
    this.meld({ e: 'bewaar', p: d.p, r: d.r, i: d.i, t: d.soort, n: 1, van: 'eigen' });
  }

  // --- boeken leggen ---
  // t: { p, n, trad: enkel op deze traditie, niet: [r,i] niet op deze kaart, geen: [[r,i]..] elk boek op een andere kaart }
  t_leg(t) {
    if (t.n <= 0) return;
    const q = this.s.sp[t.p];
    const opt = plekken(q, (x, r, i) => {
      const k = this.R.kaarten[x.c];
      if (x.e >= k.cap) return false;
      if (t.trad !== undefined && k.trad !== t.trad && k.trad !== 4) return false;
      if (t.geen && t.geen.some((y) => y[0] === r && y[1] === i)) return false;
      return !(t.niet && t.niet[0] === r && t.niet[1] === i);
    });
    if (!opt.length) { this.meld({ e: 'geenPlaats', p: t.p }); return; }
    this.vraag(t.p, 'leg', opt, { n: t.n, taak: t, bij: t.bij });
  }

  na_leg(d, o) {
    this.legBoek(d.p, o[0], o[1], 1, d.bij);
    if (d.taak.n > 1) this.duw({ ...d.taak, n: d.taak.n - 1, geen: d.taak.geen && d.taak.geen.concat([o]) });
  }

  // --- kaarten trekken ---
  trekOpties(stapel) {
    const s = this.s;
    const opt = [];
    if (!stapel) for (let i = 0; i < 3; i++) if (s.open[i] >= 0) opt.push(i);
    if (s.stapel.length || s.af.length) opt.push(3);
    return opt;
  }

  // t: { p, n, stapel: enkel van de stapel, weg: zoveel kaarten afleggen op het einde van de beurt }
  t_trek(t) {
    if (t.n <= 0) return;
    const opt = this.trekOpties(t.stapel);
    if (opt.length) this.vraag(t.p, 'trek', opt, { n: t.n, taak: t, bij: t.bij });
  }

  na_trek(d, o) {
    const s = this.s;
    let c;
    if (o === 3) c = this.trekStapel();
    else { c = s.open[o]; s.open[o] = -1; }
    if (d.taak.t === 'verdeel') {
      this.meld({ e: 'verdeelKaart', p: d.p, c, van: o });
      this.duw({ ...d.taak, nog: d.taak.nog - 1, kr: d.taak.kr.concat(c) });
      return;
    }
    s.sp[d.p].hand.push(c);
    this.meld({ e: 'trek', p: d.p, c, van: o });
    // Afleggen hoeft enkel als er echt een kaart getrokken is.
    if (d.taak.weg) s.weg += d.taak.weg;
    if (d.taak.n > 1) this.duw({ ...d.taak, n: d.taak.n - 1, weg: 0 });
  }

  // --- ruilen bij een rijactie ---
  t_ruil(t) {
    const q = this.s.sp[t.p];
    if (t.r === 0) {
      if (q.hand.length) this.vraag(t.p, 'ruilKaart', [-1, ...q.hand], {});
    } else if (t.r === 1) {
      const opt = [-1];
      for (let i = 0; i < 5; i++) if (q.idee[i]) opt.push(i);
      const plaats = q.rijen.some((rij) => rij.some((x) => x.e < this.R.kaarten[x.c].cap));
      if (opt.length > 1 && plaats) this.vraag(t.p, 'ruilIdee', opt, {});
    } else {
      const opt = plekken(q, (x) => x.e > 0);
      if (opt.length) this.vraag(t.p, 'ruilBoek', [-1, ...opt], {});
    }
  }

  na_ruilKaart(d, c) {
    if (c === -1) return;
    const q = this.s.sp[d.p];
    q.hand.splice(q.hand.indexOf(c), 1);
    this.s.af.push(c);
    this.meld({ e: 'weg', p: d.p, c, ruil: 1 });
    this.duw({ t: 'steen', p: d.p, n: 1 });
  }

  na_ruilIdee(d, i) {
    if (i === -1) return;
    this.s.sp[d.p].idee[i]--;
    this.meld({ e: 'ideeWeg', p: d.p, t: i, n: 1, ruil: 1 });
    this.duw({ t: 'leg', p: d.p, n: 1 });
  }

  na_ruilBoek(d, o) {
    if (o === -1) return;
    this.neemBoek(d.p, o[0], o[1]);
    this.duw({ t: 'trek', p: d.p, n: 1 });
  }

  // --- krachten ---
  t_bruin(t) {
    if (t.i < 0) return;
    if (t.i > 0) this.duw({ t: 'bruin', p: t.p, r: t.r, i: t.i - 1 });
    const x = this.slot(t.p, t.r, t.i);
    if (!x) return;
    const kr = this.kaart(x.c).kracht;
    if (kr && kr.kl === 'bruin') this.duw({ t: 'kracht', p: t.p, r: t.r, i: t.i });
  }

  t_kracht(t) {
    const x = this.slot(t.p, t.r, t.i);
    if (!x) return;
    const kr = this.kaart(x.c).kracht;
    this.meld({ e: 'kracht', p: t.p, r: t.r, i: t.i, c: x.c, kl: kr.kl });
    this.duw({ t: 'op', p: t.p, r: t.r, i: t.i, ops: kr.op, j: 0 });
  }

  // Een reeks stappen van een kracht. p = wie de stap uitvoert, (o, r, i) = op welke kaart de kracht staat.
  t_op(t) {
    const op = t.ops[t.j];
    if (!op) return;
    if (t.j + 1 < t.ops.length) this.duw({ ...t, j: t.j + 1 });
    this[`o_${op.o}`](t, op);
  }

  dan(t, ops, p = t.p) {
    if (ops && ops.length) this.duw({ t: 'op', p, r: t.r, i: t.i, ops, j: 0, baas: t.baas ?? t.p, gaf: t.gaf });
  }

  bijKaart(t) { return [t.baas ?? t.p, t.r, t.i]; }

  o_idee(t, op) {
    const n = op.n || 1;
    if (op.uit === 'bib') {
      const soorten = op.t === '*' ? null : Array.isArray(op.t) ? op.t : [op.t];
      const f = soorten ? soorten.reduce((m, x) => m | (1 << x), 0) : 0;
      this.duw({ t: op.alle ? 'alleStenen' : 'steen', p: t.p, n, f, bij: this.bijKaart(t), bewaar: op.bewaar ? [t.r, t.i] : undefined });
      return;
    }
    if (typeof op.t === 'number') {
      this.krijg(t.p, op.t, n, 'voorraad', this.bijKaart(t));
      return;
    }
    // Wie een idee ruilt, krijgt een andere soort terug.
    const opt = (op.t === '*' ? [0, 1, 2, 3, 4] : op.t).filter((x) => x !== t.gaf);
    this.vraag(t.p, 'soort', opt, { n, bij: this.bijKaart(t) });
  }

  na_soort(d, o) {
    this.krijg(d.p, o, 1, 'voorraad', d.bij);
    if (d.n > 1) this.vraag(d.p, 'soort', d.opt, { n: d.n - 1, bij: d.bij });
  }

  // Alle stenen van één soort nemen (na eventueel hergooien als alle stenen gelijk zijn).
  t_alleStenen(t) {
    const s = this.s;
    if (!s.bib.length) this.gooiAlles();
    const kan = s.bib.filter((z) => this.R.zijMasker[z] & t.f).length;
    if (s.bib.every((z) => z === s.bib[0])) {
      this.vraag(t.p, 'alleOfHer', kan ? [0, 1] : [1, 0], { taak: t, kan });
      return;
    }
    this.neemAlle(t, kan);
  }

  na_alleOfHer(d, o) {
    if (o === 1) {
      this.meld({ e: 'herrol', p: d.p });
      this.gooiAlles();
      this.duw(d.taak);
      return;
    }
    this.neemAlle(d.taak, d.kan);
  }

  neemAlle(t, kan) {
    const s = this.s;
    let soort = 0;
    while (!(t.f & (1 << soort))) soort++;
    for (let k = 0; k < kan; k++) {
      const z = s.bib.find((y) => this.R.zijMasker[y] & t.f);
      if (z === undefined) break;
      this.neemSteen(t.p, z, soort, t.bij);
    }
  }

  o_bewaar(t, op) {
    const x = this.slot(t.p, t.r, t.i);
    if (!x) return;
    x.b += op.n || 1;
    this.meld({ e: 'bewaar', p: t.p, r: t.r, i: t.i, t: op.t, n: op.n || 1, van: 'voorraad' });
  }

  o_boek(t, op) {
    const n = op.n || 1;
    if (op.op === 'hier') {
      this.legBoek(t.p, t.r, t.i, n, this.bijKaart(t));
      return;
    }
    const taak = { t: 'leg', p: t.p, n, bij: this.bijKaart(t) };
    if (op.trad !== undefined) taak.trad = op.trad;
    if (op.ander) taak.niet = [t.r, t.i];
    this.duw(taak);
  }

  o_boekElk(t, op) {
    const q = this.s.sp[t.p];
    for (let r = 0; r < 3; r++) {
      if (op.rij !== undefined && op.rij !== r) continue;
      for (let i = 0; i < q.rijen[r].length; i++) {
        if (op.trad === undefined || this.hoortBij(q.rijen[r][i].c, op.trad)) this.legBoek(t.p, r, i, 1, this.bijKaart(t));
      }
    }
  }

  o_trek(t, op) {
    this.duw({ t: 'trek', p: t.p, n: op.n || 1, stapel: op.stapel, weg: op.weg || 0, bij: this.bijKaart(t) });
  }

  o_citeerHand(t, op) {
    const q = this.s.sp[t.p];
    if (!q.hand.length) return;
    this.vraag(t.p, 'citeer', [-1, ...q.hand], { op, r: t.r, i: t.i, bij: this.bijKaart(t) });
  }

  na_citeer(d, c) {
    if (c === -1) {
      // Een roze kracht die je weigert, blijft beschikbaar.
      const x = this.slot(d.p, d.r, d.i);
      if (this.kaart(x.c).kracht.kl === 'roze') {
        x.u = 0;
        this.meld({ e: 'rust', p: d.p, r: d.r, i: d.i });
      }
      return;
    }
    const q = this.s.sp[d.p];
    q.hand.splice(q.hand.indexOf(c), 1);
    this.citeer(d.p, d.r, d.i, c, 'hand');
    this.dan(d, d.op.dan);
  }

  o_citeerStapel(t, op) {
    for (let k = 0; k < (op.n || 1); k++) {
      const c = this.trekStapel();
      if (c < 0) return;
      this.citeer(t.p, t.r, t.i, c, 'stapel');
    }
  }

  // Zou een tegenstander iets winnen als deze toets of worp lukt? Dan mag de speler er ook van afzien.
  gluurder(p) {
    const s = this.s;
    return s.sp.some((q, a) => a !== p && q.rijen.some((rij, r) => rij.some((x, i) => {
      const kr = this.kaart(x.c).kracht;
      return !x.u && kr && kr.kl === 'roze' && kr.bij === 'jaag' && this.rozeKan(a, r, i, kr.op[0]);
    })));
  }

  // De bovenste kaart omdraaien en toetsen aan een voorwaarde.
  o_jaag(t, op) {
    if (!t.ja && this.gluurder(t.p)) { this.vraag(t.p, 'wil', [1, 0], { soort: op.o, op, taak: t, r: t.r, i: t.i }); return; }
    const c = this.trekStapel();
    if (c < 0) return;
    const m = this.kaart(c).maat;
    const lukt = op.lt !== undefined ? m < op.lt : op.voor !== undefined ? m < op.voor : m > op.na;
    this.meld({ e: 'toets', p: t.p, r: t.r, i: t.i, c, lukt });
    if (lukt) {
      this.citeer(t.p, t.r, t.i, c, 'toets');
      this.duw({ t: 'roze', p: t.p, w: 'jaag' });
    } else {
      this.s.af.push(c);
    }
  }

  // De stenen die niet in de Bibliotheek liggen gooien.
  o_gooi(t, op) {
    if (!t.ja && this.gluurder(t.p)) { this.vraag(t.p, 'wil', [1, 0], { soort: op.o, op, taak: t, r: t.r, i: t.i }); return; }
    const s = this.s;
    const k = STENEN - s.bib.length;
    const worp = [];
    let lukt = false;
    for (let j = 0; j < k; j++) {
      const z = this.gooiSteen();
      worp.push(z);
      if (this.R.zijMasker[z] & (1 << op.t)) lukt = true;
    }
    this.meld({ e: 'worp', p: t.p, r: t.r, i: t.i, worp, soort: op.t, lukt });
    if (!lukt) return;
    this.slot(t.p, t.r, t.i).b += op.n || 1;
    this.meld({ e: 'bewaar', p: t.p, r: t.r, i: t.i, t: op.t, n: op.n || 1, van: 'voorraad' });
    this.duw({ t: 'roze', p: t.p, w: 'jaag' });
  }

  o_ruilBoek(t, op) {
    const opt = plekken(this.s.sp[t.p], (x, r, i) => x.e > 0 && !(op.ander && r === t.r && i === t.i));
    if (opt.length) this.vraag(t.p, 'kostBoek', [-1, ...opt], { op, r: t.r, i: t.i, bij: this.bijKaart(t) });
  }

  na_kostBoek(d, o) {
    if (o === -1) return;
    this.neemBoek(d.p, o[0], o[1]);
    this.dan(d, d.op.dan);
  }

  o_ruilIdee(t, op) {
    const q = this.s.sp[t.p];
    const opt = [-1];
    for (let x = 0; x < 5; x++) if (q.idee[x] && (op.t === '*' || op.t === x)) opt.push(x);
    if (opt.length > 1) this.vraag(t.p, 'kostIdee', opt, { op, r: t.r, i: t.i, bij: this.bijKaart(t) });
  }

  na_kostIdee(d, o) {
    if (o === -1) return;
    this.s.sp[d.p].idee[o]--;
    this.meld({ e: 'ideeWeg', p: d.p, t: o, n: 1 });
    this.dan({ ...d, gaf: o }, d.op.dan);
  }

  o_verplaats(t) {
    const q = this.s.sp[t.p];
    const rij = q.rijen[t.r];
    if (t.i !== rij.length - 1) return;
    const k = this.kaart(rij[t.i].c);
    const opt = [-1];
    for (const r of k.rijen) if (r !== t.r && q.rijen[r].length < MAX_RIJ) opt.push(r);
    if (opt.length > 1) this.vraag(t.p, 'verplaats', opt, { r: t.r, i: t.i });
  }

  na_verplaats(d, r) {
    if (r === -1) return;
    const q = this.s.sp[d.p];
    const x = q.rijen[d.r].splice(d.i, 1)[0];
    q.rijen[r].push(x);
    this.meld({ e: 'verplaats', p: d.p, van: [d.r, d.i], naar: [r, q.rijen[r].length - 1], c: x.c });
  }

  // Alle spelers krijgen iets. De eigenaar mag de kracht ook laten rusten.
  o_allen(t, op) { this.vraag(t.p, 'wil', [1, 0], { soort: 'allen', op, r: t.r, i: t.i }); }

  o_minste(t, op) {
    const s = this.s;
    let m = 9;
    for (const q of s.sp) m = Math.min(m, q.rijen[op.rij].length);
    const wie = [];
    for (let k = 0; k < s.n; k++) {
      const p = (t.p + k) % s.n;
      if (s.sp[p].rijen[op.rij].length === m) wie.push(p);
    }
    if (wie.length === 1 && wie[0] === t.p) { this.dan(t, op.doe); return; }
    // Kiezen meerdere spelers uit dezelfde stenen of kaarten, dan bepaalt de eigenaar wie begint.
    const d = op.doe[0];
    if (wie.length > 1 && (d.uit === 'bib' || (d.o === 'trek' && !d.stapel))) {
      this.vraag(t.p, 'begin', [-1, ...wie], { op, r: t.r, i: t.i });
      return;
    }
    this.vraag(t.p, 'wil', [1, 0], { soort: 'minste', wie, op, r: t.r, i: t.i });
  }

  na_wil(d, o) {
    if (!o) return;
    const s = this.s;
    if (d.soort === 'jaag' || d.soort === 'gooi') { this[`o_${d.soort}`]({ ...d.taak, ja: 1 }, d.op); return; }
    if (d.soort === 'verdeel') { this.duw({ t: 'verdeel', p: d.p, nog: s.n + 1, kr: [] }); return; }
    if (d.soort === 'allen') {
      for (let k = s.n - 1; k >= 1; k--) this.dan({ ...d, baas: d.p }, d.op.doe, (d.p + k) % s.n);
      // De eigenaar legt een tweede boek, op een andere kaart dan het eerste.
      if (d.op.extra) this.duw({ t: 'leg', p: d.p, n: 2, trad: d.op.doe[0].trad, geen: [], bij: [d.p, d.r, d.i] });
      else this.dan({ ...d, baas: d.p }, d.op.doe, d.p);
      return;
    }
    for (let k = d.wie.length - 1; k >= 0; k--) this.dan({ ...d, baas: d.p }, d.op.doe, d.wie[k]);
  }

  o_elkBib(t) {
    const opt = [-1];
    for (let k = 0; k < this.s.n; k++) opt.push((t.p + k) % this.s.n);
    this.vraag(t.p, 'begin', opt, { r: t.r, i: t.i });
  }

  na_begin(d, o) {
    if (o === -1) return;
    if (d.op) {
      const wie = d.opt.slice(1);
      const van = wie.indexOf(o);
      for (let k = wie.length - 1; k >= 0; k--) this.dan({ ...d, baas: d.p }, d.op.doe, wie[(van + k) % wie.length]);
      return;
    }
    for (let k = this.s.n - 1; k >= 0; k--) this.duw({ t: 'steen', p: (o + k) % this.s.n, n: 1, bij: [d.p, d.r, d.i] });
  }

  o_herhaal(t, op) {
    const rij = this.s.sp[t.p].rijen[t.r];
    const opt = [-1];
    for (let i = 0; i < rij.length; i++) {
      if (i === t.i) continue;
      const kr = this.kaart(rij[i].c).kracht;
      if (!kr || kr.kl !== 'bruin' || kr.op[0].o === 'herhaal') continue;
      if (op.wat === 'jaag' && kr.op[0].o !== 'jaag' && kr.op[0].o !== 'gooi') continue;
      opt.push(i);
    }
    if (opt.length > 1) this.vraag(t.p, 'herhaal', opt, { r: t.r, i: t.i });
  }

  na_herhaal(d, o) { if (o !== -1) this.duw({ t: 'kracht', p: d.p, r: d.r, i: o }); }

  o_speel(t, op) {
    const opt = this.speelOpties(t.p, op.rij === 'hier' ? [t.r] : op.rij);
    if (!opt.length) return;
    opt.push({ a: 'niet' });
    this.vraag(t.p, 'extra', opt, { r: t.r, i: t.i });
  }

  na_extra(d, o, extra) {
    if (o.a === 'niet') return;
    this.duw({ t: 'aanstellen', p: d.p, c: o.c, r: o.r, extra, bis: 1 });
  }

  o_bonus(t, op) {
    const kr = [];
    for (let k = 0; k < (op.trek || 2); k++) {
      const b = this.trekBonus();
      if (b >= 0) kr.push(b);
    }
    if (kr.length) this.vraag(t.p, 'bonus', kr, { bij: this.bijKaart(t) });
  }

  na_bonus(d, b) {
    this.s.sp[d.p].bonus.push(b);
    for (const x of d.opt) if (x !== b) this.s.bAf.push(x);
    this.meld({ e: 'bonus', p: d.p, b });
  }

  // De eigenaar trekt een kaart per speler en nog een. Iedereen kiest er een, de laatste is voor de eigenaar.
  o_verdeel(t) { this.vraag(t.p, 'wil', [1, 0], { soort: 'verdeel', r: t.r, i: t.i }); }

  t_verdeel(t) {
    const opt = t.nog > 0 ? this.trekOpties() : [];
    if (opt.length) { this.vraag(t.p, 'trek', opt, { n: t.nog, taak: t }); return; }
    this.meld({ e: 'verdeel', p: t.p, kaarten: t.kr });
    if (t.kr.length) this.duw({ t: 'kies1', p: t.p, baas: t.p, kr: t.kr, k: 0 });
  }

  t_kies1(t) {
    if (!t.kr.length) return;
    if (t.k >= this.s.n) {
      for (const c of t.kr) {
        this.s.sp[t.baas].hand.push(c);
        this.meld({ e: 'trek', p: t.baas, c, van: 4 });
      }
      return;
    }
    this.vraag((t.baas + t.k) % this.s.n, 'kies1', t.kr, { taak: t });
  }

  na_kies1(d, c) {
    this.s.sp[d.p].hand.push(c);
    this.meld({ e: 'trek', p: d.p, c, van: 4 });
    this.duw({ ...d.taak, k: d.taak.k + 1, kr: d.taak.kr.filter((x) => x !== c) });
  }

  // Alle stenen opnieuw in de Bibliotheek gooien.
  o_hergooi(t) {
    this.meld({ e: 'herrol', p: t.p });
    this.gooiAlles();
  }

  // De open kaarten vervangen.
  o_ververs() {
    const s = this.s;
    for (let i = 0; i < 3; i++) if (s.open[i] >= 0) s.af.push(s.open[i]);
    for (let i = 0; i < 3; i++) s.open[i] = this.trekStapel();
    this.meld({ e: 'openNieuw', open: s.open.slice() });
  }

  // Gele krachten leveren enkel punten op aan het einde (zie eindscore).
  o_punt() {}

  // --- krachten tussen de beurten (roze) ---
  // w: 'L' 'S' 'P' = rijactie, 'A0' 'A1' 'A2' = aanstelling in die rij, 'jaag' = een toets of worp is gelukt
  t_roze(t) {
    const s = this.s;
    const rij = [];
    for (let k = 1; k < s.n; k++) {
      const p = (t.p + k) % s.n;
      for (let r = 0; r < 3; r++) {
        const rr = s.sp[p].rijen[r];
        for (let i = 0; i < rr.length; i++) {
          if (rr[i].u) continue;
          const kr = this.kaart(rr[i].c).kracht;
          if (!kr || kr.kl !== 'roze' || !this.wordtWakker(kr.bij, t.w)) continue;
          if (this.rozeKan(p, r, i, kr.op[0])) rij.push({ t: 'rozeKracht', p, r, i });
        }
      }
    }
    for (let k = rij.length - 1; k >= 0; k--) this.duw(rij[k]);
  }

  wordtWakker(bij, w) {
    if (bij === w) return true;
    // 'L3' = iemand kiest Lezen en neemt daarbij minstens één idee van soort 3.
    return w === 'L' && bij.length === 2 && bij[0] === 'L' && (this.s.pakt & (1 << +bij[1])) !== 0;
  }

  // Heeft de kracht nu enig effect? Zo niet, dan blijft ze beschikbaar tot de eigen beurt.
  rozeKan(p, r, i, op) {
    const q = this.s.sp[p];
    if (op.o === 'citeerHand') return q.hand.length > 0;
    if (op.o === 'boek' && op.op !== 'hier') {
      return q.rijen.some((rij, rr) => rij.some((x, ii) => {
        const k = this.R.kaarten[x.c];
        return x.e < k.cap && (op.trad === undefined || k.trad === op.trad || k.trad === 4) && !(op.ander && rr === r && ii === i);
      }));
    }
    if (op.o === 'boek') return q.rijen[r][i].e < this.R.kaarten[q.rijen[r][i].c].cap;
    return true;
  }

  t_rozeKracht(t) {
    const x = this.slot(t.p, t.r, t.i);
    if (!x || x.u) return;
    x.u = 1;
    this.duw({ t: 'kracht', p: t.p, r: t.r, i: t.i });
  }
}

// Alle plaatsen op het bord die aan een voorwaarde voldoen, als [rij, plaats].
export function plekken(q, f) {
  const uit = [];
  for (let r = 0; r < 3; r++) {
    const rij = q.rijen[r];
    for (let i = 0; i < rij.length; i++) if (f(rij[i], r, i)) uit.push([r, i]);
  }
  return uit;
}

// ---------------------------------------------------------------------------
// Tellen en scoren

// Een doel beschrijft wat er geteld wordt:
//  { tel: 'rij', x }          kaarten in rij x
//  { tel: 'boekenRij', x }    boeken in rij x
//  { tel: 'boekenTrad', x }   boeken op kaarten van traditie x
//  { tel: 'tradBoek', x }     kaarten van traditie x met minstens 1 boek
//  { tel: 'sets' }            volledige reeksen van 1 boek in elke rij
//  { tel: 'totaal' }          alle kaarten
//  { tel: 'maat', van, tot }  kaarten met een maat (geboortejaar) in dit bereik
export function telDoel(R, s, p, d) {
  const q = s.sp[p];
  switch (d.tel) {
    case 'rij': return q.rijen[d.x].length;
    case 'totaal': return q.rijen[0].length + q.rijen[1].length + q.rijen[2].length;
    case 'boekenRij': {
      let t = 0;
      for (const x of q.rijen[d.x]) t += x.e;
      return t;
    }
    case 'sets': {
      let m = 99;
      for (const rij of q.rijen) {
        let t = 0;
        for (const x of rij) t += x.e;
        if (t < m) m = t;
      }
      return m;
    }
    default: {
      let t = 0;
      for (const rij of q.rijen) {
        for (const x of rij) {
          const k = R.kaarten[x.c];
          if (d.tel === 'maat') { if (k.maat >= d.van && k.maat <= d.tot) t++; continue; }
          if (k.trad !== d.x && k.trad !== 4) continue;
          if (d.tel === 'boekenTrad') t += x.e;
          else if (x.e > 0) t++;
        }
      }
      return t;
    }
  }
}

// Punten voor de 1e, 2e en 3e plaats. Bij gelijke stand worden de punten van die plaatsen samen
// verdeeld en naar onder afgerond. Wie 0 heeft, scoort niet.
export function verdeelDoelpunten(tel, prijs) {
  const pt = tel.map(() => 0);
  const orde = tel.map((_, i) => i).sort((a, b) => tel[b] - tel[a]);
  let k = 0;
  while (k < orde.length) {
    let e = k;
    while (e < orde.length && tel[orde[e]] === tel[orde[k]]) e++;
    if (tel[orde[k]] === 0) break;
    let pot = 0;
    for (let j = k; j < e; j++) pot += prijs[j] || 0;
    const deel = Math.floor(pot / (e - k));
    for (let j = k; j < e; j++) pt[orde[j]] = deel;
    k = e;
  }
  return pt;
}

// Hoeveel kaarten (of andere dingen) tellen mee voor een bonus?
export function telBonus(R, s, p, b) {
  const q = s.sp[p];
  if (b.past) {
    let t = 0;
    for (const rij of q.rijen) for (const x of rij) t += b.past[x.c];
    return t;
  }
  return b.tel(q, R, s);
}

export function bonusPunten(b, aantal) {
  if (b.per) return b.per * aantal;
  let pt = 0;
  for (const [min, v] of b.trap) if (aantal >= min) pt = v;
  return pt;
}

// Gele krachten: punten aan het einde van het spel.
export function geelPunten(R, s, p, r, i, op) {
  const q = s.sp[p];
  const x = q.rijen[r][i];
  let t = 0;
  switch (op.wat) {
    case 'rij': t = q.rijen[op.x].length; break;
    case 'trad': for (const rij of q.rijen) for (const y of rij) if (R.kaarten[y.c].trad === op.x || R.kaarten[y.c].trad === 4) t++; break;
    case 'boekenHier': t = x.e; break;
    case 'boeken': t = boekenOp(q); break;
    case 'citaten': for (const rij of q.rijen) for (const y of rij) t += y.g.length; break;
    case 'bewaard': for (const rij of q.rijen) for (const y of rij) t += y.b; break;
    case 'idee': t = som(q.idee); break;
    case 'hand': t = q.hand.length; break;
    case 'tradities': {
      const m = [0, 0, 0, 0];
      let wild = 0;
      for (const rij of q.rijen) for (const y of rij) { const d = R.kaarten[y.c].trad; if (d === 4) wild++; else if (d >= 0) m[d] = 1; }
      t = Math.min(4, m[0] + m[1] + m[2] + m[3] + wild);
      break;
    }
    case 'kortste': t = Math.min(q.rijen[0].length, q.rijen[1].length, q.rijen[2].length); break;
    case 'maat': for (const rij of q.rijen) for (const y of rij) { const m = R.kaarten[y.c].maat; if (m >= op.van && m <= op.tot) t++; } break;
    default: throw new Error(`Onbekende gele kracht ${op.wat}`);
  }
  const pt = Math.floor(t / (op.per || 1)) * (op.n || 1);
  return op.max ? Math.min(op.max, pt) : pt;
}

export function eindscore(R, s, p) {
  const q = s.sp[p];
  const e = { totaal: 0, kaarten: 0, bonus: 0, doelen: q.dp, eieren: 0, opgeslagen: 0, geciteerd: 0, overig: 0 };
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < q.rijen[r].length; i++) {
      const x = q.rijen[r][i];
      const k = R.kaarten[x.c];
      e.kaarten += k.vp;
      e.eieren += x.e;
      e.opgeslagen += x.b;
      e.geciteerd += x.g.length;
      if (k.kracht && k.kracht.kl === 'geel') e.overig += geelPunten(R, s, p, r, i, k.kracht.op[0]);
    }
  }
  for (const b of q.bonus) e.bonus += bonusPunten(R.bonussen[b], telBonus(R, s, p, R.bonussen[b]));
  e.totaal = e.kaarten + e.bonus + e.doelen + e.eieren + e.opgeslagen + e.geciteerd + e.overig;
  e.rest = som(q.idee); // beslist enkel bij een gelijke stand
  return e;
}

// Tussenstand zonder de geheime bonus.
export function tussenstand(R, s, p) {
  const q = s.sp[p];
  let t = q.dp;
  for (const rij of q.rijen) for (const x of rij) t += R.kaarten[x.c].vp + x.e + x.b + x.g.length;
  return t;
}

// Winnaars (bij gelijke stand telt wie de meeste ideeën over heeft).
export function winnaars(eind) {
  const top = Math.max(...eind.map((e) => e.totaal));
  const w = eind.map((e, i) => i).filter((i) => eind[i].totaal === top);
  const rest = Math.max(...w.map((i) => eind[i].rest));
  return w.filter((i) => eind[i].rest === rest);
}
