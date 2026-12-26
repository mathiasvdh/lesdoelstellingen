// Eigen teksten op de kaarten, los van hoe het spel werkt.
//
// De basisteksten staan in denkers.js, spelwaarden.js, set.js en tekst.js. Wat via de Excel veranderd is, staat in
// eigen-teksten.json en gaat voor. Enkel de velden hieronder kunnen veranderen. Kosten, punten, rijen, jaren en wat
// een kracht doet, komen altijd uit de basis. Citaat, vraag, aanloop en bron staan in citaten.json, niet in de Excel.
// De Excel maken en inlezen gebeurt in gereedschap/kaartteksten.mjs.
import eigen from './eigen-teksten.json' with { type: 'json' };
import { kortUit } from './namen.js';

const DENKER = ['naam', 'kort', 'plaats', 'begrip', 'kernidee', 'uitleg', 'stroming', 'werk', 'werkjaar', 'waarom'];
const TEGEL = ['naam', 'tekst'];
const neem = (t, velden) => Object.fromEntries(velden.filter((v) => typeof t?.[v] === 'string').map((v) => [v, t[v]]));

// De set van het spel met de eigen teksten erover. De korte naam verandert enkel als ze zelf aangepast is.
export function metTeksten(R, t = eigen) {
  const tegel = (soort) => (x) => ({ ...x, ...neem(t[soort]?.[x.sleutel], TEGEL) });
  return {
    ...R,
    kaarten: R.kaarten.map((k) => {
      const e = t.denkers?.[k.id];
      if (!e) return k;
      return { ...k, kort: kortUit(k.naam), ...neem(e, DENKER), kracht: k.kracht && e.kracht ? { ...k.kracht, tekst: e.kracht } : k.kracht };
    }),
    bonussen: R.bonussen.map(tegel('levenswerken')),
    doelen: R.doelen.map(tegel('doelen')),
  };
}
