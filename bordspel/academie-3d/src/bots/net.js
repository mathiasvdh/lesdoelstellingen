// Klein waardenet: twee verborgen lagen met ReLU, twee uitgangen.
// Uitgang 0 = punten die ik nog bijkrijg, uitgang 1 = punten die de sterkste tegenstander nog bijkrijgt.

export class Net {
  constructor(maten, gewichten = null) {
    this.m = maten; // bv. [112, 64, 32, 2]
    this.W = [];
    this.B = [];
    this.H = [];
    let k = 0;
    for (let l = 0; l + 1 < maten.length; l++) {
      const w = new Float32Array(maten[l] * maten[l + 1]);
      const b = new Float32Array(maten[l + 1]);
      if (gewichten) {
        w.set(gewichten.subarray(k, k + w.length)); k += w.length;
        b.set(gewichten.subarray(k, k + b.length)); k += b.length;
      }
      this.W.push(w);
      this.B.push(b);
      this.H.push(new Float32Array(maten[l + 1]));
    }
  }

  static willekeurig(maten, kans) {
    const n = new Net(maten);
    for (let l = 0; l < n.W.length; l++) {
      const s = Math.sqrt(2 / maten[l]) * (l === n.W.length - 1 ? 0.1 : 1);
      for (let i = 0; i < n.W[l].length; i++) {
        const u = Math.sqrt(-2 * Math.log(1 - kans())) * Math.cos(2 * Math.PI * kans());
        n.W[l][i] = u * s;
      }
    }
    return n;
  }

  vooruit(x) {
    let a = x;
    const L = this.W.length;
    for (let l = 0; l < L; l++) {
      const W = this.W[l];
      const B = this.B[l];
      const h = this.H[l];
      const nin = this.m[l];
      const nuit = this.m[l + 1];
      const laatste = l === L - 1;
      for (let j = 0; j < nuit; j++) {
        let t = B[j];
        const o = j * nin;
        for (let i = 0; i < nin; i++) t += W[o + i] * a[i];
        h[j] = laatste ? t : t > 0 ? t : 0;
      }
      a = h;
    }
    return a;
  }

  plat() {
    const n = this.W.reduce((a, w, l) => a + w.length + this.B[l].length, 0);
    const uit = new Float32Array(n);
    let k = 0;
    for (let l = 0; l < this.W.length; l++) {
      uit.set(this.W[l], k); k += this.W[l].length;
      uit.set(this.B[l], k); k += this.B[l].length;
    }
    return uit;
  }
}

// Compacte tekstvorm (16 bits per gewicht) om een net in het spel mee te leveren.
export function netNaarTekst(net) {
  const g = net.plat();
  let top = 0;
  for (const v of g) top = Math.max(top, Math.abs(v));
  const q = new Int16Array(g.length);
  for (let i = 0; i < g.length; i++) q[i] = Math.round((g[i] / top) * 32767);
  const b = new Uint8Array(q.buffer);
  let t = '';
  for (let i = 0; i < b.length; i++) t += String.fromCharCode(b[i]);
  return JSON.stringify({ m: net.m, top, g: btoa(t) });
}

export function netUitTekst(tekst) {
  const o = typeof tekst === 'string' ? JSON.parse(tekst) : tekst;
  const t = atob(o.g);
  const b = new Uint8Array(t.length);
  for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i);
  const q = new Int16Array(b.buffer);
  const g = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) g[i] = (q[i] / 32767) * o.top;
  return new Net(o.m, g);
}
