// Maakt de schermbeelden voor de leerlingenhandleiding uit de gebouwde app, met de plaats van elk onderdeel.
// Gebruik: node gereedschap/handleiding/beelden.cjs [app.html] [zaad] [beurten]   (vraagt Playwright met Chromium)
const fs = require('fs'); const http = require('http'); const path = require('path'); const { chromium } = require('playwright');
const hier = process.env.UIT ? path.resolve(process.env.UIT) : __dirname;
const app = path.resolve(process.argv[2] || path.join(__dirname, '../../../app/index.html'));
const zaad = +(process.argv[3] || 21); const beurten = +(process.argv[4] || 28);
// De toren van de Bibliotheek is geen knop. Zijn plaats ligt vast bij 1366 op 768: links, boven, rechts, onder in procent.
const BIEB = [76, 20, 90, 60];

// De app via een kleine webserver, want enkel op een website haalt ze de scherpe tekeningen op.
const server = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); const p = u === '/' ? app : path.join(path.dirname(app), path.normalize(u));
  if (!fs.existsSync(p)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': { '.html': 'text/html', '.webp': 'image/webp' }[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});

(async () => {
  await new Promise((klaar) => { server.listen(0, '127.0.0.1', klaar); });
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await br.newPage({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2 });
  p.setDefaultTimeout(20000);
  p.on('pageerror', (e) => console.log('FOUT', (e.stack || e.message).slice(0, 400)));
  await p.addInitScript((z) => { let a = z >>> 0; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, zaad);
  await p.goto(`http://127.0.0.1:${server.address().port}/`);
  await p.waitForFunction(() => window.academie); await p.waitForTimeout(900);
  const merken = {};
  // Zet een beeld om naar webp met een vaste breedte.
  const bewaar = async (naam, breed, klem) => {
    const png = (await p.screenshot({ type: 'png', ...(klem ? { clip: klem } : {}) })).toString('base64');
    const q = await br.newPage(); await q.setContent('<canvas></canvas>');
    const uit = await q.evaluate(async ([bron, w]) => {
      const i = new Image(); i.src = `data:image/png;base64,${bron}`; await i.decode();
      const c = document.querySelector('canvas'); c.width = Math.min(w, i.width); c.height = Math.round((i.height * c.width) / i.width);
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height);
      return [c.toDataURL('image/webp', 0.86).split(',')[1], c.width, c.height];
    }, [png, breed]);
    await q.close();
    fs.writeFileSync(path.join(hier, `${naam}.webp`), Buffer.from(uit[0], 'base64'));
    merken[naam] = { b: uit[1], h: uit[2], ...(merken[naam] || {}) };
  };
  const vak = (sel, in_ = null) => p.evaluate(([s, i]) => {
    const v = [...document.querySelectorAll(s)].filter((e) => e.offsetWidth).map((e) => e.getBoundingClientRect()); if (!v.length) return null;
    const l = Math.min(...v.map((r) => r.left)); const t = Math.min(...v.map((r) => r.top)); const r = Math.max(...v.map((x) => x.right)); const b = Math.max(...v.map((x) => x.bottom));
    const o = i ? document.querySelector(i).getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
    return [(l - o.left) / o.width, (t - o.top) / o.height, (r - o.left) / o.width, (b - o.top) / o.height].map((x) => +(100 * x).toFixed(2));
  }, [sel, in_]);
  const klem = (sel, rand = 0) => p.evaluate(([s, m]) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left - m, y: r.top - m, width: r.width + 2 * m, height: r.height + 2 * m }; }, [sel, rand]);

  // Een grote kaart uit de Denkersgids.
  await p.setViewportSize({ width: 1366, height: 1200 }); // hoog genoeg voor een hele kaart
  await p.getByRole('button', { name: 'Denkersgids' }).click(); await p.waitForTimeout(300);
  await p.locator('dialog[open] input[type=search], dialog[open] input[type=text]').first().fill('Arendt'); await p.waitForTimeout(300);
  await p.locator('.gids-lijst button').first().click(); await p.waitForTimeout(300);
  await p.addStyleTag({ content: '.gids-detail .gk { box-shadow: none !important; }' });
  const gk = '.gids-detail .gk';
  merken.kaart = { naam: await p.locator(`${gk} h3`).innerText(), vak: { portret: await vak(`${gk} .beeld`, gk), naam: await vak(`${gk} .wie h3`, gk), jaren: await vak(`${gk} .jaren`, gk), traditie: await vak(`${gk} .trad`, gk), punten: await vak(`${gk} .gk-spel > :nth-child(4) > :last-child`, gk), kost: await vak(`${gk} .gk-spel > :nth-child(1) small`, gk), rij: await vak(`${gk} .gk-spel > :nth-child(2) small`, gk), boeken: await vak(`${gk} .gk-spel > :nth-child(3) > :last-child`, gk), citaat: await vak(`${gk} .gk-idee blockquote`, gk), vraag: await vak(`${gk} .vraag-op-kaart`, gk), kernidee: await vak(`${gk} .gk-idee .kern`, gk), kracht: await vak(`${gk} .gk-kracht`, gk) } };
  await bewaar('kaart', 900, await klem(gk));
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.setViewportSize({ width: 1366, height: 768 }); await p.waitForTimeout(300);

  await p.getByRole('button', { name: 'Alleen spelen' }).click(); await p.waitForTimeout(400);
  await bewaar('alleen', 1100, await klem('dialog[open]'));
  await p.getByRole('button', { name: 'Start' }).click(); await p.waitForTimeout(900);
  // De startkeuze: twee denkers en drie ideeën, met een levenswerk.
  const keuze = await p.evaluate(() => { const a = window.academie; const p0 = a.T.spelers.findIndex((x) => x.soort === 'mens'); const o = a.T.s.sp[p0].opzet; const R = a.R || a.regie.R; return { kaarten: o.kaarten.map((c) => [c, R.kaarten[c].naam, R.kaarten[c].kost, R.kaarten[c].of]), bonus: o.bonus.map((b) => R.bonussen[b].naam) }; });
  console.log(JSON.stringify(keuze));
  const orde = keuze.kaarten.map((k, i) => [k[2].reduce((x, y) => x + y, 0), i]).sort((a, b) => a[0] - b[0]);
  const houd = orde.slice(0, 2).map(([, i]) => i);
  for (const i of houd) await p.locator('.kies-kaart').nth(i).click();
  const wil = [0, 0, 0, 0, 0]; for (const i of houd) keuze.kaarten[i][2].forEach((n, t) => { wil[t] += n; });
  // Alles staat uit bij het begin: klik de drie ideeën aan die het meest op die kaarten staan.
  const hou = [0, 1, 2, 3, 4].sort((a, b) => wil[a] - wil[b]).slice(2);
  for (const t of hou) await p.locator('.kies-idee').nth(t).click();
  await p.locator('.opzet-werk button').first().click(); await p.waitForTimeout(300);
  await p.mouse.move(5, 5); await p.waitForTimeout(200);
  merken.opzet = { vak: { kaarten: await vak('.opzet-kaarten', 'dialog[open]'), idee: await vak('.opzet-idee', 'dialog[open]'), werk: await vak('.opzet-werk', 'dialog[open]'), begin: await vak('dialog[open] footer .hoofd', 'dialog[open]') } };
  await bewaar('opzet', 1500, await klem('dialog[open]'));
  // Speel verder tot een stand waarin alles te zien is.
  await p.evaluate((max) => {
    const a = window.academie; a.I.tempo = 'meteen'; a.pasIn(); const T = a.T; const lus = a.lus; a.sein++;
    while (T.s.fase === 'opzet') { const q = T.s.sp.findIndex((x) => !x.opzet.klaar); T.opzet(q, T.bot(q).opzet(T.s, q)); }
    const ik = T.spelers.findIndex((x) => x.soort === 'mens');
    let k = 0; while (T.s.fase === 'spel') { if (T.dec.k === 'hoofd') { if (k >= max && T.dec.p === ik) break; k++; } const { i, extra } = T.denk(T.dec.p); T.doe(i, extra); T.sluitAf(); }
    a.sluitVensters(); a.wereld.sfeer(T.s.ronde, false); a.toonStand(ik); lus.call(a, a.sein);
  }, beurten);
  await p.waitForTimeout(2500); await p.mouse.move(683, 100); await p.waitForTimeout(500);
  merken.scherm = { vak: { ronde: await vak('.ronde'), doelen: await vak('.doelen'), spelers: await vak('.spelers'), vraagteken: await vak('.boven button[aria-label^="Uitleg"]'), rij0: await vak('.rijbord.r0'), rij1: await vak('.rijbord.r1'), rij2: await vak('.rijbord.r2'), bieb: BIEB, open: await vak('.plekken .open'), ideeen: await vak('.ideeen'), hand: await vak('.hand'), werken: await vak('.werken'), vraag: await vak('.vraag') } };
  await bewaar('scherm', 1900);
  console.log(await p.evaluate(() => { const a = window.academie; const R = a.R || a.regie.R; const s = a.T.s; return JSON.stringify({ ronde: s.ronde, borden: s.sp.map((q) => q.rijen.map((r) => r.map((x) => R.kaarten[x.c].naam))), hand: s.sp.map((q) => q.hand.map((c) => R.kaarten[c].naam)) }); }));
  fs.writeFileSync(path.join(hier, 'merken.json'), `${JSON.stringify(merken, null, 1)}\n`);
  await br.close(); server.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
