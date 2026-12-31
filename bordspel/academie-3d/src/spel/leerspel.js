// Het leerspel: een partij tegen Vos die altijd met dezelfde kaarten begint. In ronde 1 ligt elke keuze vast, ook die van Vos. Zo ziet
// iedereen hetzelfde. Vanaf ronde 2 kiest de speler zelf en speelt Vos als Student. Wat vastligt, staat in data/leerspel.js.
import { nieuwSpel } from '../engine/motor.js';
import { IDEETEKEN } from '../data/tekst.js';
import { GEZIEN, RONDE1, START } from '../data/leerspel.js';
import { Tafel } from './tafel.js';

const nummer = (R, id) => R.kaarten.findIndex((k) => k.id === id);
const ideeen = (letters) => [...letters].map((t) => IDEETEKEN.indexOf(t));

function zoek(lijst, past, wat) {
  const i = lijst.findIndex(past);
  if (i < 0) throw new Error(`Het leerspel mist ${wat}`);
  return i;
}
const denker = (R, id) => zoek(R.kaarten, (k) => k.id === id, `denker ${id}`);
const werk = (R, naam) => zoek(R.bonussen, (b) => b.sleutel === naam, `levenswerk ${naam}`);
const richting = (R, naam) => zoek(R.doelen, (d) => d.sleutel === naam, `denkrichting ${naam}`);

// Alle denkers die vastliggen, met hun nummer uit denkers.js.
export const vasteDenkers = () => [...START.ik.kaarten, ...START.vos.kaarten, ...START.open, ...START.boven, ...START.onder];

// De beginstand voor de motor. De motor neemt kaarten van achteren uit de stapel. Kaarten die hier niet genoemd zijn, komen onderaan.
export function beginstand(R, namen) {
  const s = nieuwSpel(R, { n: 2, seed: 0, namen });
  const { ik, vos } = START; const genoemd = new Set(vasteDenkers());
  const nieuw = R.kaarten.flatMap((k, i) => (genoemd.has(k.id) ? [] : [i]));
  s.rng = START.toeval; s.start = 0;
  s.stapel = [...nieuw, ...START.onder.map((id) => nummer(R, id)).filter((i) => i >= 0).reverse(), ...START.boven.map((id) => denker(R, id)).reverse()];
  s.open = START.open.map((id) => denker(R, id)); s.af = [];
  s.bib = ideeen(START.stenen).sort((a, b) => a - b); s.doelen = START.denkrichtingen.map((d) => richting(R, d));
  s.bStapel = START.werken.map((w) => werk(R, w)).reverse(); s.bAf = [];
  [ik, vos].forEach((x, p) => { s.sp[p].opzet = { kaarten: x.kaarten.map((id) => denker(R, id)), bonus: x.werken.map((w) => werk(R, w)) }; });
  return s;
}

// De startkeuze: voor de speler de aangeraden kaarten en ideeën, voor Vos vaste.
export function startkeuze(R, p) {
  const x = p ? START.vos : START.ik; const idee = [0, 0, 0, 0, 0];
  for (const t of ideeen(x.ideeen)) idee[t]++;
  return { kaarten: x.hou.map((id) => denker(R, id)), idee, bonus: werk(R, x.werk) };
}

// Een tafel voor het leerspel. T.leer houdt bij hoe ver de speler is. stap: hoeveel vaste keuzes van ronde 1 er al gemaakt zijn. tips: staan
// de tips aan. gezien: welke uitleg al getoond is. wacht: uitleg die nog getoond moet worden. sprekers: wie het laatst iets uitlegde.
export function leertafel(R, spelers = [{ naam: 'Speler', soort: 'mens', avatar: 'uil', kleur: 0 }, { naam: 'Vos', soort: 'computer', niveau: 'student', avatar: 'vos', kleur: 1 }]) {
  const T = new Tafel(R, { spelers, seed: START.toeval, bewaard: beginstand(R, spelers.map((x) => x.naam)) });
  T.leer = { stap: 0, tips: true, gezien: [], wacht: [], sprekers: [], ronde: 0 };
  return T;
}

// Is ronde 1 nog bezig? Dan geeft dit de vaste keuze die nu aan de beurt is, anders null.
export const vasteStap = (T) => (T.leer && T.s.fase === 'spel' && T.s.ronde === 0 ? RONDE1[T.leer.stap] ?? null : null);

// Wat Vos deed in zijn laatste vaste beurt.
export const vosZin = (T) => RONDE1.slice(0, T.leer.stap).filter((x) => x.zin).at(-1)?.zin ?? '';

// Welke optie van de motor hoort bij deze vaste keuze? -1 als ze niet mag.
export function vasteOptie(R, s, x) {
  const d = s.dec;
  if (!d || d.p !== x.p || d.k !== x.k) return -1;
  const c = x.denker === undefined ? -1 : nummer(R, x.denker); const t = IDEETEKEN.indexOf(x.idee);
  switch (d.k) {
    case 'hoofd': return d.opt.findIndex((o) => (x.denker === undefined ? o.a === 'R' && o.r === x.rij : o.a === 'A' && o.c === c && o.r === x.rij));
    case 'steen': return d.opt.findIndex((o) => o.t === t && o.z === t);
    case 'trek': return d.opt.findIndex((o) => o < 3 && s.open[o] === c);
    case 'leg': return d.opt.findIndex((o) => o !== -1 && s.sp[d.p].rijen[o[0]][o[1]].c === c);
    default: return d.opt.indexOf(-1); // niet ruilen, de kracht niet gebruiken
  }
}

// Na ronde 1 is dit al uitgelegd.
export const naRonde1 = (leer) => { leer.gezien = [...new Set([...leer.gezien, ...GEZIEN])]; };

// Welke uitleg hoort bij deze gebeurtenis? { les, p, c }: een sleutel van LES in data/uitleg.js, bij wie het gebeurde en met welke
// denker. Of null.
export function lesBij(R, z, e) {
  const c = e.e === 'plaats' ? e.c : e.r === undefined || e.i === undefined ? undefined : z.sp[e.p].rijen[e.r][e.i]?.c; const kracht = R.kaarten[c]?.kracht;
  const uit = (les) => (les && c !== undefined ? { les, p: e.p, c } : null);
  switch (e.e) {
    case 'toets': { const o = kracht?.op.find((x) => x.o === 'jaag'); return uit(!o ? null : o.voor === undefined ? 'navolging' : 'kritiek'); }
    case 'citeer': return uit(e.van === 'toets' ? null : 'citeren');
    case 'worp': return uit('onderzoek');
    case 'bewaar': return uit('bewaren');
    case 'kracht': return uit(e.kl);
    case 'plaats': return uit(kracht?.kl === 'geel' ? 'geel' : null);
    default: return null;
  }
}
