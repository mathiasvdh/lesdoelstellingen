// Haalt de gebruikte game-icons uit een lokale kopie van https://github.com/game-icons/icons (CC BY 3.0)
// en schrijft src/ui/iconenlijst.js. Gebruik: node gereedschap/iconen.mjs <map met game-icons>
import fs from 'node:fs';
import path from 'node:path';

const bron = process.argv[2];
const LIJST = {
  W: 'lorc/scales.svg', r0: 'lorc/open-book.svg', r1: 'lorc/quill-ink.svg', r2: 'skoll/talk.svg',
  bruin: 'lorc/cycle.svg', wit: 'delapouite/graduate-cap.svg', roze: 'lorc/whirlwind.svg', blauw: 'lorc/sands-of-time.svg', geel: 'lorc/laurels.svg',
  uil: 'lorc/owl.svg', vos: 'caro-asercion/fox.svg', egel: 'caro-asercion/hedgehog.svg', schildpad: 'delapouite/tortoise.svg',
  vleermuis: 'delapouite/bat.svg', vlinder: 'lorc/butterfly.svg', kat: 'lorc/cat.svg', eend: 'delapouite/duck.svg',
  tempel: 'delapouite/greek-temple.svg', boeken: 'delapouite/bookshelf.svg', zegel: 'lorc/wax-seal.svg',
};
export function pad(svg) {
  const paden = [...svg.matchAll(/<path[^>]*\bd="([^"]+)"[^>]*>/g)].map((m) => m[1]).filter((d) => !/^M0 0h512v512H0z$/i.test(d.trim()));
  return paden.join('');
}
const uit = {};
const makers = new Set();
for (const [k, p] of Object.entries(LIJST)) {
  uit[k] = pad(fs.readFileSync(path.join(bron, p), 'utf8'));
  makers.add(p.split('/')[0]);
}
fs.writeFileSync(new URL('../src/ui/iconenlijst.js', import.meta.url),
  `// Gemaakt door gereedschap/iconen.mjs. Iconen van game-icons.net, licentie CC BY 3.0, makers: ${[...makers].sort().join(', ')}.\nexport const GAME_ICONS = ${JSON.stringify(uit, null, 1)};\nexport const MAKERS = ${JSON.stringify([...makers].sort())};\n`);
console.log(Object.keys(uit).length, 'iconen', [...makers].join(', '));
