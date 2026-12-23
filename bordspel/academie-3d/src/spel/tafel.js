// De tafel: een partij met spelers, computerspelers, terugnemen en bewaren. Weet niets van beeld of geluid.
//
// Een speler is { naam, soort: 'mens' | 'computer' | 'ver', niveau, avatar, kleur }.
// Elke zet geeft een stap terug: { ev, dec } met alle gebeurtenissen in volgorde en de volgende keuze.
import { Motor, kloon, nieuwSpel } from '../engine/motor.js';
import { maakBot } from './computer.js';
import { onthult } from './zicht.js';

export const VERSIE = 1;

export class Tafel {
  constructor(R, { spelers, seed, bewaard = null }) {
    this.R = R;
    this.spelers = spelers.map((x) => ({ ...x }));
    this.s = bewaard ? kloonDiep(bewaard) : nieuwSpel(R, { n: spelers.length, seed, namen: spelers.map((x) => x.naam) });
    this.seed = seed;
    this.M = new Motor(R, this.s, []);
    this.vorige = []; // standen waar de speler die aan zet is naar terug kan
    this.bots = new Map();
  }

  get dec() { return this.s.dec; }

  bot(p) {
    if (!this.bots.has(p)) this.bots.set(p, maakBot(this.R, this.spelers[p].niveau, (this.seed ^ (p + 1) * 7919) >>> 0));
    return this.bots.get(p);
  }

  // Voert iets uit en vangt de gebeurtenissen op.
  vang(f) {
    const ev = [];
    this.M.ev = ev;
    f();
    ev.push({ e: 'stapel', n: this.s.stapel.length, af: this.s.af.length });
    return { ev, dec: this.s.dec };
  }

  opzet(p, keuze) { return this.vang(() => this.M.doeOpzet(p, keuze)); }

  opzetComputer(p) { return this.opzet(p, this.bot(p).opzet(this.s, p)); }

  // Wat kiest de computer? Geeft { i, extra }.
  denk(p) {
    const b = this.bot(p);
    const i = this.s.dec.opt.length > 1 ? b.kies(this.s) : 0;
    return { i, extra: b.extra ? b.extra(this.s, i) : null };
  }

  doe(i, extra = null, log = 0) {
    const p = this.s.dec.p;
    const voor = kloon(this.s);
    const stap = this.vang(() => this.M.doe(i, extra));
    stap.p = p;
    // Terugnemen kan tot er iets nieuws op tafel komt of iemand anders gekozen heeft.
    // Wat na het einde van de beurt komt (doel, nieuwe ronde), zie je pas als de beurt bevestigd is.
    const j = stap.ev.findIndex((e) => e.e === 'eindeBeurt'); const klaar = j >= 0;
    if ((klaar ? stap.ev.slice(0, j) : stap.ev).some(onthult) || (!klaar && stap.dec && stap.dec.p !== p)) this.vorige = [];
    else this.vorige.push({ p, s: voor, log });
    stap.klaar = klaar;
    return stap;
  }

  kanTerug(p) { return this.vorige.length > 0 && this.vorige.at(-1).p === p; }

  // Terug naar de vorige keuze van deze speler, of met `begin` naar het begin van de beurt.
  terug(begin = false) {
    if (!this.vorige.length) return false;
    const x = begin ? this.vorige[0] : this.vorige.at(-1);
    this.vorige = begin ? [] : this.vorige.slice(0, -1);
    this.s = x.s;
    this.M.s = this.s;
    return x;
  }

  // De beurt ligt vast: vanaf hier niet meer terug.
  sluitAf() { this.vorige = []; }

  bewaar() {
    return { v: VERSIE, seed: this.seed, spelers: this.spelers, s: kloonDiep(this.s) };
  }

  static uitBewaard(R, x) {
    if (!x || x.v !== VERSIE || x.s.set !== R.naam || x.s.n !== x.spelers.length) return null;
    const T = new Tafel(R, { spelers: x.spelers, seed: x.seed, bewaard: x.s });
    T.log = x.log || [];
    return T;
  }
}

const kloonDiep = (x) => JSON.parse(JSON.stringify(x));
