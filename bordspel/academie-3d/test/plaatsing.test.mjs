// Berichten en tips bedekken niets wat de speler nodig heeft.
import test from 'node:test';
import assert from 'node:assert/strict';
import { besteZone, vrijStuk } from '../src/ui/plaatsing.js';
import { rng } from '../sim/metrieken.mjs';

const vak = (left, top, breed, hoog) => ({ left, top, right: left + breed, bottom: top + hoog });
const raakt = (z, x) => x.right > z.l && x.left < z.r && x.bottom > z.t && x.top < z.b;

test('het vrije stuk raakt nooit een hindernis', () => {
  const r = rng(4); const n = (a, b) => a + Math.floor(r() * (b - a));
  for (let i = 0; i < 4000; i++) {
    const zone = { l: n(0, 300), t: n(0, 200) }; zone.r = zone.l + n(50, 300); zone.b = zone.t + n(20, 400);
    const hinder = Array.from({ length: n(0, 9) }, () => vak(n(-50, 600), n(-50, 600), n(1, 200), n(1, 200))); const ruim = n(0, 12);
    const s = vrijStuk(zone, hinder, ruim);
    assert.ok(s.t >= zone.t && s.b <= zone.b && s.b >= s.t && s.l === zone.l && s.r === zone.r);
    if (s.b > s.t) for (const x of hinder) assert.ok(!raakt({ l: s.l - ruim, r: s.r + ruim, t: s.t - ruim, b: s.b + ruim }, x), `${JSON.stringify(s)} raakt ${JSON.stringify(x)}`);
  }
});

test('een lege zone blijft heel, en een hindernis in het midden laat het grootste stuk over', () => {
  assert.deepEqual(vrijStuk({ l: 0, r: 100, t: 10, b: 300 }, []), { l: 0, r: 100, t: 10, b: 300 });
  assert.deepEqual(vrijStuk({ l: 0, r: 100, t: 0, b: 300 }, [vak(50, 100, 10, 20)], 5), { l: 0, r: 100, t: 125, b: 300 });
  assert.deepEqual(vrijStuk({ l: 0, r: 100, t: 0, b: 300 }, [vak(150, 100, 10, 20)], 5), { l: 0, r: 100, t: 0, b: 300 });
  const dicht = vrijStuk({ l: 0, r: 100, t: 0, b: 300 }, [vak(0, 0, 100, 300)]); assert.equal(dicht.b - dicht.t, 0);
});

test('de eerste zone waar alles past, gaat voor', () => {
  const zones = [{ l: 0, r: 100, t: 0, b: 100 }, { l: 200, r: 400, t: 0, b: 300 }, { l: 500, r: 900, t: 0, b: 900 }];
  const h = () => [60, 60, 60];
  assert.equal(besteZone(zones, [], h, { tussen: 5 }).stuk.l, 200);
  assert.equal(besteZone(zones, [], () => [30], { tussen: 5 }).stuk.l, 0);
});

test('past niet alles, dan vallen de oudste weg', () => {
  const x = besteZone([{ l: 0, r: 100, t: 0, b: 130 }], [], () => [90, 50, 60], { tussen: 10 });
  assert.equal(x.n, 2); // de twee nieuwste: 50 + 10 + 60
  assert.equal(besteZone([{ l: 0, r: 100, t: 0, b: 40 }], [], () => [60]), null);
  assert.equal(besteZone([{ l: 100, r: 100, t: 0, b: 900 }], [], () => [60]), null);
});
