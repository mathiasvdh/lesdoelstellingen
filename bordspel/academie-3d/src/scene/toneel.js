// Het papieren theater: drie terrassen (Lezen, Schrijven, Spreken) en een decor dat bij elke ronde wisselt.
import * as THREE from 'three';
import { Knipsel, boogVorm, drukMateriaal, papierMateriaal, wolkTextuur } from './papier.js';
import { RIJNAAM } from '../data/tekst.js';
import { tekenIcoon } from '../ui/iconen.js';
import { prentMateriaal } from './borden.js';
import { DIEP, KLEUR, LINKS, RECHTS, STAP, rijY, rijZ } from './maten.js';

const lijst = (n, f) => Array.from({ length: n }, (_, i) => f(i));

// --- bedrukt papier voor vloeren en stootborden ------------------------------------------------

function doek(b, h, teken) {
  const c = document.createElement('canvas');
  c.width = b; c.height = h;
  teken(c.getContext('2d'), b, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function tint(hex, f) {
  const c = new THREE.Color(hex);
  const w = f > 0 ? new THREE.Color('#fff8ea') : new THREE.Color('#0e2028');
  return `#${c.lerp(w, Math.abs(f)).getHexString()}`;
}
let zaad = 11;
const kans = () => { zaad = (zaad * 48271) % 2147483647; return zaad / 2147483647; };

// De kleur van een rij, bleker voor grote vlakken. Zo blijven de denkers op de vloer het eerste wat je ziet.
const bleek = [0.34, 0.36, 0.32].map((f, r) => tint(KLEUR.rij[r], f));
const vloer = [
  // Lezen: visgraatparket
  () => doek(512, 512, (c, b) => {
    c.fillStyle = bleek[0]; c.fillRect(0, 0, b, b);
    const u = 64;
    for (let y = -2; y < 10; y++) for (let x = -2; x < 10; x++) {
      c.save();
      c.translate(x * u, y * u);
      const om = (x + y) % 2 === 0;
      c.fillStyle = tint(bleek[0], (kans() - 0.5) * 0.12);
      if (om) c.fillRect(1, 1, 2 * u - 2, u / 2 - 2); else c.fillRect(1, 1, u / 2 - 2, 2 * u - 2);
      c.restore();
    }
  }),
  // Schrijven: planken
  () => doek(512, 512, (c, b) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = tint(bleek[1], (kans() - 0.5) * 0.1); c.fillRect(0, i * 64, b, 64);
      c.fillStyle = tint(bleek[1], -0.12); c.fillRect(0, i * 64, b, 2);
      const x = kans() * b; c.fillRect(x, i * 64, 2, 64); c.fillRect((x + 260) % b, i * 64, 2, 64);
    }
  }),
  // Spreken: gras
  () => doek(512, 512, (c, b) => {
    c.fillStyle = bleek[2]; c.fillRect(0, 0, b, b);
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = tint(bleek[2], (kans() - 0.45) * 0.24); c.lineWidth = 2.5; c.lineCap = 'round';
      const x = kans() * b; const y = kans() * b;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (kans() - 0.5) * 6, y - 7 - kans() * 6); c.stroke();
    }
  }),
];
const stootbord = [
  // Boekenruggen
  () => doek(2048, 128, (c, b, h) => {
    c.fillStyle = tint(KLEUR.rij[0], -0.24); c.fillRect(0, 0, b, h);
    const kl = ['#d98d78', '#e6c583', '#f1ead8', '#7fb0ac', '#a38aa6', '#8a9fc0', '#bcc890', '#d3aa88'];
    let x = 4;
    while (x < b - 26) {
      const w = 13 + kans() * 20; const g = h * (0.62 + kans() * 0.3);
      c.fillStyle = kl[Math.floor(kans() * kl.length)]; c.fillRect(x, h - g, w, g);
      c.fillStyle = 'rgba(255,255,255,.34)'; c.fillRect(x + 2, h - g + 10, w - 4, 3); c.fillRect(x + 2, h - 18, w - 4, 3);
      x += w + 2; if (kans() < 0.06) x += 16;
    }
  }),
  // Handschrift
  () => doek(2048, 128, (c, b, h) => {
    c.fillStyle = '#f4e6cf'; c.fillRect(0, 0, b, h);
    c.strokeStyle = 'rgba(147,64,42,.4)'; c.lineWidth = 3; c.lineCap = 'round';
    for (let r = 0; r < 3; r++) {
      let x = 20; const y = 34 + r * 34;
      while (x < b - 60) {
        const w = 30 + kans() * 70;
        c.beginPath(); c.moveTo(x, y);
        for (let i = x; i < x + w; i += 9) c.quadraticCurveTo(i + 3, y - 7 - kans() * 15, i + 9, y + (kans() - 0.5) * 4);
        c.stroke();
        x += w + 18;
      }
    }
  }),
  // Meander
  () => doek(2048, 128, (c, b, h) => {
    c.fillStyle = '#efe6cf'; c.fillRect(0, 0, b, h);
    c.strokeStyle = tint(KLEUR.rijDonker[2], 0.42); c.lineWidth = 8; c.lineJoin = 'miter';
    const u = 64;
    c.beginPath(); c.moveTo(0, 104);
    for (let x = 0; x < b; x += u) {
      c.lineTo(x + 4, 104); c.lineTo(x + 4, 28); c.lineTo(x + 50, 28); c.lineTo(x + 50, 82); c.lineTo(x + 27, 82); c.lineTo(x + 27, 56); c.moveTo(x + 4, 104); c.lineTo(x + u + 4, 104);
    }
    c.stroke();
    c.fillStyle = tint(KLEUR.rijDonker[2], 0.42); c.fillRect(0, 8, b, 6); c.fillRect(0, 116, b, 6);
  }),
];

// Een naambord: een open boek, een vel op een schrijfplank of een tekstballon, met een rand in de kleur van de rij. Het staat links
// op elke trede, even schuin als de plaatsen. In het spel ligt er een knop met de naam en de opbrengst overheen. Op het
// startscherm zijn er geen knoppen: dan staat de naam op het bord zelf.
const NAAM = { x: -7.02, y: 0.1, z: 0.2, helling: 0.52, b: 0.89, o: -0.03, h: 1.28, maat: 0.97 };
function naambord(stijl, r) {
  const beeld = stijl.decor.naam[r];
  const t = doek(beeld.width, beeld.height, () => {}); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  const teken = (metNaam) => {
    const c = t.image.getContext('2d'); const { width: b, height: h } = t.image;
    c.clearRect(0, 0, b, h); c.drawImage(beeld, 0, 0);
    if (metNaam) {
      c.font = '700 44px Vollkorn, serif'; c.textBaseline = 'middle'; c.textAlign = 'left';
      const g = 54; const w = c.measureText(RIJNAAM[r]).width; const x = (b - w - g - 12) / 2; const y = h * 0.485;
      c.fillStyle = KLEUR.rijDonker[r]; c.beginPath(); c.roundRect(x, y - g / 2, g, g, 11); c.fill();
      tekenIcoon(c, `r${r}`, x + g / 2, y, 38, '#fff'); c.fillStyle = KLEUR.inkt; c.fillText(RIJNAAM[r], x + g + 12, y + 3);
    }
    t.needsUpdate = true;
  };
  teken(false);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.04 * NAAM.maat, 1.54 * NAAM.maat).translate(0, 0.65 * NAAM.maat, 0), drukMateriaal(t, { alphaTest: 0.5, sterkte: 0.5, gloed: 0.46 }));
  m.position.set(NAAM.x, rijY(r) + NAAM.y, rijZ(r) + NAAM.z); m.rotation.x = -NAAM.helling; m.castShadow = true;
  m.userData.naam = teken;
  return m;
}
// De hoeken van een naambord in de wereld, om er een knop overheen te leggen.
export function naamhoeken(r) {
  return [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([x, y]) => {
    const h = NAAM.o + y * (NAAM.h - NAAM.o);
    return new THREE.Vector3(NAAM.x + x * NAAM.b, rijY(r) + NAAM.y + h * Math.cos(NAAM.helling), rijZ(r) + NAAM.z - h * Math.sin(NAAM.helling));
  });
}

// stijl: een geschilderd bord in plaats van de effen kleuren, zie borden.js.
export function maakTerrassen(stijl = null) {
  const g = new THREE.Group();
  const breed = RECHTS - LINKS;
  const verf = stijl && prentMateriaal(stijl);
  for (let r = 0; r < 3; r++) {
    const y = rijY(r);
    const vl = verf ? null : vloer[r]();
    if (vl) vl.repeat.set(breed / 3.2, DIEP / 3.2);
    const boven = new THREE.Mesh(new THREE.PlaneGeometry(breed, DIEP), verf || new THREE.MeshStandardMaterial({ map: vl, roughness: 0.95 }));
    boven.rotation.x = -Math.PI / 2;
    boven.position.set((LINKS + RECHTS) / 2, y, rijZ(r));
    boven.receiveShadow = true;
    g.add(boven);
    // Stootbord aan de voorkant van dit terras.
    const h = r === 2 ? 0.34 : STAP;
    const vt = verf ? null : stootbord[r]();
    if (vt) vt.repeat.set(r === 2 ? 1.6 : 1, 1);
    const voor = new THREE.Mesh(new THREE.PlaneGeometry(breed, h), verf || new THREE.MeshStandardMaterial({ map: vt, roughness: 0.95 }));
    voor.position.set((LINKS + RECHTS) / 2, y - h / 2, rijZ(r) + DIEP / 2);
    voor.receiveShadow = true;
    g.add(voor);
  }
  // Bij een geschilderd bord loopt de tekening achter de bovenste rij door op een lage muur.
  if (verf) {
    const muur = new THREE.Mesh(new THREE.PlaneGeometry(breed, STAP), verf);
    muur.position.set((LINKS + RECHTS) / 2, rijY(0) + STAP / 2, rijZ(0) - DIEP / 2);
    muur.receiveShadow = true;
    g.add(muur);
    const namen = [0, 1, 2].map((r) => naambord(stijl, r)); g.add(...namen);
    g.userData.namen = (aan) => { for (const m of namen) m.userData.naam(aan); };
    const rug = new Knipsel(0.08); rug.recht(LINKS, rijY(0) + STAP - 0.05, breed, 0.085, '#fff6e2', rijZ(0) - DIEP / 2 - 0.05, 0.09); g.add(rug.mesh(verf));
  }
  const mat = verf || papierMateriaal();
  const k = new Knipsel(0.08);
  // Lichte randen langs de terrassen, alsof het karton is.
  for (let r = 0; r < 3; r++) {
    k.recht(LINKS, rijY(r) - 0.03, breed, 0.07, '#fff6e2', rijZ(r) + DIEP / 2 - 0.02, 0.06);
  }
  // Zijwanden: trapvormig, links en rechts.
  const m = k.mesh(mat);
  g.add(m);
  for (const [x, spiegel] of [[LINKS, 1], [RECHTS, -1]]) {
    const z = new Knipsel(0.1);
    const s = new THREE.Shape();
    const v = DIEP * 1.5;
    s.moveTo(-v, -0.34); s.lineTo(-v, rijY(2) + 0.22);
    for (let r = 2; r >= 0; r--) {
      const a = -(rijZ(r) + DIEP / 2); const b = -(rijZ(r) - DIEP / 2);
      s.lineTo(a, rijY(r) + 0.22);
      s.lineTo(b, rijY(r) + 0.22);
    }
    if (verf) { s.lineTo(v, rijY(0) + STAP + 0.02); s.lineTo(v + 0.06, rijY(0) + STAP + 0.02); s.lineTo(v + 0.06, -0.34); }
    s.lineTo(v, -0.34);
    s.closePath();
    z.vorm(s, '#e9dcc0', 0, 0.1);
    const w = z.mesh(mat);
    w.rotation.y = Math.PI / 2;
    w.position.x = x + (spiegel > 0 ? -0.1 : 0);
    g.add(w);
  }
  return g;
}

// --- decors --------------------------------------------------------------------------------------

const Y = rijY(0); // vloerhoogte achteraan

function zuilen(k, x, y, b, h, n, kl, schaduw, z) {
  const st = b / n;
  for (let i = 0; i < n; i++) {
    const q = x + st * i + st * 0.24;
    k.recht(q, y, st * 0.52, h, kl, z);
    k.recht(q + st * 0.34, y, st * 0.18, h, schaduw, z + 0.012);
    k.recht(q - st * 0.09, y + h - 0.09, st * 0.7, 0.09, kl, z + 0.02);
    k.recht(q - st * 0.09, y, st * 0.7, 0.07, kl, z + 0.02);
  }
}
// Zon met korte stralen.
function zon(k, x, y, r, kl, z, n = 22) {
  k.cirkel(x, y, r, kl, z);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2; const b = r * 1.16; const e = r * (i % 2 ? 1.5 : 1.7); const d = r * 0.055; const c = Math.cos(a); const q = Math.sin(a); const m = (b + e) / 2;
    k.veelhoek([[x + c * b, y + q * b], [x + c * m - q * d, y + q * m + c * d], [x + c * e, y + q * e], [x + c * m + q * d, y + q * m - c * d]], kl, z, 0.02);
  }
}
function cipres(k, x, y, h, kl, z) {
  const s = new THREE.Shape();
  const b = h * 0.15;
  s.moveTo(x - 0.03, y); s.lineTo(x - 0.03, y + h * 0.1);
  s.bezierCurveTo(x - b * 1.5, y + h * 0.16, x - b * 0.9, y + h * 0.66, x, y + h);
  s.bezierCurveTo(x + b * 0.9, y + h * 0.66, x + b * 1.5, y + h * 0.16, x + 0.03, y + h * 0.1);
  s.lineTo(x + 0.03, y);
  k.vorm(s, kl, z);
}
function boom(k, x, y, h, kl, kl2, stam, z) {
  k.veelhoek([[x - 0.05, y], [x + 0.05, y], [x + 0.03, y + h * 0.55], [x - 0.03, y + h * 0.55]], stam, z);
  k.wolk(x, y + h * 0.68, h * 0.62, h * 0.5, kl, z + 0.03, 8);
  k.wolk(x - h * 0.08, y + h * 0.74, h * 0.34, h * 0.26, kl2, z + 0.07, 6);
}
function venstertjes(k, x, y, kol, rijen, sx, sy, b, h, kl, z, kiest = () => true) {
  for (let i = 0; i < kol; i++) for (let j = 0; j < rijen; j++) if (kiest(i, j)) k.recht(x + i * sx, y + j * sy, b, h, kl, z, 0.012);
}

const DECOR = [
  // 0 De Oudheid: tempel, cipressen, zee en ochtendzon
  (L) => {
    const [ver, midden, voor] = L;
    zon(ver, -4.6, Y + 2.35, 0.55, '#ffe08a', -0.2);
    ver.recht(-22, -0.4, 44, Y + 0.95, '#4ba3b8', 0);
    ver.recht(-22, Y + 0.38, 44, 0.05, '#a7dbe0', 0.06, 0.02);
    ver.heuvel([[2.2, Y + 0.3], [4.4, Y + 1.5], [6.6, Y + 0.95], [9.2, Y + 2.1], [13, Y + 1.2], [22, Y + 1.7]], -0.4, '#c7b161', 0.08);
    midden.heuvel([[-22, Y + 1.4], [-11, Y + 1.5], [-7.6, Y + 0.7], [-4.2, Y + 0.95], [-0.5, Y + 0.5], [4, Y + 0.6], [7.2, Y + 0.1], [11, Y + 0.9], [22, Y + 0.7]], -0.4, '#93a552', 0);
    const t = '#fbf3df'; const s = '#d8c59b';
    // Tempel
    const x = -2.7; const y = Y + 0.62;
    midden.recht(x - 0.24, y - 0.62, 5.88, 0.7, '#e6d7b3', 0.06);
    midden.recht(x - 0.12, y + 0.02, 5.64, 0.1, t, 0.1); midden.recht(x, y + 0.12, 5.4, 0.1, t, 0.14);
    midden.recht(x + 0.15, y + 0.22, 5.1, 1.02, '#b98d5e', 0.08);
    zuilen(midden, x + 0.1, y + 0.22, 5.2, 1.02, 8, t, s, 0.18);
    midden.recht(x, y + 1.24, 5.4, 0.2, t, 0.22); midden.recht(x, y + 1.24, 5.4, 0.05, s, 0.28, 0.02);
    midden.veelhoek([[x - 0.14, y + 1.44], [x + 5.54, y + 1.44], [x + 2.7, y + 2.14]], t, 0.24);
    midden.veelhoek([[x + 0.5, y + 1.5], [x + 4.9, y + 1.5], [x + 2.7, y + 2.02]], '#d9694a', 0.3, 0.02);
    midden.cirkel(x + 2.7, y + 1.7, 0.13, '#ffd766', 0.33, 0.02);
    // Ronde tempel rechts
    const q = 4.15;
    midden.recht(q, Y - 0.2, 1.9, 0.6, '#e6d7b3', 0.06);
    midden.recht(q + 0.14, Y + 0.4, 1.62, 0.74, '#a9794f', 0.08);
    zuilen(midden, q + 0.08, Y + 0.4, 1.74, 0.78, 5, t, s, 0.16);
    midden.recht(q, Y + 1.18, 1.9, 0.14, t, 0.2);
    midden.veelhoek([[q - 0.06, Y + 1.32], [q + 1.96, Y + 1.32], [q + 0.95, Y + 1.86]], '#c9603f', 0.2);
    for (const [a, h, kl] of [[-7.7, 2.5, '#3f7350'], [-7.05, 2.0, '#33603f'], [-3.5, 2.15, '#3f7350'], [3.45, 2.2, '#33603f'], [6.7, 2.6, '#3f7350'], [10.9, 3.6, '#33603f'], [11.7, 3.0, '#3f7350']]) cipres(voor, a, a > 6.4 ? 0.2 : Y - 0.1, h + (a > 6.4 ? 1.4 : 0), kl, 0);
    boom(voor, -5.6, Y - 0.05, 1.6, '#7d9a4e', '#9bb465', '#7a5a3b', 0.05);
    boom(voor, 12.8, -0.1, 2.6, '#7d9a4e', '#9bb465', '#7a5a3b', 0.05);
  },
  // 1 De Middeleeuwen: abdijkerk, koepel met minaret, stadsmuur, maan en sterren
  (L, verf) => {
    const [ver, midden, voor] = L;
    ver.cirkel(4.9, Y + 2.3, 0.56, '#fff1c4', -0.2);
    ver.cirkel(5.18, Y + 2.42, 0.47, '#8b99c2', -0.17);
    for (const [x, y] of [[-7.2, 2.2], [-5.9, 2.7], [-0.6, 2.75], [2.9, 2.6], [6.9, 2.5], [8.1, 3.1], [10.8, 2.8], [12.2, 2.2]]) {
      const s = new THREE.Shape();
      for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2; const r = i % 2 ? 0.05 : 0.13; const p = [x + r * Math.cos(a), Y + y + r * Math.sin(a)]; if (i) s.lineTo(...p); else s.moveTo(...p); }
      s.closePath(); ver.vorm(s, '#fff1c4', -0.1, 0.03);
      ver.recht(x - 0.006, Y + y + 0.1, 0.012, 3, '#8fa3c4', -0.12, 0.008);
    }
    ver.heuvel([[-22, Y + 1.2], [-9, Y + 1.7], [-5, Y + 0.8], [0, Y + 1.2], [5, Y + 0.7], [9, Y + 1.5], [14, Y + 0.8], [22, Y + 1.4]], -0.4, '#7c90b4', 0);
    // In waterverf zou de burcht wegvallen tegen de heuvel. Daar is ze van warme steen, met daken in dezelfde tint.
    const [dk, muurAchter, muurVoor, toren] = verf ? ['#9e908b', '#a99c96', '#90807a', '#b6a79d'] : ['#7488a2', '#98a2b2', '#8b96a8', '#a2acba'];
    const st = '#dcd3c3'; const sd = '#b8ae9d'; const li = '#ffd58a';
    // Abdijkerk
    const x = -6.2; const y = Y - 0.1;
    midden.recht(x + 0.9, y, 2.2, 1.55, st, 0.05);
    midden.veelhoek([[x + 0.8, y + 1.55], [x + 3.2, y + 1.55], [x + 2.0, y + 2.3]], dk, 0.04);
    for (const q of [x, x + 3.05]) {
      midden.recht(q, y, 0.95, 2.0, st, 0.12); midden.recht(q + 0.68, y, 0.27, 2.0, sd, 0.18, 0.02);
      midden.veelhoek([[q - 0.05, y + 2.0], [q + 1.0, y + 2.0], [q + 0.475, y + 3.0]], dk, 0.12);
      midden.spits(q + 0.3, y + 1.2, 0.34, 0.6, li, 0.2, 0.02); midden.spits(q + 0.3, y + 0.35, 0.34, 0.55, '#6b5a53', 0.2, 0.02);
    }
    midden.cirkel(x + 2, y + 1.18, 0.35, '#5a4d57', 0.12, 0.02);
    lijst(8, (i) => midden.cirkel(x + 2 + 0.21 * Math.cos((i * Math.PI) / 4), y + 1.18 + 0.21 * Math.sin((i * Math.PI) / 4), 0.075, ['#e8674f', li, '#5fb0c9', '#8bbf6a'][i % 4], 0.15, 0.02));
    midden.cirkel(x + 2, y + 1.18, 0.09, li, 0.15, 0.02);
    midden.spits(x + 1.68, y, 0.64, 0.7, '#6b4a3c', 0.12, 0.02);
    // Schip van de kerk
    midden.recht(x + 4, y, 2.3, 0.95, st, 0.02); midden.veelhoek([[x + 3.9, y + 0.95], [x + 6.5, y + 0.95], [x + 6.1, y + 1.45], [x + 4, y + 1.45]], dk, 0.03);
    lijst(4, (i) => midden.spits(x + 4.25 + i * 0.52, y + 0.22, 0.26, 0.56, li, 0.08, 0.02));
    // Koepel en minaret
    const q = 1.6;
    midden.recht(q, y, 2.5, 1.0, '#ead7b0', 0.05);
    lijst(4, (i) => midden.vorm(boogVorm(q + 0.16 + i * 0.58, y + 0.08, 0.42, 0.72), i % 3 ? '#7c5a45' : li, 0.1, 0.02));
    midden.recht(q + 0.6, y + 1.0, 1.3, 0.2, '#d9bf8c', 0.08);
    const s = new THREE.Shape();
    s.moveTo(q + 0.62, y + 1.2); s.bezierCurveTo(q + 0.3, y + 1.75, q + 1.0, y + 2.0, q + 1.25, y + 2.42); s.bezierCurveTo(q + 1.5, y + 2.0, q + 2.2, y + 1.75, q + 1.88, y + 1.2); s.closePath();
    midden.vorm(s, '#3a8f8a', 0.1);
    midden.recht(q + 2.75, y, 0.42, 2.1, '#ead7b0', 0.08); midden.recht(q + 2.66, y + 1.5, 0.6, 0.12, '#d9bf8c', 0.14);
    midden.veelhoek([[q + 2.7, y + 2.1], [q + 3.22, y + 2.1], [q + 2.96, y + 2.75]], '#3a8f8a', 0.1);
    midden.vorm(boogVorm(q + 2.86, y + 1.68, 0.2, 0.32), '#7c5a45', 0.14, 0.02);
    // Stadsmuur met kantelen
    const muur = (a, b, h, y0, kl) => {
      voor.recht(a, y0, b, h, kl, 0);
      for (let i = 0; i < b / 0.42; i++) voor.recht(a + i * 0.42, y0 + h, 0.24, 0.2, kl, 0);
    };
    muur(-22, 15.3, 0.7, Y - 0.1, muurAchter); muur(4.9, 1.4, 0.7, Y - 0.1, muurAchter);
    muur(6.4, 16, 1.9, -0.2, muurVoor);
    voor.recht(11.2, -0.2, 1.3, 3.3, toren, 0.06); lijst(3, (i) => voor.recht(11.2 + i * 0.48, 3.1, 0.3, 0.22, toren, 0.06));
    voor.spits(11.65, 1.8, 0.36, 0.7, li, 0.12, 0.02);
  },
  // 2 De Verlichting: paleis, sterrenwacht, luchtballon en gesnoeide tuinen
  (L) => {
    const [ver, midden, voor] = L;
    for (const [x, y, b] of [[-6.8, 2.3, 1.7], [1.2, 2.72, 1.3], [6.9, 2.4, 1.8], [11.5, 2.9, 2]]) { ver.wolk(x, Y + y, b, b * 0.32, '#ffffff', -0.15, 8); }
    ver.heuvel([[-22, Y + 0.9], [-12, Y + 1.1], [-6, Y + 0.75], [0, Y + 1.0], [6, Y + 0.7], [12, Y + 1.2], [22, Y + 0.9]], -0.4, '#a9c987', 0);
    // Luchtballon
    const bx = 3.6; const by = Y + 2.05;
    const bal = (b, kl, z) => { const s = new THREE.Shape(); s.moveTo(bx, by - 0.62); s.bezierCurveTo(bx - b * 0.4, by - 0.42, bx - b, by - 0.1, bx - b, by + 0.12); s.bezierCurveTo(bx - b, by + 0.72, bx + b, by + 0.72, bx + b, by + 0.12); s.bezierCurveTo(bx + b, by - 0.1, bx + b * 0.4, by - 0.42, bx, by - 0.62); midden.vorm(s, kl, z, 0.02); };
    bal(0.56, '#e2574c', 0.3); bal(0.36, '#f6c64f', 0.33); bal(0.16, '#e2574c', 0.36);
    midden.recht(bx - 0.12, by - 0.86, 0.24, 0.17, '#a8703f', 0.33, 0.03); midden.recht(bx - 0.1, by - 0.7, 0.015, 0.14, '#7a5a3b', 0.33, 0.02); midden.recht(bx + 0.09, by - 0.7, 0.015, 0.14, '#7a5a3b', 0.33, 0.02);
    const m = '#f7e7c8'; const d = '#e3c79b'; const dak = '#5e7f92'; const v = '#7fa9bb';
    // Paleis
    const x = -5.6; const y = Y - 0.1;
    midden.recht(x, y, 6.6, 1.25, m, 0.04); midden.recht(x, y + 1.25, 6.6, 0.1, d, 0.1);
    midden.veelhoek([[x + 0.1, y + 1.35], [x + 6.5, y + 1.35], [x + 6.2, y + 1.75], [x + 0.4, y + 1.75]], dak, 0.05);
    venstertjes(midden, x + 0.25, y + 0.12, 13, 2, 0.48, 0.58, 0.26, 0.4, v, 0.1, (i) => i < 5 || i > 7);
    midden.recht(x + 2.45, y, 1.75, 1.5, m, 0.12);
    zuilen(midden, x + 2.5, y + 0.1, 1.65, 1.2, 4, '#fffaf0', d, 0.2);
    midden.veelhoek([[x + 2.35, y + 1.5], [x + 4.3, y + 1.5], [x + 3.32, y + 2.0]], '#fffaf0', 0.2);
    midden.cirkel(x + 3.32, y + 1.68, 0.1, '#f6c64f', 0.27, 0.02);
    midden.recht(x + 2.95, y + 2.0, 0.75, 0.16, d, 0.12);
    midden.boog(x + 2.98, y + 2.1, 0.69, 0.5, dak, 0.12);
    // Sterrenwacht
    const q = 4.35;
    midden.recht(q, y, 1.75, 0.95, m, 0.06); midden.recht(q - 0.06, y + 0.95, 1.87, 0.1, d, 0.12);
    midden.boog(q + 0.1, y + 1.05, 1.55, 0.92, dak, 0.08); midden.veelhoek([[q + 0.95, y + 1.35], [q + 1.15, y + 1.2], [q + 1.95, y + 2.0], [q + 1.78, y + 2.16]], '#c58c3c', 0.16);
    venstertjes(midden, q + 0.22, y + 0.25, 3, 1, 0.52, 1, 0.28, 0.45, v, 0.12);
    // Gesnoeide bomen en hagen
    const kegel = (a, y0, h, kl) => { voor.recht(a - 0.04, y0, 0.08, 0.2, '#7a5a3b', 0); voor.veelhoek([[a - h * 0.24, y0 + 0.16], [a + h * 0.24, y0 + 0.16], [a, y0 + h]], kl, 0.03); };
    const bol = (a, y0, h, kl) => { voor.recht(a - 0.04, y0, 0.08, h * 0.5, '#7a5a3b', 0); voor.cirkel(a, y0 + h * 0.66, h * 0.32, kl, 0.03); };
    for (const [a, h] of [[-7.5, 1.5], [-6.3, 1.1], [1.5, 1.3], [2.3, 1.05], [3.2, 1.25], [6.1, 1.2]]) kegel(a, Y - 0.1, h, '#4f8f58');
    for (const [a, h] of [[-6.9, 1.0], [1.95, 0.85], [2.75, 0.9]]) bol(a, Y - 0.1, h, '#6aa766');
    voor.recht(6.4, -0.2, 16, 0.9, '#5d9b5d', 0); for (const [a, h] of [[7.0, 2.2], [10.6, 2.6], [12.2, 2.1]]) kegel(a, 0.4, h, '#4f8f58');
    bol(11.4, 0.5, 1.8, '#6aa766');
  },
  // 3 De Moderne Tijd: skyline met boekentoren, hangbrug en late zon
  (L) => {
    const [ver, midden, voor] = L;
    zon(ver, -3.4, Y + 1.75, 0.85, '#ff9a6c', -0.2, 26);
    const ver1 = '#8fb3c4';
    for (const [x, b, h] of [[-9, 1.2, 1.9], [-7.6, 0.8, 1.4], [-6.6, 1.0, 2.2], [-5.4, 0.7, 1.6], [-1.6, 0.9, 1.7], [-0.5, 0.7, 2.4], [0.4, 1.1, 1.5], [3.3, 0.9, 2.0], [5.5, 0.9, 1.6], [6.6, 1.1, 2.4], [8.0, 0.8, 1.9], [9.4, 1.2, 2.6], [11.2, 1, 1.8], [12.6, 1.4, 2.4]]) ver.recht(x, -0.2, b, Y + h + 0.2, ver1, 0);
    const y = Y - 0.1;
    // Boekentoren: slanke betonnen toren met belvedere
    const bt = '#f0e8d6'; const bs = '#cfc3a9'; const x = 1.55;
    midden.recht(x, y, 1.25, 2.35, bt, 0.1); midden.recht(x + 0.95, y, 0.3, 2.35, bs, 0.16, 0.02);
    lijst(5, (i) => midden.recht(x + 0.12 + i * 0.165, y + 0.2, 0.07, 1.95, '#6f8a97', 0.16, 0.02));
    midden.recht(x - 0.07, y + 2.35, 1.39, 0.09, bt, 0.14); midden.recht(x + 0.08, y + 2.44, 1.1, 0.3, '#8fb9c6', 0.12); midden.recht(x - 0.04, y + 2.74, 1.33, 0.08, bt, 0.14);
    midden.recht(x - 1.2, y, 1.2, 0.85, bt, 0.08); midden.recht(x + 1.25, y, 0.9, 0.7, bt, 0.08);
    venstertjes(midden, x - 1.08, y + 0.18, 5, 2, 0.22, 0.32, 0.13, 0.2, '#6f8a97', 0.14); venstertjes(midden, x + 1.36, y + 0.18, 3, 1, 0.25, 0.3, 0.15, 0.34, '#6f8a97', 0.14);
    // Glazen torens
    const glas = (a, b, h, kl, li, y0 = y) => { midden.recht(a, y0, b, h, kl, 0.04); venstertjes(midden, a + 0.09, y0 + 0.14, Math.floor((b - 0.1) / 0.2), Math.floor((h - 0.2) / 0.24), 0.2, 0.24, 0.12, 0.13, li, 0.1, (i, j) => (i * 7 + j * 5 + Math.round(a * 3)) % 4 !== 0); };
    glas(-7.7, 1.15, 1.9, '#2f5a72', '#ffd27a'); glas(-6.4, 0.95, 1.35, '#456f87', '#bfe0e6');
    glas(4.0, 1.0, 1.75, '#2f5a72', '#ffd27a'); glas(5.1, 1.1, 1.2, '#456f87', '#bfe0e6');
    glas(7.0, 1.2, 4.1, '#2f5a72', '#ffd27a', -0.2); glas(10.7, 1.3, 3.7, '#456f87', '#ffd27a', -0.2); glas(12.3, 1.2, 4.6, '#2f5a72', '#bfe0e6', -0.2);
    // Hangbrug
    const w = '#d8553b';
    midden.recht(-5.3, y + 0.42, 4.6, 0.09, w, 0.12);
    for (const a of [-4.4, -1.75]) { midden.recht(a, y, 0.14, 1.55, w, 0.14); }
    const kabel = (a, ya, b, yb, zak) => { const s = new THREE.Shape(); s.moveTo(a, ya); s.quadraticCurveTo((a + b) / 2, Math.min(ya, yb) - zak, b, yb); s.lineTo(b, yb - 0.04); s.quadraticCurveTo((a + b) / 2, Math.min(ya, yb) - zak - 0.04, a, ya - 0.04); s.closePath(); midden.vorm(s, w, 0.13, 0.02); };
    kabel(-4.33, y + 1.55, -1.68, y + 1.55, 1.9); kabel(-5.3, y + 0.5, -4.33, y + 1.55, 0.1); kabel(-1.68, y + 1.55, -0.7, y + 0.5, 0.1);
    lijst(9, (i) => { const t = (i + 1) / 10; const yy = y + 1.55 - 1.9 * 2 * t * (1 - t) - 0.02; midden.recht(-4.33 + 2.65 * t, y + 0.5, 0.018, Math.max(0.02, yy - y - 0.5), w, 0.13, 0.015); });
    // Bomen en lantaarns
    for (const [a, h] of [[-7.9, 0.95], [-5.75, 0.9], [-0.35, 0.95], [3.55, 0.9], [6.05, 0.8]]) boom(voor, a, y, h, '#5c9465', '#7fb27c', '#6b5340', 0);
    for (const [a, h] of [[8.45, 1.9], [10.25, 1.7], [12, 2.1]]) boom(voor, a, -0.15, h, '#5c9465', '#7fb27c', '#6b5340', 0);
  },
];

// Per ronde: de lucht (boven, midden, onder), het licht en de kleur van de tafel. Zacht gehouden, zodat de kaarten opvallen.
export const SFEER = [
  { lucht: ['#93c8dc', '#c8e4e8', '#fbeccb'], zon: '#fff3dc', kracht: 2.2, hemel: '#eaf6f7', grond: '#d8c8a2', vul: 2.2, van: [-6, 11, 9], tafel: '#6ba3ab' },
  { lucht: ['#7787b4', '#aab5d6', '#f0cdb6'], zon: '#e6e6fa', kracht: 1.85, hemel: '#d3dcf0', grond: '#9a8b96', vul: 2.15, van: [6, 11, 7], tafel: '#7185a8' },
  { lucht: ['#aed8ea', '#dff0f3', '#fffaea'], zon: '#fffdf2', kracht: 2.45, hemel: '#eff8fa', grond: '#d8e0bd', vul: 2.15, van: [-3, 13, 8], tafel: '#7fb096' },
  { lucht: ['#8ebccc', '#f2d6bf', '#fbe6cc'], zon: '#ffe3c2', kracht: 2.1, hemel: '#f8e8dc', grond: '#a69a9c', vul: 2.15, van: [-9, 9, 7], tafel: '#3b3e46', ui: '#454954' },
];

const LAAG = [-5.35, -4.45, -3.62]; // hoe ver de drie lagen van een decor naar achteren staan

export class Decor {
  constructor(klok, stijl = null) {
    this.klok = klok; this.stijl = stijl;
    this.groep = new THREE.Group();
    this.mat = papierMateriaal();
    this.nu = -1;
    this.flats = [];
    const c = document.createElement('canvas');
    c.width = 4; c.height = 256;
    this.luchtDoek = c;
    this.lucht = new THREE.CanvasTexture(c);
    this.lucht.colorSpace = THREE.SRGBColorSpace;
    this.luchtVlak = new THREE.Mesh(new THREE.PlaneGeometry(90, 13), new THREE.MeshBasicMaterial({ map: this.lucht, toneMapped: false }));
    this.luchtVlak.position.set(0, 5.6, -6.4);
    this.groep.add(this.luchtVlak);
    // Zachte wolken in de lucht, zoals in de achtergrond van de portretten.
    const t = wolkTextuur({ golf: [3, 4], fijn: [7, 11] }); t.repeat.set(90 / 22, 13 / 13);
    this.luchtWolk = new THREE.Mesh(new THREE.PlaneGeometry(90, 13), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.42, toneMapped: false, depthWrite: false }));
    this.luchtWolk.position.set(0, 5.6, -6.38);
    this.groep.add(this.luchtWolk);
    // Boven de prent loopt de lucht effen door, voor schermen die hoger dan breed zijn.
    this.hoog = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.MeshBasicMaterial({ toneMapped: false }));
    this.hoog.position.set(0, 42.05, -6.42);
    this.groep.add(this.hoog);
  }

  // Bij een geschilderd bord zijn ook de decors in waterverf. De vormen zijn dezelfde.
  zetStijl(v) {
    this.stijl = v;
    if (this.nu < 0) return;
    const oud = this.flats; const staat = oud.some((m) => m.parent); // schuift het vorige decor nog weg, dan staat dit er nog niet
    this.flats = this.bouw(this.nu);
    for (const m of oud) { this.groep.remove(m); this.ruim(m); }
    if (staat) this.groep.add(...this.flats);
    this.verf(SFEER[this.nu].lucht);
  }

  // De verf hoort bij de plaats waar een laag staat als alles stilstaat. Zo schuift en klapt ze mee bij het wisselen van ronde.
  verfVan(ronde, i) {
    const v = this.stijl;
    return v ? prentMateriaal({ prent: v.decor.prenten[ronde], kijk: v.decor.kijk }, { kleur: v.decorkleur ?? 1, sterkte: 0.5, gloed: 0.46, rust: new THREE.Matrix4().makeTranslation(0, 0, LAAG[i]) }) : this.mat;
  }

  verf(tinten) {
    const a = tinten.map((k) => (this.stijl?.grijs ? `#${new THREE.Color(k).lerp(new THREE.Color('#ebe5d8'), this.stijl.grijs).getHexString()}` : k));
    const x = this.luchtDoek.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.42, a[0]); g.addColorStop(0.64, a[1]); g.addColorStop(0.82, a[2]);
    x.fillStyle = g; x.fillRect(0, 0, 4, 256);
    this.lucht.needsUpdate = true;
    this.hoog.material.color.set(a[0]);
  }

  ruim(m) { m.geometry.dispose(); if (m.material !== this.mat) m.material.dispose(); }

  bouw(ronde) {
    const lagen = [0.34, 0.24, 0.16].map((zacht) => new Knipsel(0.05, zacht)); // wat verder weg is, is bleker
    DECOR[ronde](lagen, !!this.stijl);
    return lagen.map((k, i) => {
      const m = k.mesh(this.verfVan(ronde, i));
      m.position.z = LAAG[i];
      return m;
    });
  }

  // Wisselt het decor: het oude schuift weg, het nieuwe klapt omhoog.
  async toon(ronde, { beweeg = true } = {}) {
    if (ronde === this.nu) return;
    const oud = this.flats;
    this.nu = ronde;
    this.flats = this.bouw(ronde);
    const los = (lagen, aan) => { for (const m of lagen) if (m.material.userData.los) m.material.userData.los.value = aan; };
    if (beweeg) { los(oud, 1); los(this.flats, 1); }
    if (beweeg && oud.length) {
      await Promise.all(oud.map((m, i) => this.klok.loop(620, (t) => { m.position.x = (i % 2 ? 1 : -1) * 34 * t; }, (t) => t * t, i * 90)));
    }
    for (const m of oud) { this.groep.remove(m); this.ruim(m); }
    if (this.nu !== ronde) return; // intussen kwam er al een andere ronde, of het startscherm
    this.verf(SFEER[ronde].lucht);
    for (const m of this.flats) this.groep.add(m);
    if (beweeg) await Promise.all(this.flats.map((m, i) => this.klok.loop(900, (t) => { m.rotation.x = (1 - t) * -1.5; }, (t) => 1 - (1 - t) ** 3 * Math.cos(t * 5), i * 160)));
    los(this.flats, 0);
  }
}
