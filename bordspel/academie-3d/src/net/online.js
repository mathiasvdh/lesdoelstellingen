// Samen online spelen, rechtstreeks tussen browsers (WebRTC via PeerJS).
//
// Wie het spel maakt, is gastheer: op dat toestel draait de motor. De andere spelers krijgen per stap enkel
// de gebeurtenissen en de stand die zij mogen zien, en sturen hun keuzes terug. Er is geen eigen server:
// een openbare dienst brengt de toestellen met elkaar in contact.
//
// Berichten van gast naar gastheer: hallo, opzet, doe, terug, klaar, tok
// Berichten van gastheer naar gast: nee, lobby, stand, stap, spelers, tik, dicht
import { Peer } from 'peerjs';

const VERSIE = 2;
const VOOR = 'de-academie-3d-';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // zonder I en O, die op cijfers lijken
const maakCode = () => Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
export const nettecode = (t) => String(t || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
const wacht = (ms) => new Promise((ja) => { setTimeout(ja, ms); });
const KORT = 6000; // een verbinding die na zoveel ms nog niet staat, blijft meestal hangen: begin dan liever opnieuw
const echt = (...a) => new Peer(...a); // de testen geven hier een nagebootst netwerk mee

// Kan dit venster online spelen? In een ingesloten pagina blokkeert de browser de verbinding.
export function kanOnline() {
  let los = false;
  try { los = window.self === window.top; } catch { /* ingesloten in een andere site */ }
  return los && 'RTCPeerConnection' in window;
}

// Voor de tests kan een eigen dienst op dit toestel gebruikt worden (?peer=localhost:9000).
function dienst() {
  const m = (new URLSearchParams(location.search).get('peer') || '').match(/^(localhost|127\.0\.0\.1):(\d+)$/);
  return m ? { host: m[1], port: +m[2], path: '/', secure: false, config: { iceServers: [] } } : {};
}

export function foutzin(e) {
  const t = e && e.type;
  if (t === 'peer-unavailable') return 'Er is geen spel met die code. Kijk de code na, en vraag of het spel nog openstaat.';
  if (t === 'browser-incompatible') return 'Deze browser kan niet online spelen. Probeer Chrome, Edge of Firefox.';
  return 'De verbinding lukt niet. Op sommige schoolnetwerken is dit geblokkeerd. Probeer een ander netwerk, of speel samen aan een scherm.';
}

// Berichten gaan als JSON-tekst over de lijn. Wat geen geldig bericht is, wordt genegeerd.
const pak = (m) => JSON.stringify(m);
function lees(x) { if (typeof x !== 'string') return null; try { const m = JSON.parse(x); return m && typeof m === 'object' && typeof m.t === 'string' ? m : null; } catch { return null; } }
const naamVan = (t) => String(t || '').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);

// --- Gastheer ---
export class Gastheer {
  // zetels: [{ sleutel, naam, avatar, p }] van een bewaard spel, of leeg voor een nieuw spel.
  constructor({ code = null, zetels = [], bij = () => {}, dieren = [], vol = () => false, merk = 0, maakPeer = echt } = {}) {
    this.vast = !!code; this.code = code || maakCode();
    this.zetels = zetels.map((z) => ({ ...z, lijn: null, post: [] }));
    this.bij = bij; // wordt geroepen bij elke wijziging: bij(soort, zetel)
    this.dieren = dieren; this.vol = vol; this.merk = merk; this.maakPeer = maakPeer;
    this.bezig = zetels.length > 0; // het spel loopt al: geen nieuwe spelers meer
    this.klok = setInterval(() => this.tik(), 4000);
    addEventListener('pagehide', this.uit = () => this.sluit());
  }

  async open() {
    for (let poging = 0; ; poging++) {
      try { await this.probeer(); return this.code; } catch (e) {
        if (e.type !== 'unavailable-id' || poging > 9) throw e;
        if (this.vast) await wacht(3000); else this.code = maakCode();
      }
    }
  }

  probeer() {
    return new Promise((ja, nee) => {
      const peer = this.maakPeer(VOOR + this.code, { debug: 0, ...dienst() });
      let klaar = false;
      const klok = setTimeout(() => { if (!klaar) { peer.destroy(); nee({ type: 'timeout' }); } }, 15000);
      peer.on('open', () => { klaar = true; clearTimeout(klok); this.peer = peer; ja(); });
      peer.on('connection', (c) => { c.on('data', (x) => { const m = lees(x); if (m) this.ontvang(c, m); }); c.on('close', () => this.verloren(c)); c.on('error', () => this.verloren(c)); });
      peer.on('error', (e) => { if (!klaar) { clearTimeout(klok); peer.destroy(); nee(e); } });
      peer.on('disconnected', () => { if (klaar && !peer.destroyed) setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 2500); });
    });
  }

  ontvang(c, m) {
    if (m.t === 'hallo') { this.hallo(c, m); return; }
    const z = this.zetels.find((x) => x.lijn === c);
    if (!z) return;
    z.laatst = Date.now();
    if (m.t === 'tok') return;
    if (['opzet', 'doe', 'terug', 'klaar'].includes(m.t)) { z.post.push(m); this.bij('post', z); }
  }

  hallo(c, m) {
    const nee = (reden) => { c.send(pak({ t: 'nee', reden })); setTimeout(() => c.close(), 600); };
    if (m.v !== VERSIE || m.merk !== this.merk) { nee('Jullie gebruiken een andere versie van het spel. Herlaad allebei de pagina.'); return; }
    const naam = naamVan(m.naam) || 'Gast';
    const sleutel = String(m.sleutel || '').slice(0, 40);
    let z = this.zetels.find((x) => x.sleutel === sleutel) || this.zetels.find((x) => !x.lijn && this.bezig && x.naam.toLowerCase() === naam.toLowerCase());
    if (!z) {
      if (this.bezig) { nee('Dit spel is al begonnen.'); return; }
      if (this.zetels.length >= 4 || this.vol()) { nee('Dit spel is vol.'); return; }
      z = { sleutel, naam, avatar: this.dieren.includes(m.avatar) ? m.avatar : null, p: null, post: [] };
      this.zetels.push(z);
    }
    const oud = z.lijn;
    z.sleutel = sleutel; z.lijn = c; z.laatst = Date.now(); z.post = [];
    if (oud && oud !== c) { if (oud.open) oud.send(pak({ t: 'dicht', reden: 'Je speelt verder in een ander venster.' })); setTimeout(() => oud.close(), 600); }
    this.bij('binnen', z);
  }

  verloren(c) { const z = this.zetels.find((x) => x.lijn === c); if (!z) return; z.lijn = null; z.post = []; if (!this.bezig) this.zetels.splice(this.zetels.indexOf(z), 1); this.bij('weg', z); }

  tik() { for (const z of [...this.zetels]) if (z.lijn) { if (Date.now() - z.laatst > 16000) { const c = z.lijn; this.verloren(c); c.close(); } else this.stuur(z, { t: 'tik' }); } }

  stuur(z, m) { if (z.lijn && z.lijn.open) z.lijn.send(pak(m)); }

  zetel(p) { return this.zetels.find((x) => x.p === p); }

  isDaar(p) { const z = this.zetel(p); return !!(z && z.lijn); }

  bewaar() { return { code: this.code, zetels: this.zetels.map(({ sleutel, naam, avatar, p }) => ({ sleutel, naam, avatar, p })) }; }

  sluit() {
    for (const z of this.zetels) this.stuur(z, { t: 'dicht' });
    clearInterval(this.klok); removeEventListener('pagehide', this.uit);
    const peer = this.peer; if (peer) setTimeout(() => peer.destroy(), 150);
    this.bij = () => {};
  }
}

// --- Gast ---
export class Gast {
  constructor({ code, naam, avatar, sleutel, bij = () => {}, merk = 0, maakPeer = echt }) {
    this.code = nettecode(code); this.ik = { naam: naamVan(naam), avatar, sleutel, merk };
    this.bij = bij; this.post = []; this.wachter = null; this.dicht = false; this.maakPeer = maakPeer;
    addEventListener('pagehide', this.uit = () => this.sluit());
  }

  // Meedoen: op een druk netwerk mislukt de eerste verbinding soms, dan volgt vanzelf een tweede poging.
  async begin() {
    try { await this.verbind(KORT); } catch (e) {
      if (this.dicht || ['nee', 'peer-unavailable', 'browser-incompatible'].includes(e.type)) throw e;
      await wacht(400);
      if (this.dicht) throw e;
      await this.verbind();
    }
  }

  verbind(tijd = 15000) {
    return new Promise((ja, nee) => {
      const peer = this.maakPeer({ debug: 0, ...dienst() });
      this.peer = peer;
      // klaar: deze poging is beslist. binnen: de gastheer heeft geantwoord en we spelen mee over deze lijn.
      let klaar = false; let binnen = false;
      const mis = (e) => { if (klaar) return; klaar = true; clearTimeout(klok); peer.destroy(); nee(e); };
      const klok = setTimeout(() => mis({ type: 'timeout' }), tijd);
      peer.on('error', mis);
      peer.on('open', () => {
        const c = peer.connect(VOOR + this.code, { reliable: true });
        this.lijn = c;
        c.on('open', () => { c.send(pak({ t: 'hallo', v: VERSIE, ...this.ik })); });
        c.on('data', (x) => {
          const m = lees(x);
          if (!m || (klaar && !binnen)) return;
          this.laatst = Date.now();
          if (m.t === 'tik') { c.send(pak({ t: 'tok' })); return; }
          if (m.t === 'nee') { mis({ type: 'nee', reden: m.reden }); return; }
          // Begin met een lege bus: wie nog op een bericht van voor de onderbreking wachtte, mag dit niet krijgen.
          if (!klaar) { klaar = binnen = true; clearTimeout(klok); this.post = []; this.wachter = null; this.wacht(c); ja(); }
          this.binnen(m);
        });
        // Enkel wie binnen was, probeert terug te komen. Een poging die mislukt, mag niet in stilte doorgaan.
        c.on('close', () => { if (binnen) this.weg(c); else mis({ type: 'timeout' }); });
      });
    });
  }

  // Hou in de gaten of de gastheer er nog is; probeer anders opnieuw.
  wacht(c) { clearInterval(this.klok); this.klok = setInterval(() => { if (Date.now() - this.laatst > 16000) this.weg(c); }, 4000); }

  async weg(c) {
    if (this.dicht || c !== this.lijn) return;
    if (this.eind) { this.sluit(); this.bij('nee'); return; } // de uitslag is al binnen: er komt niets meer
    clearInterval(this.klok); this.lijn = null; this.post = []; this.wachter = null;
    try { this.peer.destroy(); } catch { /* al weg */ }
    this.bij('weg');
    for (let i = 0; i < 40 && !this.dicht; i++) {
      await wacht(i ? 3000 : 1000);
      if (this.dicht) return;
      try { await this.verbind(i < 3 ? KORT : 15000); this.bij('terug'); return; } catch (e) { if (e.type === 'nee') { this.bij('nee', e.reden); return; } }
    }
    if (!this.dicht) this.bij('nee', 'De verbinding komt niet terug.');
  }

  binnen(m) {
    if ((m.ev || []).some((e) => e.e === 'einde') || (m.z && m.z.fase === 'einde')) this.eind = true;
    if (m.t === 'dicht') { this.sluit(); this.bij('nee', m.reden || 'De maker heeft het spel gesloten.'); return; }
    if (this.wachter) { const w = this.wachter; this.wachter = null; w(m); } else this.post.push(m);
  }

  volgende() { return this.post.length ? Promise.resolve(this.post.shift()) : new Promise((ja) => { this.wachter = ja; }); }

  stuur(m) { if (this.lijn && this.lijn.open) this.lijn.send(pak(m)); }

  sluit() { this.dicht = true; clearInterval(this.klok); removeEventListener('pagehide', this.uit); const peer = this.peer; if (peer) setTimeout(() => peer.destroy(), 50); }
}
