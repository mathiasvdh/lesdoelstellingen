// Vensters boven het spel: menu, nieuw spel, spelregels, Denkersgids, logboek, instellingen, eindscherm.
import { REGELS } from '../data/regels.js';
import { IDEENAAM, IDEETEKEN, KENMERK, RONDENAAM, TRADNAAM, TRADTEKEN, platteTekst, voorbij } from '../data/tekst.js';
import { SYMBOLEN, TEKEN } from '../data/uitleg.js';
import { korteNaam } from '../data/namen.js';
import { MAKERS } from './iconenlijst.js';
import { NIVEAUS } from '../spel/computer.js';
import { wieCiteert } from '../spel/verhaal.js';
import { eindscore, winnaars } from '../engine/motor.js';
import { proefVan } from '../data/kaartproef.js';
import { citaat, doeltegel, grotekaart, leestekst, levenswerk, pasKaart } from './kaart.js';
import { metPijltjes, tekenbeeld } from './info.js';
import { BORDNAAM, STANDAARDBORD } from '../scene/bordstijlen.js';
import { portret } from './portret.js';
import { dier, prent } from './beelden.js';
import { kanVoorlezen, leesVoor, zwijg } from '../audio/stem.js';
import { $, $$, el, gewoneMaat, ico, leeg, munt, rijk, voeg, opSite } from './basis.js';

// Toont een venster en geeft een belofte die afloopt met de waarde van de knop (of null bij sluiten).
export function venster(titel, inhoud, { klas = '', knoppen = [], sluitbaar = true, breed = false, onder = null } = {}) {
  let klaar;
  const uit = new Promise((ja) => { klaar = ja; });
  const d = el(`dialog.venster${breed ? '.breed' : ''}${klas ? `.${klas}` : ''}`, { 'aria-label': titel });
  const dicht = (x = null) => { zwijg(); if (d.open) d.close(); d.remove(); gewoneMaat(); klaar(x); };
  voeg(d, [
    el('header', {}, el('h2', {}, titel), onder ? el('p', {}, onder) : null, sluitbaar ? el('button.knop.rondje', { type: 'button', 'aria-label': 'Sluiten', onclick: () => dicht() }, ico('nee')) : null),
    el('div.venster-in', {}, inhoud),
    knoppen.length ? el('footer', {}, knoppen.map(([tekst, x, hoofd, icoon]) => el(`button.knop${hoofd ? '.hoofd' : ''}`, { type: 'button', onclick: () => dicht(typeof x === 'function' ? x() : x) }, icoon ? ico(icoon) : null, tekst))) : null]);
  d.addEventListener('cancel', (e) => { e.preventDefault(); if (sluitbaar) dicht(); });
  // Na enkele keren Escape sluit de browser het venster toch. Een venster dat moet blijven staan, gaat dan weer open.
  d.addEventListener('close', () => { if (!d.isConnected) return; if (sluitbaar) dicht(); else d.showModal(); });
  d.addEventListener('click', (e) => { if (e.target === d && sluitbaar) dicht(); });
  document.getElementById('vensters').append(d);
  d.showModal();
  const h = $('footer .hoofd', d) || $('.venster-in button, .venster-in input', d);
  if (h) h.focus({ preventScroll: true });
  uit.dicht = dicht; uit.dialoog = d;
  return uit;
}

// --- Avatars: dieren die in de filosofie een rol speelden ---
export const AVATARS = [
  ['uil', 'Uil', 'Hegel schreef dat de uil van Minerva pas vliegt als de avond valt.'],
  ['vos', 'Vos', 'Isaiah Berlin verdeelde denkers in vossen, die veel dingen weten, en egels.'],
  ['egel', 'Egel', 'Isaiah Berlin verdeelde denkers in egels, die een groot ding weten, en vossen.'],
  ['schildpad', 'Schildpad', 'Zeno van Elea liet Achilles een wedloop houden met een schildpad.'],
  ['vleermuis', 'Vleermuis', 'Thomas Nagel vroeg hoe het is om een vleermuis te zijn.'],
  ['vlinder', 'Vlinder', 'Zhuangzi droomde dat hij een vlinder was.'],
  ['kat', 'Kat', 'Montaigne vroeg zich af of hij met zijn kat speelde of zijn kat met hem.'],
  ['eend', 'Eend', 'Wittgenstein gebruikte een tekening die een eend of een konijn kan zijn.'],
];

// --- Hoofdmenu ---
export function hoofdmenu({ bewaard, kies }) {
  const knop = (tekst, wat, icoon, hoofd = false, onder = null) => el(`button.knop.groot-knop${hoofd ? '.hoofd' : ''}`, { type: 'button', onclick: () => kies(wat) }, ico(icoon), el('span', {}, tekst, onder ? el('small', {}, onder) : null));
  return el('section.start', { 'aria-label': 'Startscherm' },
    prent('titel', { klas: 'titelprent' }),
    el('h1', {}, 'De Academie'),
    el('p.start-lijn', {}, 'Een spel over 170 denkers, hun ideeën en hun gesprekken'),
    el('nav', { 'aria-label': 'Hoofdmenu' },
      bewaard ? knop('Verder spelen', 'verder', 'pijlR', true, bewaard) : null,
      knop('Leerspel', 'leerspel', 'lamp', false, 'Leer het spel tegen Vos, met tips'),
      knop('Alleen spelen', 'alleen', 'mens', !bewaard, 'Tegen 1, 2 of 3 computers'),
      knop('Samen aan dit scherm', 'nieuw', 'mensen', false, 'Met 2 tot 5 spelers'),
      knop('Samen online spelen', 'online', 'net', false, 'Ieder op een eigen toestel'),
      el('div.menu-klein', {},
        knop('Rondleiding', 'rondleiding', 'vraag'),
        knop('Denkersgids', 'gids', 'tempel'),
        knop('Spelregels', 'regels', 'r0'),
        knop('Instellingen', 'instellingen', 'tandwiel'))),
    el('button.link', { type: 'button', onclick: () => kies('over') }, 'Over dit spel'));
}

// --- Samen aan dit scherm ---
export function nieuwspel(vorige) {
  const rijen = (vorige && vorige.length >= 2 ? vorige : [{ naam: 'Speler 1', soort: 'mens', avatar: 'uil' }, { naam: 'Speler 2', soort: 'mens', avatar: 'vos' }]).map((x) => ({ ...x }));
  const lijst = el('div.spelerlijst');
  const vrijAvatar = () => AVATARS.find(([k]) => !rijen.some((r) => r.avatar === k)) || AVATARS[0];
  const teken = () => {
    leeg(lijst);
    rijen.forEach((r, i) => {
      const a = AVATARS.find(([k]) => k === r.avatar);
      const uitleg = el('p.speler-uitleg', {}, r.soort === 'computer' ? NIVEAUS.find((x) => x.k === r.niveau).uitleg : a[2]);
      lijst.append(el('div.spelerrij', { stijl: { '--kl': `var(--sp${i})` } },
        el('button.avatar', { type: 'button', title: 'Ander dier', 'aria-label': `Dier van speler ${i + 1}: ${a[1]}. Klik voor een ander dier`, onclick: () => { const j = AVATARS.findIndex(([k]) => k === r.avatar); for (let q = 1; q <= AVATARS.length; q++) { const n = AVATARS[(j + q) % AVATARS.length]; if (!rijen.some((x) => x.avatar === n[0])) { if (r.naam === a[1]) r.naam = n[1]; r.avatar = n[0]; break; } } teken(); } }, dier(r.avatar, i)),
        el('input', { type: 'text', value: r.naam, maxLength: 14, 'aria-label': `Naam van speler ${i + 1}`, oninput: (e) => { r.naam = e.target.value; } }),
        el('select', { 'aria-label': `Wie speelt speler ${i + 1}?`, onchange: (e) => { const v = e.target.value; if (v === 'mens') { r.soort = 'mens'; delete r.niveau; } else { r.soort = 'computer'; r.niveau = v; } teken(); } },
          el('option', { value: 'mens', selected: r.soort === 'mens' }, 'Speelt aan dit scherm'),
          NIVEAUS.map((x) => el('option', { value: x.k, selected: r.soort === 'computer' && r.niveau === x.k }, `Computer: ${x.naam}`))),
        el('button.knop.rondje.stil', { type: 'button', 'aria-label': `Speler ${i + 1} weghalen`, disabled: rijen.length <= 2, onclick: () => { rijen.splice(i, 1); teken(); } }, ico('nee')),
        uitleg));
    });
    lijst.append(el('button.knop', { type: 'button', disabled: rijen.length >= 5, onclick: () => { const [k, naam] = vrijAvatar(); rijen.push({ naam, soort: 'computer', niveau: 'docent', avatar: k }); teken(); } }, ico('mens'), 'Speler toevoegen'));
  };
  teken();
  const klaar = () => rijen.map((r, i) => ({ ...r, naam: r.naam.trim() || `Speler ${i + 1}`, kleur: i }));
  return venster('Samen aan dit scherm', [el('p', {}, 'Met 2 tot 5 spelers. Jullie geven het scherm aan elkaar door. Computers kunnen de tafel aanvullen.'), lijst], { klas: 'nieuw', knoppen: [['Start', klaar, true, 'pijlR']] });
}

// --- Spelregels ---
const blok = (b) => {
  if (typeof b === 'string') return el('p', {}, rijk(b, { woorden: true }));
  if (b.lijst) return el('ul', {}, b.lijst.map((x) => el('li', {}, rijk(x, { woorden: true }))));
  if (b.stappen) return el('ol', {}, b.stappen.map((x) => el('li', {}, rijk(x, { woorden: true }))));
  return el('table', {}, el('thead', {}, el('tr', {}, b.tabel.kop.map((x) => el('th', { scope: 'col' }, rijk(String(x)))))), el('tbody', {}, b.tabel.rijen.map((r) => el('tr', {}, r.map((x, i) => el(i ? 'td' : 'th', i ? {} : { scope: 'row' }, rijk(String(x))))))));
};
// De lijst met symbolen: dezelfde tekst als in het infovenster bij elk teken.
const symbolen = () => el('section', { id: 'regel-symbolen' }, el('h3', {}, 'Symbolen'), el('p', {}, 'Je krijgt deze uitleg ook tijdens het spel. Wijs een teken aan met de muis of tik erop. Kan je het op dat moment ook kiezen, hou je vinger er dan even op.'),
  SYMBOLEN.map(([kop, tekens]) => el('div', {}, el('h4', {}, kop), el('ul.tekenlijst', {}, tekens.map((k) => el('li', {}, tekenbeeld(k), el('p', {}, el('b', {}, TEKEN[k].naam), ' ', rijk(TEKEN[k].tekst))))))));
export function regels(naar = null) {
  const inhoud = el('div.regels');
  const nav = el('nav', { 'aria-label': 'Hoofdstukken' });
  for (const r of [...REGELS, { k: 'symbolen', kop: 'Symbolen' }]) nav.append(el('button', { type: 'button', onclick: () => $(`#regel-${r.k}`, inhoud).scrollIntoView({ block: 'start', behavior: 'smooth' }) }, r.kop));
  inhoud.append(...REGELS.map((r) => el('section', { id: `regel-${r.k}` }, el('h3', {}, r.kop), r.blokken.map(blok))), symbolen());
  const v = venster('Spelregels', [nav, inhoud], { klas: 'boekvenster', breed: true });
  if (naar) $(`#regel-${naar}`, inhoud).scrollIntoView({ block: 'start' });
  return v;
}

// --- Venster bij een kaart ---
// De tekst naast de grote kaart, hier en in de Denkersgids: de uitleg, waarom de denker deze kracht heeft, waar het citaat
// vandaan komt en de volledige geboorteplaats. naar(c): toon een leermeester of leerling.
function denkertekst(R, c, naar) {
  const k = R.kaarten[c];
  const meester = k.meester ? R.kaarten.findIndex((x) => x.id === k.meester) : -1;
  const leerling = R.kaarten.map((x, i) => (x.meester === k.id ? i : -1)).filter((i) => i >= 0);
  const link = (i) => el('button.link', { type: 'button', onclick: () => naar(i) }, korteNaam(R.kaarten[i]));
  const regel = (kop, ...tekst) => [el('dt', {}, kop), el('dd', {}, tekst)];
  const versie = proefVan(k); // staat de kracht voorop, dan komt hier wat niet meer op de kaart staat
  return el('div.gids-tekst', {},
    versie ? [el('div', {}, el('h4', {}, k.begrip), el('p', {}, k.kernidee)), versie === 'A' ? el('div.gids-citaat', {}, citaat(k)) : el('div', {}, el('h4', {}, 'Filosofische vraag'), el('p', {}, k.vraag))] : null,
    el('p', {}, k.uitleg),
    k.waarom && !versie ? el('div', {}, el('h4', {}, 'Waarom deze kracht?'), el('p', {}, k.waarom)) : null, // in de proef staat dat op de kaart zelf
    el('dl', {}, regel('Citaat uit', k.bron), regel('Soort citaat', k.soort), k.plaats ? regel('Geboren in', k.plaats) : null,
      k.kenmerk.length ? regel('Kenmerken', k.kenmerk.map((x) => KENMERK[x]).join('; ')) : null,
      k.stroming ? regel('Stroming', k.stroming) : null, k.werk ? regel('Werk', k.werk, k.werkjaar ? ` (${k.werkjaar})` : '') : null,
      meester >= 0 ? regel('Leerling van', link(meester)) : null,
      leerling.length ? regel('Leerlingen', leerling.flatMap((i, j) => (j ? [', ', link(i)] : [link(i)]))) : null),
    kanVoorlezen() ? el('button.knop', { type: 'button', onclick: () => leesVoor(leestekst(k)) }, ico('geluid'), 'Lees voor') : null);
}
// Opent bij een klik op een kaart in het spel. slot: toestand op het bord, werken: de levenswerken van de speler.
export function denkervenster(R, c, { slot = null, werken = [] } = {}) {
  const detail = el('div.gids-detail');
  const v = venster('Over deze denker', detail, { klas: 'denkervenster', breed: true });
  const toon = (i) => { leeg(detail).append(grotekaart(R, i, { slot: i === c ? slot : null, werken }), denkertekst(R, i, toon)); pasKaart($('.gk', detail)); metPijltjes($('.gk', detail)); $('.venster-in', v.dialoog).scrollTop = 0; };
  toon(c);
  return v;
}

// --- Denkersgids ---
const zoekvorm = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function gids(R, eerst = null) {
  let gekozen = eerst ?? 0; let trad = -1; let vraag = '';
  const lijst = el('div.gids-lijst', { role: 'listbox', 'aria-label': 'Denkers' });
  const detail = el('div.gids-detail', { 'aria-live': 'polite' });
  const index = R.kaarten.map((k) => zoekvorm([k.naam, korteNaam(k), k.begrip, k.kernidee, k.stroming, k.werk, k.plaats].join(' ')));
  const orde = R.kaarten.map((_, i) => i).sort((a, b) => R.kaarten[a].geboren - R.kaarten[b].geboren);
  const toon = (c) => {
    gekozen = c;
    leeg(detail).append(grotekaart(R, c), denkertekst(R, c, (i) => { toon(i); $(`[data-c="${i}"]`, lijst)?.scrollIntoView({ block: 'nearest' }); }));
    pasKaart($('.gk', detail)); metPijltjes($('.gk', detail));
    for (const e of $$('[role=option]', lijst)) e.setAttribute('aria-selected', +e.dataset.c === c);
  };
  const teken = () => {
    const q = zoekvorm(vraag.trim());
    const over = orde.filter((i) => (trad < 0 || R.kaarten[i].trad === trad) && (!q || index[i].includes(q)));
    leeg(lijst).append(...over.map((i) => { const k = R.kaarten[i]; return el(`button.gids-item.t${TRADTEKEN[k.trad]}`, { type: 'button', role: 'option', 'data-c': i, 'aria-selected': i === gekozen, onclick: () => toon(i) }, el('span.beeld', { 'aria-hidden': 'true' }, portret(k)), el('span', {}, el('b', {}, korteNaam(k)), el('small', {}, k.begrip))); }));
    if (!over.length) lijst.append(el('p', {}, 'Geen denker gevonden. Probeer een ander woord.'));
    teller.textContent = `${over.length} ${over.length === 1 ? 'denker' : 'denkers'}`;
  };
  const teller = el('span.teller', { role: 'status' });
  const balk = el('div.gids-balk', {},
    el('label', {}, ico('zoek'), el('input', { type: 'search', placeholder: 'Zoek op naam, idee of plaats', 'aria-label': 'Zoek een denker', oninput: (e) => { vraag = e.target.value; teken(); } })),
    el('div.filters', { role: 'group', 'aria-label': 'Traditie' }, [-1, 0, 1, 2, 3, 4].map((t) => el('button', { type: 'button', 'aria-pressed': t === trad, onclick: (e) => { trad = t; for (const b of $$('.filters button', balk)) b.setAttribute('aria-pressed', b === e.currentTarget); teken(); } }, t < 0 ? 'Alle' : [ico(`t${TRADTEKEN[t]}`), TRADNAAM[t]]))), teller);
  teken(); toon(gekozen < 0 ? orde[0] : gekozen);
  const v = venster('Denkersgids', [balk, el('div.gids', {}, lijst, detail)], { klas: 'gidsvenster', breed: true });
  pasKaart($('.gk', detail));
  return v;
}

// --- Logboek ---
export function logboek(log, spelers) {
  const l = el('ol.log');
  let ronde = -1;
  for (const x of log) {
    if (x.ronde !== ronde) { ronde = x.ronde; l.append(el('li.log-ronde', {}, RONDENAAM[ronde])); }
    if (x.soort === 'ronde') continue;
    const kop = x.soort === 'actie' || x.soort === 'stelAan';
    l.append(el(`li${kop ? '.log-kop' : ''}`, { stijl: x.p === null ? {} : { '--kl': `var(--sp${spelers[x.p].kleur})` } }, rijk(x.tekst)));
  }
  if (!log.length) l.append(el('li', {}, 'Nog niets gebeurd.'));
  const v = venster('Logboek', l, { klas: 'logvenster' });
  l.parentElement.scrollTop = 1e9;
  return v;
}

// --- Instellingen ---
// `online`: { code, maker } tijdens een online spel. Valt iemand weg, dan heb je de code weer nodig.
const geenBord = (naam) => `${naam} kon niet opgehaald worden. Ben je online? Probeer het straks opnieuw.`;
export const bordMislukt = (naam) => venster('Bord', el('p', {}, geenBord(naam)), { klas: 'klein', knoppen: [['Klaar', null, true]] });

export function instellingen(I, wijzig, { inSpel = false, uit = false, online = null } = {}) {
  // Op een gsm neemt de adresbalk plaats in. Vanaf het beginscherm opent het spel zonder die balk.
  const alsApp = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
  const tip = opSite() && !alsApp && matchMedia('(pointer: coarse)').matches;
  const keuze = (naam, sleutel, opties, uitleg = null) => el('fieldset', {}, el('legend', {}, naam), el('div.keuzes', {}, opties.map(([x, tekst]) => el('label', {}, el('input', { type: 'radio', name: sleutel, checked: I[sleutel] === x, onchange: () => wijzig(sleutel, x) }), el('span', {}, tekst)))), uitleg ? el('p', {}, uitleg) : null);
  const vink = (naam, sleutel, uitleg) => el('label.vink', {}, el('input', { type: 'checkbox', checked: I[sleutel], onchange: (e) => wijzig(sleutel, e.target.checked) }), el('span', {}, el('b', {}, naam), el('small', {}, uitleg)));
  const bordzin = 'Je keuze geldt enkel op dit toestel.';
  const bordnieuws = el('p', { role: 'status' }, bordzin);
  // Het vinkje staat altijd bij het bord dat er echt staat, ook als dat wat later binnenkomt.
  let bordnu = I.bord;
  const vinkBord = (nr) => { bordnu = nr; const e = $(`[name=bord][value="${nr}"]`, borden); if (e) e.checked = true; };
  const kiesBord = async (nr) => {
    const traag = setTimeout(() => { bordnieuws.textContent = `${BORDNAAM[nr]} wordt opgehaald.`; }, 250);
    const uitslag = await wijzig('bord', nr);
    clearTimeout(traag);
    if (uitslag === 'later') return;
    if (uitslag === 'nee') { vinkBord(bordnu); bordnieuws.textContent = geenBord(BORDNAAM[nr]); return; }
    bordnieuws.textContent = bordzin; opzij();
  };
  const borden = el('fieldset', {}, el('legend', {}, 'Bord'), el('div.kaartkeuze.borden', {}, [STANDAARDBORD, ...[1, 2, 3, 0].filter((nr) => nr !== STANDAARDBORD)].map((nr) => el('label.keuzekaart', {}, el('input', { type: 'radio', name: 'bord', value: nr, checked: I.bord === nr, onchange: () => kiesBord(nr) }), el('span.keuze-in', {}, prent(`bord:${nr}`), el('b', {}, BORDNAAM[nr]))))), bordnieuws);
  const v = venster('Instellingen', [
    online ? el('div.codekaart.klein', {}, el('span', {}, 'Code van dit spel'), el('b', { 'aria-label': online.code.split('').join(' ') }, online.code), el('small', {}, 'Viel iemand weg? Met deze code komt die weer binnen.')) : null,
    borden,
    keuze('Tempo', 'tempo', [['rustig', 'Rustig'], ['gewoon', 'Gewoon'], ['vlot', 'Vlot'], ['meteen', 'Zonder beweging']]),
    el('fieldset', {}, el('legend', {}, 'Geluid'), el('input', { type: 'range', min: 0, max: 1, step: 0.05, value: I.geluid, 'aria-label': 'Geluidssterkte', oninput: (e) => wijzig('geluid', +e.target.value) })),
    keuze('Tekst op de kaarten', 'tekst', [[1, 'Gewoon'], [1.15, 'Groter'], [1.3, 'Grootst']]),
    keuze('Beeld', 'kwaliteit', [['laag', 'Snel'], ['midden', 'Gewoon'], ['hoog', 'Scherp']], 'Hapert het beeld? Kies Snel. De wijziging geldt bij het volgende spel.'),
    document.fullscreenEnabled ? el('button.knop', { type: 'button', stijl: { justifySelf: 'start' }, onclick: () => { const vol = document.fullscreenElement; Promise.resolve(vol ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); } }, ico('scherm'), document.fullscreenElement ? 'Volledig scherm verlaten' : 'Volledig scherm') : null,
    tip ? el('p.klein', {}, 'Speel je op een gsm of tablet? Kies in het menu van je browser "Zet op beginscherm" of "Toevoegen aan startscherm". Dan opent het spel zonder adresbalk.') : null,
    vink('Volg de andere spelers', 'meekijken', 'Toon het bord van wie aan de beurt is. Staat dit uit, dan blijf je op je eigen bord.'),
    vink('Bevestig je beurt', 'bevestig', 'Zolang er niets nieuws onthuld is, kan je je beurt overdoen.'),
    inSpel && !uit ? el('p.klein', {}, !online ? 'Ga je naar het startscherm, dan blijft je spel bewaard.' : online.maker ? 'Ga je naar het startscherm, dan stopt het spel voor iedereen. Het blijft bewaard: later spelen jullie met dezelfde code verder.' : 'Ga je naar het startscherm, dan verlaat je het spel. Met de code kan je weer meedoen zolang het loopt.') : null,
  ], { klas: 'instelvenster', knoppen: [inSpel ? ['Naar het startscherm', 'menu', false, 'tempel'] : null, inSpel ? ['Spelregels', 'regels', false, 'r0'] : null, ['Klaar', null, true]].filter(Boolean) });
  // Het venster gaat even opzij, zodat je het gekozen bord ziet.
  let klok; const opzij = () => { v.dialoog.classList.add('opzij'); clearTimeout(klok); klok = setTimeout(() => v.dialoog.classList.remove('opzij'), 1600); };
  const volg = (e) => vinkBord(e.detail);
  document.addEventListener('bord', volg);
  v.then(() => { clearTimeout(klok); document.removeEventListener('bord', volg); });
  return v;
}

// --- Denkrichting ---
// extra: iets wat er in het leerspel nog onder komt.
export function doelvenster(R, z, ronde, spelers, wie, { uitslag = false, extra = null } = {}) {
  const t = doeltegel(R, z, ronde);
  const orde = t.tel.map((_, p) => p).sort((a, b) => t.tel[b] - t.tel[a]);
  const top = Math.max(1, ...t.tel);
  return venster(uitslag ? voorbij(ronde) : `Denkrichting: ${t.naam}`, [
    prent(`ronde:${ronde}`, { klas: 'strook' }),
    el('div.doelkop', {}, prent(`pv:${t.d.sleutel}`), el('div', {}, el('b', {}, t.d.naam), el('p', {}, rijk(t.d.tekst, { woorden: true })))),
    el('ol.stand', {}, orde.map((p) => el('li', { stijl: { '--kl': `var(--sp${spelers[p].kleur})` } }, el('span.avatar', { 'aria-hidden': 'true' }, dier(spelers[p].avatar, spelers[p].kleur)), el('span.stand-naam', {}, wie(p)), el('span.balk', { 'aria-hidden': 'true' }, el('i', { stijl: { width: `${(100 * t.tel[p]) / top}%` } })), el('b', {}, t.tel[p]), t.klaar ? el('span.stand-pt', {}, `${t.pt[p]} ${t.pt[p] === 1 ? 'punt' : 'punten'}`) : null))),
    t.klaar ? null : el('p.klein', {}, `Eerste ${t.prijs[0]}, tweede ${t.prijs[1]}, derde ${t.prijs[2]} punten. Wie er geen heeft, krijgt niets.`),
    extra,
  ], { klas: 'doelvenster', knoppen: [['Verder', null, true]] });
}

// --- Doorgeven ---
export const doorgeven = (speler, wat = 'is aan de beurt') => venster('Geef het scherm door', el('div.doorgeef', { stijl: { '--kl': `var(--sp${speler.kleur})` } }, el('span.avatar', { 'aria-hidden': 'true' }, dier(speler.avatar, speler.kleur)), el('p', {}, el('b', {}, speler.naam), ` ${wat}. De anderen kijken even weg.`)), { klas: 'klein.dicht', sluitbaar: false, knoppen: [[`Ik ben ${speler.naam}`, 1, true]] });

// --- Een idee kiezen ---
// Een rij grote knoppen, een per idee. doelen: [{ i, t }]. kies(i) geeft het antwoord.
export const ideeknoppen = (doelen, kies) => el('div.ideeknoppen', {}, doelen.map((x) => el('button.ideeknop', { type: 'button', onclick: () => kies(x.i) }, munt(x.t, { stil: true }), IDEENAAM[x.t])));

// Het lampje van het leerspel op wat de tip aanraadt.
export const raadlamp = () => el('span.raadlamp', { 'aria-hidden': 'true' }, ico('lamp'));

// Een speler pakt een idee terwijl een ander aan de beurt is. Het kader zegt wie dat veroorzaakt en waarom, en toont de
// stenen als grote knoppen. De rest van het scherm is gedimd.
// v: de vraag uit spel/vragen.js, met v.door. bib: de stenen in de Bibliotheek. speler: wie aan de beurt is.
// terug(): neemt de vorige keuze terug, of null als dat niet kan. Dat kan als twee eigen denkers na elkaar reageren.
// tip en raad: in het leerspel de tip bij deze keuze, en welke keuze die aanraadt.
export function ideekader(R, v, { bib, speler, kies, terug = null, tip = null, raad = null }) {
  const k = R.kaarten[v.door.c];
  const keuze = el('div.gd-keuze');
  let wild = null; // de steen met het Wilde Idee waarvoor de speler nu een idee kiest
  const toonStenen = () => {
    leeg(keuze).append(el('div', {}, el('p.gd-doe', {}, 'Kies een steen.'), v.uitleg ? el('p', {}, v.uitleg) : null),
      el('div.dobbels', {}, bib.map((z, j) => {
        const x = v.doelen.filter((y) => y.z === z);
        const aan = tip && x.some((y) => y.i === raad) && bib.indexOf(z) === j;
        return el(`button.dobbel${aan ? '.raad' : ''}`, { type: 'button', 'aria-label': `${z === 5 ? 'Wilde Idee: kies zelf welk idee' : IDEENAAM[z]}${aan ? ', aangeraden' : ''}`, onclick: () => (x.length > 1 ? toonIdeeen(x, j) : kies(x[0].i)) }, el(`span.zijde.z${z}`, { 'aria-hidden': 'true' }, ico(z === 5 ? 'idee' : IDEETEKEN[z])), z === 5 ? 'Wilde Idee' : IDEENAAM[z], aan ? raadlamp() : null);
      })),
      v.knoppen.length || terug ? el('div.gd-knoppen', {}, v.knoppen.map((x) => el('button.knop', { type: 'button', onclick: () => kies(x.i) }, x.tekst)),
        terug ? el('button.knop', { type: 'button', onclick: terug }, ico('terug'), 'Terug') : null) : '');
  };
  const toonIdeeen = (doelen, j) => {
    wild = j;
    const knoppen = ideeknoppen(doelen, kies); if (tip) [...knoppen.children].forEach((b, n) => { if (doelen[n].i === raad) { b.classList.add('raad'); b.append(raadlamp()); } });
    leeg(keuze).append(el('p.gd-doe', {}, 'Welk idee wordt het?'), knoppen, el('div.gd-knoppen', {}, el('button.knop', { type: 'button', onclick: naarStenen }, ico('terug'), 'Andere steen')));
    ($('.raad', keuze) ?? $('button', keuze)).focus();
  };
  const naarStenen = () => { toonStenen(); $$('.dobbel', keuze)[wild].focus(); wild = null; };
  toonStenen();
  const uit = venster('Jij krijgt een idee', el(`div.gd${tip ? '.met-tip' : ''}`, {},
    el(`div.toets-kaart.t${TRADTEKEN[k.trad]}`, { 'aria-hidden': 'true' }, el('div.beeld', {}, portret(k)), el('b', {}, korteNaam(k))),
    el('div.gd-wie', { id: 'gd-wie', stijl: { '--kl': `var(--sp${speler.kleur})` } }, el('span.avatar', { 'aria-hidden': 'true' }, dier(speler.avatar, speler.kleur)), el('p', {}, el('b', {}, v.door.wat), ' ', rijk(v.door.waarom))),
    tip, keuze), { klas: 'gedwongen', sluitbaar: false });
  uit.dialoog.setAttribute('aria-describedby', 'gd-wie');
  uit.dialoog.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && wild !== null) { e.preventDefault(); naarStenen(); }
    if (terug && (e.key === 'z' || e.key === 'Z')) terug();
  });
  return uit;
}

// --- Einde ---
const POSTEN = [['kaarten', 'Denkers', 'mens'], ['eieren', 'Boeken', 'boek'], ['geciteerd', 'Geciteerde kaarten', 'kaart'], ['opgeslagen', 'Bewaarde ideeën', 'idee'], ['doelen', 'Denkrichtingen', 'vlag'], ['bonus', 'Levenswerk', 'zegel'], ['overig', 'Gele krachten', 'geel']];
export function einde(R, z, spelers, kijker, onder = null) {
  const e = z.eind; const w = winnaars(e);
  const naam = (p) => z.sp[p].naam;
  const best = (k) => Math.max(...e.map((x) => x[k]));
  const orde = e.map((_, p) => p).sort((a, b) => e[b].totaal - e[a].totaal || e[b].rest - e[a].rest);
  const alleen = spelers.filter((x) => x.soort === 'mens').length === 1;
  // Gelijke punten, en toch een winnaar: dan beslisten de ideeën die over waren.
  const punten = `${e[w[0]].totaal} punten${w.length === 1 && e.filter((x) => x.totaal === e[w[0]].totaal).length > 1 ? ' en de meeste ideeën over' : ''}`;
  const kop = w.length > 1 ? `${w.map(naam).join(' en ')} winnen samen` : alleen && w[0] === kijker ? `Je wint met ${punten}` : `${naam(w[0])} wint met ${punten}`;
  const tabel = el('table.eindtabel', {},
    el('thead', {}, el('tr', {}, el('th', {}, el('span.sr', {}, 'Bron van punten')), orde.map((p) => el('th', { scope: 'col', stijl: { '--kl': `var(--sp${spelers[p].kleur})` } }, el('span.avatar', { 'aria-hidden': 'true' }, dier(spelers[p].avatar, spelers[p].kleur)), naam(p))))),
    el('tbody', {}, POSTEN.map(([k, tekst, icoon]) => el('tr', {}, el('th', { scope: 'row' }, el('span.post', {}, ico(icoon), tekst)), orde.map((p) => el('td', {}, el(`span${e[p][k] && e[p][k] === best(k) ? '.best' : ''}`, {}, e[p][k]))))),
      el('tr.totaal', {}, el('th', { scope: 'row' }, 'Totaal'), orde.map((p) => el('td', {}, e[p].totaal)))));
  const werken = el('div.eindwerken', {}, orde.map((p) => el('div', {}, el('h4', {}, naam(p)), z.sp[p].bonus.map((b) => levenswerk(R, b, { z, p })))));
  return venster(kop, [tabel, el('div.eind-onder', {}, werken, napraten(R, z, kijker))], { klas: 'eindvenster', breed: true, onder, knoppen: [['Borden bekijken', 'kijk', false, 'oog'], ['Naar het startscherm', 'menu', false, 'tempel'], ['Nog een spel', 'nieuw', true, 'terug']] });
}

// Vragen om over na te praten, met denkers die echt op het bord liggen.
export function napraten(R, z, p) {
  const op = z.sp[p].rijen.flat().map((x) => R.kaarten[x.c]);
  const vragen = [];
  const paar = kiesPaar(op);
  if (paar) vragen.push(`${paar[0].naam} en ${paar[1].naam} zitten in dezelfde academie. Waarover zouden ze het oneens zijn?`);
  const citaat = z.sp[p].rijen.flat().find((x) => x.g.length);
  if (citaat) vragen.push(`${wieCiteert(R.kaarten[citaat.c], R.kaarten[citaat.g[0]]).map((k) => k.naam).join(' citeert ')}. Wat zou de ene van de andere kunnen leren?`);
  if (op.length) { const k = op.reduce((a, b) => (b.uitleg.length > a.uitleg.length ? b : a)); vragen.push(`“${k.begrip}” hoort bij ${k.naam}. Leg het uit met een voorbeeld uit je eigen leven.`); }
  vragen.push('Welke denker op je bord zou je vandaag om raad vragen, en waarover?');
  return el('div.napraten', {}, el('h4', {}, 'Om over na te praten'), el('ol', {}, vragen.map((x) => el('li', {}, x))));
}
function kiesPaar(op) {
  let best = null; let ver = -1;
  for (const a of op) for (const b of op) if (a.trad < b.trad && a.trad < 4 && b.trad < 4) { const d = Math.abs(a.geboren - b.geboren); if (d > ver) { ver = d; best = [a, b]; } }
  return best;
}

export function over(R) {
  return venster('Over dit spel', [
    el('p', {}, 'De Academie is een spel over filosofen. De opbouw van het spel volgt Wingspan van Elizabeth Hargrave (Stonemaier Games). De Academie is een eigen bewerking en geen officiële uitgave.'),
    el('p', {}, `Het spel telt ${R.kaarten.length} denkers. De feiten in de oorspronkelijke teksten zijn nagekeken in december 2026. De tekeningen zijn met de computer gemaakt in de stijl van waterverf en vergeleken met foto’s, schilderijen of bustes als die er zijn. Van veel oude denkers bestaat geen portret uit hun eigen tijd.`),
    el('p', {}, 'Iconen: ', el('a', { href: 'https://game-icons.net/', target: '_blank', rel: 'noopener' }, 'game-icons.net'), `, makers ${MAKERS.join(', ')}, licentie `, el('a', { href: 'https://creativecommons.org/licenses/by/3.0/', target: '_blank', rel: 'noopener' }, 'CC BY 3.0'), '. De kleuren zijn aangepast. Letters: Vollkorn en Atkinson Hyperlegible Next, licentie SIL OFL. 3D: three.js, licentie MIT. Gezichten in de tekeningen: vormen uit ICT-FaceKit (USC Institute for Creative Technologies), licentie MIT. Samen spelen: PeerJS, licentie MIT.'),
    el('p', {}, 'Het spel bewaart enkel op dit toestel wat je instelt en waar je zit. Er gaan geen gegevens naar een server. Speel je samen online, dan zoekt een openbare dienst (PeerJS) de verbinding tussen de toestellen.'),
    opSite() ? el('p', {}, el('a', { href: 'klassiek/' }, 'Naar de eerste versie van de app')) : null,
    el('details.licenties', {}, el('summary', {}, 'Volledige licentieteksten'), el('pre', { tabIndex: 0 }, (document.getElementById('licenties')?.textContent || '').replaceAll('<\\/', '</'))),
  ], { klas: 'klein-venster', knoppen: [['Sluiten', null, true]] });
}
export { eindscore, platteTekst };
