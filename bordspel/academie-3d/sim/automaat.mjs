// Alleen spelen aan tafel: een computerspeler tegen de Automaat uit de spelregels.
// Gebruik: node sim/automaat.mjs <partijen> <niveaus van de speler, met komma's> [boeken per beurt schrijven] [uit.json]
// De Automaat heeft een eigen bord, maar geen hand, geen ideeën en geen levenswerk. Elke beurt draait hij de
// bovenste kaart om. De traditie van die denker zegt wat hij doet.
import fs from 'node:fs';
import { MAX_RIJ, Motor, eindscore, nieuwSpel, plekken } from '../src/engine/motor.js';
import { maakBot } from './bots.mjs';
import { rng } from './metrieken.mjs';
import { laadSet } from './sets.mjs';

const A = 1; // de Automaat zit op plaats 1

class Tafel extends Motor {
  // Krachten die iedereen iets geven, geven de Automaat niets.
  dan(t, ops, p = t.p) { if (p !== A) super.dan(t, ops, p); }

  // De krachten op het bord van de Automaat werken niet, ook niet zijn witte of roze.
  t_kracht(t) { if (t.p !== A) super.t_kracht(t); }

  // Hij krijgt ook geen ideeën uit een steen.
  t_steen(t) { if (t.p !== A) super.t_steen(t); }
}

export function beurtAutomaat(M, boeken) {
  const s = M.s; const q = s.sp[A];
  s.dec = null; q.blok--; s.pakt = 0;
  M.duw({ t: 'eindeBeurt', p: A });
  const c = M.trekStapel(); const k = M.kaart(c);
  if (k.trad === 0 || k.trad === 4) { // contemplatief of eclectisch: aanstellen, in de rij met de minste denkers
    const kan = k.rijen.filter((r) => q.rijen[r].length < MAX_RIJ).sort((a, b) => q.rijen[a].length - q.rijen[b].length || a - b);
    if (kan.length) {
      q.rijen[kan[0]].push({ c, e: 0, b: 0, g: [], u: 0 });
      M.duw({ t: 'roze', p: A, w: `A${kan[0]}` });
      return 'A';
    }
    s.af.push(c); return 'vol';
  }
  s.af.push(c);
  if (k.trad === 1) { // empirisch: lezen. Een steen weg met een idee van de kaart, anders een willekeurige.
    if (!s.bib.length) M.gooiAlles();
    const wil = s.bib.findIndex((z) => z < 5 && k.kost[z] > 0); // de stenen liggen op volgorde: het eerste idee van de kaart
    const i = wil >= 0 ? wil : Math.floor(M.kans() * s.bib.length);
    const z = s.bib[i]; s.bib.splice(i, 1);
    if (z < 5) s.pakt |= 1 << z;
    M.duw({ t: 'roze', p: A, w: 'L' });
    return 'L';
  }
  if (k.trad === 3) { // normatief: schrijven. Elk boek op de denker met de meeste lege plaatsen.
    for (let b = 0; b < boeken; b++) {
      const vrij = plekken(q, (x) => x.e < M.kaart(x.c).cap).sort(([r, i], [r2, i2]) => {
        const f = (rr, ii) => M.kaart(q.rijen[rr][ii].c).cap - q.rijen[rr][ii].e;
        return f(r2, i2) - f(r, i);
      });
      if (vrij.length) q.rijen[vrij[0][0]][vrij[0][1]].e++;
    }
    M.duw({ t: 'roze', p: A, w: 'S' });
    return 'S';
  }
  // dialectisch: spreken. De open kaart met de meeste punten wordt geciteerd.
  let b = -1; for (let i = 0; i < 3; i++) if (s.open[i] >= 0 && (b < 0 || M.kaart(s.open[i]).vp > M.kaart(s.open[b]).vp)) b = i;
  if (b >= 0) { s.sp[A].gedekt = (s.sp[A].gedekt || 0) + 1; s.open[b] = -1; }
  M.duw({ t: 'roze', p: A, w: 'P' });
  return 'P';
}

export async function speel(R, bot, seed, boeken) {
  const s = nieuwSpel(R, { n: 2, seed }); const M = new Tafel(R, s);
  M.doeOpzet(0, bot.opzet(s, 0));
  const o = s.sp[A].opzet; M.doeOpzet(A, { kaarten: o.kaarten.slice(), idee: [0, 0, 0, 0, 0], bonus: o.bonus[0] });
  s.af.push(...s.sp[A].hand); s.sp[A].hand = []; s.sp[A].bonus = [];
  let gedekt = 0; const tel = { A: 0, L: 0, S: 0, P: 0, vol: 0 };
  while (s.fase === 'spel') {
    const d = s.dec;
    if (d.p !== A) { const i = bot.kies(s); M.doe(i, bot.extra ? bot.extra(s, i) : null); continue; }
    if (d.k === 'hoofd') { s.sp[A].gedekt = 0; tel[beurtAutomaat(M, boeken)]++; gedekt += s.sp[A].gedekt; M.loop(); continue; }
    M.doe(d.opt.length - 1); // een keuze door een kracht van de speler: de Automaat past waar het kan
  }
  const a = eindscore(R, s, A);
  // Gele krachten van de Automaat tellen niet mee.
  return { ik: s.eind[0], aut: { ...a, overig: 0, geciteerd: gedekt, totaal: a.totaal - a.overig + gedekt }, doelen: s.uitslag.map((u) => u.pt), tel };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const [, , ps = 200, niv = 'student,docent,professor', bk = '2', uit] = process.argv;
  const R = await laadSet('academie'); const gem = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  const sd = (a) => { const m = gem(a); return Math.sqrt(gem(a.map((x) => (x - m) ** 2))); };
  const alles = [];
  for (const b of bk.split(',').map(Number)) {
    for (const nv of niv.split(',')) {
      const bot = await maakBot(R, { soort: 'niveau', niveau: nv }, rng(991 + b)); const p = [];
      for (let g = 1; g <= Number(ps); g++) p.push(await speel(R, bot, g * 7919 + b, b));
      const ik = p.map((x) => x.ik.totaal); const au = p.map((x) => x.aut.totaal);
      const wint = [0, 10, 20, 30, 40].map((plus) => `+${plus}: ${(100 * gem(p.map((x) => (x.ik.totaal > x.aut.totaal + plus ? 1 : x.ik.totaal === x.aut.totaal + plus ? 0.5 : 0)))).toFixed(0)}%`);
      console.log(`${b} boeken, speler ${nv.padEnd(10)} ${gem(ik).toFixed(1)} (sd ${sd(ik).toFixed(1)}) | Automaat ${gem(au).toFixed(1)} (sd ${sd(au).toFixed(1)}): kaarten ${gem(p.map((x) => x.aut.kaarten)).toFixed(1)}, boeken ${gem(p.map((x) => x.aut.eieren)).toFixed(1)}, citaten ${gem(p.map((x) => x.aut.geciteerd)).toFixed(1)}, doelen ${gem(p.map((x) => x.aut.doelen)).toFixed(1)} tegen ${gem(p.map((x) => x.ik.doelen)).toFixed(1)} | speler wint ${wint.join(', ')} | beurten ${JSON.stringify(Object.fromEntries(Object.keys(p[0].tel).map((k) => [k, +gem(p.map((x) => x.tel[k])).toFixed(1)])))}`);
      alles.push({ boeken: b, niveau: nv, partijen: p.length, ik, au });
    }
  }
  if (uit) fs.writeFileSync(uit, JSON.stringify(alles));
}
