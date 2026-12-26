// Leest de korte code van een kracht (spelwaarden.js) en maakt er bouwstenen van voor de motor.
//
// Bruin (tijdens de beurt) heeft geen voorvoegsel. De andere kleuren beginnen met hun naam:
//   wit ...     bij aanstelling
//   roze X ...  tijdgeest: als een ander iets doet. X = S, P (kiest die rij), A0 A1 A2 (stelt aan in rij
//               Lezen, Schrijven, Spreken), L0-L4 (kiest Lezen en neemt dat idee) of jaag (Out of the box denken, Kritiek of Navolging lukt)
//   blauw ...   einde van de ronde
//   geel ...    einde van het spel
export const IDEE = 'WOILM';
export const TRAD = 'CEDNX';
export const RIJ = 'LSP';

const soort = (c) => {
  if (c === '*') return '*';
  const a = c.split('/').map((x) => {
    const i = IDEE.indexOf(x);
    if (i < 0) throw new Error(`Onbekend idee ${x}`);
    return i;
  });
  return a.length === 1 ? a[0] : a;
};
const trad = (c) => {
  const i = TRAD.indexOf(c);
  if (i < 0 || i > 3) throw new Error(`Onbekende traditie ${c}`);
  return i;
};

const trek = (n = 1, weg = 0) => (weg ? { o: 'trek', n, weg } : { o: 'trek', n });
const voorraad = (t, n = 1) => ({ o: 'idee', uit: 'voorraad', t, n });

function stappen(code, jaar) {
  const [a, b, c, d] = code.split(' ');
  let m;
  if (a === '+*' || /^\+[WOILM](\/[WOILM])?$/.test(a)) return [voorraad(soort(a.slice(1)))];
  if (a === '+3') return [voorraad(soort(b), 3)];
  if (a === 'bib') return [{ o: 'idee', uit: 'bib', t: b ? soort(b) : '*', n: 1, ...(c === 'bewaar' ? { bewaar: 1 } : {}) }];
  if (a === 'alle') return [{ o: 'idee', uit: 'bib', t: soort(b), alle: 1 }];
  if (a === 'bewaar') return [{ o: 'bewaar', t: soort(b), n: 1 }];
  if (a === 'boek') {
    if (b === 'hier') return [{ o: 'boek', op: 'hier', n: 1 }];
    if (b === '*' || !b) return [{ o: 'boek', op: '*', n: 1 }];
    return [{ o: 'boek', op: '*', trad: trad(b), n: 1 }];
  }
  if (a === 'boekelk') return [b === 'rij' ? { o: 'boekElk', rij: 1 } : { o: 'boekElk', trad: trad(b) }];
  if (a === 'trek') return [trek(Number(b || 1), c === 'weg' ? Number(d) : 0)];
  if (a === 'hergooi') return [{ o: 'hergooi' }, { o: 'idee', uit: 'bib', t: '*', n: 1 }];
  if (a === 'ververs+trek') return [{ o: 'ververs' }, trek(1)];
  if ((m = a.match(/^citeer>(.+)$/))) {
    const dan = m[1] === 'trek' ? [trek(1)] : m[1] === 'boek' ? [{ o: 'boek', op: 'hier', n: 1 }] : [voorraad(soort(m[1]))];
    return [{ o: 'citeerHand', dan }];
  }
  if (a === 'boek>ideeen') return [{ o: 'ruilBoek', ander: 1, dan: [voorraad('*', Number(b))] }];
  if (a === 'boek>trek') return [{ o: 'ruilBoek', dan: [trek(Number(b))] }];
  if (a === 'boek>boeken') return [{ o: 'ruilBoek', dan: [{ o: 'boek', op: '*', n: Number(b) }] }];
  if (a === '*>*') return [{ o: 'ruilIdee', t: '*', dan: [voorraad('*')] }];
  if (a === '*>trek') return [{ o: 'ruilIdee', t: '*', dan: [trek(Number(b))] }];
  if ((m = a.match(/^([WOILM])>stapel$/))) return [{ o: 'ruilIdee', t: soort(m[1]), dan: [{ o: 'citeerStapel', n: Number(b) }] }];
  if (a === 'navolging') return [{ o: 'jaag', na: jaar }];
  if (a === 'kritiek') return [{ o: 'jaag', voor: jaar }];
  if (a === 'onderzoek') return [{ o: 'gooi', t: soort(b), n: 1 }];
  if (a === 'verplaats') return [{ o: 'verplaats' }];
  if (a === 'elkbib') return [{ o: 'elkBib' }];
  if (a === 'herhaal') return [{ o: 'herhaal', wat: 'bruin' }];
  if (a === 'allen') {
    if (b === 'trek') return [{ o: 'allen', doe: [{ o: 'trek', n: 1, stapel: 1 }] }];
    if (b === 'boek') return [{ o: 'allen', doe: [{ o: 'boek', op: '*', trad: trad(c), n: 1 }], extra: [{ o: 'boek', op: '*', trad: trad(c), n: 1 }] }];
    return [{ o: 'allen', doe: [voorraad(soort(b.slice(1)))] }];
  }
  if (a === 'minste') return [{ o: 'minste', rij: RIJ.indexOf(b), doe: stappen(c, jaar) }];
  if (a === 'extra') return [{ o: 'speel', rij: b === '*' ? [0, 1, 2] : [RIJ.indexOf(b)] }];
  if (a === 'levenswerk') return [{ o: 'bonus' }];
  if (a === 'verdeel') return [{ o: 'verdeel' }];
  throw new Error(`Onbekende kracht: ${code}`);
}

function punten(code) {
  const [a, b, c] = code.split(' ');
  if (a === 'rij') return { o: 'punt', wat: 'rij', x: RIJ.indexOf(b), n: 1 };
  if (a === 'hand') return { o: 'punt', wat: 'hand', n: 1, max: Number(b) };
  if (a === 'idee') return { o: 'punt', wat: 'idee', n: 1, max: Number(b) };
  if (a === 'kortste') return { o: 'punt', wat: 'kortste', n: Number(b) };
  if (a === 'citaten') return { o: 'punt', wat: 'citaten', per: Number(b), n: 1, max: Number(c) };
  if (a === 'boekenhier') return { o: 'punt', wat: 'boekenHier', n: 1 };
  if (a === 'boeken') return { o: 'punt', wat: 'boeken', per: Number(b), n: 1 };
  if (a === 'tradities') return { o: 'punt', wat: 'tradities', n: 1 };
  throw new Error(`Onbekende gele kracht: ${code}`);
}

export function leesKracht(code, jaar) {
  if (!code || code === '-') return null;
  const i = code.indexOf(' ');
  const eerste = i < 0 ? code : code.slice(0, i);
  const rest = i < 0 ? '' : code.slice(i + 1);
  if (eerste === 'wit') return { kl: 'wit', op: stappen(rest, jaar) };
  if (eerste === 'blauw') return { kl: 'blauw', op: stappen(rest, jaar) };
  if (eerste === 'geel') return { kl: 'geel', op: [punten(rest)] };
  if (eerste === 'roze') {
    const j = rest.indexOf(' ');
    let bij = rest.slice(0, j);
    if (/^L[WOILM]$/.test(bij)) bij = `L${IDEE.indexOf(bij[1])}`;
    if (!/^(S|P|A[012]|L[0-4]|jaag)$/.test(bij)) throw new Error(`Onbekende aanleiding ${bij}`);
    return { kl: 'roze', bij, op: stappen(rest.slice(j + 1), jaar) };
  }
  return { kl: 'bruin', op: stappen(code, jaar) };
}
