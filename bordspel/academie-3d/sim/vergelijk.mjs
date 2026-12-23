// Zet een of meer regelsets naast elkaar met dezelfde bots.
// Gebruik: node sim/vergelijk.mjs <spelers> <partijen> <bot> <set> [<set> ...]   bot: willekeurig | vuistregel | zoeker | denker
import { Werkers } from './werkers.mjs';
import { ACTIES, CATEGORIEEN, vatSamen } from './metrieken.mjs';

const [, , ns, ps, bot, ...sets] = process.argv;
const n = Number(ns);
const aantal = Number(ps);
const NET = new URL('./netten/', import.meta.url).pathname;
const uit = [];
for (const naam of sets) {
  const w = new Werkers(naam, Number(process.env.WERKERS || 3));
  const b = Array.from({ length: n }, () => ({ soort: bot, ...(bot === 'denker' ? { net: `${NET}${naam}.json`, proef: Number(process.env.PROEF || 2) } : {}) }));
  const p = await w.partijen(b, aantal);
  w.stop();
  uit.push(vatSamen(p, { spel: naam, bot }));
}
const rij = (t, f) => console.log(t.padEnd(30), ...uit.map((u) => String(f(u)).padStart(12)), uit.length === 2 && typeof f(uit[0]) === 'number' ? (f(uit[1]) - f(uit[0])).toFixed(2).padStart(9) : '');
rij('spel', (u) => u.spel);
rij('gemiddeld', (u) => u.score.gemiddeld);
rij('sd', (u) => u.score.sd);
rij('p10', (u) => u.score.p10);
rij('p90', (u) => u.score.p90);
rij('winnaar', (u) => u.winnaar);
rij('marge 1e-2e', (u) => u.marge.gemiddeld);
rij('eerste-laatste', (u) => u.eersteLaatste);
for (const c of CATEGORIEEN) rij(`punten ${c}`, (u) => u.categorie[c]);
for (const c of CATEGORIEEN) rij(`aandeel % ${c}`, (u) => u.aandeel[c]);
for (const a of ACTIES) rij(`actie % ${a}`, (u) => u.acties[a]);
rij('denkers gespeeld', (u) => u.kaartenGespeeld.gemiddeld);
[0, 1, 2].forEach((r) => rij(`rij ${['lezen', 'schrijven', 'spreken'][r]}`, (u) => u.rijen[r]));
rij('winst stoel 1 %', (u) => u.perStoel[0].winst);
rij('winst laatste stoel %', (u) => u.perStoel[n - 1].winst);
rij('leiderswissels', (u) => u.leiderswissels);
[0, 1, 2].forEach((r) => rij(`leider na ronde ${r + 1} wint %`, (u) => u.leiderWint[r]));
[0, 1, 2, 3].forEach((r) => rij(`stand na ronde ${r + 1}`, (u) => u.tussenstand[r]));
for (const c of CATEGORIEEN) rij(`samenhang winst ${c}`, (u) => u.samenhang[c]);
for (const a of ACTIES) rij(`samenhang actie ${a}`, (u) => u.samenhangActie[a]);
rij('roze per partij', (u) => u.rozePerPartij);
rij('bruin per speler', (u) => u.bruinPerSpeler);
if (process.env.JSON_UIT) (await import('node:fs')).writeFileSync(process.env.JSON_UIT, JSON.stringify(uit, null, 1));
