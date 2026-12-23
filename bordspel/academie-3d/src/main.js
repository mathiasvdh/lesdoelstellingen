// De Academie: startpunt. Verbindt de tafel (spel), de regie (beweging), het scherm en de 3D-wereld.
import './ui/stijl.css';
import { maakAcademie } from './data/set.js';
import { korteNaam } from './data/namen.js';
import { RONDENAAM } from './data/tekst.js';
import { Tafel } from './spel/tafel.js';
import { Regie } from './spel/regie.js';
import { zichtVan } from './spel/zicht.js';
import { Wereld } from './scene/wereld.js';
import { Geluid } from './audio/geluid.js';
import { leesVoor } from './audio/stem.js';
import { plaatsSprite } from './ui/iconen.js';
import { laadPortretten, tekenPortret } from './ui/portret.js';
import { Scherm, rem } from './ui/scherm.js';
import { opzetvenster } from './ui/opzet.js';
import { rondleiding } from './ui/rondleiding.js';
import { doelvenster, doorgeven, einde, gids, hoofdmenu, instellingen, logboek, nieuwspel, over, regels, venster } from './ui/vensters.js';
import { $, bewaard, el, ico, leeg } from './ui/basis.js';

const R = maakAcademie();
const TEMPO = { rustig: 0.65, gewoon: 1, vlot: 1.9, meteen: Infinity };
const STANDAARD = { tempo: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'meteen' : 'gewoon', geluid: 0.6, tekst: 1, kwaliteit: 'midden', volg: true, bevestig: true };

class App {
  constructor() {
    this.I = { ...STANDAARD, ...bewaard.lees('instellingen', {}) };
    this.geluid = new Geluid(this.I.geluid);
    this.sein = 0; // verhoogt telkens als een lopend spel stopt
    this.lagen = $('#lagen');
    this.maakWereld();
    this.pasIn();
    addEventListener('resize', () => this.maat());
    addEventListener('pointerdown', () => this.geluid.wek(), true);
    addEventListener('keydown', () => this.geluid.wek(), true);
  }

  maakWereld() {
    let doek = $('#wereld');
    if (this.wereld) { this.scherm.weg(); this.wereld.loopt = false; this.wereld.maler.dispose(); const n = doek.cloneNode(); doek.replaceWith(n); doek = n; }
    this.beeldkwaliteit = this.I.kwaliteit;
    this.wereld = new Wereld(doek, { R, kwaliteit: this.I.kwaliteit, beeld: (c, k, x, y, b, h) => tekenPortret(c, k, x, y, b, h) });
    this.scherm = new Scherm(this.lagen, { R, wereld: this.wereld, doe: this.doen() });
    this.regie = new Regie({ R, wereld: this.wereld, scherm: this.scherm, geluid: this.geluid, bijDoel: (e, z) => doelvenster(R, z, e.ronde, this.T.spelers, this.regie.wie, { uitslag: true }) });
    this.wereld.begin();
  }

  // Wat de knoppen op het scherm doen.
  doen() {
    return {
      menu: () => this.instellen(),
      logboek: () => logboek(this.regie.log, this.T.spelers),
      uitleg: () => rondleiding(this.lagen, { lees: leesVoor }),
      doel: (r) => doelvenster(R, this.regie.z, r, this.T.spelers, this.regie.wie),
      bekijk: (p) => this.bekijk(p),
      geluid: (n) => this.geluid.speel(n),
    };
  }

  pasIn() {
    this.regie.tempo(TEMPO[this.I.tempo]);
    this.regie.volg = this.I.volg;
    this.geluid.zet(this.I.geluid);
    document.documentElement.style.setProperty('--tekst', this.I.tekst);
  }

  maat() {
    const r = rem();
    const m = this.inMenu ? { l: Math.min(30 * r, innerWidth * 0.42), r: 0, t: 0, b: 0 } : this.scherm.marge();
    this.wereld.zetKader(this.inMenu ? 'menu' : 'alles');
    this.wereld.maat(innerWidth, innerHeight, m);
  }

  async instellen() {
    const x = await instellingen(this.I, (k, v) => { this.I[k] = v; bewaard.zet('instellingen', this.I); this.pasIn(); if (k === 'geluid') { this.geluid.wek(); this.geluid.speel('idee', 2); } }, { inSpel: !this.inMenu });
    if (x === 'menu') this.menu();
  }

  // --- startscherm ---
  menu() {
    this.sein++;
    this.scherm.wis(); this.scherm.meldWeg();
    this.inMenu = true;
    document.body.classList.add('in-menu');
    if (this.beeldkwaliteit !== this.I.kwaliteit) this.maakWereld();
    this.toonbord();
    const oud = Tafel.uitBewaard(R, bewaard.lees('spel'));
    const tekst = oud && oud.s.fase === 'spel' ? `${RONDENAAM[oud.s.ronde]}, ${oud.spelers.map((x) => x.naam).join(', ')}` : null;
    $('.start')?.remove();
    document.body.append(hoofdmenu({ bewaard: tekst, kies: (w) => this.kies(w) }));
    this.maat();
  }

  // Een academie met bekende denkers als decor van het startscherm.
  toonbord() {
    const id = (n) => R.kaarten.findIndex((k) => k.naam === n);
    const vak = (n, e = 0, b = 0, g = 0) => ({ c: id(n), e: Math.min(e, R.kaarten[id(n)]?.cap ?? 0), b, g: Array(g).fill(0), u: 0 });
    this.wereld.bord.toon([
      [vak('Hypatia', 1), vak('Averroes (Ibn Rushd)', 2, 2), vak('Confucius', 1)],
      [vak('Simone de Beauvoir', 3), vak('Friedrich Nietzsche', 2, 0, 2), vak('Mary Wollstonecraft', 1), vak('Frantz Fanon', 2)],
      [vak('Socrates', 0, 0, 1), vak('Hannah Arendt', 2)],
    ].map((r) => r.filter((x) => x.c >= 0)), { beweeg: false });
    this.wereld.bieb.toonStenen([0, 3, 1, 5, 2]);
    this.wereld.bieb.toonOpen([id('Plato'), id('Baruch Spinoza'), id('Immanuel Kant')], { beweeg: false });
    this.wereld.pion.groep.visible = false;
    this.wereld.sfeer(0, false);
    this.wereld.vuil = true;
  }

  async kies(w) {
    switch (w) {
      case 'verder': { const T = Tafel.uitBewaard(R, bewaard.lees('spel')); if (T) this.speel(T); break; }
      case 'nieuw': { const x = await nieuwspel(bewaard.lees('spelers')); if (x) { bewaard.zet('spelers', x); this.nieuw(x); } break; }
      case 'rondleiding': this.nieuw([{ naam: 'Speler 1', soort: 'mens', avatar: 'uil', kleur: 0 }, { naam: 'Vos', soort: 'computer', niveau: 'student', avatar: 'vos', kleur: 1 }], { rond: true }); break;
      case 'gids': gids(R); break;
      case 'regels': regels(); break;
      case 'instellingen': this.instellen(); break;
      case 'over': over(R); break;
      default: break;
    }
  }

  // --- een spel ---
  verlaatMenu() {
    this.inMenu = false;
    document.body.classList.remove('in-menu');
    $('.start')?.remove();
    if (this.beeldkwaliteit !== this.I.kwaliteit) { this.maakWereld(); this.pasIn(); }
    this.maat();
  }

  async nieuw(spelers, { seed = (Math.random() * 2 ** 32) >>> 0, rond = false } = {}) {
    this.verlaatMenu();
    const T = new Tafel(R, { spelers, seed });
    await this.speel(T, { rond });
  }

  async speel(T, { rond = false } = {}) {
    if (this.inMenu) this.verlaatMenu();
    const sein = ++this.sein;
    this.T = T;
    const mensen = T.spelers.map((x, p) => (x.soort === 'mens' ? p : -1)).filter((p) => p >= 0);
    this.mensen = mensen;
    const kijker = mensen.length ? (T.dec && mensen.includes(T.dec.p) ? T.dec.p : mensen[0]) : 0;
    this.regie.log = T.log || [];
    this.wereld.sfeer(T.s.ronde, false);
    this.toonStand(kijker);
    if (T.s.fase === 'opzet') await this.opzet(sein);
    if (sein !== this.sein) return;
    if (rond) await rondleiding(this.lagen, { lees: leesVoor });
    await this.lus(sein);
  }

  toonStand(kijker = this.regie.kijker, bord = kijker) {
    this.regie.zet(zichtVan(this.T.s, kijker), { kijker, spelers: this.T.spelers, alleen: this.mensen.length <= 1, bord });
  }

  async opzet(sein) {
    const T = this.T;
    const stappen = [];
    for (let p = 0; p < T.spelers.length; p++) {
      if (T.s.sp[p].opzet?.klaar) continue;
      if (T.spelers[p].soort === 'computer') { stappen.push(T.opzetComputer(p)); continue; }
      if (this.mensen.length > 1) await doorgeven(T.spelers[p]);
      this.toonStand(p);
      const keuze = await opzetvenster(R, T.s.sp[p].opzet, { naam: T.spelers[p].naam, doelen: T.s.doelen, alleen: this.mensen.length <= 1 });
      if (sein !== this.sein) return;
      stappen.push(T.opzet(p, keuze));
    }
    // De laatste opzet start ronde 1. Toon eerst de stand van net ervoor.
    const z = zichtVan(T.s, this.regie.kijker);
    const ev = stappen.at(-1).ev;
    z.fase = 'spel'; z.ronde = 0; z.bib = z.bib.slice();
    this.regie.zet(z, { spelers: T.spelers, alleen: this.mensen.length <= 1 });
    this.bewaar();
    await this.regie.speel(ev.filter((e) => ['ronde', 'beurt'].includes(e.e)));
    this.toonStand(this.regie.kijker, this.regie.bord);
  }

  bewaar() { this.T.log = this.regie.log; const x = this.T.bewaar(); x.log = this.regie.log.slice(-400); bewaard.zet('spel', x); }

  async lus(sein) {
    const T = this.T;
    while (sein === this.sein && T.s.fase === 'spel') {
      const d = T.dec; const p = d.p; const sp = T.spelers[p];
      let stap;
      if (sp.soort === 'computer') {
        await new Promise((ja) => { setTimeout(ja, 0); });
        const { i, extra } = T.denk(p);
        stap = T.doe(i, extra);
        T.sluitAf();
      } else {
        if (this.regie.kijker !== p) { await doorgeven(sp); if (sein !== this.sein) return; this.toonStand(p); } else if (this.regie.bord !== p) await this.regie.toonBord(p);
        const a = await this.scherm.vraag(d, { terug: T.kanTerug(p) });
        if (sein !== this.sein) return;
        this.geluid.speel('klik');
        if (a.terug) { T.terug(); this.regie.log.length = Math.min(this.regie.log.length, this.merk ?? 1e9); this.toonStand(p); continue; }
        if (d.k === 'hoofd') this.merk = this.regie.log.length;
        stap = T.doe(a.i);
      }
      if (stap.klaar && sp.soort === 'mens' && this.I.bevestig && T.kanTerug(p)) {
        // Toon de eigen zet, maar wacht met de volgende speler tot de beurt bevestigd is.
        const j = stap.ev.findIndex((e) => e.e === 'eindeBeurt');
        await this.regie.speel(stap.ev.slice(0, j + 1));
        if (sein !== this.sein) return;
        const x = await this.scherm.bevestig('Beurt klaar?', 'Je kan je beurt nog overdoen.', [['Klaar', 1], ['Overdoen', 0, 'terug']]);
        if (sein !== this.sein) return;
        if (!x) { T.terug(true); this.regie.log.length = Math.min(this.regie.log.length, this.merk ?? 1e9); this.toonStand(p); continue; }
        T.sluitAf();
        await this.regie.speel(stap.ev.slice(j + 1));
      } else {
        await this.regie.speel(stap.ev);
        if (stap.klaar) T.sluitAf();
      }
      if (sein !== this.sein) return;
      this.bewaar();
    }
    if (sein === this.sein) await this.slot();
  }

  async slot() {
    bewaard.weg('spel');
    this.toonStand(this.regie.kijker, this.regie.kijker);
    const x = await einde(R, this.regie.z, this.T.spelers, this.regie.kijker);
    if (x === 'nieuw') this.nieuw(this.T.spelers);
    else if (x === 'menu') this.menu();
    else this.scherm.bevestig('Het spel is afgelopen', 'Klik bovenaan op een speler om die academie te bekijken.', [['Uitslag', 1, 'punt'], ['Startscherm', 0, 'tempel']]).then((y) => (y ? this.slot() : this.menu()));
  }

  async bekijk(p) {
    if (this.regie.bord !== p) await this.regie.toonBord(p);
    if (this.scherm.kies) this.scherm.toonVraag();
  }
}

async function start() {
  plaatsSprite();
  document.body.append(el('div', { id: 'vensters' }));
  await Promise.all(['700 40px Vollkorn', '700 20px "Atkinson Hyperlegible Next"', '400 20px "Atkinson Hyperlegible Next"'].map((f) => document.fonts.load(f, 'aŽë')));
  await laadPortretten(R.kaarten);
  let app;
  try { app = new App(); } catch (e) {
    leeg($('#lagen')).append(el('div.geen3d', {}, ico('stop'), el('h1', {}, 'Het 3D-beeld start niet'), el('p', {}, 'Dit spel heeft WebGL nodig. Zet hardwareversnelling aan in je browser, of probeer Chrome, Edge of Firefox.')));
    throw e;
  }
  app.menu();
  window.academie = app;
}
start();
export { korteNaam, venster };
