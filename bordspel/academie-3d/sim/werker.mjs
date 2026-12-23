// Werker voor parallelle simulaties. Krijgt opdrachten van werkers.mjs.
import { parentPort, workerData } from 'node:worker_threads';
import { laadSet } from './sets.mjs';
import { maakBot } from './bots.mjs';
import { speelPartij } from './partij.mjs';
import { rng } from './metrieken.mjs';
import { AANTAL, kenmerken, puntenNu } from '../src/bots/kenmerken.js';

const R = await laadSet(workerData.set);

const taken = {
  // Gewone partijen: geeft partijverslagen terug.
  async partijen({ bots, van, tot, draai }) {
    const kans = rng(van * 104729 + 7);
    const B = await Promise.all(bots.map((b) => maakBot(R, b, kans)));
    const uit = [];
    for (let g = van; g < tot; g++) {
      const v = draai ? B.map((_, i) => B[(i + g) % B.length]) : B;
      uit.push(speelPartij(R, v, g));
    }
    return uit;
  },
  // Zelfspel om te leren: geeft kenmerken en uitkomsten terug.
  async leer({ bots, van, tot }) {
    const kans = rng(van * 15485863 + 11);
    const B = await Promise.all(bots.map((b) => maakBot(R, b, kans)));
    const X = [];
    const nu = [];
    const wie = [];
    const Y = [];
    let som = 0;
    let aantal = 0;
    for (let g = van; g < tot; g++) {
      const begin = X.length;
      const waarnemer = {
        naBeurt(s, p) {
          X.push(kenmerken(R, s, p, new Float32Array(AANTAL)));
          nu.push(puntenNu(R, s, p));
          wie.push(p);
        },
      };
      const v = speelPartij(R, B, g, { waarnemer });
      const eind = [];
      v.orde.forEach((p, i) => { eind[p] = v.eind[i].totaal; });
      for (let j = begin; j < X.length; j++) {
        const p = wie[j];
        let ander = -1e9;
        for (let q = 0; q < eind.length; q++) if (q !== p) ander = Math.max(ander, eind[q]);
        Y.push([(eind[p] - nu[j][0]) / 50, (ander - nu[j][1]) / 50]);
      }
      for (const e of v.eind) { som += e.totaal; aantal++; }
    }
    const x = new Float32Array(X.length * AANTAL);
    const y = new Float32Array(X.length * 2);
    X.forEach((v, i) => x.set(v, i * AANTAL));
    Y.forEach((v, i) => { y[2 * i] = v[0]; y[2 * i + 1] = v[1]; });
    return { x, y, gem: som / aantal };
  },
};

parentPort.on('message', async ({ id, taak, data }) => {
  try {
    const uit = await taken[taak](data);
    const buf = uit && uit.x ? [uit.x.buffer, uit.y.buffer] : [];
    parentPort.postMessage({ id, uit }, buf);
  } catch (e) {
    parentPort.postMessage({ id, fout: e.stack || String(e) });
  }
});
parentPort.postMessage({ klaar: true });
