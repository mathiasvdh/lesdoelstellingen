// Bouwt de hele app tot een enkel HTML-bestand: ../app/index.html
// Gebruik: node build.mjs [--kijk] [--uit pad]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const hier = path.dirname(fileURLToPath(import.meta.url));
const arg = process.argv.slice(2);
const uit = arg.includes('--uit') ? path.resolve(arg[arg.indexOf('--uit') + 1]) : path.join(hier, '../app/index.html');
const klein = !arg.includes('--leesbaar');

export async function bouw() {
  const r = await esbuild.build({
    entryPoints: [path.join(hier, 'src/main.js')],
    bundle: true, write: false, format: 'iife', target: ['chrome100', 'firefox100', 'safari15.4'],
    minify: klein, legalComments: 'none', charset: 'utf8', outdir: '/', logLevel: 'warning',
    loader: { '.woff2': 'dataurl', '.svg': 'text', '.bin': 'base64' },
    metafile: true,
  });
  const js = r.outputFiles.find((f) => f.path.endsWith('.js')).text.replaceAll('</script', '<\\/script');
  const css = r.outputFiles.find((f) => f.path.endsWith('.css'))?.text ?? '';
  const sjabloon = fs.readFileSync(path.join(hier, 'src/index.html'), 'utf8');
  const html = sjabloon.replace('/*STIJL*/', () => css).replace('/*CODE*/', () => js);
  fs.mkdirSync(path.dirname(uit), { recursive: true });
  fs.writeFileSync(uit, html);
  return { grootte: html.length, meta: r.metafile };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const t = Date.now();
  const { grootte } = await bouw();
  console.log(`${path.relative(process.cwd(), uit)}: ${(grootte / 1024).toFixed(0)} kB in ${Date.now() - t} ms`);
}
