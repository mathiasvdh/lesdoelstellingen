// Plaats zoeken voor wat naast het spel op het scherm blijft staan: de berichten en de tips van het leerspel. Ze mogen niets
// bedekken wat de speler nodig heeft. Los van de pagina, zodat de tests het kunnen nakijken.

// Het hoogste vrije stuk van een zone { l, r, t, b }. Hindernissen zijn rechthoeken { left, right, top, bottom }. Het stuk loopt over
// de hele breedte van de zone. ruim: zoveel blijft er vrij rond elke hindernis.
export function vrijStuk({ l, r, t, b }, hindernissen, ruim = 0) {
  const inZone = hindernissen.filter((x) => x.right > l - ruim && x.left < r + ruim && x.bottom > t - ruim && x.top < b + ruim).sort((x, y) => x.top - y.top);
  let beste = { l, r, t, b: t }; let van = t;
  for (const x of [...inZone, { top: b + ruim, bottom: b }]) {
    const tot = Math.min(b, x.top - ruim);
    if (tot - van > beste.b - beste.t) beste = { l, r, t: van, b: tot };
    van = Math.max(van, x.bottom + ruim);
  }
  return beste;
}

// De beste zone voor een stapel stukken. hoogtes(breedte) geeft de hoogte van elk stuk bij die breedte, het nieuwste laatst. Past niet
// alles, dan vallen de oudste weg. Geeft { stuk, n }: waar het komt en hoeveel stukken er passen, of null als er nergens een past.
export function besteZone(zones, hindernissen, hoogtes, { ruim = 0, tussen = 0 } = {}) {
  let beste = null;
  for (const zone of zones) {
    if (zone.r <= zone.l) continue;
    const stuk = vrijStuk(zone, hindernissen, ruim); const h = hoogtes(stuk.r - stuk.l);
    let n = 0; let som = -tussen;
    while (n < h.length && som + tussen + h[h.length - 1 - n] <= stuk.b - stuk.t) { som += tussen + h[h.length - 1 - n]; n++; }
    if (n && (!beste || n > beste.n)) beste = { stuk, n };
    if (beste?.n === h.length) break;
  }
  return beste;
}
