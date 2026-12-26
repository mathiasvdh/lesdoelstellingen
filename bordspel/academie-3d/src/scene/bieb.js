// De Bibliotheek (toren met vijf stenen), de open kaarten en de stapel.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { prentMateriaal } from './borden.js';
import { Knipsel, boogVorm, drukMateriaal, papierMateriaal, rondVorm } from './papier.js';
import { BAK, KAART, KLEUR, OPEN, TOREN, kaartX } from './maten.js';
import { tekenKaart, tekenRug, tekenZijde, textuur } from './plaat.js';
import { verloop } from './tijd.js';

const STEEN = 0.6;
const steenX = (i) => BAK.x + (i - 2) * 0.76;

export class Bieb {
  constructor({ klok, R, beeld }) {
    this.klok = klok; this.R = R; this.beeld = beeld;
    this.groep = new THREE.Group();
    this.bouwToren();
    this.zijMat = [0, 1, 2, 3, 4, 5].map((t) => new THREE.MeshStandardMaterial({ map: textuur(128, 128, (c, b) => tekenZijde(c, b, t)), roughness: 0.5 }));
    for (const m of this.zijMat) { m.emissive.set('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = 0.2; }
    this.geo = new RoundedBoxGeometry(STEEN, STEEN, STEEN, 2, 0.07);
    this.stenen = [0, 1, 2, 3, 4].map((i) => {
      const m = new THREE.Mesh(this.geo, this.materialen(0, i));
      m.castShadow = true; m.receiveShadow = true;
      m.position.set(steenX(i), STEEN / 2 + 0.05, BAK.z);
      this.groep.add(m);
      return { m, in: true, t: 0 };
    });
    this.kaartGeo = new THREE.PlaneGeometry(KAART.b, KAART.h);
    this.rug = textuur(300, 420, (c, b, h) => tekenRug(c, b, h, () => { tekenRug(c, b, h); this.rug.needsUpdate = true; }));
    this.kaartMat = new Map();
    this.open = [0, 1, 2].map((i) => {
      const g = new THREE.Group();
      g.position.set(kaartX(i + 1), 0.06, OPEN.z);
      g.rotation.x = -0.52;
      const m = new THREE.Mesh(this.kaartGeo, drukMateriaal(this.rug, { transparent: true, alphaTest: 0.5, side: THREE.DoubleSide }));
      m.position.y = KAART.h / 2; m.castShadow = true;
      g.add(m); this.groep.add(g);
      return { g, m, c: -2 };
    });
    // Stapel
    const st = new THREE.Group();
    st.position.set(kaartX(0), 0.06, OPEN.z); st.rotation.x = -0.52;
    const rugMat = drukMateriaal(this.rug, { transparent: true, alphaTest: 0.5 });
    for (let j = 0; j < 4; j++) { const m = new THREE.Mesh(this.kaartGeo, rugMat); m.position.set(j * 0.015, KAART.h / 2 + j * 0.02, j * 0.035 - 0.08); m.castShadow = true; st.add(m); }
    this.stapel = st;
    this.groep.add(st);
  }

  bouwToren() {
    const mat = papierMateriaal();
    const g = new THREE.Group();
    g.position.set(TOREN.x, TOREN.y, TOREN.z);
    const muur = textuur(1024, 256, (c, b, h) => {
      c.fillStyle = '#f3e6c9'; c.fillRect(0, 0, b, h);
      const n = 12; const w = b / n;
      for (let i = 0; i < n; i++) {
        const x = i * w;
        c.fillStyle = '#d9c49a'; c.fillRect(x, 0, 6, h);
        c.fillStyle = '#23535c'; c.beginPath(); c.roundRect(x + 18, 50, w - 30, 182, [30, 30, 0, 0]); c.fill();
        const kl = ['#d9694a', '#e9b44c', '#f1ead8', '#3e8e8a', '#a8b95e', '#7a4f7c'];
        for (let r = 0; r < 3; r++) { let q = x + 24; let j = i * 3 + r; while (q < x + w - 24) { const d = 6 + ((j * 7) % 5); const hh = 34 + ((j * 11) % 9); c.fillStyle = kl[(j * 5 + i) % kl.length]; c.fillRect(q, 118 + r * 54 - hh + 34, d, hh); q += d + 1.5; j++; } c.fillStyle = '#efe0bd'; c.fillRect(x + 18, 152 + r * 54 - 2, w - 30, 5); }
      }
      c.fillStyle = '#c9603f'; c.fillRect(0, 0, b, 20); c.fillStyle = '#e9dcc0'; c.fillRect(0, 20, b, 10); c.fillRect(0, h - 14, b, 14);
    });
    const romp = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.28, 1.75, 24, 1, true), new THREE.MeshStandardMaterial({ map: muur, roughness: 0.95 }));
    romp.position.y = 1.02; romp.castShadow = true; romp.receiveShadow = true; g.add(romp);
    const effen = (geo, kl, y) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: kl, roughness: 0.95, flatShading: true })); m.position.y = y; m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    effen(new THREE.CylinderGeometry(1.62, 1.72, 0.16, 24), '#e6d7b3', 0.08);
    effen(new THREE.CylinderGeometry(1.42, 1.36, 0.13, 24), '#fbf3df', 1.95);
    effen(new THREE.SphereGeometry(1.24, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), '#2f7f86', 2.0).scale.y = 0.72;
    effen(new THREE.CylinderGeometry(0.26, 0.3, 0.34, 10), '#fbf3df', 3.0);
    effen(new THREE.ConeGeometry(0.36, 0.36, 10), '#c9603f', 3.34);
    // Poort en glijbaan naar de bak
    const p = new Knipsel(0.06);
    p.vorm(boogVorm(-0.5, 0.14, 1.0, 1.12), '#fbf3df', 0); p.vorm(boogVorm(-0.38, 0.14, 0.76, 0.96), '#132f36', 0.05, 0.03);
    const pm = p.mesh(mat); pm.position.z = 1.22; g.add(pm);
    const baan = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.05, 0.75), new THREE.MeshStandardMaterial({ color: '#c9603f', roughness: 0.9 }));
    baan.position.set(0, 0.2, 1.62); baan.rotation.x = 0.3; baan.receiveShadow = true; g.add(baan);
    this.groep.add(g);
    this.toren = g;
    // Bak
    const bak = new Knipsel(0.05);
    bak.vorm(rondVorm(-2.15, -0.72, 4.3, 1.44, 0.3), '#e9dcc0', 0, 0.04);
    bak.vorm(rondVorm(-2.05, -0.62, 4.1, 1.24, 0.24), '#1f4f59', 0.03, 0.03);
    const bm = bak.mesh(mat); bm.rotation.x = -Math.PI / 2; bm.position.set(BAK.x, 0, BAK.z); g.parent?.add(bm);
    this.groep.add(bm);
    this.bak = bm;
  }

  // De toren en de bak: zoals ze zijn, of geschilderd zoals in een voorstel voor een nieuw bord.
  zetVoorstel(v) {
    const verf = v && prentMateriaal(v);
    const zet = (m) => { if (!m.isMesh) return; m.userData.eigen ??= m.material; m.material = verf || m.userData.eigen; };
    this.toren.traverse(zet); zet(this.bak);
  }

  verversAlles() { for (const c of this.kaartMat.keys()) this.ververs(c); }

  // Materialen van een steen met zijde t boven; de andere zijden zijn sier.
  materialen(t, i) {
    const rest = [0, 1, 2, 3, 4, 5].filter((x) => x !== t);
    const v = rest[(i * 2 + t) % 5]; const z = rest[(i * 3 + 1 + t) % 5 === (i * 2 + t) % 5 ? (i * 3 + 2 + t) % 5 : (i * 3 + 1 + t) % 5];
    const a = this.zijMat || [];
    return [a[z], a[rest[0]], a[t], a[rest[4]], a[t], a[rest[2]]];
  }

  // bib: lijst zijden in de Bibliotheek. Toont stenen op volgorde; de rest staat op de trap.
  toonStenen(bib) {
    this.stenen.forEach((s, i) => {
      const er = i < bib.length;
      s.m.visible = true;
      s.in = er;
      if (er) {
        s.t = bib[i];
        s.m.material = this.materialen(bib[i], i);
        s.m.position.set(BAK.x + (i - (bib.length - 1) / 2) * 0.76, STEEN / 2 + 0.05, BAK.z);
        s.m.rotation.set(0, 0, 0); s.m.scale.setScalar(1);
      } else {
        // Gebruikte stenen staan op de trap van de toren, links en rechts van de glijbaan.
        const hoek = (Math.PI / 180) * [30, -30, 47, -47, 64][i - bib.length];
        s.m.position.set(TOREN.x + 1.48 * Math.sin(hoek), 0.16 + STEEN * 0.21, TOREN.z + 1.48 * Math.cos(hoek));
        s.m.scale.setScalar(0.42); s.m.rotation.set(0, hoek, 0);
      }
    });
  }

  // Alle stenen rollen uit de toren.
  async rol(bib) {
    const K = this.klok;
    this.toonStenen(bib);
    await Promise.all(bib.map((t, i) => {
      const s = this.stenen[i].m;
      const doel = s.position.clone();
      const start = new THREE.Vector3(TOREN.x + (i - 2) * 0.12, 0.7, TOREN.z + 1.1);
      const dr = 2 + (i % 3);
      return K.loop(820 + i * 70, (q) => {
        const z = verloop.uit(q);
        s.position.lerpVectors(start, doel, z);
        s.position.y = doel.y + Math.abs(Math.sin(q * Math.PI * 2.6)) * 0.75 * (1 - q) ** 1.3;
        s.rotation.set((1 - z) * Math.PI * 2 * dr, (1 - z) * (i - 2) * 1.6, (1 - z) * Math.PI * (i % 2 ? 2 : -2));
      }, verloop.recht, i * 80);
    }));
  }

  kaartVoor(c) {
    if (!this.kaartMat.has(c)) {
      const k = this.R.kaarten[c];
      const t = textuur(300, 420, (x, b, h) => tekenKaart(x, b, h, k, this.beeld ? (cc, a, d, e, f) => this.beeld(cc, k, a, d, e, f) : null));
      this.kaartMat.set(c, drukMateriaal(t, { transparent: true, alphaTest: 0.5 }));
    }
    return this.kaartMat.get(c);
  }

  ververs(c) {
    const m = this.kaartMat.get(c);
    if (!m) return;
    const t = m.map; const k = this.R.kaarten[c]; const d = t.image.getContext('2d');
    d.clearRect(0, 0, t.image.width, t.image.height);
    tekenKaart(d, t.image.width, t.image.height, k, this.beeld ? (cc, a, q, e, f) => this.beeld(cc, k, a, q, e, f) : null);
    t.needsUpdate = true;
  }

  async toonOpen(open, { beweeg = true } = {}) {
    await Promise.all(open.map(async (c, i) => {
      const o = this.open[i];
      if (o.c === c) return;
      o.c = c;
      if (beweeg && c >= 0) {
        await this.klok.loop(170, (t) => { o.g.rotation.y = t * Math.PI / 2; }, verloop.recht, i * 90);
        o.m.material = this.kaartVoor(c); o.m.visible = true;
        await this.klok.loop(240, (t) => { o.g.rotation.y = -(1 - t) * Math.PI / 2; }, verloop.uit);
      } else { o.m.visible = c >= 0; if (c >= 0) o.m.material = this.kaartVoor(c); }
    }));
  }
}
export { KLEUR };
