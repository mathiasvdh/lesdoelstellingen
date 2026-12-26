// Hoe het bord eruitziet. Elke speler kiest dat zelf bij Instellingen. Bord 0 heeft effen kleuren. De andere zijn waterverf van
// het hele bord, gemaakt met gereedschap/bord. Het standaardbord zit in de app zelf, de andere worden pas opgehaald als iemand
// ze kiest. De tekening wordt vanuit de vaste camera op de treden, het plein en de Bibliotheek gelegd. De vormen en de maten
// zijn dus voor elk bord dezelfde: enkel wat erop geschilderd staat, is anders.
import * as THREE from 'three';
import { BORDSTIJL } from './bordstijlen.js';

export { BORDSTIJL };

// Een klein script werkt zowel op de website als in een bestand op je computer. Lukt het niet, dan kan je het later opnieuw proberen.
const onderweg = {};
function haal(naam, bestand) {
  if (window.academieBorden?.[naam]) return Promise.resolve(window.academieBorden[naam]);
  onderweg[naam] ??= new Promise((ja, nee) => {
    const s = document.createElement('script');
    s.src = `bord/${bestand}.js`; s.onload = () => ja(window.academieBorden[naam]); s.onerror = () => { s.remove(); delete onderweg[naam]; nee(new Error(`${bestand} is niet gevonden`)); };
    document.head.append(s);
  });
  return onderweg[naam];
}
const lees = async (bron) => { const i = new Image(); i.src = bron; await i.decode(); return i; };
function textuur(beeld) { const t = new THREE.Texture(beeld); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; }

// Verf op de tafel. De tekening is grijs: wat lichter is dan het midden, wordt wit met dekking, wat donkerder is zwart. Zo past ze
// op de tafelkleur van elke ronde.
function tafelverf(beeld) {
  const c = document.createElement('canvas'); c.width = beeld.width; c.height = beeld.height;
  const x = c.getContext('2d'); x.drawImage(beeld, 0, 0); const d = x.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) { const v = d.data[i] - 128; d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0 ? 255 : 0; d.data[i + 3] = Math.min(255, Math.abs(v) * 2); }
  x.putImageData(d, 0, 0);
  const t = textuur(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); return t;
}

// Wat elk geschilderd bord gebruikt: de decors van de vier rondes in waterverf, de naamborden van de rijen en de verf op de tafel.
let samen = null;
async function laadSamen() {
  if (samen) return samen;
  const d = await haal('decor', 'achtergrond');
  const [tafel, ...rest] = await Promise.all([d.tafel, ...d.naam, ...d.prenten].map(lees));
  const prenten = rest.slice(d.naam.length).map(textuur);
  for (const t of prenten) t.wrapS = THREE.MirroredRepeatWrapping; // op een heel breed scherm lopen de heuvels gespiegeld verder
  samen = { kijk: new THREE.Matrix4().fromArray(d.kijk), prenten, naam: rest.slice(0, d.naam.length), tafel: tafelverf(tafel) };
  return samen;
}

// Haalt de tekeningen van een bord op. Geeft null voor bord 0 en voor een nummer dat niet bestaat.
export async function laadStijl(nr) {
  const v = BORDSTIJL[nr];
  if (!v) return null;
  if (v.prent) return v;
  const [d, decor] = await Promise.all([haal(nr, `stijl-${nr}`), laadSamen()]);
  const [prent, ...los] = await Promise.all([d.prent, ...Object.values(d.los ?? {})].map(lees));
  v.los = Object.fromEntries(Object.keys(d.los ?? {}).map((k, i) => [k, los[i]]));
  v.prent = textuur(prent); v.kijk = new THREE.Matrix4().fromArray(d.kijk); v.decor = decor;
  return v;
}

// Materiaal dat de tekening toont zoals ze vanuit de camera geschilderd is. Het licht en de schaduw van het spel vallen er
// zacht overheen, want in de tekening zit al licht.
// kleur: 1 is de tekening zoals ze is, 0 is potloodgrijs. rust: waar het voorwerp staat als het stilstaat. Beweegt het, dan gaat de
// verf mee.
export function prentMateriaal(v, { sterkte = 0.5, gloed = 0.42, kleur = 1, rust = null, ...o } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(sterkte, sterkte, sterkte), emissive: new THREE.Color(gloed, gloed, gloed), roughness: 1, ...o });
  m.onBeforeCompile = (s) => {
    s.uniforms.prent = { value: v.prent }; s.uniforms.kijk = { value: v.kijk }; s.uniforms.kleurig = { value: kleur }; if (rust) s.uniforms.rust = { value: rust };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec4 vPrent;\nuniform mat4 kijk;${rust ? '\nuniform mat4 rust;' : ''}`).replace('#include <project_vertex>', `#include <project_vertex>\nvPrent = kijk * ${rust ? 'rust' : 'modelMatrix'} * vec4(transformed, 1.0);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vPrent;\nuniform sampler2D prent;\nuniform float kleurig;')
      .replace('#include <map_fragment>', 'vec3 verf = texture2D(prent, vPrent.xy / vPrent.w * 0.5 + 0.5).rgb;\nverf = mix(dot(verf, vec3(0.3, 0.59, 0.11)) * vec3(1.03, 1.0, 0.95), verf, kleurig);\ndiffuseColor.rgb *= verf;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= verf;');
  };
  m.customProgramCacheKey = () => (rust ? 'prent-rust' : 'prent');
  return m;
}
