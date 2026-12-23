// Maakt bots op basis van een beschrijving, bv. { soort: 'denker', net: 'pad.json', proef: 2 }.
import fs from 'node:fs';
import { Vuist } from '../src/bots/vuist.js';
import { Denker } from '../src/bots/denker.js';
import { Zoeker } from '../src/bots/zoeker.js';
import { Net, netUitTekst } from '../src/bots/net.js';
import { maakBot as spelBot } from '../src/spel/computer.js';

export class Willekeurig {
  constructor(R, kans) { this.R = R; this.kans = kans; this.naam = 'willekeurig'; }

  opzet(s, p) {
    const o = s.sp[p].opzet;
    const n = Math.floor(this.kans() * 6);
    const hussel = (a) => a.map((x) => [this.kans(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    const idee = [0, 0, 0, 0, 0];
    hussel([0, 1, 2, 3, 4]).slice(0, 5 - n).forEach((t) => { idee[t] = 1; });
    return { kaarten: hussel(o.kaarten).slice(0, n), idee, bonus: o.bonus[Math.floor(this.kans() * 2)] };
  }

  kies(s) { return Math.floor(this.kans() * s.dec.opt.length); }
}

const netten = new Map();
export async function maakBot(R, b, kans) {
  if (b.soort === 'willekeurig') return new Willekeurig(R, kans);
  if (b.soort === 'vuistregel') { const x = new Vuist(R, { ...b, kans }); x.naam = b.naam || 'vuistregel'; return x; }
  if (b.soort === 'zoeker') { const x = new Zoeker(R, { ...b, kans }); x.naam = 'zoeker'; return x; }
  if (b.soort === 'denker') {
    let net = b.gewichten ? new Net(b.maten, b.gewichten) : netten.get(b.net);
    if (!net) { net = netUitTekst(fs.readFileSync(b.net, 'utf8')); netten.set(b.net, net); }
    const x = new Denker(R, net, { ...b, kans });
    x.naam = b.naam || 'denker';
    return x;
  }
  if (b.soort === 'niveau') { const x = spelBot(R, b.niveau, Math.floor(kans() * 2 ** 31)); x.naam = b.naam || b.niveau; return x; }
  throw new Error(`Onbekende bot ${b.soort}`);
}
