// Het beeld dat de interface uit gebeurtenissen opbouwt, moet na elke stap gelijk zijn aan de echte toestand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Motor, nieuwSpel, kloon } from '../src/engine/motor.js';
import { maakAcademie } from '../src/data/set.js';
import { pasToe, schermAf, schermDecAf, zichtVan } from '../src/spel/zicht.js';
import { willekeurigeOpzet } from './hulp.mjs';
import { rng } from '../sim/metrieken.mjs';

const R = maakAcademie();
// Aantallen van stapel en aflegstapel lopen tijdens een stap niet mee en worden na elke stap overgenomen.
const vergelijk = (z) => ({ ...z, stapel: 0, af: 0, v: 0, sp: z.sp.map((q) => ({ ...q, opzet: null })) });

for (const n of [1, 2, 3, 4, 5]) {
  test(`beeld uit gebeurtenissen klopt voor elke kijker (${n} spelers)`, () => {
    let stappen = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const r = rng(seed * 31 + n);
      const s = nieuwSpel(R, { n, seed });
      const ev = [];
      const M = new Motor(R, s, ev);
      const kijkers = [null, ...Array.from({ length: n }, (_, p) => p)];
      for (let p = 0; p < n; p++) {
        ev.length = 0;
        M.doeOpzet(p, willekeurigeOpzet(M, p, r));
      }
      let beeld = kijkers.map((k) => zichtVan(s, k));
      while (s.fase === 'spel') {
        ev.length = 0;
        const d = s.dec;
        for (const k of kijkers) if (k !== d.p) assert.equal(schermDecAf(d, k).opt, null);
        M.doe(Math.floor(r() * d.opt.length));
        beeld = beeld.map((z, j) => {
          for (const e of ev) pasToe(z, schermAf(e, kijkers[j]));
          const echt = zichtVan(s, kijkers[j]);
          if (s.fase !== 'einde') assert.deepEqual(vergelijk(z), vergelijk(echt));
          return echt;
        });
        stappen++;
      }
    }
    assert.ok(stappen > 1000);
  });
}

test('een ander ziet geen kaarten, levenswerken of toeval', () => {
  const s = nieuwSpel(R, { n: 3, seed: 5 });
  const M = new Motor(R, s, []);
  const r = rng(5);
  for (let p = 0; p < 3; p++) M.doeOpzet(p, willekeurigeOpzet(M, p, r));
  const z = zichtVan(s, 1);
  assert.ok(z.sp[0].hand.every((c) => c === -1) && z.sp[2].bonus.every((b) => b === -1));
  assert.deepEqual(z.sp[1].hand, s.sp[1].hand);
  assert.equal(typeof z.stapel, 'number');
  for (const weg of ['rng', 'st', 'dec', 'bStapel', 'bAf']) assert.ok(!(weg in z), weg);
  assert.notEqual(zichtVan(kloon(s), 1).open, s.open);
});
