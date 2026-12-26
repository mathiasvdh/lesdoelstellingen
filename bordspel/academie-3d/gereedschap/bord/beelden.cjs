// Maakt de schermbeelden van de voorstellen voor het bord, uit de gebouwde app, telkens met hetzelfde zaad en evenveel beurten.
// Gebruik: node gereedschap/bord/beelden.cjs [app.html] [zaad] [beurten] [uitmap]   (vraagt Playwright met Chromium)
// Per bord: leeg in De Oudheid, halverwege in De Oudheid, hetzelfde in De Moderne Tijd, en een liggende gsm. Daarna alles naast elkaar.
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const app = path.resolve(process.argv[2] || path.join(__dirname, '../../../app/index.html')); const zaad = +(process.argv[3] || 37); const beurten = +(process.argv[4] || 26);
const uit = path.resolve(process.argv[5] || path.join(__dirname, '../../../voorstellen-bord')); fs.mkdirSync(uit, { recursive: true });
const NAAM = ['Het huidige bord', '1. Drie plekken', '2. Schetsboek', '3. Stof en papier'];
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); const p = u === '/' ? app : path.join(path.dirname(app), path.normalize(u));
  fs.readFile(p, (f, d) => { if (f) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.webp': 'image/webp', '.js': 'text/javascript' }[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
});
const naarWebp = (p, png, kwaliteit) => p.evaluate(async ([u, k]) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', k); }, [`data:image/png;base64,${png.toString('base64')}`, kwaliteit]);
// Speelt met een vast toeval tot de speler `beurten` keer een actie zag, en toont de stand met de sfeer en de naam van een ronde.
const speel = ([zaad, beurten, ronde]) => {
  const a = window.academie; let s = zaad; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  a.I.tempo = 'meteen'; a.pasIn(); a.verlaatMenu(); const lus = a.lus; a.lus = async () => {};
  a.nieuw([{ naam: 'Speler', soort: 'mens', avatar: 'uil', kleur: 0 }, { naam: 'Kat', soort: 'computer', niveau: 'denker', avatar: 'kat', kleur: 1 }], { seed: zaad }); const T = a.T;
  while (T.s.fase === 'opzet') { const q = T.s.sp.findIndex((x) => !x.opzet.klaar); T.opzet(q, T.bot(q).opzet(T.s, q)); }
  let k = 0; while (T.s.fase === 'spel') { if (T.dec.k === 'hoofd') { if (k >= beurten && T.dec.p === 0) break; k++; } const { i, extra } = T.denk(T.dec.p); T.doe(i, extra); T.sluitAf(); }
  a.sluitVensters(); a.lus = lus; const sein = ++a.sein; a.wereld.sfeer(ronde, false); a.toonStand(0); a.regie.z.ronde = ronde; a.scherm.toon(a.regie.z); a.lus(sein); return T.s.sp[0].rijen.map((r) => r.map((x) => x.c)).join('|');
};
(async () => {
  await new Promise((ja) => server.listen(0, '127.0.0.1', ja)); const thuis = `http://127.0.0.1:${server.address().port}/`;
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const standen = {}; const half = [];
  const opname = async (nr, soort, [b, h, dpr, gsm], n, ronde) => {
    const cx = await br.newContext({ viewport: { width: b, height: h }, deviceScaleFactor: dpr, isMobile: gsm, hasTouch: gsm }); const p = await cx.newPage(); p.setDefaultTimeout(20000); const fouten = []; p.on('pageerror', (e) => fouten.push(e.message));
    await p.goto(`${thuis}?bord=${nr}&stil`); await p.waitForFunction((n_) => window.academie && (n_ === 0 || document.documentElement.dataset.bord === String(n_)), nr); await p.waitForTimeout(400);
    const stand = await p.evaluate(speel, [zaad, n, ronde]); (standen[soort] ??= new Set()).add(stand); await p.waitForTimeout(1500); await p.mouse.move(b * 0.5, h * 0.13); await p.waitForTimeout(250);
    const png = await p.screenshot(); const w = await naarWebp(p, png, 0.8); fs.writeFileSync(path.join(uit, `bord-${nr}-${soort}.webp`), Buffer.from(w.split(',')[1], 'base64')); if (soort === 'oudheid') half[nr] = w; if (fouten.length) console.log(nr, soort, fouten); await cx.close();
  };
  const groot = [1366, 768, 1.4, false]; const rij = [];
  for (const nr of [0, 1, 2, 3]) rij.push([nr, 'leeg', groot, 0, 0], [nr, 'oudheid', groot, beurten, 0], [nr, 'modern', groot, beurten, 3], [nr, 'gsm', [844, 390, 2, true], beurten, 0]);
  await Promise.all([0, 1, 2].map(async () => { while (rij.length) await opname(...rij.shift()); }));
  const p = await br.newPage({ viewport: { width: 1600, height: 1010 }, deviceScaleFactor: 1.4 }); await p.goto(thuis); await p.waitForFunction(() => window.academie);
  await p.evaluate(([b, n]) => { document.body.innerHTML = `<div style="position:fixed;inset:0;background:#fbfaf5;display:grid;grid-template-columns:1fr 1fr;gap:18px 20px;padding:18px 20px;box-sizing:border-box;align-content:center">${b.map((u, i) => `<figure style="margin:0"><figcaption style="font:700 24px Vollkorn;color:#17303a;margin:0 0 6px">${n[i]}</figcaption><img src="${u}" style="width:100%;display:block;border-radius:8px"></figure>`).join('')}</div>`; }, [half, NAAM]); await p.waitForTimeout(500);
  const w = await naarWebp(p, await p.screenshot(), 0.82); fs.writeFileSync(path.join(uit, 'vergelijking.webp'), Buffer.from(w.split(',')[1], 'base64'));
  console.log(Object.entries(standen).map(([k, v]) => `${k}: ${v.size === 1 ? 'zelfde stand voor elk bord' : 'VERSCHILLENDE standen'}`).join(', ')); await br.close(); server.close();
})().catch((e) => { console.error(e.message.slice(0, 500)); process.exit(1); });
