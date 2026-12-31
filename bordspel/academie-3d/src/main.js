// De Academie: startpunt. Verbindt de tafel (spel), de regie (beweging), het scherm en de 3D-wereld.
import './ui/stijl.css';
import { maakAcademie } from './data/set.js';
import { metTeksten } from './data/teksten.js';
import { korteNaam, metNamen } from './data/namen.js';
import { RONDENAAM, voorbij } from './data/tekst.js';
import { Tafel } from './spel/tafel.js';
import { Regie } from './spel/regie.js';
import { pasToe, schermAf, zichtVan } from './spel/zicht.js';
import { Gast, Gastheer, foutzin, kanOnline } from './net/online.js';
import { KWALITEIT, Wereld } from './scene/wereld.js';
import { Geluid } from './audio/geluid.js';
import { kanVoorlezen, leesVoor } from './audio/stem.js';
import { plaatsSprite } from './ui/iconen.js';
import { laadBeelden } from './ui/beelden.js';
import { tekenPortret } from './ui/portret.js';
import { Scherm, rem } from './ui/scherm.js';
import { tipstrook } from './ui/tip.js';
import { opzetvenster } from './ui/opzet.js';
import { rondleiding, uitleglijst } from './ui/rondleiding.js';
import { startInfo } from './ui/info.js';
import { onlinevenster, wachtenOp, wachtkamer } from './ui/lobby.js';
import { alleenvenster } from './ui/alleenvenster.js';
import { eindzin, isAlleen, standVan, telUitslag } from './spel/alleen.js';
import { rijTekst } from './spel/vragen.js';
import { leertafel, lesBij, naRonde1, startkeuze, vasteOptie, vasteStap, vosZin } from './spel/leerspel.js';
import { Raad, uitlegger } from './spel/raad.js';
import { EINDETIP, RONDETIP, STARTTIP, WELKOM } from './data/leerspel.js';
import { LES } from './data/uitleg.js';
import { proef } from './data/kaartproef.js';
import { winnaars } from './engine/motor.js';
import { AVATARS, bordMislukt, denkervenster, doelvenster, doorgeven, einde, gids, hoofdmenu, instellingen, logboek, nieuwspel, over, regels, venster } from './ui/vensters.js';
import { laadStijl } from './scene/borden.js';
import { BORDNAAM, STANDAARDBORD } from './scene/bordstijlen.js';
import { $, $$, bewaard, el, gewoneMaat, ico, leeg, opSite } from './ui/basis.js';

const BASIS = maakAcademie();
const R = metTeksten(BASIS);
const TEMPO = { rustig: 0.65, gewoon: 1, vlot: 1.9, meteen: Infinity };
const STANDAARD = { tempo: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'meteen' : 'gewoon', geluid: 0.6, tekst: 1, kwaliteit: 'midden', meekijken: false, bevestig: true };

const voorlezer = () => (kanVoorlezen() ? leesVoor : null); // zonder Nederlandse stem komt er geen knop Lees voor

// Vensters waarin de speler iets leest. Die blijven open als de verbinding even weg was.
const LEESVENSTER = '.denkervenster, .logvenster, .boekvenster';

class App {
  constructor(stijl = null) {
    this.stijl = stijl; // het geschilderde bord, of null voor effen kleuren
    this.I = leesInstellingen();
    this.geluid = new Geluid(this.I.geluid);
    this.sein = 0; // verhoogt telkens als een lopend spel stopt
    this.net = null; // de Gastheer als dit toestel een online spel leidt
    this.gast = null; // de Gast als dit toestel meespeelt
    this.netBel = [];
    this.lagen = $('#lagen');
    this.maakWereld();
    this.pasIn();
    addEventListener('resize', () => this.maat());
    // In een verborgen tabblad tekent de browser niet. Speel dan zonder beweging verder, anders staat een online spel stil.
    document.addEventListener('visibilitychange', () => {
      this.regie.tempo(document.hidden ? Infinity : TEMPO[this.I.tempo]);
      if (document.hidden) { this.wereld.klok.klaar(); for (const e of $$('.vlieger')) for (const x of e.getAnimations()) x.finish(); }
    });
    addEventListener('pointerdown', () => this.geluid.wek(), true);
    addEventListener('keydown', () => this.geluid.wek(), true);
  }

  maakWereld() {
    let doek = $('#wereld');
    if (this.wereld) { this.scherm.weg(); this.wereld.loopt = false; this.wereld.maler.dispose(); const n = doek.cloneNode(); doek.replaceWith(n); doek = n; }
    this.beeldkwaliteit = this.I.kwaliteit;
    this.wereld = new Wereld(doek, { R, kwaliteit: this.I.kwaliteit, stijl: this.stijl, metNamen: this.inMenu, beeld: (c, k, x, y, b, h) => tekenPortret(c, k, x, y, b, h, () => this.wereld.ververs(k)) });
    this.scherm = new Scherm(this.lagen, { R, wereld: this.wereld, doe: this.doen() });
    this.regie = new Regie({ R, wereld: this.wereld, scherm: this.scherm, geluid: this.geluid, bijDoel: (e, z, zin) => this.toonUitslag(e, z, zin), bij: (e, z) => this.leerBij(e, z) });
    this.wereld.begin();
  }

  // Wat de knoppen op het scherm doen.
  doen() {
    return {
      menu: () => this.instellen(),
      logboek: () => { this.scherm.gelezen(); logboek(this.regie.log, this.T.spelers); },
      uitleg: (deel) => this.uitleg(deel),
      doel: (r) => doelvenster(R, this.regie.z, r, this.T.spelers, this.regie.wie),
      bekijk: (p) => this.bekijk(p),
      geluid: (n, x) => this.geluid.speel(n, x),
      denker: (c, slot = null) => denkervenster(R, c, { slot, werken: this.scherm.werken() }),
      tips: () => { if (this.T?.leer) this.zetTips(!this.T.leer.tips); },
    };
  }

  // --- leerspel ---
  // T.leer onthoudt hoe ver de speler is: zie spel/leerspel.js. Ronde 1 ligt vast. Daarna geeft de raadgever bij elke keuze een tip.
  async leerspel() {
    if (!await this.magWeg()) return;
    if (!await venster('Leerspel', WELKOM.map((x) => el('p', {}, x)), { klas: 'klein', knoppen: [['Terug', null], ['Begin', 1, true]] })) return;
    this.verlaatMenu(); await this.speel(leertafel(R));
  }

  // De tip, de knop voor de tips en de ruimte ervoor op een gsm horen enkel bij het leerspel.
  zonderLeer() { this.leertip = null; this.leerkeuze = null; this.scherm.tipKnop.hidden = true; this.scherm.metTips = false; this.scherm.toonTip(null); }

  // Toont de tip van nu. Uitleg over iets wat net voor het eerst gebeurde, gaat voor en blijft staan tot de speler verder klikt.
  toonLeer() {
    const L = this.T?.leer; if (!L) { this.scherm.toonTip(null); return; }
    const lees = voorlezer(); const vast = this.T.s.ronde === 0; const { tipKnop } = this.scherm;
    tipKnop.hidden = vast || this.T.s.fase === 'einde'; tipKnop.setAttribute('aria-pressed', L.tips); const breed = L.tips || vast;
    if (this.scherm.metTips !== breed) { this.scherm.metTips = breed; this.maat(); }
    const uitleg = L.tips ? L.wacht[0] : null; const uit = vast ? null : () => this.zetTips(false);
    if (uitleg !== undefined && uitleg !== null) {
      const x = Array.isArray(uitleg) ? RONDETIP[uitleg[0]]?.[uitleg[1]] : LES[uitleg.les]; if (!x) { L.wacht.shift(); this.toonLeer(); return; }
      const net = uitleg.les ? `Net gebeurd bij ${uitleg.p === this.regie.kijker ? 'jou' : this.T.spelers[uitleg.p].naam}, met ${korteNaam(R.kaarten[uitleg.c])}.` : null;
      this.scherm.toonTip({ ...metNamen(R, x), uitleg: true, net }, { lees, uit, verder: () => { L.wacht.shift(); this.bewaarLeer(); this.toonLeer(); } });
    } else this.scherm.toonTip(breed && this.leertip ? metNamen(R, this.leertip) : null, { lees, uit: this.leertip?.speler === undefined ? uit : null });
  }

  zetTips(aan) { const L = this.T.leer; L.tips = aan; for (const e of $$('.blad .tipstrook, .gd .tipstrook')) e.hidden = !aan; if (!aan) L.wacht = []; if (aan && this.leerkeuze) this.leertip = this.leerkeuze(); this.toonLeer(); this.bewaarLeer(); }

  bewaarLeer() { const x = bewaard.lees('spel'); if (x?.leer) { x.leer = this.T.leer; bewaard.zet('spel', x); } }

  // De regie toonde net gebeurtenis e. Werkt er iets voor het eerst, dan komt daar uitleg over.
  leerBij(e, z) {
    const L = this.T?.leer; if (!L || !L.tips || z.ronde === 0) return;
    const k = lesBij(R, z, e); if (!k || L.gezien.includes(k.les)) return;
    L.gezien.push(k.les); L.wacht.push(k); this.toonLeer();
  }

  // Ronde 1 van het leerspel: wat Vos deed, blijft staan tot de speler op Verder klikt.
  async leerPauze(p) {
    const tip = { speler: p, kop: `${this.T.spelers[p].naam} was aan de beurt`, tekst: vosZin(this.T), moet: true };
    await new Promise((ja) => { this.scherm.toonTip(metNamen(R, tip), { lees: voorlezer(), verder: ja }); });
    this.leertip = null; this.scherm.toonTip(null);
  }

  // De keuze van de speler in het leerspel. Geeft wat het scherm moet weten: welke keuze de tip aanraadt, en of enkel die kan.
  leervraag(d, vast) {
    const { T } = this; const L = T.leer;
    if (vast) { const raad = vasteOptie(R, T.s, vast); this.leerkeuze = null; this.leertip = vast.tip; this.toonLeer(); return raad < 0 ? {} : { raad, enkel: true, doe: vast.doe.map((x) => metNamen(R, x)) }; }
    if (L.ronde < T.s.ronde) { L.ronde = T.s.ronde; if (T.s.ronde === 1) naRonde1(L); if (L.tips) L.wacht.unshift(...RONDETIP[T.s.ronde].map((_, i) => [T.s.ronde, i])); }
    this.raadgever ??= new Raad(R); let raad = null;
    this.leerkeuze = () => { const x = this.raadgever.geef(T.s); raad = x.i; return { wie: uitlegger(R, L, T.s, x.soort, x.over), kop: x.kop, tekst: x.tekst }; };
    this.leertip = this.leerkeuze(); this.toonLeer();
    return { raad, tip: L.tips ? tipstrook(R, this.leertip) : null };
  }

  // Uitleg vragen. Zonder onderdeel komt eerst de lijst om uit te kiezen. Dan licht enkel dat onderdeel op en speel je verder.
  async uitleg(deel = null) {
    const { sein } = this; this.wereld.heelBeeld(); this.scherm.verbergGroot();
    let k = deel ?? await uitleglijst(R);
    while (k && sein === this.sein) {
      if (k === 'alles') { await rondleiding(this.lagen, { R, lees: voorlezer(), volgers: this.wereld.volgers }); break; }
      const r = /^rij([012])$/.exec(k)?.[1]; const { z, kijker, bord } = this.regie;
      const nu = r === undefined || bord !== kijker ? '' : `Kies je deze rij, dan ${rijTekst(z.sp[kijker].rijen[r].length, +r).replace(' ', ' je nu ')}.`;
      k = await rondleiding(this.lagen, { R, lees: voorlezer(), enkel: k, nu, volgers: this.wereld.volgers }) === 'lijst' && sein === this.sein ? await uitleglijst(R) : null;
    }
    if (sein === this.sein) this.scherm.naUitleg();
  }

  // De uitslag van een ronde. Wie nog iets leest, leest eerst verder.
  async toonUitslag(e, z, zin) {
    const { sein, scherm } = this;
    const toon = () => doelvenster(R, z, e.ronde, this.T.spelers, this.regie.wie, { uitslag: true, extra: this.T.leer && e.ronde === 0 ? tipstrook(R, metNamen(R, EINDETIP)) : null });
    // Leid je een online spel, dan speelt dit toestel voor iedereen. Het wacht dus niet tot jij klaar bent met lezen of de
    // uitslag gezien hebt. Na de laatste ronde wacht er niemand meer.
    if (this.net && e.ronde < 3) { if (scherm.leest()) scherm.uitgelezen().then(() => { if (sein === this.sein) toon(); }); else toon(); return; }
    if (await this.regie.naLezen(`${voorbij(e.ronde)}. ${zin} Het spel gaat verder`)) await toon();
  }

  pasIn() {
    this.regie.tempo(TEMPO[this.I.tempo]);
    this.regie.volg = this.I.meekijken;
    this.geluid.zet(this.I.geluid);
    document.documentElement.style.setProperty('--tekst', this.I.tekst);
  }

  maat() {
    const r = rem();
    const m = this.inMenu ? { l: Math.min(30 * r, innerWidth * 0.42), r: 0, t: 0, b: 0 } : this.scherm.marge();
    this.wereld.zetKader(this.inMenu ? 'menu' : 'alles');
    this.wereld.maat(innerWidth, innerHeight, m);
  }

  // Toont een ander bord, ook tijdens een spel. Geeft 'ja' als het er staat, 'nee' als de tekening niet op te halen was, en 'later'
  // als de speler intussen al een ander bord koos.
  async kiesBord(nr) {
    const keer = this.bordkeer = (this.bordkeer ?? 0) + 1;
    const stijl = await laadStijl(nr).catch(() => undefined);
    if (keer !== this.bordkeer) return 'later';
    if (stijl === undefined) return 'nee';
    this.zetBord(stijl);
    return 'ja';
  }
  zetBord(stijl) {
    this.stijl = stijl; this.wereld.zetStijl(stijl); this.scherm.plaats();
    document.dispatchEvent(new CustomEvent('bord', { detail: stijl?.nr ?? 0 })); // het venster Instellingen toont wat er staat
  }

  async instellen() {
    let open = true;
    const wijzig = async (k, v) => {
      if (k === 'bord') {
        const uitslag = await this.kiesBord(v);
        if (uitslag === 'nee' && !open) bordMislukt(BORDNAAM[v]);
        if (uitslag !== 'ja') return uitslag;
        // Een bord in het adres geldt niet meer als de speler zelf kiest.
        const u = new URL(location.href); if (u.searchParams.has('bord')) { u.searchParams.delete('bord'); try { history.replaceState(null, '', u); } catch { /* in een bestand op je computer kan dat niet */ } }
      }
      this.I[k] = v; bewaard.zet('instellingen', this.I); this.pasIn();
      if (k === 'geluid') { this.geluid.wek(); this.geluid.speel('idee', 2); }
      return 'ja';
    };
    const x = await instellingen({ ...this.I, bord: this.stijl?.nr ?? 0 }, wijzig, { inSpel: !this.inMenu, uit: this.regie.z?.fase === 'einde', online: this.net ? { code: this.net.code, maker: true } : this.gast ? { code: this.gast.code } : null });
    open = false;
    if (x === 'menu') this.menu();
    if (x === 'regels') regels();
  }

  // Het bewaarde spel, als het nog loopt en bij deze versie past.
  lopend() { const x = bewaard.lees('spel'); const T = Tafel.uitBewaard(R, x); if (T && x.leer) T.leer = x.leer; return T && T.s.fase === 'spel' ? T : null; }

  // Er kan maar een spel bewaard zijn. Vraag het voor een nieuw spel het oude vervangt.
  async magWeg() {
    return !this.lopend() || !!await venster('Een nieuw spel beginnen?', el('p', {}, 'Je hebt nog een spel lopen. Begin je een nieuw spel, dan is het oude weg.'), { klas: 'klein', knoppen: [['Terug', null], ['Nieuw spel', 1, true]] });
  }

  // --- startscherm ---
  menu() {
    this.sein++;
    if (this.net) { this.net.sluit(); this.net = null; }
    if (this.gast) { this.gast.sluit(); this.gast = null; }
    this.sluitVensters();
    this.scherm.wis(); this.scherm.verbergGroot(); this.scherm.meldWeg(); this.zonderLeer(); this.scherm.berichtenBij([]); this.regie.stop();
    this.inMenu = true;
    document.body.classList.add('in-menu');
    if (this.beeldkwaliteit !== this.I.kwaliteit) { this.maakWereld(); this.pasIn(); }
    this.toonbord(); this.wereld.namen(true);
    const oud = this.lopend();
    const tekst = oud ? `${oud.leer ? 'Leerspel, ' : ''}${RONDENAAM[oud.s.ronde]}${oud.leer ? '' : `, ${oud.spelers.map((x) => x.naam).join(', ')}`}` : null;
    $('.start')?.remove();
    document.body.append(hoofdmenu({ bewaard: tekst, kies: (w) => this.kies(w) }));
    this.maat();
  }

  // Een academie met bekende denkers als decor van het startscherm. De getallen zijn de nummers uit denkers.js.
  toonbord() {
    const id = (n) => R.kaarten.findIndex((k) => k.id === n);
    const vak = (n, e = 0, b = 0, g = 0) => ({ c: id(n), e: Math.min(e, R.kaarten[id(n)]?.cap ?? 0), b, g: Array(g).fill(0), u: 0 });
    this.wereld.bord.toon([
      [vak(17, 1), vak(22, 2, 2), vak(97, 1)], // Hypatia, Averroes, Confucius
      [vak(61, 3), vak(54, 2, 0, 2), vak(45, 1), vak(94, 2)], // De Beauvoir, Nietzsche, Wollstonecraft, Fanon
      [vak(6, 0, 0, 1), vak(63, 2)], // Socrates, Arendt
    ].map((r) => r.filter((x) => x.c >= 0)), { beweeg: false });
    this.wereld.bieb.toonStenen([0, 3, 1, 5, 2]);
    this.wereld.bieb.toonOpen([id(7), id(33), id(43)], { beweeg: false }); // Plato, Spinoza, Kant
    this.wereld.pion.groep.visible = false;
    this.wereld.sfeer(0, false);
    this.wereld.vuil = true;
  }

  async kies(w) {
    switch (w) {
      case 'verder': {
        const T = this.lopend(); const net = bewaard.lees('spel')?.net;
        if (T && net) this.hervatOnline(T, net); else if (T) this.speel(T);
        break;
      }
      case 'online': this.online(); break;
      case 'leerspel': this.leerspel(); break;
      case 'alleen': { const x = await alleenvenster(); if (x === 'rondleiding') this.kies(x); else if (x) this.nieuw(x); break; }
      case 'nieuw': { const x = await nieuwspel(bewaard.lees('spelers')); if (x) { bewaard.zet('spelers', x); this.nieuw(x); } break; }
      case 'rondleiding': this.nieuw([{ naam: 'Speler', soort: 'mens', avatar: 'uil', kleur: 0 }, { naam: 'Vos', soort: 'computer', niveau: 'student', avatar: 'vos', kleur: 1 }], { rond: true }); break;
      case 'gids': gids(R); break;
      case 'regels': regels(); break;
      case 'instellingen': this.instellen(); break;
      case 'over': over(R); break;
      default: break;
    }
  }

  // --- een spel ---
  verlaatMenu() {
    this.inMenu = false; this.wereld.namen(false); gewoneMaat();
    document.body.classList.remove('in-menu');
    $('.start')?.remove();
    if (this.beeldkwaliteit !== this.I.kwaliteit) { this.maakWereld(); this.pasIn(); }
    this.maat();
  }

  async nieuw(spelers, { seed = (Math.random() * 2 ** 32) >>> 0, rond = false } = {}) {
    if (this.inMenu && !await this.magWeg()) return;
    this.verlaatMenu();
    const T = new Tafel(R, { spelers, seed });
    await this.speel(T, { rond });
  }

  async speel(T, { rond = false, net = null } = {}) {
    if (this.gast) { this.gast.sluit(); this.gast = null; }
    if (this.inMenu) this.verlaatMenu();
    const sein = ++this.sein;
    this.T = T; this.net = net; this.stapnr = 0; this.wachtKlaar = null; this.eindzin = null;
    this.zonderLeer(); this.scherm.metTips = !!T.leer; this.maat(); this.toonLeer();
    const mensen = T.spelers.map((x, p) => (x.soort === 'mens' ? p : -1)).filter((p) => p >= 0);
    this.mensen = mensen;
    // Wie eerst kijkt: wie aan zet is, of anders de mens die daarna aan de beurt komt.
    const zet = T.dec ? T.dec.p : 0;
    const kijker = T.spelers.map((_, i) => (zet + i) % T.spelers.length).find((p) => mensen.includes(p)) ?? 0;
    this.regie.log = T.log || []; this.scherm.berichtenBij(this.regie.log); // berichten van een vorig spel gaan weg
    this.wereld.sfeer(T.s.ronde, false);
    // Samen aan dit scherm: eerst doorgeven, dan pas de hand tonen.
    if (mensen.length > 1 && T.s.fase === 'spel') { await this.geefDoor(kijker); if (sein !== this.sein) return; }
    this.toonStand(kijker);
    if (net) for (const z of net.zetels) this.stuurStand(z);
    if (T.s.fase === 'opzet') await this.opzet(sein, rond);
    if (sein !== this.sein) return;
    if (rond) this.rondStraks(sein);
    await this.lus(sein);
  }

  // Het scherm gaat naar speler p. Die is aan de beurt, komt straks aan de beurt of kiest iets in de beurt van een ander.
  // Wat de vorige speler nog open had staan, gaat dicht.
  geefDoor(p) {
    const { dec, s } = this.T;
    this.sluitVensters(); this.scherm.verbergGroot();
    return doorgeven(this.T.spelers[p], dec.p !== p ? 'is straks aan de beurt' : s.aan !== p ? 'mag nu iets kiezen' : 'is aan de beurt');
  }

  // De rondleiding begint zodra de eerste vraag er staat. Zo komt ook de vraagbalk aan bod.
  async rondStraks(sein) {
    while (sein === this.sein && !this.scherm.kies) await new Promise((ja) => { setTimeout(ja, 120); });
    if (sein === this.sein) await rondleiding(this.lagen, { R, lees: voorlezer() });
  }

  toonStand(kijker = this.regie.kijker, bord = kijker) {
    this.regie.zet(zichtVan(this.T.s, kijker), { kijker, spelers: this.T.spelers, alleen: this.mensen.length === 1, bord });
  }

  async opzet(sein, rond = false) {
    const T = this.T;
    const stappen = [];
    for (let p = 0; p < T.spelers.length; p++) {
      if (T.s.sp[p].opzet?.klaar) continue;
      if (T.spelers[p].soort === 'computer') { stappen.push(T.leer ? T.opzet(p, startkeuze(R, p)) : T.opzetComputer(p)); continue; }
      if (T.spelers[p].soort === 'ver') continue;
      if (this.mensen.length > 1) await doorgeven(T.spelers[p]);
      this.toonStand(p);
      const keuze = await opzetvenster(R, T.s.sp[p].opzet, { naam: T.spelers[p].naam, doelen: T.s.doelen, alleen: this.mensen.length <= 1, rond, leer: T.leer ? { tip: metNamen(R, STARTTIP), keuze: startkeuze(R, p) } : null });
      if (sein !== this.sein) return;
      stappen.push(T.opzet(p, keuze));
    }
    // Online: wie elders speelt, kiest op eigen toestel.
    for (let p = 0; p < T.spelers.length; p++) {
      while (T.spelers[p].soort !== 'mens' && !T.s.sp[p].opzet?.klaar && T.s.fase === 'opzet') {
        const a = T.spelers[p].soort === 'ver' ? await this.antwoordVan(p, ['opzet'], sein) : null;
        if (sein !== this.sein) return;
        if (T.spelers[p].soort === 'computer') { stappen.push(T.opzetComputer(p)); break; }
        try { stappen.push(T.opzet(p, opzetUit(a.keuze))); } catch { this.stuurStand(this.net.zetel(p)); }
      }
    }
    this.scherm.meldWeg();
    // De laatste opzet start ronde 1. Toon eerst de stand van net ervoor.
    const z = zichtVan(T.s, this.regie.kijker);
    const ev = stappen.at(-1).ev;
    this.zend(ev.filter((e) => ['ronde', 'beurt'].includes(e.e)));
    z.fase = 'spel'; z.ronde = 0; z.bib = z.bib.slice();
    this.regie.zet(z, { spelers: T.spelers, alleen: this.mensen.length === 1 });
    this.bewaar();
    await this.regie.speel(ev.filter((e) => ['ronde', 'beurt'].includes(e.e)));
    this.toonStand(this.regie.kijker, this.regie.bord);
  }

  bewaar() { this.T.log = this.regie.log; const x = this.T.bewaar(); x.log = this.regie.log.slice(-400); if (this.net) x.net = this.net.bewaar(); if (this.T.leer) x.leer = this.T.leer; bewaard.zet('spel', x); }

  async lus(sein) {
    const T = this.T;
    while (sein === this.sein && T.s.fase === 'spel') {
      const d = T.dec; const p = d.p; const sp = T.spelers[p];
      let stap; const vast = vasteStap(T); // in ronde 1 van het leerspel ligt elke keuze vast, ook die van Vos
      if (sp.soort === 'computer') {
        await new Promise((ja) => { setTimeout(ja, 0); });
        const x = vast ? vasteOptie(R, T.s, vast) : -1; const { i, extra } = x >= 0 ? { i: x, extra: null } : T.denk(p);
        if (T.leer && d.k === 'hoofd') { this.leerkeuze = null; this.leertip = vast ? { speler: p, kop: `${sp.naam} is aan de beurt`, tekst: vast.zin } : null; this.toonLeer(); }
        stap = T.doe(i, extra);
        T.sluitAf();
      } else if (sp.soort === 'ver') {
        const a = await this.antwoordVan(p, ['doe', 'terug'], sein);
        if (sein !== this.sein) return;
        if (!a) continue; // de computer neemt over
        if (a.t === 'terug') { const x = T.terug(); if (x) this.herstel(x); else this.stuurStand(this.net.zetel(p)); continue; }
        if (!Number.isInteger(a.i) || a.i < 0 || a.i >= d.opt.length) { this.stuurStand(this.net.zetel(p)); continue; }
        stap = T.doe(a.i, null, this.regie.log.length);
      } else {
        if (this.regie.kijker !== p) { await this.geefDoor(p); if (sein !== this.sein) return; this.scherm.meldWeg(); this.toonStand(p); } else { await this.eigenBord(d); if (sein !== this.sein) return; }
        const a = await this.scherm.vraag(d, { terug: !vast && T.kanTerug(p), ...(T.leer ? this.leervraag(d, vast) : {}) });
        if (sein !== this.sein) return;
        this.geluid.speel('klik'); this.leerkeuze = null; // de raad hoorde bij deze keuze
        if (a.terug) { this.herstel(T.terug()); continue; }
        stap = T.doe(a.i, null, this.regie.log.length);
        if (T.leer && stap.klaar) { this.leertip = null; this.toonLeer(); }
      }
      if (vast) T.leer.stap++;
      if (stap.klaar && (sp.soort === 'ver' || (sp.soort === 'mens' && this.I.bevestig)) && (vast || T.kanTerug(p))) {
        // Toon de eigen zet, maar wacht met de volgende speler tot de beurt bevestigd is.
        const j = stap.ev.findIndex((e) => e.e === 'eindeBeurt');
        this.zend(stap.ev.slice(0, j + 1), sp.soort === 'ver' ? p : -1);
        await this.regie.speel(stap.ev.slice(0, j + 1));
        if (sein !== this.sein) return;
        let x = 1;
        if (sp.soort === 'mens') x = await this.vraagKlaar(!vast);
        else { const a = await this.antwoordVan(p, ['klaar'], sein); if (a) x = a.ja; }
        if (sein !== this.sein) return;
        this.wachtKlaar = null;
        if (!x) { this.herstel(T.terug(true)); continue; }
        T.sluitAf();
        this.zend(stap.ev.slice(j + 1));
        await this.regie.speel(stap.ev.slice(j + 1));
      } else if (vast && stap.klaar && sp.soort === 'computer') {
        const j = stap.ev.findIndex((e) => e.e === 'eindeBeurt');
        await this.regie.speel(stap.ev.slice(0, j + 1)); if (sein !== this.sein) return;
        await this.leerPauze(p); if (sein !== this.sein) return;
        await this.regie.speel(stap.ev.slice(j + 1));
      } else {
        this.zend(stap.ev);
        await this.regie.speel(stap.ev);
        if (stap.klaar) T.sluitAf();
      }
      if (sein !== this.sein) return;
      this.bewaar();
    }
    if (sein === this.sein) await this.slot();
  }

  // Wie naar het bord van een ander kijkt, blijft daar tot het zijn beurt is. Moet hij voordien iets aanklikken op zijn eigen
  // bord, dan gaat het beeld daarheen.
  async eigenBord(d) { const { kijker, z } = this.regie; if (z.aan === kijker || !this.scherm.kanVanHier(d)) await this.regie.toonBord(kijker); }

  // Koos de speler iets terwijl een ander aan de beurt is, dan gaat het enkel om die keuze. overdoen: niet in ronde 1 van het leerspel.
  vraagKlaar(overdoen = true) {
    const [kop, wat] = this.regie.z.aan === this.regie.kijker ? ['Beurt klaar?', 'beurt'] : ['Klaar met kiezen?', 'keuze'];
    const klaar = overdoen ? this.scherm.bevestig(kop, `Je kan je ${wat} nog overdoen.`, [['Klaar', 1], ['Overdoen', 0, 'terug']]) : this.scherm.bevestig(kop, 'Kijk wat er op je bord veranderd is. Daarna speelt Vos.', [['Klaar', 1]]);
    this.scherm.roep();
    return klaar;
  }

  // Een zet is teruggenomen: logboek inkorten en overal de vorige stand tonen.
  herstel(x) {
    this.scherm.meldWeg(); // de melding gaat misschien nog over die zet
    this.regie.log.length = Math.min(this.regie.log.length, x.log); this.scherm.berichtenBij(this.regie.log);
    this.toonStand(this.mensen.length > 1 ? this.T.dec.p : this.regie.kijker, this.regie.bord);
    if (this.net) { this.stapnr++; for (const z of this.net.zetels) this.stuurStand(z); }
    this.bewaar();
  }

  // --- samen online: dit toestel leidt het spel ---
  async online(code = '', melding = '') {
    if (!kanOnline()) { venster('Samen online spelen', el('p', {}, 'In dit venster blokkeert de browser de verbinding met andere toestellen. Open het spel als gewone webpagina om online te spelen.'), { klas: 'klein', knoppen: [['Sluiten', null, true]] }); return; }
    const x = await onlinevenster(code, melding);
    if (x && x.wat === 'maak') { if (await this.magWeg()) await this.maakOnline(x); } else if (x) await this.doeMee(x);
  }

  async openLijn(net) {
    const bezig = venster('Samen online spelen', el('p', {}, 'De verbinding wordt gemaakt. Dat duurt hoogstens een halve minuut.'), { klas: 'klein', sluitbaar: false });
    try { await net.open(); return true; } catch (e) { net.sluit(); this.online('', foutzin(e)); return false; } finally { bezig.dicht(); }
  }

  async maakOnline(ik) {
    const computers = []; let v = null;
    const spelers = () => uniek([{ naam: ik.naam, avatar: ik.avatar, soort: 'mens', zelf: true }, ...net.zetels.map((z) => ({ naam: z.naam, avatar: z.avatar, soort: 'ver', zetel: z })), ...computers]);
    const deel = () => { const s = spelers().map(({ naam, avatar, soort, niveau }) => ({ naam, avatar, soort, niveau })); for (const z of net.zetels) net.stuur(z, { t: 'lobby', spelers: s }); };
    const net = new Gastheer({ merk: MERK, vol: () => spelers().length >= 5, dieren: AVATARS.map(([k]) => k), bij: (soort) => { if (soort === 'post') return; if (v) v.teken(); deel(); if (soort === 'binnen') this.geluid.speel('idee', 2); } });
    if (!await this.openLijn(net)) return;
    const link = location.protocol.startsWith('http') ? `${location.origin}${location.pathname}?spel=${net.code}` : null;
    v = wachtkamer({
      code: net.code, link, spelers,
      erbij: (niveau) => { const [avatar, naam] = AVATARS.find(([k]) => !spelers().some((x) => x.avatar === k)); computers.push({ naam, avatar, soort: 'computer', niveau }); deel(); },
      weg: (x) => { const i = spelers().filter((y) => y.soort === 'computer').findIndex((y) => y.naam === x.naam); if (i >= 0) computers.splice(i, 1); deel(); },
    });
    if (await v !== 'start') { net.sluit(); return; }
    const lijst = spelers();
    lijst.forEach((x, p) => { if (x.zetel) x.zetel.p = p; });
    net.bezig = true; net.bij = (soort, z) => this.netnieuws(soort, z);
    const T = new Tafel(R, { spelers: lijst.map(({ naam, avatar, soort, niveau }, kleur) => ({ naam, avatar, soort, niveau, kleur })), seed: (Math.random() * 2 ** 32) >>> 0 });
    await this.speel(T, { net });
  }

  // Een bewaard online spel: open dezelfde kamer opnieuw. De anderen komen terug met dezelfde code.
  async hervatOnline(T, x) {
    const net = new Gastheer({ merk: MERK, code: x.code, zetels: x.zetels, dieren: AVATARS.map(([k]) => k), bij: (soort, z) => this.netnieuws(soort, z) });
    if (await this.openLijn(net)) await this.speel(T, { net });
  }

  netnieuws(soort, z) {
    if (this.net && this.T && soort !== 'post') {
      const sp = this.T.spelers[z.p];
      if (soort === 'binnen') { if (sp.over) { sp.soort = 'ver'; delete sp.over; } this.stuurStand(z); }
      const zin = `${sp.naam} is ${soort === 'binnen' ? 'er weer' : 'niet meer verbonden'}.`;
      this.scherm.meld(zin, { p: z.p, duur: 2600 });
      for (const y of this.net.zetels) if (y !== z) this.net.stuur(y, { t: 'meld', tekst: zin, p: z.p });
    }
    const bel = this.netBel; this.netBel = [];
    for (const f of bel) f();
  }

  // Wacht op een bericht van speler p. Is die weg, dan mag de computer overnemen (geeft null).
  async antwoordVan(p, soorten, sein) {
    const z = this.net.zetel(p); const naam = this.T.spelers[p].naam;
    let gemeld = false;
    for (;;) {
      if (sein !== this.sein) return null;
      if (this.T.spelers[p].soort === 'computer') { this.scherm.wis(); return null; }
      const i = z.post.findIndex((m) => soorten.includes(m.t) && (m.t === 'opzet' || m.n === this.stapnr));
      if (i >= 0) { const m = z.post[i]; z.post = []; this.scherm.wis(); return m; }
      z.post = [];
      const nieuws = new Promise((ja) => { this.netBel.push(ja); });
      if (!z.lijn) {
        const neem = this.scherm.bevestig(`${naam} is niet verbonden`, `Wacht tot ${naam} terug is, of laat de computer verder spelen.`, [['Computer speelt verder', 1]]);
        const x = await Promise.race([neem, nieuws]);
        if (x === 1) { Object.assign(this.T.spelers[p], { soort: 'computer', niveau: 'docent', over: true }); this.T.bots.delete(p); }
        this.scherm.wis();
      } else {
        if (!gemeld) { gemeld = true; if (soorten[0] !== 'klaar') this.scherm.meld(`${naam} ${soorten[0] === 'opzet' ? 'kiest nog' : this.T.s.aan === p ? 'is aan de beurt' : 'mag nu iets kiezen'}.`, { p }); }
        await nieuws;
      }
    }
  }

  // Wat speler z mag zien: de stand, en de keuze als die speler aan zet is.
  standVoor(z) {
    const { T } = this; const wacht = this.wachtKlaar !== null; const mijn = T.dec && T.dec.p === z.p && !wacht;
    // Wacht de beurt nog op bevestiging, dan tonen we enkel wat al gespeeld is.
    const beeld = zichtVan(wacht ? T.vorige.at(-1).s : T.s, z.p);
    if (wacht) for (const e of this.gespeeld) pasToe(beeld, schermAf(e, z.p));
    return { z: beeld, dec: mijn ? T.dec : null, terug: mijn && T.kanTerug(z.p), klaar: this.wachtKlaar === z.p };
  }

  stuurStand(z) {
    this.net.stuur(z, { t: 'stand', n: this.stapnr, nu: this.stapnr, jij: z.p, spelers: this.T.spelers.map(({ naam, avatar, soort, niveau, kleur }) => ({ naam, avatar, soort, niveau, kleur })), log: this.regie.log.filter((x) => x.open).slice(-200).map((x) => ({ p: x.p, tekst: x.open, soort: x.soort, ronde: x.ronde })), ...this.standVoor(z) });
  }

  // Stuurt gebeurtenissen naar iedereen. `bevestig`: speler die de beurt nog moet afsluiten, of -1 als dat hier gebeurt.
  zend(ev, bevestig = null) {
    this.stapnr++; this.wachtKlaar = bevestig; this.gespeeld = ev;
    if (!this.net) return;
    for (const z of this.net.zetels) {
      const m = { t: 'stap', n: this.stapnr, nu: this.stapnr, ev: ev.map((e) => schermAf(e, z.p)) };
      this.net.stuur(z, bevestig === null ? { ...m, ...this.standVoor(z) } : { ...m, klaar: bevestig === z.p });
    }
  }

  // --- samen online: dit toestel speelt mee ---
  async doeMee(ik) {
    let sleutel = bewaard.lees('sleutel');
    if (!sleutel) { sleutel = Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => x.toString(16).padStart(2, '0')).join(''); bewaard.zet('sleutel', sleutel); }
    const net = new Gast({ code: ik.code, naam: ik.naam, avatar: ik.avatar, sleutel, merk: MERK, bij: (soort, reden) => this.gastnieuws(net, soort, reden) });
    const bezig = venster('Samen online spelen', el('p', {}, 'De verbinding wordt gemaakt.'), { klas: 'klein', sluitbaar: false });
    try { await net.begin(); } catch (e) { bezig.dicht(); net.sluit(); this.online(ik.code, e.type === 'nee' ? e.reden : foutzin(e)); return; }
    bezig.dicht();
    this.gast = net;
    const lobby = this.lobby = wachtenOp();
    lobby.then((x) => { if (x === 'weg' && this.gast === net) { net.sluit(); this.gast = null; this.sein++; } });
    await this.gastlus(net, ++this.sein, lobby);
  }

  gastnieuws(net, soort, reden) {
    if (this.gast !== net) return;
    // Stop de lopende lus en haal de open vraag weg: een antwoord kan nu nergens heen. Na het herstel komt de vraag terug.
    if (soort === 'weg') { this.sein++; this.scherm.wis(); this.scherm.meld('De verbinding is weg. We proberen opnieuw.'); }
    if (soort === 'terug') {
      // Zat je nog in de wachtkamer, dan blijft die staan.
      const lobby = this.inMenu ? this.lobby : null;
      // Tijdens de startkeuze gaat alles dicht: er komt een nieuwe, en die zou over het venster komen waarin je nog leest.
      this.scherm.meldWeg(); this.scherm.wis(); if (!lobby) this.sluitVensters(this.regie.z?.fase === 'opzet' ? null : LEESVENSTER);
      this.gastlus(net, ++this.sein, lobby);
    }
    if (soort === 'nee') { net.sluit(); this.gast = null; if (net.eind) return; this.sein++; this.menu(); this.online('', reden); }
  }

  async gastlus(net, sein, lobby = null) {
    let n = 0;
    for (;;) {
      const m = await net.volgende();
      if (sein !== this.sein) return;
      if (m.t === 'lobby') { if (lobby) lobby.teken(m.spelers); continue; }
      if (m.t === 'meld') { this.scherm.meld(m.tekst, { p: m.p, duur: 2600 }); continue; }
      if (m.t === 'stand') {
        if (lobby) { lobby.dicht(); lobby = null; }
        // Zat je al in het spel, dan blijft het bord staan waar je naar keek. Dat is zo als een andere speler zijn zet overdoet.
        const bord = this.inMenu || this.regie.kijker !== m.jij ? m.jij : this.regie.bord;
        if (this.inMenu) this.verlaatMenu();
        n = m.n;
        this.T = { spelers: m.spelers, s: null }; this.mensen = [m.jij];
        this.regie.log = m.log || [];
        this.scherm.wis(); this.scherm.meldWeg(); this.scherm.berichtenBij(this.regie.log);
        this.wereld.sfeer(m.z.ronde, false);
        this.regie.zet(m.z, { kijker: m.jij, spelers: m.spelers, alleen: true, bord });
        const o = m.z.sp[m.jij].opzet;
        if (m.z.fase === 'opzet') {
          if (o && !o.klaar) { const keuze = await opzetvenster(R, o, { naam: m.spelers[m.jij].naam, doelen: m.z.doelen, alleen: true }); if (sein !== this.sein) return; net.stuur({ t: 'opzet', keuze }); }
          this.scherm.meld('Wachten op de andere spelers.');
          continue;
        }
      } else if (m.t === 'stap') {
        if (m.n <= n) continue;
        n = m.n;
        await this.regie.speel(m.ev);
        if (sein !== this.sein) return;
        // Vangnet: wijkt het eigen beeld af van dat van de gastheer, neem dan dat van de gastheer.
        if (m.z && JSON.stringify(m.z.sp) !== JSON.stringify(this.regie.z.sp)) this.regie.zet(m.z, { bord: this.regie.bord });
      } else continue;
      if (this.regie.z.fase === 'einde') { await this.slot(); return; }
      if (m.klaar) {
        const ja = !this.I.bevestig || !!await this.vraagKlaar();
        if (sein !== this.sein) return;
        net.stuur({ t: 'klaar', n: m.nu, ja });
      } else if (m.dec) {
        await this.eigenBord(m.dec);
        if (sein !== this.sein) return;
        const a = await this.scherm.vraag(m.dec, { terug: m.terug });
        if (sein !== this.sein) return;
        this.geluid.speel('klik');
        net.stuur(a.terug ? { t: 'terug', n: m.nu } : { t: 'doe', n: m.nu, i: a.i });
      }
    }
  }

  // behalve: vensters die open mogen blijven.
  sluitVensters(behalve = null) { if (!behalve) for (const e of $$('.rondleiding')) e.kies?.(99); for (const d of $$('#vensters dialog')) if (!behalve || !d.matches(behalve)) { if (d.open) d.close(); d.remove(); } gewoneMaat(); }

  async slot() {
    const gast = !this.T.s; // wie online meespeelde, heeft geen eigen motor
    if (gast) await this.regie.toonBord(this.regie.kijker);
    else { bewaard.weg('spel'); this.toonStand(this.regie.kijker, this.regie.kijker); }
    const { leer } = this.T; this.leertip = null; this.leerkeuze = null; if (leer) { leer.wacht = []; this.toonLeer(); } // het leerspel telt niet mee voor je scores
    const samen = this.net || gast; const alleen = samen || leer ? null : isAlleen(this.T.spelers);
    if (alleen && !this.eindzin) this.eindzin = this.telAlleen(alleen);
    if (!await this.regie.naLezen('Het spel is afgelopen. De uitslag komt')) return;
    const x = await einde(R, this.regie.z, this.T.spelers, this.regie.kijker, alleen ? this.eindzin : leer ? 'Dit was het leerspel. Speel nu een gewoon spel, zonder tips.' : null);
    if (x === 'nieuw' && (samen || alleen || leer)) { this.menu(); this.kies(samen ? 'online' : 'alleen'); } else if (x === 'nieuw') this.nieuw(this.T.spelers);
    else if (x === 'menu') this.menu();
    else { this.nakijken = this.sein; this.naspel(); }
  }

  // Na de uitslag blijven de borden staan. De balk zegt wiens academie je ziet.
  naspel() {
    const p = this.regie.bord; const eigen = p === this.regie.kijker && this.mensen.length === 1;
    this.scherm.bevestig(eigen ? 'Dit is jouw academie' : `Dit is de academie van ${this.T.spelers[p].naam}`, 'Het spel is afgelopen. Klik bovenaan op een speler om een andere academie te bekijken.', [['Uitslag', 1, 'punt'], ['Startscherm', 0, 'tempel']]).then((y) => (y ? this.slot() : this.menu()));
  }

  // Houdt de uitslag van een spel alleen bij en geeft een zin voor onder de titel.
  telAlleen(keuze) {
    const e = this.regie.z.eind; const p = this.mensen[0]; const uitslag = { gewonnen: winnaars(e).includes(p), punten: e[p].totaal };
    const standen = bewaard.lees('alleen-stand', {}); const vorige = standVan(standen, keuze);
    bewaard.zet('alleen-stand', telUitslag(standen, keuze, uitslag));
    return eindzin(keuze, uitslag, vorige);
  }

  async bekijk(p) {
    if (p !== this.regie.kijker) this.scherm.vanStenen();
    if (this.regie.bord !== p) await this.regie.toonBord(p);
    if (this.scherm.kies) { this.scherm.toonVraag(); if (p === this.regie.kijker) this.scherm.toonKeuzes(); }
    else if (this.nakijken === this.sein) this.naspel();
  }
}

// Namen en dieren uit elkaar houden.
function uniek(lijst) {
  const uit = [];
  for (const x of lijst) {
    let naam = x.naam; for (let i = 2; uit.some((y) => y.naam === naam); i++) naam = `${x.naam.slice(0, 12)} ${i}`;
    const vrij = AVATARS.find(([k]) => !uit.some((y) => y.avatar === k) && !lijst.some((y) => y !== x && y.avatar === k)) || AVATARS.find(([k]) => !uit.some((y) => y.avatar === k));
    uit.push({ ...x, naam, avatar: x.avatar && !uit.some((y) => y.avatar === x.avatar) ? x.avatar : vrij[0] });
  }
  return uit;
}

// Een startkeuze die over de lijn kwam: enkel de velden die we verwachten.
const rij = (x) => (Array.isArray(x) && x.length <= 5 ? x.map(Number) : []);
const opzetUit = (k) => ({ kaarten: rij(k.kaarten), idee: rij(k.idee), bonus: Number(k.bonus) });

// Een getal dat verandert zodra er een kaart of doel anders is. Zo merken twee toestellen dat ze een andere versie gebruiken.
// Eigen teksten tellen niet mee: het spel werkt dan nog hetzelfde.
const MERK = [...JSON.stringify([BASIS.kaarten, BASIS.doelen, BASIS.bonussen])].reduce((h, c) => (Math.imul(h, 33) ^ c.codePointAt(0)) >>> 0, 5381);

// De bewaarde instellingen. Een waarde die deze versie niet kent, wordt de standaardwaarde.
const MAG = { tempo: Object.keys(TEMPO), tekst: [1, 1.15, 1.3], kwaliteit: Object.keys(KWALITEIT), bord: [0, 1, 2, 3] };
function leesInstellingen() {
  const b = bewaard.lees('instellingen') ?? {}; const I = { ...STANDAARD, bord: null };
  for (const k of Object.keys(I)) if (MAG[k] ? MAG[k].includes(b[k]) : typeof b[k] === typeof I[k]) I[k] = b[k];
  return I;
}

async function start() {
  // Op de website kan je het spel op het beginscherm van een gsm of tablet zetten. Het opent dan als app.
  if (opSite()) document.head.append(...[['manifest', 'manifest.webmanifest'], ['apple-touch-icon', 'icoon-180.png'], ['icon', 'icoon-192.png']].map(([rel, href]) => el('link', { rel, href })));
  plaatsSprite();
  document.body.append(el('div', { id: 'vensters' }), el('div.draai', {}, ico('draai'), el('p', {}, 'Draai je toestel een kwartslag. De Academie past het best op een breed scherm.')));
  // Het bord dat de speler koos. Met ?bord=0, 1, 2 of 3 in het adres toon je er een zonder de keuze te bewaren. Lukt het ophalen niet
  // of duurt het langer dan een seconde, dan begint het spel met het standaardbord, dat in de app zelf zit.
  const vraag = new URLSearchParams(location.search);
  if (['A', 'B'].includes(vraag.get('kaart'))) proef.versie = vraag.get('kaart'); // proef met de grote kaart: zie data/kaartproef.js
  const wens = BORDNAAM[vraag.get('bord')] ? Number(vraag.get('bord')) : leesInstellingen().bord ?? STANDAARDBORD;
  const bord = laadStijl(wens).catch(() => undefined);
  const eerste = Promise.race([bord, new Promise((ja) => { setTimeout(ja, 1000); })]).then((x) => (x !== undefined ? x : laadStijl(STANDAARDBORD).catch(() => null)));
  const [stijl] = await Promise.all([eerste, laadBeelden(), ...['700 40px Vollkorn', '700 20px "Atkinson Hyperlegible Next"', '400 20px "Atkinson Hyperlegible Next"'].map((f) => document.fonts.load(f, 'aŽë'))]);
  let app; startInfo();
  try { app = new App(stijl); } catch (e) {
    leeg($('#lagen')).append(el('div.geen3d', {}, ico('stop'), el('h1', {}, 'Het 3D-beeld start niet'), el('p', {}, 'Dit spel heeft WebGL nodig. Zet hardwareversnelling aan in je browser, of probeer Chrome, Edge of Firefox.')));
    throw e;
  }
  app.menu();
  window.academie = app;
  bord.then((x) => { if (x !== undefined && x !== app.stijl && !app.bordkeer) app.zetBord(x); });
  const code = vraag.get('spel');
  if (code) app.online(code);
  // Op claude.ai herlaadt de pagina als er een nieuwe versie van de app is. Een lopend spel gaat dan verder waar het was.
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => (app.T?.s?.fase === 'spel' && !app.inMenu && !app.gast ? { spel: bewaard.lees('spel') } : {}));
  hot?.ready?.((d) => { if (d?.spel) { bewaard.zet('spel', d.spel); app.kies('verder'); } });
}
start();
export { korteNaam, venster };
