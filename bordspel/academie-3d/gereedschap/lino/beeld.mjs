// Kijkhulp: zet svg's op een blad en bewaart dat als png. Enkel voor het nakijken, niet voor het spel.
//   node beeld.mjs uit.png kolommen schaal bestand.svg [bestand.svg ...]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const eis = createRequire(import.meta.url);
function browser() { try { return eis('playwright').chromium; } catch { return createRequire('/opt/node22/lib/node_modules/')('playwright').chromium; } }

/** beelden: [{svg, titel?}], raster: hulplijnen om de 20 beeldpunten */
export async function blad(beelden, uit, { kolommen = 4, schaal = 1, tussen = 10, titels = true, raster = false, vak = [0, 0, 400, 480], grond = '#fbfaf5' } = {}) {
  const [x, y, b, h] = vak; const T = titels ? 26 / schaal : 0; const r = Math.ceil(beelden.length / kolommen);
  const W = kolommen * (b + tussen) + tussen; const H = r * (h + tussen + T) + tussen; let s = '';
  beelden.forEach((q, i) => {
    const X = tussen + (i % kolommen) * (b + tussen); const Y = tussen + Math.floor(i / kolommen) * (h + tussen + T); let l = '';
    if (raster) { for (let g = 0; g <= 480; g += 20) l += `<path d="M0 ${g}H400${g <= 400 ? `M${g} 0V480` : ''}" stroke="${g % 100 ? '#08f' : '#f0f'}" stroke-width="${g % 100 ? .3 : .8}"/>${g % 40 ? '' : `<text x="${x + 2}" y="${g}" font-size="9" fill="#08f">${g}</text><text x="${g}" y="${y + 9}" font-size="9" fill="#08f">${g}</text>`}`; }
    s += `<svg x="${X}" y="${Y}" width="${b}" height="${h}" viewBox="${x} ${y} ${b} ${h}">${q.svg.replace(/^<svg[^>]*>|<\/svg>$/g, '')}${l}</svg>`;
    if (titels) s += `<text x="${X + b / 2}" y="${Y + h + T * .75}" font-family="sans-serif" font-size="${18 / schaal}" text-anchor="middle" fill="#17303a">${q.titel ?? ''}</text>`;
  });
  const p = await browser().launch(); const v = await p.newPage({ viewport: { width: Math.ceil(W * schaal), height: Math.ceil(H * schaal) } });
  await v.setContent(`<body style="margin:0;background:${grond}"><svg xmlns="http://www.w3.org/2000/svg" width="${W * schaal}" height="${H * schaal}" viewBox="0 0 ${W} ${H}" style="display:block">${s}</svg>`);
  await v.screenshot({ path: uit }); await p.close();
  return [Math.ceil(W * schaal), Math.ceil(H * schaal)];
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [,, uit, kol, schaal, ...b] = process.argv;
  console.log(await blad(b.map((f) => ({ svg: readFileSync(f, 'utf8'), titel: f.split('/').pop().replace('.svg', '') })), uit, { kolommen: +kol, schaal: +schaal }));
}
