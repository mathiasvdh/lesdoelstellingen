// In- en uitzoomen: het punt onder je vingers blijft liggen en het bord blijft in beeld.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MEEST, RUIM, VOL, begrens, verleg, verschuiving } from '../src/scene/zoom.js';
import { rng } from '../sim/metrieken.mjs';

// Een gsm van 844 op 390 en een scherm van 1366 op 768, met de balken en de hand eraf.
const MATEN = { gsm: { mx: 422, my: 150, vb: 834, vh: 218, bb: 543, bh: 218 }, pc: { mx: 683, my: 324, vb: 1353, vh: 540, bb: 1345, bh: 540 } };
const dicht = (a, b, wat) => assert.ok(Math.abs(a - b) < 1e-6, `${wat}: ${a} en ${b}`);
const rond = (z, f, x, y, m) => verleg(z, z.s * f, [x, y], [x, y], m); const schuif = (z, dx, dy, m) => verleg(z, z.s, [0, 0], [dx, dy], m);
const naar = (z, m, x, y) => { const [vx, vy] = verschuiving(z, m); return [x * z.s - vx, y * z.s - vy]; };
// De randen van het bord op het scherm: links, boven, rechts, onder.
const bord = (z, m) => [...naar(z, m, m.mx - m.bb / 2, m.my - m.bh / 2), ...naar(z, m, m.mx + m.bb / 2, m.my + m.bh / 2)];

for (const [naam, m] of Object.entries(MATEN)) {
  test(`volledig beeld verandert niets (${naam})`, () => {
    assert.deepEqual(begrens(VOL, m), VOL);
    assert.deepEqual(naar(VOL, m, 100, 200), [100, 200]);
    assert.deepEqual(schuif(VOL, 80, -40, m), VOL);
    assert.deepEqual(rond(VOL, 0.5, 10, 10, m), VOL);
  });

  test(`het punt onder je vingers blijft liggen (${naam})`, () => {
    // Rond een punt dat ver genoeg van de rand ligt, begrenst niets de stand.
    const [px, py] = [m.mx + 30, m.my - 20];
    let z = rond(VOL, 2, m.mx, m.my, m); const [bx, by] = [(px + verschuiving(z, m)[0]) / z.s, (py + verschuiving(z, m)[1]) / z.s];
    for (const f of [1.1, 1.05, 0.9, 1.08]) { z = rond(z, f, px, py, m); const [x, y] = naar(z, m, bx, by); dicht(x, px, 'x'); dicht(y, py, 'y'); }
    const voor = naar(z, m, bx, by); z = schuif(z, 12, -7, m); const na = naar(z, m, bx, by);
    dicht(na[0] - voor[0], 12, 'schuiven x'); dicht(na[1] - voor[1], -7, 'schuiven y');
    // Knijpen en tegelijk schuiven: het punt gaat mee van waar de vingers begonnen naar waar ze nu zijn.
    const van = [m.mx - 100, m.my - 40]; const nu = [van[0] + 15, van[1] + 9]; const [x, y] = naar(verleg(VOL, 2.1, van, nu, m), m, ...van);
    dicht(x, nu[0], 'knijpen x'); dicht(y, nu[1], 'knijpen y');
  });

  test(`het bord blijft in beeld, wat je ook doet (${naam})`, () => {
    const r = rng(7); let z = VOL; const [l, t, re, o] = [m.mx - m.vb / 2, m.my - m.vh / 2, m.mx + m.vb / 2, m.my + m.vh / 2]; let ver = 0;
    for (let i = 0; i < 4000; i++) {
      z = r() < 0.5 ? rond(z, 0.6 + r() * 0.95, l + r() * m.vb, t + r() * m.vh, m) : schuif(z, (r() - 0.5) * 900, (r() - 0.5) * 900, m);
      assert.ok(z.s >= 1 && z.s <= MEEST); if (z.s === MEEST) ver++;
      const [bl, bt, br, bo] = bord(z, m); const ruim = (maat) => RUIM * (z.s - 1) * maat + 1e-6;
      // Groter dan het vrije vlak: hoogstens een smalle lege rand. Kleiner: netjes in het midden.
      const [rb, rh] = [ruim(m.bb), ruim(m.bh)];
      if (br - bl + 2 * rb >= m.vb) assert.ok(bl <= l + rb && br >= re - rb, `${bl} ${br}`); else dicht((bl + br) / 2, m.mx, 'midden');
      if (bo - bt + 2 * rh >= m.vh) assert.ok(bt <= t + rh && bo >= o - rh, `${bt} ${bo}`); else dicht((bt + bo) / 2, m.my, 'midden');
    }
    assert.ok(ver > 50);
  });
}

test('de stand past ook bij een venster met een andere maat', () => {
  const z = rond(VOL, 2.5, 300, 100, MATEN.gsm); const na = begrens(z, { ...MATEN.gsm, my: 130, vh: 178, bh: 178, bb: 443 });
  assert.equal(na.s, 2.5); assert.ok(Math.abs(na.x - z.x) < 0.2 && Math.abs(na.y - z.y) < 0.01);
});

test('komt het bord op een gsm dichterbij voor de stenen, dan staan ze alle vijf in beeld, onder de vraagbalk', () => {
  const m = MATEN.gsm; const stenen = [573, 593, 613, 634, 654].map((x) => [x, 184]); // hun plaats bij het volledige beeld, 20 schermpunten breed
  const z = verleg(VOL, MEEST, stenen[2], [m.mx, m.my], m); const half = 10 * z.s; assert.equal(z.s, MEEST);
  for (const [x, y] of stenen.map((p) => naar(z, m, ...p))) assert.ok(x - half > m.mx - m.vb / 2 && x + half < m.mx + m.vb / 2 && y - half > 90 && y + half < m.my + m.vh / 2, `${x} ${y}`);
});
