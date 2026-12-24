// Kaartteksten uit de Excel: enkel tekst verandert, en een fout in het bestand verandert niets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { maakAcademie } from '../src/data/set.js';
import { metTeksten } from '../src/data/teksten.js';
import { korteNaam } from '../src/data/namen.js';
import { krachtTekst, platteTekst } from '../src/data/tekst.js';
import { BLADEN, EXCEL, KEUZE, TEKENS, huidig, inhoud, kop, leesAlles, leesEigen, leesExcel, maakExcel, naarExcel, netjes, spelwaarden, uitExcel, vergelijk, verslag } from '../gereedschap/kaartteksten.mjs';

const BASIS = maakAcademie();
const LEEG = { denkers: {}, levenswerken: {}, doelen: {} };
const cel = (v) => (v === '' || v === null ? null : [typeof v === 'number' ? 'n' : 's', String(v)]);

// De cellen zoals kaartteksten.py ze geeft, zonder dat er een Excel aan te pas komt.
function boek(eigen = LEEG) {
  const d = inhoud(eigen); const oer = [];
  const bladen = d.bladen.map((b) => {
    const breed = (oer[0] ||= []).length; const t = b.kolommen.map((k, i) => (k.soort === 'tekst' ? i : -1)).filter((i) => i >= 0);
    const zet = (r, c, v) => { const rij = (oer[r] ||= []); while (rij.length < c) rij.push(null); rij[c] = cel(v); };
    zet(0, breed, `${b.naam}|nr`); t.forEach((i, j) => zet(0, breed + 1 + j, `${b.naam}|${b.kolommen[i].k}`));
    b.rijen.forEach((r, n) => { zet(n + 1, breed, r[0]); t.forEach((i, j) => zet(n + 1, breed + 1 + j, r[i])); });
    return { naam: b.naam, cellen: [b.kolommen.map((k) => cel(k.onder ? `${k.kop}\n${k.onder}` : k.kop)), ...b.rijen.map((r) => r.map(cel))] };
  });
  return { bladen: [{ naam: 'Zo werkt het', cellen: [[], [null, cel('De Academie')]] }, ...bladen, { naam: 'Origineel', cellen: oer }] };
}
const blad = (b, naam) => b.bladen.find((x) => x.naam === naam).cellen;
const kol = (b, naam, k) => blad(b, naam)[0].findIndex((c) => c && c[1].split('\n')[0] === k);
const zet = (b, naam, nr, k, v) => { blad(b, naam).find((r) => r[0]?.[1] === String(nr))[kol(b, naam, k)] = Array.isArray(v) ? v : cel(v); return b; };
const fout = (b, woord, n = 1) => {
  const r = vergelijk(b, LEEG);
  assert.equal(r.fouten.length, n, JSON.stringify(r.fouten)); assert.match(r.fouten[0], woord); assert.deepEqual(r.eigen, LEEG);
  assert.match(kop(r), /Er is niets veranderd/);
};

test('een ongewijzigde Excel verandert niets', () => {
  const r = vergelijk(boek(), LEEG);
  assert.deepEqual([r.fouten, r.letop, r.wijzigingen, r.eigen], [[], [], [], LEEG]);
  assert.equal(kop(r), 'Er zijn geen teksten veranderd.');
});

test('elke kolom met tekst komt op de kaart en het spel zelf blijft gelijk', () => {
  const b = boek(); let n = 0;
  for (const x of BLADEN) for (const k of x.kolommen.filter((y) => y.k)) blad(b, x.naam).slice(1).forEach((r, i) => { r[kol(b, x.naam, k.kop)] = cel(`${k.k.slice(0, 3)} ${i}${k.tekens ? ' {boek}' : ''}`); n++; });
  const r = vergelijk(b, LEEG);
  assert.deepEqual(r.fouten, []); assert.equal(r.wijzigingen.length, n); assert.equal(n, 170 * 11 + 26 * 2 + 16 * 2);
  const R = metTeksten(BASIS, r.eigen);
  assert.equal(spelwaarden(R), spelwaarden(BASIS));
  R.kaarten.forEach((k, i) => {
    assert.deepEqual([k.naam, korteNaam(k), k.plaats, k.begrip, k.kernidee, k.uitleg, k.stroming, k.werk, k.werkjaar, k.waarom, krachtTekst(k.kracht)], ['naa', 'kor', 'pla', 'beg', 'ker', 'uit', 'str', 'wer', 'wer', 'waa', 'kra'].map((v) => `${v} ${i}${v === 'kra' ? ' {boek}' : ''}`));
    assert.equal(k.id, BASIS.kaarten[i].id);
  });
  for (const s of ['bonussen', 'doelen']) R[s].forEach((x, i) => { assert.deepEqual([x.naam, x.tekst, x.sleutel], [`naa ${i}`, `tek ${i} {boek}`, BASIS[s][i].sleutel]); });
  // Met de oude teksten erin is alles weer zoals in de basis, en blijft er niets achter.
  assert.deepEqual(vergelijk(zonderOrigineel(boek()), r.eigen).eigen, LEEG);
});
const zonderOrigineel = (b) => ({ bladen: b.bladen.filter((x) => x.naam !== 'Origineel') });

test('sorteren mag, ook met een ander opschrift erboven', () => {
  const b = boek();
  for (const naam of ['Denkers', 'Krachten']) { const c = blad(b, naam); const kopRij = c.shift(); c.reverse(); c.unshift(kopRij); }
  blad(b, 'Levenswerken').unshift([cel('Mijn titel')]);
  const r = vergelijk(b, LEEG); assert.deepEqual([r.fouten, r.wijzigingen], [[], []]);
});

test('fouten in het bestand: een duidelijke melding en geen enkele wijziging', () => {
  const goed = () => zet(boek(), 'Denkers', 1, 'Kernidee', 'Alles is water.'); // staat er telkens bij: ook dat mag dan niet doorgaan
  fout(zet(goed(), 'Denkers', 4, 'Kernbegrip', ''), /^Denkers, cel E5 \(Heraclitus, Kernbegrip\): deze cel is leeg.*"Alles stroomt"/);
  fout(zet(goed(), 'Krachten', 3, 'Tekst van de kracht', 'Trek 1 {kart}.'), /\{kart\} bestaat niet\. Bedoel je \{kaart\}\?/);
  fout(zet(goed(), 'Krachten', 3, 'Tekst van de kracht', 'Trek 1 {fiets met wielen}.'), /De lijst met tekens staat op het blad Zo werkt het/);
  fout(zet(goed(), 'Krachten', 3, 'Tekst van de kracht', 'Trek 1 {kaart.'), /accolade te veel of te weinig/);
  fout(zet(goed(), 'Denkers', 3, 'Kernidee', 'Trek 1 {kaart}.'), /Haal de accolades weg/);
  fout(zet(goed(), 'Denkers', 3, 'Kernidee', ['f', '']), /formule/);
  fout(zet(goed(), 'Denkers', 3, 'Jaar van dat werk', ['d', '1958-01-01']), /datum/);
  fout(zet(goed(), 'Denkers', 3, 'Kernidee', ['e', '#NAAM?']), /foutmelding van Excel \(#NAAM\?\)/);
  fout(zet(goed(), 'Denkers', 3, 'Kernidee', 'a'.repeat(200)), /telt 200 tekens. Er passen er 120/);
  fout(zet(goed(), 'Denkers', 3, 'Nr', 4), /nummer 4 staat er twee keer, op rij 4 en rij 5/);
  fout(zet(goed(), 'Denkers', 3, 'Nr', 999), /nummer 999 bestaat niet/);
  fout(zet(goed(), 'Denkers', 3, 'Nr', ''), /rij 4: er staat geen geldig nummer/);
  const k = goed(); blad(k, 'Denkers')[0][kol(k, 'Denkers', 'Kernidee')] = cel('Idee'); fout(k, /ik vind de kolom Kernidee niet, wel "Idee"/);
  fout({ bladen: [{ naam: 'Blad1', cellen: [[cel('hallo')]] }] }, /niet het bestand met de kaartteksten/);
  const z = goed(); blad(z, 'Denkers')[0][0] = null; fout(z, /de rij met de koppen niet/);
});

test('wat weg is, blijft zoals het was', () => {
  const b = zet(boek(), 'Denkers', 1, 'Kernidee', 'Alles is water.');
  blad(b, 'Denkers').splice(5, 1); b.bladen.splice(b.bladen.findIndex((x) => x.naam === 'Krachten'), 1);
  const c = kol(b, 'Denkers', 'Stroming'); for (const r of blad(b, 'Denkers')) r.splice(c, 1);
  const r = vergelijk(b, LEEG);
  assert.deepEqual(r.fouten, []); assert.equal(r.letop.length, 3, JSON.stringify(r.letop));
  assert.deepEqual(r.eigen, { ...LEEG, denkers: { 1: { kernidee: 'Alles is water.' } } });
});

test('een oudere Excel zet geen nieuwere teksten terug', () => {
  const oud = zet(boek(), 'Denkers', 1, 'Kernidee', 'Alles is water.');
  const nu = { ...LEEG, denkers: { 1: { uitleg: 'Nieuwe uitleg.' }, 2: { naam: 'Anaximandros' } } };
  assert.deepEqual(vergelijk(oud, nu).eigen, { ...LEEG, denkers: { 1: { kernidee: 'Alles is water.', uitleg: 'Nieuwe uitleg.' }, 2: { naam: 'Anaximandros' } } });
  // Zonder het blad Origineel is dat niet te zien. Dan geldt wat er in de Excel staat, met een melding.
  const r = vergelijk(zonderOrigineel(oud), nu);
  assert.deepEqual(r.eigen, { ...LEEG, denkers: { 1: { kernidee: 'Alles is water.' } } }); assert.match(r.letop.join(' '), /Origineel ontbreekt/);
});

test('een oude tekst terugzetten: het spel blijft zo en dat wordt gezegd, tenzij alle cellen tellen', () => {
  const nu = { ...LEEG, denkers: { 1: { kernidee: 'Alles is water.' } } };
  const r = vergelijk(boek(), nu); // in de Excel staat de oude tekst, verder niets nieuws
  assert.equal(r.verouderd, true); assert.equal(r.fouten.length, 1); assert.deepEqual(r.eigen, nu);
  assert.match(r.fouten[0], /niets nieuws in dit bestand\. Denkers, cel F2 \(Thales van Milete, Kernidee\): deze cel is wit, maar in het spel staat intussen "Alles is water\."\. Dat blijft zo\..*"Alle cellen van dit bestand"/);
  assert.match(vergelijk(boek(), { ...LEEG, denkers: { 1: { kernidee: 'Alles is water.', kort: 'T' } } }).fouten[0], /2 cellen zijn wit.*Denkers C2 \(Thales van Milete, Korte naam\) en Denkers F2 \(Thales van Milete, Kernidee\)\./);
  const s = vergelijk(zet(boek(), 'Denkers', 7, 'Kernidee', 'Nieuw.'), nu);
  assert.deepEqual([s.fouten, s.letop.length, s.verouderd], [[], 1, false]); assert.match(s.letop[0], /cel F2/); assert.deepEqual(s.eigen.denkers, { 1: { kernidee: 'Alles is water.' }, 7: { kernidee: 'Nieuw.' } });
  const kies = (b, t) => { blad(b, 'Zo werkt het').push([null, cel(KEUZE.vraag), null, cel(t)]); return b; };
  assert.equal(vergelijk(kies(boek(), KEUZE.opties[0]), nu).verouderd, true);
  const t = vergelijk(kies(boek(), KEUZE.opties[1]), nu); assert.deepEqual([t.fouten, t.wijzigingen.length, t.eigen], [[], 1, LEEG]);
  // Hetzelfde bestand nog eens: niets te doen, en ook geen fout.
  const u = vergelijk(zet(boek(), 'Denkers', 1, 'Kernidee', 'Alles is water.'), nu);
  assert.deepEqual([u.fouten, u.letop, u.wijzigingen, u.eigen], [[], [], [], nu]); assert.match(kop(u), /geen teksten veranderd\. De aanpassing in dit bestand stond al in het spel/);
});

test('een kolom die apart gesorteerd of opgeschoven is, valt in elke kolom op', () => {
  for (const x of BLADEN) for (const k of x.kolommen.filter((y) => y.k)) for (const hoe of ['sorteer', 'schuif']) {
    const b = boek(); const c = kol(b, x.naam, k.kop); const rijen = blad(b, x.naam).slice(1); const t = rijen.map((r) => r[c] ?? null);
    if (hoe === 'schuif') { t.shift(); t.push(null); } else t.sort((p, q) => (p?.[1] ?? '~').localeCompare(q?.[1] ?? '~'));
    rijen.forEach((r, i) => { r[c] = t[i]; });
    const r = vergelijk(b, LEEG); assert.ok(r.fouten.some((f) => f.startsWith(`${x.naam}, kolom ${k.kop}: `) && /staan bij een andere kaart/.test(f)), `${x.naam} ${k.kop} ${hoe}`); assert.deepEqual(r.eigen, LEEG);
  }
  // Stromingen herverdelen mag, ook met acht namen die al bestaan: die staan telkens bij meer dan een kaart.
  const b = boek(); const keer = new Map(); for (const k of BASIS.kaarten) keer.set(k.stroming, (keer.get(k.stroming) || 0) + 1);
  const vaak = [...keer].filter(([, x]) => x > 1).sort((p, q) => q[1] - p[1]).slice(0, 8).map(([x]) => x); assert.equal(vaak.length, 8); let n = 0;
  for (const k of BASIS.kaarten) { const i = vaak.indexOf(k.stroming); if (i >= 0) { zet(b, 'Denkers', k.id, 'Stroming', vaak[i + 1] ?? 'Iets nieuws'); n++; } }
  const r = vergelijk(b, LEEG); assert.deepEqual(r.fouten, []); assert.equal(r.wijzigingen.length, n); assert.ok(n > 15);
});

test('eigen kolommen, eigen notities, een kopie en een blad met een andere naam', () => {
  const goed = () => zet(boek(), 'Denkers', 1, 'Kernidee', 'Alles is water.'); const klopt = { ...LEEG, denkers: { 1: { kernidee: 'Alles is water.' } } };
  const prima = (b, woord) => { const r = vergelijk(b, LEEG); assert.deepEqual([r.fouten, r.eigen], [[], klopt]); if (woord) assert.match(r.letop.join(' '), woord); else assert.deepEqual(r.letop, []); };
  const a = goed(); blad(a, 'Denkers')[0].push(cel('Opmerkingen')); blad(a, 'Denkers')[3].push(cel('nakijken')); prima(a, /de kolom "Opmerkingen" lees ik niet/);
  const b = goed(); blad(b, 'Denkers').push([], [null, cel('Vraag het aan Tom')]); prima(b, /rij 173: hier staat "Vraag het aan Tom" zonder nummer\. Die rij telt niet mee/);
  const c = goed(); blad(c, 'Denkers').splice(63, 1); prima(c, /nummer 63 \(Hannah Arendt\) staat er niet meer in/);
  const d = goed(); d.bladen.find((x) => x.naam === 'Denkers').naam = 'Denkers klas 5'; prima(d, /"Denkers klas 5" lees ik als Denkers/);
  const kopie = (van, naar) => { naar.bladen.push({ naam: 'Denkers (2)', cellen: structuredClone(blad(van, 'Denkers')) }); return naar; };
  prima(kopie(boek(), goed())); prima(kopie(goed(), goed())); // een reservekopie mag
  fout(kopie(zet(boek(), 'Denkers', 7, 'Kernidee', 'Werk op de kopie.'), goed()), /"Denkers \(2\)" is een kopie met aangepaste teksten die niet op het blad Denkers staan: cel F8/);
  const e = goed(); const i = kol(e, 'Denkers', 'Kernidee'); for (const r of blad(e, 'Denkers')) r.splice(i, 0, r[i]); fout(e, /de kolom Kernidee staat er twee keer, in F en G/);
});

test('korte naam: leeg wordt vanzelf ingevuld, een vergeten korte naam geeft een melding', () => {
  const r = vergelijk(zet(zet(boek(), 'Denkers', 7, 'Naam', 'Plato van Athene'), 'Denkers', 7, 'Korte naam', ''), LEEG);
  assert.deepEqual(r.eigen.denkers[7], { naam: 'Plato van Athene', kort: 'Van Athene' }); assert.deepEqual(r.letop, []);
  const s = vergelijk(zet(boek(), 'Denkers', 7, 'Naam', 'Platoon'), LEEG);
  assert.equal(korteNaam(metTeksten(BASIS, s.eigen).kaarten[6]), 'Plato'); assert.match(s.letop.join(' '), /de korte naam op het bord blijft "Plato"/);
  const t = vergelijk(zet(boek(), 'Denkers', 7, 'Korte naam', 'Kant'), LEEG); assert.match(t.letop.join(' '), /"Kant" hoort nu bij 2 denkers/);
  assert.deepEqual(vergelijk(boek(t.eigen), t.eigen).letop, []); // een keer zeggen is genoeg
  fout(zet(zet(boek(), 'Denkers', 1, 'Naam', 'Thales van Milete, de eerste filosoof'), 'Denkers', 1, 'Korte naam', ''), /cel C2 .*uit de naam kan ik geen korte naam halen/);
});

test('spaties, regeleinden en getallen', () => {
  const b = zet(zet(boek(), 'Denkers', 1, 'Kernidee', '  Alles is\n water. \u00a0'), 'Denkers', 1, 'Jaar van dat werk', 1958);
  zet(b, 'Denkers', 2, 'Kernidee', `${BASIS.kaarten[1].kernidee}  `);
  assert.deepEqual(vergelijk(b, LEEG).eigen.denkers, { 1: { kernidee: 'Alles is water.', werkjaar: '1958' } });
  zet(b, 'Denkers', 1, 'Kernidee', 'Al\u00adles is\u200b wa_x000B_ter_x000d_\nen niets.'); assert.equal(vergelijk(b, LEEG).eigen.denkers[1].kernidee, 'Alles is wa ter en niets.');
  const lang = vergelijk(zet(boek(), 'Denkers', 1, 'Kernidee', 'a'.repeat(130)), LEEG);
  assert.equal(lang.fouten.length, 0); assert.match(lang.letop[0], /130 tekens, meer dan de 120/);
});

test('tekens heen en terug, en elk teken heeft een woord in het spel', () => {
  for (const [code, woord] of TEKENS) {
    assert.deepEqual(uitExcel(`Pak 1 {${woord}}.`), [`Pak 1 {${code}}.`, null]); assert.equal(naarExcel(`{${code}}`), `{${woord}}`);
    assert.deepEqual(uitExcel(`{ ${woord.toUpperCase()} }`), [`{${code}}`, null]);
    assert.doesNotMatch(platteTekst(`{${code}}`), /[{}]/);
  }
  // De naam van de tekening zelf mag ook.
  assert.deepEqual(uitExcel('{weegschaal} {oog} {spiegel} {passer} {sfeer} {ster}'), ['{W} {O} {I} {L} {M} {idee}', null]);
  const nu = huidig(LEEG);
  for (const t of [...Object.values(nu.denkers).map((d) => d.kracht), ...Object.values(nu.levenswerken).map((d) => d.tekst), ...Object.values(nu.doelen).map((d) => d.tekst)]) assert.deepEqual(uitExcel(naarExcel(t)), [t, null]);
});

test('alle teksten van nu passen in de grenzen van de Excel, en eigen-teksten.json klopt', () => {
  const eigen = leesEigen(); assert.deepEqual(netjes(eigen), eigen);
  for (const e of [LEEG, eigen]) {
    const nu = huidig(e);
    for (const b of BLADEN) for (const k of b.kolommen.filter((x) => x.k)) for (const [s, t] of Object.entries(nu[b.soort])) {
      if (k.moet) assert.ok(t[k.k], `${b.naam} ${s} ${k.kop} is leeg`);
      assert.ok(naarExcel(t[k.k] ?? '').length <= k.max * (e === LEEG ? 1 : 1.5), `${b.naam} ${s} ${k.kop} is te lang`);
      assert.equal(uitExcel(naarExcel(t[k.k] ?? ''), !!k.tekens)[1], null);
    }
  }
});

// Vanaf hier met een echte Excel. Daarvoor is Python met XlsxWriter en openpyxl nodig.
const python = spawnSync('python3', ['-c', 'import xlsxwriter, openpyxl']).status === 0;
test('een echte Excel heen en terug', { skip: python ? false : 'Python met XlsxWriter en openpyxl ontbreekt' }, () => {
  const map = mkdtempSync(path.join(tmpdir(), 'kaartteksten-')); const p = (n) => path.join(map, n);
  try {
    const eigen = { ...LEEG, denkers: { 7: { kernidee: 'Een "eigen" idee & <meer> met é, ’ en …' } }, doelen: { [BASIS.doelen[0].sleutel]: { tekst: 'Alle denkers in {r0}' } } };
    maakExcel(p('a.xlsx'), eigen);
    const r = leesExcel(p('a.xlsx'), eigen); assert.deepEqual([r.fouten, r.letop, r.wijzigingen, r.eigen], [[], [], [], netjes(eigen)]);
    // Twee keer hetzelfde maken geeft hetzelfde bestand.
    maakExcel(p('b.xlsx'), eigen); assert.equal(spawnSync('cmp', [p('a.xlsx'), p('b.xlsx')]).status, 0);
    // Aanpassen en bewaren met een ander programma.
    const pas = (uit, code) => { const x = spawnSync('python3', ['-I', '-c', `import openpyxl, sys\nwb = openpyxl.load_workbook(sys.argv[1])\n${code}\nwb.save(sys.argv[2])`, p('a.xlsx'), p(uit)], { encoding: 'utf8' }); assert.equal(x.status, 0, x.stderr); };
    pas('c.xlsx', "wb['Denkers']['F2'] = 'Alles is water.'\nwb['Denkers']['J8'] = 1958\nwb['Krachten']['D4'] = 'Neem 1 {kaart}.'");
    const s = leesExcel(p('c.xlsx'), eigen);
    assert.deepEqual(s.fouten, []); assert.deepEqual(s.eigen.denkers, { 1: { kernidee: 'Alles is water.' }, 3: { kracht: 'Neem 1 {kaart}.' }, 7: { ...eigen.denkers[7], werkjaar: '1958' } });
    assert.match(verslag(s), /3 teksten aangepast op 3 kaarten/);
    pas('d.xlsx', "import datetime\nwb['Denkers']['F2'] = '=1+1'\nwb['Denkers']['J8'] = datetime.date(1958, 1, 1)");
    assert.equal(leesExcel(p('d.xlsx'), eigen).fouten.length, 2);
    // Een hele map: het ene bestand na het andere.
    rmSync(p('d.xlsx')); const m = leesAlles(map, eigen); assert.deepEqual([m.bestanden.length, m.wijzigingen.length, m.eigen], [3, 3, s.eigen]);
    // Twee bestanden met een andere tekst voor dezelfde cel. En een fout in een van de twee houdt alles tegen.
    pas('d.xlsx', "wb['Denkers']['F2'] = 'Alles is lucht.'");
    const n = leesAlles(map, eigen); assert.equal(n.eigen.denkers[1].kernidee, 'Alles is lucht.'); assert.match(n.letop.join(' '), /Kernidee: c\.xlsx en d\.xlsx hebben elk een andere tekst\. Die uit d\.xlsx geldt/);
    pas('d.xlsx', "wb['Denkers']['F2'] = None");
    const o = leesAlles(map, eigen); assert.match(o.fouten[0], /^d\.xlsx: Denkers, cel F2/); assert.match(o.letop.join(' '), /verwijder dan d\.xlsx uit de map/);
    pas('a2.xlsx', "wb['Denkers']['F2'] = 'Alles is lucht.'\nwb['Denkers']['E2'] = None"); assert.doesNotMatch(leesAlles(map, eigen).letop.join(' '), /elk een andere tekst/); rmSync(p('a2.xlsx'));
    // De keuze op het blad Zo werkt het zit ook in de echte Excel.
    pas('d.xlsx', `wb['Zo werkt het']['D25'] = '${KEUZE.opties[1]}'`); assert.deepEqual(leesExcel(p('d.xlsx'), s.eigen).eigen, netjes(eigen));
    // Geen Excel.
    writeFileSync(p('e.xlsx'), 'Nr;Naam\n1;Thales'); assert.match(leesExcel(p('e.xlsx'), eigen).fouten[0], /geen Excel-bestand/);
    writeFileSync(p('f.xlsx'), Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])); assert.match(leesExcel(p('f.xlsx'), eigen).fouten[0], /wachtwoord/);
  } finally { rmSync(map, { recursive: true, force: true }); }
});
test('de Excel in de map kaartteksten heeft de teksten van nu', { skip: python ? false : 'Python met XlsxWriter en openpyxl ontbreekt' }, () => {
  const r = leesExcel(EXCEL); assert.deepEqual([r.fouten, r.letop, r.wijzigingen], [[], [], []], 'verwerk de Excel in de map met npm run teksten, of maak ze opnieuw met npm run teksten:maak');
  const map = mkdtempSync(path.join(tmpdir(), 'kaartteksten-'));
  try {
    const cellen = (p) => JSON.parse(spawnSync('python3', ['-I', '../gereedschap/kaartteksten.py', 'lees', p], { cwd: import.meta.dirname, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout);
    assert.deepEqual(cellen(EXCEL), cellen(maakExcel(path.join(map, 'nieuw.xlsx'))), 'draai npm run teksten:maak');
  } finally { rmSync(map, { recursive: true, force: true }); }
});
