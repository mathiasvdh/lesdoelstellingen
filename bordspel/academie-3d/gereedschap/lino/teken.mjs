// Tekent denkers uit denkers/*.mjs.
//   node teken.mjs blad uit.png g04            alle denkers van een groep op een blad
//   node teken.mjs blad uit.png 54,50,43       losse nummers, ook uit verschillende groepen
//   node teken.mjs svg map [groep|nummers|alles]   een svg per denker, met nummer-naam.svg als bestandsnaam
// Opties: --schaal .55  --kolommen 5  --draden 3  --stap 2  --raster (hulplijnen)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HIER = fileURLToPath(new URL('.', import.meta.url));
export async function alleDenkers() {
  const uit = [];
  for (const f of readdirSync(`${HIER}denkers`).filter((n) => /^g\d+\.mjs$/.test(n)).sort()) {
    let m; try { m = (await import(`./denkers/${f}`)).default; } catch (e) { if (isMainThread) console.log(`FOUT in ${f}, deze groep wordt overgeslagen: ${e.message}`); continue; }
    for (const [id, d] of Object.entries(m)) uit.push({ id: +id, groep: f.slice(0, 3), ...d });
  }
  return uit;
}
if (isMainThread) {
  if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const a = process.argv.slice(2); const opt = {}; const los = [];
    for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[i] === '--raster' ? true : a[++i]; else los.push(a[i]);
    const [doel, uit, wie = 'alles'] = los; const alle = await alleDenkers();
    const kies = wie === 'alles' ? alle : /^g\d/.test(wie) ? alle.filter((d) => wie.split(',').includes(d.groep)) : wie.split(',').map((n) => alle.find((d) => d.id === +n)).filter(Boolean);
    const klaar = new Array(kies.length); let nr = 0; let fouten = 0; const t0 = Date.now();
    await Promise.all(Array.from({ length: Math.min(+(opt.draden || 3), kies.length) }, () => new Promise((ok) => {
      const w = new Worker(fileURLToPath(import.meta.url), { workerData: { stap: +(opt.stap || 2) } });
      const geef = () => { if (nr >= kies.length) { w.terminate(); ok(); } else { const i = nr++; w.postMessage([i, kies[i].id]); } };
      w.on('message', (m) => { if (m) { klaar[m.i] = m.svg; if (m.fout) { fouten++; console.log(`FOUT bij ${kies[m.i].id} ${kies[m.i].naam}: ${m.fout}`); } else if (/NaN|undefined/.test(m.svg)) { fouten++; console.log(`FOUT bij ${kies[m.i].id} ${kies[m.i].naam}: NaN of undefined in de tekening`); } } geef(); });
      w.on('error', (e) => { console.log(e); ok(); });
    })));
    if (doel === 'svg') { mkdirSync(uit, { recursive: true }); klaar.forEach((s, i) => s && writeFileSync(`${uit}/${kies[i].id}-${kies[i].naam.normalize('NFD').replace(/[^\w]+/g, '').toLowerCase()}.svg`, s)); } else {
      const { blad } = await import('./beeld.mjs');
      console.log(...await blad(klaar.map((svg, i) => ({ svg: svg || '<svg></svg>', titel: `${kies[i].id} ${kies[i].naam}` })), uit, { kolommen: +(opt.kolommen || 5), schaal: +(opt.schaal || .55), raster: !!opt.raster }));
    }
    console.log(`${kies.length} denkers, ${fouten} fouten, ${((Date.now() - t0) / 1000).toFixed(0)} s, gemiddeld ${(klaar.reduce((s, q) => s + (q || '').length, 0) / 1024 / kies.length).toFixed(0)} kB`);
  }
} else {
  const { maak } = await import('./maak.mjs'); const alle = await alleDenkers();
  parentPort.on('message', ([i, id]) => { let svg = ''; let fout; try { svg = maak(alle.find((d) => d.id === id), { stap: workerData.stap }); } catch (e) { fout = e.stack.split('\n').slice(0, 3).join(' | '); } parentPort.postMessage({ i, svg, fout }); });
  parentPort.postMessage(null);
}
