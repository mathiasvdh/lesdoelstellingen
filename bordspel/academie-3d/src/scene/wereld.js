// De 3D-wereld: camera, licht, tekenlus op aanvraag en de koppeling tussen 3D-punten en schermpunten.
import * as THREE from 'three';
import { Klok, verloop } from './tijd.js';
import { Bord } from './bord.js';
import { Bieb } from './bieb.js';
import { Pion } from './pion.js';
import { wolkTextuur } from './papier.js';
import { Decor, SFEER, maakTerrassen, naamhoeken } from './toneel.js';
import { prentMateriaal } from './borden.js';
import { MEEST, VOL, begrens, verleg, verschuiving } from './zoom.js';
import { BAK, DIEP, HELLING, KAART, LINKS, OPEN, PLAAT, RECHTS, TOREN, kaartX, plekX, rijY, rijZ } from './maten.js';

const S = Math.sin(HELLING);
const C = Math.cos(HELLING);
// Vlak loodrecht op de kijkrichting: u naar rechts, v omhoog.
const naarV = (y, z) => y * C - z * S;

// Kaders: [links, rechts, onder, boven] in het kijkvlak.
const KADER = {
  alles: [LINKS - 0.62, 11.42, naarV(0, rijZ(2) + DIEP / 2) - 0.3, naarV(rijY(0), rijZ(0)) + 2.75],
  menu: [LINKS - 0.62, 11.42, naarV(0, rijZ(2) + DIEP / 2) - 0.9, naarV(rijY(0), rijZ(0)) + 3.6],
  bord: [LINKS - 0.1, RECHTS + 0.3, naarV(0, rijZ(2) + DIEP / 2) - 0.25, naarV(rijY(0), rijZ(0)) + 2.4],
  bieb: [BAK.x - 2.9, BAK.x + 2.9, naarV(0, BAK.z + 1.1), naarV(2.2, TOREN.z)],
  open: [OPEN.x - 3.2, OPEN.x + 3.0, naarV(0, OPEN.z + 0.7), naarV(1.9, OPEN.z - 0.9)],
};
for (let r = 0; r < 3; r++) KADER[`rij${r}`] = [LINKS + 0.6, RECHTS + 1.2, naarV(rijY(r), rijZ(r)) - 1.7, naarV(rijY(r), rijZ(r)) + 2.6];

export const KWALITEIT = {
  laag: { dichtheid: 1, schaduw: 0, kant: false },
  midden: { dichtheid: 1.25, schaduw: 1024, kant: true },
  hoog: { dichtheid: 2, schaduw: 2048, kant: true },
};

export class Wereld {
  constructor(doek, { R, beeld, kwaliteit = 'midden', stijl = null, metNamen = false }) {
    this.R = R; this.stijl = stijl; this.metNamen = metNamen;
    this.doek = doek;
    this.klok = new Klok();
    this.q = KWALITEIT[kwaliteit];
    this.maler = new THREE.WebGLRenderer({ canvas: doek, antialias: this.q.kant, powerPreference: 'high-performance' });
    this.maler.outputColorSpace = THREE.SRGBColorSpace;
    this.maler.toneMapping = THREE.NoToneMapping;
    this.maler.shadowMap.enabled = this.q.schaduw > 0;
    this.maler.shadowMap.type = THREE.PCFShadowMap;
    this.maler.shadowMap.autoUpdate = false;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(24, 1, 1, 120);
    this.camera.rotation.x = -HELLING;
    this.marge = { l: 0, r: 0, t: 0, b: 0 };
    this.kader = KADER.alles.slice();
    this.zoom = VOL; // hoe ver de speler ingezoomd is en waar: zie zoom.js
    this.zoomdoel = null; // waar een lopende beweging naartoe gaat
    this.aangekomen = -Infinity; // wanneer de vorige beweging klaar was
    this.volgers = new Set();
    this.vuil = true;
    this.richten = false; // de camera moet bij het volgende beeld opnieuw gericht worden
    this.licht = 0; // 0 tot 2: hoeveel het beeld lichter gemaakt werd omdat de computer niet volgt. Staat alles stil, dan is het scherp.
    this.beeldnr = 0;

    this.hemel = new THREE.HemisphereLight('#dff3f7', '#cdb98a', 1.4);
    this.zon = new THREE.DirectionalLight('#fff0d2', 2.5);
    this.zon.castShadow = true;
    if (this.q.schaduw) {
      this.zon.shadow.mapSize.set(this.q.schaduw, this.q.schaduw);
      const c = this.zon.shadow.camera;
      c.left = -13; c.right = 13; c.top = 9; c.bottom = -9; c.near = 1; c.far = 40;
      this.zon.shadow.bias = -0.0006; this.zon.shadow.normalBias = 0.03; this.zon.shadow.radius = 3.5;
    }
    this.zon.target.position.set(1.2, 1, 0);
    this.scene.add(this.hemel, this.zon, this.zon.target);

    this.tafel = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshStandardMaterial({ color: '#2c6a72', roughness: 1 }));
    this.tafel.rotation.x = -Math.PI / 2; this.tafel.position.y = -0.34; this.tafel.receiveShadow = true;
    this.scene.add(this.tafel);
    this.golven = wolkTextuur({ golf: [2, 9], fijn: [5, 23], zaad: 23 }); this.golven.repeat.set(120 / 16, 60 / 8);
    this.tafelGolf = new THREE.Mesh(new THREE.PlaneGeometry(120, 60), new THREE.MeshBasicMaterial({ map: this.golven, transparent: true, opacity: 0.2, depthWrite: false }));
    this.tafelGolf.rotation.x = -Math.PI / 2; this.tafelGolf.position.y = -0.33;
    this.scene.add(this.tafelGolf);
    this.plein = new THREE.Mesh(new THREE.PlaneGeometry(4.75, DIEP * 3 + 1.5), new THREE.MeshStandardMaterial({ color: '#d9c69c', roughness: 1 }));
    this.plein.rotation.x = -Math.PI / 2; this.plein.position.set(RECHTS + 2.3, -0.005, 0.0); this.plein.receiveShadow = true;
    this.scene.add(this.plein);

    this.decor = new Decor(this.klok, stijl);
    this.scene.add(this.decor.groep);
    this.bord = new Bord({ klok: this.klok, R, beeld, stijl });
    this.scene.add(this.bord.groep);
    this.bieb = new Bieb({ klok: this.klok, R, beeld });
    this.scene.add(this.bieb.groep);
    this.pion = new Pion(this.klok);
    this.scene.add(this.pion.groep);

    this.vorige = 0;
    // Een browser mag het beeld loslaten, bijvoorbeeld als je op een gsm even iets anders doet. Is het terug, dan tekenen we opnieuw.
    doek.addEventListener('webglcontextrestored', () => { this.vuil = true; });
    this.lus = this.lus.bind(this);
    this.sfeer(0, false);
    this.schilder();
  }

  // Een portret is binnen: teken de plaquette en de open kaart van die denker opnieuw.
  ververs(k) { const c = this.R.kaarten.indexOf(k); this.bord.ververs(c); this.bieb.ververs(c); this.vuil = true; }

  // Toont een ander bord, of het effen bord (null). Het lopende spel gaat gewoon verder.
  zetStijl(v) {
    this.stijl = v;
    this.bord.zetStijl(v); this.decor.zetStijl(v); this.schilder();
    this.tafel.material.color.copy(this.tafelkleur(this.decor.nu));
  }

  // Alles wat stilstaat: de treden, het plein, de Bibliotheek en de tafel.
  schilder() {
    const v = this.stijl; const s = document.documentElement;
    if (v) s.dataset.bord = v.nr; else delete s.dataset.bord;
    if (this.treden) { this.scene.remove(this.treden); this.treden.traverse((m) => { m.geometry?.dispose(); if (m.material && !m.material.vertexColors) { m.material.map?.dispose(); m.material.dispose(); } }); }
    this.treden = maakTerrassen(v); this.scene.add(this.treden); this.namen(this.metNamen);
    this.plein.userData.eigen ??= this.plein.material; this.plein.material = v ? prentMateriaal(v) : this.plein.userData.eigen;
    this.bieb.zetStijl(v);
    const golf = this.tafelGolf.material; golf.map = v ? v.decor.tafel : this.golven; golf.opacity = v ? 0.4 : 0.2;
    this.vuil = true;
  }

  // Zet de namen van de rijen op de naamborden zelf, voor een scherm zonder rijknoppen.
  namen(aan) { this.metNamen = aan; this.treden.userData.namen?.(aan); this.vuil = true; }

  // Een grijzer bord krijgt ook een grijzere tafel, behalve als die al donker is.
  tafelkleur(ronde) { const s = SFEER[ronde]; const k = new THREE.Color(s.tafel); return this.stijl?.grijs && !s.ui ? k.lerp(new THREE.Color('#cdc6b8'), this.stijl.grijs) : k; }

  begin() { this.loopt = true; requestAnimationFrame(this.lus); }

  lus(nu) {
    if (!this.loopt) return;
    requestAnimationFrame(this.lus);
    const echt = nu - this.vorige; const dt = Math.min(100, echt); this.vorige = nu;
    if (this.klok.tik(dt)) this.vuil = true;
    // Verandert enkel het zicht, dan blijven de schaduwen zoals ze zijn. Dat scheelt veel werk bij het zoomen.
    const enkelZicht = this.richten && !this.vuil;
    if (this.richten) this.richt();
    const druk = this.vuil;
    if (druk) this.laatst = nu;
    if (druk) this.teken({ beweegt: true, schaduw: !enkelZicht }); else if (this.grof && nu - this.laatst > 160) this.teken(); // alles staat stil: nu scherp
    this.meet(druk, echt);
  }

  // Komen de beelden te traag terwijl er iets beweegt, dan wordt het beeld stap voor stap lichter.
  meet(druk, dt) {
    if (!druk || dt > 1000 || document.hidden) { this.reeks = 0; this.som = 0; return; }
    this.reeks = (this.reeks || 0) + 1; this.som = (this.som || 0) + dt;
    if (this.reeks < 45) return;
    const gem = this.som / this.reeks; this.reeks = 0; this.som = 0;
    if (gem > 40 && this.licht < 2) { this.licht++; this.vuil = true; }
  }

  // Een klein scherm mag meer beeldpunten per punt tekenen: het zijn er samen nog altijd minder dan op een laptop.
  scherpte() {
    const q = this.q.dichtheid; const klein = Math.min(2, Math.sqrt((1366 * 768 * q * q) / (this.b * this.h)));
    return Math.min(window.devicePixelRatio || 1, q > 1 ? Math.max(q, klein) : q);
  }

  zetMaat(f) {
    if (!this.b) return;
    this.grof = f < 1; const s = this.scherpte() * f; const m = `${this.b} ${this.h} ${s}`;
    if (m === this.maatNu) return;
    this.maatNu = m; this.maler.setPixelRatio(s); this.maler.setSize(this.b, this.h, false);
  }

  // beweegt: er volgen nog beelden. schaduw: er is iets verschoven, dus de schaduwen kunnen anders vallen.
  teken({ beweegt = false, schaduw = true } = {}) {
    this.vuil = false;
    this.zetMaat(beweegt && this.licht ? [1, 0.8, 0.65][this.licht] : 1);
    // Op een trage computer schuiven de schaduwen niet bij elk beeld mee.
    this.beeldnr++; this.maler.shadowMap.needsUpdate = schaduw && (this.licht === 0 || !this.klok.bezig || this.beeldnr % (this.licht * 4) === 0);
    this.maler.render(this.scene, this.camera);
  }

  maat(b, h, marge = this.marge) {
    this.b = b; this.h = h; this.marge = marge;
    this.richt();
  }

  // Zet de camera zo dat het kader precies in het vrije deel van het scherm past, en vergroot dan het beeld als de speler
  // inzoomt. De camera zelf komt niet dichter, zodat het bord er van dichtbij hetzelfde uitziet.
  richt() {
    this.richten = false;
    const [l, r, o, t] = this.kader;
    const m = this.marge;
    const vb = Math.max(80, this.b - m.l - m.r); const vh = Math.max(80, this.h - m.t - m.b);
    const schaal = Math.min(vb / (r - l), vh / (t - o)); // pixels per eenheid in het kijkvlak
    this.schaal = schaal;
    const cam = this.camera;
    cam.aspect = this.b / this.h;
    const D = this.h / schaal / (2 * Math.tan((cam.fov * Math.PI) / 360));
    const u = (l + r) / 2; const v = (o + t) / 2;
    // Midden van het kader naar het midden van het vrije vlak schuiven.
    const dx = (m.l + vb / 2 - this.b / 2) / schaal; const dy = (this.h / 2 - (m.t + vh / 2)) / schaal;
    const maten = this.maten = { mx: m.l + vb / 2, my: m.t + vh / 2, vb, vh, bb: (r - l) * schaal, bh: (t - o) * schaal };
    this.zoom = begrens(this.zoom, maten);
    const { s } = this.zoom; const [px, py] = verschuiving(this.zoom, maten);
    cam.clearViewOffset();
    cam.setViewOffset(this.b * s, this.h * s, px - dx * schaal * s, py + dy * schaal * s, this.b, this.h);
    const w0 = 0.7;
    cam.position.set(u, v * C + (D + w0) * S, -v * S + (D + w0) * C);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    this.vuil = true;
    for (const f of this.volgers) f();
  }

  // Een ander kader begint met het volledige beeld.
  zetKader(naam) { if (naam !== this.kadernaam) { this.zoom = VOL; this.zoomdoel = null; } this.kadernaam = naam; this.kader = KADER[naam].slice(); }

  // --- zoomen ---
  // Alles loopt via zetZoom. De camera draait pas bij het volgende beeld, dus nooit meer dan een keer per beeld.
  zetZoom(z) { this.zoom = begrens(z, this.maten); this.richten = true; }

  // Vergroot tot s en legt wat op schermpunt `van` lag op `naar`: zie zoom.js. z: de stand waar dat van vertrekt. De vingers
  // of de muis nemen het over, dus een lopende beweging stopt.
  verleg(s, van, naar, z = this.zoom) { this.zoomdoel = null; this.zetZoom(verleg(z, s, van, naar, this.maten)); }

  schuif(dx, dy) { this.verleg(this.zoom.s, [0, 0], [dx, dy]); }

  // Een stap verder (1) of terug (-1) met de knoppen. Vier stappen gaan van het volledige beeld tot het dichtst.
  zoomStap(kant) {
    const z = this.zoomdoel || this.zoom; const k = Math.log(z.s) / Math.log(MEEST) * 4;
    this.zoomNaar({ ...z, s: MEEST ** ((kant > 0 ? Math.floor(k + 1.05) : Math.ceil(k - 1.05)) / 4) }, 180);
  }

  heelBeeld() { if (this.zoom.s > 1 || this.zoomdoel) this.zoomNaar(VOL, 280); }

  // Zo dicht mogelijk, met dit schermpunt in het midden van het vrije vlak.
  vanDichtbij(punt) { this.zoomNaar(verleg(this.zoom, MEEST, punt, [this.maten.mx, this.maten.my], this.maten), 280); }

  // Is het bord ingezoomd, of is het daarnaar op weg?
  get dichtbij() { return (this.zoomdoel || this.zoom).s > 1; }

  // Beweegt het bord vanzelf, of deed het dat net nog?
  get beweegt() { return !!this.zoomdoel || performance.now() - this.aangekomen < 250; }

  async zoomNaar(doel, duur) {
    const van = this.zoom; const naar = this.zoomdoel = begrens(doel, this.maten);
    await this.klok.loop(duur, (t) => { if (naar === this.zoomdoel) this.zetZoom({ s: van.s + (naar.s - van.s) * t, x: van.x + (naar.x - van.x) * t, y: van.y + (naar.y - van.y) * t }); }, verloop.inuit, 0, true);
    if (naar === this.zoomdoel) { this.zoomdoel = null; this.aangekomen = performance.now(); }
  }

  async kijk(naam, duur = 620) {
    const van = this.kader.slice(); const naar = KADER[naam] || KADER.alles;
    if (van.every((x, i) => Math.abs(x - naar[i]) < 1e-3)) return;
    await this.klok.loop(duur, (t) => { this.kader = van.map((x, i) => x + (naar[i] - x) * t); this.richt(); }, verloop.inuit);
  }

  // Schermpunt (pixels) van een punt in de wereld.
  scherm(p) {
    const v = p.clone().project(this.camera);
    return { x: (v.x + 1) * 0.5 * this.b, y: (1 - v.y) * 0.5 * this.h };
  }

  vak(punten) {
    let l = 1e9; let t = 1e9; let r = -1e9; let b = -1e9;
    for (const p of punten) { const q = this.scherm(p); l = Math.min(l, q.x); r = Math.max(r, q.x); t = Math.min(t, q.y); b = Math.max(b, q.y); }
    return { l, t, b: r - l, h: b - t };
  }

  vakPlek(r, i) { return this.vak(this.bord.hoeken(r, i)); }

  // Op een geschilderd bord ligt de knop van een rij precies op het naambord.
  vakRij(r) {
    if (this.stijl) return this.vak(naamhoeken(r));
    const y = rijY(r); const z = rijZ(r);
    return this.vak([new THREE.Vector3(LINKS + 0.12, y + 0.02, z + 0.9), new THREE.Vector3(plekX(0) - PLAAT.b / 2 - 0.12, y + 1.3, z - 0.55)]);
  }

  vakSteen(i) { return this.vak(this.bieb.hoeken(i)); }

  // De bak van de Bibliotheek, ook als er stenen weg zijn.
  vakBak() { return this.vak([new THREE.Vector3(BAK.x - 2.1, 0.05, BAK.z + 0.5), new THREE.Vector3(BAK.x + 2.1, 0.05, BAK.z - 0.5)]); }

  vakOpen(i) {
    const x = kaartX(i < 3 ? i + 1 : 0);
    return this.vak([new THREE.Vector3(x - KAART.b / 2, 0.04, OPEN.z), new THREE.Vector3(x + KAART.b / 2, 0.06 + KAART.h * Math.cos(0.52), OPEN.z - KAART.h * Math.sin(0.52))]);
  }

  async sfeer(r, beweeg = true) {
    const ronde = Math.min(r, SFEER.length - 1); // na de laatste ronde blijft de sfeer van die ronde
    const keer = this.sfeerkeer = (this.sfeerkeer ?? 0) + 1;
    const s = SFEER[ronde];
    const a = { zon: this.zon.color.clone(), kr: this.zon.intensity, h: this.hemel.color.clone(), g: this.hemel.groundColor.clone(), v: this.hemel.intensity, p: this.zon.position.clone(), t: this.tafel.material.color.clone() };
    const b = { zon: new THREE.Color(s.zon), h: new THREE.Color(s.hemel), g: new THREE.Color(s.grond), p: new THREE.Vector3(...s.van), t: this.tafelkleur(ronde) };
    const zet = (t) => {
      if (keer !== this.sfeerkeer) return; // er kwam al een andere sfeer
      b.t = this.tafelkleur(ronde); // de speler kan intussen een ander bord kiezen
      this.zon.color.lerpColors(a.zon, b.zon, t); this.zon.intensity = a.kr + (s.kracht - a.kr) * t;
      this.hemel.color.lerpColors(a.h, b.h, t); this.hemel.groundColor.lerpColors(a.g, b.g, t); this.hemel.intensity = a.v + (s.vul - a.v) * t;
      this.zon.position.lerpVectors(a.p, b.p, t); this.tafel.material.color.lerpColors(a.t, b.t, t);
      this.vuil = true;
    };
    const p = this.decor.toon(ronde, { beweeg });
    if (beweeg) await Promise.all([p, this.klok.loop(1500, zet)]); else { zet(1); await p; }
    this.vuil = true;
  }
}
