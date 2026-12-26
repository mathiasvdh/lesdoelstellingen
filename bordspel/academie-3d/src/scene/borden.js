// Hoe het bord eruitziet. Elke speler kiest dat zelf bij Instellingen. Bord 0 heeft effen kleuren en zit in het spel. De andere
// zijn waterverf van het hele bord, gemaakt met gereedschap/bord, en worden pas opgehaald als iemand ze kiest. De tekening wordt
// vanuit de vaste camera op de treden, het plein en de Bibliotheek gelegd. De vormen en de maten zijn dus voor elk bord
// dezelfde: enkel wat erop geschilderd staat, is anders.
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

// De decors van de vier rondes, overschilderd in waterverf. Elk geschilderd bord gebruikt dezelfde.
let decor = null;
async function laadDecor() {
  if (decor) return decor;
  const d = await haal('decor', 'achtergrond');
  decor = { kijk: new THREE.Matrix4().fromArray(d.kijk), prenten: (await Promise.all(d.prenten.map(lees))).map(textuur) };
  return decor;
}

// Haalt de tekeningen van een bord op. Geeft null voor bord 0 en voor een nummer dat niet bestaat.
export async function laadStijl(nr) {
  const v = BORDSTIJL[nr];
  if (!v) return null;
  if (v.prent) return v;
  const [d, achter] = await Promise.all([haal(nr, `stijl-${nr}`), laadDecor()]);
  const [prent, ...los] = await Promise.all([d.prent, ...Object.values(d.los ?? {})].map(lees));
  v.los = Object.fromEntries(Object.keys(d.los ?? {}).map((k, i) => [k, los[i]]));
  v.prent = textuur(prent); v.kijk = new THREE.Matrix4().fromArray(d.kijk); v.decor = achter;
  return v;
}

// Materiaal dat de tekening toont zoals ze vanuit de camera geschilderd is. Het licht en de schaduw van het spel vallen er
// zacht overheen, want in de tekening zit al licht.
// kleur: 1 is de tekening zoals ze is, 0 is potloodgrijs.
export function prentMateriaal(v, { sterkte = 0.5, gloed = 0.42, kleur = 1, ...o } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(sterkte, sterkte, sterkte), emissive: new THREE.Color(gloed, gloed, gloed), roughness: 1, ...o });
  m.onBeforeCompile = (s) => {
    s.uniforms.prent = { value: v.prent }; s.uniforms.kijk = { value: v.kijk }; s.uniforms.kleurig = { value: kleur };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec4 vPrent;\nuniform mat4 kijk;').replace('#include <project_vertex>', '#include <project_vertex>\nvPrent = kijk * modelMatrix * vec4(transformed, 1.0);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vPrent;\nuniform sampler2D prent;\nuniform float kleurig;')
      .replace('#include <map_fragment>', 'vec3 verf = texture2D(prent, vPrent.xy / vPrent.w * 0.5 + 0.5).rgb;\nverf = mix(dot(verf, vec3(0.3, 0.59, 0.11)) * vec3(1.03, 1.0, 0.95), verf, kleurig);\ndiffuseColor.rgb *= verf;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= verf;');
  };
  m.customProgramCacheKey = () => 'prent';
  return m;
}

// Een rijkleur staat op meer plaatsen dan het bord: op de kaarten, in de uitleg en in de Denkersgids. Alles volgt vanzelf.
const EIGEN = {};
export function zetRijkleuren(KLEUR, v) {
  for (const k of ['rij', 'rijDonker', 'rijLicht']) { EIGEN[k] ??= KLEUR[k]; KLEUR[k] = v?.kleur?.[k] ?? EIGEN[k]; }
  const s = document.documentElement;
  if (v) s.dataset.bord = v.nr; else delete s.dataset.bord;
}
