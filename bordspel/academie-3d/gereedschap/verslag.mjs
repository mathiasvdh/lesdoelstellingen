// Maakt ../vergelijking-wingspan.html: het leesbare verslag over De Academie en Wingspan.
//   node gereedschap/verslag.mjs
// Cijfers: sim/uitslagen. Prenten: ../prenten/denkers. Opmaak en grafieken: gereedschap/verslag/.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { A, AUTOMAAT, MECHANIEKEN, METING, NIVEAUS, OUD, W, ZOEKER, gem, nl, plus, protocol } from './cijfers.mjs';

const hier = (p) => new URL(p, import.meta.url);
const b64 = (p) => readFileSync(hier(`../node_modules/${p}`)).toString('base64');
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const N = [2, 3, 4, 5];
const BGG = 'https://boardgamegeek.com/thread/3447665/more-stats-from-analysing-4500-wingspan-games-on-b';

// ---- cijfers voor de grafieken
const vakken = []; for (let v = 30; v <= 130; v += 5) vakken.push(v);
const vakTop = Math.max(...N.flatMap((n) => ['w', 'a'].flatMap((s) => Object.values(METING[n][s].verdeling))));
const kaarten = (s, R) => METING[2][s].kaarten.filter((x) => x.g >= 60).map((x) => ({ naam: R.kaarten[x.c].naam, d: x.d, g: x.g })).sort((x, y) => y.d - x.d);
const K = { w: kaarten('w', W), a: kaarten('a', A) };
const zwermHoog = Math.max(...['w', 'a'].map((s) => { const h = {}; for (const x of K[s]) { const b = Math.max(-25, Math.min(22.5, 2.5 * Math.floor(x.d / 2.5))); h[b] = (h[b] || 0) + 1; } return Math.max(...Object.values(h)); }));
const bronnen = [['kaarten', 'Punten op de kaarten'], ['eieren', 'Eieren of boeken'], ['doelen', 'Doelen per ronde'], ['geciteerd', 'Kaarten onder een kaart'], ['bonus', 'Bonuskaart of levenswerk'], ['opgeslagen', 'Voedsel of ideeën op kaarten'], ['overig', 'Gele krachten']];
const acties = [['aanstellen', 'Een kaart spelen'], ['lezen', 'Voedsel of ideeën nemen'], ['schrijven', 'Eieren of boeken leggen'], ['spreken', 'Kaarten trekken']];
const stijlen = [['breed', 'Breed bord'], ['lezen', 'Vooral voedsel of Lezen'], ['schrijven', 'Vooral eieren of Schrijven'], ['spreken', 'Vooral kaarten of Spreken'], ['twee rijen', 'Twee even lange rijen']];
const feiten = [['Gemiddelde eindscore', 'score.gemiddeld', 1, ''], ['Standaard\u00adafwijking', 'score.sd', 1, ''], ['Score van de winnaar', 'winnaar', 1, ''], ['Voorsprong op de tweede', 'marge.gemiddeld', 1, ''], ['Kaarten op het bord', 'kaartenGespeeld.gemiddeld', 1, ''], ['Keer dat de leiding wisselt', 'leiderswissels', 1, ''], ['Startspeler wint', 'perStoel.0.winst', 1, '%'], ['Roze krachten per spel', 'rozePerPartij', 1, ''], ['Bruine krachten per speler', 'bruinPerSpeler', 1, '']];
const oudRij = (naam, f, eenheid = '', d = 0) => ({ eenheid, d, naam, rijen: [['w', 'Wingspan', ZOEKER?.w], ['o', 'Oude app', OUD.zoeker], ['a', 'Nieuw', ZOEKER?.a]].filter((x) => x[2]).map(([k, t, u]) => ({ k, naam: t, v: f(u) })) });
const oud = [['g-oud-score', oudRij('Gemiddelde score', (u) => u.score.gemiddeld)], ['g-oud-lezen', oudRij('Beurten voor voedsel of Lezen', (u) => u.acties.lezen, '%')], ['g-oud-marge', oudRij('Voorsprong op de tweede', (u) => u.marge.gemiddeld)], ['g-oud-leider', oudRij('Leider na ronde 1 wint', (u) => u.leiderWint[0], '%')]];
const kort = (u) => ({ score: u.score, winnaar: u.winnaar, marge: u.marge, kaartenGespeeld: u.kaartenGespeeld, leiderswissels: u.leiderswissels, perStoel: u.perStoel, rozePerPartij: u.rozePerPartij, bruinPerSpeler: u.bruinPerSpeler, aandeel: u.aandeel, actiesPerRonde: u.actiesPerRonde, leiderWint: u.leiderWint, stijl: u.stijl, verdeling: u.verdeling });
const DATA = { meting: Object.fromEntries(N.map((n) => [n, { w: kort(METING[n].w), a: kort(METING[n].a) }])), vakken, vakTop: Math.ceil(vakTop / 5) * 5, kaarten: K, zwermHoog, bronnen, acties, stijlen, feiten, oud };

// ---- bouwstenen voor de tekst
const ICOON = { ja: '<path d="M3 9l4 4 8-9"/>', deels: '<path d="M3 9h12"/>', nee: '<path d="M4 4l10 10M14 4L4 14"/>' };
const stand = (k, t) => `<span class="stand ${k}"><svg viewBox="0 0 18 18" aria-hidden="true">${ICOON[k]}</svg>${t}</span>`;
const WOORD = { ja: 'zoals Wingspan', deels: 'deels', nee: 'ontbrak of week af' };
const tabel = (kop, rijen, klas = 'getal') => `<div class="rol" tabindex="0" role="region" aria-label="${esc(kop[0] || 'Tabel')}"><table class="${klas}"><thead><tr>${kop.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rijen.map((r) => `<tr>${r.map((x, i) => (i ? `<td>${x}</td>` : `<th scope="row">${x}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
const alsTabel = (kop, rijen) => `<details><summary>Toon de cijfers als tabel</summary>${tabel(kop, rijen)}</details>`;
const KOP = ['', ...N.flatMap((n) => [`Wingspan,<br>${n} sp.`, `Academie,<br>${n} sp.`])];
const perN = (naam, f, d = 1, na = '') => [naam, ...N.flatMap((n) => ['w', 'a'].map((s) => `${nl(f(METING[n][s]), d)}${na}`))];
const graf = (id, label) => `<div class="graf" id="${id}" role="group" aria-label="${esc(label)}"></div>`;
const verschil = N.map((n) => METING[n].a.score.gemiddeld - METING[n].w.score.gemiddeld);
const laag = Math.min(...verschil); const hoog = Math.max(...verschil);
const tussen = Math.round(laag) === Math.round(hoog) ? `ongeveer ${Math.round(hoog)}` : `${Math.round(laag)} tot ${Math.round(hoog)}`;
const maxAandeel = Math.max(...N.flatMap((n) => bronnen.map(([k]) => Math.abs(METING[n].a.aandeel[k] - METING[n].w.aandeel[k]))));
const maxActie = Math.max(...N.flatMap((n) => acties.map(([k]) => Math.abs(METING[n].a.acties[k] - METING[n].w.acties[k]))));
const maxRonde = Math.max(...N.flatMap((n) => acties.flatMap(([k]) => [0, 1, 2, 3].map((r) => Math.abs(METING[n].a.actiesPerRonde[r][k] - METING[n].w.actiesPerRonde[r][k])))));
const m2 = METING[2]; const m4 = METING[4]; const telOud = (ok) => MECHANIEKEN.flatMap((g) => g[1]).filter((x) => x.ok === ok).length;
const NIV = { student: 'Student', docent: 'Docent', professor: 'Professor' };
const zelf = (nv, n) => NIVEAUS.find((x) => x.wat === 'zelf' && x.niveau === nv && x.spelers === n); const duel = (a, b) => NIVEAUS.find((x) => x.wat === 'duel' && x.a === a && x.b === b);
const wintVan = (nv, extra) => { const x = AUTOMAAT.find((y) => y.niveau === nv); return x ? `${nl(100 * gem(x.ik.map((v, i) => (v > x.au[i] + extra ? 1 : v === x.au[i] + extra ? 0.5 : 0))), 0)}%` : ''; };
const lijstK = (xs) => tabel(['Kaart', 'Winstkans', 'Gespeeld'], xs.map((x) => [esc(x.naam), `${plus(x.d)} pp`, nl(x.g, 0)]));
const VIER = ['Common Raven', 'Chihuahuan Raven', 'Killdeer', 'Franklin\u2019s Gull']; const plaats = VIER.map((v) => K.w.findIndex((x) => x.naam.replace('\'', '\u2019') === v) + 1);
if (plaats.some((x) => !x)) throw new Error(`Vogel niet gevonden: ${plaats}`);

// ---- prenten in de kop
const PRENTEN = (process.env.PRENTEN || hier('../../prenten/denkers/').pathname).replace(/\/?$/, '/');
const FRIES = (process.env.FRIES || '98,17,22,119,43,61,64,94').split(',').map(Number);
const fries = existsSync(PRENTEN) ? FRIES.map((id) => {
  const f = readdirSync(PRENTEN).find((x) => parseInt(x, 10) === id && x.endsWith('.svg')); if (!f) throw new Error(`geen prent ${id}`);
  const k = A.kaarten.find((x) => x.id === id); return `<figure>${readFileSync(PRENTEN + f, 'utf8').replace('<svg ', `<svg role="img" aria-label="${esc(k.naam)}, linosnede" `)}<figcaption>${esc(k.naam)}</figcaption></figure>`;
}).join('') : '';

const P = protocol();
const html = `<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8">
<title>De Academie naast Wingspan</title>
<meta name="claude:search" content="Vergelijking van het bordspel De Academie met Wingspan: regels, scores, spelverloop, balans per kaart, testprotocol, oude app en nieuwe versie, met grafieken uit simulaties.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
@font-face { font-family: Vollkorn; font-weight: 700; font-display: swap; src: url(data:font/woff2;base64,${b64('@fontsource/vollkorn/files/vollkorn-latin-700-normal.woff2')}) format('woff2'); }
@font-face { font-family: 'Atkinson Hyperlegible Next'; font-weight: 200 800; font-display: swap; src: url(data:font/woff2;base64,${b64('@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2')}) format('woff2'); }
${readFileSync(hier('./verslag/pagina.css'), 'utf8')}</style>
</head>
<body>
<header class="kop"><div class="breed">
<h1>Speelt De Academie zoals Wingspan?</h1>
<p>Ja. Met dezelfde computerspelers liggen de scores ${tussen} punten uit elkaar en komen ze op dezelfde manier tot stand. De oude app speelde als een ander spel.</p>
<div class="fries">${fries}</div>
</div></header>
<main>
<section class="breed" style="padding-bottom:0"><h2>Wat er vergeleken is</h2>
<p>Computerspelers speelden Wingspan en De Academie duizenden keren, met dezelfde spelmotor. Ze leerden elk spel door tegen zichzelf te spelen. Het gaat om ${N.map((n) => `${nl(METING[n].a.partijen, 0)} partijen met ${n}`).join(', ').replace(/, ([^,]*)$/, ' en $1')} spelers, telkens per spel. Kies hieronder een spelersaantal: de grafieken passen zich aan.</p></section>
<div class="gestuurd">
<div class="keuze"><div class="breed"><fieldset><legend>Aantal spelers</legend>${N.map((n) => `<label><input type="radio" name="spelers" value="${n}"${n === 2 ? ' checked' : ''} aria-label="${n} spelers"><span aria-hidden="true">${n}</span></label>`).join('')}</fieldset><div class="legende"><span><i class="stip w"></i>Wingspan</span><span><i class="stip a"></i>De Academie</span></div></div></div>

<section class="breed" style="padding-top:2rem"><h2>Eindscores</h2>
<p>De twee verdelingen vallen bijna samen. Bij elk spelersaantal scoort De Academie ${tussen} punten hoger.</p>
<div class="twee scheef"><div class="paneel"><h3>Hoe vaak komt welke score voor?</h3><p>Aandeel van de spelers per vak van 5 punten</p>${graf('g-scores', 'Verdeling van de eindscores')}</div>
<div class="paneel"><h3>De cijfers</h3><div class="rol" style="margin-top:.4rem"><table class="getal"><thead><tr><th scope="col" id="feitkop">2 spelers</th><th scope="col">Wingspan</th><th scope="col">Academie</th></tr></thead><tbody id="feiten"></tbody></table></div></div></div>
${alsTabel(KOP, [perN('Gemiddelde eindscore', (u) => u.score.gemiddeld), perN('Standaardafwijking', (u) => u.score.sd), perN('Tien procent haalt hoogstens', (u) => u.score.p10, 0), perN('Tien procent haalt minstens', (u) => u.score.p90, 0), perN('Score van de winnaar', (u) => u.winnaar), perN('Voorsprong op de tweede', (u) => u.marge.gemiddeld), perN('Verschil tussen eerste en laatste', (u) => u.eersteLaatste), perN('Kaarten op het bord', (u) => u.kaartenGespeeld.gemiddeld), perN('Startspeler wint', (u) => u.perStoel[0].winst, 1, '%')])}
</section>

<section class="breed"><h2>Waar de punten vandaan komen</h2>
<p>De kaarten zelf leveren het meest op, daarna de eieren of boeken. Het grootste verschil tussen beide spellen is ${nl(maxAandeel)} procentpunt.</p>
<div class="paneel ruim"><h3>Aandeel in de eindscore</h3>${graf('g-punten', 'Aandeel van elke bron in de eindscore')}</div>
${alsTabel(KOP, bronnen.map(([k, t]) => perN(t, (u) => u.aandeel[k], 1, '%')))}
</section>

<section class="breed"><h2>Wat spelers met hun beurten doen</h2>
<p>@@ACTIES@@</p>
<div class="vier">${acties.map(([k, t]) => `<div class="paneel"><h3>${t}</h3><p>Aandeel van de beurten</p>${graf(`g-actie-${k}`, `${t}, per ronde`)}</div>`).join('')}</div>
${alsTabel(KOP, acties.flatMap(([k, t]) => [0, 1, 2, 3].map((r) => perN(`${t}, ronde ${r + 1}`, (u) => u.actiesPerRonde[r][k], 1, '%'))))}
</section>

<section class="breed"><h2>Spanning en wegen naar winst</h2>
<p>Wie na ronde 1 voorstaat, wint vaker dan puur geluk zou geven, maar het spel ligt nog open. Met 2 spelers wint die speler ${nl(m2.a.leiderWint[0], 0)}% van de partijen (Wingspan ${nl(m2.w.leiderWint[0], 0)}%).</p>
<div class="twee"><div class="paneel"><h3>Hoe vaak wint de leider?</h3><p>De speler die na die ronde voorstaat</p>${graf('g-leider', 'Kans dat de leider wint')}</div>
<div class="paneel"><h3>Hoe vaak wint elke bouwstijl?</h3><p>Breed: de rijen verschillen hoogstens 1 kaart</p>${graf('g-stijl', 'Winstkans per bouwstijl')}</div></div>
${alsTabel(KOP, [...[0, 1, 2].map((r) => perN(`Leider na ronde ${r + 1} wint`, (u) => u.leiderWint[r], 1, '%')), perN('Keer dat de leiding wisselt', (u) => u.leiderswissels), ...stijlen.flatMap(([k, t]) => [perN(`${t}: aandeel borden`, (u) => u.stijl[k].deel, 1, '%'), perN(`${t}: wint`, (u) => u.stijl[k].wint, 1, '%')]), perN('Roze krachten per spel', (u) => u.rozePerPartij)])}
</section>
</div>

<section class="breed"><h2>Sterke en zwakke kaarten</h2>
<p>Elk punt is een kaart die minstens 60 keer gespeeld is. Rechts van de streep staan kaarten waarmee spelers vaker winnen dan gemiddeld, links kaarten waarmee ze minder vaak winnen. Dit zijn partijen met 2 spelers. Een verschil van 5 procentpunt kan bij weinig gespeelde kaarten toeval zijn.</p>
<div class="twee"><div class="paneel"><h3>Wingspan</h3><p>Verschil in winstkans, in procentpunt (pp)</p>${graf('g-kaart-w', 'Winstkans per kaart in Wingspan')}</div><div class="paneel"><h3>De Academie</h3><p>Verschil in winstkans, in procentpunt (pp)</p>${graf('g-kaart-a', 'Winstkans per kaart in De Academie')}</div></div>
<p>De meting herkent wat spelers weten: een <a href="${BGG}">analyse van 4500 partijen op Board Game Arena</a> noemt Common Raven, Chihuahuan Raven, Killdeer en Franklin\u2019s Gull de sterkste vogels. Hier staan die op plaats ${plaats.join(', ').replace(/, (\d+)$/, ' en $1')} van de ${K.w.length} vogels.</p>
<details><summary>Toon de sterkste en zwakste kaarten</summary><div class="twee"><div><h3>Wingspan, sterkst</h3>${lijstK(K.w.slice(0, 10))}</div><div><h3>De Academie, sterkst</h3>${lijstK(K.a.slice(0, 10))}</div><div><h3>Wingspan, zwakst</h3>${lijstK(K.w.slice(-10).reverse())}</div><div><h3>De Academie, zwakst</h3>${lijstK(K.a.slice(-10).reverse())}</div></div></details>
</section>

${ZOEKER ? `<section class="breed"><h2>De oude app speelde anders</h2>
<p>Een ander soort computerspeler, die mogelijke zetten uitprobeert, speelde de drie versies met 2 spelers. In de oude app liepen de scores hoger op, lag de winnaar verder voor en was Lezen zelden de moeite. Een doel gaf het aantal zelf als punten: De Encyclopedie leverde gemiddeld ${nl(OUD.zoeker.extra.doelen['De Encyclopedie'].gemiddeld)} punten op.</p>
<div class="vier">${oud.map(([id, r]) => `<div class="paneel"><h3>${r.naam}</h3>${graf(id, r.naam)}</div>`).join('')}</div>
<p>Ook de krachten klopten vaak niet. Van de 170 kaarten deden er 64 precies wat erop stond en 26 nooit iets.</p></section>` : ''}

<section class="breed"><h2>Het testprotocol</h2>
<p>In de balansanalyse stonden vijf testen klaar, A tot E. Dit zijn de uitkomsten met 4 spelers.</p>
<div class="rol"><table class="mech"><thead><tr><th scope="col">Test</th><th scope="col">Doel</th><th scope="col">De Academie</th><th scope="col">Wingspan</th><th scope="col">Uitkomst</th></tr></thead><tbody>${P.map((x) => `<tr><th scope="row">${x.test}. ${esc(x.vraag)}</th><td data-k="Doel">${esc(x.doel)}</td><td data-k="De Academie">${esc(x.a)}</td><td data-k="Wingspan">${esc(x.w)}</td><td>${x.gehaald === null ? '' : x.gehaald ? stand('ja', 'gehaald') : stand('nee', 'niet gehaald')}</td></tr>`).join('')}</tbody></table></div>
<p>@@PROTOCOL@@</p></section>

<section class="breed"><h2>Alle mechanieken naast elkaar</h2>
<p>Van de ${telOud('ja') + telOud('deels') + telOud('nee')} mechanieken werkten er in de oude app ${telOud('ja')} zoals in Wingspan, ${telOud('deels')} deels en ${telOud('nee')} niet. De nieuwe versie heeft ze allemaal. Bij "eigen invulling" wijkt De Academie met opzet af.</p>
<div class="rol"><table class="mech"><thead><tr><th scope="col">Mechaniek</th><th scope="col">Wingspan</th><th scope="col">Oude app</th><th scope="col">Nieuwe versie</th></tr></thead><tbody>${MECHANIEKEN.map(([kop, rijen]) => `<tr class="kopje"><th scope="colgroup" colspan="4">${kop}</th></tr>${rijen.map((x) => `<tr><th scope="row">${esc(x.m)}</th><td data-k="Wingspan">${esc(x.w)}</td><td data-k="Oude app">${stand(x.ok, WOORD[x.ok])}<br>${esc(x.o)}</td><td data-k="Nieuw">${esc(x.n)}${x.eigen ? ' <strong>(eigen invulling)</strong>' : ''}</td></tr>`).join('')}`).join('')}</tbody></table></div></section>

<section class="breed"><h2>Alleen spelen</h2>
<p>Op de computer speel je in je eentje tegen 1, 2 of 3 computerspelers. Aan tafel speel je tegen de Automaat, die elke beurt een kaart omdraait.</p>
<div class="twee"><div class="paneel"><h3>Computerspelers in het spel</h3><p>Gemiddelde score tegen spelers van hetzelfde niveau</p>${tabel(['Niveau', '2 spelers', '3 spelers', '4 spelers'], ['student', 'docent', 'professor'].map((nv) => [NIV[nv], ...[2, 3, 4].map((n) => (zelf(nv, n) ? nl(zelf(nv, n).gemiddeld) : ''))]))}<p>${[duel('docent', 'student'), duel('professor', 'docent')].filter(Boolean).map((d) => `${NIV[d.a]} wint ${nl(d.wint, 0)}% van de partijen tegen ${NIV[d.b]}.`).join(' ')}</p></div>
<div class="paneel"><h3>De Automaat aan tafel</h3><p>Zo vaak wint een speler die speelt zoals de computer op dat niveau</p>${tabel(['Automaat', 'Student', 'Docent', 'Professor'], [['Student', -20], ['Docent', 0], ['Professor', 20], ['Decaan', 30]].map(([t, x]) => [`${t} (${x > 0 ? `+${x}` : x < 0 ? `\u2212${-x}` : '0'})`, wintVan('student', x), wintVan('docent', x), wintVan('professor', x)]))}</div></div></section>

<section class="breed"><h2>Wat deze cijfers niet zeggen</h2>
<ul class="lijstje">
<li>Computerspelers vergeten geen kracht en voelen geen spanning. Of het spel leuk is en of de uitleg duidelijk is, zie je enkel aan tafel.</li>
<li>Echte spelers halen in Wingspan gemiddeld <a href="${BGG}">71 tot 90 punten</a> op Board Game Arena, afhankelijk van hun niveau. De computerspeler zit daar met ${nl(m2.w.score.gemiddeld)} punten tussen.</li>
<li>De winstkans per kaart hangt ook af van wie de kaart kiest. Wie al voorstaat, kan dure kaarten makkelijker betalen. Daardoor lijken die sterker dan ze zijn.</li>
<li>De uitbreidingen van Wingspan zijn niet nagespeeld. De groenblauwe en gele krachten van De Academie hebben daardoor geen ijkpunt.</li>
</ul></section>
</main>
<script type="application/json" id="cijfers">${JSON.stringify(DATA).replace(/</g, '\\u003c')}</script>
<script>
${readFileSync(hier('./verslag/grafieken.js'), 'utf8')}</script>
</body>
</html>
`;

// Zinnen die van de cijfers afhangen: ze kloppen enkel als de meting het zegt, anders stopt het script.
const eis = (goed, wat) => { if (!goed) throw new Error(`Deze zin klopt niet meer: ${wat}`); };
const rA = (n, s, k) => METING[n][s].actiesPerRonde.map((r) => r[k]);
eis(N.every((n) => ['w', 'a'].every((s) => rA(n, s, 'schrijven')[3] > rA(n, s, 'schrijven')[0] + 10 && rA(n, s, 'lezen')[0] > rA(n, s, 'lezen')[3] + 5)), 'eerst verzamelen, daarna boeken leggen');
eis(laag > 0, 'De Academie scoort bij elk spelersaantal hoger');
const zinActies = `In ronde 1 nemen spelers vaker voedsel of ideeën dan in ronde 4. In ronde 4 leggen ze vooral eieren of boeken. Dat verloop lijkt in beide spellen op elkaar. Over het hele spel verschilt geen enkele actie meer dan ${nl(maxActie)} procentpunt, in een aparte ronde hoogstens ${nl(maxRonde)}.`;
const mis = P.filter((x) => x.gehaald === false);
const zinnen = [];
for (const x of mis) {
  if (x.test === 'A') zinnen.push(`Niet elke speler begint met een kaart van 0 of 1 idee (${x.a}, in Wingspan ${x.w}). Dat hangt af van het toeval bij het delen.`);
  else if (x.test === 'B') zinnen.push(`Het doel van 2 bruine krachten per beurt haalt ook Wingspan niet (${x.w}). Dat doel lag te hoog.`);
  else if (x.test === 'D') { eis(m4.a.rozePerPartij > 20, 'roze boven 20'); zinnen.push(`Roze krachten werken iets vaker dan gepland (${x.a} keer per spel, in Wingspan ${x.w}).`); } else if (x.test === 'E') zinnen.push(`De zwakste bouwstijl wint ${x.a}, in Wingspan ${x.w}. Wie enkel op die rij inzet, heeft het in beide spellen moeilijker.`);
  else throw new Error(`Geen uitleg bij test ${x.test}: ${x.vraag}`);
}
const uit = process.env.UIT ? `${process.env.UIT}/vergelijking-wingspan.html` : hier('../../vergelijking-wingspan.html');
const klaar = html.replace('@@ACTIES@@', () => zinActies).replace('@@PROTOCOL@@', () => zinnen.join(' ') || 'Alle doelen zijn gehaald.');
if (/undefined|NaN|@@/.test(klaar.replace(/base64,[^)]*/g, '').replace(/<script>[\s\S]*<\/script>/, ''))) throw new Error('Lege waarde in het verslag');
writeFileSync(uit, klaar);
console.log(`vergelijking-wingspan.html: ${Math.round(klaar.length / 1024)} kB`);
