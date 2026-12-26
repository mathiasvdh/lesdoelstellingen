// Een spelersbord: vijftien plaatsen met plaquettes, boeken, bewaarde ideeën en geciteerde kaarten.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BOEKKOST, OPBRENGST, RUIL } from '../engine/motor.js';
import { KLEUR, PLAAT, plekX, rijY, rijZ } from './maten.js';
import { drukMateriaal } from './papier.js';
import { PLAAT_PX, tekenIdee, tekenPlaat, tekenPlek, textuur } from './plaat.js';
import { IDEETEKEN } from '../data/tekst.js';
import { verloop } from './tijd.js';

const BOEKKLEUR = ['#d9553f', '#2f6fb0', '#e6ab2e', '#3d8f6b', '#7d4f94', '#e8e0cc', '#c26a33', '#34626e'];
// Op een geschilderd bord valt een crème boek weg tegen papier en licht hout.
const ROOMWIT = 5; const WIJNROOD = '#94384f';

function boekGeo(kleur) {
  const verf = (g, k) => {
    const c = new THREE.Color(k); const n = g.attributes.position.count; const a = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) { a[3 * i] = c.r; a[3 * i + 1] = c.g; a[3 * i + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
  };
  const b = 0.19; const h = 0.5; const d = 0.36;
  const delen = [
    verf(new THREE.BoxGeometry(0.03, h, d).translate(-b / 2 + 0.015, 0, 0), kleur),
    verf(new THREE.BoxGeometry(0.03, h, d).translate(b / 2 - 0.015, 0, 0), kleur),
    verf(new THREE.BoxGeometry(b, h, 0.035).translate(0, 0, d / 2 - 0.0175), kleur),
    verf(new THREE.BoxGeometry(b - 0.05, h - 0.05, d - 0.04).translate(0, 0, -0.01), '#fbf6e8'),
    verf(new THREE.BoxGeometry(b + 0.004, 0.03, 0.02).translate(0, 0.15, d / 2 - 0.006), '#fff3cf'),
    verf(new THREE.BoxGeometry(b + 0.004, 0.03, 0.02).translate(0, -0.15, d / 2 - 0.006), '#fff3cf'),
  ];
  const g = mergeGeometries(delen);
  g.translate(0, h / 2, 0);
  return g;
}

// Vast toeval per plaats, zodat boeken altijd even scheef blijven staan.
const scheef = (a) => ((Math.sin(a * 127.1 + 31.7) * 43758.5453) % 1 + 1) % 1 - 0.5;

export class Bord {
  constructor({ klok, R, beeld, stijl = null }) {
    this.klok = klok; this.R = R; this.beeld = beeld;
    this.groep = new THREE.Group();
    this.zij = new THREE.MeshStandardMaterial({ color: '#fff7e4', roughness: 0.95 });
    this.niets = new THREE.MeshBasicMaterial({ visible: false });
    this.geo = new THREE.BoxGeometry(PLAAT.b, PLAAT.h, 0.055);
    this.geo.translate(0, PLAAT.h / 2, 0);
    this.boekGeo = BOEKKLEUR.map(boekGeo); this.boekWissel = [this.boekGeo[ROOMWIT], boekGeo(WIJNROOD)];
    this.boekMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 });
    this.muntGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.05, 24).rotateX(Math.PI / 2);
    this.velGeo = new THREE.BoxGeometry(PLAAT.b * 0.94, PLAAT.h * 0.9, 0.02).translate(0, PLAAT.h * 0.45, 0);
    this.plaatMat = new Map();
    this.plek = [];
    for (let r = 0; r < 3; r++) {
      const rij = [];
      for (let i = 0; i < 5; i++) {
        const scharnier = new THREE.Group();
        scharnier.position.set(plekX(i), rijY(r) + 0.05, rijZ(r) + 0.05);
        scharnier.rotation.x = -PLAAT.helling;
        const leeg = new THREE.Mesh(this.geo, this.zij);
        leeg.receiveShadow = true; leeg.castShadow = true;
        scharnier.add(leeg);
        this.groep.add(scharnier);
        rij.push({ r, i, scharnier, leeg, c: -1, plaat: null, boeken: [], munten: [], vellen: [], soort: 0 });
      }
      this.plek.push(rij);
    }
    this.zetStijl(stijl);
  }

  // De munten van bewaarde ideeën en de geciteerde kaarten. Op een geschilderd bord krijgen ze een donkere rand, zodat ze overal
  // afsteken: op hout, op steen en op papier.
  losseStukken(v) {
    this.muntMat = IDEETEKEN.map((t, i) => {
      const x = textuur(128, 128, (c, b) => {
        c.fillStyle = KLEUR.idee[i]; c.fillRect(0, 0, b, b); tekenIdee(c, t, b / 2, b / 2, b);
        if (v) { c.strokeStyle = '#3a3030'; c.lineWidth = 15; c.beginPath(); c.arc(b / 2, b / 2, 58, 0, Math.PI * 2); c.stroke(); }
      });
      x.center.set(0.5, 0.5); x.rotation = Math.PI / 2; // zo staat het teken recht op de munt
      const rand = new THREE.MeshStandardMaterial({ color: v ? '#3a3030' : KLEUR.idee[i], roughness: 0.6 });
      const vlak = new THREE.MeshStandardMaterial({ map: x, roughness: 0.6, emissive: '#ffffff', emissiveMap: x, emissiveIntensity: 0.25 });
      return [rand, vlak, vlak];
    });
    this.velMat = ['#fffaf0', '#dfe9ea'].map((k) => new THREE.MeshStandardMaterial(v ? { map: textuur(256, 168, (c, b, h) => { c.fillStyle = k; c.fillRect(0, 0, b, h); c.strokeStyle = 'rgba(84,62,50,.8)'; c.lineWidth = 4; c.strokeRect(2, 2, b - 4, h - 4); }), roughness: 0.95 } : { color: k, roughness: 0.95 }));
  }

  // De lege plaatsen: effen, of zoals het gekozen bord ze tekent.
  zetStijl(v) {
    this.stijl = v;
    const weg = [...(this.muntMat ?? []).flat(), ...(this.velMat ?? [])]; const boek = this.boekGeo[ROOMWIT];
    this.losseStukken(v); this.boekGeo[ROOMWIT] = this.boekWissel[v ? 1 : 0];
    for (const q of this.plek.flat()) {
      q.munten.forEach((m, j) => { m.material = this.muntMat[q.soort]; this.zetMunt(q, m, j); });
      q.vellen.forEach((m, j) => { m.material = this.velMat[j % 2]; this.zetVel(q, m, j); });
      for (const m of q.boeken) if (m.geometry === boek) m.geometry = this.boekGeo[ROOMWIT];
    }
    for (const m of weg) { m.map?.dispose(); m.dispose(); }
    for (const { r, i, leeg } of this.plek.flat()) {
      for (const m of leeg.children.slice()) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); leeg.remove(m); }
      if (Array.isArray(leeg.material) && leeg.material[4]?.map) { leeg.material[4].map.dispose(); leeg.material[4].dispose(); }
      const wat = { opbrengst: OPBRENGST[r][i], ruil: RUIL[i], kost: BOEKKOST[i] };
      const t = textuur(...PLAAT_PX, (c, b, h) => (v ? v.plek(c, b, h, r, i, wat) : tekenPlek(c, b, h, r, i, wat)));
      if (!v) { leeg.material = this.materialen(t, { sterkte: 0.76, gloed: 0.06 }); continue; }
      // Papier waar je doorheen kijkt (glas) werpt geen schaduw. Een voorwerp met een eigen vorm wel.
      leeg.material = v.dicht ? [this.zij, this.zij, this.zij, this.zij, this.zij, this.zij] : this.niets;
      const op = new THREE.Mesh(new THREE.PlaneGeometry(PLAAT.b, PLAAT.h), drukMateriaal(t, { transparent: true, sterkte: 0.58, gloed: 0.36, ...(v.vorm ? { alphaTest: 0.4 } : {}) }));
      op.position.set(0, PLAAT.h / 2, 0.031); op.receiveShadow = true; op.castShadow = !!v.vorm; leeg.add(op);
    }
  }

  materialen(t, licht) {
    return [this.zij, this.zij, this.zij, this.zij, drukMateriaal(t, licht), this.zij];
  }

  plaatVoor(c) {
    if (!this.plaatMat.has(c)) {
      const k = this.R.kaarten[c];
      const t = textuur(...PLAAT_PX, (x, b, h) => tekenPlaat(x, b, h, k, this.beeld ? (cc, a, d, e, f) => this.beeld(cc, k, a, d, e, f) : null));
      this.plaatMat.set(c, this.materialen(t));
    }
    return this.plaatMat.get(c);
  }

  // Texturen opnieuw tekenen (als lettertypes of portretten later binnen zijn).
  ververs(c) {
    const m = this.plaatMat.get(c);
    if (!m) return;
    const k = this.R.kaarten[c];
    const t = m[4].map;
    const d = t.image.getContext('2d');
    d.clearRect(0, 0, t.image.width, t.image.height);
    tekenPlaat(d, t.image.width, t.image.height, k, this.beeld ? (cc, a, q, e, f) => this.beeld(cc, k, a, q, e, f) : null);
    t.needsUpdate = true;
  }

  soortVan(k) {
    const op = k.kracht && k.kracht.op.find((o) => (o.o === 'bewaar' || o.o === 'gooi' || o.bewaar) && o.t !== undefined);
    return op ? (Array.isArray(op.t) ? op.t[0] : op.t === '*' ? 0 : op.t) : 0;
  }

  // Zet de rijen van een speler neer. Verschillen met wat er al ligt, bewegen (als dat gevraagd is).
  async toon(rijen, { beweeg = true } = {}) {
    const p = [];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) p.push(this.zetPlek(this.plek[r][i], rijen[r][i] || null, beweeg, p.length));
    await Promise.all(p);
  }

  async zetPlek(q, x, beweeg) {
    const c = x ? x.c : -1;
    const K = this.klok;
    if (q.c !== c) {
      if (q.plaat) { q.scharnier.remove(q.plaat); q.plaat = null; }
      for (const m of [...q.boeken, ...q.munten]) this.groep.remove(m);
      for (const m of q.vellen) q.scharnier.remove(m);
      q.boeken = []; q.munten = []; q.vellen = [];
      q.c = c;
      if (c >= 0) {
        const m = new THREE.Mesh(this.geo, this.plaatVoor(c));
        m.castShadow = true; m.receiveShadow = true;
        m.position.z = 0.06;
        q.plaat = m; q.soort = this.soortVan(this.R.kaarten[c]);
        q.scharnier.add(m);
        if (beweeg) {
          await K.loop(560, (t) => { m.position.set(0, (1 - t) * 3.4, 0.06 + (1 - t) * 1.6); m.rotation.set((1 - t) * 0.9, 0, (1 - t) * -0.35); }, verloop.uit);
        }
      }
    }
    if (c < 0) return;
    const p = [];
    this.tel(q.boeken, x.e, () => this.nieuwBoek(q), (m) => this.groep.remove(m), (m, j) => {
      const doel = this.boekPlek(q, j);
      m.position.copy(doel); m.rotation.set(0, scheef(q.r * 50 + q.i * 7 + j) * 0.5, scheef(q.r * 31 + q.i * 13 + j) * 0.1);
      if (beweeg) p.push(K.loop(420, (t) => { m.position.y = doel.y + (1 - t) * 2.6; m.rotation.x = (1 - t) * 1.4; }, verloop.stuit, 90 * p.length));
    }, beweeg, p);
    this.tel(q.munten, Math.min(x.b, 6), () => { const m = new THREE.Mesh(this.muntGeo, this.muntMat[q.soort]); m.castShadow = true; this.groep.add(m); return m; }, (m) => this.groep.remove(m), (m, j) => {
      const y = this.zetMunt(q, m, j);
      if (beweeg) p.push(K.loop(460, (t) => { m.position.y = y + (1 - t) * 2.2; m.rotation.y = (1 - t) * 6; }, verloop.uit, 90 * p.length));
    }, beweeg, p);
    this.tel(q.vellen, Math.min(x.g.length, 5), () => { const m = new THREE.Mesh(this.velGeo, this.velMat[q.vellen.length % 2]); m.castShadow = true; q.scharnier.add(m); return m; }, (m) => q.scharnier.remove(m), (m, j) => {
      const y = this.zetVel(q, m, j);
      if (beweeg) p.push(K.loop(420, (t) => { m.position.y = y + (1 - t) * 1.5; }, verloop.uit, 90 * p.length));
    }, beweeg, p);
    await Promise.all(p);
  }

  // Brengt een lijst meshes op het juiste aantal.
  tel(lijst, n, maak, weg, plaats) {
    while (lijst.length > n) weg(lijst.pop());
    while (lijst.length < n) { const m = maak(); lijst.push(m); plaats(m, lijst.length - 1); }
  }

  // De plaats van de j-de munt en van de j-de geciteerde kaart. Op een geschilderd bord zijn munten wat groter en steken de kaarten
  // wat verder uit, want daar is de achtergrond drukker. Geeft de hoogte.
  zetMunt(q, m, j) {
    const g = this.stijl ? 1.2 : 1; const rij = Math.floor(j / 3); const y = rijY(q.r) + 0.2 * g + rij * (this.stijl ? 0.25 : 0.34);
    m.position.set(plekX(q.i) + PLAAT.b / 2 - 0.24 * g - (j % 3) * 0.3, y, rijZ(q.r) + 0.62 - rij * 0.12 - (j % 3) * 0.02); m.rotation.set(-0.42, 0, 0); m.scale.setScalar(g);
    return y;
  }

  zetVel(q, m, j) {
    const y = 0.2 + j * 0.085 + (this.stijl ? 0.045 : 0);
    m.position.set(scheef(j + q.i) * 0.08, y, 0.01 - j * 0.024); m.rotation.z = scheef(j * 3 + q.r) * 0.06;
    return y;
  }

  nieuwBoek(q) {
    const nr = (q.r * 11 + q.i * 5 + q.boeken.length * 3) % this.boekGeo.length;
    const m = new THREE.Mesh(this.boekGeo[nr], this.boekMat);
    m.castShadow = true; m.receiveShadow = true;
    this.groep.add(m);
    return m;
  }

  boekPlek(q, j) {
    return new THREE.Vector3(plekX(q.i) - PLAAT.b / 2 + 0.17 + j * 0.245, rijY(q.r), rijZ(q.r) + 0.6);
  }

  // Alle borden kantelen om en tonen de academie van een andere speler.
  async wissel(rijen, { beweeg = true } = {}) {
    if (!beweeg) return this.toon(rijen, { beweeg: false });
    const los = () => { for (const rij of this.plek) for (const q of rij) for (const m of [...q.boeken, ...q.munten]) m.visible = false; };
    los();
    const p = [];
    for (let i = 0; i < 5; i++) for (let r = 0; r < 3; r++) {
      const q = this.plek[r][i];
      p.push((async () => {
        await this.klok.loop(230, (t) => { q.scharnier.rotation.x = -PLAAT.helling - t * 1.05; }, verloop.recht, i * 55 + r * 30);
        await this.zetPlek(q, rijen[r][i] || null, false);
        await this.klok.loop(300, (t) => { q.scharnier.rotation.x = -PLAAT.helling - (1 - t) * 1.05; }, verloop.terug);
      })());
    }
    await Promise.all(p);
    return undefined;
  }

  // Laat een plaquette even opveren als haar kracht werkt.
  async klop(r, i) {
    const q = this.plek[r][i];
    const m = q.plaat || q.leeg;
    await this.klok.loop(420, (t) => { const h = Math.sin(t * Math.PI); m.position.z = 0.06 + h * 0.42; m.position.y = h * 0.16; m.scale.setScalar(1 + h * 0.06); }, verloop.recht);
    m.position.set(0, 0, q.plaat ? 0.06 : 0); m.scale.setScalar(1);
  }

  // Hoekpunten van een plaats, om er een knop overheen te leggen.
  hoeken(r, i) {
    const s = this.plek[r][i].scharnier;
    s.updateWorldMatrix(true, false);
    const b = PLAAT.b / 2 + 0.03; const h = PLAAT.h;
    return [[-b, h + 0.03, 0.08], [b, h + 0.03, 0.08], [b, -0.03, 0.08], [-b, -0.03, 0.08]].map((v) => new THREE.Vector3(...v).applyMatrix4(s.matrixWorld));
  }
}
