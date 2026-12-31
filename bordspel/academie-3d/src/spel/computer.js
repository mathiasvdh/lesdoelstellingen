// De computerspelers. Ze zien enkel wat een speler aan die plaats zou zien: onbekende kaarten worden
// voor elke proefzet opnieuw geschud (zie verhul in bots/denker.js).
import { Denker } from '../bots/denker.js';
import { netUitTekst } from '../bots/net.js';
import gewichten from './net.json' with { type: 'json' };

// Drie niveaus. De punten zijn gemeten met sim/niveaus.mjs (gemiddelde van een partij tegen gelijken).
export const NIVEAUS = [
  { k: 'student', naam: 'Student', graad: 'makkelijk', punten: 48, uitleg: 'Leert het spel nog en laat kansen liggen.' },
  { k: 'docent', naam: 'Docent', graad: 'gemiddeld', punten: 67, uitleg: 'Kent het spel goed en vergist zich af en toe.' },
  { k: 'professor', naam: 'Professor', graad: 'moeilijk', punten: 83, uitleg: 'Weegt elke keuze af en plant vooruit.' },
];

// Zelfde toevalsgenerator als de motor, zodat een partij herhaalbaar blijft.
export function dobbel(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let net = null;
const hetNet = () => { net ??= netUitTekst(gewichten); return net; };

// De raadgever van het leerspel weegt af zoals de professor. Hoe vaak hij iets uitprobeert, kiest hij zelf: zie raad.js.
export const maakRaad = (R, seed) => new Denker(R, hetNet(), { temp: 0, kans: dobbel(seed) });

export function maakBot(R, niveau, seed) {
  const kans = dobbel(seed);
  switch (niveau) {
    case 'student': return new Denker(R, hetNet(), { proef: 1, temp: 20, fijn: false, slordig: 0.5, kans });
    case 'docent': return new Denker(R, hetNet(), { proef: 1, temp: 2.8, fijn: false, kans });
    default: return new Denker(R, hetNet(), { proef: 3, temp: 0, fijn: true, kans });
  }
}
