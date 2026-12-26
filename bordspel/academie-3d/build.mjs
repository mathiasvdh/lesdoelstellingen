// Bouwt de hele app tot een enkel HTML-bestand: ../app/index.html
// Gebruik: node build.mjs [--uit pad] [--teksten pad]
// Met --teksten bouw je een proefversie met andere kaartteksten dan die in src/data/eigen-teksten.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
import { STANDAARDBORD } from './src/scene/bordstijlen.js';

const hier = path.dirname(fileURLToPath(import.meta.url));
const arg = process.argv.slice(2);
const uit = arg.includes('--uit') ? path.resolve(arg[arg.indexOf('--uit') + 1]) : path.join(hier, '../app/index.html');
const klein = !arg.includes('--leesbaar');
// Het standaardbord zit in de app. Met --met-borden zitten ook de andere erin, om ze zonder website te proberen.
const mee = arg.includes('--met-borden') ? [1, 2, 3] : [STANDAARDBORD].filter(Boolean);
const borden = [...mee.map((nr) => `stijl-${nr}`), ...(mee.length ? ['achtergrond'] : [])];
const teksten = arg.includes('--teksten') ? path.resolve(arg[arg.indexOf('--teksten') + 1]) : null;
const andereTeksten = { name: 'teksten', setup: (b) => b.onResolve({ filter: /eigen-teksten\.json$/ }, () => ({ path: teksten })) };

// Uit citaten.json gaat enkel mee wat het spel toont. De herkomst van de Nederlandse tekst is er voor wie de citaten nakijkt.
const citaten = { name: 'citaten', setup: (b) => b.onLoad({ filter: /citaten\.json$/ }, (x) => ({ loader: 'json', contents: JSON.stringify(JSON.parse(fs.readFileSync(x.path, 'utf8')).map(({ nr, citaat, vraag, aanloop, bron, soort }) => ({ nr, citaat, vraag, aanloop, bron, soort }))) })) };

// De licentietekst van elk pakket dat in de bundel zit, en van het gezichtsmodel achter de tekeningen. Die moet meegaan met de app.
function licenties(meta) {
  const pakketten = [...new Set(Object.keys(meta.inputs).map((x) => x.match(/.*node_modules\/((?:@[^/]+\/)?[^/]+)/)?.[1]).filter(Boolean))].sort();
  const model = `ICT-FaceKit (vormen van de gezichten in de tekeningen)\n\n${fs.readFileSync(path.join(hier, '../prenten/ICT-FaceKit-LICENSE.txt'), 'utf8').trim()}`;
  return [...pakketten.map((naam) => {
    const map = path.join(hier, 'node_modules', naam);
    const bestand = fs.readdirSync(map).find((x) => /^licen[sc]e/i.test(x));
    if (!bestand) throw new Error(`Geen licentietekst gevonden voor ${naam}`);
    return `${naam} ${JSON.parse(fs.readFileSync(path.join(map, 'package.json'), 'utf8')).version}\n\n${fs.readFileSync(path.join(map, bestand), 'utf8').trim()}`;
  }), model].join(`\n\n${'-'.repeat(60)}\n\n`);
}

export async function bouw() {
  const r = await esbuild.build({
    entryPoints: [path.join(hier, 'src/main.js')],
    bundle: true, write: false, format: 'iife', target: ['chrome100', 'firefox100', 'safari15.4'],
    minify: klein, legalComments: 'none', charset: 'utf8', outdir: '/', logLevel: 'warning',
    loader: { '.woff2': 'dataurl', '.svg': 'text', '.bin': 'base64' },
    metafile: true, plugins: teksten ? [citaten, andereTeksten] : [citaten],
  });
  const js = r.outputFiles.find((f) => f.path.endsWith('.js')).text.replaceAll('</script', '<\\/script');
  const css = r.outputFiles.find((f) => f.path.endsWith('.css'))?.text ?? '';
  const sjabloon = fs.readFileSync(path.join(hier, 'src/index.html'), 'utf8');
  const verf = borden.map((n) => fs.readFileSync(path.join(hier, '../app/bord', `${n}.js`), 'utf8')).join('');
  const html = sjabloon.replace('/*STIJL*/', () => css).replace('/*LICENTIES*/', () => licenties(r.metafile).replaceAll('</', '<\\/')).replace('/*CODE*/', () => verf + js);
  fs.mkdirSync(path.dirname(uit), { recursive: true });
  fs.writeFileSync(uit, html);
  return { grootte: html.length, meta: r.metafile };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t = Date.now();
  const { grootte } = await bouw();
  console.log(`${path.relative(process.cwd(), uit)}: ${(grootte / 1024).toFixed(0)} kB in ${Date.now() - t} ms`);
}
