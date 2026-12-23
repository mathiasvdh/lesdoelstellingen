// Laat het waardenet leren uit zelfspel.
// Gebruik: node sim/leer.mjs <set> <uitvoer.json> [rondes] [partijen per ronde] [werkers]
import fs from 'node:fs';
import path from 'node:path';
import { Werkers } from './werkers.mjs';
import { Net, netNaarTekst } from '../src/bots/net.js';
import { AANTAL } from '../src/bots/kenmerken.js';
import { gem, rng, winstDeel } from './metrieken.mjs';

const [set, uitvoer, rondes = '20', perRonde = '1200', nw = '3', startnet = ''] = process.argv.slice(2);
const MATEN = [AANTAL, 64, 32, 2];
const kans = rng(12345);
let net = startnet ? (await import('../src/bots/net.js')).netUitTekst(fs.readFileSync(startnet, 'utf8')) : Net.willekeurig(MATEN, kans);
const W = new Werkers(set, Number(nw));
const log = [];

// Adam
const adam = { t: 0, m: null, v: null };
function train(X, Y, stappen, lr) {
  const N = X.length / AANTAL;
  const L = net.W.length;
  if (!adam.m) {
    adam.m = net.W.map((w, l) => [new Float32Array(w.length), new Float32Array(net.B[l].length)]);
    adam.v = net.W.map((w, l) => [new Float32Array(w.length), new Float32Array(net.B[l].length)]);
  }
  const gW = net.W.map((w) => new Float32Array(w.length));
  const gB = net.B.map((b) => new Float32Array(b.length));
  const act = MATEN.map((m) => new Float32Array(m));
  const del = MATEN.map((m) => new Float32Array(m));
  const B = 128;
  let fout = 0;
  let fn = 0;
  for (let st = 0; st < stappen; st++) {
    gW.forEach((g) => g.fill(0));
    gB.forEach((g) => g.fill(0));
    for (let b = 0; b < B; b++) {
      const j = Math.floor(kans() * N);
      act[0].set(X.subarray(j * AANTAL, (j + 1) * AANTAL));
      for (let l = 0; l < L; l++) {
        const nin = MATEN[l]; const nuit = MATEN[l + 1]; const w = net.W[l]; const a = act[l]; const h = act[l + 1];
        for (let o = 0; o < nuit; o++) {
          let t = net.B[l][o];
          const k = o * nin;
          for (let i = 0; i < nin; i++) t += w[k + i] * a[i];
          h[o] = l === L - 1 ? t : t > 0 ? t : 0;
        }
      }
      const uit = act[L];
      for (let o = 0; o < 2; o++) {
        const e = uit[o] - Y[2 * j + o];
        fout += e * e * (o === 0 ? 1 : 0);
        del[L][o] = Math.max(-1, Math.min(1, e)) * (o === 0 ? 1 : 0.5);
      }
      fn++;
      for (let l = L - 1; l >= 0; l--) {
        const nin = MATEN[l]; const nuit = MATEN[l + 1]; const w = net.W[l]; const a = act[l]; const d = del[l + 1]; const g = gW[l];
        const dv = del[l];
        dv.fill(0);
        for (let o = 0; o < nuit; o++) {
          const e = d[o];
          if (e === 0) continue;
          const k = o * nin;
          gB[l][o] += e;
          for (let i = 0; i < nin; i++) { g[k + i] += e * a[i]; dv[i] += e * w[k + i]; }
        }
        if (l > 0) for (let i = 0; i < nin; i++) if (a[i] <= 0) dv[i] = 0;
      }
    }
    adam.t++;
    const c1 = 1 - 0.9 ** adam.t;
    const c2 = 1 - 0.999 ** adam.t;
    for (let l = 0; l < L; l++) {
      for (const [g, w, m, v] of [[gW[l], net.W[l], adam.m[l][0], adam.v[l][0]], [gB[l], net.B[l], adam.m[l][1], adam.v[l][1]]]) {
        for (let i = 0; i < g.length; i++) {
          const x = g[i] / B;
          m[i] = 0.9 * m[i] + 0.1 * x;
          v[i] = 0.999 * v[i] + 0.001 * x * x;
          w[i] -= (lr * (m[i] / c1)) / (Math.sqrt(v[i] / c2) + 1e-8) + lr * 1e-4 * w[i];
        }
      }
    }
  }
  return Math.sqrt(fout / fn) * 50;
}

const buffer = [];
let seed = 1000000;
async function verzamel(bot, aantal) {
  const p = [];
  // Mengeling van spelersaantallen: vooral 2, maar ook 3 en 4.
  const mix = [2, 2, 3, 2, 4, 2, 3, 2, 5];
  const stuk = 12;
  let k = 0;
  for (let a = 0; a < aantal; a += stuk) {
    const n = mix[k++ % mix.length];
    p.push(W.doe('leer', { bots: Array.from({ length: n }, () => bot), van: seed, tot: seed + stuk }));
    seed += stuk;
  }
  const uit = await Promise.all(p);
  const nx = uit.reduce((x, u) => x + u.x.length, 0);
  const X = new Float32Array(nx);
  const Y = new Float32Array((nx / AANTAL) * 2);
  let i = 0; let j = 0;
  for (const u of uit) { X.set(u.x, i); i += u.x.length; Y.set(u.y, j); j += u.y.length; }
  return { X, Y, gem: gem(uit.map((u) => u.gem)) };
}
const voeg = () => {
  const nx = buffer.reduce((a, b) => a + b.X.length, 0);
  const X = new Float32Array(nx); const Y = new Float32Array((nx / AANTAL) * 2);
  let i = 0; let j = 0;
  for (const b of buffer) { X.set(b.X, i); i += b.X.length; Y.set(b.Y, j); j += b.Y.length; }
  return { X, Y };
};

fs.mkdirSync(path.dirname(uitvoer), { recursive: true });
const t0 = Date.now();
if (!startnet) {
  // Begin met partijen van de vuistregelbot, zodat het net meteen iets zinnigs ziet.
  const d = await verzamel({ soort: 'vuistregel', eps: 0.15, ruis: 1.5 }, 4000);
  buffer.push(d);
  const f = train(d.X, d.Y, 3000, 1e-3);
  console.log(`start: vuistregel gem ${d.gem.toFixed(1)}, fout ${f.toFixed(2)}`);
}
for (let r = 1; r <= Number(rondes); r++) {
  const deel = r / Number(rondes);
  const temp = 1.6 * (1 - deel) + 0.35;
  const gew = net.plat();
  const d = await verzamel({ soort: 'denker', gewichten: gew, maten: MATEN, proef: 1, temp, eps: 0.06 * (1 - deel) + 0.01 }, Number(perRonde));
  buffer.push(d);
  while (buffer.length > 5) buffer.shift();
  const { X, Y } = voeg();
  const lr = deel < 0.5 ? 1e-3 : deel < 0.8 ? 4e-4 : 1.5e-4;
  const f = train(X, Y, Math.round(((X.length / AANTAL) * 1.6) / 128), lr);
  const regel = { ronde: r, gem: Number(d.gem.toFixed(2)), fout: Number(f.toFixed(2)), tijd: Math.round((Date.now() - t0) / 1000) };
  if (r % 5 === 0 || r === Number(rondes)) {
    const ps = await W.partijen([{ soort: 'denker', gewichten: net.plat(), maten: MATEN, proef: 1 }, { soort: 'vuistregel' }], 240, { van: 1, draai: true, stuk: 10 });
    let w = 0; let sc = 0;
    for (const p of ps) { const i = p.bots.indexOf('denker'); w += winstDeel(p.eind)[i]; sc += p.eind[i].totaal; }
    regel.tegenVuist = Number(((100 * w) / ps.length).toFixed(1));
    regel.score = Number((sc / ps.length).toFixed(1));
    fs.writeFileSync(uitvoer, netNaarTekst(net));
  }
  log.push(regel);
  console.log(JSON.stringify(regel));
}
fs.writeFileSync(uitvoer, netNaarTekst(net));
fs.writeFileSync(uitvoer.replace(/\.json$/, '-verloop.json'), JSON.stringify(log));
W.stop();
