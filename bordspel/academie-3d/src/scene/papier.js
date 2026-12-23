// Gesneden vormen: alles in de wereld is geknipt, gelaagd en bedrukt als een linosnede. Vormen worden per groep
// samengevoegd tot één geometrie met kleur per hoekpunt, zodat een heel decor maar één tekenopdracht kost.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const INKT = new THREE.Color('#2b2530');

// Een lensvormige snede van een guts.
export function snede(x, px, py, h, l, d) {
  const c = Math.cos(h); const s = Math.sin(h); const a = [px - c * l / 2, py - s * l / 2]; const b = [px + c * l / 2, py + s * l / 2];
  x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(px - s * d, py + c * d, ...b); x.quadraticCurveTo(px + s * d, py - c * d, ...a); x.fill();
}
export function teller(a) { return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }

// Drukvlak met lichte en donkere gutssneden in de lengte (naar rechts). Eén tegel is 512 beeldpunten.
// Linksonder blijft een vak zonder sneden, voor kleine vormen en randen.
const VLAK = [0.035, 0.035];
let druk = null;
export function papierKorrel() {
  if (druk) return druk;
  const n = 512;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const x = c.getContext('2d');
  const kans = teller(7);
  const d = x.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = 196 + kans() * 8; d.data[4 * i] = v; d.data[4 * i + 1] = v; d.data[4 * i + 2] = v; d.data[4 * i + 3] = 255; }
  x.putImageData(d, 0, 0);
  const rijen = 13; const stap = n / rijen;
  for (let j = 0; j < rijen; j++) {
    for (let u = (j % 2) * 46 + kans() * 20; u < n; u += 78 + kans() * 26) {
      const y = (j + 0.5) * stap + (kans() - 0.5) * 12; const l = 34 + kans() * 62; const donker = kans() < 0.13;
      if (u < 90 && y > n - 60) continue;
      x.fillStyle = donker ? 'rgba(43,37,48,.85)' : '#fff';
      for (const dx of [-n, 0, n]) snede(x, u + dx, y, (kans() - 0.5) * 0.16, donker ? l * 0.45 : l, donker ? 4 : 5 + kans() * 3.5);
    }
  }
  druk = new THREE.CanvasTexture(c);
  druk.wrapS = druk.wrapT = THREE.RepeatWrapping;
  druk.colorSpace = THREE.SRGBColorSpace;
  druk.anisotropy = 8;
  return druk;
}
// Zet de textuurplaats van een vorm: sneden in de lengte van de vorm, of geen sneden als ze klein is.
function snijRichting(g, soort) {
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

// Alleen de sneden, doorzichtig, om over een effen vlak te leggen (de lucht, de tafel).
export function snedeTextuur({ breed = 1024, hoog = 512, rijen = 9, kleur = '#fff', lang = [40, 130], dik = [5, 9], ruimte = 150, zaad = 11, golf = 0.1 } = {}) {
  const c = document.createElement('canvas'); c.width = breed; c.height = hoog;
  const x = c.getContext('2d'); const kans = teller(zaad); x.fillStyle = kleur;
  for (let j = 0; j < rijen; j++) for (let u = (j % 2) * ruimte * 0.5 + kans() * 30; u < breed; u += ruimte * (0.75 + kans() * 0.6)) {
    const y = (j + 0.5) * hoog / rijen + (kans() - 0.5) * hoog / rijen * 0.5; const h = (kans() - 0.5) * golf * 2; const l = lang[0] + kans() * (lang[1] - lang[0]); const d = dik[0] + kans() * (dik[1] - dik[0]);
    for (const dx of [-breed, 0, breed]) snede(x, u + dx, y, h, l, d);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function papierMateriaal(o = {}) {
  return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, map: papierKorrel(), color: new THREE.Color(1.3, 1.3, 1.3), ...o });
}

// Verzamelt vormen in één vlak (x naar rechts, y omhoog) en geeft één mesh.
export class Knipsel {
  constructor(dikte = 0.05) {
    this.dikte = dikte;
    this.g = [];
  }

  // vorm: THREE.Shape. z: plaats naar voren. kleur: voorkant; de randen zijn in inkt, zoals de omtrek in een linosnede.
  // sneden: 'liggend', 'staand', 'geen' of niets (dan volgt het uit de vorm).
  vorm(vorm, kleur, z = 0, dikte = this.dikte, plaats = null, sneden = undefined) {
    const g = new THREE.ExtrudeGeometry(vorm, { depth: dikte, bevelEnabled: false, curveSegments: 14 });
    const k = new THREE.Color(kleur);
    const r = k.clone().lerp(INKT, 0.78);
    const n = g.attributes.position.count;
    const kl = new Float32Array(n * 3);
    for (const gr of g.groups) {
      const c = gr.materialIndex === 0 ? k : r;
      for (let i = gr.start; i < gr.start + gr.count; i++) { kl[3 * i] = c.r; kl[3 * i + 1] = c.g; kl[3 * i + 2] = c.b; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(kl, 3));
    g.clearGroups();
    snijRichting(g, sneden);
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
