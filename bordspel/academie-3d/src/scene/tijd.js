// Kleine animatiemotor: beloftes die aflopen op de klok van de tekenlus, met een algemene snelheidsfactor.
export const verloop = {
  uit: (t) => 1 - (1 - t) ** 3,
  in: (t) => t * t * t,
  inuit: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  recht: (t) => t,
  terug: (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2,
  stuit: (t) => {
    const n = 7.5625; const d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) { t -= 1.5 / d; return n * t * t + 0.75; }
    if (t < 2.5 / d) { t -= 2.25 / d; return n * t * t + 0.9375; }
    t -= 2.625 / d; return n * t * t + 0.984375;
  },
};

export class Klok {
  constructor() {
    this.lopend = new Set();
    this.snelheid = 1; // 1 = normaal, 2 = dubbel zo snel, Infinity = meteen klaar
  }

  // Roept f(waarde 0..1) op tot de duur (ms) voorbij is.
  loop(duur, f, v = verloop.inuit, wacht = 0, stil = false) {
    if (this.snelheid === Infinity || duur + wacht <= 0) { f(1); return Promise.resolve(); }
    return new Promise((ja) => {
      this.lopend.add({ duur, f, v, t: -wacht, ja, stil });
      f(v(0));
    });
  }

  wacht(ms) { return this.loop(ms, () => {}, verloop.recht, 0, true); }

  get bezig() { for (const a of this.lopend) if (!a.stil) return true; return false; }

  // Geeft true als er iets bewoog (alleen wachten telt niet).
  tik(dt) {
    if (!this.lopend.size) return false;
    const beweegt = this.bezig;
    const stap = Math.min(dt, 60) * (this.snelheid === Infinity ? 1e9 : this.snelheid);
    for (const a of [...this.lopend]) {
      a.t += stap;
      const x = a.duur <= 0 ? 1 : Math.min(1, Math.max(0, a.t / a.duur));
      a.f(a.v(x));
      if (a.t >= a.duur) { this.lopend.delete(a); a.ja(); }
    }
    return beweegt;
  }

  klaar() {
    for (const a of [...this.lopend]) { this.lopend.delete(a); a.f(a.v(1)); a.ja(); }
  }
}
