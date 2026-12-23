// Groepje werkers dat opdrachten verdeelt.
import { Worker } from 'node:worker_threads';

export class Werkers {
  constructor(set, n = 3) {
    this.wachtrij = [];
    this.vrij = [];
    this.open = new Map();
    this.nr = 0;
    this.w = Array.from({ length: n }, () => {
      const w = new Worker(new URL('./werker.mjs', import.meta.url), { workerData: { set } });
      w.on('message', (m) => {
        if (m.id !== undefined) {
          const [ja, nee] = this.open.get(m.id);
          this.open.delete(m.id);
          if (m.fout) nee(new Error(m.fout)); else ja(m.uit);
        }
        this.vrij.push(w);
        this.volgende();
      });
      w.on('error', (e) => { for (const [, nee] of this.open.values()) nee(e); });
      return w;
    });
  }

  volgende() {
    while (this.vrij.length && this.wachtrij.length) {
      const w = this.vrij.pop();
      w.postMessage(this.wachtrij.shift());
    }
  }

  doe(taak, data) {
    const id = this.nr++;
    return new Promise((ja, nee) => {
      this.open.set(id, [ja, nee]);
      this.wachtrij.push({ id, taak, data });
      this.volgende();
    });
  }

  // Verdeel een reeks partijen over de werkers.
  async partijen(bots, aantal, { van = 1, stuk = 20, draai = false } = {}) {
    const p = [];
    for (let a = van; a < van + aantal; a += stuk) p.push(this.doe('partijen', { bots, van: a, tot: Math.min(van + aantal, a + stuk), draai }));
    return (await Promise.all(p)).flat();
  }

  stop() { for (const w of this.w) w.terminate(); }
}
