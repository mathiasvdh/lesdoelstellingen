// Geknipte vormen in waterverf: alles in de wereld is een vlak papier met zachte wolken verf. Vormen worden per groep
// samengevoegd tot één geometrie met kleur per hoekpunt, zodat een heel decor maar één tekenopdracht kost.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const INKT = new THREE.Color('#2b3a44');
const WIT = new THREE.Color('#f6efe0');

export function teller(a) { return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }

// Zachte ruis die aan alle randen aansluit: b op h beeldpunten, met cx op cy golven.
function ruis(b, h, cx, cy, kans) {
  const g = Array.from({ length: cx * cy }, kans); const uit = new Float32Array(b * h);
  const s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < h; y++) {
    const v = (y / h) * cy; const j = Math.floor(v); const fy = s(v - j); const r0 = (j % cy) * cx; const r1 = ((j + 1) % cy) * cx;
    for (let x = 0; x < b; x++) {
      const u = (x / b) * cx; const i = Math.floor(u); const fx = s(u - i); const k = (i + 1) % cx;
      uit[y * b + x] = (g[r0 + i] * (1 - fx) + g[r0 + k] * fx) * (1 - fy) + (g[r1 + i] * (1 - fx) + g[r1 + k] * fx) * fy;
    }
  }
  return uit;
}

// Papier met verf erop: wolken en een fijne korrel. Eén tegel is 512 beeldpunten.
// Linksonder is de verf effen, voor kleine vormen en randen.
const VLAK = [0.035, 0.035];
let papier = null;
export function papierKorrel() {
  if (papier) return papier;
  const n = 512; const c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'); const kans = teller(7); const d = x.createImageData(n, n);
  const groot = ruis(n, n, 4, 4, kans); const half = ruis(n, n, 11, 11, kans); const klein = ruis(n, n, 37, 37, kans);
  for (let i = 0; i < n * n; i++) {
    const px = i % n; const py = Math.floor(i / n); const ver = Math.min(1, Math.max(0, (Math.hypot(px - 18, py - (n - 18)) - 26) / 60));
    const v = 196 + ver * ((groot[i] - 0.5) * 34 + (half[i] - 0.5) * 20 + (klein[i] - 0.5) * 10) + (kans() - 0.5) * 9;
    d.data[4 * i] = d.data[4 * i + 1] = d.data[4 * i + 2] = v; d.data[4 * i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  papier = new THREE.CanvasTexture(c);
  papier.wrapS = papier.wrapT = THREE.RepeatWrapping;
  papier.colorSpace = THREE.SRGBColorSpace;
  papier.anisotropy = 8;
  return papier;
}
// Zet de textuurplaats van een vorm: wolken in de lengte van de vorm, of effen als ze klein is.
function verfRichting(g, soort) {
  const p = g.attributes.position; const uv = g.attributes.uv; const nm = g.attributes.normal;
  g.computeBoundingBox(); const { min, max } = g.boundingBox; const b = max.x - min.x; const h = max.y - min.y;
  const wat = soort ?? (Math.min(b, h) < 0.42 ? 'geen' : h > b * 1.5 ? 'staand' : 'liggend');
  const ver = (min.x * 0.37 + min.y * 0.61 + b * 0.13) % 1;
  for (let i = 0; i < p.count; i++) {
    if (wat === 'geen' || Math.abs(nm.getZ(i)) < 0.5) uv.setXY(i, ...VLAK);
    else if (wat === 'staand') uv.setXY(i, p.getY(i) * 0.4 + ver, p.getX(i) * 0.4 + ver);
    else uv.setXY(i, p.getX(i) * 0.4 + ver, p.getY(i) * 0.4 + ver);
  }
}

// Lichte wolken verf, doorzichtig, om over een effen vlak te leggen (de lucht, de tafel).
export function wolkTextuur({ breed = 512, hoog = 256, golf = [4, 5], fijn = [9, 14], zaad = 11, drempel = 0.44 } = {}) {
  const c = document.createElement('canvas'); c.width = breed; c.height = hoog;
  const x = c.getContext('2d'); const kans = teller(zaad); const d = x.createImageData(breed, hoog);
  const a = ruis(breed, hoog, ...golf, kans); const b = ruis(breed, hoog, ...fijn, kans);
  for (let i = 0; i < breed * hoog; i++) {
    const v = Math.max(0, a[i] * 0.72 + b[i] * 0.28 - drempel) / (1 - drempel);
    d.data[4 * i] = d.data[4 * i + 1] = d.data[4 * i + 2] = 255; d.data[4 * i + 3] = Math.min(1, v * 1.7) * 255;
  }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function papierMateriaal(o = {}) {
  return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, map: papierKorrel(), color: new THREE.Color(1.3, 1.3, 1.3), ...o });
}

// Voor alles wat gedrukt is: kaarten en lege plaatsen. De kleuren op het scherm blijven dicht bij die van het papier,
// ook in fel licht. sterkte: hoeveel licht het papier terugkaatst.
export function drukMateriaal(t, { sterkte = 0.88, gloed = 0.16, ...o } = {}) {
  return new THREE.MeshStandardMaterial({ map: t, color: new THREE.Color(sterkte, sterkte, sterkte), roughness: 1, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: gloed, ...o });
}

// Verzamelt vormen in één vlak (x naar rechts, y omhoog) en geeft één mesh.
export class Knipsel {
  // zacht: hoeveel papier er door de verf komt, van 0 tot 1.
  constructor(dikte = 0.05, zacht = 0.1) {
    this.dikte = dikte; this.zacht = zacht;
    this.g = [];
  }

  // vorm: THREE.Shape. z: plaats naar voren. kleur: voorkant; de randen zijn een donkerder tint van dezelfde kleur.
  // wolken: 'liggend', 'staand', 'geen' of niets (dan volgt het uit de vorm).
  vorm(vorm, kleur, z = 0, dikte = this.dikte, plaats = null, wolken = undefined) {
    const g = new THREE.ExtrudeGeometry(vorm, { depth: dikte, bevelEnabled: false, curveSegments: 14 });
    const k = new THREE.Color(kleur).lerp(WIT, this.zacht);
    const r = k.clone().lerp(INKT, 0.4);
    const n = g.attributes.position.count;
    const kl = new Float32Array(n * 3);
    for (const gr of g.groups) {
      const c = gr.materialIndex === 0 ? k : r;
      for (let i = gr.start; i < gr.start + gr.count; i++) { kl[3 * i] = c.r; kl[3 * i + 1] = c.g; kl[3 * i + 2] = c.b; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(kl, 3));
    g.clearGroups();
    verfRichting(g, wolken);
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
