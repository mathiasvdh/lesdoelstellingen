// Een denker betalen, vakje per vakje. De speler tikt ideeën aan en die vullen de vakjes van de kost. Deze module zegt waar
// een idee terechtkomt en wat er nog ontbreekt. Ze rekent met dezelfde regels als de motor: zijn alle vakjes vol, dan is
// het precies een van de betalingen die de motor aanbiedt (test/betaling.test.mjs).
//
// Een vakje is { past, vrij, mist, in }.
//   past   de soorten die er rechtstreeks in passen: [0], of [0, 3] als je mag kiezen
//   vrij   elk idee past
//   mist   de speler heeft hier geen passend idee voor
//   in     de ideeën die er liggen: een dat past, of twee andere samen
import { betalingen } from '../engine/motor.js';
import { IDEETEKEN } from '../data/tekst.js';

const lijst = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} en ${a.at(-1)}`);
const soort = (v) => v.past.map((t) => `{${IDEETEKEN[t]}}`).join(' of ');
const raak = (v) => v.in.length === 1 && (v.vrij || v.past.includes(v.in[0]));
export const isVol = (v) => raak(v) || v.in.length === 2;

// De lege vakjes van een kaart, in de volgorde van de kaart zelf. heb: de ideeën van de speler.
export function maakVakken(k, heb) {
  if (k.of) { const past = k.kost.flatMap((n, t) => (n ? [t] : [])); return [{ past, vrij: false, mist: !past.some((t) => heb[t]), in: [] }]; }
  return [...k.kost.flatMap((n, t) => Array.from({ length: n }, (_, j) => ({ past: [t], vrij: false, mist: j >= heb[t], in: [] }))),
    ...Array.from({ length: k.wild }, () => ({ past: [], vrij: true, mist: false, in: [] }))];
}

// Legt idee t in het vakje waar het hoort en geeft de nieuwe vakjes. Een idee gaat altijd eerst naar een vakje dat erom
// vraagt. Lagen daar andere ideeën, dan schuiven die op. Is er nergens plaats meer, dan gaan ze terug naar de speler.
export function leg(vakken, t) {
  const uit = vakken.map((v) => ({ ...v, in: v.in.slice() }));
  const eigen = (x) => uit.filter((v) => v.past.includes(x) && !raak(v)).sort((a, b) => a.in.length - b.in.length)[0];
  const plaats = () => uit.find((v) => v.vrij && !v.in.length) || uit.find((v) => !v.vrij && v.in.length === 1 && !raak(v))
    || uit.find((v) => v.mist && !v.in.length) || uit.find((v) => !v.in.length);
  const zet = (x) => {
    const v = eigen(x);
    if (v) { const weg = v.in; v.in = [x]; weg.forEach(zet); return; }
    plaats()?.in.push(x);
  };
  // Nam de speler een idee terug, dan kan er in een ander vakje een liggen dat hier past.
  for (const v of uit) for (const x of v.in.slice()) if (!v.past.includes(x) && eigen(x)) { v.in.splice(v.in.indexOf(x), 1); zet(x); }
  zet(t);
  return uit;
}

// Kan de speler maar op een manier betalen, dan vraagt de motor niets en betaalt hij zelf. Het scherm toont de vakjes dan toch.
// Geeft die ene betaling, of null als de motor het vraagt of als de denker gratis is.
export function enigeBetaling(k, heb) {
  const opt = betalingen(k, heb);
  return opt.length === 1 && opt[0].some(Boolean) ? opt[0] : null;
}

// Neemt terug wat er in vakje j ligt.
export const maakLeeg = (vakken, j) => vakken.map((v, i) => (i === j ? { ...v, in: [] } : v));

// Hoeveel er van elk idee in de vakjes ligt, zoals de motor een betaling schrijft.
export function gelegd(vakken) {
  const x = [0, 0, 0, 0, 0];
  for (const v of vakken) for (const t of v.in) x[t]++;
  return x;
}

// Een korte regel over wat er nog moet gebeuren. over: wat de speler nog heeft.
export function watNog(vakken, over) {
  const open = vakken.filter((v) => !isVol(v)).sort((a, b) => a.in.length - b.in.length);
  if (!open.length) return 'Dat klopt. Wisselen? Tik op een vakje.';
  const mis = open.find((v) => !v.vrij && !v.in.length && !v.past.some((t) => over[t]));
  const nog = vakken.some((v) => v.in.length) ? `Nog nodig: ${lijst(open.map((v) => (v.vrij ? '{idee}' : v.in.length ? `1 idee erbij voor ${soort(v)}` : soort(v))))}.` : 'Tik linksonder je ideeën aan.';
  return `${nog}${mis ? ` Zonder ${soort(mis)} betaal je met twee andere ideeën.` : ''}`;
}
