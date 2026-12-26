// Alles wat rond en boven de 3D-wereld ligt: spelers, doelen, ideeën, hand, vraagbalk en de aanklikbare
// plaatsen. De 3D-wereld zelf is enkel beeld. Elke handeling loopt via gewone knoppen, zodat toetsenbord en
// schermlezer hetzelfde kunnen als de muis.
import { BOEKKOST, MAX_RIJ, OPBRENGST, RUIL, tussenstand } from '../engine/motor.js';
import { IDEENAAM, IDEETEKEN, RIJNAAM, RONDENAAM, jaartal, platteTekst } from '../data/tekst.js';
import { korteNaam } from '../data/namen.js';
import { beschrijf, rijTekst, waaromNiet } from '../spel/vragen.js';
import { enigeBetaling, gelegd, isVol, leg, maakLeeg, maakVakken, watNog } from '../spel/betaling.js';
import { doelkort, doeltegel, grotekaart, handkaart, kosten, levenswerk } from './kaart.js';
import { portret } from './portret.js';
import { ideekader, ideeknoppen } from './vensters.js';
import { dier, prent } from './beelden.js';
import { $, $$, el, ico, leeg, munt, rijk, voeg } from './basis.js';

export const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
const wacht = (ms) => new Promise((ja) => { setTimeout(ja, ms); });
const VLUCHT = 340; // zo lang vliegt een idee naar een vakje van de kost, in ms

export class Scherm {
  // doe: { menu, logboek, bekijk(p), terug(begin), lees(tekst), geluid(naam, x) }
  constructor(laag, { R, wereld, doe }) {
    this.R = R; this.w = wereld; this.doe = doe; this.laag = laag;
    this.z = null; this.kijker = 0; this.bord = 0; // bord = wiens academie nu te zien is
    this.kies = null; // lopende vraag
    this.betaald = []; // ideeën die net uit de vakjes van de kost komen: [idee, plaats op het scherm]
    this.bouw();
    this.w.volgers.add(() => this.plaats());
    this.stop = new AbortController();
    this.laagScherm = matchMedia('(max-height: 480px)');
    this.laagScherm.addEventListener('change', () => { if (this.z) this.toonWerken(); }, { signal: this.stop.signal });
    addEventListener('keydown', (e) => this.toets(e), { signal: this.stop.signal });
    addEventListener('pointerdown', (e) => {
      this.metToetsen = false; this.vinger = e.pointerType === 'touch';
      if (!this.wildVak.hidden && ![this.wildVak, this.steenKnop[this.wild]].some((x) => x.contains(e.target))) this.sluitWild();
    }, { capture: true, signal: this.stop.signal });
  }

  // Dit scherm verdwijnt omdat er een nieuw komt: niet meer luisteren naar toetsen en muis.
  weg() { this.stop.abort(); }

  bouw() {
    const d = this.doe;
    this.boven = el('header.boven', {},
      el('button.knop.rondje', { type: 'button', title: 'Menu (Esc)', 'aria-label': 'Menu', onclick: () => d.menu() }, ico('tandwiel')),
      this.rondeVak = el('div.ronde'),
      this.doelVak = el('div.doelen', { role: 'group', 'aria-label': 'Denkrichtingen' }),
      this.spelerVak = el('div.spelers', { role: 'group', 'aria-label': 'Spelers' }),
      el('button.knop.rondje', { type: 'button', title: 'Logboek (L)', 'aria-label': 'Logboek', onclick: () => d.logboek() }, ico('lijst')),
      el('button.knop.rondje', { type: 'button', title: 'Uitleg bij het scherm (?)', 'aria-label': 'Uitleg bij het scherm', onclick: () => d.uitleg() }, ico('vraag')));
    this.vraagVak = el('section.vraag', { 'aria-label': 'Wat nu?' },
      this.vraagTekst = el('div.vraag-tekst', { role: 'status', 'aria-live': 'polite' }),
      this.vraagKnoppen = el('div.vraag-knoppen'));
    this.plekken = el('div.plekken', { role: 'group', 'aria-label': 'Tafel' });
    // Vaste knoppen boven de 3D-plaatsen
    this.rijKnop = [0, 1, 2].map((r) => el(`button.rijbord.r${r}`, { type: 'button', onclick: () => this.klikRij(r) }));
    this.slotKnop = [0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((i) => this.aanwijs(el('button.slot', { type: 'button', onclick: () => this.klikSlot(r, i) }), () => { const x = this.opBord(r, i); return x && { c: x.c, slot: x }; })));
    this.openKnop = [0, 1, 2].map((i) => this.aanwijs(el('button.open', { type: 'button', onclick: () => this.klikOpen(i) }), () => (this.z.open[i] >= 0 ? { c: this.z.open[i] } : null)));
    this.stapelKnop = el('button.open.stapel', { type: 'button', onclick: () => this.klikDoel('stapel', () => true) });
    this.steenKnop = [0, 1, 2, 3, 4].map((i) => el('button.steen', { type: 'button', onclick: () => this.klikSteen(i) }));
    voeg(this.plekken, [this.rijKnop, this.slotKnop, this.steenKnop, this.openKnop, this.stapelKnop]);
    this.onder = el('footer.onder', {},
      this.ideeVak = el('div.ideeen', { role: 'group', 'aria-label': 'Jouw ideeën' }),
      this.handVak = el('div.hand', { role: 'group', 'aria-label': 'Jouw hand' }),
      this.werkVak = el('div.werken', { role: 'group', 'aria-label': 'Jouw levenswerk' }));
    // Met de vinger blijft de grote kaart staan. Een tik erop opent het venster met de uitleg over de denker.
    this.grootVak = el('aside.groot', { hidden: true, 'aria-live': 'off', onclick: () => { this.verbergGroot(); if (this.groot) d.denker(this.groot.c, this.groot.slot); } });
    this.wildVak = el('div.wild', { role: 'dialog', 'aria-label': 'Welk idee wordt het?', hidden: true });
    this.meldVak = el('div.melding', { role: 'status', 'aria-live': 'polite' });
    this.vliegVak = el('div.vlieg', { 'aria-hidden': 'true' });
    this.blad = el('div.blad', { hidden: true });
    voeg(leeg(this.laag), [this.boven, this.plekken, this.wildVak, this.vraagVak, this.meldVak, this.onder, this.grootVak, this.vliegVak, this.blad]);
  }

  // Vrije ruimte voor de 3D-wereld, in pixels.
  marge() { const r = rem(); return { l: 0.4 * r, r: 0.4 * r, t: 3.4 * r, b: 10.9 * r }; }

  opBord(r, i) { return this.z ? this.z.sp[this.bord].rijen[r][i] : null; }

  // --- plaatsen van de knoppen boven de 3D-wereld ---
  plaats() {
    const w = this.w;
    // Past de naam niet op elk van de drie rijblokken, dan tonen ze alle drie enkel hun teken.
    this.plekken.classList.toggle('smal', Math.min(...[0, 1, 2].map((r) => w.vakRij(r).b)) < (w.stijl ? 6.6 : 6.8) * rem());

    const zet = (e, v, ruim = 0) => { e.style.left = `${v.l - ruim}px`; e.style.top = `${v.t - ruim}px`; e.style.width = `${v.b + 2 * ruim}px`; e.style.height = `${v.h + 2 * ruim}px`; };
    for (let r = 0; r < 3; r++) {
      const v = w.vakRij(r);
      zet(this.rijKnop[r], v);
      for (let i = 0; i < 5; i++) zet(this.slotKnop[r][i], w.vakPlek(r, i), 3);
    }
    for (let i = 0; i < 3; i++) zet(this.openKnop[i], w.vakOpen(i), 2);
    zet(this.stapelKnop, w.vakOpen(3), 2);
    for (let i = 0; i < 5; i++) zet(this.steenKnop[i], w.vakSteen(i));
    this.plaatsWild();
  }

  // --- stand tonen ---
  toon(z, { kijker = this.kijker, bord = this.bord, spelers = this.spelers } = {}) {
    this.z = z; this.kijker = kijker; this.bord = bord; this.spelers = spelers;
    this.toonBoven(); this.toonIdeeen(); this.toonHand(); this.toonWerken(); this.toonTafel();
  }

  toonBoven() {
    const { z, R } = this;
    const q = z.sp[z.aan];
    const totaal = [8, 7, 6, 5][Math.min(3, z.ronde)];
    leeg(this.rondeVak).append(el('b', {}, RONDENAAM[Math.min(3, z.ronde)]),
      el('span.blokjes', { role: 'img', 'aria-label': `${q.naam} heeft nog ${q.blok} van ${totaal} beurten in deze ronde` }, Array.from({ length: totaal }, (_, i) => el(`i${i < q.blok ? '' : '.op'}`))));
    leeg(this.doelVak);
    for (let r = 0; r < 4; r++) {
      const t = doeltegel(R, z, r);
      const nu = r === z.ronde && z.fase !== 'einde';
      const mijn = t.tel[this.kijker];
      this.doelVak.append(el(`button.doel${nu ? '.nu' : ''}${t.klaar ? '.klaar' : ''}`, {
        type: 'button', title: `${t.d.naam}: ${platteTekst(t.d.tekst)}`, 'aria-label': `${t.naam}: ${t.d.naam}. ${platteTekst(t.d.tekst)}. ${t.klaar ? `Jij kreeg ${t.pt[this.kijker]} punten` : `Jij hebt er ${mijn}`}`,
        onclick: () => this.doe.doel(r),
      }, z.n > 2 ? null : el('span.doel-tekst', { 'aria-hidden': 'true' }, rijk(t.d.tekst, { kort: true })), el('span.doel-kort', { 'aria-hidden': 'true' }, doelkort(t.d)), el('b', { 'aria-hidden': 'true' }, t.klaar ? `+${t.pt[this.kijker]}` : mijn)));
    }
    const had = this.spelerVak.contains(document.activeElement) ? document.activeElement.dataset.p : null;
    leeg(this.spelerVak);
    this.spelerVak.classList.toggle('veel', z.n > 3);
    this.boven.classList.toggle('veel', z.n > 3);
    z.sp.forEach((s, p) => {
      const sp = this.spelers[p];
      const pt = z.eind ? z.eind[p].totaal : tussenstand(R, z, p);
      this.spelerVak.append(el(`button.speler${p === z.aan && !z.eind ? '.aan' : ''}${p === this.bord ? '.kijk' : ''}`, {
        type: 'button', stijl: { '--kl': `var(--sp${sp.kleur})` }, 'data-p': p,
        'aria-label': `${s.naam}${p === z.aan && !z.eind ? ', aan zet' : ''}. ${pt} punten op tafel, ${s.idee.reduce((a, b) => a + b)} ideeën, ${s.hand.length} kaarten in de hand. Bekijk deze academie`,
        onclick: () => this.doe.bekijk(p),
      }, el('span.avatar', { 'aria-hidden': 'true' }, dier(sp.avatar, sp.kleur)),
      el('span.sp-naam', { 'aria-hidden': 'true' }, s.naam),
      el('span.sp-cijfers', { 'aria-hidden': 'true' }, ico('punt'), el('span', {}, pt), ico('idee', 'los'), el('span', {}, s.idee.reduce((a, b) => a + b)), ico('kaart', 'los'), el('span', {}, s.hand.length))));
    });
    if (had !== null) $(`[data-p="${had}"]`, this.spelerVak)?.focus();
  }

  // Tijdens het betalen zijn de ideeën knoppen. Wat al in een vakje van de kost ligt, telt dan niet meer mee.
  toonIdeeen() {
    const vakken = this.kies?.vakken; const weg = vakken ? gelegd(vakken) : [0, 0, 0, 0, 0];
    const tikken = !!vakken && this.bord === this.kijker && !vakken.every(isVol);
    leeg(this.ideeVak);
    this.z.sp[this.kijker].idee.forEach((heb, t) => {
      const n = heb - weg[t];
      const inhoud = [munt(t, { stil: true }), el('b', { 'aria-hidden': 'true' }, n), el('span.idee-naam', { 'aria-hidden': 'true' }, IDEENAAM[t])];
      this.ideeVak.append(tikken && n
        ? el('button.idee.kan', { type: 'button', 'data-t': t, 'aria-label': `Betaal met ${IDEENAAM[t]}. Je hebt er nog ${n}`, onclick: () => this.tikIdee(t) }, inhoud)
        : el(`div.idee${n ? '' : '.nul'}`, { 'data-t': t, title: IDEENAAM[t] }, inhoud, el('span.sr', {}, `${n} ${IDEENAAM[t]}`)));
    });
    if (tikken) this.ideeVak.append(el('span.merk', { 'aria-hidden': 'true' }, 'Tik je ideeën aan'));
  }

  toonHand() {
    const { z, R } = this;
    const q = z.sp[this.kijker];
    const werken = this.werken();
    // Krijgt de speler er een levenswerk bij, dan kunnen er andere kaarten meetellen: dan maken we alles opnieuw.
    const vers = String(werken) !== this.handVak.dataset.werken; this.handVak.dataset.werken = String(werken);
    const oud = new Map(vers ? [] : $$('.hk', this.handVak).map((e) => [+e.dataset.c, e]));
    leeg(this.handVak);
    if (!q.hand.length) this.handVak.append(el('p.hand-leeg', {}, 'Je hand is leeg. Met Spreken trek je kaarten.'));
    q.hand.forEach((c) => {
      let e = oud.get(c);
      if (!e) {
        e = this.aanwijs(handkaart(R, c, { werken }), () => ({ c }));
        const knop = e;
        e.addEventListener('click', () => this.klikHand(c, knop));
      }
      e.classList.remove('kan', 'gekozen', 'dim');
      this.handVak.append(e);
    });
    this.handVak.style.setProperty('--n', q.hand.length);
  }

  // De levenswerken van wie kijkt. Die van een ander zijn onbekend (-1).
  werken() { return (this.z.sp[this.kijker].bonus || []).filter((b) => b >= 0); }

  toonWerken() {
    const { z, R } = this;
    const eigen = this.werken();
    leeg(this.werkVak);
    // Meer dan een levenswerk, of een gsm: korte tegels, zodat de open kaarten en de hand vrij blijven.
    // De volledige tegel komt dan bij aanwijzen of met een tik.
    const heel = eigen.length === 1 && !this.laagScherm.matches;
    this.werkVak.classList.toggle('vol', eigen.length > 3);
    for (const b of eigen) {
      if (heel) { this.werkVak.append(levenswerk(R, b, { z, p: this.kijker })); continue; }
      const e = this.aanwijs(levenswerk(R, b, { z, p: this.kijker, kort: true }), () => ({ lw: b }));
      e.addEventListener('click', () => this.toonGroot(e, { lw: b }, { vast: this.vinger }));
      this.werkVak.append(e);
    }
  }

  toonTafel() {
    const { z, R } = this;
    const q = z.sp[this.bord];
    for (let r = 0; r < 3; r++) {
      const len = q.rijen[r].length;
      const b = this.rijKnop[r];
      leeg(b);
      const wat = ['steen', 'boek', 'kaart'][r];
      b.append(el('span.rb-naam', { 'aria-hidden': 'true' }, ico(`r${r}`), RIJNAAM[r]), el('span.rb-op', { 'aria-hidden': 'true' }, Array.from({ length: OPBRENGST[r][len] }, () => ico(wat))));
      b.setAttribute('aria-label', `${RIJNAAM[r]}: ${platteTekst(rijTekst(len, r))}`);
      for (let i = 0; i < 5; i++) {
        const x = q.rijen[r][i];
        const s = this.slotKnop[r][i];
        s.classList.toggle('vol', !!x);
        s.setAttribute('aria-label', x ? this.slotTekst(x, r, i) : `Vrije plaats ${i + 1} in ${RIJNAAM[r]}`);
        s.tabIndex = x ? 0 : -1;
      }
    }
    for (let i = 0; i < 3; i++) {
      const c = z.open[i];
      this.openKnop[i].hidden = c < 0;
      if (c >= 0) this.openKnop[i].setAttribute('aria-label', `Open kaart: ${R.kaarten[c].naam}`);
    }
    this.stapelKnop.setAttribute('aria-label', `Stapel, nog ${z.stapel} kaarten`);
    for (let i = 0; i < 5; i++) {
      const t = z.bib[i];
      this.steenKnop[i].hidden = t === undefined;
      if (t !== undefined) this.steenKnop[i].setAttribute('aria-label', t === 5 ? 'Steen: het Wilde Idee' : `Steen: ${IDEENAAM[t]}`);
    }
  }

  slotTekst(x, r, i) {
    const k = this.R.kaarten[x.c];
    const d = [`${k.naam}, plaats ${i + 1} in ${RIJNAAM[r]}`, `${x.e} van ${k.cap} boeken`];
    if (x.b) d.push(`${x.b} bewaarde ideeën`);
    if (x.g.length) d.push(`${x.g.length} citaten`);
    return d.join(', ');
  }

  // --- grote kaart bij aanwijzen ---
  aanwijs(e, wat) {
    const toon = () => { const x = wat(); if (x) this.toonGroot(e, x); };
    e.addEventListener('pointerenter', (ev) => { if (ev.pointerType !== 'touch') { clearTimeout(this.grootKlok); this.grootKlok = setTimeout(toon, this.grootVak.hidden ? 160 : 40); } });
    e.addEventListener('pointerleave', () => this.verbergGroot());
    e.addEventListener('focus', () => { if (this.metToetsen) toon(); });
    e.addEventListener('blur', () => this.verbergGroot());
    return e;
  }

  // vast: getoond na een tik met de vinger, een tik op de kaart zelf sluit ze.
  // rechts: laat het bord vrij, want daar moet nog een plaats gekozen worden.
  toonGroot(bij, { c, slot = null, lw = null }, { vast = false, rechts = false } = {}) {
    const v = bij.getBoundingClientRect();
    clearTimeout(this.grootKlok);
    this.groot = lw === null ? { c, slot } : null;
    this.grootVak.classList.toggle('vast', !!vast);
    this.grootVak.classList.toggle('bijwerk', lw !== null);
    if (lw !== null) { leeg(this.grootVak).append(levenswerk(this.R, lw, { z: this.z, p: this.kijker })); this.grootVak.classList.remove('links'); this.grootVak.hidden = false; return; }
    const reden = !slot && this.kies && ['hoofd', 'extra'].includes(this.kies.d.k) && this.z.sp[this.kijker].hand.includes(c) ? waaromNiet(this.R, this.z.sp[this.kijker], c) : '';
    leeg(this.grootVak).append(grotekaart(this.R, c, { slot, werken: this.werken(), extra: reden ? el('p.reden', {}, rijk(reden)) : null }));
    this.grootVak.classList.toggle('links', !rechts && (v.left + v.right) / 2 > innerWidth * 0.5);
    this.grootVak.hidden = false;
    this.grootVak.scrollTop = 0;
    // Past een lange tekst niet op het scherm, dan wordt eerst de tekening minder hoog. Helpt dat niet genoeg, dan worden
    // de letters op de kaart iets kleiner. Op een gsm schuif je de kaart.
    const s = this.grootVak.style; s.fontSize = ''; s.setProperty('--bh', 205);
    if (getComputedStyle(this.grootVak).overflowY === 'auto') return;
    const teLang = () => this.grootVak.getBoundingClientRect().bottom > innerHeight - 6;
    for (let h = 190; h >= 160 && teLang(); h -= 15) s.setProperty('--bh', h);
    for (let m = 0.96; m > 0.7 && teLang(); m -= 0.04) s.fontSize = `calc(${m.toFixed(2)}rem * var(--tekst))`;
  }

  verbergGroot() { clearTimeout(this.grootKlok); this.grootKlok = setTimeout(() => { this.grootVak.hidden = true; }, 60); }

  // --- vragen ---
  // Stelt de vraag en wacht op het antwoord: { i } of { terug: 1 }.
  vraag(d, { terug = false } = {}) {
    const v = beschrijf(this.R, this.z, d);
    return new Promise((ja) => {
      this.kies = { d, v, kaart: null, terug, antwoord: (x) => { this.wis(); ja(x); } };
      this.toonVraag();
      if (v.door) this.doe.geluid('beurt');
      if (this.metToetsen) this.zetFocus();
    });
  }

  antwoord(i) {
    const K = this.kies; if (!K) return;
    const o = K.d.opt[i]; const x = o?.a === 'A' && enigeBetaling(this.R.kaarten[o.c], this.z.sp[this.kijker].idee);
    if (x) this.eerstBetalen(i, o.c, x); else K.antwoord({ i });
  }

  // Een denker aanstellen die je maar op een manier kan betalen. De motor vraagt dan niets, dus vraagt het scherm het zelf: de
  // speler ziet altijd de vakjes en tikt zijn ideeën aan. Pas na Betaal gaat keuze i naar de motor. Terug kan altijd nog.
  eerstBetalen(i, c, x) {
    const K = this.kies; const d = { k: 'betaal', p: K.d.p, c, opt: [x] };
    const terug = () => { K.kaart = null; this.kies = K; this.toonIdeeen(); this.toonVraag(); if (this.metToetsen) this.zetFocus(); };
    this.kies = { d, v: beschrijf(this.R, this.z, d), kaart: null, terug: true, antwoord: (y) => { if (y.terug) { this.doe.geluid('klik'); terug(); } else K.antwoord({ i }); } };
    this.doe.geluid('klik');
    this.toonVraag(); if (this.metToetsen) this.zetFocus();
  }

  // Haalt de vraag weg, ook als ze niet beantwoord is (startscherm, verbroken verbinding).
  wis() {
    const betaling = this.kies?.vakken;
    this.kies = null;
    if (betaling) this.toonIdeeen();
    this.vraagVak.classList.remove('open');
    leeg(this.vraagTekst); leeg(this.vraagKnoppen);
    this.wisMerken();
    if (this.grootVak.classList.contains('vast')) this.verbergGroot();
    this.sluitBlad();
    if (this.kader) { this.kader.dicht(); this.kader = null; }
  }

  // Haalt weg wat toonde wat je kon kiezen.
  wisMerken() {
    for (const e of $$('.kan, .gekozen, .dim, .doelwit', this.laag)) e.classList.remove('kan', 'gekozen', 'dim', 'doelwit');
    for (const e of $$('.merk', this.plekken)) e.remove();
    this.sluitWild(); this.lichtStenen([]);
  }

  kopTekst(kop, uitleg, bron) {
    leeg(this.vraagTekst);
    const van = bron ? this.R.kaarten[this.z.sp[bron[0]].rijen[bron[1]][bron[2]].c] : null;
    this.vraagTekst.append(el('p.vraag-kop', {}, van ? el('span.vraag-bron', {}, korteNaam(van)) : null, rijk(kop)), uitleg ? el('p.vraag-uitleg', {}, rijk(uitleg)) : '');
    this.vraagVak.classList.add('open');
  }

  toonVraag() {
    const { d, v, kaart, terug } = this.kies;
    const antw = (i) => () => this.antwoord(i);
    this.wisMerken();
    leeg(this.vraagKnoppen);
    // Een idee pakken buiten je beurt: dat gebeurt in een kader in het midden.
    if (v.door) { this.kader ||= ideekader(this.R, v, { bib: this.z.bib, speler: this.spelers[v.door.p], kies: (i) => this.antwoord(i), terug: terug ? () => this.kies.antwoord({ terug: 1 }) : null }); return; }
    this.kopTekst(v.kop, v.uitleg, v.bron);
    if (v.bron && v.bron[0] === this.bord) this.slotKnop[v.bron[1]][v.bron[2]].classList.add('doelwit');

    const eigen = this.bord === this.kijker;
    if (!eigen && !v.doelen.some((x) => ['open', 'stapel', 'steen'].includes(x.w))) {
      const q = this.z.sp[this.bord]; const n = q.idee.reduce((a, b) => a + b);
      this.kopTekst(`Dit is de academie van ${q.naam}`, `${q.naam} heeft ${n} ${n === 1 ? 'idee' : 'ideeën'} en ${q.hand.length} ${q.hand.length === 1 ? 'kaart' : 'kaarten'} in de hand. Ga terug naar je eigen bord om te kiezen.`, null);
      this.knop('Naar mijn bord', () => this.doe.bekijk(this.kijker), 'terug');
      if (this.kies.vakken) this.toonIdeeen();
      return;
    }
    if (d.k === 'betaal') { this.toonBetaling(); return; }
    const vrij = v.doelen.filter((x) => x.w === 'vrij');
    const kanHand = new Set([...v.doelen.filter((x) => x.w === 'hand').map((x) => x.c), ...vrij.filter((x) => x.c !== undefined).map((x) => x.c)]);
    if (kanHand.size || ['hoofd', 'extra', 'weg', 'citeer', 'ruilKaart'].includes(d.k)) {
      for (const e of $$('.hk', this.handVak)) {
        const c = +e.dataset.c;
        e.classList.toggle('kan', kanHand.has(c));
        e.classList.toggle('dim', !kanHand.has(c));
        e.classList.toggle('gekozen', kaart === c);
      }
    }
    if (eigen) {
      for (const x of v.doelen) {
        if (x.w === 'plek') this.merk(this.slotKnop[x.r][x.p], x.tekst);
        if (x.w === 'rij' && kaart === null) { this.rijKnop[x.r].classList.add('kan'); const len = this.z.sp[this.bord].rijen[x.r].length; if (len < MAX_RIJ) this.slotKnop[x.r][len].classList.add('kan', 'zacht'); }
        if (x.w === 'vrij' && (x.c === undefined || x.c === kaart)) this.merk(this.slotKnop[x.r][x.p], x.tekst, x.c === undefined ? 'Verhuis hierheen' : `Hier aanstellen${x.boeken ? ` (${x.boeken} {boek})` : ''}`);
      }
    }
    if (kaart !== null) {
      const plaatsen = vrij.filter((x) => x.c === kaart);
      this.kopTekst(plaatsen.length ? `Waar stel je ${korteNaam(this.R.kaarten[kaart])} aan?` : `${korteNaam(this.R.kaarten[kaart])} kan nu niet`, plaatsen.length ? 'Kies een gemarkeerde plaats op je bord.' : waaromNiet(this.R, this.z.sp[this.kijker], kaart), null);
      this.knop('Andere kaart', () => { this.kies.kaart = null; this.verbergGroot(); this.toonVraag(); }, 'terug');
      this.knop(`Over ${korteNaam(this.R.kaarten[kaart])}`, () => this.doe.denker(kaart), 'zoek');
    }
    for (const x of v.doelen) {
      if (x.w === 'open') this.openKnop[x.o].classList.add('kan');
      if (x.w === 'stapel') this.stapelKnop.classList.add('kan');
      if (x.w === 'idee') this.knopMet([munt(x.t), IDEENAAM[x.t]], antw(x.i), x.tekst);
      if (x.w === 'speler') this.knop(x.tekst, antw(x.i));
    }
    this.lichtStenen(this.z.bib.flatMap((t, i) => (v.doelen.some((x) => x.w === 'steen' && x.z === t) ? [i] : [])));
    if (v.doelen.some((x) => x.w === 'kaart' || x.w === 'levenswerk')) this.toonKeuzeblad(v);
    for (const k of v.knoppen) this.knop(k.tekst, antw(k.i), null, k.hoofd);
    if (!eigen && v.doelen.some((x) => ['rij', 'plek', 'vrij'].includes(x.w))) this.knop('Naar je eigen bord', () => this.doe.bekijk(this.kijker));
    if (terug && kaart === null) this.knop('Terug', () => this.kies.antwoord({ terug: 1 }), 'terug');
  }

  // --- betalen ---
  // De kost staat in lege vakjes en de speler tikt zijn eigen ideeën aan. Betaal werkt zodra die samen een betaling van de
  // motor zijn. komt: het vakje waar net een idee naartoe vliegt.
  toonBetaling(komt = -1) {
    const { d, v, terug } = this.kies; const { idee } = this.z.sp[this.kijker];
    const vakken = this.kies.vakken ||= maakVakken(this.R.kaarten[d.c], idee);
    const x = gelegd(vakken); const keuze = v.doelen.find((y) => y.x.every((n, t) => n === x[t]));
    this.kopTekst(v.kop, watNog(vakken, idee.map((n, t) => n - x[t])), null);
    leeg(this.vraagKnoppen).append(el('div.kost', { role: 'group', 'aria-label': 'Kost', stijl: { '--duur': `${VLUCHT / this.w.klok.snelheid}ms` } },
      vakken.map((y, j) => this.vakje(y, j, j === komt)),
      el('span.koers', { title: 'Twee andere ideeën tellen samen als 1 idee dat je mist' }, el('span', { 'aria-hidden': 'true' }, '2:1'), el('span.sr', {}, 'Twee andere ideeën tellen samen als 1 idee dat je mist.'))));
    const b = this.knop('Betaal', () => { this.betaald = vakken.flatMap((y, j) => y.in.map((t) => [t, this.vakPunt(j)])); this.antwoord(keuze.i); }, null, true);
    b.disabled = !keuze;
    if (keuze) b.setAttribute('aria-label', platteTekst(keuze.tekst));
    if (terug) this.knop('Terug', () => this.kies.antwoord({ terug: 1 }), 'terug');
    this.toonIdeeen();
  }

  // Een vakje van de kost. Leeg toont het wat er gevraagd is. Een tik op een gevuld vakje geeft terug wat erin ligt.
  vakje(v, j, komt) {
    const vraagt = v.vrij ? 'idee naar keuze' : v.past.map((t) => IDEENAAM[t]).join(' of ');
    const teken = v.vrij ? munt('idee', { stil: true }) : v.past.map((t, i) => [i ? el('span.of', {}, 'of') : null, munt(t, { stil: true })]);
    const klas = v.past.length > 1 ? 'vakje.keuze' : 'vakje';
    if (!v.in.length) return el(`span.${klas}`, { role: 'img', 'aria-label': `Leeg vakje: ${vraagt}` }, teken);
    const ligt = v.in.map((t, i) => munt(t, { stil: true, klas: komt && i === v.in.length - 1 ? 'komt' : '' }));
    return el(`button.${klas}.gevuld`, { type: 'button', 'aria-label': `${vraagt}, betaald met ${v.in.map((t) => IDEENAAM[t]).join(' en ')}${isVol(v) ? '' : ', nog 1 idee erbij'}. Tik om terug te nemen`, onclick: () => this.tikVakje(j) },
      v.vrij || v.past.includes(v.in[0]) ? null : el('span.voor', {}, teken), ligt, isVol(v) ? null : el('i.nog'));
  }

  vakPunt(j) { return this.midden($$('.vakje', this.vraagKnoppen)[j]); }

  vliegIdee(t, van, naar) { this.vlieg(munt(t, { stil: true }), van, naar, { duur: VLUCHT, snelheid: this.w.klok.snelheid, recht: true }); }

  // De speler tikt een idee aan. Het vliegt naar het vakje waar het past.
  // De knoppen van de betaling worden telkens opnieuw gemaakt. Stond de focus op de knop, dan gaat hij naar de knop waar je
  // verder kan. Ook wie een schermlezer gebruikt, moet zo niet telkens opnieuw zoeken.
  tikIdee(t) {
    const focus = this.ideeVak.contains(document.activeElement);
    const van = this.midden(this.ideePlek(this.kijker, t)); const oud = this.kies.vakken; const nu = leg(oud, t);
    const tel = (v) => v.in.filter((x) => x === t).length; const j = nu.findIndex((v, i) => tel(v) > tel(oud[i]));
    this.kies.vakken = nu;
    this.doe.geluid('idee', t);
    this.toonBetaling(j);
    this.vliegIdee(t, van, this.vakPunt(j));
    if (focus) ($(`.idee.kan[data-t="${t}"]`, this.ideeVak) || $('.idee.kan', this.ideeVak) || $('.hoofd', this.vraagKnoppen)).focus();
  }

  tikVakje(j) {
    const focus = this.vraagKnoppen.contains(document.activeElement);
    const van = this.vakPunt(j); const weg = this.kies.vakken[j].in;
    this.kies.vakken = maakLeeg(this.kies.vakken, j);
    this.doe.geluid('klik');
    this.toonBetaling();
    for (const t of weg) this.vliegIdee(t, van, this.midden(this.ideePlek(this.kijker, t)));
    if (focus) $(`.idee.kan[data-t="${weg[0]}"]`, this.ideeVak).focus();
  }

  // Waar idee t lag toen de speler op Betaal klikte. Daarvandaan vliegt het naar de tafel.
  uitVakje(t) { const j = this.betaald.findIndex(([x]) => x === t); return j < 0 ? null : this.betaald.splice(j, 1)[0][1]; }

  knop(tekst, doen, icoon = null, hoofd = false) {
    const b = el(`button.knop${hoofd ? '.hoofd' : ''}`, { type: 'button', onclick: doen }, icoon ? ico(icoon) : null, rijk(tekst));
    this.vraagKnoppen.append(b);
    return b;
  }

  knopMet(inhoud, doen, label) {
    const b = el('button.knop.munten', { type: 'button', onclick: doen, 'aria-label': platteTekst(label) }, inhoud);
    this.vraagKnoppen.append(b);
    return b;
  }

  merk(e, label, kort = null) {
    e.classList.add('kan');
    e.setAttribute('aria-label', platteTekst(label));
    e.tabIndex = 0;
    if (kort) e.append(el('span.merk', { 'aria-hidden': 'true' }, rijk(kort)));
  }

  toonKeuzeblad(v) {
    const { R } = this;
    leeg(this.blad).append(el('div.blad-in', { role: 'group', 'aria-label': platteTekst(v.kop) }, v.doelen.map((x) => {
      if (x.w === 'levenswerk') { const b = levenswerk(R, x.b, { z: this.z, p: this.kijker, knop: true }); b.addEventListener('click', () => this.antwoord(x.i)); return b; }
      return el('button.kaartknop', { type: 'button', 'aria-label': x.tekst, onclick: () => this.antwoord(x.i) }, grotekaart(R, x.c, { werken: this.werken() }));
    })));
    this.blad.hidden = false;
  }

  sluitBlad() { this.blad.hidden = true; leeg(this.blad); }

  // --- klikken ---
  klikRij(r) {
    if (!this.kies || this.bord !== this.kijker) return;
    const x = this.kies.v.doelen.find((y) => y.w === 'rij' && y.r === r) || (this.kies.kaart !== null && this.kies.v.doelen.find((y) => y.w === 'vrij' && y.r === r && y.c === this.kies.kaart));
    if (!x || (x.w === 'rij' && this.kies.kaart !== null)) return;
    if (x.letop && this.kies.gewaarschuwd !== r) { this.kies.gewaarschuwd = r; this.letOp(x, r); return; }
    this.antwoord(x.i);
  }

  // Een actie die niets oplevert, vraagt een tweede klik.
  letOp(x, r) {
    this.kopTekst(x.letop, `Kies je toch {r${r}}, dan krijg je geen boeken.`, null);
    leeg(this.vraagKnoppen);
    this.knop(`Toch {r${r}}`, () => this.antwoord(x.i));
    this.knop('Andere actie', () => { this.kies.gewaarschuwd = null; this.toonVraag(); }, 'terug', true);
    if (this.metToetsen) this.zetFocus();
  }

  klikSlot(r, i) {
    const K = this.kies;
    if (K && this.bord === this.kijker) {
      const x = K.v.doelen.find((y) => (y.w === 'plek' || (y.w === 'vrij' && (y.c === undefined || y.c === K.kaart))) && y.r === r && y.p === i);
      if (x) { this.antwoord(x.i); return; }
      if (K.kaart === null && this.z.sp[this.bord].rijen[r].length === i) { this.klikRij(r); return; }
    }
    const x = this.opBord(r, i);
    if (x) this.leesKaart(this.slotKnop[r][i], x.c, x);
  }

  // Een klik op een kaart die nu niets te kiezen geeft, opent het venster met de uitleg over de denker. Met de vinger
  // toont de eerste tik de kaart groot. Een tik op die grote kaart opent dan het venster.
  leesKaart(e, c, slot = null) {
    if (this.vinger) { this.toonGroot(e, { c, slot }, { vast: true }); return; }
    this.verbergGroot(); this.doe.denker(c, slot);
  }

  // Met de vinger kan je een kaart niet aanwijzen. De eerste tik toont ze groot, daarna kies je ze met de
  // knop of met een tweede tik. `doel` is wat de keuze zou doen, of niets als je de kaart enkel bekijkt.
  bekijk(e, c, doel) {
    if (doel) {
      const K = this.kies;
      this.toonVraag();
      K.bekeken = c;
      leeg(this.vraagKnoppen);
      e.classList.add('gekozen');
      this.knop(doel.tekst, () => this.antwoord(doel.i), null, true);
      this.knop('Andere kaart', () => { K.bekeken = null; this.verbergGroot(); this.toonVraag(); }, 'terug');
    }
    this.toonGroot(e, { c }, { vast: true });
  }

  klikOpen(i) {
    const c = this.z.open[i];
    const x = this.kies && this.kies.v.doelen.find((y) => y.w === 'open' && y.o === i);
    if (this.vinger && c >= 0 && !(x && this.kies.bekeken === c)) { this.bekijk(this.openKnop[i], c, x); return; }
    if (x) this.antwoord(x.i); else if (c >= 0) this.leesKaart(this.openKnop[i], c);
  }

  klikHand(c, e) {
    const K = this.kies;
    if (!K) { this.leesKaart(e, c); return; }
    const direct = K.v.doelen.find((x) => x.w === 'hand' && x.c === c);
    if (direct) { if (this.vinger && K.bekeken !== c) this.bekijk(e, c, direct); else this.antwoord(direct.i); return; }
    if (!['hoofd', 'extra'].includes(K.d.k)) { this.leesKaart(e, c); return; }
    const mag = K.v.doelen.filter((x) => x.w === 'vrij' && x.c === c);
    K.kaart = K.kaart === c ? null : c;
    this.doe.geluid(mag.length ? 'kaart' : 'nee');
    this.toonVraag();
    if (this.vinger && K.kaart !== null) this.toonGroot(e, { c }, { vast: true, rechts: true }); else this.verbergGroot();
    if (mag.length && this.metToetsen && K.kaart !== null) this.slotKnop[mag[0].r][mag[0].p].focus();
  }

  klikDoel(w, f) { const x = this.kies && this.kies.v.doelen.find((y) => y.w === w && f(y)); if (x) this.antwoord(x.i); }

  klikSteen(i) {
    if (!this.kies) return;
    if (!this.wildVak.hidden && this.wild === i) { this.sluitWild(); return; }
    const x = this.kies.v.doelen.filter((y) => y.w === 'steen' && y.z === this.z.bib[i]);
    if (x.length === 1) this.antwoord(x[0].i); else if (x.length) this.openWild(i, x);
  }

  // De stenen die je nu kan kiezen, lichten zelf op in de 3D-wereld. Elke knop ligt precies rond de steen.
  lichtStenen(kan) {
    if (!kan.length && !this.licht) return;
    this.licht = kan.length > 0;
    for (const i of kan) this.steenKnop[i].classList.add('kan');
    this.w.bieb.lichtOp(kan); this.w.vuil = true;
    this.plaats();
  }

  // Het Wilde Idee: een venstertje bij de steen vraagt welk idee het wordt. Escape of een klik ernaast sluit het.
  openWild(i, doelen) {
    this.wild = i;
    leeg(this.wildVak).append(el('p', { 'aria-hidden': 'true' }, 'Welk idee wordt het?'), ideeknoppen(doelen, (n) => this.antwoord(n)));
    this.wildVak.hidden = false;
    this.plaatsWild();
    $('button', this.wildVak).focus({ preventScroll: true });
  }

  sluitWild({ focus = false } = {}) {
    if (this.wildVak.hidden) return;
    this.wildVak.hidden = true; leeg(this.wildVak);
    if (focus) this.steenKnop[this.wild].focus();
  }

  // Boven de steen, met een pijltje ernaar. Is daar geen plaats, dan eronder. Altijd volledig in beeld.
  plaatsWild() {
    const e = this.wildVak; if (e.hidden) return;
    const v = this.steenKnop[this.wild].getBoundingClientRect(); const r = rem(); const rand = 0.6 * r; const ruim = 0.8 * r;
    const x = (v.left + v.right) / 2; const b = e.offsetWidth; const h = e.offsetHeight;
    const links = Math.max(rand, Math.min(x - b / 2, innerWidth - b - rand));
    const eronder = v.top - ruim - h < this.vraagVak.getBoundingClientRect().bottom;
    e.classList.toggle('eronder', eronder);
    e.style.left = `${links}px`;
    e.style.top = `${Math.max(rand, Math.min(eronder ? v.bottom + ruim : v.top - ruim - h, innerHeight - h - rand))}px`;
    e.style.setProperty('--x', `${Math.max(1.2 * r, Math.min(x - links, b - 1.2 * r))}px`);
  }

  zetFocus() { const e = $('.idee.kan', this.ideeVak) || $('.vraag-knoppen button, .slot.kan, .rijbord.kan, .hk.kan, .steen.kan, .open.kan, .blad button', this.laag); if (e) e.focus(); }

  toets(e) {
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) this.metToetsen = true;
    if (e.target.closest && e.target.closest('dialog, input, select, textarea')) return;
    if (document.querySelector('dialog[open], .rondleiding')) return;
    if (document.body.classList.contains('in-menu')) return;
    if (e.key === 'Escape') { e.preventDefault(); if (!this.wildVak.hidden) this.sluitWild({ focus: true }); else if (this.kies && this.kies.kaart !== null) { this.kies.kaart = null; this.toonVraag(); } else this.doe.menu(); return; }
    if ((e.key === 'z' || e.key === 'Z') && this.kies && this.kies.terug) { this.kies.antwoord({ terug: 1 }); return; }
    if ('123'.includes(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { this.klikRij(+e.key - 1); return; }
    if (e.key === 'l' || e.key === 'L') this.doe.logboek();
    if (e.key === '?') this.doe.uitleg();
  }

  // Een vraag met enkel knoppen, los van de motor (beurt afsluiten, scherm doorgeven).
  bevestig(kop, uitleg, knoppen) {
    return new Promise((ja) => {
      this.kopTekst(kop, uitleg, null);
      leeg(this.vraagKnoppen);
      knoppen.forEach(([tekst, waarde, icoon], j) => { const b = this.knop(tekst, () => { this.wis(); ja(waarde); }, icoon, j === 0); if (j === 0 && this.metToetsen) b.focus(); });
      this.kies = null;
    });
  }

  // --- meldingen en vliegende stukken ---
  meld(tekst, { p = null, duur = 0 } = {}) {
    leeg(this.meldVak).append(el('p', { stijl: p === null ? {} : { '--kl': `var(--sp${this.spelers[p].kleur})` } }, p === null ? null : el('span.avatar', { 'aria-hidden': 'true' }, dier(this.spelers[p].avatar, this.spelers[p].kleur)), el('span', {}, rijk(tekst))));
    this.meldVak.classList.add('open');
    clearTimeout(this.meldKlok);
    if (duur) this.meldKlok = setTimeout(() => this.meldVak.classList.remove('open'), duur);
  }

  meldWeg() { clearTimeout(this.meldKlok); this.meldVak.classList.remove('open'); }

  // Een kracht die werkt: naam van de denker, kleur van de kracht en wat ze doet.
  meldKracht(k, kr, tekst, p, wie) {
    leeg(this.meldVak).append(el('p.krachtmeld', { stijl: { '--kl': `var(--sp${this.spelers[p].kleur})` } },
      el('span.avatar', { 'aria-hidden': 'true' }, dier(this.spelers[p].avatar, this.spelers[p].kleur)),
      el('span', {}, el(`span.krachtnaam.k${kr.kl}`, {}, ico(kr.kl), korteNaam(k)), wie === 'Jij' ? '' : el('span.van', {}, `${wie}: `), rijk(tekst))));
    this.meldVak.classList.add('open');
    clearTimeout(this.meldKlok);
  }

  // Groot bericht bij het begin van een ronde.
  toonRonde(ronde, naam, onder, snel) {
    if (snel === Infinity) return;
    const e = el('div.rondebericht', { role: 'status' }, prent(`ronde:${ronde}`), el('b', {}, naam), el('span', {}, onder));
    this.laag.append(e);
    const a = e.animate([{ opacity: 0, transform: 'translate(-50%, 1rem)' }, { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.14 }, { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.82 }, { opacity: 0, transform: 'translate(-50%, -.6rem)' }], { duration: 2400 / snel, easing: 'ease-out' });
    a.finished.catch(() => {}).then(() => e.remove());
  }

  // De omgedraaide kaart bij Navolging of Kritiek.
  async toonToets(k, lukt, zin, klok) {
    if (klok.snelheid === Infinity) return;
    leeg(this.blad).append(el(`div.toets${lukt ? '.lukt' : '.mis'}`, {}, el(`div.toets-kaart.t${'CEDNX'[k.trad]}`, {}, el('div.beeld', { 'aria-hidden': 'true' }, portret(k)), el('b', {}, korteNaam(k)), el('span', {}, jaartal(k.maat))), el('span.toets-uit', {}, ico(lukt ? 'ja' : 'nee'), lukt ? 'Gelukt' : 'Niet gelukt')));
    this.blad.hidden = false;
    this.meld(zin, {});
    await klok.wacht(1500);
    this.sluitBlad();
  }

  midden(e) { const v = e.getBoundingClientRect(); return [v.left + v.width / 2, v.top + v.height / 2]; }

  chip(p) { return this.spelerVak.children[p]; }

  ideePlek(p, t) { return p === this.kijker ? this.ideeVak.children[t] : this.chip(p); }

  handPlek(p) { return p === this.kijker ? this.handVak : this.chip(p); }

  // Laat een stuk van a naar b vliegen ([x, y] in pixels), met een boog of recht.
  async vlieg(stuk, a, b, { duur = 520, snelheid = 1, recht = false } = {}) {
    if (snelheid === Infinity || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const e = el('div.vlieger', {}, stuk);
    this.vliegVak.append(e);
    const m = [(a[0] + b[0]) / 2, recht ? (a[1] + b[1]) / 2 : Math.min(a[1], b[1]) - Math.abs(a[0] - b[0]) * 0.12 - 40];
    const anim = e.animate([
      { transform: `translate(${a[0]}px, ${a[1]}px) translate(-50%, -50%) scale(1.1)`, opacity: 1 },
      { transform: `translate(${m[0]}px, ${m[1]}px) translate(-50%, -50%) scale(1.25)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${b[0]}px, ${b[1]}px) translate(-50%, -50%) scale(.8)`, opacity: 1 },
    ], { duration: duur / snelheid, easing: 'cubic-bezier(.4, 0, .3, 1)' });
    await anim.finished.catch(() => {});
    e.remove();
  }
}
export { BOEKKOST, RUIL, IDEETEKEN, kosten, wacht };
