// Maakt het pictogram waarmee de app op het beginscherm van een gsm of tablet staat: ../app/icoon-*.png
// Gebruik: node gereedschap/icoon.cjs (heeft Playwright met Chromium nodig)
const { chromium } = require('playwright'); const fs = require('node:fs'); const path = require('node:path');
const GOUD = '#dc9a35';
(async () => {
  const uil = fs.readFileSync(path.join(__dirname, '../../prenten/dieren/uil.svg'), 'utf8').replaceAll('#c43b34', GOUD);
  if (!uil.includes(GOUD)) throw new Error('De steunkleur van de uil is veranderd: pas icoon.cjs aan.');
  const bron = `data:image/svg+xml;base64,${Buffer.from(uil).toString('base64')}`;
  const br = await chromium.launch();
  for (const maat of [180, 192, 512]) {
    const p = await br.newPage({ viewport: { width: maat, height: maat } });
    // Iets kleiner en onderaan: Android snijdt er een cirkel uit.
    await p.setContent(`<body style="margin:0;background:${GOUD}"><img src="${bron}" style="position:absolute;left:8%;bottom:0;width:84%"></body>`);
    await p.waitForFunction(() => document.images[0].complete);
    await p.screenshot({ path: path.join(__dirname, `../../app/icoon-${maat}.png`) }); await p.close();
  }
  await br.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
