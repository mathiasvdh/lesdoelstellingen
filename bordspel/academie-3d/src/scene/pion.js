// De wandelaar: een papieren figuurtje in de kleur van de speler. Het loopt langs de krachten in een rij.
import * as THREE from 'three';
import { KLEUR, PLAAT, plekX, rijY, rijZ } from './maten.js';
import { verloop } from './tijd.js';

const MAX = 5;
export class Pion {
  constructor(klok) {
    this.klok = klok;
    this.groep = new THREE.Group();
    this.kleur = new THREE.MeshStandardMaterial({ color: KLEUR.speler[0], roughness: 0.85, flatShading: true });
    const licht = new THREE.MeshStandardMaterial({ color: '#fbf3df', roughness: 0.9 });
    const deel = (g, m, y) => { const x = new THREE.Mesh(g, m); x.position.y = y; x.castShadow = true; this.groep.add(x); return x; };
    deel(new THREE.CylinderGeometry(0.2, 0.23, 0.06, 14), licht, 0.03);
    deel(new THREE.ConeGeometry(0.2, 0.52, 9), this.kleur, 0.31);
    deel(new THREE.TorusGeometry(0.085, 0.035, 6, 12).rotateX(Math.PI / 2), licht, 0.49);
    deel(new THREE.SphereGeometry(0.125, 14, 10), licht, 0.61);
    deel(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 5), licht, 0.32).position.x = 0.27;
    this.groep.visible = false;
    this.groep.scale.setScalar(1.15);
  }

  plek(r, i) { return new THREE.Vector3(plekX(Math.min(i, MAX - 1)) + PLAAT.b / 2 + (i >= MAX ? 0.28 : 0.06), rijY(r), rijZ(r) + 0.86); }

  // Zet het figuurtje bij de plaats waar de actie begint.
  async start(kleur, r, i) {
    this.kleur.color.set(KLEUR.speler[kleur]);
    const d = this.plek(r, i);
    this.groep.visible = true;
    await this.klok.loop(320, (t) => { this.groep.position.set(d.x + (1 - t) * 0.8, d.y + Math.sin(t * Math.PI) * 0.6 + (1 - t) * 0.4, d.z); }, verloop.uit);
  }

  // Huppelt naar een andere plaats in de rij.
  async naar(r, i) {
    if (!this.groep.visible) return;
    const a = this.groep.position.clone(); const b = this.plek(r, i); b.x -= 0.5;
    const n = Math.max(1, Math.round(Math.abs(a.x - b.x) / 1.3));
    await this.klok.loop(150 + 110 * n, (t) => { this.groep.position.lerpVectors(a, b, t); this.groep.position.y = b.y + Math.abs(Math.sin(t * Math.PI * n)) * 0.26; this.groep.rotation.z = Math.sin(t * Math.PI * n * 2) * 0.09; }, verloop.recht);
    this.groep.rotation.z = 0;
  }

  async weg() {
    if (!this.groep.visible) return;
    const a = this.groep.position.clone();
    await this.klok.loop(260, (t) => { this.groep.position.set(a.x - t * 0.5, a.y + t * 0.3, a.z); this.groep.scale.setScalar(1.15 * (1 - t) + 0.001); }, verloop.in);
    this.groep.visible = false; this.groep.scale.setScalar(1.15);
  }
}
