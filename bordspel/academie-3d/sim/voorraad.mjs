// Hoeveel fiches liggen er tegelijk op tafel? Gebruik: node sim/voorraad.mjs <spelers> <partijen> [niveau]
import fs from 'node:fs';
import { maakBot } from './bots.mjs';
import { rng } from './metrieken.mjs';
import { speelPartij } from './partij.mjs';
import { laadSet } from './sets.mjs';

const [, , ns = 5, ps = 60, niveau = 'docent'] = process.argv; const n = Number(ns);
const R = await laadSet('academie'); const kans = rng(77 + n);
const B = await Promise.all(Array.from({ length: n }, () => maakBot(R, { soort: 'niveau', niveau }, kans)));
const boeken = []; const ideeen = []; const soort = []; const kaarten = [];
for (let g = 1; g <= Number(ps); g++) {
  let b = 0; let i = 0; let t = 0; let k = 0;
  const kijk = (s) => {
    let e = 0; const id = [0, 0, 0, 0, 0]; let los = 0; let c = 0;
    for (const q of s.sp) { q.idee.forEach((x, j) => { id[j] += x; }); c += q.hand.length; for (const rij of q.rijen) for (const x of rij) { e += x.e; los += x.b; c += 1 + x.g.length; } }
    b = Math.max(b, e); i = Math.max(i, id.reduce((x, y) => x + y, 0) + los); t = Math.max(t, ...id); k = Math.max(k, c + 3);
  };
  speelPartij(R, B, g * 31, { waarnemer: { naBeurt: kijk, gebeurtenis: (e, s) => { if (e.e === 'einde' || e.e === 'doel') kijk(s); } } });
  boeken.push(b); ideeen.push(i); soort.push(t); kaarten.push(k);
}
// Van elke soort liggen er 15 ideefiches in de doos. In hoeveel partijen hebben de spelers er samen ooit meer?
const GRENS = 15; const op = (100 * soort.filter((x) => x > GRENS).length) / soort.length;
const regel = (x) => { if (process.env.JSON_UIT) fs.appendFileSync(process.env.JSON_UIT, `${JSON.stringify({ spelers: n, niveau, partijen: Number(ps), ...x })}\n`); };
regel({ wat: 'soort op', grens: GRENS, deel: op });
console.log(`${n} spelers, ${niveau}: meer dan ${GRENS} van een soort in ${op.toFixed(1)}% van de partijen`);
const q = (a, f) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * f))];
for (const [naam, a] of [['boeken', boeken], ['ideeën, met bewaarde', ideeen], ['meeste van een soort in de hand', soort], ['kaarten uit de stapel', kaarten]]) {
  regel({ wat: naam, midden: q(a, 0.5), p95: q(a, 0.95), hoogste: Math.max(...a) });
  console.log(`${n} spelers, ${niveau}: ${naam}: midden ${q(a, 0.5)}, 95% ${q(a, 0.95)}, hoogste ${Math.max(...a)}`);
}
