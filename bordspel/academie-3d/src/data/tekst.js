// Maakt de Nederlandse tekst van een kracht uit haar bouwstenen. Tekst en uitvoering komen zo altijd
// uit dezelfde bron. Tekens tussen accolades worden in het spel een pictogram met een leesbare naam:
//   {W} {O} {I} {L} {M} ideeën, {idee} idee naar keuze, {boek}, {kaart}, {steen}
//   {tC} {tE} {tD} {tN} tradities, {r0} {r1} {r2} rijen

export const IDEENAAM = ['Ethiek', 'Waarneming', 'Identiteit', 'Logica', 'Metafysica'];
export const IDEESYMBOOL = ['weegschaal', 'oog', 'spiegel', 'passer', 'sfeer'];
export const IDEETEKEN = ['W', 'O', 'I', 'L', 'M'];
export const TRADNAAM = ['contemplatief', 'empirisch', 'dialectisch', 'normatief', 'eclectisch'];
export const TRADTEKEN = ['C', 'E', 'D', 'N', 'X'];
// Wat denkers uit elke traditie doen, in eenvoudige woorden: 'Contemplatieve denkers ...'
export const TRADUITLEG = ['denken na over het innerlijk leven en over wat er bestaat', 'steunen op waarneming en onderzoek', 'zoeken inzicht via gesprek en tegenstellingen', 'vragen wat goed en rechtvaardig is', 'passen in meer dan een traditie en tellen bij alle vier mee'];
export const TRADBIJ = ['contemplatieve', 'empirische', 'dialectische', 'normatieve', 'eclectische'];
export const RIJNAAM = ['Lezen', 'Schrijven', 'Spreken'];
export const RONDENAAM = ['De Oudheid', 'De Middeleeuwen', 'De Verlichting', 'De Moderne Tijd'];
export const voorbij = (r) => `${RONDENAAM[r]} ${r === 1 ? 'zijn' : 'is'} voorbij`;
export const KLEUR = {
  bruin: { naam: 'Tijdens de beurt', uitleg: 'Werkt telkens als je de rij van deze denker kiest. Bruine krachten in een rij werken van rechts naar links.' },
  wit: { naam: 'Bij aanstelling', uitleg: 'Werkt een keer, op het moment dat je deze denker aanstelt.' },
  roze: { naam: 'Tijdgeest', uitleg: 'Werkt tijdens de beurt van een ander, hoogstens een keer tussen twee van jouw beurten.' },
  blauw: { naam: 'Einde van de ronde', uitleg: 'Werkt na de laatste beurt van elke ronde, voor de denkrichting geteld wordt.' },
  geel: { naam: 'Einde van het spel', uitleg: 'Levert op het einde van het spel extra punten op.' },
};

// Kenmerken uit denkers.js. Vijf levenswerken tellen ermee. Ze staan in de Denkersgids en in denkers.md.
export const KENMERK = {
  v: 'vrouw',
  u: 'geboren buiten Europa, de VS en Canada',
  l: 'schreef ook literair werk',
  b: 'vervolgd om politiek, geloof of afkomst',
  w: 'ook wiskundige, natuurwetenschapper of arts',
};

const idee = (t) => (t === '*' ? '{idee}' : Array.isArray(t) ? t.map((x) => `{${IDEETEKEN[x]}}`).join(' of ') : `{${IDEETEKEN[t]}}`);
const tr = (t) => `{t${TRADTEKEN[t]}}`;
export const jaartal = (j) => (j < 0 ? `${-j} v.Chr.` : `${j}`);
const klein = (z) => z.charAt(0).toLowerCase() + z.slice(1);

// Eén stap als zin in de gebiedende wijs, zonder punt.
function zin(op) {
  switch (op.o) {
    case 'idee':
      if (op.alle) return `Pak alle ${idee(op.t)} uit de Bibliotheek`;
      if (op.uit === 'bib') {
        if (op.t === '*') return 'Pak 1 idee uit de Bibliotheek';
        return `Pak 1 ${idee(op.t)} uit de Bibliotheek, als het er ligt`;
      }
      if (op.t === '*') return op.n > 1 ? `Pak ${op.n} ideeën naar keuze uit de voorraad` : 'Pak 1 idee naar keuze uit de voorraad';
      return `Pak ${op.n || 1} ${idee(op.t)} uit de voorraad`;
    case 'bewaar': return `Neem 1 ${idee(op.t)} uit de voorraad en bewaar het op deze denker`;
    case 'boek': {
      const n = op.n || 1;
      if (op.op === 'hier') return `Leg ${n} {boek} op deze denker`;
      if (op.trad !== undefined) return `Leg ${n} {boek} op een ${tr(op.trad)} denker`;
      return n > 1 ? `Leg ${n} {boek} op denkers naar keuze` : 'Leg 1 {boek} op een denker naar keuze';
    }
    case 'boekElk':
      return op.rij !== undefined ? `Leg 1 {boek} op elke denker in {r${op.rij}}` : `Leg 1 {boek} op elke ${tr(op.trad)} denker`;
    case 'trek': return `Trek ${op.n || 1} {kaart}${op.stapel ? ' van de stapel' : ''}`;
    case 'citeerStapel': return `Citeer ${op.n || 1} {kaart} van de stapel (schuif ze onder deze denker)`;
    case 'hergooi': return 'Gooi alle stenen opnieuw in de Bibliotheek';
    case 'ververs': return 'Vervang de 3 open kaarten';
    default: throw new Error(`Geen zin voor ${op.o}`);
  }
}

function reeks(ops) {
  const z = ops.map(zin);
  return z.map((t, i) => (i ? klein(t) : t)).join(' en ');
}

function volzin(op) {
  switch (op.o) {
    case 'idee': return `${zin(op)}.${op.bewaar ? ' Je mag dat idee op deze denker bewaren.' : ''}`;
    case 'trek': return `${zin(op)}.${op.weg ? ' Leg op het einde van je beurt 1 {kaart} uit je hand af.' : ''}`;
    case 'citeerHand': return `Citeer: schuif 1 {kaart} uit je hand onder deze denker. Doe je dat, dan volgt: ${klein(reeks(op.dan))}.`;
    case 'jaag':
      if (op.na !== undefined) return `Navolging: draai de bovenste {kaart} van de stapel om. Is die denker na ${jaartal(op.na)} geboren? Schuif de kaart onder deze denker. Anders leg je ze af.`;
      return `Kritiek: draai de bovenste {kaart} van de stapel om. Is die denker voor ${jaartal(op.voor)} geboren? Schuif de kaart onder deze denker. Anders leg je ze af.`;
    case 'gooi': return `Out of the box denken: gooi alle stenen die niet in de Bibliotheek liggen. Valt er minstens 1 ${idee(op.t)}? Bewaar 1 ${idee(op.t)} uit de voorraad op deze denker.`;
    case 'ruilBoek': return `Je mag 1 {boek} weghalen${op.ander ? ' bij een andere denker' : ''}. Doe je dat, dan volgt: ${klein(reeks(op.dan))}.`;
    case 'ruilIdee':
      if (op.t === '*' && op.dan[0].o === 'idee') return 'Je mag 1 idee ruilen voor een ander idee uit de voorraad.';
      return `Je mag 1 ${idee(op.t)} afgeven. Doe je dat, dan volgt: ${klein(reeks(op.dan))}.`;
    case 'verplaats': return 'Ligt deze denker achteraan in de rij? Dan mag je de kaart gratis naar een andere rij verplaatsen.';
    case 'allen': {
      const d = op.doe[0];
      if (d.o === 'trek') return 'Elke speler trekt 1 {kaart} van de stapel.';
      if (d.o === 'idee') return `Elke speler pakt 1 ${idee(d.t)} uit de voorraad.`;
      return `Elke speler legt 1 {boek} op een ${tr(d.trad)} denker. Jij legt er nog 1 op een andere ${tr(d.trad)} denker.`;
    }
    case 'minste': {
      const d = op.doe[0];
      const wat = d.o === 'trek' ? 'trekt 1 {kaart}' : d.o === 'idee' ? 'pakt 1 idee uit de Bibliotheek' : 'legt 1 {boek} op een denker naar keuze';
      return `Wie de minste denkers in {r${op.rij}} heeft, ${wat}. Bij een gelijke stand geldt dat voor elk van hen.${d.o === 'boek' ? '' : ' Jij kiest wie begint.'}`;
    }
    case 'elkBib': return 'Elke speler pakt 1 idee uit de Bibliotheek. Jij kiest wie begint.';
    case 'herhaal': return 'Herhaal een bruine kracht van een andere denker in deze rij. Een kracht die zelf herhaalt, mag je niet kiezen.';
    case 'speel': return `Je mag meteen nog een denker aanstellen${op.rij.length === 1 ? ` in {r${op.rij[0]}}` : ''}. Je betaalt de gewone kosten.`;
    case 'bonus': return 'Trek 2 levenswerken en hou er 1.';
    case 'verdeel': return 'Trek 1 {kaart} per speler en nog 1 extra. Elke speler kiest er 1, jij eerst. De kaart die overblijft, is voor jou.';
    case 'punt': return punt(op);
    default: return `${zin(op)}.`;
  }
}

function punt(op) {
  const n = op.n || 1;
  const p = `${n} ${n === 1 ? 'punt' : 'punten'}`;
  const max = op.max ? ` (hoogstens ${op.max} punten)` : '';
  switch (op.wat) {
    case 'rij': return `${p} per denker in {r${op.x}}${max}.`;
    case 'trad': return `${p} per ${tr(op.x)} denker${max}.`;
    case 'hand': return `${p} per {kaart} in je hand${max}.`;
    case 'idee': return `${p} per idee dat je over hebt${max}.`;
    case 'kortste': return `${p} per denker in je kortste rij${max}.`;
    case 'citaten': return `${p} per ${op.per} geciteerde kaarten in je academie${max}.`;
    case 'boekenHier': return `${p} extra per {boek} op deze denker${max}.`;
    case 'boeken': return `${p} per ${op.per} {boek} in je academie${max}.`;
    case 'tradities': return `${p} per traditie in je academie (hoogstens 4). Een ${tr(4)} denker telt hier voor 1 traditie die je nog mist.`;
    case 'maat': return `${p} per denker geboren tussen ${jaartal(op.van)} en ${jaartal(op.tot)}${max}.`;
    default: throw new Error(`Geen tekst voor ${op.wat}`);
  }
}

export function aanleiding(bij) {
  if (bij === 'S') return 'Als een andere speler {r1} kiest';
  if (bij === 'P') return 'Als een andere speler {r2} kiest';
  if (bij === 'jaag') return 'Als out of the box denken, kritiek of navolging van een andere speler lukt';
  if (bij[0] === 'A') return `Als een andere speler een denker aanstelt in {r${bij[1]}}`;
  if (bij[0] === 'L') return `Als een andere speler {r0} kiest en minstens 1 {${IDEETEKEN[+bij[1]]}} pakt`;
  throw new Error(`Onbekende aanleiding ${bij}`);
}

// Een paar krachten hebben een eigen naam. Die staat vooraan in de volledige tekst en op de kaart vet voor de korte tekst.
export const KRACHTNAMEN = ['Citeer', 'Navolging', 'Kritiek', 'Out of the box denken'];
export function krachtDelen(kracht) {
  const t = krachtTekst(kracht); const naam = KRACHTNAMEN.find((n) => t.startsWith(`${n}: `));
  if (!naam) return { naam: null, tekst: t };
  const rest = t.slice(naam.length + 2); return { naam, tekst: rest.charAt(0).toUpperCase() + rest.slice(1) };
}

// Volledige tekst van een kracht. Staat er een eigen tekst op de kaart (zie teksten.js), dan geldt die.
export function krachtTekst(kracht) {
  if (!kracht) return '';
  if (kracht.tekst) return kracht.tekst;
  const ops = kracht.op;
  const eenvoudig = ['hergooi', 'ververs'].includes(ops[0].o);
  const t = eenvoudig ? `${zin(ops[0])}. ${volzin(ops[1])}` : ops.map(volzin).join(' ');
  if (kracht.kl === 'roze') return `${aanleiding(kracht.bij)}: ${klein(t)}`;
  return t;
}

// De korte kracht voor op de grote kaart: wat er gebeurt, in zo weinig mogelijk woorden, zoals op een kaart van Wingspan. De werking
// is die van krachtTekst. Wat vanzelf spreekt of wat het spel zelf afhandelt, staat er niet bij: dat de kaart bij Navolging en Kritiek
// anders wordt afgelegd, dat je een ruil mag weigeren, dat een kracht die zelf herhaalt niet herhaald kan worden. Dat alles staat in
// de Spelregels. naam: de korte naam van de denker, in de plaats van 'deze denker'. De naam van de kracht staat er niet voor.
function vervolg(ops, naam, er = false) {
  return ops.map((op) => {
    if (op.o === 'boek' && op.op === 'hier' && er) return `leg er ${op.n || 1} {boek} op`;
    return klein(kortzin(op, naam)).replace(/\.$/, '');
  }).join(' en ');
}
function kortzin(op, naam) {
  switch (op.o) {
    case 'idee': return `${zin(op)}.${op.bewaar ? ` Je mag het op ${naam} bewaren.` : ''}`;
    case 'bewaar': return `Bewaar 1 ${idee(op.t)} uit de voorraad op ${naam}.`;
    case 'boek': return op.op === 'hier' ? `Leg ${op.n || 1} {boek} op ${naam}.` : `${zin(op)}.`;
    case 'trek': return `${zin(op)}.${op.weg ? ' Leg op het einde van je beurt 1 {kaart} af.' : ''}`;
    case 'citeerHand': return `Schuif 1 {kaart} uit je hand onder ${naam} en ${vervolg(op.dan, naam, true)}.`;
    case 'citeerStapel': return `Schuif ${op.n || 1} {kaart} van de stapel onder ${naam}.`;
    case 'jaag': return `Draai de bovenste {kaart} om. Geboren ${op.na !== undefined ? `na ${jaartal(op.na)}` : `voor ${jaartal(op.voor)}`}? Schuif ze onder ${naam}.`;
    case 'gooi': return `Gooi de stenen die naast de Bibliotheek liggen. Valt er een ${idee(op.t)}? Bewaar 1 ${idee(op.t)} uit de voorraad op ${naam}.`;
    case 'ruilBoek': return `Haal 1 {boek} weg${op.ander ? ' bij een andere denker' : ''} en ${vervolg(op.dan, naam)}.`;
    case 'ruilIdee':
      if (op.t === '*' && op.dan[0].o === 'idee') return 'Ruil 1 idee voor een ander idee uit de voorraad.';
      return `Geef 1 ${idee(op.t)} af en ${vervolg(op.dan, naam)}.`;
    case 'verplaats': return `Staat ${naam} achteraan in de rij? Je mag de kaart gratis naar een andere rij verplaatsen.`;
    case 'herhaal': return 'Herhaal een bruine kracht van een andere denker in deze rij.';
    case 'speel': return `Je mag meteen nog een denker aanstellen${op.rij.length === 1 ? ` in {r${op.rij[0]}}` : ''}, tegen de gewone kosten.`;
    case 'minste': {
      const d = op.doe[0];
      const wat = d.o === 'trek' ? 'trek 1 {kaart}' : d.o === 'idee' ? 'pak 1 idee uit de Bibliotheek' : 'leg 1 {boek} op een denker naar keuze';
      return `De speler(s) met de minste denkers in {r${op.rij}}: ${wat}.`; // zo staat het ook op de kaarten van Wingspan
    }
    case 'verdeel': return 'Trek 1 {kaart} per speler en 1 extra. Elke speler kiest er 1, jij eerst. De laatste is voor jou.';
    default: return volzin(op);
  }
}
const KORTEAANLEIDING = (bij) => {
  if (bij === 'S') return 'Kiest een andere speler {r1}?';
  if (bij === 'P') return 'Kiest een andere speler {r2}?';
  if (bij === 'jaag') return 'Lukt out of the box denken, kritiek of navolging bij een andere speler?';
  if (bij[0] === 'A') return `Stelt een andere speler een denker aan in {r${bij[1]}}?`;
  if (bij[0] === 'L') return `Pakt een andere speler een {${IDEETEKEN[+bij[1]]}} met {r0}?`;
  throw new Error(`Onbekende aanleiding ${bij}`);
};
export function krachtKort(kracht, naam) {
  if (!kracht) return '';
  if (kracht.tekst) return krachtDelen(kracht).tekst.replaceAll('deze denker', naam); // een eigen tekst uit de Excel staat er zoals hij is
  const ops = kracht.op;
  const t = ops[0].o === 'hergooi' ? `Gooi alle stenen opnieuw. ${kortzin(ops[1], naam)}` : ops[0].o === 'ververs' ? `${zin(ops[0])}. ${kortzin(ops[1], naam)}` : ops.map((op) => kortzin(op, naam)).join(' ');
  return (kracht.kl === 'roze' ? `${KORTEAANLEIDING(kracht.bij)} ${t}` : t).replaceAll('deze denker', naam);
}

// De kracht zoals ze op de grote kaart staat: de naam die er vet voor komt (of null) en de korte tekst erna. Citeren van de stapel
// (Schopenhauer) begint in de volledige regel niet met Citeer, maar telt wel mee voor het levenswerk Kroniekschrijver: ook daar
// staat de naam ervoor. Bij een eigen tekst uit de Excel blijft de tekst zoals hij geschreven is.
export function krachtOpKaart(kracht, naam) {
  if (!kracht) return { naam: null, tekst: '' };
  if (kracht.tekst) {
    const krachtnaam = krachtDelen(kracht).naam;
    return { naam: krachtnaam, tekst: (krachtnaam ? kracht.tekst.slice(krachtnaam.length + 2) : kracht.tekst).replaceAll('deze denker', naam) };
  }
  const eerste = kracht.op[0];
  const krachtnaam = krachtDelen(kracht).naam ?? (eerste.dan?.some((x) => x.o === 'citeerStapel') ? 'Citeer' : null);
  const kort = krachtKort(kracht, naam);
  return { naam: krachtnaam, tekst: krachtnaam ? klein(kort) : kort };
}

// Dezelfde tekst zonder pictogrammen, voor voorlezen en schermlezers.
const NAAM = {
  idee: 'idee naar keuze', boek: 'boek', kaart: 'kaart', steen: 'steen',
  bruin: '', wit: '', roze: '', blauw: '', geel: '',
  r0: 'Lezen', r1: 'Schrijven', r2: 'Spreken',
};
IDEETEKEN.forEach((c, i) => { NAAM[c] = `idee ${IDEENAAM[i]}`; });
TRADTEKEN.forEach((c, i) => { NAAM[`t${c}`] = TRADBIJ[i]; });
export function platteTekst(t) {
  return t.replace(/ of \{([WOILM])\}/g, (_, w) => ` of ${IDEENAAM[IDEETEKEN.indexOf(w)]}`)
    .replace(/(\d+) \{(boek|kaart)\}/g, (_, n, w) => `${n} ${+n === 1 ? w : w === 'boek' ? 'boeken' : 'kaarten'}`)
    .replace(/(\d+) \{([WOILM])\}/g, (_, n, w) => `${n} ${+n === 1 ? 'idee' : 'ideeën'} ${IDEENAAM[IDEETEKEN.indexOf(w)]}`)
    .replace(/met \{([WOILM])\} in/g, (_, w) => `met ${IDEENAAM[IDEETEKEN.indexOf(w)]} in`)
    .replace(/alle \{([WOILM])\}/g, (_, w) => `alle ideeën ${IDEENAAM[IDEETEKEN.indexOf(w)]}`)
    .replace(/^\{boek\}/, 'boeken')
    .replace(/\{(\w+)\}/g, (_, k) => NAAM[k] ?? k).trim();
}

// Korte beeldtaal van een kracht voor op de plaquette: een rij tekens (icoonnamen) en losse tekst.
// Icoonnamen staan als {k: 'naam'}, tekst als gewone string.
const k = (naam) => ({ k: naam });
const ideeen = (t) => (t === '*' ? [k('idee')] : Array.isArray(t) ? t.flatMap((x, i) => (i ? ['/', k(IDEETEKEN[x])] : [k(IDEETEKEN[x])])) : [k(IDEETEKEN[t])]);
const herhaald = (x, n) => Array.from({ length: n }, () => x);

export function krachtPicto(kracht) {
  if (!kracht) return [];
  const uit = kracht.op.flatMap((op) => picto(op));
  if (kracht.kl === 'roze') {
    const b = kracht.bij;
    const kop = b === 'S' ? [k('r1')] : b === 'P' ? [k('r2')] : b === 'jaag' ? [k('kaart'), '?'] : b[0] === 'A' ? ['+', k(`r${b[1]}`)] : [k('r0'), k(IDEETEKEN[+b[1]])];
    return [...kop, ':', ...uit];
  }
  return uit;
}
function picto(op) {
  switch (op.o) {
    case 'idee':
      if (op.alle) return [k('steen'), 'alle', ...ideeen(op.t)];
      return [op.uit === 'bib' ? k('steen') : '+', ...(op.n === 3 ? herhaald(ideeen(op.t)[0], 3) : op.n === 2 ? herhaald(ideeen(op.t)[0], 2) : ideeen(op.t))];
    case 'bewaar': return ['+', ...ideeen(op.t), '\u2193'];
    case 'boek': return ['+', ...herhaald(k('boek'), op.n || 1), ...(op.op === 'hier' ? ['\u2193'] : op.trad !== undefined ? [k(`t${TRADTEKEN[op.trad]}`)] : [])];
    case 'boekElk': return [k('boek'), 'elke', k(op.rij !== undefined ? `r${op.rij}` : `t${TRADTEKEN[op.trad]}`)];
    case 'trek': return ['+', ...herhaald(k('kaart'), op.n || 1), ...(op.weg ? ['\u2212', k('kaart')] : [])];
    case 'citeerHand': return [k('kaart'), '\u2193', ...op.dan.flatMap(picto)];
    case 'citeerStapel': return [...herhaald(k('kaart'), op.n || 1), '\u2193'];
    case 'jaag': return [k('kaart'), op.na !== undefined ? `na ${jaartal(op.na)}` : `voor ${jaartal(op.voor)}`];
    case 'gooi': return [k('steen'), '?', ...ideeen(op.t), '\u2193'];
    case 'ruilBoek': return ['\u2212', k('boek'), ...op.dan.flatMap(picto)];
    case 'ruilIdee': return ['\u2212', ...ideeen(op.t), ...op.dan.flatMap(picto)];
    case 'verplaats': return [k('r0'), k('r1'), k('r2'), '\u2194'];
    case 'allen': return [k('mens'), 'elk', ...picto(op.doe[0])];
    case 'minste': return [k(`r${op.rij}`), 'minst', ...picto(op.doe[0])];
    case 'elkBib': return [k('mens'), 'elk', k('steen')];
    case 'herhaal': return [k('bruin'), 'herhaal'];
    case 'speel': return ['+', k('mens'), ...(op.rij.length === 1 ? [k(`r${op.rij[0]}`)] : [])];
    case 'bonus': return ['+', k('zegel')];
    case 'verdeel': return [k('mens'), 'elk', k('kaart')];
    case 'ververs': return [k('kaart'), '\u21bb'];
    case 'hergooi': return [k('steen'), '\u21bb'];
    case 'punt': {
      const w = { rij: k(`r${op.x}`), hand: k('kaart'), idee: k('idee'), kortste: 'kortste rij', citaten: `${op.per} citaten`, boekenHier: k('boek'), boeken: `${op.per} boeken`, tradities: 'traditie' }[op.wat];
      return [k('punt'), `${op.n || 1} /`, w];
    }
    default: return [];
  }
}
