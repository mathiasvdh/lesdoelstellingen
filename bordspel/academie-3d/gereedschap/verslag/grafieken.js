// Tekent de grafieken van het verslag. Geen bibliotheek nodig: SVG, met uitleg bij aanwijzen en bij focus.
const NS = 'http://www.w3.org/2000/svg';
const D = JSON.parse(document.getElementById('cijfers').textContent);
const nl = (x, d = 1) => Number(x).toLocaleString('nl-BE', { minimumFractionDigits: d, maximumFractionDigits: d }).replace('-', '\u2212');
const plus = (x, d = 1) => (Number(x.toFixed(d)) > 0 ? '+' : '') + nl(x, d);
const s = (tag, eig = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(eig)) if (v !== null && v !== undefined) e.setAttribute(k, v); for (const k of kids) e.append(k); return e; };
const h = (tag, klas, ...kids) => { const e = document.createElement(tag); if (klas) e.className = klas; e.append(...kids); return e; };
const NAAM = { w: 'Wingspan', a: 'De Academie', o: 'De oude app' };

// Uitlegvakje dat bij de muis of bij het element met focus staat.
const tip = h('div', 'tip'); tip.setAttribute('role', 'status'); tip.hidden = true; document.body.append(tip);
function toonTip(e, kop, rijen) {
  tip.textContent = ''; tip.append(h('b', '', kop));
  for (const [sl, t, v] of rijen) { const r = h('div', 'tip-rij'); if (sl) r.append(h('i', `stip ${sl}`)); r.append(h('strong', '', v), h('span', '', t)); tip.append(r); }
  tip.hidden = false;
  const b = e.currentTarget.getBoundingClientRect(); const x = e.clientX || b.left + b.width / 2; const y = e.clientY || b.top;
  const w = tip.offsetWidth; const hh = tip.offsetHeight;
  tip.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, x + 14))}px`;
  tip.style.top = `${y - hh - 12 < 8 ? y + 18 : y - hh - 12}px`;
}
const weg = () => { tip.hidden = true; };
addEventListener('scroll', weg, { passive: true });
function raak(el, kop, rijen, label) {
  el.setAttribute('tabindex', '0'); el.setAttribute('role', 'img'); el.setAttribute('aria-label', label || `${kop}: ${rijen.map(([, t, v]) => `${t} ${v}`).join(', ')}`);
  for (const g of ['pointermove', 'focus']) el.addEventListener(g, (e) => toonTip(e, kop, rijen));
  for (const g of ['pointerleave', 'blur']) el.addEventListener(g, weg);
  return el;
}

const mooi = (max, n = 4) => { const r = max / n; const p = 10 ** Math.floor(Math.log10(r)); const stap = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => x >= r); return { stap, top: Math.ceil(max / stap - 1e-9) * stap }; };
const kolom = (x, y, b, hh, r = 4) => { const q = Math.min(r, b / 2, Math.max(0, hh)); return `M${x},${y + hh}V${y + q}Q${x},${y} ${x + q},${y}H${x + b - q}Q${x + b},${y} ${x + b},${y + q}V${y + hh}Z`; };
const balk = (x, y, b, hh, r = 4) => { const q = Math.min(r, hh / 2, Math.max(0, b)); return `M${x},${y}H${x + b - q}Q${x + b},${y} ${x + b},${y + q}V${y + hh - q}Q${x + b},${y + hh} ${x + b - q},${y + hh}H${x}Z`; };
const doek = (el, H) => { const B = Math.max(260, el.clientWidth); el.textContent = ''; const g = s('svg', { viewBox: `0 0 ${B} ${H}`, width: B, height: H }); el.append(g); return [g, B]; };

// Liggende balken, per rij een balk per reeks.
function balken(el, rijen, { eenheid = '', d = 1, reeksen = ['w', 'a'], ref = null, naamB = 150 } = {}) {
  const B0 = el.clientWidth; const smal = B0 < 460; const nb = smal ? 0 : naamB; const dik = 14; const rijH = reeksen.length * (dik + 2) + (smal ? 40 : 22); const boven = ref ? 24 : 4;
  const [g, B] = doek(el, boven + rijen.length * rijH + 4); const max = Math.max(...rijen.flatMap((r) => reeksen.map((k) => r[k] ?? 0)), ref ? ref.v : 0) * 1.02 || 1; const br = B - nb - 58; const X = (v) => nb + (v / max) * br; const cijfers = [];
  rijen.forEach((r, i) => {
    const y = boven + i * rijH + (smal ? 22 : 8);
    g.append(s('text', smal ? { x: 0, y: y - 7, class: 'naam' } : { x: nb - 12, y: y + (reeksen.length * (dik + 2)) / 2 + 4, class: 'naam', 'text-anchor': 'end' }, r.naam));
    const groep = s('g', { class: 'raak' });
    groep.append(s('rect', { x: 0, y: y - (smal ? 20 : 8), width: B, height: rijH, class: 'vang' }));
    reeksen.forEach((k, j) => {
      if (r[k] === null || r[k] === undefined) return;
      const yy = y + j * (dik + 2); const b = Math.max(1, X(r[k]) - nb);
      groep.append(s('path', { d: balk(nb, yy, b, dik), class: `vul ${k}` })); cijfers.push(s('text', { x: nb + b + 7, y: yy + dik - 2.5, class: 'waarde' }, nl(r[k], d) + eenheid));
    });
    g.append(raak(groep, r.naam, [...reeksen.map((k) => [k, NAAM[k], nl(r[k], d) + eenheid]), ...(ref ? [['', ref.naam, nl(ref.v, 0) + eenheid]] : [])]));
    if (smal) g.append(s('line', { x1: nb + .5, x2: nb + .5, y1: y - 1, y2: y + reeksen.length * (dik + 2) - 1, class: 'as' }));
  });
  if (!smal) g.append(s('line', { x1: nb, x2: nb, y1: boven, y2: boven + rijen.length * rijH - 10, class: 'as' }));
  if (ref) { const x = X(ref.v); g.append(s('line', { x1: x, x2: x, y1: boven - 4, y2: boven + rijen.length * rijH - 8, class: 'ref' }), s('text', { x, y: 12, class: 'reftekst', 'text-anchor': x > B - 90 ? 'end' : 'middle' }, `${ref.naam} ${nl(ref.v, 0)}${eenheid}`)); }
  g.append(...cijfers);
}

// Lijnen over een reeks punten op de x-as.
function lijnen(el, { x, reeks, eenheid = '', d = 1, H = 190, max = null, ref = null, vlak = false, punten = true, xnaam = (v) => v, xlabel = (v) => v, titel = (v) => v, eind = true, merk = [], as = null }) {
  const [g, B] = doek(el, H); const L = (max ?? 0) >= 100 ? 44 : 38; const R = eind ? 66 : 14; const T = merk.length ? 40 : 14; const O = 26; const ks = Object.keys(reeks);
  const m = mooi(max ?? Math.max(...ks.flatMap((k) => reeks[k])), 4); const P = (v) => L + ((v - as.van) / (as.tot - as.van)) * (B - L - R); const X = (i) => (as ? P(x[i] + as.midden) : L + (i / (x.length - 1)) * (B - L - R)); const Y = (v) => T + (1 - v / m.top) * (H - T - O);
  for (let v = 0; v <= m.top + 1e-9; v += m.stap) g.append(s('line', { x1: L, x2: B - R, y1: Y(v), y2: Y(v), class: v ? 'raster' : 'as' }), s('text', { x: L - 7, y: Y(v) + 4, class: 'tik', 'text-anchor': 'end' }, nl(v, m.stap % 1 ? 1 : 0) + (v ? eenheid : '')));
  if (as) { const st = B < 420 ? 2 * as.stap : as.stap; for (let v = Math.ceil(as.van / 10) * 10; v <= as.tot; v += st) g.append(s('text', { x: P(v), y: H - 7, class: 'tik', 'text-anchor': 'middle' }, v)); }
  else x.forEach((v, i) => g.append(s('text', { x: X(i), y: H - 7, class: 'tik', 'text-anchor': 'middle' }, xlabel(v))));
  if (ref) g.append(s('line', { x1: L, x2: B - R, y1: Y(ref.v), y2: Y(ref.v), class: 'ref' }), s('text', { x: B - R - 2, y: Y(ref.v) + 16, class: 'reftekst', 'text-anchor': 'end' }, `${ref.naam} ${nl(ref.v, 0)}${eenheid}`));
  for (const k of ks) {
    const p = reeks[k].map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`);
    if (vlak) g.append(s('path', { d: `M${X(0)},${Y(0)}L${p.join('L')}L${X(x.length - 1)},${Y(0)}Z`, class: `was ${k}` }));
    g.append(s('path', { d: `M${p.join('L')}`, class: `lijn ${k}` }));
    if (punten) reeks[k].forEach((v, i) => g.append(s('circle', { cx: X(i), cy: Y(v), r: 4.5, class: `punt ${k}` })));
  }
  if (eind) { // eindwaarden, uit elkaar geschoven met een dun lijntje als ze botsen
    const e = ks.map((k) => ({ k, v: reeks[k].at(-1), y: Y(reeks[k].at(-1)) })).sort((p, q) => p.y - q.y); let vorig = -99;
    for (const q of e) { let y = q.y; if (y - vorig < 15) y = vorig + 15; vorig = y; g.append(s('rect', { x: B - R + 10, y: y - 4.5, width: 9, height: 9, rx: 2.5, class: `vul ${q.k}` }), s('text', { x: B - R + 24, y: y + 4, class: 'waarde' }, nl(q.v, d) + eenheid)); }
  }
  merk.forEach(({ k, v, t }, j) => { const xx = P(v); const links = j === 0; g.append(s('line', { x1: xx, x2: xx, y1: 22, y2: H - O, class: 'ref' }), s('circle', { cx: xx + (links ? -9 : 9), cy: 14, r: 4.5, class: `punt ${k}` }), s('text', { x: xx + (links ? -18 : 18), y: 18, class: 'reftekst', 'text-anchor': links ? 'end' : 'start' }, t)); });
  x.forEach((v, i) => {
    const b = as ? P(x[1]) - P(x[0]) : (B - L - R) / (x.length - 1);
    g.append(raak(s('rect', { x: X(i) - b / 2, y: T - 6, width: b, height: H - T - O + 6, class: 'vang' }), titel(v), [...ks.map((k) => [k, NAAM[k], nl(reeks[k][i], d) + eenheid]), ...(ref ? [['', ref.naam, nl(ref.v, 0) + eenheid]] : [])]));
  });
}

// Kaarten op een as: elk puntje is een kaart, gestapeld per vak.
function zwerm(el, kaarten, k) {
  const vak = 2.5; const lo = -25; const hi = 25; const per = new Map();
  for (const c of kaarten) { const b = Math.max(lo, Math.min(hi - vak, vak * Math.floor(c.d / vak))); per.set(b, [...(per.get(b) || []), c]); }
  const hoog = D.zwermHoog; const B0 = Math.max(260, el.clientWidth); const L = 8; const n = (hi - lo) / vak; const b = (B0 - 2 * L) / n; const r = Math.min(4.2, b / 2 / 3.1); const naast = Math.max(1, Math.floor((b - 2) / (2 * r + 1.4))); const rijH = 2 * r + 1.4; const H = Math.ceil(hoog / naast) * rijH + 34;
  const [g] = doek(el, H); const X = (v) => L + ((v - lo) / (hi - lo)) * (B0 - 2 * L);
  g.append(s('line', { x1: L, x2: B0 - L, y1: H - 24, y2: H - 24, class: 'as' }), s('line', { x1: X(0), x2: X(0), y1: 4, y2: H - 24, class: 'ref' }));
  for (const v of [-20, -10, 0, 10, 20]) g.append(s('text', { x: X(v), y: H - 8, class: 'tik', 'text-anchor': 'middle' }, v ? plus(v, 0) : '0'));
  for (const [v, cs] of per) cs.sort((p, q) => q.d - p.d).forEach((c, i) => {
    const kol = i % naast; const laag = Math.floor(i / naast); const cx = X(v) + b / 2 + (kol - (naast - 1) / 2) * rijH; const cy = H - 24 - r - 1.5 - laag * rijH;
    const p = s('circle', { cx, cy, r, class: `kaart ${k}` }); for (const e of ['pointermove']) p.addEventListener(e, (ev) => toonTip(ev, c.naam, [[k, 'kans om te winnen', `${plus(c.d)} pp`], ['', 'keer gespeeld', nl(c.g, 0)]])); p.addEventListener('pointerleave', weg); g.append(p);
  });
}

const kies = { n: 2 };
const el = (id) => document.getElementById(id);
function teken() {
  const { w, a } = D.meting[kies.n]; const eerlijk = 100 / kies.n; const sp = `${kies.n} spelers`;
  document.querySelectorAll('[data-n]').forEach((e) => { e.textContent = kies.n; });
  const x = D.vakken; lijnen(el('g-scores'), { x, reeks: { w: x.map((v) => w.verdeling[v] || 0), a: x.map((v) => a.verdeling[v] || 0) }, eenheid: '%', H: el('g-scores').clientWidth < 460 ? 290 : 400, max: D.vakTop, vlak: true, punten: false, eind: false, titel: (v) => `${v} tot ${v + 4} punten`, as: { van: x[0], tot: x.at(-1) + 5, stap: 10, midden: 2.5 }, merk: [{ k: 'w', v: w.score.gemiddeld, t: `gemiddeld ${nl(w.score.gemiddeld)}` }, { k: 'a', v: a.score.gemiddeld, t: `gemiddeld ${nl(a.score.gemiddeld)}` }] });
  balken(el('g-punten'), D.bronnen.map(([k, naam]) => ({ naam, w: w.aandeel[k], a: a.aandeel[k] })), { eenheid: '%', naamB: 210 });
  for (const [k] of D.acties) lijnen(el(`g-actie-${k}`), { x: [1, 2, 3, 4], reeks: { w: w.actiesPerRonde.map((r) => r[k]), a: a.actiesPerRonde.map((r) => r[k]) }, eenheid: '%', max: 60, H: 176, xlabel: (v) => (v === 1 ? 'ronde 1' : v), titel: (v) => `Ronde ${v}` });
  lijnen(el('g-leider'), { x: [1, 2, 3], reeks: { w: w.leiderWint, a: a.leiderWint }, eenheid: '%', max: 100, H: 230, xlabel: (v) => `na ronde ${v}`, titel: (v) => `Leider na ronde ${v} wint`, ref: { naam: 'puur geluk', v: eerlijk } });
  balken(el('g-stijl'), D.stijlen.map(([k, naam]) => ({ naam, w: w.stijl[k].wint, a: a.stijl[k].wint })), { eenheid: '%', naamB: 210, ref: { naam: 'gemiddeld bord', v: eerlijk } });
  const f = el('feiten'); f.textContent = '';
  for (const [naam, pad, d, na] of D.feiten) { const v = (u) => pad.split('.').reduce((o, q) => o[q], u); f.append(h('tr', '', h('th', '', naam), h('td', '', nl(v(w), d) + na), h('td', '', nl(v(a), d) + na))); }
  el('feitkop').textContent = sp;
}
function vast() {
  zwerm(el('g-kaart-w'), D.kaarten.w, 'w'); zwerm(el('g-kaart-a'), D.kaarten.a, 'a');
  for (const [id, r] of D.oud) if (el(id)) balken(el(id), r.rijen, { eenheid: r.eenheid, d: r.d, reeksen: ['x'], naamB: 104 });
}
// De drie versies krijgen elk hun eigen kleur, in een rij per versie.
const _balken = balken;
balken = function (doel, rijen, o) { // eslint-disable-line no-func-assign
  if (o.reeksen && o.reeksen[0] === 'x') {
    const B0 = Math.max(220, doel.clientWidth); const nb = 92; const dik = 18; const rijH = dik + 12; const [g] = doek(doel, rijen.length * rijH + 2); const max = Math.max(...rijen.map((r) => r.v)) * 1.02;
    rijen.forEach((r, i) => { const y = i * rijH + 5; const b = Math.max(1, (r.v / max) * (B0 - nb - 56)); const gr = s('g', { class: 'raak' }); gr.append(s('rect', { x: 0, y: y - 5, width: B0, height: rijH, class: 'vang' }), s('text', { x: nb - 10, y: y + dik - 4.5, class: 'naam', 'text-anchor': 'end' }, r.naam), s('path', { d: balk(nb, y, b, dik), class: `vul ${r.k}` }), s('text', { x: nb + b + 7, y: y + dik - 4.5, class: 'waarde' }, nl(r.v, o.d) + o.eenheid)); g.append(raak(gr, r.naam, [[r.k, '', nl(r.v, o.d) + o.eenheid]])); });
    g.append(s('line', { x1: nb, x2: nb, y1: 0, y2: rijen.length * rijH, class: 'as' }));
    return;
  }
  _balken(doel, rijen, o);
};
document.querySelectorAll('input[name=spelers]').forEach((i) => i.addEventListener('change', () => { kies.n = Number(i.value); teken(); }));
let br = 0; const kijk = () => { if (innerWidth !== br) { br = innerWidth; teken(); vast(); } };
addEventListener('resize', kijk); kijk(); document.fonts?.ready.then(() => { teken(); vast(); });
