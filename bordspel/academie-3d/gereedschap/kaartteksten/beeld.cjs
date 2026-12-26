// Tekent kaart.png: een kaart uit het spel met erbij welke kolom van de Excel waar staat.
// Gebruik: node gereedschap/kaartteksten/beeld.cjs (vraagt Playwright met Chromium, en Python met Pillow om het beeld lichter te maken).
// Enkel nodig als de kaart er anders gaat uitzien of als een kolom een andere naam krijgt.
const { chromium } = require('playwright');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');

const hier = __dirname; const uit = process.argv[2] || path.join(hier, 'kaart.png');
const DENKER = 62; // plaats van Hannah Arendt in de lijst: heeft alle velden en een kracht met tekens

(async () => {
  const KLEUR = Object.fromEntries((await import('../kaartteksten.mjs')).BLADEN.map((b) => [b.naam, b.kleur]));
  const map = fs.mkdtempSync(path.join(os.tmpdir(), 'kaart-'));
  fs.writeFileSync(path.join(map, 'leeg.json'), '{}');
  execFileSync(process.execPath, [path.join(hier, '../../build.mjs'), '--teksten', path.join(map, 'leeg.json'), '--uit', path.join(map, 'app.html')]);
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await br.newPage({ viewport: { width: 1366, height: 1500 }, deviceScaleFactor: 2 }); p.setDefaultTimeout(20000);
  await p.goto(`file://${path.join(map, 'app.html')}`); await p.waitForFunction(() => window.academie);

  // Een stuk van het scherm als beeld, met de plaats van elke tekst erin. tot: waar het beeld onderaan stopt.
  const knip = async (sel, delen, tot = null) => {
    const e = p.locator(sel).first(); await e.scrollIntoViewIfNeeded(); await p.waitForTimeout(250);
    const plekken = await e.evaluate((vak, [d, einde]) => {
      const v = vak.getBoundingClientRect();
      const plek = ([naam, s, laatste]) => {
        const w = document.createTreeWalker(vak.querySelector(s), NodeFilter.SHOW_TEXT); const t = [];
        while (w.nextNode()) if (w.currentNode.data.trim() && !w.currentNode.parentElement.closest('.sr')) t.push(w.currentNode);
        const vakken = (laatste ? t.slice(-1) : t).flatMap((x) => { const r = document.createRange(); r.selectNodeContents(x); return [...r.getClientRects()]; });
        const boven = Math.min(...vakken.map((r) => r.top)); const onder = Math.max(...vakken.map((r) => r.bottom));
        return [naam, { rechts: Math.max(...vakken.map((r) => r.right)) - v.left, midden: (boven + onder) / 2 - v.top }];
      };
      return { x: v.left, y: v.top, b: v.width, h: einde ? vak.querySelector(einde).getBoundingClientRect().bottom - v.top + 8 : v.height, delen: d.map(plek) };
    }, [delen, tot]);
    return { ...plekken, beeld: (await p.screenshot({ clip: { x: plekken.x, y: plekken.y, width: plekken.b, height: plekken.h } })).toString('base64') };
  };

  await p.getByRole('button', { name: 'Denkersgids' }).click();
  await p.locator(`.gids-lijst [data-c="${DENKER}"]`).click();
  await p.addStyleTag({ content: '.gids-detail { overflow: visible !important; max-height: none !important; } .gids-detail .knop { display: none !important; } .venster, .venster-in, .gids { max-height: none !important; } .gids { grid-template-columns: 1fr 500px !important; } .gids-detail { grid-template-columns: 1fr !important; } .gk .trad span { visibility: hidden; }' });
  const kaart = await knip('.gids-detail', [
    ['Denkers|Naam', '.wie h3'], ['Denkers|Geboorteplaats', '.jaren', true], ['Denkers|Citaat', '.gk-idee blockquote'], ['Denkers|Vraag', '.vraag-op-kaart'],
    ['Denkers|Kernbegrip en Kernidee', '.gk-idee .kern'], ['Krachten|Waarom deze kracht?', '.gk-kracht .waarom'], ['Krachten|Tekst van de kracht', '.gk-kracht .regel'],
    ['Denkers|Uitleg', '.gids-tekst p'], ['Denkers|Bron van het citaat', '.gids-tekst dd'], ['Denkers|Stroming', '.gids-tekst dd:nth-of-type(4)'], ['Denkers|Werk, Jaar van dat werk', '.gids-tekst dd:nth-of-type(5)'],
  ], '.gids-tekst dd:nth-of-type(5)');
  await p.keyboard.press('Escape');

  await p.addStyleTag({ content: '.hand .hk { filter: none !important; opacity: 1 !important; } .hand .hk::after { display: none !important; } .lw-nu { display: none !important; }' });
  await p.setViewportSize({ width: 1366, height: 768 });
  await p.evaluate(async (c) => {
    const a = window.academie; a.I.tempo = 'meteen'; a.pasIn();
    a.nieuw([{ naam: 'Jij', avatar: 'uil', soort: 'mens', kleur: 0 }, { naam: 'Vos', avatar: 'vos', soort: 'computer', niveau: 'student', kleur: 1 }], { seed: 7 });
    while (!a.T) await new Promise((j) => setTimeout(j, 10));
    const sein = ++a.sein; a.sluitVensters(); const T = a.T;
    for (let q = 0; q < 2; q++) { T.spelers[q].niveau = 'student'; if (!T.s.sp[q].opzet?.klaar) T.opzetComputer(q); }
    T.s.sp[0].hand = [c];
    a.toonStand(0); a.lus(sein);
  }, DENKER);
  await p.waitForTimeout(1500);
  const hand = await knip('.hand .hk', [['Denkers|Korte naam', '.naam']]);
  await p.evaluate(() => { const s = window.academie.scherm; s.toonGroot(document.querySelector('.werken'), { lw: 14 }); clearTimeout(s.grootKlok); });
  const werk = await knip('.groot .lw', [['Levenswerken|Naam', '.lw-naam'], ['Levenswerken|Wat telt', '.lw-tekst']]);
  await p.evaluate(() => { window.academie.scherm.grootVak.hidden = true; });
  await p.locator('.doel').first().click();
  const doel = await knip('dialog[open] .doelkop', [['Denkrichtingen|Naam', 'b'], ['Denkrichtingen|Wat telt', 'p']]);

  // Alles op een blad: links de kaart, rechts de kolommen, lijnen ertussen.
  const M = 0.74; const X = 392; const labels = []; const lijnen = [];
  const zet = (d, x, y, m, lx) => {
    let laatste = -99;
    for (const [naam, q] of d.delen) {
      const [blad, kolom] = naam.split('|'); const doely = y + q.midden * m; const tx = x + q.rechts * m + 8;
      const ly = naam === 'Denkers|Naam' && m < 0.8 ? doely - 13 : Math.max(doely, laatste + 27); laatste = ly; // boven de punten langs
      labels.push(`<div class="l" style="left:${lx}px;top:${ly - 12}px;background:${KLEUR[blad]}">${kolom}</div>`);
      const lijn = `d="M${lx} ${ly} L${Math.min(lx, tx + 6 + Math.abs(ly - doely))} ${ly} L${tx + 4} ${doely} L${tx} ${doely}"`;
      lijnen.push(`<path ${lijn} class="rand"/><path ${lijn} stroke="${KLEUR[blad]}"/><circle cx="${tx}" cy="${doely}" r="3.8" fill="${KLEUR[blad]}" stroke="#fff" stroke-width="1.4"/>`);
    }
    return `<img src="data:image/png;base64,${d.beeld}" style="left:${x}px;top:${y}px;width:${d.b * m}px;height:${d.h * m}px">`;
  };
  const hoogKaart = kaart.h * M; const y2 = 34 + hoogKaart + 46;
  const beelden = [zet(kaart, 0, 34, M, X), zet(hand, 0, y2, 1, 150), zet(werk, 0, y2 + hand.h + 44, 0.9, werk.b * 0.9 + 40), zet(doel, 0, y2 + hand.h + werk.h * 0.9 + 88, 0.9, Math.max(...doel.delen.map(([, q]) => q.rechts)) * 0.9 + 50)];
  const kop = (y, t, blad) => `<h2 style="top:${y}px;color:${KLEUR[blad]}">${t}</h2>`;
  const hoog = y2 + hand.h + werk.h * 0.9 + 88 + doel.h * 0.9 + 12;
  const html = `<!doctype html><meta charset="utf-8"><style>
    body { margin: 0; background: #fff; width: 620px; height: ${hoog}px; position: relative; font-family: Arial, 'Liberation Sans', sans-serif; }
    img { position: absolute; border-radius: 6px; } svg { position: absolute; inset: 0; overflow: visible; } path { fill: none; stroke-width: 1.8; } path.rand { stroke: #fff; stroke-width: 4.6; }
    .l { position: absolute; color: #fff; font-weight: 700; font-size: 13.5px; line-height: 24px; padding: 0 9px; border-radius: 4px; white-space: nowrap; }
    h2 { position: absolute; left: 0; margin: 0; font-size: 15px; line-height: 22px; }
    .sleutel { position: absolute; right: 0; top: 4px; white-space: nowrap; font-size: 12.5px; line-height: 22px; font-weight: 700; } .sleutel i { display: inline-block; width: 12px; height: 12px; border-radius: 3px; margin: 0 5px -1px 0; } .sleutel span { margin-left: 14px; }
    </style>${kop(4, 'Grote kaart en Denkersgids', 'Denkers')}<div class="sleutel">${['Denkers', 'Krachten'].map((b) => `<span style="color:${KLEUR[b]}"><i style="background:${KLEUR[b]}"></i>Blad ${b}</span>`).join('')}</div>
    ${kop(y2 - 28, 'Kaart in je hand', 'Denkers')}${kop(y2 + hand.h + 16, 'Blad Levenswerken', 'Levenswerken')}${kop(y2 + hand.h + werk.h * 0.9 + 60, 'Blad Denkrichtingen', 'Denkrichtingen')}
    ${beelden.join('')}<svg width="620" height="${hoog}">${lijnen.join('')}</svg>${labels.join('')}`;
  const q = await br.newPage({ viewport: { width: 620, height: Math.ceil(hoog) }, deviceScaleFactor: 2 });
  await q.setContent(html); await q.waitForTimeout(200); await q.screenshot({ path: uit });
  await br.close(); fs.rmSync(map, { recursive: true, force: true });
  execFileSync('python3', ['-I', '-c', 'import sys; from PIL import Image as I; I.open(sys.argv[1]).convert("RGB").quantize(256, I.Quantize.MEDIANCUT, dither=I.Dither.NONE).save(sys.argv[1], optimize=True)', uit]);
  console.log(`${path.relative(process.cwd(), uit)}: ${(fs.statSync(uit).size / 1024).toFixed(0)} kB, 620 x ${Math.ceil(hoog)}`);
})().catch((e) => { console.error(e); process.exit(1); });
