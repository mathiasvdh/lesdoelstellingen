// Krachten: doet elke bouwsteen (de functies o_... in motor.js) wat de kaart zegt?
// Naslag: de kaarttekst en de officiële rulings per kaart in wingspan_data.csv, en voor De Academie de
// korte code van elke kaart (uitgelegd in src/data/krachten.js).
//
// Elke test zet een kleine tafel klaar: een nieuw spel, daarna de velden rechtstreeks, dan verder met M.doe.
//   deel 1  algemene regels over krachten
//   deel 2  alle 170 vogels, per kaarttekst nagespeeld
//   deel 3  alle 170 denkers, per krachtcode nagespeeld
//   deel 4  rulings waar een eerste versie van de motor van afweek
import test from 'node:test';
import assert from 'node:assert/strict';
import { Motor, nieuwSpel, tussenstand, STENEN } from '../src/engine/motor.js';
import { maakAcademie } from '../src/data/set.js';
import { maakWingspan } from '../sim/wingspan/set.mjs';
import { rng } from '../sim/metrieken.mjs';
import { controleer, willekeurigeOpzet } from './hulp.mjs';

const W = maakWingspan();
const A = maakAcademie();

// ---------------------------------------------------------------------------
// Hulp: een tafel die je volledig zelf klaarzet

const LEEG = [0, 0, 0, 0, 0];
const idee = (x, n = 1) => LEEG.map((_, i) => (i === x ? n : 0));
const plus = (a, b) => a.map((v, i) => v + b[i]);
const zelfde = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const kleur = (k) => (k.kracht ? k.kracht.kl : 'geen');
// Kaarten die op het bord niets doen als hun rij geactiveerd wordt.
const stil = (k) => ['geen', 'wit', 'geel'].includes(kleur(k));
// Kaarten die niets doen zolang hun eigen rij niet geactiveerd wordt.
const rustig = (k) => stil(k) || kleur(k) === 'bruin';

// Precies de ideeën die een kaart kost. Een idee naar keuze betalen we met een soort die de kaart niet vraagt.
function precies(k) {
  if (k.of) return idee(k.kost.findIndex((v) => v > 0));
  const x = k.kost.slice();
  if (k.wild) x[Math.max(0, x.indexOf(0))] += k.wild;
  return x;
}

class Tafel {
  constructor(R, n = 2) {
    this.R = R;
    this.ev = [];
    this.s = nieuwSpel(R, { n, seed: 7 });
    this.M = new Motor(R, this.s, this.ev);
    this.s.start = 0;
    for (let p = 0; p < n; p++) {
      this.M.doeOpzet(p, { kaarten: [], idee: [1, 1, 1, 1, 1], bonus: this.s.sp[p].opzet.bonus[0] });
    }
    for (const q of this.s.sp) q.idee = LEEG.slice();
  }

  // --- klaarzetten ---
  kaart(x) {
    const k = typeof x === 'string' ? this.R.kaarten.find((y) => y.naam === x) : typeof x === 'number' ? this.R.kaarten[x] : x;
    assert.ok(k, `kaart ${x} bestaat niet`);
    return k;
  }

  vrij(k) { return [this.s.stapel, this.s.af, this.s.open].some((a) => a.includes(k.i)); }

  pak(x) {
    const c = this.kaart(x).i;
    for (const a of [this.s.stapel, this.s.af]) {
      const i = a.indexOf(c);
      if (i >= 0) { a.splice(i, 1); return c; }
    }
    const o = this.s.open.indexOf(c);
    assert.ok(o >= 0, `${this.R.kaarten[c].naam} is niet meer vrij`);
    this.s.open[o] = this.s.stapel.shift();
    return c;
  }

  zoek(n, f) {
    const uit = this.R.kaarten.filter((k) => this.vrij(k) && f(k)).slice(0, n);
    assert.equal(uit.length, n, 'te weinig passende kaarten voor deze proef');
    return uit;
  }

  // Legt een kaart achteraan in een rij en geeft haar plaats terug.
  leg(p, r, x, { e = 0, b = 0 } = {}) {
    const c = this.pak(x);
    return this.s.sp[p].rijen[r].push({ c, e, b, g: [], u: 0 }) - 1;
  }

  // Vult een rij aan met n kaarten die aan f voldoen. e = aantal boeken, of 'vol'.
  vul(p, r, n, f = stil, e = 0) {
    return this.zoek(n, (k) => k.rijen.includes(r) && f(k) && (e === 'vol' || k.cap >= e))
      .map((k) => this.leg(p, r, k, { e: e === 'vol' ? k.cap : e }));
  }

  hand(p, ...xs) { const c = xs.map((x) => this.pak(x)); this.s.sp[p].hand.push(...c); return c; }

  handVul(p, n) { return this.hand(p, ...this.zoek(n, () => true)); }

  // Legt kaarten bovenaan op de stapel. De eerste wordt eerst getrokken.
  boven(...xs) { const c = xs.map((x) => this.pak(x)); this.s.stapel.push(...c.slice().reverse()); return c; }

  bovenVul(n) { return this.boven(...this.zoek(n, () => true)); }

  bib(...z) { this.s.bib = z.sort((a, b) => a - b); return this; }

  // Legt de uitkomst van de volgende worpen vast.
  worp(...z) {
    this.gegooid = 0;
    this.M.gooiSteen = () => {
      assert.ok(this.gegooid < z.length, 'er wordt vaker gegooid dan verwacht');
      return z[this.gegooid++];
    };
    return this;
  }

  // --- spelen ---
  beurt(p) {
    this.s.st = [];
    this.s.dec = null;
    this.M.duw({ t: 'beurt', p });
    this.M.loop();
    this.ev.length = 0;
    return this;
  }

  opties(p, k) {
    const d = this.s.dec;
    assert.ok(d, `verwacht keuze "${k}", maar er is geen keuze meer`);
    assert.deepEqual([d.k, d.p], [k, p], `verwacht keuze "${k}" van speler ${p}`);
    return d.opt;
  }

  kies(p, k, o) {
    const opt = this.opties(p, k);
    const i = opt.findIndex(typeof o === 'function' ? o : (x) => zelfde(x, o));
    assert.ok(i >= 0, `optie ${typeof o === 'function' ? '' : JSON.stringify(o)} ontbreekt bij "${k}": ${JSON.stringify(opt)}`);
    this.M.doe(i);
    return this;
  }

  actie(p, r) { return this.kies(p, 'hoofd', (o) => o.a === 'R' && o.r === r); }

  // Stelt een kaart aan. De speler krijgt eerst precies de kosten, plus wat hij over moet houden.
  stelAan(p, x, r, over = LEEG) {
    const k = this.kaart(x);
    if (!this.s.sp[p].hand.includes(k.i)) this.hand(p, k);
    const prijs = precies(k);
    this.s.sp[p].idee = plus(prijs, over);
    this.beurt(p);
    this.kies(p, 'hoofd', (o) => o.a === 'A' && o.c === k.i && o.r === r);
    return this.betaal(p, prijs);
  }

  betaal(p, prijs) { return this.s.dec && this.s.dec.k === 'betaal' ? this.kies(p, 'betaal', prijs) : this; }

  // Laat de bruine krachten van een rij werken zoals net na de opbrengst van de rijactie (zie na_hoofd).
  bruin(p, r) {
    this.beurt(p);
    this.s.dec = null;
    this.M.duw({ t: 'eindeBeurt', p });
    this.M.duw({ t: 'bruin', p, r, i: this.s.sp[p].rijen[r].length - 1 });
    this.M.loop();
    return this;
  }

  // Zegt ja als de motor vraagt of de eigenaar de kracht wil gebruiken.
  graag(p) { return this.s.dec && this.s.dec.k === 'wil' && this.s.dec.p === p ? this.kies(p, 'wil', 1) : this; }

  // De laatste speler (met een leeg bord) legt zijn laatste blokje: de ronde is voorbij.
  eindeRonde() {
    const p = this.s.n - 1;
    this.s.sp.forEach((q, i) => { q.blok = i === p ? 1 : 0; });
    return this.beurt(p).actie(p, 1);
  }

  eindeSpel() {
    this.s.ronde = 3;
    this.eindeRonde();
    assert.equal(this.s.fase, 'einde');
    controleer(this.R, this.s);
    return this.s.eind;
  }

  // De beurt is helemaal afgewerkt en speler p is aan zet.
  klaar(p = 1) {
    this.opties(p, 'hoofd');
    controleer(this.R, this.s);
    return this;
  }

  // --- aflezen ---
  slot(x) {
    const c = this.kaart(x).i;
    return this.s.sp.flatMap((q) => q.rijen.flat()).find((y) => y.c === c);
  }

  ideeen() { return this.s.sp.map((q) => q.idee); }

  handen() { return this.s.sp.map((q) => q.hand); }

  boeken(p) { return this.s.sp[p].rijen.map((rij) => rij.map((x) => x.e)); }

  krachten() { return this.ev.filter((e) => e.e === 'kracht'); }
}

const totaal = (rijen) => rijen.flat().reduce((a, b) => a + b, 0);

// ---------------------------------------------------------------------------
// Deel 1: algemene regels

test('bruin: na de opbrengst van de rij, van rechts naar links', () => {
  const t = new Tafel(W);
  for (const x of ['Blue-Gray Gnatcatcher', 'Northern Cardinal', 'Yellow-Bellied Sapsucker']) t.leg(0, 0, x);
  t.bib(1, 1, 2, 2, 4).beurt(0).actie(0, 0);
  t.kies(0, 'steen', (o) => o.t === 2).kies(0, 'steen', (o) => o.t === 4).klaar();
  const volgorde = t.ev.filter((e) => e.e === 'idee' || e.e === 'kracht').map((e) => (e.e === 'idee' ? `${e.van} ${e.t}` : `kracht ${e.i}`));
  assert.deepEqual(volgorde, ['bib 2', 'bib 4', 'kracht 2', 'voorraad 0', 'kracht 1', 'voorraad 3', 'kracht 0', 'voorraad 0']);
});

test('bruin: het ruilen hoort bij de actie en komt voor de krachten', () => {
  const t = new Tafel(W);
  t.leg(0, 0, 'Northern Cardinal');
  t.handVul(0, 1);
  t.bib(0, 1, 2, 3, 4).beurt(0).actie(0, 0).kies(0, 'steen', (o) => o.t === 2);
  t.opties(0, 'ruilKaart');
  assert.equal(t.krachten().length, 0);
  t.kies(0, 'ruilKaart', -1).klaar();
  assert.equal(t.krachten().length, 1);
});

test('bruin: enkel de rij van de gekozen actie', () => {
  const t = new Tafel(W);
  t.leg(0, 0, 'Northern Cardinal');
  t.leg(0, 1, 'California Quail', { e: 6 });
  t.leg(0, 2, 'Mourning Dove', { e: 4 });
  t.beurt(0).actie(0, 2).kies(0, 'trek', 3).kies(0, 'ruilBoek', -1).klaar();
  assert.deepEqual(t.krachten().map((e) => [e.r, e.i]), [[2, 0]]);
  assert.deepEqual(t.boeken(0), [[0], [6], [5]]);
});

test('bruin: een kaart aanstellen laat geen bruine kracht werken, ook niet die van de nieuwe kaart', () => {
  const t = new Tafel(W);
  t.leg(0, 0, 'Blue-Gray Gnatcatcher', { e: 1 });
  t.stelAan(0, 'Northern Cardinal', 0).klaar();
  assert.equal(t.krachten().length, 0);
  assert.deepEqual(t.ideeen()[0], LEEG);
});

test('wit: werkt een keer bij het aanstellen en niet bij de rijactie', () => {
  const t = new Tafel(W);
  t.stelAan(0, 'American Goldfinch', 1).klaar();
  assert.deepEqual(t.ideeen()[0], idee(1, 3));
  t.beurt(0).actie(0, 1).kies(0, 'ruilIdee', -1).klaar();
  assert.deepEqual(t.krachten().length, 0);
  assert.deepEqual(t.ideeen()[0], idee(1, 3));
});

test('wit: eerst betalen (ook de boeken), dan pas de kracht', () => {
  // Het enige boek gaat op aan de kosten, daarna legt de kracht op beide komnesten een nieuw.
  const t = new Tafel(W);
  t.leg(0, 1, 'American Goldfinch', { e: 1 });
  t.stelAan(0, "Say's Phoebe", 1).klaar();
  assert.deepEqual(t.ev.filter((e) => ['boekWeg', 'kracht', 'boek'].includes(e.e)).map((e) => e.e), ['boekWeg', 'kracht', 'boek', 'boek']);
  assert.deepEqual(t.boeken(0), [[], [1, 1], []]);
});

test('roze: werkt niet in je eigen beurt', () => {
  const t = new Tafel(W);
  t.leg(0, 2, 'Belted Kingfisher', { e: 1 });
  t.stelAan(0, "Wilson's Snipe", 2).klaar();
  assert.deepEqual(t.ideeen()[0], LEEG);
  assert.equal(t.krachten().length, 0);
});

test('roze: hoogstens een keer tussen twee eigen beurten, ook met meer tegenstanders', () => {
  const t = new Tafel(W, 3);
  t.leg(2, 2, 'Belted Kingfisher', { e: 4 });
  t.stelAan(0, "Wilson's Snipe", 2).klaar(1);
  assert.equal(t.ideeen()[2][2], 1);
  t.stelAan(1, 'Osprey', 2).klaar(2);
  assert.equal(t.ideeen()[2][2], 1, 'tweede aanleiding voor de eigen beurt levert niets op');
  t.actie(2, 1).klaar(0);
  t.leg(0, 2, 'Spotted Sandpiper', { e: 2 });
  t.stelAan(0, 'Northern Shoveler', 2);
  if (t.s.dec.k === 'boekkost') t.kies(0, 'boekkost', () => true);
  t.klaar(1);
  assert.equal(t.ideeen()[2][2], 2, 'na de eigen beurt werkt ze opnieuw');
});

test('roze: ook over de rondegrens heen geldt een keer tussen twee eigen beurten', () => {
  // Speler 1 sluit de ronde af en begint de volgende. Speler 0 had ertussen geen beurt.
  const t = new Tafel(W);
  t.leg(0, 1, 'Brown-Headed Cowbird');
  t.leg(0, 1, 'American Goldfinch');
  t.s.sp[0].blok = 0;
  t.s.sp[1].blok = 1;
  t.beurt(1).actie(1, 1);
  assert.equal(t.s.ronde, 1);
  assert.equal(t.slot('American Goldfinch').e, 1);
  t.actie(1, 1).klaar(0);
  assert.equal(t.slot('American Goldfinch').e, 1);
});

test('roze: elke roze kaart heeft haar eigen beurt', () => {
  const t = new Tafel(W);
  t.leg(0, 1, 'Red-Tailed Hawk');
  t.leg(1, 0, 'Black Vulture');
  t.leg(1, 0, 'Turkey Vulture');
  t.boven('Chimney Swift');
  t.bib(0, 1, 2, 3, 4).beurt(0).actie(0, 1).kies(0, 'wil', 1);
  t.kies(1, 'steen', (o) => o.t === 2).kies(1, 'steen', (o) => o.t === 3).klaar(1);
  assert.deepEqual(t.ideeen()[1], [0, 0, 1, 1, 0]);
});

test('roze: meerdere spelers in beurtvolgorde, links van de actieve speler eerst', () => {
  const t = new Tafel(W, 4);
  t.leg(1, 1, 'Red-Tailed Hawk', { e: 2 });
  t.leg(0, 0, 'Black Vulture');
  t.leg(2, 1, 'Black-Billed Magpie');
  t.leg(3, 0, 'Turkey Vulture');
  t.boven('Chimney Swift');
  t.bib(0, 1, 2, 3, 4).beurt(1).actie(1, 1).kies(1, 'wil', 1);
  t.kies(2, 'steen', (o) => o.t === 4).kies(3, 'steen', (o) => o.t === 3).kies(0, 'steen', (o) => o.t === 2).klaar(2);
});

test('roze: kan ze nu niets doen, dan blijft ze beschikbaar', () => {
  const t = new Tafel(W, 3);
  t.leg(2, 1, 'Horned Lark');
  t.stelAan(0, 'Mourning Dove', 1).klaar(1);
  assert.equal(t.slot('Horned Lark').u, 0, 'lege hand: er is niets gebruikt');
  const [c] = t.handVul(2, 1);
  t.stelAan(1, 'Dickcissel', 1);
  t.kies(2, 'citeer', c).klaar(2);
  assert.deepEqual(t.slot('Horned Lark').g, [c]);
});

test('roze: werkt ook nog na je laatste beurt van het spel', () => {
  const t = new Tafel(W);
  t.leg(0, 1, 'Brown-Headed Cowbird');
  t.leg(0, 1, 'American Goldfinch');
  const eind = t.eindeSpel();
  assert.equal(eind[0].eieren, 1);
});

test('roze bij aanstellen: enkel de rij waar de kaart komt te liggen telt', () => {
  const proef = (r) => {
    const t = new Tafel(W);
    t.leg(1, 1, 'Eastern Kingbird');
    t.stelAan(0, 'American Woodcock', r).klaar();
    return t.ideeen()[1];
  };
  assert.deepEqual(proef(0), idee(0));
  assert.deepEqual(proef(1), LEEG);
});

test('roze bij aanstellen: een tweede kaart via een witte kracht telt ook', () => {
  // Wang Yangming mag overal nog iemand aanstellen: eerst rij Schrijven, daarna rij Spreken.
  const t = new Tafel(A);
  t.leg(1, 2, 'Emmanuel Levinas');
  t.hand(0, 'Epicurus');
  t.stelAan(0, 'Wang Yangming', 1, precies(t.kaart('Epicurus')));
  assert.deepEqual(t.ideeen()[1], LEEG);
  t.kies(0, 'extra', (o) => o.c === t.kaart('Epicurus').i && o.r === 2).klaar();
  assert.deepEqual(t.ideeen()[1], idee(0));
});

test('roze bij aanstellen: een kaart verplaatsen is geen aanstelling', () => {
  const t = new Tafel(W);
  t.leg(0, 0, "Bewick's Wren");
  t.leg(1, 2, 'Belted Kingfisher');
  t.bruin(0, 0).kies(0, 'verplaats', 2).klaar();
  assert.deepEqual(t.ideeen()[1], LEEG);
});

test('roze bij jagen: enkel als de jacht of de worp lukt', () => {
  const jacht = (prooi) => {
    const t = new Tafel(W);
    t.leg(0, 1, 'Red-Tailed Hawk', { e: 2 });
    t.leg(1, 0, 'Black Vulture');
    t.boven(prooi);
    t.bib(2, 2, 2, 2, 3).beurt(0).actie(0, 1).kies(0, 'wil', 1);
    if (t.s.dec.k === 'steen') t.kies(1, 'steen', (o) => o.t === 2);
    return t.klaar().ideeen()[1];
  };
  assert.deepEqual(jacht('Chimney Swift'), idee(2));
  assert.deepEqual(jacht('Bald Eagle'), LEEG);
  const worp = (z) => {
    const t = new Tafel(W);
    t.leg(0, 1, 'American Kestrel', { e: 3 });
    t.leg(1, 0, 'Black Vulture');
    t.bib(2, 2, 2, 3).worp(z).beurt(0).actie(0, 1).kies(0, 'wil', 1);
    if (t.s.dec.k === 'steen') t.kies(1, 'steen', (o) => o.t === 2);
    return t.klaar().ideeen()[1];
  };
  assert.deepEqual(worp(4), idee(2));
  assert.deepEqual(worp(3), LEEG);
});

test('roze bij jagen: je eigen jacht maakt je eigen gier niet wakker', () => {
  const t = new Tafel(W);
  t.leg(0, 1, 'Red-Tailed Hawk', { e: 2 });
  t.leg(0, 0, 'Black Vulture', { e: 1 });
  t.boven('Chimney Swift');
  t.beurt(0).actie(0, 1).klaar();
  assert.equal(t.slot('Red-Tailed Hawk').g.length, 1);
  assert.deepEqual(t.ideeen()[0], LEEG);
});

test('roze bij Lezen: ook de steen van de ruil telt mee', () => {
  const t = new Tafel(W);
  t.vul(0, 0, 1);
  t.leg(1, 1, 'Loggerhead Shrike');
  const [c] = t.handVul(0, 1);
  t.bib(0, 1, 2, 3, 4).beurt(0).actie(0, 0).kies(0, 'steen', (o) => o.t === 0);
  t.kies(0, 'ruilKaart', c).kies(0, 'steen', (o) => o.t === 4).klaar();
  assert.equal(t.slot('Loggerhead Shrike').b, 1);
});

test('roze bij Lezen: het idee van een andere speler of van een andere actie telt niet', () => {
  // Iedereen neemt een steen: enkel speler 2 neemt een knaagdier, de actieve speler niet.
  let t = new Tafel(W, 3);
  t.leg(0, 0, "Anna's Hummingbird");
  t.leg(1, 1, 'Loggerhead Shrike');
  t.bib(0, 0, 1, 2, 4).beurt(0).actie(0, 0).kies(0, 'steen', (o) => o.t === 0);
  t.kies(0, 'begin', 0).kies(0, 'steen', (o) => o.t === 0).kies(1, 'steen', (o) => o.t === 1).kies(2, 'steen', (o) => o.t === 4).klaar();
  assert.equal(t.slot('Loggerhead Shrike').b, 0);
  // Noam Chomsky aanstellen levert Logica op, maar dat is geen actie Lezen.
  t = new Tafel(A);
  t.leg(1, 0, 'Willem van Ockham');
  t.stelAan(0, 'Noam Chomsky', 0).klaar();
  assert.deepEqual(t.ideeen()[0], idee(3, 3));
  assert.equal(t.slot('Willem van Ockham').b, 0);
});

test('groenblauw: na de laatste beurt en voor de paradigmaverschuiving geteld wordt', () => {
  const t = new Tafel(A);
  t.leg(0, 1, 'Marcus Aurelius');
  t.s.doelen[0] = A.doelen.findIndex((d) => d.tel === 'boekenRij' && d.x === 1);
  t.eindeRonde().klaar();
  assert.equal(t.slot('Marcus Aurelius').e, 1);
  assert.deepEqual(t.s.uitslag[0].tel, [1, 0]);
  assert.equal(t.s.sp[0].dp, 4);
});

test('groenblauw: niet bij het aanstellen en niet bij de rijactie', () => {
  const t = new Tafel(A);
  t.stelAan(0, 'Anne Conway', 1).klaar();
  assert.equal(t.slot('Anne Conway').e, 0);
  t.slot('Anne Conway').e = 3;
  t.beurt(0).actie(0, 1).klaar();
  assert.equal(t.krachten().length, 0);
});

test('groenblauw: in beurtvolgorde vanaf de startspeler', () => {
  const t = new Tafel(A, 3);
  t.leg(0, 1, 'Marcus Aurelius');
  t.leg(1, 1, 'Anne Conway');
  t.leg(2, 0, 'Henri Bergson', { e: 3 });
  t.s.start = 1;
  t.eindeRonde();
  assert.deepEqual(t.krachten().map((e) => e.p), [1, 2, 0]);
  assert.ok(t.krachten().every((e) => e.kl === 'blauw'));
});

test('groenblauw: ook in de laatste ronde, voor de eindtelling', () => {
  const t = new Tafel(A);
  t.leg(0, 1, 'Marcus Aurelius');
  t.leg(0, 0, 'Henri Bergson');
  const [e] = t.eindeSpel();
  assert.deepEqual([e.eieren, e.opgeslagen], [1, 1]);
});

test('geel: telt pas op het einde van het spel', () => {
  const t = new Tafel(A);
  t.leg(0, 0, 'Anaximander');
  t.vul(0, 0, 2, (k) => kleur(k) === 'wit');
  const vp = t.s.sp[0].rijen[0].reduce((a, x) => a + A.kaarten[x.c].vp, 0);
  assert.equal(tussenstand(A, t.s, 0), vp);
  const [e] = t.eindeSpel();
  assert.equal(e.overig, 3);
  assert.equal(e.totaal, e.kaarten + e.bonus + e.doelen + 3);
});

test('geel: alle acht de gele krachten kloppen in willekeurige partijen', () => {
  const alle = (q) => q.rijen.flat();
  const som = (a) => a.reduce((x, y) => x + y, 0);
  const verwacht = {
    Anaximander: (q) => q.rijen[0].length,
    Epictetus: (q) => Math.min(4, q.hand.length),
    'George Berkeley': (q) => Math.min(4, som(q.idee)),
    'Immanuel Kant': (q) => 2 * Math.min(...q.rijen.map((r) => r.length)),
    'Willard Van Orman Quine': (q) => Math.min(5, Math.floor(som(alle(q).map((x) => x.g.length)) / 2)),
    'Robert Nozick': (q, x) => x.e,
    'Jeremy Bentham': (q) => Math.floor(som(alle(q).map((x) => x.e)) / 4),
    Empedocles: (q) => {
      const tr = alle(q).map((x) => A.kaarten[x.c].trad);
      return Math.min(4, new Set(tr.filter((v) => v < 4)).size + tr.filter((v) => v === 4).length);
    },
  };
  assert.deepEqual(A.kaarten.filter((k) => kleur(k) === 'geel').map((k) => k.naam).sort(), Object.keys(verwacht).sort());
  const gezien = new Set();
  for (let seed = 1; seed <= 150; seed++) {
    const s = speelUit(A, 2 + (seed % 4), seed);
    s.sp.forEach((q, p) => {
      let pt = 0;
      for (const x of alle(q)) {
        const f = verwacht[A.kaarten[x.c].naam];
        if (f) { gezien.add(A.kaarten[x.c].naam); pt += f(q, x); }
      }
      assert.equal(s.eind[p].overig, pt, `partij ${seed}, speler ${p}`);
    });
  }
  assert.equal(gezien.size, 8);
});

// Speelt een willekeurige partij uit. kijk(ev, s) krijgt na elke stap de nieuwe gebeurtenissen.
function speelUit(R, n, seed, kijk = null) {
  const r = rng(seed * 7919 + 13);
  const ev = [];
  const s = nieuwSpel(R, { n, seed });
  const M = new Motor(R, s, ev);
  for (let p = 0; p < n; p++) M.doeOpzet(p, willekeurigeOpzet(M, p, r));
  while (s.fase === 'spel') {
    if (kijk) kijk(ev, s);
    ev.length = 0;
    M.doe(Math.floor(r() * s.dec.opt.length));
  }
  if (kijk) kijk(ev, s);
  return s;
}

for (const R of [W, A]) {
  test(`willekeurige partijen (${R.naam}): elke kleur werkt enkel op haar eigen moment`, () => {
    for (let seed = 1; seed <= 60; seed++) {
      let aan = -1;
      let actie = null;
      let na = false; // na de laatste stap van een beurt
      let volgende = 9; // hoogste plaats die nog een bruine kracht mag laten werken
      let herhaling = false;
      const gebruikt = new Map(); // speler -> roze kaarten gebruikt sinds zijn laatste beurt
      speelUit(R, 2 + (seed % 4), seed, (ev, s) => {
        for (const e of ev) {
          if (e.e === 'beurt') { aan = e.p; actie = null; na = false; gebruikt.set(e.p, new Set()); }
          if (e.e === 'actie') { actie = e; volgende = e.len - 1; }
          if (e.e === 'eindeBeurt') na = true;
          // Een roze kracht die de speler weigert, is niet gebruikt en mag later nog eens.
          if (e.e === 'rust') gebruikt.get(e.p).delete(s.sp[e.p].rijen[e.r][e.i].c);
          if (e.e !== 'kracht') continue;
          const naam = R.kaarten[e.c].naam;
          assert.equal(e.kl, R.kaarten[e.c].kracht.kl);
          assert.notEqual(e.kl, 'geel');
          if (e.kl === 'blauw') assert.ok(na, `${naam} werkt tijdens een beurt`);
          if (e.kl === 'wit') assert.ok(e.p === aan && !actie && !na, `${naam} werkt niet bij het aanstellen`);
          if (e.kl === 'roze') {
            assert.ok(e.p !== aan && !na, `${naam} werkt in de eigen beurt`);
            if (!gebruikt.has(e.p)) gebruikt.set(e.p, new Set());
            assert.ok(!gebruikt.get(e.p).has(e.c), `${naam} werkt twee keer`);
            gebruikt.get(e.p).add(e.c);
          }
          if (e.kl === 'bruin') {
            assert.ok(e.p === aan && actie && actie.r === e.r && !na, `${naam} werkt buiten haar rij`);
            if (herhaling) herhaling = false;
            else { assert.ok(e.i <= volgende, `${naam} niet van rechts naar links`); volgende = e.i - 1; }
          }
        }
        // Kiest de volgende stap een kaart om te herhalen, dan mag die overal in de rij liggen.
        if (s.dec && s.dec.k === 'herhaal') herhaling = 'vraag';
        else if (herhaling === 'vraag') herhaling = false;
      });
    }
  });
}

test('herhalen: de kracht werkt op de herhaalde kaart, links of rechts van de herhaler', () => {
  for (const volgorde of [['Gray Catbird', "Cooper's Hawk"], ["Cooper's Hawk", 'Gray Catbird']]) {
    const t = new Tafel(W);
    for (const x of volgorde) t.leg(0, 0, x);
    t.boven('Chimney Swift', 'House Wren');
    t.bruin(0, 0).kies(0, 'herhaal', volgorde.indexOf("Cooper's Hawk")).klaar();
    assert.equal(t.slot("Cooper's Hawk").g.length, 2);
    assert.equal(t.slot('Gray Catbird').g.length, 0);
  }
});

test('herhalen: twee herhalers naast elkaar geven geen eindeloze lus', () => {
  const t = new Tafel(W);
  t.leg(0, 0, 'Northern Cardinal');
  t.leg(0, 0, 'Gray Catbird');
  t.leg(0, 0, 'Northern Mockingbird');
  t.bruin(0, 0);
  let stappen = 0;
  while (t.s.dec.k === 'herhaal' && ++stappen < 50) t.M.doe(t.s.dec.opt.length - 1);
  t.klaar();
  assert.equal(t.ideeen()[0][3], 3, 'een keer zelf en een keer per herhaler');
});

test('herhalen: na een herhaalde trekkracht leg je twee keer af', () => {
  const t = new Tafel(W);
  t.leg(0, 2, 'Black Tern');
  t.leg(0, 2, 'Gray Catbird');
  t.bruin(0, 2).kies(0, 'herhaal', 0).kies(0, 'trek', 3).kies(0, 'trek', 3);
  t.kies(0, 'weg', () => true).klaar();
  assert.equal(t.handen()[0].length, 0);
});

test('verplaatsen: de rest van de rij werkt daarna gewoon verder', () => {
  const t = new Tafel(W);
  t.leg(0, 0, 'Northern Cardinal');
  t.leg(0, 0, "Bewick's Wren");
  t.bruin(0, 0).kies(0, 'verplaats', 1).klaar();
  assert.deepEqual(t.ideeen()[0], idee(3));
  assert.deepEqual(t.s.sp[0].rijen.map((r) => r.length), [1, 1, 0]);
});

test('verplaatsen: kost geen boek en de bruine kracht werkt in de nieuwe rij niet opnieuw', () => {
  const t = new Tafel(W);
  t.leg(0, 0, 'Song Sparrow', { e: 2 });
  t.vul(0, 1, 3);
  t.bruin(0, 0).kies(0, 'verplaats', 1).klaar();
  assert.deepEqual(t.boeken(0), [[], [0, 0, 0, 2], []]);
  assert.equal(t.krachten().length, 1);
});

test('extra aanstellen: ideeën en boeken worden gewoon betaald, er gaat geen extra blokje af', () => {
  const t = new Tafel(W);
  t.leg(0, 1, 'American Goldfinch', { e: 2 });
  t.leg(0, 0, 'Hooded Warbler');
  t.hand(0, 'Blue-Gray Gnatcatcher');
  t.stelAan(0, 'Downy Woodpecker', 0, idee(0)); // tweede plaats: 1 boek
  t.kies(0, 'extra', (o) => o.a === 'A').klaar(); // derde plaats: 1 boek
  assert.deepEqual(t.boeken(0), [[0, 0, 0], [0], []]);
  assert.deepEqual(t.ideeen()[0], LEEG);
  assert.equal(t.s.sp[0].blok, 7);
});

test('extra aanstellen: geen aanbod zonder genoeg boeken, ideeën of plaats', () => {
  const proef = (zet) => {
    const t = new Tafel(W);
    t.hand(0, 'Blue-Gray Gnatcatcher');
    let over = idee(0);
    t.leg(0, 1, 'American Goldfinch', { e: 1 });
    over = zet(t) || over;
    t.stelAan(0, 'Downy Woodpecker', 0, over);
    while (t.s.dec.k === 'boekkost') t.kies(0, 'boekkost', () => true);
    return t.s.dec.k;
  };
  assert.equal(proef(() => {}), 'extra');
  assert.equal(proef((t) => { t.slot('American Goldfinch').e = 0; }), 'hoofd', 'geen boek voor de tweede plaats');
  assert.equal(proef(() => LEEG), 'hoofd', 'geen ideeën');
  assert.equal(proef((t) => { t.slot('American Goldfinch').e = 3; t.vul(0, 0, 4); }), 'hoofd', 'de rij is vol');
});

test('extra aanstellen: de nieuwe kaart mag met haar eigen kracht verder gaan', () => {
  const t = new Tafel(W);
  t.leg(0, 1, 'American Goldfinch', { e: 3 });
  t.hand(0, 'Tufted Titmouse', 'Blue-Gray Gnatcatcher');
  t.stelAan(0, 'Downy Woodpecker', 0, [2, 0, 0, 0, 0]);
  t.kies(0, 'extra', (o) => o.c === t.kaart('Tufted Titmouse').i);
  if (t.s.dec.k === 'betaal') t.kies(0, 'betaal', idee(0));
  t.kies(0, 'extra', (o) => o.c === t.kaart('Blue-Gray Gnatcatcher').i).klaar();
  assert.equal(t.s.sp[0].rijen[0].length, 3);
  assert.equal(t.slot('American Goldfinch').e, 1);
});

test('bewaren: een bewaard idee kan je niet meer uitgeven', () => {
  const t = new Tafel(W);
  t.leg(0, 0, 'Carolina Chickadee');
  t.hand(0, 'Cedar Waxwing', 'Brown-Headed Cowbird');
  t.bruin(0, 0).klaar();
  assert.equal(t.slot('Carolina Chickadee').b, 1);
  t.beurt(0);
  assert.equal(t.opties(0, 'hoofd').filter((o) => o.a === 'A').length, 0);
});

test('bewaren en citeren: elk idee en elke kaart is op het einde 1 punt waard', () => {
  const t = new Tafel(W);
  t.leg(0, 0, 'Carolina Chickadee', { b: 3 });
  t.leg(0, 0, 'Cedar Waxwing');
  t.slot('Cedar Waxwing').g = [t.pak('Mallard'), t.pak('Osprey')];
  const [e] = t.eindeSpel();
  assert.deepEqual([e.opgeslagen, e.geciteerd], [3, 2]);
});

test('citeren van de stapel: is die op, dan wordt de aflegstapel eerst geschud', () => {
  const t = new Tafel(W);
  t.leg(0, 2, 'Canada Goose');
  t.s.sp[0].idee = idee(1);
  t.s.af.push(...t.s.stapel.splice(0, t.s.stapel.length - 1));
  t.bruin(0, 2).kies(0, 'kostIdee', 1).klaar();
  assert.equal(t.slot('Canada Goose').g.length, 2);
});

test('levenswerk: is de stapel op, dan worden de afgelegde levenswerken geschud', () => {
  const t = new Tafel(W);
  t.s.bAf.push(...t.s.bStapel.splice(0));
  t.stelAan(0, 'California Condor', 0);
  assert.equal(t.opties(0, 'bonus').length, 2);
  t.kies(0, 'bonus', () => true).klaar();
  assert.equal(t.s.sp[0].bonus.length, 2);
  assert.equal(t.s.bAf.length, 1);
});

test('afleggen: pas na alle krachten van de beurt, voor de open kaarten aangevuld worden', () => {
  const t = new Tafel(W);
  t.leg(0, 2, 'Mallard');
  t.leg(0, 2, 'Wood Duck');
  t.bruin(0, 2).kies(0, 'trek', 0).kies(0, 'trek', 3).kies(0, 'trek', 3);
  assert.equal(t.opties(0, 'weg').length, 3);
  assert.equal(t.s.open[0], -1);
  const c = t.handen()[0][1];
  t.kies(0, 'weg', c).klaar();
  assert.ok(t.s.af.includes(c) && !t.handen()[0].includes(c));
  assert.ok(t.s.open.every((x) => x >= 0));
});

test('afleggen: een lege hand op het einde van de beurt is geen probleem', () => {
  // De zwaluw citeert de kaart die de stern net trok.
  const t = new Tafel(W);
  t.leg(0, 2, 'Bushtit');
  t.leg(0, 2, 'Black Tern');
  t.bruin(0, 2).kies(0, 'trek', 3);
  t.kies(0, 'citeer', (c) => c !== -1).klaar();
  assert.equal(t.handen()[0].length, 0);
  assert.equal(t.s.weg, 0);
});

test('worp: enkel de stenen buiten de Bibliotheek, en hoogstens 1 idee bewaard', () => {
  const t = new Tafel(W);
  t.leg(0, 1, 'American Kestrel', { e: 3 });
  t.bib(0, 1).worp(4, 4, 4).beurt(0).actie(0, 1).klaar();
  assert.equal(t.gegooid, 3);
  assert.equal(t.slot('American Kestrel').b, 1);
  assert.deepEqual(t.s.bib, [0, 1], 'de gegooide stenen gaan niet in de Bibliotheek');
});

test('worp: liggen alle stenen in de Bibliotheek, dan is er niets te gooien', () => {
  const t = new Tafel(W);
  t.leg(0, 1, 'American Kestrel', { e: 3 });
  t.bib(4, 4, 4, 4, 4).worp().beurt(0).actie(0, 1).klaar();
  assert.equal(t.slot('American Kestrel').b, 0);
});

test('Bibliotheek leeg door een kracht: de stenen worden meteen opnieuw gegooid', () => {
  const t = new Tafel(W);
  t.bib(2, 2).worp(0, 1, 2, 3, 4);
  t.stelAan(0, 'Bald Eagle', 2).kies(0, 'alleOfHer', 0).klaar();
  assert.deepEqual(t.ideeen()[0], idee(2, 2));
  assert.deepEqual(t.s.bib, [0, 1, 2, 3, 4]);
});

// ---------------------------------------------------------------------------
// Proeven per soort kracht. Ze krijgen een regelset, een kaart en wat de kaart zegt.

// Zet kaart k klaar bij speler 0 en laat haar kracht werken op de manier van haar kleur.
function werk(R, k, { n = 3, r = k.rijen[0], e = 0, over = LEEG, zet = null } = {}) {
  const t = new Tafel(R, n);
  t.r = r;
  if (kleur(k) !== 'wit') t.leg(0, r, k, { e });
  t.s.sp[0].idee = over.slice();
  if (zet) zet(t);
  if (kleur(k) === 'bruin') return t.bruin(0, r);
  if (kleur(k) === 'blauw') return t.eindeRonde();
  assert.equal(kleur(k), 'wit');
  return t.stelAan(0, k, r, over);
}

const andereRij = (k) => (k.rijen[0] + 1) % 3;
const niks = (t) => {
  t.klaar();
  for (const q of t.s.sp) assert.deepEqual([q.idee, q.hand], [LEEG, []]);
};

const P = {
  geen(R, k) {
    const t = new Tafel(R);
    t.leg(0, k.rijen[0], k, { e: k.cap });
    niks(t.bruin(0, k.rijen[0]));
    assert.equal(t.krachten().length, 0);
  },

  voorraad(R, k, x, n = 1) {
    assert.deepEqual(werk(R, k).klaar().ideeen(), [idee(x, n), LEEG, LEEG]);
  },

  voorraadKeuze(R, k) {
    for (let x = 0; x < 5; x++) assert.deepEqual(werk(R, k).kies(0, 'soort', x).klaar().ideeen(), [idee(x), LEEG, LEEG]);
  },

  bewaar(R, k, x) {
    const t = werk(R, k);
    niks(t);
    assert.equal(t.slot(k).b, 1);
    assert.ok(t.ev.some((e) => e.e === 'bewaar' && e.t === x), 'het juiste idee wordt bewaard');
  },

  // Uit de Bibliotheek, enkel de genoemde soorten.
  bib(R, k, soorten, bewaar = false) {
    const x = soorten.at(-1);
    const anders = [0, 1, 2, 3, 4].filter((z) => !soorten.includes(z));
    const proef = (stenen, worp = []) => werk(R, k, { zet: (t) => t.bib(...stenen).worp(...worp) });
    const neem = (t, wil) => {
      if (soorten.length > 1) {
        assert.deepEqual(t.opties(0, 'steen').map((o) => o.t), soorten);
        t.kies(0, 'steen', (o) => o.t === x);
      }
      if (bewaar) t.kies(0, 'bewaren', wil);
      return t.klaar();
    };
    let t = neem(proef([0, 1, 2, 3, 4]), 0);
    assert.deepEqual(t.ideeen()[0], idee(x));
    assert.deepEqual(t.s.bib, [0, 1, 2, 3, 4].filter((z) => z !== x));
    assert.equal(t.slot(k).b, 0);
    if (bewaar) {
      t = neem(proef([0, 1, 2, 3, 4]), 1);
      assert.deepEqual(t.ideeen()[0], LEEG);
      assert.equal(t.slot(k).b, 1);
    }
    // Ligt er geen, dan gebeurt er niets.
    t = proef([anders[0], anders[1], anders[1]]);
    niks(t);
    assert.equal(t.s.bib.length, 3);
    // Tonen alle stenen hetzelfde, dan mag je eerst hergooien.
    t = proef([anders[0], anders[0]], [...soorten, anders[0], anders[1], anders[1], anders[1]].slice(0, STENEN));
    t.kies(0, 'steen', { her: 1 });
    assert.deepEqual(neem(t, 0).ideeen()[0], idee(x));
    niks(proef([anders[0], anders[0]]).kies(0, 'steen', { niks: 1 }));
  },

  alleUitBib(R, k, x) {
    const telt = (z) => R.zijden[z].includes(x);
    const anders = [0, 1, 2, 3, 4].filter((z) => z !== x);
    const proef = (stenen, worp = []) => werk(R, k, { zet: (t) => t.bib(...stenen).worp(...worp) });
    let stenen = [x, x, anders[0], anders[1], 5];
    let t = proef(stenen).klaar();
    assert.deepEqual(t.ideeen(), [idee(x, stenen.filter(telt).length), LEEG, LEEG]);
    assert.deepEqual(t.s.bib, stenen.filter((z) => !telt(z)).sort());
    niks(proef([anders[0], anders[1]]));
    // Allemaal gelijk: nemen, of eerst hergooien.
    stenen = [x, x, x, anders[0], anders[1]];
    t = proef([anders[0], anders[0], anders[0]], stenen).kies(0, 'alleOfHer', 1).klaar();
    assert.deepEqual(t.ideeen()[0], idee(x, 3));
    niks(proef([anders[0], anders[0], anders[0]]).kies(0, 'alleOfHer', 0));
  },

  hergooi(R, k) {
    const t = werk(R, k, { zet: (y) => y.bib(0, 0, 1).worp(4, 4, 3, 3, 3) });
    assert.deepEqual(t.opties(0, 'steen').map((o) => o.t), [3, 4]);
    t.kies(0, 'steen', (o) => o.t === 4).klaar();
    assert.deepEqual([t.ideeen()[0], t.s.bib], [idee(4), [3, 3, 3, 4]]);
  },

  ververs(R, k) {
    let oud;
    let top;
    const t = werk(R, k, { zet: (y) => { oud = y.s.open.slice(); top = y.bovenVul(3); oud = y.s.open.slice(); } });
    assert.deepEqual(t.s.open, top);
    assert.ok(oud.every((c) => t.s.af.includes(c)));
    t.kies(0, 'trek', 1).klaar();
    assert.deepEqual(t.handen()[0], [top[1]]);
  },

  // n kaarten uit de open kaarten of van de stapel, en op het einde van de beurt eventueel 1 weg.
  trek(R, k, n, weg = 0) {
    let oud;
    let top;
    const t = werk(R, k, { zet: (y) => { oud = y.handVul(0, 1); top = y.bovenVul(1); } });
    const open = t.s.open.slice();
    assert.deepEqual(t.opties(0, 'trek'), [0, 1, 2, 3]);
    t.kies(0, 'trek', 1);
    if (n === 2) {
      assert.deepEqual(t.opties(0, 'trek'), [0, 2, 3], 'de open plaats blijft leeg tot het einde van de beurt');
      t.kies(0, 'trek', 3);
    }
    const nieuw = n === 2 ? [open[1], top[0]] : [open[1]];
    if (weg) {
      assert.deepEqual(t.opties(0, 'weg'), [...oud, ...nieuw]);
      t.kies(0, 'weg', oud[0]);
      assert.ok(t.s.af.includes(oud[0]));
    }
    t.klaar();
    assert.deepEqual(t.handen(), [weg ? nieuw : [...oud, ...nieuw], [], []]);
  },

  boekHier(R, k) {
    const t = werk(R, k).klaar();
    assert.equal(t.slot(k).e, 1);
    assert.equal(werk(R, k, { e: k.cap }).klaar().slot(k).e, k.cap, 'nooit meer dan er op de kaart passen');
  },

  boekKeuze(R, k) {
    const r2 = andereRij(k);
    const t = werk(R, k, { zet: (y) => { y.vul(0, r2, 1, (x) => rustig(x) && x.cap > 0); y.vul(0, r2, 1, (x) => rustig(x) && x.cap > 0, 'vol'); } });
    assert.deepEqual(t.opties(0, 'leg').toSorted(), [[t.r, 0], [r2, 0]].toSorted(), 'elke kaart met plaats, ook deze zelf');
    t.kies(0, 'leg', [r2, 0]).klaar();
    assert.equal(t.s.sp[0].rijen[r2][0].e, 1);
  },

  // Wit: 1 boek op elke eigen kaart van een traditie, of in een rij. De nieuwe kaart telt mee.
  boekElk(R, k, past) {
    const r2 = andereRij(k);
    const t = werk(R, k, {
      zet: (y) => {
        for (const p of [0, 1]) {
          y.vul(p, r2, 2, (x) => rustig(x) && x.cap > 0 && past(x, r2));
          y.vul(p, r2, 1, (x) => rustig(x) && x.cap > 0 && !past(x, r2));
        }
        y.vul(0, r2, 1, (x) => rustig(x) && x.cap > 0 && past(x, r2), 'vol');
      },
    }).klaar();
    const [a, b, c, d] = t.boeken(0)[r2];
    assert.deepEqual([a, b, c], [1, 1, 0]);
    assert.equal(d, R.kaarten[t.s.sp[0].rijen[r2][3].c].cap, 'een volle kaart blijft vol');
    assert.equal(t.slot(k).e, past(k, k.rijen[0]) ? 1 : 0);
    assert.equal(totaal(t.boeken(1)), 0, 'enkel je eigen kaarten');
  },

  citeerHand(R, k, dan) {
    let h;
    let top;
    const zet = (t) => { h = t.handVul(0, 2); [top] = t.bovenVul(1); };
    let t = werk(R, k, { zet });
    assert.deepEqual(t.opties(0, 'citeer'), [-1, ...h]);
    t.kies(0, 'citeer', -1).klaar();
    assert.deepEqual([t.slot(k).g, t.slot(k).e, t.handen()[0], t.ideeen()[0]], [[], 0, h, LEEG], 'niets citeren, niets krijgen');
    t = werk(R, k, { zet }).kies(0, 'citeer', h[1]);
    if (dan.trek) t.kies(0, 'trek', 3);
    if (dan.idee && dan.idee.length > 1) {
      assert.deepEqual(t.opties(0, 'soort'), dan.idee);
      t.kies(0, 'soort', dan.idee[1]);
    }
    t.klaar();
    assert.deepEqual(t.slot(k).g, [h[1]]);
    assert.deepEqual(t.handen()[0], dan.trek ? [h[0], top] : [h[0]]);
    assert.equal(t.slot(k).e, dan.boek ? 1 : 0);
    assert.deepEqual(t.ideeen()[0], dan.idee ? idee(dan.idee.at(-1)) : LEEG);
    niks(werk(R, k)); // lege hand
    if (dan.boek) {
      t = werk(R, k, { zet, e: k.cap }).kies(0, 'citeer', h[0]).klaar();
      assert.deepEqual([t.slot(k).g.length, t.slot(k).e], [1, k.cap], 'vol met boeken: citeren mag nog');
    }
  },

  // Een boek afgeven. ander = niet van deze kaart zelf.
  boekWeg(R, k, { ander, ideeen = 0, kaarten = 0, boeken = 0 }) {
    const e = Math.min(1, k.cap);
    const r2 = andereRij(k);
    let top;
    const zet = (t) => { t.vul(0, r2, 2, (x) => rustig(x) && x.cap > 1, 1); top = t.bovenVul(3); };
    let t = werk(R, k, { e, zet });
    const eigen = ander || !e ? [] : [[t.r, 0]];
    assert.deepEqual(t.opties(0, 'kostBoek').slice(1).toSorted(), [...eigen, [r2, 0], [r2, 1]].toSorted());
    t.kies(0, 'kostBoek', -1).klaar();
    assert.deepEqual([totaal(t.boeken(0)), t.ideeen()[0], t.handen()[0]], [2 + e, LEEG, []]);
    t = werk(R, k, { e, zet }).kies(0, 'kostBoek', [r2, 1]);
    for (let j = 0; j < ideeen; j++) { assert.deepEqual(t.opties(0, 'soort'), [0, 1, 2, 3, 4]); t.kies(0, 'soort', j); }
    for (let j = 0; j < kaarten; j++) t.kies(0, 'trek', 3);
    for (let j = 0; j < boeken; j++) t.kies(0, 'leg', [r2, 0]);
    t.klaar();
    assert.deepEqual(t.ideeen()[0], LEEG.map((_, i) => (i < ideeen ? 1 : 0)));
    assert.deepEqual(t.handen()[0], top.slice(0, kaarten));
    assert.deepEqual(t.boeken(0)[r2], [Math.min(1 + boeken, R.kaarten[t.s.sp[0].rijen[r2][0].c].cap), 0]);
    niks(werk(R, k, { e: ander ? e : 0 })); // geen boek dat in aanmerking komt
  },

  // Een idee afgeven. x = de soort, of '*' voor eender welke.
  ideeWeg(R, k, x, { stapel = 0, kaarten = 0, ruil = false }) {
    let top;
    const vol = [1, 1, 1, 1, 1];
    const zet = (t) => { top = t.bovenVul(3); };
    let t = werk(R, k, { over: vol, zet });
    assert.deepEqual(t.opties(0, 'kostIdee'), x === '*' ? [-1, 0, 1, 2, 3, 4] : [-1, x]);
    t.kies(0, 'kostIdee', -1).klaar();
    assert.deepEqual([t.ideeen()[0], t.handen()[0], t.slot(k).g], [vol, [], []]);
    const geef = x === '*' ? 2 : x;
    t = werk(R, k, { over: vol, zet }).kies(0, 'kostIdee', geef);
    for (let j = 0; j < kaarten; j++) t.kies(0, 'trek', 3);
    if (ruil) t.kies(0, 'soort', 4);
    t.klaar();
    assert.deepEqual(t.ideeen()[0], vol.map((v, i) => v - (i === geef ? 1 : 0) + (ruil && i === 4 ? 1 : 0)));
    assert.deepEqual(t.slot(k).g, top.slice(0, stapel));
    assert.deepEqual(t.handen()[0], top.slice(0, kaarten));
    t = werk(R, k, { over: x === '*' ? LEEG : vol.map((v, i) => (i === x ? 0 : v)) }).klaar();
    assert.deepEqual([t.handen()[0], t.slot(k).g], [[], []], 'zonder dat idee gebeurt er niets');
  },

  allenTrekken(R, k) {
    let top;
    const zet = (t) => { top = t.bovenVul(3); };
    const t = werk(R, k, { zet });
    const open = t.s.open.slice();
    t.kies(0, 'wil', 1).klaar();
    assert.deepEqual(t.handen(), top.map((c) => [c]), 'van de stapel, de eigenaar eerst');
    assert.deepEqual(t.s.open, open);
    niks(werk(R, k, { zet }).kies(0, 'wil', 0));
  },

  allenIdee(R, k, x) {
    assert.deepEqual(werk(R, k).kies(0, 'wil', 1).klaar().ideeen(), [idee(x), idee(x), idee(x)]);
    niks(werk(R, k).kies(0, 'wil', 0));
  },

  // Iedereen 1 boek op een kaart van de traditie (joker telt mee), de eigenaar nog 1 op een andere.
  allenBoek(R, k, trad) {
    const past = (x) => rustig(x) && x.cap > 0 && (x.trad === trad || x.trad === 4);
    const r2 = andereRij(k);
    const zet = (t) => {
      t.vul(0, r2, 3, past);
      t.vul(0, r2, 1, (x) => rustig(x) && x.cap > 0 && !past(x));
      t.vul(1, r2, 1, (x) => rustig(x) && x.cap > 0 && x.trad === 4);
      t.vul(1, r2, 1, (x) => rustig(x) && x.cap > 0 && !past(x));
      t.vul(2, r2, 1, (x) => rustig(x) && x.cap > 0 && !past(x));
    };
    let t = werk(R, k, { zet, e: k.cap }).kies(0, 'wil', 1);
    assert.deepEqual(t.opties(0, 'leg'), [[r2, 0], [r2, 1], [r2, 2]]);
    t.kies(0, 'leg', [r2, 0]).kies(0, 'leg', [r2, 1]).klaar();
    assert.deepEqual([0, 1, 2].map((p) => t.boeken(p)[r2]), [[1, 1, 0, 0], [1, 0], [0]]);
    t = werk(R, k, { zet, e: k.cap }).kies(0, 'wil', 0).klaar();
    assert.deepEqual([0, 1, 2].map((p) => totaal(t.boeken(p)[r2] ? [t.boeken(p)[r2]] : [])), [0, 0, 0]);
  },

  elkBib(R, k) {
    const zet = (t) => t.bib(0, 1, 2, 3, 4);
    const t = werk(R, k, { zet });
    assert.deepEqual(t.opties(0, 'begin'), [-1, 0, 1, 2]);
    t.kies(0, 'begin', 1).kies(1, 'steen', (o) => o.t === 4).kies(2, 'steen', (o) => o.t === 0).kies(0, 'steen', (o) => o.t === 2).klaar();
    assert.deepEqual([t.ideeen(), t.s.bib], [[idee(2), idee(4), idee(0)], [1, 3]]);
    niks(werk(R, k, { zet }).kies(0, 'begin', -1));
  },

  // Wie de minste kaarten in de rij heeft. wat = 'bib', 'trek' of 'boek'.
  minste(R, k, rij, wat) {
    const r2 = (rij + 1) % 3;
    const speel = (zet, ja = 1) => {
      const t = werk(R, k, {
        r: rij,
        e: k.cap,
        zet: (y) => {
          y.bib(0, 1, 2, 3, 4);
          for (let p = 0; p < 3; p++) y.vul(p, r2, 1, (x) => rustig(x) && x.cap > 0);
          zet(y);
        },
      });
      if (t.s.dec.k === 'wil') t.kies(0, 'wil', ja);
      if (t.s.dec.k === 'begin') t.kies(0, 'begin', 0);
      while (t.s.dec.k !== 'hoofd') t.M.doe(wat === 'trek' ? 3 : 0);
      t.klaar();
      return t.s.sp.map((q, p) => (wat === 'bib' ? q.idee.reduce((a, b) => a + b) : wat === 'trek' ? q.hand.length : t.boeken(p)[r2][0]));
    };
    const vul = (n1, n2) => (t) => { t.vul(1, rij, n1, (x) => rustig(x), 'vol'); t.vul(2, rij, n2, (x) => rustig(x), 'vol'); };
    assert.deepEqual(speel(vul(0, 2)), [0, 1, 0], 'enkel de speler met de minste');
    assert.deepEqual(speel(vul(0, 2), 0), [0, 0, 0], 'de eigenaar mag de kracht laten rusten');
    assert.deepEqual(speel(vul(1, 2)), [1, 1, 0], 'gelijke stand: allebei');
    assert.deepEqual(speel(vul(2, 2)), [1, 0, 0], 'enkel de eigenaar');
  },

  verplaats(R, k) {
    assert.deepEqual(k.rijen, [0, 1, 2]);
    const zet = (t) => { t.vul(0, 1, 5, rustig); t.vul(0, 2, 1, rustig); Object.assign(t.slot(k), { b: 2, g: [t.pak(t.zoek(1, () => true)[0])] }); };
    let t = werk(R, k, { r: 0, e: 1, zet });
    assert.deepEqual(t.opties(0, 'verplaats'), [-1, 2], 'niet naar een volle rij');
    t.kies(0, 'verplaats', 2).klaar();
    assert.deepEqual(t.s.sp[0].rijen.map((x) => x.length), [0, 5, 2]);
    const x = t.s.sp[0].rijen[2][1];
    assert.deepEqual([x.c, x.e, x.b, x.g.length], [k.i, 1, 2, 1], 'alles op de kaart verhuist mee');
    t = werk(R, k, { r: 0, zet }).kies(0, 'verplaats', -1).klaar();
    assert.equal(t.s.sp[0].rijen[0].length, 1);
    niks(werk(R, k, { r: 0, zet: (y) => y.vul(0, 0, 1) })); // er ligt een kaart rechts van
  },

  // Een bruine kracht herhalen. jacht = enkel jagers en gooiers.
  herhaal(R, k, jacht) {
    const isJacht = (x) => kleur(x) === 'bruin' && ['jaag', 'gooi'].includes(x.kracht.op[0].o);
    const isBoek = (x) => kleur(x) === 'bruin' && zelfde([x.kracht.op[0].o, x.kracht.op[0].op], ['boek', 'hier']);
    const isBewaar = (x) => kleur(x) === 'bruin' && x.kracht.op[0].o === 'bewaar';
    const r = jacht ? k.rijen[0] : k.rijen.find((y) => R.kaarten.some((x) => isBoek(x) && x.rijen.includes(y)));
    const t = new Tafel(R);
    t.vul(0, r, 1, jacht ? isJacht : isBoek);
    t.vul(0, r, 1, (x) => (jacht ? kleur(x) === 'bruin' && x.kracht.op[0].o === 'trek' : stil(x)));
    const i = t.leg(0, r, k);
    t.vul(0, r, 1, jacht ? isJacht : (x) => isBoek(x) || isBewaar(x));
    t.vul(0, (r + 1) % 3, 1, (x) => kleur(x) === 'bruin');
    t.worp(...new Array(40).fill(2));
    t.beurt(0);
    t.s.dec = null;
    t.M.duw({ t: 'eindeBeurt', p: 0 });
    t.M.duw({ t: 'kracht', p: 0, r, i });
    t.M.loop();
    assert.deepEqual(t.opties(0, 'herhaal'), [-1, 0, 3], 'elke andere passende bruine kaart in deze rij');
    t.ev.length = 0;
    t.kies(0, 'herhaal', 0).klaar();
    assert.deepEqual(t.krachten().map((e) => [e.r, e.i]), [[r, 0]]);
    if (!jacht) assert.equal(t.s.sp[0].rijen[r][0].e, 1);
  },

  // De bovenste kaart omdraaien. lukt(maat) zegt of ze onder deze kaart gaat.
  jaag(R, k, lukt, grens) {
    const dichtst = (f) => R.kaarten.filter((x) => x !== k && f(x.maat)).sort((a, b) => Math.abs(a.maat - grens) - Math.abs(b.maat - grens))[0];
    const goed = dichtst(lukt);
    const fout = dichtst((m) => !lukt(m));
    let t = werk(R, k, { zet: (y) => y.boven(goed) }).graag(0);
    niks(t);
    assert.deepEqual(t.slot(k).g, [goed.i], `${goed.maat} hoort te lukken (grens ${grens})`);
    t = werk(R, k, { zet: (y) => y.boven(fout) }).graag(0);
    niks(t);
    assert.deepEqual([t.slot(k).g, t.s.af.at(-1)], [[], fout.i], `${fout.maat} hoort te mislukken (grens ${grens})`);
  },

  gooi(R, k, x) {
    const telt = (z) => R.zijden[z].includes(x);
    const proef = (...worp) => {
      const t = werk(R, k, { zet: (y) => y.bib(0, 1, 2).worp(...worp) }).graag(0);
      niks(t);
      assert.equal(t.gegooid, 2);
      if (t.slot(k).b) assert.ok(t.ev.some((e) => e.e === 'bewaar' && e.t === x));
      return t.slot(k).b;
    };
    const mis = [0, 1, 2, 3, 4].find((z) => z !== x);
    assert.equal(proef(mis, x), 1);
    assert.equal(proef(x, x), 1);
    assert.equal(proef(mis, mis), 0);
    assert.equal(proef(mis, 5), telt(5) ? 1 : 0);
  },

  // Meteen nog een kaart aanstellen in een van deze rijen, in de rij waar deze kaart zelf ligt.
  speel(R, k, rijen) {
    for (const r of k.rijen.filter((y) => rijen.includes(y))) {
      let goed;
      const zet = (t) => {
        t.vul(0, (r + 1) % 3, 1, (x) => rustig(x) && x.cap > 1, 2);
        [goed] = t.zoek(1, (x) => kleur(x) === 'bruin' && zelfde(x.rijen, [r]) && x.kostTot > 0);
        const elders = rijen.length < 3 ? t.zoek(1, (x) => kleur(x) === 'bruin' && !x.rijen.some((y) => rijen.includes(y)) && x.kostTot > 0) : [];
        t.hand(0, goed, ...elders);
      };
      const kost = (() => { const t = new Tafel(R); zet(t); return precies(goed); })();
      const ruim = plus(kost, [2, 2, 2, 2, 2]);
      let t = werk(R, k, { r, zet, over: ruim });
      assert.deepEqual(t.opties(0, 'extra'), [{ a: 'A', c: goed.i, r }, { a: 'niet' }], 'enkel kaarten die daar kunnen liggen');
      t.kies(0, 'extra', (o) => o.a === 'A').betaal(0, kost).klaar();
      assert.deepEqual(t.ideeen()[0], [2, 2, 2, 2, 2], 'gewone kosten in ideeën');
      assert.deepEqual(t.boeken(0)[(r + 1) % 3], [1], 'gewone kosten in boeken');
      assert.equal(t.s.sp[0].rijen[r][1].c, goed.i);
      assert.equal(t.s.sp[0].blok, 7, 'geen extra blokje');
      t = werk(R, k, { r, zet, over: ruim }).kies(0, 'extra', { a: 'niet' }).klaar();
      assert.deepEqual([t.s.sp[0].rijen[r].length, t.ideeen()[0]], [1, ruim]);
    }
  },

  bonus(R, k) {
    let twee;
    const t = werk(R, k, { zet: (y) => { twee = y.s.bStapel.slice(-2).reverse(); } });
    const had = t.s.sp[0].bonus.slice();
    assert.deepEqual(t.opties(0, 'bonus'), twee);
    t.kies(0, 'bonus', twee[1]).klaar();
    assert.deepEqual(t.s.sp[0].bonus, [...had, twee[1]]);
    assert.ok(t.s.bAf.includes(twee[0]) && !t.s.bAf.includes(twee[1]));
  },

  // Een kaart per speler plus een. De eigenaar kiest eerst en krijgt ook de laatste.
  verdeel(R, k) {
    for (const n of [2, 3, 5]) {
      let top;
      const t = werk(R, k, { n, zet: (y) => { top = y.bovenVul(n + 1); } }).graag(0);
      for (let j = 0; j <= n; j++) t.kies(0, 'trek', 3);
      const kreeg = [];
      for (let p = 0; p < n; p++) {
        const opt = t.opties(p, 'kies1');
        assert.equal(opt.length, n + 1 - p);
        kreeg.push([opt.at(-1)]);
        t.kies(p, 'kies1', opt.at(-1));
      }
      kreeg[0].push(top[0]);
      t.klaar();
      assert.deepEqual(t.handen(), kreeg);
    }
  },

  // --- roze: kaart k ligt bij speler 1, speler 0 geeft de aanleiding ---
  rozeBoek(R, k, trad, zelf) {
    const past = (x) => x.trad === trad || x.trad === 4;
    const kan = (x) => ['geen', 'wit', 'geel', 'bruin'].includes(kleur(x)) && x.cap > 0;
    const r2 = andereRij(k);
    const t = new Tafel(R, 3);
    t.leg(1, k.rijen[0], k);
    t.vul(1, r2, 2, (x) => kan(x) && past(x));
    t.vul(1, r2, 1, (x) => kan(x) && !past(x));
    t.vul(1, r2, 1, (x) => kan(x) && past(x), 'vol');
    t.beurt(0).actie(0, 1);
    const eigen = zelf && past(k) ? [[k.rijen[0], 0]] : [];
    assert.deepEqual(t.opties(1, 'leg').toSorted(), [...eigen, [r2, 0], [r2, 1]].toSorted());
    t.kies(1, 'leg', [r2, 1]).klaar();
    assert.deepEqual(t.boeken(1)[r2].slice(0, 3), [0, 1, 0]);
    // De andere acties maken deze kaart niet wakker.
    t.beurt(0).actie(0, 2).kies(0, 'trek', 3).klaar();
    assert.deepEqual(t.boeken(1)[r2].slice(0, 3), [0, 1, 0]);
  },

  rozeAan(R, k, rij, dan) {
    for (const r of [0, 1, 2]) {
      const t = new Tafel(R, 3);
      t.leg(1, k.rijen[0], k);
      const h = dan === 'citeer' ? t.handVul(1, 2) : [];
      t.stelAan(0, t.zoek(1, (x) => kleur(x) === 'bruin' && x.rijen.includes(r))[0], r);
      if (dan === 'citeer' && r === rij) {
        assert.deepEqual(t.opties(1, 'citeer'), [-1, ...h]);
        t.kies(1, 'citeer', h[1]);
      }
      t.klaar();
      if (dan === 'citeer') assert.deepEqual([t.slot(k).g, t.handen()[1]], r === rij ? [[h[1]], [h[0]]] : [[], h]);
      else assert.deepEqual(t.ideeen(), [LEEG, r === rij ? idee(dan) : LEEG, LEEG]);
    }
  },

  rozeLees(R, k, x) {
    for (const y of [0, 1, 2, 3, 4]) {
      const t = new Tafel(R, 3);
      t.leg(1, k.rijen[0], k);
      t.bib(0, 1, 2, 3, 4).beurt(0).actie(0, 0).kies(0, 'steen', (o) => o.t === y).klaar();
      assert.equal(t.slot(k).b, y === x ? 1 : 0);
      assert.deepEqual(t.ideeen(), [idee(y), LEEG, LEEG], 'het idee komt uit de voorraad, rechtstreeks op de kaart');
    }
  },

  rozeJacht(R, k) {
    const t = new Tafel(R, 3);
    t.leg(1, k.rijen[0], k);
    const r = 1;
    t.vul(0, r, 1, (x) => kleur(x) === 'bruin' && x.kracht.op[0].o === 'gooi', 'vol');
    const x = t.kaart(t.s.sp[0].rijen[r][0].c).kracht.op[0].t;
    t.bib(0, 1, 2, 3).worp(x).beurt(0).actie(0, r).graag(0);
    assert.deepEqual(t.opties(1, 'steen').map((o) => o.t), [0, 1, 2, 3], 'een steen naar keuze');
    t.kies(1, 'steen', (o) => o.t === 3).klaar();
    assert.deepEqual(t.ideeen(), [LEEG, idee(3), LEEG]);
  },

  rozeTrek(R, k) {
    const t = new Tafel(R, 3);
    t.leg(1, k.rijen[0], k);
    const top = t.bovenVul(2);
    t.beurt(0).actie(0, 2).kies(0, 'trek', 3);
    t.kies(1, 'trek', 3).klaar();
    assert.deepEqual(t.handen(), [[top[0]], [top[1]], []]);
    t.beurt(0).actie(0, 1).klaar();
    assert.equal(t.handen()[1].length, 1);
  },

  // --- geel: punten op het einde ---
  geel(R, k, zet, verwacht) {
    const t = new Tafel(R);
    t.leg(0, k.rijen[0], k);
    zet(t, t.s.sp[0]);
    assert.equal(t.eindeSpel()[0].overig, verwacht);
  },
};

// Speelt elke kaart na met de eerste rij van de tabel die bij haar past.
function speelNa(deel, R, sleutel, tabel, wat) {
  const over = new Set(R.kaarten);
  for (const [naam, regel, f] of tabel) {
    const kaarten = R.kaarten.filter((k) => regel.test(sleutel(k)));
    kaarten.forEach((k) => over.delete(k));
    test(`${deel} ${naam} (${kaarten.length})`, () => {
      assert.ok(kaarten.length, 'geen enkele kaart met deze kracht');
      for (const k of kaarten) {
        try { f(k, sleutel(k).match(regel)); } catch (fout) { fout.message = `${k.naam}: ${fout.message}`; throw fout; }
      }
    });
  }
  test(`${deel} elke ${wat} is precies een keer nagespeeld`, () => {
    assert.deepEqual([...over].map((k) => `${k.naam}: ${sleutel(k)}`), []);
    for (const k of R.kaarten) assert.equal(tabel.filter(([, regel]) => regel.test(sleutel(k))).length, 1, k.naam);
    assert.equal(R.kaarten.length, 170);
  });
}

// ---------------------------------------------------------------------------
// Deel 2: alle vogels van het basisspel

const V = { invertebrate: 0, seed: 1, fish: 2, fruit: 3, rodent: 4 };
const NEST = { cavity: 0, ground: 1, platform: 2, bowl: 3 };
const HAB = { forest: 0, grassland: 1, wetland: 2 };
const nest = (n) => (k) => k.trad === NEST[n] || k.trad === 4;
const C = String.raw`\[card\]`;
const E = String.raw`\[egg\]`;
const re = (s) => new RegExp(`^${s}$`);

speelNa('vogel:', W, (k) => `${k.rij.Color} ${k.rij['Power text']}`.trim(), [
  ['geen kracht', re(''), (k) => P.geen(W, k)],
  // bruin
  ['iedereen trekt 1 kaart van de stapel', re(`Brown All players draw 1 ${C} from the deck\\.`), (k) => P.allenTrekken(W, k)],
  ['iedereen krijgt 1 voedsel', /^Brown All players gain 1 \[(\w+)\] from the supply\.$/, (k, m) => P.allenIdee(W, k, V[m[1]])],
  ['iedereen legt 1 ei, de eigenaar 2', re(`Brown All players lay 1 ${E} on any 1 \\[(\\w+)\\] bird\\. You may lay 1 ${E} on 1 additional \\[\\1\\] bird\\.`), (k, m) => P.allenBoek(W, k, NEST[m[1]])],
  ['ei van een andere vogel voor voedsel', re(`Brown Discard 1 ${E} from any of your other birds to gain (\\d) \\[wild\\] from the supply\\.`), (k, m) => P.boekWeg(W, k, { ander: true, ideeen: +m[1] })],
  ['ei voor 2 kaarten', re(`Brown Discard 1 ${E} to draw 2 ${C}\\.`), (k) => P.boekWeg(W, k, { ander: false, kaarten: 2 })],
  ['voedsel voor 2 kaarten onder deze vogel', re(`Brown Discard (?:1 |a )?\\[(\\w+)\\] to tuck 2 ${C} from the deck behind this bird\\.`), (k, m) => P.ideeWeg(W, k, V[m[1]], { stapel: 2 })],
  ['voedsel ruilen', re('Brown Trade 1 \\[wild\\] for any other \\[wild\\] from the supply\\.'), (k) => P.ideeWeg(W, k, '*', { ruil: true })],
  ['1 kaart trekken', re(`Brown Draw 1 ${C}\\.`), (k) => P.trek(W, k, 1)],
  ['trekken en op het einde van de beurt 1 afleggen', re(`Brown Draw (\\d) ${C}\\. If you do, discard 1 ${C} from your hand at the end of your turn\\.`), (k, m) => P.trek(W, k, +m[1], 1)],
  ['iedereen neemt een steen, de eigenaar kiest wie begint', re('Brown Each player gains 1 \\[die\\] from the birdfeeder, starting with the player of your choice\\.'), (k) => P.elkBib(W, k)],
  ['1 voedsel uit de voorraad', /^Brown Gain 1 \[(\w+)\] from the supply\.$/, (k, m) => P.voorraad(W, k, V[m[1]])],
  ['1 voedsel van bepaalde soorten uit het voederhuis', /^Brown Gain 1 \[(\w+)\](?: or \[(\w+)\])? from the birdfeeder, if there is one\.$/, (k, m) => P.bib(W, k, [m[1], m[2]].filter(Boolean).map((x) => V[x]))],
  ['1 zaad uit het voederhuis, bewaren mag', re('Brown Gain 1 \\[seed\\] from the birdfeeder \\(if available\\)\\. You may cache it on this card\\.'), (k) => P.bib(W, k, [V.seed], true)],
  ['1 zaad uit de voorraad op deze kaart', re('Brown Gain 1 \\[seed\\] from the supply and cache it on this card\\.'), (k) => P.bewaar(W, k, V.seed)],
  ['verhuizen als hij helemaal rechts ligt', re('Brown If this bird is to the right of all other birds in its habitat, move it to another habitat\\.'), (k) => P.verplaats(W, k)],
  ['1 ei op eender welke vogel', re(`Brown Lay 1 ${E} on any bird\\.`), (k) => P.boekKeuze(W, k)],
  ['1 ei op deze vogel', re(`Brown Lay 1 ${E} on this bird\\.`), (k) => P.boekHier(W, k)],
  ['jagen op spanwijdte', re(`Brown Look at a ${C} from the deck\\. If <(\\d+)cm, tuck it (?:behind|under) this bird\\. If not, discard it\\.`), (k, m) => P.jaag(W, k, (x) => x < +m[1], +m[1])],
  ['minste vogels in het bos: een steen', re('Brown Player\\(s\\) with fewest \\[forest\\] birds gain 1 \\[die\\] from birdfeeder\\.'), (k) => P.minste(W, k, HAB.forest, 'bib')],
  ['minste vogels in het moeras: een kaart', re(`Brown Player\\(s\\) with the fewest \\[wetland\\] birds: draw 1 ${C}\\.`), (k) => P.minste(W, k, HAB.wetland, 'trek')],
  ['een jachtkracht in deze habitat herhalen', re('Brown Repeat 1 \\[predator\\] power in this habitat\\.'), (k) => P.herhaal(W, k, true)],
  ['een bruine kracht in deze habitat herhalen', re('Brown Repeat a brown power on one other bird in this habitat\\.'), (k) => P.herhaal(W, k, false)],
  ['stenen buiten het voederhuis gooien', /^Brown Roll all dice not in birdfeeder\. If any are \[(\w+)\], gain 1 \[\1\] and cache it on this card\.$/, (k, m) => P.gooi(W, k, V[m[1]])],
  ['kaart uit de hand citeren, dan 1 ei', re(`Brown Tuck a ${C} from your hand behind this bird\\. If you do, also lay 1 ${E} on this bird\\.`), (k) => P.citeerHand(W, k, { boek: 1 })],
  ['kaart uit de hand citeren, dan 1 kaart', re(`Brown Tuck a ${C} from your hand behind this bird\\. If you do, draw 1 ${C}\\.`), (k) => P.citeerHand(W, k, { trek: 1 })],
  ['kaart uit de hand citeren, dan 1 voedsel', re(`Brown Tuck a ${C} from your hand behind this bird\\. If you do, gain 1 \\[(\\w+)\\](?: or 1 \\[(\\w+)\\])? from the supply\\.`), (k, m) => P.citeerHand(W, k, { idee: [m[1], m[2]].filter(Boolean).map((x) => V[x]) })],
  // roze
  ['roze: iemand speelt een vogel, dan voedsel', /^Pink When another player plays an? \[(\w+)\] bird, gain 1 \[(\w+)\] from the supply\.$/, (k, m) => P.rozeAan(W, k, HAB[m[1]], V[m[2]])],
  ['roze: iemand speelt een vogel, dan citeren', re(`Pink When another player plays an? \\[(\\w+)\\] bird, tuck 1 ${C} from your hand behind this bird\\.`), (k, m) => P.rozeAan(W, k, HAB[m[1]], 'citeer')],
  ['roze: iemand neemt een knaagdier bij voedsel nemen', /^Pink When another player takes the "gain food" action, if they gain any number of \[(\w+)\], also gain 1 \[\1\] from the supply and cache it on this card\.$/, (k, m) => P.rozeLees(W, k, V[m[1]])],
  ['roze: iemand legt eieren, dan 1 ei op een andere vogel', re(`Pink When another player takes the "lay eggs" action, this bird lays 1 ${E} on another bird with an? \\[(\\w+)\\] nest\\.`), (k, m) => P.rozeBoek(W, k, NEST[m[1]], false)],
  ['roze: iemands jacht lukt, dan een steen', re("Pink When another player's predator succeeds, gain 1 \\[die\\] from the birdfeeder\\."), (k) => P.rozeJacht(W, k)],
  // wit
  ['wit: 2 kaarten trekken', re(`White Draw 2 ${C}\\.`), (k) => P.trek(W, k, 2)],
  ['wit: 2 bonuskaarten trekken, 1 houden', re('White Draw 2 new bonus cards and keep 1\\.'), (k) => P.bonus(W, k)],
  ['wit: kaarten verdelen', re(`White Draw ${C} equal to the number of players \\+1\\. .* You keep the extra card\\.`), (k) => P.verdeel(W, k)],
  ['wit: 3 voedsel uit de voorraad', /^White Gain 3 \[(\w+)\] from the supply\.$/, (k, m) => P.voorraad(W, k, V[m[1]], 3)],
  ['wit: alles van een soort uit het voederhuis', /^White Gain all \[(\w+)\] that are in the birdfeeder\.$/, (k, m) => P.alleUitBib(W, k, V[m[1]])],
  ['wit: 1 ei op elke vogel met dat nest', re(`White Lay 1 ${E} on each of your birds with an? \\[(\\w+)\\] nest\\.`), (k, m) => P.boekElk(W, k, nest(m[1]))],
  ['wit: tweede vogel in die habitat', /^White Play a second bird in your \[(\w+)\](?: or \[(\w+)\])?\. Pay its normal cost\.$/, (k, m) => P.speel(W, k, [m[1], m[2]].filter(Boolean).map((x) => HAB[x]))],
], 'vogel');

test('vogel: de roofvogels en de zwermvogels zijn precies de kaarten met die kracht', () => {
  for (const k of W.kaarten) {
    const o = k.kracht ? k.kracht.op[0] : {};
    assert.equal(!!k.roof, o.o === 'jaag' || o.o === 'gooi', k.naam);
    assert.equal(!!k.zwerm, o.o === 'citeerHand' || !!(o.dan && o.dan[0].o === 'citeerStapel'), k.naam);
  }
});

// ---------------------------------------------------------------------------
// Deel 3: alle denkers van De Academie

const T = (c) => 'WOILM'.indexOf(c);
const TR = (c) => 'CEDNX'.indexOf(c);
const RIJ = (c) => 'LSP'.indexOf(c);
const trad = (c) => (k) => k.trad === TR(c) || k.trad === 4;
const wit = (k) => kleur(k) === 'wit';

speelNa('denker:', A, (k) => k.code, [
  // bruin
  ['idee uit de voorraad', /^\+([WOILM])$/, (k, m) => P.voorraad(A, k, T(m[1]))],
  ['idee van bepaalde soorten uit de Bibliotheek', /^bib ([WOILM])(?:\/([WOILM]))?$/, (k, m) => P.bib(A, k, [m[1], m[2]].filter(Boolean).map(T))],
  ['idee uit de Bibliotheek, bewaren mag', /^bib ([WOILM]) bewaar$/, (k, m) => P.bib(A, k, [T(m[1])], true)],
  ['idee uit de voorraad op deze kaart', /^bewaar ([WOILM])$/, (k, m) => P.bewaar(A, k, T(m[1]))],
  ['alle stenen hergooien en 1 idee pakken', /^hergooi$/, (k) => P.hergooi(A, k)],
  ['open kaarten vervangen en 1 trekken', /^(?:wit )?ververs\+trek$/, (k) => P.ververs(A, k)],
  ['1 kaart trekken', /^trek 1$/, (k) => P.trek(A, k, 1)],
  ['2 kaarten trekken, op het einde 1 afleggen', /^trek 2 weg 1$/, (k) => P.trek(A, k, 2, 1)],
  ['boek op deze denker', /^boek hier$/, (k) => P.boekHier(A, k)],
  ['boek op een denker naar keuze', /^boek \*$/, (k) => P.boekKeuze(A, k)],
  ['citeren, dan 1 boek', /^citeer>boek$/, (k) => P.citeerHand(A, k, { boek: 1 })],
  ['citeren, dan 1 kaart', /^citeer>trek$/, (k) => P.citeerHand(A, k, { trek: 1 })],
  ['citeren, dan 1 idee', /^citeer>([WOILM])(?:\/([WOILM]))?$/, (k, m) => P.citeerHand(A, k, { idee: [m[1], m[2]].filter(Boolean).map(T) })],
  ['boek van een andere denker voor ideeën', /^boek>ideeen (\d)$/, (k, m) => P.boekWeg(A, k, { ander: true, ideeen: +m[1] })],
  ['boek voor kaarten', /^boek>trek (\d)$/, (k, m) => P.boekWeg(A, k, { ander: false, kaarten: +m[1] })],
  ['boek voor boeken', /^boek>boeken (\d)$/, (k, m) => P.boekWeg(A, k, { ander: false, boeken: +m[1] })],
  ['idee voor kaarten van de stapel onder deze denker', /^([WOILM])>stapel (\d)$/, (k, m) => P.ideeWeg(A, k, T(m[1]), { stapel: +m[2] })],
  ['idee voor kaarten', /^\*>trek (\d)$/, (k, m) => P.ideeWeg(A, k, '*', { kaarten: +m[1] })],
  ['idee ruilen', /^\*>\*$/, (k) => P.ideeWeg(A, k, '*', { ruil: true })],
  ['navolging: later geboren', /^navolging$/, (k) => P.jaag(A, k, (m) => m > k.geboren, k.geboren)],
  ['kritiek: vroeger geboren', /^kritiek$/, (k) => P.jaag(A, k, (m) => m < k.geboren, k.geboren)],
  ['onderzoek: stenen gooien', /^onderzoek ([WOILM])$/, (k, m) => P.gooi(A, k, T(m[1]))],
  ['verplaatsen', /^verplaats$/, (k) => P.verplaats(A, k)],
  ['herhalen', /^herhaal$/, (k) => P.herhaal(A, k, false)],
  ['iedereen trekt 1 kaart', /^allen trek$/, (k) => P.allenTrekken(A, k)],
  ['iedereen krijgt 1 idee', /^allen \+([WOILM])$/, (k, m) => P.allenIdee(A, k, T(m[1]))],
  ['iedereen legt 1 boek, de eigenaar 2', /^allen boek ([CEDN])$/, (k, m) => P.allenBoek(A, k, TR(m[1]))],
  ['iedereen pakt een steen, de eigenaar kiest wie begint', /^elkbib$/, (k) => P.elkBib(A, k)],
  ['minste denkers in een rij', /^minste ([LSP]) (bib|trek|boek)$/, (k, m) => P.minste(A, k, RIJ(m[1]), m[2])],
  // wit
  ['wit: 3 ideeën uit de voorraad', /^wit \+3 ([WOILM])$/, (k, m) => P.voorraad(A, k, T(m[1]), 3)],
  ['wit: alles van een soort uit de Bibliotheek', /^wit alle ([WOILM])$/, (k, m) => P.alleUitBib(A, k, T(m[1]))],
  ['wit: 2 kaarten trekken', /^wit trek 2$/, (k) => P.trek(A, k, 2)],
  ['wit: 2 levenswerken trekken, 1 houden', /^wit levenswerk$/, (k) => P.bonus(A, k)],
  ['wit: boek op elke denker van een traditie', /^wit boekelk ([CEDN])$/, (k, m) => P.boekElk(A, k, trad(m[1]))],
  ['wit: kaarten verdelen', /^wit verdeel$/, (k) => P.verdeel(A, k)],
  ['wit: nog iemand aanstellen', /^wit extra ([LSP*])$/, (k, m) => P.speel(A, k, m[1] === '*' ? [0, 1, 2] : [RIJ(m[1])])],
  ['wit: boek op elke denker in Schrijven', /^wit boekelk rij$/, (k) => {
    const t = werk(A, k, { zet: (y) => { y.vul(0, 0, 1, (x) => rustig(x) && x.cap > 0); y.leg(0, 1, 'Iris Murdoch', { e: 1 }); y.leg(1, 1, 'Antonio Gramsci'); } }).klaar();
    assert.deepEqual([t.boeken(0), t.boeken(1)], [[[0], [1, 1], []], [[], [0], []]]);
  }],
  // roze
  ['roze: iemand kiest Schrijven, dan 1 boek', /^roze S boek ([CEDN])$/, (k, m) => P.rozeBoek(A, k, TR(m[1]), true)],
  ['roze: iemand kiest Spreken, dan 1 kaart', /^roze P trek$/, (k) => P.rozeTrek(A, k)],
  ['roze: iemand stelt aan in een rij, dan 1 idee', /^roze A([012]) \+([WOILM])$/, (k, m) => P.rozeAan(A, k, +m[1], T(m[2]))],
  ['roze: iemand pakt dat idee bij Lezen', /^roze L([WOILM]) bewaar \1$/, (k, m) => P.rozeLees(A, k, T(m[1]))],
  ['roze: iemands onderzoek, kritiek of navolging lukt', /^roze jaag bib$/, (k) => P.rozeJacht(A, k)],
  // groenblauw
  ['groenblauw: boek op deze denker', /^blauw boek hier$/, (k) => P.boekHier(A, k)],
  ['groenblauw: idee naar keuze', /^blauw \+\*$/, (k) => P.voorraadKeuze(A, k)],
  ['groenblauw: idee uit de voorraad', /^blauw \+([WOILM])$/, (k, m) => P.voorraad(A, k, T(m[1]))],
  ['groenblauw: 1 kaart trekken', /^blauw trek 1$/, (k) => P.trek(A, k, 1)],
  ['groenblauw: idee op deze denker', /^blauw bewaar ([WOILM])$/, (k, m) => P.bewaar(A, k, T(m[1]))],
  // geel
  ['geel: 1 punt per denker in een rij', /^geel rij ([LSP])$/, (k, m) => P.geel(A, k, (t) => { t.vul(0, RIJ(m[1]), 3, wit); t.vul(0, (RIJ(m[1]) + 1) % 3, 2, wit); }, 4)],
  ['geel: 1 punt per kaart in de hand, met maximum', /^geel hand (\d)$/, (k, m) => { P.geel(A, k, (t) => t.handVul(0, 3), 3); P.geel(A, k, (t) => t.handVul(0, 9), +m[1]); }],
  ['geel: 1 punt per idee, met maximum', /^geel idee (\d)$/, (k, m) => { P.geel(A, k, (t, q) => { q.idee = [1, 0, 2, 0, 0]; }, 3); P.geel(A, k, (t, q) => { q.idee = [3, 3, 0, 0, 1]; }, +m[1]); }],
  ['geel: punten per denker in je kortste rij', /^geel kortste (\d)$/, (k, m) => {
    P.geel(A, k, (t) => { for (const r of [0, 1, 2]) t.vul(0, r, r === k.rijen[0] ? 1 : 2, wit); }, 2 * +m[1]);
    P.geel(A, k, (t) => t.vul(0, 1, 3, wit), 0);
  }],
  ['geel: 1 punt per zoveel citaten, met maximum', /^geel citaten (\d) (\d)$/, (k, m) => {
    const citeer = (n) => (t, q) => { const r = k.rijen[0]; t.vul(0, r, 1, wit); q.rijen[r][0].g = t.zoek(1, () => true).map((x) => t.pak(x)); q.rijen[r][1].g = t.zoek(n - 1, () => true).map((x) => t.pak(x)); };
    P.geel(A, k, citeer(+m[1] * 3 + 1), 3);
    P.geel(A, k, citeer(+m[1] * (+m[2] + 2)), +m[2]);
  }],
  ['geel: 1 punt extra per boek op deze denker', /^geel boekenhier$/, (k) => P.geel(A, k, (t) => { t.slot(k).e = 2; t.vul(0, 2, 1, (x) => wit(x) && x.cap > 1, 2); }, 2)],
  ['geel: 1 punt per zoveel boeken', /^geel boeken (\d)$/, (k, m) => P.geel(A, k, (t) => { t.vul(0, 1, 2, (x) => wit(x) && x.cap > 2, 3); t.slot(k).e = 1; }, Math.floor(7 / +m[1]))],
  ['geel: 1 punt per traditie, joker telt als ontbrekende', /^geel tradities$/, (k) => {
    P.geel(A, k, (t) => t.vul(0, 1, 2, (x) => wit(x) && x.trad === TR('N')), 2);
    P.geel(A, k, (t) => { t.vul(0, 1, 1, (x) => wit(x) && x.trad === TR('N')); t.vul(0, 1, 1, (x) => wit(x) && x.trad === TR('X')); }, 3);
    P.geel(A, k, (t) => { for (const c of 'CEN') t.vul(0, 0, 1, (x) => (wit(x) || kleur(x) === 'bruin') && x.trad === TR(c)); t.vul(0, 1, 1, (x) => wit(x) && x.trad === TR('X')); }, 4);
  }],
], 'denker');

// ---------------------------------------------------------------------------
// Deel 4: rulings waar een eerste versie van de motor van afweek.

test('ruling: het extra ei bij "All players lay" moet op een andere vogel', () => {
  // Ruling bij Lazuli Bunting, Pileated Woodpecker en Western Meadowlark: "they must be laid on different birds".
  const t = new Tafel(W);
  t.leg(0, 0, 'Pileated Woodpecker', { e: 2 });
  t.leg(0, 1, 'Eastern Bluebird');
  t.bruin(0, 0).kies(0, 'wil', 1).klaar();
  assert.equal(t.slot('Eastern Bluebird').e, 1, 'maar een geschikte vogel met plaats, dus maar 1 ei');
});

test('ruling: roze krachten komen na de opbrengst van de actie, voor de bruine krachten', () => {
  // Ruling bij alle roze vogels: "resolved after the player collects the resources ... but before any brown powers".
  const t = new Tafel(W);
  t.leg(0, 1, 'California Quail', { e: 4 });
  t.leg(1, 1, 'Brown-Headed Cowbird');
  t.leg(1, 1, 'American Goldfinch');
  t.beurt(0).actie(0, 1).klaar();
  assert.deepEqual(t.krachten().map((e) => e.kl), ['roze', 'bruin']);
});

test('ruling: Loggerhead Shrike kijkt enkel naar het voedsel van de actie, niet van de bruine krachten', () => {
  const t = new Tafel(W);
  t.leg(0, 0, 'American Crow');
  t.leg(0, 1, 'Wild Turkey', { e: 1 });
  t.leg(1, 1, 'Loggerhead Shrike');
  t.bib(0, 1, 1, 2, 3).beurt(0).actie(0, 0).kies(0, 'steen', (o) => o.t === V.fish);
  t.kies(0, 'kostBoek', [1, 0]).kies(0, 'soort', V.rodent).klaar();
  assert.equal(t.slot('Loggerhead Shrike').b, 0);
});

test('ruling: House Wren speelt de tweede vogel in de habitat waar hij zelf ligt', () => {
  // Ruling: "the additional bird must be played in the same habitat as this bird".
  const t = new Tafel(W);
  t.hand(0, "Baird's Sparrow"); // leeft enkel in het grasland
  t.stelAan(0, 'House Wren', HAB.forest, [2, 2, 0, 0, 0]).klaar();
});

test('ruling: bij Hermit Thrush kiest de eigenaar wie begint als er een gelijke stand is', () => {
  // Kaartnota: "they all use this power. You choose who goes first, and players proceed in turn order."
  const t = new Tafel(W, 3);
  t.leg(0, 0, 'Hermit Thrush');
  t.vul(1, 0, 1);
  t.vul(2, 0, 1);
  t.bib(0, 1, 2, 3, 4).bruin(0, 0);
  assert.deepEqual(t.opties(0, 'begin'), [-1, 0, 1, 2]);
  t.kies(0, 'begin', 2).kies(2, 'steen', (o) => o.t === 0).kies(0, 'steen', (o) => o.t === 1).kies(1, 'steen', (o) => o.t === 2).klaar();
});

test('ruling: Green Heron ruilt niet voor dezelfde soort', () => {
  // Kaart: "for any other". Ruling: "You may not ... trade a food token for a food token of the same type."
  const t = new Tafel(W);
  t.leg(0, 2, 'Green Heron');
  t.s.sp[0].idee = idee(V.fish);
  t.bruin(0, 2).kies(0, 'kostIdee', V.fish);
  assert.deepEqual(t.opties(0, 'soort'), [0, 1, 3, 4]);
});

test('ruling: een roze kracht die je weigert, is nog niet gebruikt', () => {
  // Ruling: je mag elke roze kracht een keer gebruiken tussen twee eigen beurten. Weigeren is niet gebruiken.
  const t = new Tafel(W, 3);
  t.leg(2, 1, 'Horned Lark');
  t.handVul(2, 1);
  t.stelAan(0, 'Mourning Dove', 1).kies(2, 'citeer', -1).klaar(1);
  t.stelAan(1, 'Dickcissel', 1);
  t.opties(2, 'citeer');
});

test('ruling: American Oystercatcher is niet verplicht', () => {
  // Alle krachten zijn vrijwillig, en deze geeft elke tegenstander een kaart.
  const t = new Tafel(W, 5);
  t.stelAan(0, 'American Oystercatcher', 2);
  assert.notEqual(t.s.dec.k, 'kies1');
});

test('ruling: jagen is niet verplicht als een tegenstander er iets aan verdient', () => {
  const t = new Tafel(W);
  t.leg(0, 1, 'Red-Tailed Hawk', { e: 2 });
  t.leg(1, 0, 'Black Vulture');
  t.boven('Chimney Swift');
  t.bib(0, 1, 2, 3, 4).bruin(0, 1);
  assert.equal(t.s.dec.p, 0, 'eerst beslist de eigenaar van de roofvogel');
});

test('ruling: American Oystercatcher mag ook open kaarten nemen', () => {
  // Ruling: "you may take the drawn cards from the deck and/or from the bird tray, despite this bird's entry in the Appendix".
  const t = new Tafel(W);
  const open = t.s.open.slice();
  t.stelAan(0, 'American Oystercatcher', 2).graag(0);
  assert.equal(t.s.dec.k, 'trek');
  assert.ok(open.length === 3 && t.opties(0, 'trek').includes(0));
});

test('ruling: wie niets kan trekken, hoeft op het einde van de beurt niets af te leggen', () => {
  // Kaart: "Draw 1 card. If you do, discard 1 card ...". Alle kaarten zitten hier in de handen.
  const t = new Tafel(W);
  t.leg(0, 2, 'Black Tern');
  t.handVul(0, 1);
  const rest = [...t.s.stapel, ...t.s.af, ...t.s.open];
  t.s.stapel = [];
  t.s.af = [];
  t.s.open = [-1, -1, -1];
  t.s.sp[1].hand = rest;
  t.bruin(0, 2).klaar();
  assert.equal(t.handen()[0].length, 1);
});
