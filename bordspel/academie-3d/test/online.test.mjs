// Samen online: de lijn tussen gastheer en gast, op een nagebootst netwerk met een nagebootste klok.
import { afterEach, beforeEach, mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

// Node kiest van peerjs een andere uitvoering dan de bundel. Neem hier dezelfde als in het spel.
register(`data:text/javascript,${encodeURIComponent("export const resolve = (s, c, n) => n(s === 'peerjs' ? 'peerjs/dist/bundler.mjs' : s, c);")}`, import.meta.url);
const { Gast, Gastheer, nettecode } = await import('../src/net/online.js');

globalThis.location ??= { search: '' };
globalThis.addEventListener ??= () => {};
globalThis.removeEventListener ??= () => {};

// --- Een netwerk zonder internet: dezelfde gebeurtenissen als PeerJS ---
let peers; let pogingen; let traag; let nr;
class Bel {
  constructor() { this.oren = {}; }
  on(k, f) { (this.oren[k] ||= []).push(f); return this; }
  roep(k, ...x) { for (const f of this.oren[k] || []) f(...x); }
}
class Lijn extends Bel {
  constructor(nummer, kant) { super(); this.nummer = nummer; this.kant = kant; this.open = false; }
  send(x) { if (this.open) setTimeout(() => { if (this.ander.open) this.ander.roep('data', x); }, 5 + traag(this, x)); }
  close() { if (!this.open) return; this.open = false; this.roep('close'); setTimeout(() => this.ander.close(), 5); }
}
class NepPeer extends Bel {
  constructor(id) { super(); this.id = id; this.lijnen = []; peers.set(id, this); setTimeout(() => { if (!this.destroyed) this.roep('open', id); }, 5); }
  connect(naar) {
    const n = ++nr; const a = new Lijn(n, 'gast'); const b = new Lijn(n, 'gastheer'); a.ander = b; b.ander = a; this.lijnen.push(a);
    setTimeout(() => {
      const host = peers.get(naar);
      if (!host || this.destroyed) { this.roep('error', { type: 'peer-unavailable' }); return; }
      host.lijnen.push(b); host.roep('connection', b); a.open = b.open = true; b.roep('open'); a.roep('open');
    }, 10);
    return a;
  }
  destroy() { if (this.destroyed) return; this.destroyed = true; if (peers.get(this.id) === this) peers.delete(this.id); for (const c of this.lijnen) c.close(); }
}
const maakPeer = (id) => { if (typeof id === 'string') return new NepPeer(id); pogingen++; return new NepPeer(`gast-${pogingen}`); };

// Laat de klok lopen en geef beloften telkens de kans om verder te gaan.
async function loop(ms) { for (let t = 0; t < ms; t += 25) { mock.timers.tick(25); await new Promise((ja) => { setImmediate(ja); }); } }

let open;
beforeEach(() => { mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] }); peers = new Map(); pogingen = 0; nr = 0; traag = () => 0; open = []; });
afterEach(async () => { for (const x of open) x.sluit(); await loop(500); mock.timers.reset(); });

async function gastheer(o = {}) {
  const nieuws = [];
  const h = new Gastheer({ merk: 7, dieren: ['uil', 'vos'], maakPeer, bij: (soort, z) => { nieuws.push([soort, z.naam]); if (soort === 'binnen') h.stuur(z, { t: 'lobby', spelers: h.zetels.map((x) => x.naam) }); }, ...o });
  open.push(h); const klaar = h.open(); await loop(50); await klaar;
  return Object.assign(h, { nieuws });
}
function gast(h, naam, o = {}) {
  const nieuws = [];
  const g = new Gast({ code: h.code, naam, avatar: 'vos', sleutel: `sleutel-${naam}`, merk: 7, maakPeer, bij: (...x) => nieuws.push(x), ...o });
  open.push(g); g.nieuws = nieuws; g.uitslag = null;
  g.begin().then(() => { g.uitslag = 'binnen'; }, (e) => { g.uitslag = e; });
  return g;
}
const namen = (h) => h.zetels.map((z) => z.naam);

test('een gast komt binnen en krijgt de lijst van de wachtkamer', async () => {
  const h = await gastheer(); const g = gast(h, 'Bram'); await loop(200);
  assert.equal(g.uitslag, 'binnen');
  assert.deepEqual(namen(h), ['Bram']);
  assert.deepEqual(await g.volgende(), { t: 'lobby', spelers: ['Bram'] });
  assert.equal(pogingen, 1);
});

test('berichten van de gast komen enkel over de eigen lijn, en enkel als ze bestaan', async () => {
  const h = await gastheer(); const g = gast(h, 'Bram'); await loop(200);
  g.stuur({ t: 'doe', n: 1, i: 3 }); g.stuur({ t: 'onzin' }); g.lijn.send('geen json'); g.lijn.send('null'); await loop(100);
  assert.deepEqual(h.zetels[0].post, [{ t: 'doe', n: 1, i: 3 }]);
});

test('een foute code geeft meteen een melding, zonder tweede poging', async () => {
  const h = await gastheer(); const g = gast({ code: h.code === 'ABCD' ? 'ABCE' : 'ABCD' }, 'Bram'); await loop(200);
  assert.equal(g.uitslag.type, 'peer-unavailable'); await loop(30000);
  assert.equal(pogingen, 1); assert.deepEqual(g.nieuws, []);
});

test('komt het eerste antwoord te laat, dan volgt een tweede poging en blijft de gast binnen', async () => {
  const h = await gastheer(); traag = (c) => (c.nummer === 1 && c.kant === 'gastheer' ? 10000 : 0);
  const g = gast(h, 'Bram'); await loop(12000);
  assert.equal(g.uitslag, 'binnen'); assert.equal(pogingen, 2);
  await loop(60000);
  assert.equal(pogingen, 2, 'er loopt geen andere poging meer in stilte');
  assert.deepEqual(namen(h), ['Bram']); assert.ok(h.zetels[0].lijn.open); assert.deepEqual(g.nieuws, []);
});

test('lukt ook de tweede poging niet, dan stopt het daar', async () => {
  const h = await gastheer(); traag = (c) => (c.kant === 'gastheer' ? 60000 : 0);
  const g = gast(h, 'Bram'); await loop(26000);
  assert.equal(g.uitslag.type, 'timeout'); await loop(60000);
  assert.equal(pogingen, 2); assert.deepEqual(namen(h), []); assert.deepEqual(g.nieuws, []);
});

test('sluit de gast het venster tussen twee pogingen, dan komt er geen tweede', async () => {
  const h = await gastheer(); traag = (c) => (c.kant === 'gastheer' ? 60000 : 0);
  const g = gast(h, 'Bram'); await loop(6100); g.sluit(); await loop(30000);
  assert.equal(pogingen, 1); assert.equal(g.uitslag.type, 'timeout');
});

test('een vol spel weigert, ook wie terug wil komen, en die blijft dan niet proberen', async () => {
  let vol = false; const h = await gastheer({ vol: () => vol }); const g = gast(h, 'Bram'); await loop(200);
  vol = true; g.lijn.close(); await loop(4000);
  assert.deepEqual(g.nieuws, [['weg'], ['nee', 'Dit spel is vol.']]); assert.equal(pogingen, 2);
  vol = false; await loop(60000);
  assert.equal(pogingen, 2); assert.deepEqual(namen(h), [], 'geen spook in de wachtkamer');
});

test('valt de lijn weg tijdens het spel, dan komt de gast terug op de eigen plaats', async () => {
  const h = await gastheer(); const g = gast(h, 'Bram'); await loop(200);
  h.zetels[0].p = 2; h.bezig = true; g.lijn.close(); await loop(100);
  assert.equal(h.isDaar(2), false); await loop(5000);
  assert.equal(h.isDaar(2), true); assert.equal(h.zetels.length, 1);
  assert.deepEqual(g.nieuws, [['weg'], ['terug']]); assert.deepEqual(h.nieuws, [['binnen', 'Bram'], ['weg', 'Bram'], ['binnen', 'Bram']]);
});

test('blijft een poging om terug te komen hangen, dan volgt na enkele seconden een nieuwe', async () => {
  const h = await gastheer(); const g = gast(h, 'Bram'); await loop(200); h.zetels[0].p = 1; h.bezig = true;
  traag = (c) => (c.nummer === 2 ? 1e9 : 0); g.lijn.close(); await loop(8000);
  assert.equal(h.isDaar(1), false); assert.equal(pogingen, 2); await loop(3000);
  assert.equal(h.isDaar(1), true); assert.equal(pogingen, 3); assert.deepEqual(g.nieuws, [['weg'], ['terug']]);
});

test('wie tijdens de onderbreking al op een bericht wachtte, neemt het eerste na het herstel niet weg', async () => {
  const h = await gastheer(); const g = gast(h, 'Bram'); await loop(200); await g.volgende();
  g.lijn.close(); await loop(100); assert.deepEqual(g.nieuws, [['weg']]);
  let oud = null; g.volgende().then((m) => { oud = m; });
  await loop(4000);
  assert.deepEqual(g.nieuws, [['weg'], ['terug']]); assert.equal(oud, null);
  assert.deepEqual(await Promise.race([g.volgende(), Promise.resolve(null)]), { t: 'lobby', spelers: ['Bram'] });
});

test('is de gastheer even weg, dan blijft de gast proberen tot die er weer is', async () => {
  const h = await gastheer(); const g = gast(h, 'Bram'); await loop(200); h.zetels[0].p = 1; h.bezig = true;
  const x = h.bewaar(); clearInterval(h.klok); h.peer.destroy(); await loop(20000);
  assert.deepEqual(g.nieuws, [['weg']]); assert.ok(pogingen > 3);
  const h2 = await gastheer(x); await loop(5000);
  assert.equal(h2.code, h.code); assert.equal(h2.isDaar(1), true); assert.deepEqual(g.nieuws, [['weg'], ['terug']]);
});

test('als het spel begonnen is, kan enkel een bekende speler nog binnen', async () => {
  const h = await gastheer(); const g = gast(h, 'Bram'); await loop(200); h.zetels[0].p = 1; h.bezig = true;
  const v = gast(h, 'Cleo'); await loop(1000);
  assert.equal(v.uitslag.reden, 'Dit spel is al begonnen.'); assert.deepEqual(namen(h), ['Bram']); assert.ok(g.lijn.open);
  // Zelfde naam op een ander toestel: enkel als de plaats vrij is.
  const b = gast(h, 'bram', { sleutel: 'ander-toestel' }); await loop(1000); assert.equal(b.uitslag.reden, 'Dit spel is al begonnen.');
  g.sluit(); await loop(1000); const c = gast(h, 'bram', { sleutel: 'ander-toestel' }); await loop(1000);
  assert.equal(c.uitslag, 'binnen'); assert.equal(h.isDaar(1), true); assert.equal(h.zetels.length, 1);
});

test('hetzelfde toestel in een tweede venster neemt de plaats over', async () => {
  const h = await gastheer(); const g = gast(h, 'Bram'); await loop(200); const g2 = gast(h, 'Bram'); await loop(5000);
  assert.equal(g2.uitslag, 'binnen'); assert.deepEqual(namen(h), ['Bram']);
  assert.deepEqual(g.nieuws, [['nee', 'Je speelt verder in een ander venster.']]); await loop(30000); assert.equal(pogingen, 2);
});

test('een andere versie van het spel komt er niet in', async () => {
  const h = await gastheer(); const g = gast(h, 'Bram', { merk: 8 }); await loop(1000);
  assert.match(g.uitslag.reden, /andere versie/); assert.deepEqual(namen(h), []);
});

test('zegt een gast 16 seconden niets, dan komt de plaats vrij', async () => {
  const h = await gastheer(); const g = gast(h, 'Bram'); await loop(200); h.zetels[0].p = 1; h.bezig = true;
  await loop(30000); assert.equal(h.isDaar(1), true, 'wie antwoordt, blijft binnen');
  traag = (c) => (c.kant === 'gast' ? 1e9 : 0); await loop(21000);
  assert.equal(h.isDaar(1), false); assert.deepEqual(h.nieuws.at(-1), ['weg', 'Bram']); assert.deepEqual(g.nieuws, [['weg']]);
});

test('na de uitslag probeert de gast niet meer opnieuw, en gaat er niets verloren', async () => {
  const h = await gastheer(); const g = gast(h, 'Bram'); await loop(200); await g.volgende();
  h.stuur(h.zetels[0], { t: 'stap', n: 1, ev: [{ e: 'einde' }] }); await loop(50); h.peer.destroy(); await loop(60000);
  assert.deepEqual(g.nieuws, [['nee']]); assert.equal(pogingen, 1);
  assert.deepEqual(await g.volgende(), { t: 'stap', n: 1, ev: [{ e: 'einde' }] });
});

test('sluit de gastheer het spel, dan krijgt de gast de reden', async () => {
  const h = await gastheer(); const g = gast(h, 'Bram'); await loop(200); h.sluit(); await loop(1000);
  assert.deepEqual(g.nieuws, [['nee', 'De maker heeft het spel gesloten.']]); await loop(30000); assert.equal(pogingen, 1);
});

test('een code bevat enkel hoofdletters, hoe ze ook getypt is', () => {
  assert.equal(nettecode(' ab-c d '), 'ABCD'); assert.equal(nettecode('a1b2c3d4e'), 'ABCD'); assert.equal(nettecode(null), '');
});
