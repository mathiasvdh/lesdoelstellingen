// Meet hoe sterk de computerspelers van het spel zijn.
// Gebruik: node sim/niveaus.mjs zelf <spelers> <partijen> <niveau of JSON> [...]    elk niveau tegen zichzelf
//          node sim/niveaus.mjs duel <spelers> <partijen> <niveau A> <niveau B>      één speler A tegen de rest van niveau B
// Een niveau is een naam uit src/spel/computer.js of een beschrijving zoals {"soort":"vuistregel","ruis":2}.
import fs from 'node:fs';
import { Werkers } from './werkers.mjs';

const [, , wat, ns, ps, ...niv] = process.argv;
const n = Number(ns); const aantal = Number(ps);
const NET = new URL('../src/spel/net.json', import.meta.url).pathname;
const bot = (x) => (x.startsWith('{') ? { net: NET, ...JSON.parse(x) } : { soort: 'niveau', niveau: x });
const w = new Werkers('academie', Number(process.env.WERKERS || 2));
const gem = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a) => { const m = gem(a); return Math.sqrt(gem(a.map((x) => (x - m) ** 2))); };
const fout = (p, k) => 1.96 * Math.sqrt((p * (1 - p)) / k);
const uit = [];
// Met JSON_UIT=pad komt elke meting als een regel bij in dat bestand.
const bewaar = (x) => { if (process.env.JSON_UIT) fs.appendFileSync(process.env.JSON_UIT, `${JSON.stringify(x)}\n`); };
if (wat === 'zelf') {
  await Promise.all(niv.map(async (x) => {
    const p = await w.partijen(Array.from({ length: n }, () => bot(x)), aantal, { stuk: 10 });
    const t = p.flatMap((q) => q.eind.map((e) => e.totaal)); const win = p.map((q) => Math.max(...q.eind.map((e) => e.totaal)));
    const sort = [...t].sort((a, b) => a - b);
    uit.push({ x, gem: gem(t), sd: sd(t), p10: sort[Math.floor(t.length * 0.1)], p90: sort[Math.floor(t.length * 0.9)], win: gem(win) });
  }));
  for (const x of niv) { const u = uit.find((q) => q.x === x); bewaar({ wat, spelers: n, partijen: aantal, niveau: x, gemiddeld: u.gem, sd: u.sd, p10: u.p10, p90: u.p90, winnaar: u.win }); console.log(`${x.padEnd(70)} gem ${u.gem.toFixed(1)}  sd ${u.sd.toFixed(1)}  p10 ${u.p10}  p90 ${u.p90}  winnaar ${u.win.toFixed(1)}`); }
} else {
  const [a, b] = niv; const A = { ...bot(a), naam: 'A' }; const B = { ...bot(b), naam: 'B' };
  const p = await w.partijen([A, ...Array.from({ length: n - 1 }, () => B)], aantal, { stuk: 10, draai: true });
  let gewonnen = 0; const pa = []; const pb = [];
  for (const q of p) {
    const i = q.bots.indexOf('A'); const t = q.eind.map((e) => e.totaal); const top = Math.max(...t);
    pa.push(t[i]); t.forEach((v, j) => { if (j !== i) pb.push(v); });
    if (t[i] === top) gewonnen += 1 / t.filter((v) => v === top).length;
  }
  const f = gewonnen / p.length;
  bewaar({ wat, spelers: n, partijen: p.length, a, b, wint: 100 * f, fout: 100 * fout(f, p.length), puntenA: gem(pa), puntenB: gem(pb) });
  console.log(`${a} tegen ${n - 1} x ${b}: wint ${(100 * f).toFixed(1)}% (±${(100 * fout(f, p.length)).toFixed(1)}), ${gem(pa).toFixed(1)} tegen ${gem(pb).toFixed(1)} punten`);
}
w.stop();
