// ============================================================
// Nagemaakte browser voor de controles in test.mjs.
//
// Hier draait de echte code van het spel: cards.js, game.js, network.js en ui.js, zonder
// wijziging. Alleen de omgeving is nagemaakt: een eenvoudige pagina (gelezen uit
// index.html), en voor 2 tot 4 spelers een netwerk in het geheugen in de plaats van PeerJS.
// De spelers worden bestuurd met klikken op de knoppen en kaarten die ui.js zelf tekent.
// Zo kunnen we nagaan of de adapter precies dezelfde partij speelt als de interface.
// ============================================================

import { leesKlassiek, Toeval } from './adapter.mjs';

const CODE = ['cards.js', 'game.js', 'network.js', 'ui.js'].map(leesKlassiek).join('\n');
const PAGINA = leesKlassiek('index.html');

// ---------- pagina ----------
class Element {
  constructor(tag = 'div') {
    this.tag = tag;
    this.id = '';
    this.children = [];
    this.klassen = new Set();
    this.luisteraars = {};
    this.style = {};
    this.dataset = {};
    this.disabled = false;
    this.textContent = '';
    this.value = '';
    this.title = '';
    this.html = '';
    const el = this;
    this.classList = {
      add: (...k) => k.forEach((x) => el.klassen.add(x)),
      remove: (...k) => k.forEach((x) => el.klassen.delete(x)),
      contains: (k) => el.klassen.has(k),
      toggle: (k, aan = !el.klassen.has(k)) => { if (aan) el.klassen.add(k); else el.klassen.delete(k); return aan; },
    };
  }

  get className() { return [...this.klassen].join(' '); }
  set className(v) { this.klassen = new Set(String(v).split(/\s+/).filter(Boolean)); }

  get innerHTML() { return this.html; }
  set innerHTML(v) { this.html = String(v); this.children = []; }

  appendChild(kind) { this.children.push(kind); return kind; }
  addEventListener(soort, f) { (this.luisteraars[soort] ??= []).push(f); }
  focus() {}

  // Een klik van de speler. Een uitgeschakelde of verborgen knop kan niet aangeklikt worden.
  klik(doel = this) {
    if (this.disabled) throw new Error(`knop ${this.id || this.className} is uitgeschakeld`);
    const e = { target: doel, stopPropagation() {} };
    for (const f of [...(this.luisteraars.click ?? [])]) f(e);
  }
}

function maakPagina() {
  const alle = [];
  const opId = new Map();
  for (const [, tag, rest] of PAGINA.matchAll(/<([a-z][a-z0-9]*)((?:\s[^<>]*)?)>/gi)) {
    const el = new Element(tag.toLowerCase());
    for (const [, naam, waarde] of rest.matchAll(/([a-z-]+)(?:="([^"]*)")?/gi)) {
      if (naam === 'id') el.id = waarde;
      else if (naam === 'class') el.className = waarde;
      else if (naam === 'disabled') el.disabled = true;
      else if (naam.startsWith('data-')) el.dataset[naam.slice(5)] = waarde;
    }
    alle.push(el);
    if (el.id) opId.set(el.id, el);
  }
  const klaar = [];
  return {
    klaar,
    getElementById: (id) => opId.get(id) ?? null,
    querySelector: (s) => alle.find((el) => el.klassen.has(s.slice(1))) ?? null,
    querySelectorAll: (s) => alle.filter((el) => el.klassen.has(s.slice(1))),
    createElement: (tag) => new Element(tag),
    addEventListener: (soort, f) => { if (soort === 'DOMContentLoaded') klaar.push(f); },
  };
}

// ---------- netwerk in het geheugen, met dezelfde functies als PeerJS ----------
class Netwerk {
  constructor() {
    this.wachtrij = [];
    this.peers = new Map();
    this.teller = 1;
    const net = this;
    const metLuisteraars = () => {
      const l = {};
      return { on: (s, f) => { (l[s] ??= []).push(f); }, meld: (s, x) => { for (const f of l[s] ?? []) f(x); } };
    };
    this.Peer = class {
      constructor(id) {
        this.id = id ?? `speler${++net.teller}`;
        Object.assign(this, metLuisteraars());
        net.peers.set(this.id, this);
        net.wachtrij.push(() => this.meld('open', this.id));
      }

      connect(hostId) {
        const hier = { peer: hostId, ...metLuisteraars() };
        const ginder = { peer: this.id, ...metLuisteraars() };
        hier.send = (data) => { const d = structuredClone(data); net.wachtrij.push(() => ginder.meld('data', d)); };
        ginder.send = (data) => { const d = structuredClone(data); net.wachtrij.push(() => hier.meld('data', d)); };
        net.wachtrij.push(() => net.peers.get(hostId).meld('connection', ginder), () => ginder.meld('open'), () => hier.meld('open'));
        return hier;
      }

      reconnect() {}
      destroy() {}
    };
  }

  // Bezorg alle berichten, ook die welke onderweg ontstaan.
  async bezorg() {
    do {
      while (this.wachtrij.length) this.wachtrij.shift()();
      await new Promise((r) => { setImmediate(r); });
    } while (this.wachtrij.length);
  }
}

// ---------- een scherm van een speler ----------
class Scherm {
  constructor(netwerk) {
    this.pagina = maakPagina();
    this.toeval = new Toeval(1);
    const EigenMath = {};
    for (const k of Object.getOwnPropertyNames(Math)) EigenMath[k] = Math[k];
    EigenMath.random = () => this.toeval.trek();
    const niets = () => 0;
    const spel = new Function(
      'Math', 'document', 'navigator', 'Peer', 'setTimeout', 'setInterval', 'clearInterval',
      `${CODE}\nreturn { UI, Game, Network, doe: (tekst) => eval(tekst) };`,
    )(EigenMath, this.pagina, {}, netwerk.Peer, niets, niets, niets);
    Object.assign(this, spel);
    for (const f of this.pagina.klaar) f();
  }

  el(id) { return this.pagina.getElementById(id); }
  knop(id) { this.el(id).klik(); }

  // Knoppen in de actiebalk zijn tekst met onclick. Ze moeten er echt staan.
  balk(opdracht) {
    if (this.el('action-bar').klassen.has('hidden')) throw new Error('de actiebalk is verborgen');
    if (!this.el('action-bar-content').innerHTML.includes(`onclick="${opdracht}"`)) throw new Error(`knop ${opdracht} staat er niet`);
    this.doe(opdracht);
  }

  handkaart(id) {
    const i = this.Game.getMyPlayer().hand.findIndex((c) => c.id === id);
    return this.el('hand-cards').children[i];
  }

  // De plaatsen die oplichten nadat een kaart gekozen is.
  plekken() {
    const uit = {};
    for (const rij of ['lezen', 'schrijven', 'spreken']) {
      const plek = this.el(`row-${rij}`).children.find((s) => s.klassen.has('highlight'));
      if (plek) uit[rij] = plek;
    }
    return uit;
  }

  bordkaart(id) {
    const p = this.Game.getMyPlayer();
    for (const rij of ['lezen', 'schrijven', 'spreken']) {
      const i = p.board[rij].findIndex((c) => c.id === id);
      if (i >= 0) return this.el(`row-${rij}`).children[i].children[0];
    }
    throw new Error(`kaart ${id} ligt niet op het bord`);
  }

  // Alles wat de speler nu als hoofdactie kan kiezen, afgelezen van het scherm.
  hoofdacties() {
    const uit = [];
    for (const { id } of this.Game.getMyPlayer().hand) {
      this.handkaart(id).klik();
      for (const rij of Object.keys(this.plekken())) uit.push({ soort: 'aanstellen', kaart: id, rij });
      this.knop('btn-cancel-action');
    }
    for (const soort of ['lezen', 'schrijven', 'spreken']) {
      if (!this.pagina.querySelector(`.btn-${soort}`).disabled) uit.push({ soort });
    }
    return uit;
  }

  zetOp({ kaarten, ideeen, levenswerk }) {
    // Alle ideeën staan aan bij het begin. Eerst wegdoen wat niet nodig is, dan kaarten kiezen.
    for (const type of ['weegschaal', 'oog', 'spiegel', 'passer', 'sfeer']) {
      if (!ideeen.includes(type)) this.el('setup-idea-selectors').klik({ closest: () => ({ dataset: { type } }) });
    }
    for (const id of kaarten) this.el('setup-hand').children.find((c) => c.dataset.id === id).klik();
    const opties = this.Game.levenswerkOptions[this.Game.myId];
    this.el('setup-levenswerk').children[opties.findIndex((lw) => lw.id === levenswerk)].klik();
    this.knop('btn-start-game');
  }

  // Een beurt naspelen. "kliks" zijn de deelkeuzes in de volgorde waarin ze gemaakt werden.
  speel(actie, kliks) {
    if (actie.soort === 'aanstellen') {
      this.handkaart(actie.kaart).klik();
      this.plekken()[actie.rij].klik();
      return;
    }
    this.pagina.querySelector(`.btn-${actie.soort}`).klik();
    for (const [soort, keuze] of kliks) {
      if (soort === 'steen') {
        const steen = this.Game.library[keuze.index];
        this.el('library-dice').children[keuze.index].klik();
        if (steen === 'wild') this.balk(`UI.resolveWild('${keuze.als}')`);
      } else if (soort === 'boek') this.bordkaart(keuze).klik();
      else if (soort === 'kaart') {
        if (keuze >= 0) this.el('open-cards').children[keuze].klik();
        else this.knop('btn-draw-deck');
      } else if (soort === 'ruil') {
        const [wat, ja] = keuze;
        const naam = { kaart: 'card_to_idea', idee: 'idea_to_book', boek: 'book_to_card' }[wat];
        this.balk(ja ? `UI.acceptConversion('${naam}')` : 'UI.declineConversion()');
      } else if (soort === 'ruilKaart') this.handkaart(keuze).klik();
      else if (soort === 'ruilIdee') this.balk(`UI.payIdeaForBook('${keuze}')`);
      else if (soort === 'ruilBoek') this.bordkaart(keuze).klik();
    }
  }
}

// ---------- een tafel: 1 scherm voor solo, of een host met 1 tot 3 medespelers ----------
export class Tafel {
  static async open(n, seed) {
    const tafel = new Tafel();
    tafel.n = n;
    tafel.netwerk = new Netwerk();
    tafel.schermen = Array.from({ length: n }, () => new Scherm(tafel.netwerk));
    const [host, ...anderen] = tafel.schermen;
    if (n === 1) {
      host.toeval = new Toeval(seed);
      host.knop('btn-single');
      return tafel;
    }
    host.knop('btn-multi');
    host.el('player-name').value = 'speler1';
    host.knop('btn-create-room');
    await tafel.netwerk.bezorg();
    const code = host.el('display-room-code').textContent;
    for (const [i, s] of anderen.entries()) {
      s.knop('btn-multi');
      s.el('player-name').value = `speler${i + 2}`;
      s.el('join-code').value = code;
      s.knop('btn-join-room');
      await tafel.netwerk.bezorg();
    }
    tafel.hostId = host.Network.myId;
    host.toeval = new Toeval(seed); // vanaf hier loopt het toeval gelijk met de adapter
    host.knop('btn-start-multi');
    await tafel.netwerk.bezorg();
    return tafel;
  }

  async zetOp(stoel, keuze) {
    this.schermen[stoel].zetOp(keuze);
    await this.netwerk.bezorg();
  }

  // Fout in ui.js: na een beurt van een medespeler wordt het scherm van de host niet
  // bijgewerkt. Zijn knoppen blijven uitgeschakeld tot hij zelf op een spelerstabblad klikt.
  // De partij zelf loopt intussen gewoon door, dus wij doen hier diezelfde klik.
  maakWakker(stoel) {
    if (this.hostId && stoel === 0) this.schermen[0].el('player-tabs-list').children[0].klik();
  }

  hoofdacties(stoel) {
    this.maakWakker(stoel);
    return this.schermen[stoel].hoofdacties();
  }

  async speel(stoel, actie, kliks) {
    this.maakWakker(stoel);
    this.schermen[stoel].speel(actie, kliks);
    await this.netwerk.bezorg();
  }

  // De volledige toestand op een scherm, in dezelfde vorm als Partij.afdruk().
  afdruk(stoel = 0) {
    const s = this.schermen[stoel];
    const tekst = JSON.stringify({ ...s.Game.getState(), log: undefined, toeval: this.schermen[0].toeval.a });
    return this.hostId ? tekst.replaceAll(this.hostId, 'speler1') : tekst;
  }
}
