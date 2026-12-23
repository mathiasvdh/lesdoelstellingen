// Schattingen van wat een kracht of kaart opbrengt, rechtstreeks afgeleid uit de bouwstenen.
// Zo werken dezelfde bots in elke regelset, zonder kennis van aparte kaarten.
import { OPBRENGST } from '../engine/motor.js';

// Wisselkoersen in punten.
const IDEE = 0.85;
const KAART = 0.9;

// Waarde (in punten) van één keer uitvoeren van een reeks stappen.
export function opWaarde(R, ops, n = 2) {
  let w = 0;
  for (const op of ops || []) w += eenOp(R, op, n);
  return w;
}

function eenOp(R, op, n) {
  switch (op.o) {
    case 'idee': {
      const a = op.n || 1;
      const soorten = op.t === '*' ? 5 : Array.isArray(op.t) ? op.t.length : 1;
      const basis = IDEE * (soorten === 5 ? 1.2 : soorten > 1 ? 1.08 : 1);
      if (op.uit === 'bib') {
        if (op.alle) return basis * 1.3;
        const kans = soorten === 5 ? 1 : Math.min(0.95, 0.52 + 0.2 * (soorten - 1) + (op.t < 2 ? 0.12 : 0));
        return a * kans * basis + (op.bewaar ? 0.12 : 0);
      }
      return a * basis;
    }
    case 'bewaar': return op.n || 1;
    case 'boek': return (op.n || 1) * (op.op === 'hier' ? 0.8 : op.trad !== undefined ? 0.8 : 0.95);
    case 'boekElk': return op.rij !== undefined ? 1.8 : op.trad !== undefined ? 2.2 : 4;
    case 'trek': {
      const a = op.n || 1;
      if (op.weg) return a === 1 ? 0.35 : KAART * (a - op.weg) + 0.4;
      return a * KAART;
    }
    case 'citeerHand': return 1 - 0.45 + opWaarde(R, op.dan, n);
    case 'citeerStapel': return op.n || 1;
    case 'jaag': return kansToets(R, op);
    case 'gooi': {
      const f = R.zijMasker.filter((m) => m & (1 << op.t)).length / 6;
      return (1 - (1 - f) ** 2.1) * (op.n || 1);
    }
    case 'ruilBoek': return Math.max(0.1, opWaarde(R, op.dan, n) - 0.95);
    case 'ruilIdee': return Math.max(0.1, opWaarde(R, op.dan, n) - (op.t === '*' ? 0.95 : 0.85));
    case 'verplaats': return 0.15;
    case 'allen': return 0.55 * opWaarde(R, op.doe, n) + opWaarde(R, op.extra, n);
    case 'minste': return 0.4 * opWaarde(R, op.doe, n);
    case 'elkBib': return 0.45;
    case 'herhaal': return op.wat === 'jaag' ? 0.3 : 0.75;
    case 'speel': return 2.6;
    case 'bonus': return 2.6;
    case 'verdeel': return KAART * 2 - 0.4;
    case 'ververs': return 0.25;
    case 'hergooi': return 0.1;
    case 'punt': return 0;
    default: return 0.5;
  }
}

export function kansToets(R, op) {
  const N = R.kaarten.length;
  let k = 0;
  for (const c of R.kaarten) {
    if (op.lt !== undefined ? c.maat < op.lt : op.voor !== undefined ? c.maat < op.voor : c.maat > op.na) k++;
  }
  return k / N;
}

// Hoe vaak per beurt van de eigenaar gaat een roze kracht af?
function rozeKans(bij, n) {
  const a = n - 1;
  const per = bij === 'S' ? 0.33 : bij === 'L' ? 0.22 : bij === 'P' ? 0.17 : bij[0] === 'L' ? 0.09 : bij === 'jaag' ? 0.1 : 0.13;
  return 1 - (1 - per) ** a;
}

// Vaste waarden per kaart, één keer berekend per regelset en spelersaantal.
export function kaartGegevens(R, n) {
  R.schat ??= {};
  if (R.schat[n]) return R.schat[n];
  const uit = R.kaarten.map((k) => {
    const g = { bruin: 0, wit: 0, roze: 0, blauw: 0, geel: 0 };
    const kr = k.kracht;
    if (kr) {
      const w = opWaarde(R, kr.op, n);
      if (kr.kl === 'bruin') g.bruin = w;
      else if (kr.kl === 'wit') g.wit = w;
      else if (kr.kl === 'roze') g.roze = w * rozeKans(kr.bij, n);
      else if (kr.kl === 'blauw') g.blauw = w;
      else if (kr.kl === 'geel') g.geel = geelSchat(kr.op[0]);
    }
    return g;
  });
  R.schat[n] = uit;
  return uit;
}

function geelSchat(op) {
  const typisch = { rij: 3.6, trad: 3.2, boekenHier: 2.4, boeken: 16, citaten: 4, bewaard: 1.6, idee: 1.8, hand: 2, tradities: 3.4, kortste: 2.4, maat: 3 }[op.wat] || 3;
  const p = Math.floor(typisch / (op.per || 1)) * (op.n || 1);
  return op.max ? Math.min(op.max, p) : p;
}

// Geschatte waarde om kaart c nu in rij r te leggen, met T eigen beurten te gaan (deze inbegrepen).
export function legWaarde(R, g, k, r, len, T, ronde) {
  const x = g[k.i];
  const na = T - 1;
  let w = k.vp + x.wit + x.geel;
  w += x.bruin * 0.3 * na;
  w += x.roze * na;
  w += x.blauw * (4 - ronde);
  // Plaats voor boeken is waardevol zolang er nog geschreven kan worden.
  w += Math.min(k.cap, 1 + 0.35 * na) * 0.22 * Math.min(1, na / 4);
  // Een langere rij geeft een sterkere actie.
  if (len < 5) {
    const extra = OPBRENGST[r][len + 1] - OPBRENGST[r][len] + (len % 2 === 0 ? 0.35 : -0.35);
    w += extra * (r === 1 ? 0.95 : 0.85) * 0.3 * na;
  }
  return w;
}
