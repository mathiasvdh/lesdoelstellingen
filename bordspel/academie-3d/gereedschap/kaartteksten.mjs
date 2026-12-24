// Alle teksten van de kaarten in een Excel zetten, en een aangepaste Excel in het spel verwerken.
//   node gereedschap/kaartteksten.mjs maak [uit.xlsx]             maakt de Excel
//   node gereedschap/kaartteksten.mjs lees <bestand of map>       toont wat er zou veranderen
//   node gereedschap/kaartteksten.mjs verwerk <bestand of map>    zet de teksten in het spel en maakt de app, de documenten en de Excel opnieuw
// Met --verslag <pad> komt het verslag ook in dat bestand.
// Enkel teksten kunnen veranderen, zie src/data/teksten.js. Is er iets mis met het bestand, dan verandert er niets.
// Het Excel-werk zelf staat in kaartteksten.py (Python met XlsxWriter en openpyxl).
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { maakAcademie } from '../src/data/set.js';
import { metTeksten } from '../src/data/teksten.js';
import { korteNaam, kortUit } from '../src/data/namen.js';
import { IDEENAAM, IDEESYMBOOL, IDEETEKEN, KENMERK, KLEUR, RIJNAAM, TRADBIJ, TRADNAAM, TRADTEKEN, jaartal, krachtTekst } from '../src/data/tekst.js';

const hier = (p) => fileURLToPath(new URL(p, import.meta.url));
export const EXCEL = hier('../../kaartteksten/kaartteksten.xlsx');
export const EIGEN = hier('../src/data/eigen-teksten.json');
const BASIS = maakAcademie();

// ---------------------------------------------------------------------------
// Tekens: in het spel {W}, in de Excel {Ethiek}. Zo lees je gewoon wat er staat.

export const TEKENS = [
  ...IDEETEKEN.map((c, i) => [c, IDEENAAM[i], `het idee ${IDEENAAM[i]} (${IDEESYMBOOL[i]})`]),
  ['idee', 'idee', 'een idee naar keuze (ster)'],
  ['boek', 'boek', 'een boek'], ['kaart', 'kaart', 'een kaart'], ['steen', 'steen', 'een steen uit de Bibliotheek'],
  ...RIJNAAM.map((n, i) => [`r${i}`, n, `de rij ${n}, met haar naam erbij`]),
  ...TRADTEKEN.map((c, i) => [`t${c}`, TRADBIJ[i], `de traditie, met het woord ${TRADBIJ[i]} erbij`]),
];
const vorm = (t) => t.normalize('NFD').replace(/[\u0300-\u036f\s]/g, '').toLowerCase();
// Ook de naam van de tekening zelf mag: {weegschaal} is {Ethiek}.
const VAN_WOORD = new Map([...IDEETEKEN.map((c, i) => [vorm(IDEESYMBOOL[i]), c]), ['ster', 'idee'], ...TEKENS.map(([c, w]) => [vorm(w), c])]);
const NAAR_WOORD = new Map(TEKENS.map(([c, w]) => [c, w]));

export const naarExcel = (t) => t.replace(/\{(\w+)\}/g, (_, c) => `{${NAAR_WOORD.get(c)}}`);

// Afstand tussen twee woorden, om bij een tikfout het juiste teken voor te stellen.
function afstand(a, b) {
  let r = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); r = n; }
  return r[b.length];
}
// Tekst uit de Excel naar tekst voor het spel. Geeft [tekst, fout].
export function uitExcel(t, tekens = true) {
  if (!/[{}]/.test(t)) return [t, null];
  if (!tekens) return [t, 'tekens tussen accolades werken enkel in de tekst van een kracht en in Wat telt. Haal de accolades weg.'];
  let fout = null;
  const uit = t.replace(/\{([^{}]*)\}/g, (heel, w) => {
    const c = VAN_WOORD.get(vorm(w));
    if (c) return `{${c}}`;
    const dichtst = TEKENS.map(([, x]) => [afstand(vorm(w), vorm(x)), x]).sort((a, b) => a[0] - b[0])[0];
    fout ||= `het teken ${heel} bestaat niet.${dichtst[0] <= 3 ? ` Bedoel je {${dichtst[1]}}?` : ' De lijst met tekens staat op het blad Zo werkt het.'}`;
    return heel;
  });
  if (!fout && /[{}]/.test(uit.replace(/\{\w+\}/g, ''))) fout = 'er staat een accolade te veel of te weinig.';
  return [uit, fout];
}

// ---------------------------------------------------------------------------
// De bladen. max: hoeveel tekens vlot passen, geteld zoals in Excel. moet: mag niet leeg zijn.

const KAART = 'op de kaart'; const GIDS = 'in de Denkersgids';
const kaart = (id) => BASIS.kaarten.find((k) => k.id === id);
const jaren = (k) => `${{ ca: 'ca. ', trad: 'volgens de overlevering ' }[k.ca] || ''}${k.overleden === null ? `geboren in ${jaartal(k.geboren)}` : `${jaartal(k.geboren)} tot ${jaartal(k.overleden)}`}`;
const trap = (b) => (b.per ? `${b.per} ${b.per === 1 ? 'punt' : 'punten'} per stuk` : b.trap.map(([n, v], i, a) => `${i + 1 < a.length ? (a[i + 1][0] - 1 > n ? `${n} tot ${a[i + 1][0] - 1}` : n) : `${n} of meer`}: ${v} punten`).join(', '));

export const BLADEN = [
  { naam: 'Denkers', soort: 'denkers', kleur: '#17434D', kolommen: [
    { k: 'naam', kop: 'Naam', waar: KAART, max: 36, moet: true, breed: 27 },
    { k: 'kort', kop: 'Korte naam', waar: 'op het bord en in je hand', max: 18, breed: 19 },
    { k: 'plaats', kop: 'Geboorteplaats', waar: KAART, max: 50, breed: 27 },
    { k: 'begrip', kop: 'Kernbegrip', waar: KAART, max: 36, moet: true, breed: 25 },
    { k: 'kernidee', kop: 'Kernidee', waar: KAART, max: 120, moet: true, breed: 44 },
    { k: 'uitleg', kop: 'Uitleg', waar: GIDS, max: 350, moet: true, breed: 66 },
    { k: 'stroming', kop: 'Stroming', waar: GIDS, max: 40, breed: 24 },
    { k: 'werk', kop: 'Werk', waar: GIDS, max: 70, breed: 32 },
    { k: 'werkjaar', kop: 'Jaar van dat werk', waar: GIDS, max: 20, breed: 19 },
    { kop: 'Leefjaren', info: (id) => jaren(kaart(id)), breed: 30 },
    { kop: 'Traditie', info: (id) => TRADNAAM[kaart(id).trad], breed: 15 },
    { kop: 'Kenmerken', info: (id) => kaart(id).kenmerk.map((c) => KENMERK[c]).join('; '), breed: 36 },
  ] },
  { naam: 'Krachten', soort: 'denkers', kleur: '#8C3B1F', kolommen: [
    { kop: 'Denker', info: (id, t) => t.naam, breed: 27 },
    { kop: 'Wanneer', info: (id) => KLEUR[kaart(id).kracht.kl].naam, breed: 21, kleuren: 'kracht' },
    { k: 'kracht', kop: 'Tekst van de kracht', waar: KAART, max: 180, moet: true, tekens: true, breed: 74 },
    { k: 'waarom', kop: 'Waarom deze kracht?', waar: KAART, max: 120, breed: 52 },
  ] },
  { naam: 'Levenswerken', soort: 'levenswerken', kleur: '#4A3B7C', kolommen: [
    { k: 'naam', kop: 'Naam', waar: KAART, max: 24, moet: true, breed: 27 },
    { k: 'tekst', kop: 'Wat telt', waar: KAART, max: 75, moet: true, tekens: true, breed: 60 },
    { kop: 'Punten', info: (s) => trap(BASIS.bonussen.find((b) => b.sleutel === s)), breed: 42 },
  ] },
  { naam: 'Paradigmaverschuivingen', soort: 'doelen', kleur: '#4E5B12', kolommen: [
    { k: 'naam', kop: 'Naam', waar: KAART, max: 32, moet: true, breed: 30 },
    { k: 'tekst', kop: 'Wat telt', waar: KAART, max: 60, moet: true, tekens: true, breed: 60 },
  ] },
];
// Een keuze op het blad Zo werkt het. Standaard telt enkel wat in het bestand zelf veranderd is.
export const KEUZE = { vraag: 'Dit komt in het spel', opties: ['Enkel de gele cellen', 'Alle cellen van dit bestand'] };
const KRACHTKLEUR = { bruin: ['#8A5A33', '#FFFFFF'], wit: ['#E9E4D4', '#17303A'], roze: ['#E8799D', '#2C1020'], blauw: ['#1A7C84', '#FFFFFF'], geel: ['#EFC235', '#17303A'] };
const NRS = { denkers: BASIS.kaarten.map((k) => k.id), levenswerken: BASIS.bonussen.map((b) => b.sleutel), doelen: BASIS.doelen.map((d) => d.sleutel) };
const velden = (soort) => BLADEN.filter((b) => b.soort === soort).flatMap((b) => b.kolommen.filter((x) => x.k));
// Denkers hebben een eigen nummer. Bij de andere kaarten is het nummer de plaats in de lijst van set.js.
const nummer = (soort, s) => (soort === 'denkers' ? s : NRS[soort].indexOf(s) + 1);
const sleutelVan = (soort, nr) => (soort === 'denkers' ? NRS.denkers.find((id) => id === nr) : NRS[soort][nr - 1]);

// Alle teksten van een set, per soort en per kaart.
export function teksten(R) {
  return {
    denkers: Object.fromEntries(R.kaarten.map((k) => [k.id, { naam: k.naam, kort: korteNaam(k), plaats: k.plaats, begrip: k.begrip, kernidee: k.kernidee, uitleg: k.uitleg, stroming: k.stroming, werk: k.werk, werkjaar: k.werkjaar, waarom: k.waarom, kracht: krachtTekst(k.kracht) }])),
    levenswerken: Object.fromEntries(R.bonussen.map((b) => [b.sleutel, { naam: b.naam, tekst: b.tekst }])),
    doelen: Object.fromEntries(R.doelen.map((d) => [d.sleutel, { naam: d.naam, tekst: d.tekst }])),
  };
}
const OER = teksten(BASIS);
export const huidig = (eigen) => teksten(metTeksten(BASIS, eigen));

// Alles van een set behalve de teksten: zo is na te kijken dat het spel zelf gelijk bleef.
export function spelwaarden(R) {
  const zonder = (x, weg) => Object.fromEntries(Object.entries(x).filter(([k]) => !weg.includes(k)));
  const kracht = (k) => (k ? zonder(k, ['tekst']) : k);
  return JSON.stringify([
    R.kaarten.map((k) => ({ ...zonder(k, velden('denkers').map((x) => x.k)), kracht: kracht(k.kracht) })),
    R.bonussen.map((b) => zonder(b, ['naam', 'tekst'])), R.doelen.map((d) => zonder(d, ['naam', 'tekst'])), R.tegels, R.zijden,
  ]);
}

// ---------------------------------------------------------------------------
// Maken

// Wat kaartteksten.py nodig heeft om de Excel te tekenen.
export function inhoud(eigen) {
  const nu = huidig(eigen);
  return {
    tekens: TEKENS.map(([, w, uitleg]) => [`{${w}}`, uitleg]),
    keuze: KEUZE,
    bladen: BLADEN.map((b) => ({
      naam: b.naam, kleur: b.kleur,
      kolommen: [{ kop: 'Nr', soort: 'nr', breed: 7 }, ...b.kolommen.map((x) => (x.k
        ? { k: x.k, kop: x.kop, onder: `${x.waar}, hoogstens ${x.max} tekens`, soort: 'tekst', max: x.max, moet: !!x.moet, breed: x.breed }
        : { kop: x.kop, onder: 'ter info', soort: 'info', breed: x.breed, kleuren: x.kleuren ? Object.fromEntries(Object.entries(KRACHTKLEUR).map(([kl, v]) => [KLEUR[kl].naam, v])) : null }))],
      rijen: NRS[b.soort].map((s) => [nummer(b.soort, s), ...b.kolommen.map((x) => (x.k ? naarExcel(nu[b.soort][s][x.k] ?? '') : x.info(s, nu[b.soort][s])))]),
    })),
  };
}

function python(args, invoer) {
  const r = spawnSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['-I', hier('./kaartteksten.py'), ...args], { input: invoer, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.error) throw new Error(`Python start niet (${r.error.message}). Installeer Python 3.`);
  if (/ModuleNotFoundError/.test(r.stderr)) throw new Error('Er ontbreekt iets voor Python. Voer eerst uit: pip install XlsxWriter openpyxl');
  if (r.status !== 0) throw Object.assign(new Error(r.stderr.trim().split('\n').at(-1)), { code: r.status });
  return r.stdout;
}
export function maakExcel(uit = EXCEL, eigen = leesEigen()) {
  mkdirSync(path.dirname(uit), { recursive: true });
  python(['maak', uit], JSON.stringify(inhoud(eigen)));
  return uit;
}
export const leesEigen = (p = EIGEN) => JSON.parse(readFileSync(p, 'utf8'));

// ---------------------------------------------------------------------------
// Inlezen

const letters = (c) => { let s = ''; for (let n = c + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };
// Onzichtbare tekens gaan weg. Harde spaties, regeleinden en dubbele spaties worden een gewone spatie.
// Een teken dat niet in een Excel-bestand mag, staat er als _x000B_ in.
const schoon = (t) => String(t).normalize('NFC').replace(/_x00(0[0-9a-f]|1[0-9a-f]|7f)_/gi, ' ').replace(/[\u00ad\u200b\u2060\ufeff]/g, '')
  .replace(/[\u0000-\u001f\u007f\u00a0\u2028\u2029\u202f]+/g, ' ').replace(/ {2,}/g, ' ').trim();
const kort40 = (t) => (t.length > 40 ? `${t.slice(0, 38)}...` : t);
const opsom = (xs, n = 5) => (xs.length < 2 ? xs.join('') : xs.length > n ? `${xs.slice(0, n).join(', ')} en nog ${xs.length - n}` : `${xs.slice(0, -1).join(', ')} en ${xs.at(-1)}`);
const tekstkolommen = (b) => b.kolommen.filter((x) => x.k);

// Een cel uit de Excel als tekst. Geeft [tekst, fout].
function celtekst(c) {
  if (!c) return ['', null];
  const [soort, v] = c;
  if (soort === 's' || soort === 'n') return [schoon(v), null];
  return ['', { d: 'hier staat een datum. Maak de cel op als Tekst en typ de tekst opnieuw.', f: 'hier staat een formule. Typ de tekst zelf.', e: `hier staat een foutmelding van Excel (${v}). Typ de tekst opnieuw.`, b: 'hier staat WAAR of ONWAAR als waarde. Maak de cel op als Tekst en typ de tekst opnieuw.' }[soort]];
}

// De rij met de koppen is de rij waarin Nr staat. Van een kop telt enkel de eerste regel.
const kopTekst = (c) => (c ? schoon(String(c[1]).split(/\r?\n/)[0]) : '');
const kopRij = (cellen) => cellen.findIndex((r, i) => i < 15 && r.some((c) => vorm(kopTekst(c)) === 'nr'));
const koppenVan = (b) => ['nr', ...b.kolommen.map((x) => vorm(x.kop))];
// Op welk blad lijkt een blad met een andere naam? Op dat met de meeste koppen, als ze er allemaal op staan.
function lijktOp(cellen) {
  const er = new Set((cellen[kopRij(cellen)] ?? []).map((c) => vorm(kopTekst(c))));
  return [...BLADEN].sort((a, b) => b.kolommen.length - a.kolommen.length).find((b) => koppenVan(b).every((k) => er.has(k)));
}

// Zoekt op een blad welke kaart op welke rij staat: { kolom: Map(kop -> plaats), rijen: [[sleutel, nummer, rij, cellen]], fouten, letop }.
function leesBlad({ naam, cellen }, b, nu) {
  const fouten = []; const letop = []; const kolom = new Map(); const rijen = [];
  const boven = kopRij(cellen);
  if (boven < 0) return { kolom, rijen, letop, fouten: [`${naam}: ik vind de rij met de koppen niet. Zet boven de nummers opnieuw de kop Nr.`] };
  const eigen = []; const dubbel = new Map();
  cellen[boven].forEach((c, i) => {
    const v = vorm(kopTekst(c)); if (!v) return;
    if (!koppenVan(b).includes(v)) eigen.push(`"${kopTekst(c)}"`); else if (!kolom.has(v)) kolom.set(v, i); else dubbel.set(v, i);
  });
  for (const x of tekstkolommen(b)) {
    const v = vorm(x.kop);
    if (dubbel.has(v)) fouten.push(`${naam}: de kolom ${x.kop} staat er twee keer, in ${letters(kolom.get(v))} en ${letters(dubbel.get(v))}. Hou er een over.`);
    if (kolom.has(v)) continue;
    if (eigen.length) fouten.push(`${naam}: ik vind de kolom ${x.kop} niet, wel ${opsom(eigen)}. Zet de oude kop terug.`); else letop.push(`${naam}: de kolom ${x.kop} is weg. Die teksten blijven zoals ze zijn.`);
  }
  if (eigen.length && !fouten.length) letop.push(`${naam}: ${eigen.length === 1 ? 'de kolom' : 'de kolommen'} ${opsom(eigen)} lees ik niet. In het nieuwe bestand ${eigen.length === 1 ? 'staat die' : 'staan die'} er niet meer bij.`);

  const gezien = new Map(); const zonder = [];
  cellen.forEach((r, i) => {
    if (i <= boven) return;
    const inhoudVan = tekstkolommen(b).map((x) => r[kolom.get(vorm(x.kop))]).find(Boolean);
    const [nrT] = celtekst(r[kolom.get('nr')]); const nr = /^\d+([.,]0+)?$/.test(nrT) ? parseInt(nrT, 10) : null;
    if (nr === null) { if (inhoudVan) zonder.push([i + 1, kort40(celtekst(inhoudVan)[0])]); return; }
    const s = sleutelVan(b.soort, nr);
    if (s === undefined) { if (inhoudVan) fouten.push(`${naam}, rij ${i + 1}: nummer ${nr} bestaat niet. Een kaart toevoegen kan niet met dit bestand.`); return; }
    if (gezien.has(nr)) { fouten.push(`${naam}: nummer ${nr} staat er twee keer, op rij ${gezien.get(nr)} en rij ${i + 1}.`); return; }
    gezien.set(nr, i + 1);
    rijen.push([s, nr, i, r]);
  });
  const weg = NRS[b.soort].filter((s) => !gezien.has(nummer(b.soort, s))).map((s) => `${nummer(b.soort, s)} (${nu[b.soort][s].naam})`);
  // Staan alle nummers er nog, dan is een rij zonder nummer geen kaart maar een eigen notitie.
  for (const [i, t] of zonder) (weg.length ? fouten : letop).push(`${naam}, rij ${i}: ${weg.length ? 'er staat geen geldig nummer in de kolom Nr.' : `hier staat ${t ? `"${t}"` : 'iets'} zonder nummer. Die rij telt niet mee.`}`);
  if (weg.length) letop.push(`${naam}: ${weg.length === 1 ? `nummer ${weg[0]} staat er niet meer in. Die kaart blijft zoals ze is.` : `${weg.length} nummers staan er niet meer in: ${opsom(weg)}. Die kaarten blijven zoals ze zijn.`}`);
  return { kolom, rijen, fouten, letop };
}

// Het blad Origineel: de teksten van toen de Excel gemaakt werd, als Map('Denkers|7|kernidee' -> tekst). Rij 1 heeft
// koppen als 'Denkers|nr' en 'Denkers|kernidee', daaronder een kaart per rij.
function leesOrigineel(blad) {
  const oud = new Map(); const boven = (blad?.cellen[0] ?? []).map((c) => (c ? String(c[1]) : ''));
  boven.forEach((h, i) => {
    const [bladnaam, veld] = h.split('|'); const n = boven.indexOf(`${bladnaam}|nr`);
    if (!veld || veld === 'nr' || n < 0) return;
    for (const r of blad.cellen.slice(1)) if (r[n]) oud.set(`${bladnaam}|${Number(r[n][1])}|${veld}`, celtekst(r[i])[0]);
  });
  return oud;
}
// Koos de gebruiker op het blad Zo werkt het dat alle cellen tellen?
const allesTelt = (blad) => (blad?.cellen ?? []).some((r) => {
  const i = r.findIndex((c) => c && vorm(schoon(c[1])) === vorm(KEUZE.vraag));
  return i >= 0 && vorm(schoon(r.slice(i + 1).find(Boolean)?.[1] ?? '')).startsWith('alle');
});

// Hoeveel teksten van een kolom staan nu bij een andere kaart? Zo valt op dat een kolom apart gesorteerd is, of dat de
// rest opschoof toen iemand een cel verwijderde. Enkel teksten die eerst bij een enkele kaart stonden, tellen mee.
function verhuisd(cellen) {
  const keer = new Map(); for (const y of cellen) keer.set(y.oer, (keer.get(y.oer) || 0) + 1);
  const anders = cellen.filter((y) => y.rauw !== y.oer); const los = new Set(anders.filter((y) => keer.get(y.oer) === 1).map((y) => y.oer));
  return new Set(anders.filter((y) => y.rauw && los.has(y.rauw)).map((y) => y.rauw)).size;
}

// Vergelijkt een ingelezen Excel met de teksten van nu. boek: { bladen: [{ naam, cellen }] }, zie kaartteksten.py.
// Het blad Origineel zegt wat er in de Excel stond toen ze gemaakt werd. Enkel wat daarvan verschilt, is door jou
// veranderd, tenzij je op het blad Zo werkt het kiest dat alle cellen tellen.
// start: de teksten voor er een bestand gelezen werd, als er meer bestanden na elkaar komen.
export function vergelijk(boek, eigen, start = eigen) {
  const nu = huidig(eigen); const begin = start === eigen ? nu : huidig(start); const nieuw = { denkers: {}, levenswerken: {}, doelen: {} };
  for (const s of Object.keys(nieuw)) for (const [k, v] of Object.entries(eigen[s] || {})) nieuw[s][k] = { ...v };
  const fouten = []; const letop = []; const wijzigingen = []; const ouder = []; let stondErAl = 0;
  const vind = (naam) => boek.bladen.find((b) => vorm(b.naam) === vorm(naam));
  const oud = leesOrigineel(vind('Origineel')); const alles = allesTelt(vind('Zo werkt het'));

  // Een blad met een andere naam geldt als het echte er niet meer is. Anders is het een kopie.
  const bladen = new Map(BLADEN.map((b) => [b, vind(b.naam)])); const kopieen = [];
  for (const x of boek.bladen) {
    const b = [...bladen.values()].includes(x) ? null : lijktOp(x.cellen);
    if (!b) continue;
    if (bladen.get(b)) kopieen.push([x, b]); else { bladen.set(b, x); letop.push(`Het blad "${x.naam}" lees ik als ${b.naam}.`); }
  }
  if (![...bladen.values()].some(Boolean)) return { fouten: ['Dit lijkt niet het bestand met de kaartteksten: de bladen Denkers, Krachten, Levenswerken en Paradigmaverschuivingen staan er niet in.'], letop, wijzigingen, stondErAl, eigen };
  if (alles) letop.push('Alle cellen van dit bestand tellen mee, ook de witte. Zo is het gekozen op het blad Zo werkt het.');

  const oorspronkelijk = (b, s, nr, k) => schoon(oud.get(`${b.naam}|${nr}|${k}`) ?? naarExcel(nu[b.soort][s][k] ?? ''));
  const wit = new Set(); // cellen waar nog de oorspronkelijke tekst staat
  for (const b of BLADEN) {
    const blad = bladen.get(b);
    if (!blad) { letop.push(`Het blad ${b.naam} staat niet in het bestand. Die teksten blijven zoals ze zijn.`); continue; }
    const L = leesBlad(blad, b, nu); fouten.push(...L.fouten); letop.push(...L.letop);
    for (const x of tekstkolommen(b).filter((y) => L.kolom.has(vorm(y.kop)))) {
      const c = L.kolom.get(vorm(x.kop));
      const cellen = L.rijen.map(([s, nr, i, r]) => {
        const [rauw, celfout] = celtekst(r[c]); const huidigT = nu[b.soort][s][x.k] ?? '';
        return { s, nr, rauw, celfout, huidigT, oer: oorspronkelijk(b, s, nr, x.k), cel: `${letters(c)}${i + 1}`, wie: nu[b.soort][s].naam };
      });
      const weg = verhuisd(cellen);
      if (weg >= 5) { fouten.push(`${blad.naam}, kolom ${x.kop}: ${weg} teksten staan bij een andere kaart dan eerst. Is deze kolom apart gesorteerd, of is er een cel verwijderd waardoor de rest opschoof? Maak dat ongedaan of begin opnieuw van het vorige bestand. Het hele blad sorteren mag wel.`); continue; }
      for (const y of cellen) {
        const plek = `${blad.naam}, cel ${y.cel} (${y.wie}, ${x.kop})`;
        const isWit = !y.celfout && y.rauw === y.oer; if (isWit) wit.add(`${b.naam}|${y.nr}|${x.k}`);
        if (isWit && !alles) { const t = naarExcel(begin[b.soort][y.s][x.k] ?? ''); if (schoon(t) !== y.oer) ouder.push([plek, t]); continue; }
        if (y.celfout) { fouten.push(`${plek}: ${y.celfout}`); continue; }
        if (alles && y.rauw === schoon(naarExcel(y.huidigT))) continue;
        let [t, fout] = uitExcel(y.rauw, !!x.tekens);
        if (fout) { fouten.push(`${plek}: ${fout}`); continue; }
        if (!t && x.k === 'kort') {
          // Een lege korte naam volgt uit de naam, ook als die in ditzelfde bestand verandert.
          t = kortUit(wijzigingen.find((w) => w.soort === 'denkers' && w.s === y.s && w.k === 'naam')?.wordt ?? nu.denkers[y.s].naam);
          if (t.length > x.max * 1.5) { fouten.push(`${plek}: deze cel is leeg, en uit de naam kan ik geen korte naam halen ("${t}" is te lang). Typ er zelf een van hoogstens ${x.max} tekens.`); continue; }
        } else if (!t && x.moet) { fouten.push(`${plek}: deze cel is leeg. Typ een tekst of zet de oude terug: "${y.oer}".`); continue; }
        if (t === y.huidigT) { stondErAl++; continue; }
        const n = naarExcel(t).length;
        if (n > x.max * 1.5) { fouten.push(`${plek}: deze tekst telt ${n} tekens. Er passen er ${x.max}, maak hem korter.`); continue; }
        if (n > x.max) letop.push(`${plek}: ${n} tekens, meer dan de ${x.max} die vlot passen. Het spel toont de tekst, met kleinere letters of afgekort op smalle plaatsen.`);
        wijzigingen.push({ soort: b.soort, blad: b.naam, s: y.s, k: x.k, kop: x.kop, cel: y.cel, wie: y.wie, was: y.huidigT, wordt: t });
      }
    }
  }
  // Enkel het echte blad telt. Staat er op een kopie werk dat daar niet op staat, dan zou dat verloren gaan.
  for (const [x, b] of kopieen) {
    const L = leesBlad(x, b, nu); const hier = [];
    for (const y of tekstkolommen(b)) {
      const c = L.kolom.get(vorm(y.kop));
      for (const [s, nr, i, r] of L.rijen) { const [t] = celtekst(r[c]); if (t && t !== oorspronkelijk(b, s, nr, y.k) && wit.has(`${b.naam}|${nr}|${y.k}`)) hier.push(`${letters(c)}${i + 1}`); }
    }
    if (hier.length) fouten.push(`Het blad "${x.naam}" is een kopie met aangepaste teksten die niet op het blad ${bladen.get(b).naam} staan: ${hier.length === 1 ? 'cel' : 'cellen'} ${opsom(hier)}. Zet ze daar over of verwijder de kopie.`);
  }
  if (!oud.size) letop.push('Het verborgen blad Origineel ontbreekt. Ik heb alles vergeleken met de teksten die nu in het spel staan.');

  for (const w of wijzigingen) {
    const e = (nieuw[w.soort][w.s] ||= {});
    if (w.wordt === (OER[w.soort][w.s][w.k] ?? '')) delete e[w.k]; else e[w.k] = w.wordt;
  }
  const straks = huidig(nieuw); const nieuweKorte = (id) => wijzigingen.some((y) => y.soort === 'denkers' && y.k === 'kort' && String(y.s) === String(id));
  for (const w of wijzigingen) if (w.k === 'naam' && w.soort === 'denkers' && !nieuweKorte(w.s)) letop.push(`${w.wordt}: de naam is veranderd, de korte naam op het bord blijft "${straks.denkers[w.s].kort}". Pas ook de kolom Korte naam aan als dat anders moet, of maak die cel leeg.`);
  const kort = new Map(); for (const [id, d] of Object.entries(straks.denkers)) kort.set(d.kort, [...(kort.get(d.kort) || []), id]);
  for (const [n, ids] of kort) if (ids.length > 1 && ids.some(nieuweKorte)) letop.push(`De korte naam "${n}" hoort nu bij ${ids.length} denkers (nummers ${opsom(ids)}). In het logboek zie je dan het verschil niet.`);

  // Witte cellen waar het spel intussen iets anders heeft: het bestand is ouder, of je zette er een tekst terug.
  let verouderd = false;
  if (ouder.length) {
    const wat = ouder.length === 1 ? `${ouder[0][0]}: deze cel is wit, maar in het spel staat intussen ${ouder[0][1] ? `"${ouder[0][1]}"` : 'niets'}. Dat blijft zo.`
      : `${ouder.length} cellen zijn wit, maar in het spel staat er intussen een andere tekst. Dat blijft zo. Het gaat om ${opsom(ouder.map(([p]) => p.replace(', cel ', ' ')))}.`;
    const terug = `Wil je toch de tekst van dit bestand, kies dan op het blad Zo werkt het bij "${KEUZE.vraag}" voor "${KEUZE.opties[1]}".`;
    verouderd = !fouten.length && !wijzigingen.length;
    (verouderd ? fouten : letop).push(`${verouderd ? 'Ik vind niets nieuws in dit bestand. ' : ''}${wat} ${terug}`);
  }
  if (spelwaarden(metTeksten(BASIS, nieuw)) !== spelwaarden(BASIS)) throw new Error('Er zou meer veranderen dan tekst. Dat mag niet gebeuren.');
  return { fouten, letop, wijzigingen, stondErAl, verouderd, eigen: fouten.length ? eigen : netjes(nieuw) };
}

// Vaste volgorde en geen lege vakken, zodat een wijziging in git goed te lezen is.
export function netjes(eigen) {
  const uit = {};
  for (const soort of ['denkers', 'levenswerken', 'doelen']) {
    uit[soort] = {};
    for (const s of NRS[soort]) {
      const e = Object.fromEntries(velden(soort).map((x) => x.k).filter((k) => typeof eigen[soort]?.[s]?.[k] === 'string').map((k) => [k, eigen[soort][s][k]]));
      if (Object.keys(e).length) uit[soort][s] = e;
    }
  }
  return uit;
}

// Leest een bestand. Geeft hetzelfde als vergelijk, of een fout als het geen Excel is.
export function leesExcel(bestand, eigen = leesEigen(), start = eigen) {
  let boek;
  try { boek = JSON.parse(python(['lees', bestand])); } catch (e) { if (e.code !== 3) throw e; return { fouten: [e.message], letop: [], wijzigingen: [], stondErAl: 0, eigen }; }
  return vergelijk(boek, eigen, start);
}

// ---------------------------------------------------------------------------
// Verslag

const veel = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
export function kop({ fouten, wijzigingen, stondErAl }) {
  if (fouten.length) return `Niet verwerkt: ${veel(fouten.length, 'ding', 'dingen')} om na te kijken. Er is niets veranderd.`;
  if (!wijzigingen.length) return `Er zijn geen teksten veranderd.${stondErAl ? ` ${stondErAl === 1 ? 'De aanpassing' : `De ${stondErAl} aanpassingen`} in dit bestand ${stondErAl === 1 ? 'stond' : 'stonden'} al in het spel.` : ''}`;
  return `${veel(wijzigingen.length, 'tekst', 'teksten')} aangepast op ${veel(new Set(wijzigingen.map((w) => `${w.soort}|${w.s}`)).size, 'kaart', 'kaarten')}. Kosten, punten en werking van de kaarten zijn gelijk gebleven.`;
}
export function verslag(r) {
  const cel = (t) => (t ? naarExcel(t).replace(/([\\|*_`<>[\]])/g, '\\$1') : '(leeg)');
  const d = [`# Kaartteksten\n\n${kop(r)}`];
  if (r.fouten.length) d.push(`## Na te kijken\n\n${r.fouten.map((x) => `- ${x}`).join('\n')}`);
  if (r.letop.length) d.push(`## Let op\n\n${r.letop.map((x) => `- ${x}`).join('\n')}`);
  if (r.wijzigingen.length && !r.fouten.length) d.push(`## Wat er veranderd is\n\n| Kaart | Wat | Was | Wordt |\n|---|---|---|---|\n${r.wijzigingen.map((w) => `| ${cel(w.wie)} | ${w.kop} | ${cel(w.was)} | ${cel(w.wordt)} |`).join('\n')}`);
  return `${d.join('\n\n')}\n`;
}

// ---------------------------------------------------------------------------
// Verwerken

// Leest een bestand, of alle Excel-bestanden in een map, het ene na het andere.
export function leesAlles(pad, eigen = leesEigen()) {
  const map = statSync(pad).isDirectory();
  const bestanden = map ? readdirSync(pad).filter((n) => /\.xls[a-z]?$/i.test(n) && !/^[~.]/.test(n)).sort((a, b) => (b === path.basename(EXCEL)) - (a === path.basename(EXCEL)) || a.localeCompare(b)).map((n) => path.join(pad, n)) : [pad];
  const uit = { fouten: [], letop: [], wijzigingen: [], stondErAl: 0, eigen, bestanden }; const oud = []; const mis = []; const vorige = new Map();
  for (const b of bestanden) {
    const naam = path.basename(b); const bij = bestanden.length > 1 ? `${naam}: ` : '';
    const r = leesExcel(b, uit.eigen, eigen);
    (r.verouderd ? oud : uit.fouten).push(...r.fouten.map((x) => bij + x)); uit.letop.push(...r.letop.map((x) => bij + x));
    if (r.fouten.length && !r.verouderd) mis.push(naam);
    else for (const w of r.wijzigingen) {
      const cel = `${w.soort}|${w.s}|${w.k}`; const v = vorige.get(cel); vorige.set(cel, naam);
      if (v) uit.letop.push(`${w.wie}, ${w.kop}: ${v} en ${naam} hebben elk een andere tekst. Die uit ${naam} geldt.`);
    }
    uit.wijzigingen.push(...r.wijzigingen); uit.stondErAl += r.stondErAl; uit.eigen = r.eigen;
  }
  // Een bestand zonder iets nieuws houdt de andere bestanden niet tegen.
  (uit.wijzigingen.length ? uit.letop : uit.fouten).push(...oud);
  if (mis.length && bestanden.length > 1) uit.letop.push(`Laad je verbeterde bestand op met dezelfde naam: ${opsom(mis)}. Staat het er al met een andere naam, verwijder dan ${opsom(mis)} uit de map.`);
  return uit;
}

// Staan er in de Excel van de map teksten die nog niet in het spel zitten?
function nietVerwerkt() {
  if (!existsSync(EXCEL)) return false;
  const r = leesExcel(EXCEL); return r.wijzigingen.length > 0 || (r.fouten.length > 0 && !r.verouderd);
}

function verwerk(r, pad) {
  const stap = (wat, args) => { const u = spawnSync(wat, args, { cwd: hier('..'), encoding: 'utf8', shell: process.platform === 'win32' }); if (u.status !== 0) throw new Error(`${args.join(' ')} is mislukt:\n${u.stderr || u.stdout}`); };
  const erbij = r.bestanden.some((b) => path.resolve(b) === EXCEL);
  if (r.wijzigingen.length) {
    if (!erbij && nietVerwerkt()) r.letop.push('In de map kaartteksten stond nog een ander bestand met teksten die niet in het spel zitten. Dat is nu vervangen. Op GitHub vind je het terug bij History.');
    const vorig = readFileSync(EIGEN, 'utf8');
    writeFileSync(EIGEN, `${JSON.stringify(r.eigen, null, 2)}\n`);
    // De app komt laatst: mislukt er iets, dan blijft die zoals ze was.
    try { stap('npm', ['run', 'documenten']); stap('node', ['build.mjs']); } catch (e) {
      writeFileSync(EIGEN, vorig); try { stap('npm', ['run', 'documenten']); } catch { /* dan staat in de fout hieronder genoeg */ }
      throw e;
    }
  }
  // De map houdt een enkel bestand over, met de teksten van nu. Wat in de andere stond, zit nu in het spel.
  const over = path.dirname(EXCEL) === path.resolve(pad) ? r.bestanden.filter((b) => path.resolve(b) !== EXCEL) : [];
  if (r.wijzigingen.length || erbij || over.length || !existsSync(EXCEL)) maakExcel();
  for (const b of over) rmSync(b);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [wat, ...rest] = process.argv.slice(2);
  const van = (p) => path.resolve(process.env.INIT_CWD || process.cwd(), p); // npm start in de map van het pakket, niet waar jij staat
  const v = rest.indexOf('--verslag'); const bestandVerslag = v < 0 ? null : van(rest.splice(v, 2)[1]);
  const schrijf = (t) => { if (bestandVerslag) appendFileSync(bestandVerslag, t); };
  try {
    if (wat === 'maak') {
      if (!rest[0] && nietVerwerkt()) throw new Error('In de Excel in de map kaartteksten staan teksten die nog niet in het spel zitten. Voer eerst uit: npm run teksten -- ../kaartteksten\nIs er niets in te verwerken, haal het bestand dan weg en probeer opnieuw.');
      const uit = maakExcel(rest[0] ? van(rest[0]) : EXCEL);
      console.log(`${path.relative(process.cwd(), uit)}: ${BLADEN.map((b) => `${NRS[b.soort].length} ${b.naam.toLowerCase()}`).join(', ')}`);
    } else if ((wat === 'lees' || wat === 'verwerk') && rest[0]) {
      if (!existsSync(van(rest[0]))) throw new Error(`Ik vind ${rest[0]} niet.`);
      const r = leesAlles(van(rest[0]));
      if (wat === 'verwerk' && !r.fouten.length) verwerk(r, van(rest[0]));
      console.log(verslag(r));
      schrijf(verslag(r));
      if (r.fouten.length) process.exitCode = 1;
    } else throw new Error('Kies maak, lees <bestand> of verwerk <bestand>. Bovenaan gereedschap/kaartteksten.mjs staat meer uitleg.');
  } catch (e) { console.error(e.message); schrijf(`# Kaartteksten\n\nHet verwerken is mislukt. Er is niets veranderd.\n\n\`\`\`\n${e.message}\n\`\`\`\n`); process.exitCode = 1; }
}
