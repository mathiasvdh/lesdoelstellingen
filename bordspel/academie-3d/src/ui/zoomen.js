// Zoomen en schuiven op het bord: knijpen en slepen met de vingers, het wiel van de muis en de trackpad. De knoppen plus en min
// staan in scherm.js, het rekenwerk in scene/zoom.js.
//
// Een gebaar begint op het bord zelf: op het doek met de 3D-wereld of op een knop erboven. De balken, de hand en de vensters
// doen niet mee. Een tik blijft een tik: pas vanaf een kleine beweging is het slepen, en dan volgt er geen klik.
const SLEEP = 8; // vanaf zoveel schermpunten is het slepen
const DUBBEL = 300; // zo lang na een tik kan de tweede van een dubbele tik komen, in ms
const BIJNA = 1.04; // laat je zo dicht bij het volledige beeld los, dan gaat het er helemaal naartoe

const afstand = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const midden = (a, b) => [(a.x + b.x) / 2, (a.y + b.y) / 2];

export class Zoomen {
  // kiest(knop): maakt een tik op deze knop nu een keuze? metMuis(): de speler zoomt of sleept met de muis. bijDubbel(): hij
  // tikte twee keer. signaal: stopt met luisteren.
  constructor({ wereld, plekken, kiest, metMuis, bijDubbel, signaal }) {
    this.w = wereld; this.plekken = plekken; this.kiest = kiest; this.metMuis = metMuis; this.bijDubbel = bijDubbel;
    this.vingers = new Map(); // wat er nu op het bord ligt: nummer van de vinger (of de muis) en waar
    this.sleept = false; // dit gebaar is slepen of knijpen
    this.geenKlik = false; // de klik die nog volgt, hoort bij het slepen
    this.straks = null; // een keuze die nog even wacht, want misschien volgt er een tweede tik
    this.vorige = null; // de vorige tik: wanneer en waar
    this.daarna = null; // iets wat wacht tot de vingers van het bord zijn
    const luister = (soort, doen, o = {}) => addEventListener(soort, doen, { capture: true, signal: signaal, ...o });
    // In een venster kan je met twee vingers de hele pagina vergroten. Zolang ze vergroot is, zijn alle gebaren voor de browser.
    // Sluit het venster, dan krijgt ze haar gewone maat terug (gewoneMaat in basis.js).
    const pagina = () => document.documentElement.classList.toggle('vergroot', visualViewport.scale > 1.01);
    visualViewport.addEventListener('resize', pagina, { signal: signaal }); pagina();
    luister('pointerdown', (e) => this.neer(e));
    luister('pointermove', (e) => this.beweeg(e));
    luister('pointerup', (e) => this.op(e));
    luister('pointercancel', (e) => this.op(e));
    luister('click', (e) => this.klik(e));
    // Dubbelklikken op een lege plek. Met de vinger telt getikt() zelf: wie trager tikt op iets wat hij kan kiezen, koos al iets.
    luister('dblclick', (e) => {
      const knop = e.target.closest('button');
      if (this.opBord(e.target) && (this.vinger ? !knop : !this.kiest(knop) && !e.target.closest('.vol'))) this.w.heelBeeld();
    });
    luister('wheel', (e) => this.wiel(e), { passive: false });
    // Safari op een Mac meldt knijpen op de trackpad met eigen gebeurtenissen.
    luister('gesturestart', (e) => { if (this.inSpel(e.target)) e.preventDefault(); this.mac = this.opBord(e.target) ? this.w.zoom : null; }, { passive: false });
    luister('gesturechange', (e) => { if (this.inSpel(e.target)) e.preventDefault(); if (this.mac && !this.vingers.size) this.rondMuis(this.mac.s * e.scale, e, this.mac); }, { passive: false });
  }

  get ingezoomd() { return this.w.zoom.s > 1; }

  // Het bord, de balken en de hand, maar geen venster en niet het startscherm.
  inSpel(e) { return !document.querySelector('.in-menu, .vergroot') && (e === this.w.doek || this.plekken.parentNode.contains(e)); }

  opBord(e) { return this.inSpel(e) && (e === this.w.doek || this.plekken.contains(e)); }

  neer(e) {
    if (e.isPrimary) { this.vingers.clear(); this.geenKlik = false; }
    if (!this.opBord(e.target) || e.button > 0) { this.vorige = null; this.laatGaan(); return; }
    const hier = { x: e.clientX, y: e.clientY };
    if (!this.vingers.size) {
      this.sleept = false; this.vinger = e.pointerType !== 'mouse';
      this.dubbel = !!this.vorige && e.timeStamp - this.vorige.t < DUBBEL && afstand(hier, this.vorige) < 40;
      if (this.dubbel) clearTimeout(this.straks?.klok); else this.laatGaan();
    }
    this.vingers.set(e.pointerId, { ...hier, begin: hier });
    if (this.vingers.size > 1) this.beginKnijpen();
  }

  beweeg(e) {
    const v = this.vingers.get(e.pointerId); if (!v) return;
    let dx = e.clientX - v.x; let dy = e.clientY - v.y; v.x = e.clientX; v.y = e.clientY;
    if (this.vingers.size > 1) { this.knijp(); return; }
    if (!this.ingezoomd) return; // bij het volledige beeld valt er niets te schuiven
    if (!this.sleept) {
      const ver = afstand(v, v.begin); if (ver < SLEEP) return;
      // Het bord schuift mee vanaf hier, dus zonder sprong.
      const rest = 1 - SLEEP / ver; dx = (v.x - v.begin.x) * rest; dy = (v.y - v.begin.y) * rest;
      this.beginSlepen(e.pointerId);
    }
    this.w.schuif(dx, dy);
  }

  // Vanaf nu is het geen tik meer.
  geenTik() { this.sleept = true; this.geenKlik = true; this.vorige = null; this.laatGaan(); }

  // Het doek vangt de muis, zodat het slepen ook stopt als je buiten het venster loslaat.
  beginSlepen(nr) {
    this.geenTik(); if (!this.vinger) this.metMuis();
    this.w.doek.setPointerCapture(nr);
    this.w.doek.classList.add('sleept');
  }

  beginKnijpen() {
    const [a, b] = this.vingers.values();
    this.kneep = { z: this.w.zoom, d: Math.max(20, afstand(a, b)), m: midden(a, b) };
    this.geenTik();
  }

  // De vergroting volgt de afstand tussen de vingers, en wat onder de vingers lag bij het begin, blijft eronder liggen.
  knijp() { const [a, b] = this.vingers.values(); const { z, d, m } = this.kneep; this.w.verleg((z.s * afstand(a, b)) / d, m, midden(a, b), z); }

  op(e) {
    if (!this.vingers.delete(e.pointerId)) return;
    if (this.vingers.size > 1) { this.beginKnijpen(); return; }
    if (this.vingers.size) return; // de vinger die blijft liggen, sleept verder
    this.w.doek.classList.remove('sleept');
    setTimeout(() => { if (!this.vingers.size) this.geenKlik = false; }, 300);
    if (this.sleept) { if (this.ingezoomd && this.w.zoom.s < BIJNA) this.w.heelBeeld(); } else if (e.type === 'pointerup' && this.vinger) this.getikt(e);
    this.dubbel = false;
    const f = this.daarna; this.daarna = null; if (f) f();
  }

  // Een tik met de vinger. Is het de tweede op dezelfde plaats, dan gaat het bord terug naar het volledige beeld en vervalt de
  // keuze waar je op tikte.
  getikt(e) {
    if (!this.dubbel) { this.vorige = this.ingezoomd ? { t: e.timeStamp, x: e.clientX, y: e.clientY } : null; return; }
    this.vorige = null; this.straks = null; this.geenKlik = true;
    this.w.heelBeeld(); this.bijDubbel();
  }

  // e.detail is 0 bij het toetsenbord en bij een klik uit laatGaan().
  klik(e) {
    if (!e.detail) return;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (this.geenKlik) { this.geenKlik = false; stop(); return; }
    const knop = e.target.closest('button');
    // Komt het bord net vanzelf dichterbij of gaat het terug, dan mikte je op waar iets daarvoor lag. Zo'n keuze telt niet.
    if (this.w.beweegt && this.opBord(e.target) && this.kiest(knop)) { stop(); return; }
    // Ingezoomd kan een tik het begin van een dubbele tik zijn. Een keuze wacht daarom heel even. Lezen kan meteen.
    if (this.vinger && this.ingezoomd && this.opBord(e.target) && this.kiest(knop)) { stop(); this.straks = { knop, klok: setTimeout(() => this.laatGaan(), DUBBEL) }; }
  }

  laatGaan() { const s = this.straks; this.straks = null; if (s) { clearTimeout(s.klok); s.knop.click(); } }

  // Het wiel en de trackpad. Knijpen op een trackpad komt binnen als een wiel met Ctrl, in veel kleinere stappen. Op de balken en
  // de hand zoomt er niets. Ook de browser mag de pagina daar niet vergroten, anders vallen de balken buiten beeld.
  wiel(e) {
    const bord = this.opBord(e.target);
    if (bord || (e.ctrlKey && this.inSpel(e.target))) e.preventDefault();
    if (!bord || !e.deltaY) return;
    const stap = -e.deltaY * (e.deltaMode === 1 ? 0.05 : e.deltaMode ? 1 : 0.002) * (e.ctrlKey ? 10 : 1);
    this.rondMuis(this.w.zoom.s * 2 ** Math.max(-0.3, Math.min(0.3, stap)), e);
  }

  rondMuis(s, e, z = this.w.zoom) { const muis = [e.clientX, e.clientY]; this.metMuis(); this.w.verleg(s, muis, muis, z); }

  // Doet iets zodra er geen vinger meer op het bord ligt.
  naGebaar(f) { if (this.vingers.size) this.daarna = f; else f(); }
}
