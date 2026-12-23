// Papieren vormen: alles in de wereld is geknipt en gelaagd. Vormen worden per groep samengevoegd tot
// één geometrie met kleur per hoekpunt, zodat een heel decor maar één tekenopdracht kost.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const wit = new THREE.Color('#fffdf6');

// Lichte korrel zodat vlakken als papier ogen.
let korrel = null;
export function papierKorrel() {
  if (korrel) return korrel;
  const n = 256;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d');
  const d = x.createImageData(n, n);
  let a = 7;
  const kans = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  for (let i = 0; i < n * n; i++) {
    const v = 243 + kans() * 12;
    d.data[4 * i] = v; d.data[4 * i + 1] = v; d.data[4 * i + 2] = v; d.data[4 * i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  x.globalAlpha = 0.05;
  for (let i = 0; i < 240; i++) {
    x.strokeStyle = kans() < 0.5 ? '#000' : '#fff';
    x.beginPath();
    const px = kans() * n; const py = kans() * n; const h = kans() * 6.3; const l = 4 + kans() * 14;
    x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(h) * l * 0.5 + 2, py + Math.sin(h) * l * 0.5, px + Math.cos(h) * l, py + Math.sin(h) * l);
    x.stroke();
  }
  korrel = new THREE.CanvasTexture(c);
  korrel.wrapS = korrel.wrapT = THREE.RepeatWrapping;
  korrel.colorSpace = THREE.SRGBColorSpace;
  korrel.repeat.set(0.35, 0.35);
  return korrel;
}

export function papierMateriaal(o = {}) {
  return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, map: papierKorrel(), ...o });
}

// Verzamelt vormen in één vlak (x naar rechts, y omhoog) en geeft één mesh.
export class Knipsel {
  constructor(dikte = 0.05) {
    this.dikte = dikte;
    this.g = [];
  }

  // vorm: THREE.Shape. z: plaats naar voren. kleur: voorkant; de randen zijn lichter, zoals gesneden papier.
  vorm(vorm, kleur, z = 0, dikte = this.dikte, plaats = null) {
    const g = new THREE.ExtrudeGeometry(vorm, { depth: dikte, bevelEnabled: false, curveSegments: 14 });
    const k = new THREE.Color(kleur);
    const r = k.clone().lerp(wit, 0.38);
    const n = g.attributes.position.count;
    const kl = new Float32Array(n * 3);
    for (const gr of g.groups) {
      const c = gr.materialIndex === 0 ? k : r;
      for (let i = gr.start; i < gr.start + gr.count; i++) { kl[3 * i] = c.r; kl[3 * i + 1] = c.g; kl[3 * i + 2] = c.b; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(kl, 3));
    g.clearGroups();
    g.translate(0, 0, z);
    if (plaats) g.applyMatrix4(plaats);
    this.g.push(g);
    return this;
  }

  recht(x, y, b, h, kleur, z = 0, dikte) {
    const s = new THREE.Shape();
    s.moveTo(x, y); s.lineTo(x + b, y); s.lineTo(x + b, y + h); s.lineTo(x, y + h); s.closePath();
    return this.vorm(s, kleur, z, dikte);
  }

  veelhoek(punten, kleur, z = 0, dikte) {
    const s = new THREE.Shape();
    punten.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    return this.vorm(s, kleur, z, dikte);
  }

  cirkel(x, y, r, kleur, z = 0, dikte) {
    const s = new THREE.Shape();
    s.absarc(x, y, r, 0, Math.PI * 2, false);
    return this.vorm(s, kleur, z, dikte);
  }

  // Rechthoek met halfronde bovenkant.
  boog(x, y, b, h, kleur, z = 0, dikte) {
    return this.vorm(boogVorm(x, y, b, h), kleur, z, dikte);
  }

  // Spitsboog.
  spits(x, y, b, h, kleur, z = 0, dikte) {
    return this.vorm(spitsVorm(x, y, b, h), kleur, z, dikte);
  }

  // Vloeiende heuvellijn door punten, gesloten naar beneden tot y0.
  heuvel(punten, y0, kleur, z = 0, dikte) {
    const s = new THREE.Shape();
    s.moveTo(punten[0][0], y0);
    s.lineTo(punten[0][0], punten[0][1]);
    s.splineThru(punten.slice(1).map((p) => new THREE.Vector2(p[0], p[1])));
    s.lineTo(punten[punten.length - 1][0], y0);
    s.closePath();
    return this.vorm(s, kleur, z, dikte);
  }

  // Boomkroon: een wolk van cirkelbogen.
  wolk(x, y, b, h, kleur, z = 0, n = 7, dikte) {
    const s = new THREE.Shape();
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      const px = x + (b / 2) * Math.cos(a);
      const py = y + (h / 2) * Math.sin(a);
      if (!i) s.moveTo(px, py);
      else {
        const m = ((i - 0.5) / n) * Math.PI * 2;
        s.quadraticCurveTo(x + b * 0.72 * Math.cos(m), y + h * 0.72 * Math.sin(m), px, py);
      }
    }
    return this.vorm(s, kleur, z, dikte);
  }

  mesh(materiaal, { schaduw = true } = {}) {
    const g = mergeGeometries(this.g, false);
    for (const x of this.g) x.dispose();
    this.g = [];
    const m = new THREE.Mesh(g, materiaal);
    m.castShadow = schaduw;
    m.receiveShadow = true;
    return m;
  }
}

export function boogVorm(x, y, b, h) {
  const s = new THREE.Shape();
  const r = b / 2;
  s.moveTo(x, y); s.lineTo(x + b, y); s.lineTo(x + b, y + h - r);
  s.absarc(x + r, y + h - r, r, 0, Math.PI, false);
  s.lineTo(x, y);
  return s;
}
export function spitsVorm(x, y, b, h) {
  const s = new THREE.Shape();
  const k = h - b * 0.86;
  s.moveTo(x, y); s.lineTo(x + b, y); s.lineTo(x + b, y + k);
  s.quadraticCurveTo(x + b, y + k + b * 0.55, x + b / 2, y + h);
  s.quadraticCurveTo(x, y + k + b * 0.55, x, y + k);
  s.lineTo(x, y);
  return s;
}
export const gat = (s, ...h) => { s.holes.push(...h); return s; };
export function rechtVorm(x, y, b, h) {
  const s = new THREE.Shape();
  s.moveTo(x, y); s.lineTo(x + b, y); s.lineTo(x + b, y + h); s.lineTo(x, y + h); s.closePath();
  return s;
}
export function rondVorm(x, y, b, h, r) {
  const s = new THREE.Shape();
  s.moveTo(x + r, y); s.lineTo(x + b - r, y); s.absarc(x + b - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + b, y + h - r); s.absarc(x + b - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
