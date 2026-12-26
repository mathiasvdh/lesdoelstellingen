// Het rekenwerk van in- en uitzoomen, los van beeld en vingers, zodat het te testen is.
//
// Een zoomstand is { s, x, y }. s is de vergroting: 1 is het volledige beeld. x en y zeggen welk punt van het bord in het
// midden van het vrije vlak staat, in delen van het bord: 0 is het midden, -0.5 en 0.5 zijn de randen. Zo blijft de stand ook
// juist als het venster een andere maat krijgt.
// De maten m zijn in schermpunten: het midden van het vrije vlak (mx, my), de breedte en hoogte ervan (vb, vh), en de breedte
// en hoogte van het bord bij volledig beeld (bb, bh).
export const VOL = { s: 1, x: 0, y: 0 };
export const MEEST = 2.5;
// Zoveel van het bord mag je voorbij de rand schuiven. De kaarten rechts steken een beetje uit.
export const RUIM = 0.015;

// Hoogstens r van het midden. Valt er niets te schuiven, dan blijft het in het midden.
const klem = (x, r) => (r > 0 ? Math.max(-r, Math.min(r, x)) : 0);

// Houdt het bord in beeld. Waar het groter is dan het vrije vlak, kan je schuiven tot aan de rand. Anders staat het in het midden.
export function begrens({ s, x, y }, m) {
  const t = Math.max(1, Math.min(MEEST, s)); const rand = 0.5 + RUIM * (1 - 1 / t);
  return { s: t, x: klem(x, rand - m.vb / (2 * t * m.bb)), y: klem(y, rand - m.vh / (2 * t * m.bh)) };
}

// Vergroot tot s en legt wat bij stand z op het schermpunt `van` lag op het schermpunt `naar`.
export function verleg(z, s, [vx, vy], [nx, ny], m) {
  const t = Math.max(1, Math.min(MEEST, s));
  return begrens({ s: t, x: z.x + ((vx - m.mx) / z.s - (nx - m.mx) / t) / m.bb, y: z.y + ((vy - m.my) / z.s - (ny - m.my) / t) / m.bh }, m);
}

// Waar een schermpunt van het volledige beeld nu ligt: vermenigvuldig het met s en trek deze [x, y] ervan af.
export const verschuiving = (z, m) => [m.mx * (z.s - 1) + z.x * m.bb * z.s, m.my * (z.s - 1) + z.y * m.bh * z.s];
