// Alle geluiden worden ter plaatse gemaakt met WebAudio: geen bestanden, geen vertraging.
// De tonen komen uit een pentatonische reeks, zodat snel na elkaar klinkende geluiden bij elkaar passen.
const TOON = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99];

export class Geluid {
  constructor(volume = 0.6) { this.volume = volume; this.ctx = null; }

  // Browsers laten geluid pas toe na een klik of toets.
  wek() {
    if (!this.ctx) {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return;
      this.ctx = new A();
      this.uit = this.ctx.createGain();
      const druk = this.ctx.createDynamicsCompressor();
      this.uit.connect(druk).connect(this.ctx.destination);
      this.zet(this.volume);
      const n = this.ctx.sampleRate;
      this.ruis = this.ctx.createBuffer(1, n, n);
      const d = this.ruis.getChannelData(0);
      let a = 12345;
      for (let i = 0; i < n; i++) { a = (a * 16807) % 2147483647; d[i] = (a / 2147483647) * 2 - 1; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  zet(v) { this.volume = v; if (this.uit) this.uit.gain.value = v * v; }

  toon(f, { na = 0, duur = 0.5, sterk = 0.25, vorm = 'sine', val = 1 } = {}) {
    const c = this.ctx; const t = c.currentTime + na;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = vorm; o.frequency.setValueAtTime(f, t);
    if (val !== 1) o.frequency.exponentialRampToValueAtTime(f * val, t + duur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(sterk, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    o.connect(g).connect(this.uit); o.start(t); o.stop(t + duur + 0.02);
  }

  // Ruis door een filter: papier, hout, dobbelstenen.
  veeg({ na = 0, duur = 0.12, sterk = 0.3, van = 1800, naar = van, q = 0.9, soort = 'bandpass' } = {}) {
    const c = this.ctx; const t = c.currentTime + na;
    const b = c.createBufferSource(); const f = c.createBiquadFilter(); const g = c.createGain();
    b.buffer = this.ruis; f.type = soort; f.Q.value = q;
    f.frequency.setValueAtTime(van, t); f.frequency.exponentialRampToValueAtTime(naar, t + duur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(sterk, t + duur * 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + duur);
    b.connect(f).connect(g).connect(this.uit); b.start(t, (na * 7.3) % 0.7, duur + 0.05);
  }

  speel(naam, x = 0) {
    if (!this.ctx || !this.volume) return;
    const bel = (i, na = 0, sterk = 0.2) => { this.toon(TOON[i], { na, sterk, duur: 0.7 }); this.toon(TOON[i] * 3, { na, sterk: sterk * 0.22, duur: 0.25 }); };
    switch (naam) {
      case 'klik': this.veeg({ duur: 0.04, van: 2600, sterk: 0.16 }); break;
      case 'idee': bel(x % 5, 0, 0.2); break;
      case 'steen': this.veeg({ duur: 0.05, van: 1500, sterk: 0.35, q: 3 }); this.toon(190, { duur: 0.08, sterk: 0.18, val: 0.7 }); break;
      case 'rol': [0.02, 0.13, 0.21, 0.34, 0.42, 0.55, 0.71, 0.86].forEach((na, i) => { this.veeg({ na, duur: 0.045, van: 1200 + (i % 3) * 420, sterk: 0.32 - i * 0.022, q: 3.4 }); this.toon(150 + (i % 4) * 26, { na, duur: 0.06, sterk: 0.12 - i * 0.008, val: 0.7 }); }); break;
      case 'kaart': this.veeg({ duur: 0.16, van: 900, naar: 3600, sterk: 0.17, q: 0.7 }); break;
      case 'plaats': this.veeg({ duur: 0.14, van: 2800, naar: 700, sterk: 0.2, q: 0.7 }); this.toon(120, { na: 0.4, duur: 0.16, sterk: 0.32, val: 0.6 }); bel(2, 0.44, 0.12); break;
      case 'boek': this.toon(155, { duur: 0.13, sterk: 0.3, val: 0.55 }); this.veeg({ duur: 0.06, van: 700, sterk: 0.24 }); break;
      case 'citeer': this.veeg({ duur: 0.22, van: 2400, naar: 900, sterk: 0.16, q: 0.8 }); bel(1, 0.1, 0.1); break;
      case 'kracht': bel(3, 0, 0.13); bel(5, 0.08, 0.13); break;
      case 'lukt': bel(2, 0, 0.17); bel(4, 0.09, 0.17); bel(6, 0.18, 0.17); break;
      case 'nee': this.toon(196, { duur: 0.18, sterk: 0.16, vorm: 'triangle', val: 0.8 }); break;
      case 'beurt': bel(2, 0, 0.17); bel(5, 0.13, 0.17); break;
      case 'ronde': this.toon(98, { duur: 2.4, sterk: 0.34 }); this.toon(196.8, { duur: 1.9, sterk: 0.15 }); this.toon(271, { duur: 1.3, sterk: 0.07 }); this.toon(394, { duur: 0.9, sterk: 0.05 }); break;
      case 'doel': [0, 2, 4, 5].forEach((i, j) => bel(i, j * 0.1, 0.16)); break;
      case 'einde': [0, 2, 3, 5, 7].forEach((i, j) => bel(i, j * 0.13, 0.17)); this.toon(146.83, { na: 0.7, duur: 2.2, sterk: 0.2 }); break;
      default: break;
    }
  }
}
