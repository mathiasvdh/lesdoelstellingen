// Welke kaarten zijn uitschieters? Winstkans van wie een kaart speelde, tegenover het gemiddelde.
// Gebruik: node sim/kaarten.mjs <set> <spelers> <partijen> [uit.json]   (beste computerspelers tegen elkaar)
import fs from 'node:fs';
import { Werkers } from './werkers.mjs';
import { laadSet } from './sets.mjs';

const [, , naam = 'academie', ns = 2, ps = 3000, uit] = process.argv;
const n = Number(ns); const R = await laadSet(naam);
const w = new Werkers(naam, Number(process.env.WERKERS || 1));
const net = new URL(`./netten/${naam}.json`, import.meta.url).pathname;
const p = await w.partijen(Array.from({ length: n }, () => ({ soort: 'denker', net, proef: 2 })), Number(ps));
w.stop();
const K = R.kaarten.map(() => ({ g: 0, w: 0, t: 0 }));
let som = 0; let aantal = 0;
for (const q of p) {
  const t = q.eind.map((e) => e.totaal); const top = Math.max(...t); const deel = 1 / t.filter((x) => x === top).length;
  t.forEach((x, j) => { som += x; aantal++; for (const c of q.gespeeld[j]) { K[c].g++; K[c].t += x; if (x === top) K[c].w += deel; } });
}
const basis = som / aantal; const kans = 1 / n;
const rij = R.kaarten.map((k, c) => ({ c, naam: k.naam, vp: k.vp, kost: k.kostTot, g: K[c].g, keer: K[c].g / p.length, d: 100 * (K[c].w / Math.max(1, K[c].g) - kans), punten: K[c].t / Math.max(1, K[c].g) - basis, kl: k.kracht?.kl ?? '-' }));
const zicht = rij.filter((x) => x.g >= 60);
const gem = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const ruis = gem(zicht.map((x) => (100 ** 2 * kans * (1 - kans)) / x.g));
const v = gem(zicht.map((x) => (x.d - gem(zicht.map((y) => y.d))) ** 2));
const cor = (f) => { const a = zicht.map(f); const b = zicht.map((x) => x.d); const ma = gem(a); const mb = gem(b); return gem(a.map((x, i) => (x - ma) * (b[i] - mb))) / Math.sqrt(gem(a.map((x) => (x - ma) ** 2)) * gem(b.map((x) => (x - mb) ** 2))); };
console.log(`${naam}, ${n} spelers, ${p.length} partijen. Spreiding van de winstkans per kaart: ${Math.sqrt(v).toFixed(2)} pp gemeten, ${Math.sqrt(Math.max(0, v - ruis)).toFixed(2)} pp zonder toevalsruis (fout per kaart ± ${Math.sqrt(ruis).toFixed(1)} pp).`);
console.log(`Samenhang met punten op de kaart ${cor((x) => x.vp).toFixed(2)}, met kost ${cor((x) => x.kost).toFixed(2)}. Kaarten die in minder dan 60 beurten gespeeld werden: ${rij.length - zicht.length}`);
const s = [...zicht].sort((a, b) => b.d - a.d);
const toon = (x) => `${x.naam.padEnd(34)} ${x.d >= 0 ? '+' : ''}${x.d.toFixed(1)} pp, ${x.punten >= 0 ? '+' : ''}${x.punten.toFixed(1)} punten, ${x.g} keer, ${x.kl}, kost ${x.kost}, ${x.vp} punten`;
console.log('Sterkst:\n ', s.slice(0, 12).map(toon).join('\n  ')); console.log('Zwakst:\n ', s.slice(-12).map(toon).join('\n  '));
const per = {}; for (const x of zicht) (per[x.kl] ||= []).push(x); console.log('Per soort kracht:', Object.entries(per).map(([k, a]) => `${k} ${gem(a.map((x) => x.d)).toFixed(1)} (${a.length})`).join(', '));
const zelden = [...rij].sort((a, b) => a.keer - b.keer).slice(0, 8); console.log('Zelden gespeeld:', zelden.map((x) => `${x.naam} ${x.g}`).join(', '));
if (uit) fs.writeFileSync(uit, JSON.stringify(rij));
