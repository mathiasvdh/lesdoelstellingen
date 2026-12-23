// Zet een map met portretten (<denkernummer>-<naam>.svg of <naam>.svg met een tabel) in src/ui/portretten.js.
// Gebruik: node gereedschap/portretten.mjs <map>
import fs from 'node:fs';
import path from 'node:path';

const map = process.argv[2];
const VAST = { socrates: 6, hypatia: 17, averroes: 22, nietzsche: 54, beauvoir: 61, fanon: 94 };
const uit = {};
for (const f of fs.readdirSync(map).filter((x) => x.endsWith('.svg')).sort()) {
  const naam = path.basename(f, '.svg');
  const id = Number.parseInt(naam, 10) || VAST[naam];
  if (!id) throw new Error(`Geen denkernummer voor ${f}`);
  let s = fs.readFileSync(path.join(map, f), 'utf8').replace(/<\?xml[^>]*>|<!--.*?-->/gs, '').trim();
  if (!/^<svg[^>]*\swidth=/.test(s)) { const [, b, h] = s.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/); s = s.replace('<svg', `<svg width="${b}" height="${h}"`); }
  uit[id] = s;
}
const t = `// Portretten als SVG, per denkernummer. Gemaakt door gereedschap/portretten.mjs.\nexport const PORTRETTEN = ${JSON.stringify(uit, null, 1)};\n`;
fs.writeFileSync(new URL('../src/ui/portretten.js', import.meta.url), t);
console.log(Object.keys(uit).length, 'portretten', (t.length / 1024).toFixed(0), 'kB');
