// De computerspelers. Ze zien enkel wat een speler aan die plaats zou zien: onbekende kaarten worden
// voor elke proefzet opnieuw geschud (zie verhul in bots/denker.js).
import { Denker } from '../bots/denker.js';
import { Vuist } from '../bots/vuist.js';
import { netUitTekst } from '../bots/net.js';
import gewichten from './net.json' with { type: 'json' };

export const NIVEAUS = [
  { k: 'student', naam: 'Student', uitleg: 'Leert het spel nog en laat kansen liggen.' },
  { k: 'docent', naam: 'Docent', uitleg: 'Speelt vlot met vaste vuistregels.' },
  { k: 'professor', naam: 'Professor', uitleg: 'Weegt elke zet af en plant vooruit.' },
  { k: 'decaan', naam: 'Decaan', uitleg: 'De sterkste tegenstander. Rekent elke keuze meermaals na.' },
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

export function maakBot(R, niveau, seed) {
  const kans = dobbel(seed);
  switch (niveau) {
    case 'student': return new Vuist(R, { eps: 0.14, ruis: 2.6, kans });
    case 'docent': return new Vuist(R, { eps: 0, ruis: 0.8, kans });
    case 'professor': return new Denker(R, hetNet(), { proef: 1, temp: 2.2, fijn: false, kans });
    default: return new Denker(R, hetNet(), { proef: 3, temp: 0, fijn: true, kans });
  }
}
