// Maakt ../playtest/handleiding-leerlingen.html: de speelhandleiding voor leerlingen, op scherm en als afdruk op A4.
// Getallen, krachten en ronden komen uit het spel, de schermbeelden uit handleiding/beelden.cjs, de bronnen van de
// citaten uit src/data/citaten.json.
// Gebruik: node gereedschap/handleiding.mjs   (UIT=<bestand> voor een proefversie)
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PAD } from '../src/ui/iconen.js';
import { BEURTEN, BOEKKOST, DOELPUNTEN, OPBRENGST, RUIL } from '../src/engine/motor.js';
import { IDEENAAM, IDEESYMBOOL, IDEETEKEN, KLEUR, RIJNAAM, RONDENAAM, TRADBIJ, TRADTEKEN, TRADUITLEG } from '../src/data/tekst.js';
import { NIVEAUS } from '../src/spel/computer.js';
import { korteNaam } from '../src/data/namen.js';
import { maakAcademie } from '../src/data/set.js';
import { metTeksten } from '../src/data/teksten.js';

const hier = (p) => new URL(p, import.meta.url);
const vraag = createRequire(import.meta.url);
const b64 = (p) => readFileSync(p).toString('base64');
const letter = (p) => b64(vraag.resolve(p));
const uit = process.env.UIT || hier('../../playtest/handleiding-leerlingen.html');
const merken = JSON.parse(readFileSync(hier('./handleiding/merken.json'), 'utf8'));

// ---- bouwstenen
const teken = (k, naam = '') => `<svg class="i" viewBox="0 0 512 512"${naam ? ` role="img" aria-label="${naam}"` : ' aria-hidden="true"'}><path fill-rule="evenodd" d="${PAD[k]}"/></svg>`;
const munt = (t) => `<span class="munt m${IDEETEKEN[t]}">${teken(IDEETEKEN[t])}</span>`;
const rij = (r) => `<b class="rij r${r}">${teken(`r${r}`)}${RIJNAAM[r]}</b>`;
const knop = (t) => `<b class="knop">${t}</b>`;
const stappen = (xs) => `<ol class="stappen">${xs.map((x) => `<li>${x}</li>`).join('')}</ol>`;
const tip = (kop, t) => `<p class="tip"><b>${kop}</b> ${t}</p>`;
const WAT = [['steen', 'idee', 'ideeën'], ['boek', 'boek', 'boeken'], ['kaart', 'kaart', 'kaarten']];
const keer = (k, n, [een, meer]) => `<span class="aantal" role="img" aria-label="${n} ${n === 1 ? een : meer}">${teken(k).repeat(n)}</span>`;

// Beeld met genummerde merken. Elk nummer staat ook voor een regel in de legende ernaast.
// plaats: 'lo' = linksonder in het vak, 'm' = midden, 'lb' = linksboven, 'rb' = rechtsboven, 'b' = midden boven.
const HOEK = { lb: [0, 0], rb: [1, 0], lo: [0, 1], ro: [1, 1], m: [0.5, 0.5], b: [0.5, 0], o: [0.5, 1], l: [0, 0.5], r: [1, 0.5] };
function beeld(naam, alt, merk = []) {
  const m = merken[naam];
  const nrs = merk.map(([nr, vak, hoek, dx = 0, dy = 0]) => {
    const v = m.vak[vak]; if (!v) throw new Error(`Geen plaats voor ${vak} in ${naam}`);
    const [hx, hy] = HOEK[hoek];
    return `<span class="nr" aria-hidden="true" style="left:${(v[0] + (v[2] - v[0]) * hx + dx).toFixed(2)}%;top:${(v[1] + (v[3] - v[1]) * hy + dy).toFixed(2)}%">${nr}</span>`;
  }).join('');
  return `<div class="beeld b-${naam}"><img src="data:image/webp;base64,${b64(hier(`./handleiding/${naam}.webp`))}" width="${m.b}" height="${m.h}" alt="${alt}">${nrs}</div>`;
}
const legende = (xs) => `<ol class="legende">${xs.map(([kop, t]) => `<li><b>${kop}</b> ${t}</li>`).join('')}</ol>`;

const niveaus = NIVEAUS.map((n) => `${n.naam} (${n.graad})`).join(', ').replace(/, ([^,]*)$/, ' of $1');
const wanneer = { bruin: 'Bruin', wit: 'Wit', roze: 'Roze', blauw: 'Groenblauw', geel: 'Geel' };

// Waar elk citaat vandaan komt, alfabetisch op de korte naam die op de kaarten staat.
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const bronnen = metTeksten(maakAcademie()).kaarten.map((k) => [korteNaam(k), k]).sort((a, b) => a[0].localeCompare(b[0], 'nl'))
  .map(([naam, k]) => `<li><b>${esc(naam)}</b> ${esc(k.bron)}${k.soort === 'letterlijk' ? '' : ` <small>${esc(k.soort)}</small>`}</li>`);

const css = readFileSync(hier('./handleiding/pagina.css'), 'utf8');
const titelprent = `<img src="data:image/webp;base64,${b64(hier('../../prenten/titel.webp'))}" alt="">`;

const html = `<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8">
<title>De Academie - Speelhandleiding</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<!-- Gemaakt met academie-3d/gereedschap/handleiding.mjs. Pas de tekst daar aan, niet hier. -->
<style>
@font-face { font-family: Vollkorn; font-weight: 700; font-display: swap; src: url(data:font/woff2;base64,${letter('@fontsource/vollkorn/files/vollkorn-latin-700-normal.woff2')}) format('woff2'); }
@font-face { font-family: 'Atkinson Hyperlegible Next'; font-weight: 200 800; font-display: swap; src: url(data:font/woff2;base64,${letter('@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2')}) format('woff2'); }
${css}</style>
</head>
<body>
<header class="kop"><div class="breed">
<div><h1>De Academie</h1><p>Een filosofisch bordspel. Speelhandleiding</p></div>
<div class="titelprent">${titelprent}</div>
</div></header>
<main class="breed">

<div class="start">
<p class="link"><a href="https://mathiasvdh.github.io/lesdoelstellingen/">mathiasvdh.github.io/<wbr>lesdoelstellingen</a><span>Open deze link in Chrome of Edge op je laptop of computer.</span></p>
<div class="tijd"><p><b>30 minuten</b></p><div class="balk" role="img" aria-label="5 minuten uitleg, 20 minuten spelen, 5 minuten feedback invullen"><span class="t1">5 min<small>uitleg</small></span><span class="t2">20 min<small>spelen</small></span><span class="t3">5 min<small>feedback</small></span></div></div>
</div>

<section><h2>1. Het spel starten</h2>
<div class="naast">
<div><h3>Alleen spelen</h3>
${stappen([
    `Klik op ${knop('Alleen spelen')} en vul je naam in.`,
    'Kies tegen hoeveel computers je speelt: 1,&nbsp;2&nbsp;of&nbsp;3.',
    `Kies hoe sterk ze spelen: ${niveaus}.`,
    `Klik op ${knop('Start')}.`,
  ])}
${tip('Eerste keer?', `Kies ${knop('Leerspel')} op het startscherm. De eerste ronde speel je samen met het spel. Daarna kies je zelf en krijg je tips.`)}</div>
${beeld('alleen', 'Venster Alleen spelen, met de keuze voor 1, 2 of 3 computers en de niveaus Student, Docent en Professor.')}
</div>
<div class="naast gelijk">
<div><h3>Samen online spelen (2 tot 5 spelers)</h3>
${stappen([
    `Klik op ${knop('Samen online spelen')} en vul je naam in.`,
    `<b>Een speler</b> klikt op ${knop('Spel maken')} en krijgt een code van 4 letters.`,
    `<b>De andere spelers</b> vullen de code in en klikken op ${knop('Meedoen')}.`,
    `Is iedereen er? Wie het spel maakte, klikt op ${knop('Start')}.`,
  ])}
${tip('Tip', 'Zorg dat alle spelers hetzelfde wifi-netwerk gebruiken voor de beste verbinding.')}</div>
<div><h3>Samen aan dit scherm (2 tot 5 spelers)</h3>
${stappen([
    `Klik op ${knop('Samen aan dit scherm')} en vul de namen in.`,
    `Klik op ${knop('Start')}. Je speelt om beurten op dezelfde computer.`,
    'Voor elke beurt vraagt het spel om het scherm door te geven. Zo zie je elkaars kaarten niet.',
  ])}
${tip('Jouw bord', `Bij ${knop('Instellingen')} kies je uit vier borden. De regels blijven dezelfde.`)}</div>
</div></section>

<section class="blad"><h2>2. Je startpakket kiezen</h2>
<p>Je krijgt <b>5 denkers</b>, <b>5 ideeën</b> (1 van elke soort) en <b>2 levenswerken</b>.</p>
<div class="naast breedbeeld">
${beeld('opzet', 'Startscherm van een spel: bovenaan de vier denkrichtingen met hun punten, daaronder vijf denkers, vijf ideeën en twee levenswerken.', [[1, 'kaarten', 'lb', 2.4, 6.4], [2, 'idee', 'lb', 7.8, -1.8], [3, 'werk', 'lb', 17.8, -1.8], [4, 'begin', 'l', -2.6, 0]])}
${legende([
    ['Denkers.', 'Klik op de kaarten die je wil houden.'],
    ['Ideeën.', 'Klik aan waarmee je denkers wil betalen. Hou <b>samen 5</b> kaarten en ideeën. Bij 2 kaarten hou je dus 3 ideeën.'],
    ['Levenswerk.', 'Kies 1 persoonlijk doel. Je krijgt er punten voor op het einde van het spel.'],
    ['Begin.', 'Klaar? Klik hier.'],
  ])}
</div>
${tip('Strategie', 'Meer kaarten: meer keuze, maar minder ideeën om ze te betalen. Meer ideeën: snel een denker aanstellen, maar minder kaarten in je hand.')}
</section>

<section><h2>3. Wat staat er op het scherm?</h2>
${beeld('scherm', 'Het spel tijdens een beurt, met genummerde onderdelen. De legende onder het beeld legt elk nummer uit.', [[1, 'ronde', 'o', 0, 2.9], [2, 'doelen', 'lo', 6, 2.9], [3, 'spelers', 'lo', 6, 2.9], [4, 'rij0', 'lb', -1.4, -0.4], [4, 'rij1', 'lb', -1.4, -0.4], [4, 'rij2', 'lb', -1.4, -0.4], [5, 'bieb', 'lb', 0.6, 5], [6, 'open', 'lb', 0.3, -0.6], [7, 'ideeen', 'lb', 0.4, -0.2], [8, 'hand', 'lb', 5.8, 4], [9, 'werken', 'lb', 0.2, 0], [10, 'vraagteken', 'rb', 0.4, -0.5]])}
${legende([
    ['Ronde en beurten.', 'Elk vol blokje is een beurt die je nog hebt.'],
    ['Vier denkrichtingen.', 'De doelen van de vier rondes.'],
    ['Spelers.', 'Klik op een speler om die academie te bekijken.'],
    ['Jouw academie.', 'Je bord met drie rijen.'],
    ['De Bibliotheek.', 'De stenen tonen welke ideeën er liggen.'],
    ['Stapel en open kaarten.', 'Hier trek je nieuwe denkers.'],
    ['Jouw ideeën.', 'Hiermee betaal je denkers.'],
    ['Jouw hand.', 'De denkers die je nog kan aanstellen.'],
    ['Jouw levenswerk.', 'Je persoonlijke doel, met je stand.'],
    ['Vraagteken.', 'Kies waarover je uitleg wil.'],
  ]).replace('class="legende"', 'class="legende kolommen"')}
${tip('Geel omrand', 'Wat een gele rand heeft, kan je nu aanklikken. Ga met de muis over een kaart om ze groot te lezen. Op een gsm tik je op de kaart. Klik je op een denker op tafel, dan lees je er meer over. Ga over een teken of tik erop, en je leest wat het betekent. Kan je het ook kiezen, hou je vinger er dan even op.')}
</section>

<section class="blad"><h2>4. Hoe het spel werkt</h2>
<div class="naast tabelrechts">
<div><p>Je bouwt een academie met denkers. Een spel heeft 4 rondes. Elke beurt kies je <b>1&nbsp;van 4&nbsp;acties</b>. Na elke ronde wordt de denkrichting van die ronde geteld. Wie er het meest van heeft, krijgt de meeste punten.</p>
<p>Wie na ronde 4 de meeste punten heeft, wint.</p></div>
<table class="rondes"><thead><tr><th>Ronde</th><th>Beurten</th><th>Punten voor het doel<small>1e, 2e en 3e plaats</small></th></tr></thead><tbody>${BEURTEN.map((n, i) => `<tr><th scope="row">${i + 1}. ${RONDENAAM[i]}</th><td><span class="blokjes" aria-hidden="true">${'<i></i>'.repeat(n)}</span> ${n}</td><td>${DOELPUNTEN[i].join(', ')}</td></tr>`).join('')}</tbody></table>
</div></section>

<section><h2>5. De 4 acties</h2>
<div class="naast gelijk">
<div><h3>A. Een denker aanstellen</h3>
${stappen([
    'Klik op een kaart in je hand.',
    'De plaatsen waar deze denker past, krijgen een gele rand. Klik op een van die plaatsen.',
    `Betaal de ideeën op de kaart. Klik linksonder op de ideeën die je geeft en daarna op ${knop('Betaal')}.`,
    `Betaal de plaats met boeken die al op je denkers liggen: ${BOEKKOST.join(', ')} boeken voor plaats 1&nbsp;tot&nbsp;5.`,
  ])}
${tip('2 voor 1', 'Heb je niet het juiste idee? Dan tellen 2 andere ideeën samen als het idee dat je mist.')}</div>
<div><h3>B, C en D. Een rij gebruiken</h3>
<p>Klik op het bord links van de rij.</p>
<ul class="acties">
<li>${rij(0)} Pak ideeën uit de Bibliotheek.</li>
<li>${rij(1)} Leg boeken op je denkers. Elke denker heeft plaats voor een vast aantal boeken.</li>
<li>${rij(2)} Trek nieuwe kaarten: een open kaart of de bovenste van de stapel.</li>
</ul>
<p>Daarna werken de <b>bruine krachten</b> in die rij, van rechts naar links.</p></div>
</div>
<h3>Hoe meer denkers in een rij, hoe meer die rij opbrengt</h3>
<div class="rol"><table class="opbrengst"><thead><tr><th>Denkers in de rij</th>${[0, 1, 2, 3, 4, 5].map((i) => `<th scope="col">${i}</th>`).join('')}</tr></thead><tbody>${[0, 1, 2].map((r) => `<tr><th scope="row">${rij(r)}</th>${OPBRENGST[r].map((n) => `<td>${keer(WAT[r][0], n, WAT[r].slice(1))}</td>`).join('')}</tr>`).join('')}<tr class="ruil"><th scope="row">Je mag 1 keer ruilen</th>${RUIL.map((x) => `<td>${x ? `${teken('ja', 'ja')}` : ''}</td>`).join('')}</tr></tbody></table></div>
<p class="ruiltekst">Ruilen: bij Lezen geef je een kaart voor een extra idee uit de Bibliotheek, bij Schrijven een idee voor een extra boek, bij Spreken een boek voor een extra kaart.</p>
</section>

<section class="blad"><h2>6. De kaart van een denker</h2>
<div class="naast">
${beeld('kaart', `Grote kaart van ${merken.kaart.naam} met genummerde onderdelen.`, [[1, 'traditie', 'l', -4.5, 0], [2, 'kost', 'r', 3.4, 0], [3, 'rij', 'r', 3.4, 0], [4, 'boeken', 'r', 2.1, 0], [5, 'punten', 'r', 3.8, 0], [6, 'citaat', 'rb', -3, 2.2], [7, 'kernidee', 'r', -2.6, 0], [8, 'kracht', 'rb', -4.4, 0]])}
<div>${legende([
    ['Traditie.', 'De manier van denken. Zie onderaan.'],
    ['Kost.', 'De ideeën die je moet betalen.'],
    ['Rij.', 'In welke rij de denker past.'],
    ['Boeken.', 'Hoeveel boeken er op de kaart passen.'],
    ['Punten.', 'Die krijg je op het einde van het spel.'],
    ['Citaat en vraag.', 'Een bekende zin, met een vraag voor jou.'],
    ['Kernidee.', 'Waar deze denker voor staat.'],
    ['Kracht.', 'De kleur zegt wanneer ze werkt. Zie deel 7. In schuine letters lees je wat de kracht met de denker te maken heeft.'],
  ])}
<h3>De 5 soorten ideeën</h3>
<ul class="ideeen">${IDEENAAM.map((n, i) => `<li>${munt(i)}<b>${n}</b> <span>${IDEESYMBOOL[i]}</span></li>`).join('')}<li><span class="munt midee">${teken('idee')}</span><b>Wilde Idee</b> <span>telt als elk idee</span></li></ul></div>
</div>
<div class="samen"><h3>De 5 tradities</h3>
<ul class="tradities">${TRADTEKEN.map((c, i) => `<li><span class="trad t${c}">${teken(`t${c}`)}</span><span><b>${TRADBIJ[i].charAt(0).toUpperCase()}${TRADBIJ[i].slice(1)} denkers</b> ${TRADUITLEG[i]}.</span></li>`).join('')}</ul></div></section>

<section><h2>7. Krachten (kleuren)</h2>
<table class="krachten"><tbody>${['wit', 'bruin', 'roze', 'blauw', 'geel'].map((k) => `<tr><th scope="row"><span class="kracht k${k}">${teken(k)}${wanneer[k]}</span></th><td><b>${KLEUR[k].naam}.</b> ${KLEUR[k].uitleg}</td></tr>`).join('')}</tbody></table>
</section>

<section class="blad samen"><h2>8. Hoe scoor je punten?</h2>
<table class="punten"><thead><tr><th>Bron</th><th>Punten</th></tr></thead><tbody>
<tr><th scope="row">${teken('mens')}Denkers</th><td>Het getal op elke denker op je bord</td></tr>
<tr><th scope="row">${teken('boek')}Boeken</th><td>1 punt per boek op je denkers</td></tr>
<tr><th scope="row">${teken('kaart')}Geciteerde kaarten</th><td>1 punt per kaart die onder een denker zit</td></tr>
<tr><th scope="row">${teken('idee')}Bewaarde ideeën</th><td>1 punt per idee dat op een denker ligt</td></tr>
<tr><th scope="row">${teken('vlag')}Denkrichtingen</th><td>Punten na elke ronde, als je bij de besten bent</td></tr>
<tr><th scope="row">${teken('zegel')}Levenswerk</th><td>Punten als je je persoonlijke doel haalt</td></tr>
<tr><th scope="row">${teken('geel')}Gele krachten</th><td>Extra punten op het einde van het spel</td></tr>
</tbody></table>
<p>Bij je naam zie je je punten. Je levenswerk en de gele krachten komen er op het einde bij.</p>
</section>

<section><h2>9. Snelle tips</h2>
<ul class="tips">
<li><b>Zit je vast?</b> Klik op het vraagteken (rechtsboven) en kies waarover je uitleg wil. Bij elk onderdeel staat ook een klein vraagteken.</li>
<li><b>Een bericht gemist?</b> Berichten over citeren, navolging, kritiek en out of the box denken blijven staan tot je ze wegklikt. Oudere staan in het logboek.</li>
<li><b>Is het bord te klein?</b> Zoom in met plus en min, met het wiel van de muis of met twee vingers.</li>
<li><b>Kan je een kaart niet spelen?</b> Klik op de kaart. Dan staat er waarom het niet lukt.</li>
<li><b>Verkeerd geklikt?</b> Klik op ${knop('Terug')}. Na je beurt kan je soms nog op ${knop('Overdoen')} klikken. Dat kan enkel zolang je niets nieuws zag, zoals een nieuwe kaart.</li>
<li><b>Boeken zijn belangrijk.</b> Je hebt ze nodig om verder in een rij te komen.</li>
<li><b>Bruine krachten</b> zijn het sterkst als ze vaak werken. Stel die denkers dus vroeg aan.</li>
<li><b>Let op je levenswerk.</b> Hou er rekening mee als je kaarten kiest.</li>
</ul></section>

<section><h2>10. Na het spel</h2>
<div class="naast na">
<ul class="tips">
<li>Op het eindscherm staan vragen <b>om over na te praten</b>, over denkers die op het bord liggen.</li>
<li>In de <b>Denkersgids</b> op het startscherm zoek je elke denker op. Je kan de tekst laten voorlezen.</li>
<li>Is de tijd om? Je spel blijft bewaard in deze browser. Klik later op ${knop('Verder spelen')}.</li>
<li>Speel je online? Het spel staat enkel bij wie het maakte. De <b>code</b> vind je terug in het menu.</li>
</ul>
<p class="slot">Veel plezier met De Academie! Vergeet niet na het spelen het <b>feedbackformulier</b> in te vullen.</p>
</div></section>

<section class="samen"><h2>Woordenlijst</h2>
<dl>
<div><dt>Academie</dt><dd>je eigen bord met drie rijen</dd></div>
<div><dt>Denker</dt><dd>een kaart met een filosoof of wetenschapper</dd></div>
<div><dt>Aanstellen</dt><dd>een kaart uit je hand op je bord leggen</dd></div>
<div><dt>Citeren</dt><dd>een kaart onder een denker schuiven, voor 1 punt</dd></div>
<div><dt>Bewaren</dt><dd>een idee op een denker leggen, voor 1 punt</dd></div>
<div><dt>Denkrichting</dt><dd>het doel van een ronde, voor alle spelers</dd></div>
<div><dt>Levenswerk</dt><dd>je eigen doel, voor het einde van het spel</dd></div>
<div><dt>Wilde Idee</dt><dd>telt als elk idee dat je wil</dd></div>
</dl></section>

<section class="blad"><h2>Bronnen van de citaten</h2>
<p>Op elke kaart staat een citaat. Hier lees je per denker waar het vandaan komt. Staat er niets achter, dan is het citaat letterlijk.</p>
<ul class="bronnen">${bronnen.join('\n')}</ul></section>
</main>
</body>
</html>
`;
writeFileSync(uit, html);
console.log(`${uit.pathname || uit}: ${(html.length / 1024).toFixed(0)} kB`);
