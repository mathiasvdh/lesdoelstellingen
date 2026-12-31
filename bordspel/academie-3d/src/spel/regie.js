// De regie: toont de gebeurtenissen van een stap een voor een, in 3D, op het scherm en in het logboek.
// Houdt het beeld `z` bij dat de speler ziet en laat het per gebeurtenis meelopen met de motor.
import { korteNaam } from '../data/namen.js';
import { RONDENAAM, krachtOpKaart } from '../data/tekst.js';
import { pasToe, schermAf } from './zicht.js';
import { vertel } from './verhaal.js';
import { el, ico, munt } from '../ui/basis.js';
import { portret, warmPortret } from '../ui/portret.js';
import { prent } from '../ui/beelden.js';

// Dit wil je kunnen nalezen. Het bericht blijft staan tot je het wegtikt, en het spel wacht er niet op.
const BLIJFT = new Set(['citeer', 'toets', 'worp']);
// Deze gebeurtenissen vertellen niets nieuws voor wie zelf speelt: de speler zag zijn eigen keuze al.
const STIL_VOOR_MIJ = new Set(['actie', 'stelAan', 'plaats', 'betaal', 'idee', 'ideeWeg', 'boek', 'boekWeg', 'bewaar', 'trek', 'weg', 'bonus', 'herrol', 'verplaats']);

export class Regie {
  // bijDoel(e, z, zin): toont de uitslag van een ronde. bij(e, z): deze gebeurtenis is net getoond.
  constructor({ R, wereld, scherm, geluid, bijDoel, bij = () => {} }) {
    this.R = R; this.w = wereld; this.s = scherm; this.g = geluid; this.bijDoel = bijDoel; this.bij = bij;
    this.z = null; this.kijker = 0; this.bord = 0; this.volg = false; this.log = []; this.nr = 0;
    this.wie = (p) => (p === this.kijker && this.alleen ? 'Jij' : this.z.sp[p].naam);
  }

  tempo(x) { this.w.klok.snelheid = x; }

  get snel() { return this.w.klok.snelheid; }

  // Zet een beeld meteen neer, zonder beweging (nieuw spel, hervatten, terugnemen).
  zet(z, { kijker = this.kijker, spelers = this.spelers, alleen = this.alleen, bord = kijker } = {}) {
    this.nr++; this.z = z; this.kijker = kijker; this.spelers = spelers; this.alleen = alleen; this.bord = bord;
    this.w.pion.groep.visible = false;
    this.w.bord.toon(z.sp[bord].rijen, { beweeg: false });
    this.w.bieb.toonStenen(z.bib);
    this.w.bieb.toonOpen(z.open, { beweeg: false });
    this.w.vuil = true;
    this.s.toon(z, { kijker, bord, spelers });
    this.s.plaats();
  }

  async toonBord(p) {
    if (p === this.bord) return;
    this.bord = p; this.s.bord = p; this.s.toonBoven();
    this.s.plekken.classList.add('wissel');
    this.w.pion.groep.visible = false;
    await this.w.bord.wissel(this.z.sp[p].rijen, { beweeg: this.snel !== Infinity });
    this.w.vuil = true;
    this.s.plekken.classList.remove('wissel');
    this.s.toonTafel();
  }

  // Portretten van kaarten die zo dadelijk op het bord kunnen komen.
  warm() { for (const c of [...this.z.open, ...this.z.sp[this.kijker].hand]) if (c >= 0) warmPortret(this.R.kaarten[c]); }

  ververs() { this.warm(); this.w.vuil = true; this.s.toon(this.z, { kijker: this.kijker, bord: this.bord, spelers: this.spelers }); }

  mid(v) { return [v.l + v.b / 2, v.t + v.h / 2]; }

  slot(p, r, i) { return p === this.bord ? this.mid(this.w.vakPlek(r, i)) : this.s.midden(this.s.chip(p)); }

  vlieg(stuk, a, b, duur = 520) { return this.s.vlieg(stuk, a, b, { duur, snelheid: this.snel }); }

  // Komt er intussen een ander beeld, of ga je naar het startscherm, dan stopt het afspelen.
  async speel(ev) { const nr = this.nr; for (const e of ev) { if (nr !== this.nr) return; await this.een(e); if (nr === this.nr) this.bij(e, this.z); } if (nr === this.nr) this.ververs(); }

  stop() { this.nr++; }

  // Er komt een venster met nieuws, maar de speler leest nog iets. Dan wacht het venster. De melding zegt al wat er gebeurd is
  // en wat er straks komt: `zin` eindigt met bijvoorbeeld 'De uitslag komt'. Geeft false als het spel intussen stopte.
  async naLezen(zin) {
    const { nr, s } = this;
    if (s.leest()) { s.meld(`${zin} als je klaar bent met lezen.`); await s.uitgelezen(); if (nr === this.nr) s.meldWeg(); }
    return nr === this.nr;
  }

  async een(e) {
    const { z, w, s, g, R, nr } = this;
    const K = w.klok;
    const mij = e.p === this.kijker;
    const hier = e.p === this.bord;
    const zin = vertel(R, z, schermAf(e, this.alleen ? this.kijker : null), this.wie);
    if (zin && !['betaal'].includes(e.e)) this.log.push({ p: e.p ?? null, tekst: zin, open: vertel(R, z, schermAf(e, null), (p) => z.sp[p].naam), soort: e.e, ronde: e.e === 'ronde' ? e.ronde : z.ronde });
    const bericht = () => { if (zin) s.bericht(this.log.at(-1), { k: e.c >= 0 ? R.kaarten[e.c] : null, lukt: e.e === 'toets' ? e.lukt : null }); };
    if (zin && e.p !== undefined && e.e !== 'betaal' && !BLIJFT.has(e.e) && !(mij && STIL_VOOR_MIJ.has(e.e))) s.meld(zin, { p: e.p });
    if (e.c >= 0) warmPortret(R.kaarten[e.c]);
    const pas = () => { pasToe(z, e); this.ververs(); };
    const bij = (e.bij && e.bij[0] === e.p) ? e.bij : null;

    switch (e.e) {
      case 'ronde':
        pas();
        g.speel('ronde');
        s.meldWeg();
        s.toonRonde(e.ronde, RONDENAAM[e.ronde], `${this.wie(e.start)} speelt eerst`, this.snel);
        await w.sfeer(e.ronde, this.snel !== Infinity);
        break;
      case 'beurt':
        pas();
        if (mij) s.meldWeg();
        // Het beeld blijft staan waar de speler kijkt, tot het zijn beurt is. Spelen er enkel computers, dan heeft niemand een
        // eigen bord en volgt het beeld het spel.
        if (mij || this.volg || this.spelers.every((x) => x.soort === 'computer')) await this.toonBord(e.p);
        if (mij) g.speel('beurt');
        break;
      case 'eindeBeurt': pas(); if (hier) await w.pion.weg(); break;
      case 'actie':
        pas();
        g.speel('klik');
        if (hier) await w.pion.start(this.spelers[e.p].kleur, e.r, e.len);
        if (!mij) await K.wacht(420);
        break;
      case 'stelAan': pas(); if (!mij) await K.wacht(500); break;
      case 'betaal': {
        const naar = hier ? null : s.midden(s.chip(e.p));
        const stuks = e.x.flatMap((n, t) => Array.from({ length: n }, () => t));
        // Tikte de speler de ideeën zelf aan, dan liggen ze al in de vakjes van de kost.
        const van = stuks.map((t) => (mij && s.uitVakje(t)) || s.midden(s.ideePlek(e.p, t)));
        pas();
        const doel = naar || [innerWidth * 0.42, innerHeight * 0.5];
        await Promise.all(stuks.map((t, j) => this.vlieg(munt(t, { stil: true }), van[j], doel, 380 + j * 60)));
        break;
      }
      case 'plaats':
        pas();
        g.speel('plaats');
        await w.bord.toon(z.sp[this.bord].rijen);
        break;
      case 'idee': {
        let van;
        if (e.van === 'bib') { const j = z.bib.indexOf(e.z); van = this.mid(w.vakSteen(Math.max(0, j))); g.speel('steen'); } else van = bij ? this.slot(e.p, bij[1], bij[2]) : this.mid(w.vakSteen(2));
        pasToe(z, e);
        // De andere stenen schuiven naar het midden. De knoppen gaan mee.
        if (e.van === 'bib') { w.bieb.toonStenen(z.bib); s.plaats(); }
        w.vuil = true; s.toonTafel();
        await Promise.all(Array.from({ length: e.n }, (_, j) => this.vlieg(munt(e.t, { stil: true }), van, s.midden(s.ideePlek(e.p, e.t)), 460 + j * 90)));
        g.speel('idee', e.t);
        this.ververs();
        break;
      }
      case 'ideeWeg': {
        const van = s.midden(s.ideePlek(e.p, e.t));
        pas();
        await this.vlieg(munt(e.t, { stil: true }), van, bij ? this.slot(e.p, bij[1], bij[2]) : this.mid(w.vakSteen(2)), 360);
        break;
      }
      case 'boek': case 'boekWeg': case 'bewaar': case 'verplaats':
        if (e.e === 'bewaar' && e.van === 'eigen') { const van = s.midden(s.ideePlek(e.p, e.t)); pas(); await this.vlieg(munt(e.t, { stil: true }), van, this.slot(e.p, e.r, e.i), 380); } else pas();
        if (e.e === 'verplaats') g.speel('plaats'); else if (e.e === 'bewaar') g.speel('idee', e.t); else g.speel('boek');
        if (hier) await w.bord.toon(z.sp[this.bord].rijen); else await K.wacht(300);
        break;
      case 'citeer': {
        const van = e.van === 'hand' ? s.midden(s.handPlek(e.p)) : this.mid(w.vakOpen(3));
        const weg = this.vlieg(this.kaartje(e.c), van, this.slot(e.p, e.r, e.i), 440);
        pas();
        g.speel('citeer');
        await weg; if (nr !== this.nr) break;
        bericht();
        if (hier) await w.bord.toon(z.sp[this.bord].rijen);
        break;
      }
      case 'trek': {
        const van = e.van < 4 ? this.mid(w.vakOpen(e.van)) : [innerWidth / 2, innerHeight * 0.4];
        pasToe(z, e);
        if (e.van < 3 && !mij) s.kaartWeg(e.c, `${this.wie(e.p)} nam deze kaart.`, e.p);
        if (e.van < 3) w.bieb.open[e.van].m.visible = false;
        w.vuil = true;
        if (e.van < 3) w.bieb.open[e.van].c = -1;
        s.toonTafel(); g.speel('kaart');
        await this.vlieg(this.kaartje(e.van < 3 || mij ? e.c : -1), van, s.midden(s.handPlek(e.p)), 460);
        this.ververs();
        break;
      }
      case 'verdeelKaart':
        pas(); g.speel('kaart');
        if (e.van < 3 && !mij) s.kaartWeg(e.c, `${this.wie(e.p)} nam deze kaart.`, e.p);
        if (e.van < 3) { w.bieb.open[e.van].m.visible = false; w.bieb.open[e.van].c = -1; w.vuil = true; }
        await K.wacht(200);
        break;
      case 'weg': {
        const van = s.midden(s.handPlek(e.p));
        pas(); g.speel('kaart');
        await this.vlieg(this.kaartje(mij ? e.c : -1), van, [van[0], innerHeight + 120], 320);
        break;
      }
      case 'bibliotheek': pas(); g.speel('rol'); await w.bieb.rol(z.bib); w.vuil = true; s.plaats(); break;
      case 'herrol': pas(); if (!mij) await K.wacht(400); break;
      case 'open': case 'openNieuw':
        if (e.e === 'openNieuw') for (const c of z.open) s.kaartWeg(c, 'Deze kaart ligt niet meer open.');
        pas(); g.speel('kaart'); await w.bieb.toonOpen(z.open); w.vuil = true;
        break;
      case 'kracht': {
        pas();
        const kr = R.kaarten[e.c].kracht;
        const opKaart = krachtOpKaart(kr, korteNaam(R.kaarten[e.c])); // dezelfde woorden als op de grote kaart
        s.meldKracht(R.kaarten[e.c], kr, opKaart.naam ? `${opKaart.naam}: ${opKaart.tekst}` : opKaart.tekst, e.p, this.wie(e.p));
        g.speel('kracht');
        if (hier) { if (e.kl === 'bruin') await w.pion.naar(e.r, e.i); await w.bord.klop(e.r, e.i); } else await K.wacht(700);
        if (!mij) await K.wacht(500);
        break;
      }
      case 'toets':
        pas(); g.speel('kaart');
        if (mij) s.toonToets(R.kaarten[e.c], e.lukt);
        await K.wacht(mij ? 900 : 450); // de kaart draait om
        if (nr !== this.nr) break;
        if (mij) s.sluitBlad();
        g.speel(e.lukt ? 'lukt' : 'nee'); bericht();
        break;
      case 'worp': pas(); g.speel('rol'); await K.wacht(600); if (nr === this.nr) { g.speel(e.lukt ? 'lukt' : 'nee'); bericht(); } break;
      case 'schud': pas(); s.meld(zin, { duur: 1800 }); break;
      case 'verdeel': pas(); await K.wacht(500); break;
      case 'doel':
        pas(); g.speel('doel'); s.meldWeg();
        if (this.bijDoel) await this.bijDoel(e, z, zin);
        break;
      case 'einde': pas(); s.meldWeg(); g.speel('einde'); break;
      default: pas(); break;
    }
  }

  kaartje(c) {
    const k = c >= 0 ? this.R.kaarten[c] : null;
    if (!k) return el('div.mini.dicht', {}, prent('rug') || ico('tempel'));
    return el('div.mini', { stijl: { '--tk': `var(--t${'CEDNX'[k.trad]})` } }, el('div.beeld', {}, portret(k)), el('b', korteNaam(k).length > 10 ? { stijl: { fontSize: '.66rem' } } : {}, korteNaam(k)));
  }
}
