// Het basisspel van Wingspan als regelset voor de motor. Enkel bedoeld als ijkpunt in de simulaties.
// De kaartgegevens komen uit wingspan_data.csv (stond al in deze map van het project).
// De krachtteksten worden hier omgezet naar de bouwstenen van de motor.
import fs from 'node:fs';
import { maakSet } from '../../src/engine/motor.js';

const CSV = new URL('../../../wingspan_data.csv', import.meta.url);

export function leesCsv(tekst) {
  const rijen = [];
  let rij = [];
  let veld = '';
  let q = false;
  for (let i = 0; i < tekst.length; i++) {
    const c = tekst[i];
    if (q) {
      if (c === '"') { if (tekst[i + 1] === '"') { veld += '"'; i++; } else q = false; } else veld += c;
    } else if (c === '"') q = true;
    else if (c === ',') { rij.push(veld); veld = ''; } else if (c === '\n') { rij.push(veld); rijen.push(rij); rij = []; veld = ''; } else if (c !== '\r') veld += c;
  }
  if (veld || rij.length) { rij.push(veld); rijen.push(rij); }
  const kop = rijen.shift();
  return rijen.filter((r) => r.length === kop.length).map((r) => Object.fromEntries(kop.map((k, i) => [k, r[i]])));
}

const V = { invertebrate: 0, seed: 1, fish: 2, fruit: 3, rodent: 4 };
const NEST = { cavity: 0, ground: 1, platform: 2, bowl: 3, wild: 4, none: -1, '': -1 };
const HAB = { forest: 0, grassland: 1, wetland: 2 };
const getal = (x) => (x === '' || x === undefined ? 0 : Number(x));

// Tekst -> bouwstenen. Elke tekst uit de basisset moet hier herkend worden, anders stopt de simulatie.
export function vertaal(kleur, tekst) {
  if (!tekst) return null;
  const t = tekst.replace(/\s+/g, ' ').trim();
  const kl = { Brown: 'bruin', White: 'wit', Pink: 'roze' }[kleur];
  const maak = (...op) => ({ kl, op });
  let m;
  const soorten = (x) => [...x.matchAll(/\[(invertebrate|seed|fish|fruit|rodent)\]/g)].map((y) => V[y[1]]);
  const een = (a) => (a.length === 1 ? a[0] : a);

  if (kl === 'roze') {
    if (/predator succeeds, gain 1 \[die\]/.test(t)) return { kl, bij: 'jaag', op: [{ o: 'idee', uit: 'bib', t: '*', n: 1 }] };
    if ((m = t.match(/"lay eggs" action, this bird lays 1 \[egg\] on another bird with an? \[(\w+)\] nest/))) return { kl, bij: 'S', op: [{ o: 'boek', op: '*', trad: NEST[m[1]], ander: 1 }] };
    if ((m = t.match(/plays an? \[(\w+)\] bird, gain 1 \[(\w+)\] from the supply/))) return { kl, bij: `A${HAB[m[1]]}`, op: [{ o: 'idee', uit: 'voorraad', t: V[m[2]] }] };
    if ((m = t.match(/plays an? \[(\w+)\] bird, tuck 1 \[card\] from your hand/))) return { kl, bij: `A${HAB[m[1]]}`, op: [{ o: 'citeerHand', dan: [] }] };
    if ((m = t.match(/"gain food" action, if they gain any number of \[(\w+)\], also gain 1 \[\w+\] from the supply and cache/))) return { kl, bij: `L${V[m[1]]}`, op: [{ o: 'bewaar', t: V[m[1]] }] };
  }
  if (kl === 'wit') {
    if (/^Draw 2 new bonus cards and keep 1/.test(t)) return maak({ o: 'bonus' });
    if ((m = t.match(/^Play a second bird in your (.*?)\. Pay its normal cost/))) { const rij = [...m[1].matchAll(/\[(\w+)\]/g)].map((x) => HAB[x[1]]); return maak({ o: 'speel', rij: rij.length > 1 ? 'hier' : rij }); }
    if ((m = t.match(/^Draw 2 \[card\]\.$/))) return maak({ o: 'trek', n: 2 });
    if ((m = t.match(/^Gain 3 \[(\w+)\] from the supply/))) return maak({ o: 'idee', uit: 'voorraad', t: V[m[1]], n: 3 });
    if (/equal to the number of players \+1/.test(t)) return maak({ o: 'verdeel' });
    if ((m = t.match(/^Lay 1 \[egg\] on each of your birds with an? \[(\w+)\] nest/))) return maak({ o: 'boekElk', trad: NEST[m[1]] });
    if ((m = t.match(/^Gain all \[(\w+)\] that are in the birdfeeder/))) return maak({ o: 'idee', uit: 'bib', t: V[m[1]], alle: 1 });
  }
  if (kl === 'bruin') {
    if (/^Tuck a \[card\] from your hand behind this bird\. If you do, draw 1 \[card\]/.test(t)) return maak({ o: 'citeerHand', dan: [{ o: 'trek', n: 1 }] });
    if (/^Tuck a \[card\] from your hand behind this bird\. If you do, also lay 1 \[egg\] on this bird/.test(t)) return maak({ o: 'citeerHand', dan: [{ o: 'boek', op: 'hier' }] });
    if (/^Tuck a \[card\] from your hand behind this bird\. If you do, gain/.test(t)) return maak({ o: 'citeerHand', dan: [{ o: 'idee', uit: 'voorraad', t: een(soorten(t)) }] });
    if (/right of all other birds in its habitat, move it/.test(t)) return maak({ o: 'verplaats' });
    if (/^Gain 1 .* from the birdfeeder/.test(t)) return maak({ o: 'idee', uit: 'bib', t: een(soorten(t)), bewaar: /may cache it/.test(t) ? 1 : 0 });
    if ((m = t.match(/^Roll all dice not in birdfeeder\. If any are \[(\w+)\]/))) return maak({ o: 'gooi', t: V[m[1]] });
    if ((m = t.match(/^Look at a \[card\] from the deck\. If <(\d+)cm/))) return maak({ o: 'jaag', lt: Number(m[1]) });
    if ((m = t.match(/^Gain 1 \[(\w+)\] from the supply and cache it/))) return maak({ o: 'bewaar', t: V[m[1]] });
    if (/^Lay 1 \[egg\] on any bird/.test(t)) return maak({ o: 'boek', op: '*' });
    if (/^Lay 1 \[egg\] on this bird/.test(t)) return maak({ o: 'boek', op: 'hier' });
    if ((m = t.match(/^Draw (\d) \[card\]\. If you do, discard 1 \[card\] from your hand at the end/))) return maak({ o: 'trek', n: Number(m[1]), weg: 1 });
    if (/^Draw 1 \[card\]\.$/.test(t)) return maak({ o: 'trek', n: 1 });
    if (/^All players draw 1 \[card\] from the deck/.test(t)) return maak({ o: 'allen', doe: [{ o: 'trek', n: 1, stapel: 1 }] });
    if ((m = t.match(/^All players gain 1 \[(\w+)\] from the supply/))) return maak({ o: 'allen', doe: [{ o: 'idee', uit: 'voorraad', t: V[m[1]] }] });
    if ((m = t.match(/^All players lay 1 \[egg\] on any 1 \[(\w+)\] bird/))) return maak({ o: 'allen', doe: [{ o: 'boek', op: '*', trad: NEST[m[1]] }], extra: [{ o: 'boek', op: '*', trad: NEST[m[1]] }] });
    if ((m = t.match(/^Discard 1 \[egg\] from any of your other birds to gain (\d) \[wild\]/))) return maak({ o: 'ruilBoek', ander: 1, dan: [{ o: 'idee', uit: 'voorraad', t: '*', n: Number(m[1]) }] });
    if (/^Discard 1 \[egg\] to draw 2 \[card\]/.test(t)) return maak({ o: 'ruilBoek', dan: [{ o: 'trek', n: 2 }] });
    if ((m = t.match(/^Discard (?:1 |a )?\[(\w+)\] to tuck 2 \[card\] from the deck/))) return maak({ o: 'ruilIdee', t: V[m[1]], dan: [{ o: 'citeerStapel', n: 2 }] });
    if (/fewest \[wetland\] birds: draw 1 \[card\]/.test(t)) return maak({ o: 'minste', rij: 2, doe: [{ o: 'trek', n: 1 }] });
    if (/fewest \[forest\] birds gain 1 \[die\]/.test(t)) return maak({ o: 'minste', rij: 0, doe: [{ o: 'idee', uit: 'bib', t: '*' }] });
    if (/^Each player gains 1 \[die\] from the birdfeeder/.test(t)) return maak({ o: 'elkBib' });
    if ((m = t.match(/^Gain 1 \[(\w+)\] from the supply\.$/))) return maak({ o: 'idee', uit: 'voorraad', t: V[m[1]] });
    if (/^Repeat a brown power/.test(t)) return maak({ o: 'herhaal', wat: 'bruin' });
    if (/^Repeat 1 \[predator\] power/.test(t)) return maak({ o: 'herhaal', wat: 'jaag' });
    if (/^Trade 1 \[wild\] for any other/.test(t)) return maak({ o: 'ruilIdee', t: '*', dan: [{ o: 'idee', uit: 'voorraad', t: '*' }] });
  }
  throw new Error(`Kracht niet herkend: ${kleur} | ${tekst}`);
}

const X = (r, k) => r[k] === 'X' || r[k] === 'x';
const VOEDSEL = ['Invertebrate', 'Seed', 'Fish', 'Fruit', 'Rodent'];

export function maakWingspan() {
  const rijen = leesCsv(fs.readFileSync(CSV, 'utf8')).filter((r) => r.Expansion === 'originalcore');
  const kaarten = rijen.map((r) => {
    const kost = VOEDSEL.map((v) => getal(r[v]));
    return {
      id: Number(r.id), naam: r['Common name'], vp: getal(r['Victory points']), cap: getal(r['Egg capacity']),
      trad: NEST[(r['Nest type'] || '').trim().toLowerCase()], maat: r.Wingspan === '*' ? 0 : getal(r.Wingspan),
      rijen: [X(r, 'Forest') && 0, X(r, 'Grassland') && 1, X(r, 'Wetland') && 2].filter((v) => v !== false),
      kost, wild: getal(r['Wild (food)']), of: X(r, '/ (food cost)'),
      kracht: vertaal(r.Color, r['Power text']), roof: X(r, 'Predator'), zwerm: X(r, 'Flocking'), rij: r,
    };
  });
  const vlag = (k) => (c) => X(c.rij, k);
  const nest = (n) => (c) => c.trad === n || c.trad === 4;
  const enkel = (h) => (c) => c.rijen.length === 1 && c.rijen[0] === h;
  const bonussen = [
    { naam: 'Anatomist', kaart: vlag('Anatomist'), trap: [[2, 3], [4, 7]] },
    { naam: 'Backyard Birder', kaart: (c) => c.vp < 4, trap: [[5, 3], [7, 6]] },
    { naam: 'Bird Counter', kaart: (c) => c.zwerm, per: 2 },
    { naam: 'Bird Feeder', kaart: (c) => c.kost[1] > 0, trap: [[5, 3], [8, 7]] },
    { naam: 'Breeding Manager', per: 1, tel: (q) => q.rijen.flat().filter((x) => x.e >= 4).length },
    { naam: 'Cartographer', kaart: vlag('Cartographer'), trap: [[2, 3], [4, 7]] },
    { naam: 'Ecologist', per: 2, tel: (q) => Math.min(...q.rijen.map((x) => x.length)) },
    { naam: 'Enclosure Builder', kaart: nest(1), trap: [[4, 4], [6, 7]] },
    { naam: 'Falconer', kaart: (c) => c.roof, per: 2 },
    { naam: 'Fishery Manager', kaart: (c) => c.kost[2] > 0, trap: [[2, 3], [4, 8]] },
    { naam: 'Food Web Expert', kaart: (c) => c.kost[0] > 0 && !c.kost[1] && !c.kost[2] && !c.kost[3] && !c.kost[4] && !c.wild, per: 2 },
    { naam: 'Forester', kaart: enkel(0), trap: [[3, 4], [5, 8]] },
    { naam: 'Historian', kaart: vlag('Historian'), per: 2 },
    { naam: 'Large Bird Specialist', kaart: (c) => c.maat > 65, trap: [[4, 3], [6, 6]] },
    { naam: 'Nest Box Builder', kaart: nest(0), trap: [[4, 4], [6, 7]] },
    { naam: 'Omnivore Specialist', kaart: (c) => c.wild > 0, per: 2 },
    { naam: 'Oologist', trap: [[7, 3], [9, 6]], tel: (q) => q.rijen.flat().filter((x) => x.e >= 1).length },
    { naam: 'Passerine Specialist', kaart: (c) => c.maat > 0 && c.maat <= 30, trap: [[4, 3], [6, 6]] },
    { naam: 'Photographer', kaart: vlag('Photographer'), trap: [[4, 3], [6, 6]] },
    { naam: 'Platform Builder', kaart: nest(2), trap: [[4, 4], [6, 7]] },
    { naam: 'Prairie Manager', kaart: enkel(1), trap: [[2, 3], [4, 8]] },
    { naam: 'Rodentologist', kaart: (c) => c.kost[4] > 0, per: 2 },
    { naam: 'Visionary Leader', trap: [[5, 4], [8, 7]], tel: (q) => q.hand.length, hand: 1 },
    { naam: 'Viticulturalist', kaart: (c) => c.kost[3] > 0, trap: [[2, 3], [4, 7]] },
    { naam: 'Wetland Scientist', kaart: enkel(2), trap: [[3, 3], [5, 7]] },
    { naam: 'Wildlife Gardener', kaart: nest(3), trap: [[4, 4], [6, 7]] },
  ];
  const doelen = [
    ...[0, 1, 2].map((x) => ({ tel: 'rij', x })),
    ...[0, 1, 2].map((x) => ({ tel: 'boekenRij', x })),
    ...[0, 1, 2, 3].map((x) => ({ tel: 'boekenTrad', x })),
    ...[0, 1, 2, 3].map((x) => ({ tel: 'tradBoek', x })),
    { tel: 'sets' }, { tel: 'totaal' },
  ];
  // Acht dubbelzijdige tegels: rij en boeken in die rij, traditie en boeken op die traditie, sets en totaal.
  const tegels = [[0, 3], [1, 4], [2, 5], [6, 10], [7, 11], [8, 12], [9, 13], [14, 15]];
  return maakSet({ naam: 'wingspan', kaarten, bonussen, doelen, tegels, zijden: [[0], [1], [2], [3], [4], [0, 1]] });
}
