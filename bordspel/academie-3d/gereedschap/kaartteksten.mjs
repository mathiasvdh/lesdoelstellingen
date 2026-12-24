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
const VAN_WOORD = new Map(TEKENS.map(([c, w]) => [vorm(w), c]));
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
// Harde spaties, regeleinden en dubbele spaties worden een gewone spatie.
const schoon = (t) => String(t).normalize('NFC').replace(/_x000D_/g, '').replace(/[\u0000-\u001f\u007f\u00a0\u2028\u2029\u202f\ufeff]+/g, ' ').replace(/ {2,}/g, ' ').trim();
const kopVorm = (c) => (c ? vorm(schoon(String(c[1]).split(/\r?\n/)[0])) : '');

// Een cel uit de Excel als tekst. Geeft [tekst, fout].
function celtekst(c) {
  if (!c) return ['', null];
  const [soort, v] = c;
  if (soort === 's' || soort === 'n') return [schoon(v), null];
  return ['', { d: 'hier staat een datum. Maak de cel op als Tekst en typ de tekst opnieuw.', f: 'hier staat een formule. Typ de tekst zelf.', e: `hier staat een foutmelding van Excel (${v}). Typ de tekst opnieuw.`, b: 'hier staat WAAR of ONWAAR als waarde. Maak de cel op als Tekst en typ de tekst opnieuw.' }[soort]];
}

// Zoekt op een blad de rij met de koppen: { rij, kolom: Map(kop -> plaats), onbekend }.
function koppen(cellen, blad) {
  const rij = cellen.findIndex((r, i) => i < 15 && r.some((c) => kopVorm(c) === 'nr'));
  if (rij < 0) return null;
  const kent = new Set(['nr', ...blad.kolommen.map((x) => vorm(x.kop))]);
  const kolom = new Map(); const onbekend = [];
  cellen[rij].forEach((c, i) => { const v = kopVorm(c); if (!v) return; if (!kent.has(v)) onbekend.push(schoon(String(c[1]).split(/\r?\n/)[0])); else if (!kolom.has(v)) kolom.set(v, i); });
  return { rij, kolom, onbekend };
}

// Vergelijkt een ingelezen Excel met de teksten van nu. boek: { bladen: [{ naam, cellen }] }, zie kaartteksten.py.
// Het blad Origineel zegt wat er in de Excel stond toen ze gemaakt werd. Enkel wat daarvan verschilt, is door jou veranderd.
export function vergelijk(boek, eigen) {
  const nu = huidig(eigen); const nieuw = { denkers: {}, levenswerken: {}, doelen: {} };
  for (const s of Object.keys(nieuw)) for (const [k, v] of Object.entries(eigen[s] || {})) nieuw[s][k] = { ...v };
  const fouten = []; const letop = []; const wijzigingen = []; let stondErAl = 0;
  const vind = (naam) => boek.bladen.find((b) => vorm(b.naam) === vorm(naam));
  const oer = vind('Origineel'); const oud = new Map(); let heeftOud = false;
  if (oer && oer.cellen.length) {
    // Rij 1 heeft koppen als 'Denkers|nr' en 'Denkers|kernidee', daaronder een kaart per rij.
    const kop = oer.cellen[0].map((c) => (c ? String(c[1]) : ''));
    kop.forEach((h, i) => {
      const [bladnaam, veld] = h.split('|'); if (!veld || veld === 'nr') return;
      const n = kop.indexOf(`${bladnaam}|nr`); if (n < 0) return;
      for (const r of oer.cellen.slice(1)) if (r[n]) { oud.set(`${bladnaam}|${Number(r[n][1])}|${veld}`, celtekst(r[i])[0]); heeftOud = true; }
    });
  }
  if (!BLADEN.some((b) => vind(b.naam))) return { fouten: ['Dit lijkt niet het bestand met de kaartteksten: de bladen Denkers, Krachten, Levenswerken en Paradigmaverschuivingen staan er niet in.'], letop, wijzigingen, eigen };

  for (const b of BLADEN) {
    const blad = vind(b.naam);
    if (!blad) { letop.push(`Het blad ${b.naam} staat niet in het bestand. Die teksten blijven zoals ze zijn.`); continue; }
    const K = koppen(blad.cellen, b);
    if (!K) { fouten.push(`${b.naam}: ik vind de rij met de koppen niet. Zet boven de nummers opnieuw de kop Nr.`); continue; }
    const tekstkolommen = b.kolommen.filter((x) => x.k);
    const mist = tekstkolommen.filter((x) => !K.kolom.has(vorm(x.kop)));
    for (const x of mist) (K.onbekend.length ? fouten : letop).push(K.onbekend.length ? `${b.naam}: ik vind de kolom ${x.kop} niet, wel ${K.onbekend.map((o) => `"${o}"`).join(' en ')}. Zet de oude kop terug.` : `${b.naam}: de kolom ${x.kop} is weg. Die teksten blijven zoals ze zijn.`);
    const nk = K.kolom.get('nr'); const gezien = new Map(); const gelezen = [];
    blad.cellen.forEach((r, i) => {
      if (i <= K.rij) return;
      const gevuld = tekstkolommen.some((x) => r[K.kolom.get(vorm(x.kop))]);
      const [nrT] = celtekst(r[nk]); const nr = /^\d+([.,]0+)?$/.test(nrT) ? parseInt(nrT, 10) : null;
      if (nr === null) { if (gevuld) fouten.push(`${b.naam}, rij ${i + 1}: er staat geen geldig nummer in de kolom Nr.`); return; }
      const s = sleutelVan(b.soort, nr);
      if (s === undefined) { if (gevuld) fouten.push(`${b.naam}, rij ${i + 1}: nummer ${nr} bestaat niet. Een kaart toevoegen kan niet met dit bestand.`); return; }
      if (gezien.has(nr)) { fouten.push(`${b.naam}: nummer ${nr} staat er twee keer, op rij ${gezien.get(nr)} en rij ${i + 1}.`); return; }
      gezien.set(nr, i + 1);
      gelezen.push([s, nr, i, r]);
    });
    const weg = NRS[b.soort].map((s) => nummer(b.soort, s)).filter((n) => !gezien.has(n));
    if (weg.length) letop.push(`${b.naam}: ${weg.length === 1 ? `nummer ${weg[0]} staat er niet meer in. Die kaart blijft` : `${weg.length} nummers staan er niet meer in (${weg.slice(0, 8).join(', ')}${weg.length > 8 ? ' ...' : ''}). Die kaarten blijven`} zoals ze ${weg.length === 1 ? 'is' : 'zijn'}.`);

    for (const x of tekstkolommen.filter((y) => K.kolom.has(vorm(y.kop)))) {
      const c = K.kolom.get(vorm(x.kop)); const rijen = [];
      for (const [s, nr, i, r] of gelezen) {
        const huidigT = nu[b.soort][s][x.k] ?? '';
        const vroeger = oud.get(`${b.naam}|${nr}|${x.k}`) ?? naarExcel(huidigT);
        const [rauw, celfout] = celtekst(r[c]);
        if (!celfout && rauw === schoon(vroeger)) continue;
        const wie = b.soort === 'denkers' ? nu.denkers[s].naam : nu[b.soort][s].naam;
        rijen.push({ s, nr, cel: `${letters(c)}${i + 1}`, wie, rauw, celfout, vroeger: schoon(vroeger), huidigT });
      }
      // Is een kolom apart gesorteerd, dan staan veel teksten bij de verkeerde kaart.
      if (['naam', 'kort', 'kernidee', 'uitleg', 'waarom'].includes(x.k)) {
        const elders = new Set(rijen.map((y) => y.vroeger).filter(Boolean));
        const wissel = rijen.filter((y) => y.rauw && elders.has(y.rauw));
        if (wissel.length >= 5) { fouten.push(`${b.naam}, kolom ${x.kop}: ${wissel.length} teksten staan bij een andere kaart dan eerst. Is deze kolom apart gesorteerd? Sorteer altijd het hele blad, of begin opnieuw van het vorige bestand.`); continue; }
      }
      for (const y of rijen) {
        const plek = `${b.naam}, cel ${y.cel} (${y.wie}, ${x.kop})`;
        if (y.celfout) { fouten.push(`${plek}: ${y.celfout}`); continue; }
        let [t, fout] = uitExcel(y.rauw, !!x.tekens);
        if (fout) { fouten.push(`${plek}: ${fout}`); continue; }
        if (!t && x.k === 'kort') t = null; // leeg: de korte naam volgt straks uit de naam
        else if (!t && x.moet) { fouten.push(`${plek}: deze cel is leeg. Typ een tekst of zet de oude terug: "${y.vroeger}".`); continue; }
        if (t) {
          const n = naarExcel(t).length;
          if (n > x.max * 1.5) { fouten.push(`${plek}: deze tekst telt ${n} tekens. Er passen er ${x.max}, maak hem korter.`); continue; }
          if (n > x.max) letop.push(`${plek}: ${n} tekens, meer dan de ${x.max} die vlot passen. Het spel toont de tekst, met kleinere letters of afgekort op smalle plaatsen.`);
        }
        wijzigingen.push({ soort: b.soort, blad: b.naam, s: y.s, k: x.k, kop: x.kop, cel: y.cel, wie: y.wie, was: y.huidigT, wordt: t });
      }
    }
  }
  if (!heeftOud) letop.push('Het verborgen blad Origineel ontbreekt. Ik heb alles vergeleken met de teksten die nu in het spel staan.');

  // Een lege korte naam volgt uit de naam zelf.
  for (const w of wijzigingen) if (w.wordt === null) { const n = wijzigingen.find((y) => y.soort === 'denkers' && y.s === w.s && y.k === 'naam'); w.wordt = kortUit(n ? n.wordt : nu.denkers[w.s].naam); }
  const echt = wijzigingen.filter((w) => { if (w.wordt === w.was) { stondErAl++; return false; } return true; });
  for (const w of echt) {
    const e = (nieuw[w.soort][w.s] ||= {});
    if (w.wordt === (OER[w.soort][w.s][w.k] ?? '')) delete e[w.k]; else e[w.k] = w.wordt;
  }
  const straks = huidig(nieuw);
  for (const w of echt) if (w.k === 'naam' && w.soort === 'denkers' && !echt.some((y) => y.s === w.s && y.k === 'kort')) letop.push(`${w.wordt}: de naam is veranderd, de korte naam op het bord blijft "${straks.denkers[w.s].kort}". Pas ook de kolom Korte naam aan als dat anders moet, of maak die cel leeg.`);
  const kort = new Map(); for (const [id, d] of Object.entries(straks.denkers)) kort.set(d.kort, [...(kort.get(d.kort) || []), id]);
  for (const [n, ids] of kort) if (ids.length > 1) letop.push(`De korte naam "${n}" hoort nu bij ${ids.length} denkers (nummers ${ids.join(', ')}). In het logboek zie je dan het verschil niet.`);
  if (spelwaarden(metTeksten(BASIS, nieuw)) !== spelwaarden(BASIS)) throw new Error('Er zou meer veranderen dan tekst. Dat mag niet gebeuren.');
  return { fouten, letop, wijzigingen: echt, stondErAl, eigen: fouten.length ? eigen : netjes(nieuw) };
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
export function leesExcel(bestand, eigen = leesEigen()) {
  let boek;
  try { boek = JSON.parse(python(['lees', bestand])); } catch (e) { if (e.code !== 3) throw e; return { fouten: [e.message], letop: [], wijzigingen: [], eigen }; }
  return vergelijk(boek, eigen);
}

// ---------------------------------------------------------------------------
// Verslag

const veel = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
export function kop({ fouten, wijzigingen }) {
  if (fouten.length) return `Niet verwerkt: ${veel(fouten.length, 'ding', 'dingen')} om na te kijken. Er is niets veranderd.`;
  if (!wijzigingen.length) return 'Er zijn geen teksten veranderd.';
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
  const bestanden = map ? readdirSync(pad).filter((n) => /\.xls[xm]?$/i.test(n) && !/^[~.]/.test(n)).sort((a, b) => (b === path.basename(EXCEL)) - (a === path.basename(EXCEL)) || a.localeCompare(b)).map((n) => path.join(pad, n)) : [pad];
  const uit = { fouten: [], letop: [], wijzigingen: [], eigen, bestanden };
  for (const b of bestanden) {
    const r = leesExcel(b, uit.eigen); const bij = bestanden.length > 1 ? `${path.basename(b)}: ` : '';
    uit.fouten.push(...r.fouten.map((x) => bij + x)); uit.letop.push(...r.letop.map((x) => bij + x)); uit.wijzigingen.push(...r.wijzigingen); uit.eigen = r.eigen;
  }
  return uit;
}

function verwerk(r, pad) {
  const stap = (wat, args) => { const u = spawnSync(wat, args, { cwd: hier('..'), encoding: 'utf8', shell: process.platform === 'win32' }); if (u.status !== 0) throw new Error(`${args.join(' ')} is mislukt:\n${u.stderr || u.stdout}`); };
  if (r.wijzigingen.length) {
    const vorig = readFileSync(EIGEN, 'utf8');
    writeFileSync(EIGEN, `${JSON.stringify(r.eigen, null, 2)}\n`);
    try { stap('node', ['build.mjs']); stap('npm', ['run', 'documenten']); } catch (e) { writeFileSync(EIGEN, vorig); throw e; }
  }
  // De map houdt een enkel bestand over, met de teksten van nu. Wat in de andere stond, zit nu in het spel.
  const over = path.dirname(EXCEL) === path.resolve(pad) ? r.bestanden.filter((b) => path.resolve(b) !== EXCEL) : [];
  if (r.wijzigingen.length || over.length || !existsSync(EXCEL)) maakExcel();
  for (const b of over) rmSync(b);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [wat, ...rest] = process.argv.slice(2);
  const van = (p) => path.resolve(process.env.INIT_CWD || process.cwd(), p); // npm start in de map van het pakket, niet waar jij staat
  const v = rest.indexOf('--verslag'); const bestandVerslag = v < 0 ? null : van(rest.splice(v, 2)[1]);
  try {
    if (wat === 'maak') {
      const uit = maakExcel(rest[0] ? van(rest[0]) : EXCEL);
      console.log(`${path.relative(process.cwd(), uit)}: ${BLADEN.map((b) => `${NRS[b.soort].length} ${b.naam.toLowerCase()}`).join(', ')}`);
    } else if ((wat === 'lees' || wat === 'verwerk') && rest[0]) {
      if (!existsSync(van(rest[0]))) throw new Error(`Ik vind ${rest[0]} niet.`);
      const r = leesAlles(van(rest[0]));
      if (wat === 'verwerk' && !r.fouten.length) verwerk(r, van(rest[0]));
      console.log(verslag(r));
      if (bestandVerslag) appendFileSync(bestandVerslag, verslag(r));
      if (r.fouten.length) process.exitCode = 1;
    } else throw new Error('Kies maak, lees <bestand> of verwerk <bestand>. Bovenaan gereedschap/kaartteksten.mjs staat meer uitleg.');
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
