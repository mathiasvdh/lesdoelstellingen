// Kaarten als HTML: klein in de hand, groot om te lezen, levenswerken en denkrichtingen.
// Opbouw van een kaart: de tekening over heel de breedte, een band in de kleur van de traditie met de naam, een strook
// met de spelgegevens, het idee van de denker en onderaan de kracht.
import { BOEKKOST, bonusPunten, telBonus, telDoel } from '../engine/motor.js';
import { IDEETEKEN, KLEUR as KRACHT, RIJNAAM, RONDENAAM, TRADNAAM, TRADTEKEN, krachtDelen, krachtLevert, krachtPicto, krachtTekst, platteTekst } from '../data/tekst.js';
import { WAARD } from '../data/uitleg.js';
import { korteNaam, leefjaren, stad } from '../data/namen.js';
import { CITAATVRAGEN, KORT, VERSIES, aanloopVan, proefVan } from '../data/kaartproef.js';
import { portret } from './portret.js';
import { prent } from './beelden.js';
import { el, ico, metInfo, munt, rijk } from './basis.js';

// Een zin na een dubbelepunt begint met een kleine letter, tenzij er een naam vooraan staat.
const klein = (z) => (/^(God|Afrika)\b/.test(z) ? z : z.charAt(0).toLowerCase() + z.slice(1));
const lijst = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} of ${a.at(-1)}`);

// info: geef elk teken een infovenster. Dat is zo op een grote kaart. In de hand staan geen infovensters.
export function kosten(k, { klas = '', info = false } = {}) {
  const m = (t) => (info ? metInfo(munt(t), typeof t === 'number' ? IDEETEKEN[t] : t) : munt(t));
  const uit = el(`span.kosten${klas ? `.${klas}` : ''}`);
  if (!k.kostTot) { uit.append(el('span.gratis', {}, 'gratis')); return uit; }
  let eerste = true;
  k.kost.forEach((n, i) => { for (let j = 0; j < n; j++) { if (k.of && !eerste) uit.append(el('span.of', {}, 'of')); uit.append(m(i)); eerste = false; } });
  for (let j = 0; j < k.wild; j++) uit.append(m('idee'));
  return uit;
}
export const kostTekst = (k) => {
  if (!k.kostTot) return 'kost niets';
  const d = k.kost.flatMap((n, i) => (n ? [`${n} {${IDEETEKEN[i]}}`] : []));
  if (k.wild) d.push(`${k.wild} {idee}`);
  return `kost ${platteTekst(k.of ? lijst(d) : d.join(', '))}`;
};
export const punten = (n) => el('span.punten', { role: 'img', 'aria-label': `${n} ${n === 1 ? 'punt' : 'punten'}` }, ico('punt'), el('b', { 'aria-hidden': 'true' }, n));
export const boekjes = (n, vol = 0) => el('span.boekjes', { role: 'img', 'aria-label': vol ? `${vol} van ${n} boeken` : `plaats voor ${n} ${n === 1 ? 'boek' : 'boeken'}` }, Array.from({ length: n }, (_, i) => ico('boek', i < vol ? 'vol' : '')));
const rijtekens = (k) => el('span.rijen', { role: 'img', 'aria-label': `kan in ${lijst(k.rijen.map((r) => RIJNAAM[r]))}` }, [0, 1, 2].map((r) => el(`span.rij.r${r}${k.rijen.includes(r) ? '' : '.niet'}`, {}, ico(`r${r}`))));

// De kracht in tekens. Op een grote kaart (info) heeft elk teken een infovenster.
function picto(kr, info = false) {
  const d = krachtPicto(kr);
  const teken = (k, i) => {
    const e = IDEETEKEN.includes(k) || k === 'idee' ? munt(k, { stil: true }) : info ? el('span.pt', {}, ico(k)) : ico(k);
    return info ? metInfo(e, k === 'mens' && d[i + 1] === 'elk' ? 'elk' : ['punt', 'zegel'].includes(k) ? `kracht${k}` : k) : e; // in een kracht betekenen die twee iets anders
  };
  return el('span.picto', info ? { role: 'group', 'aria-label': 'De kracht in tekens' } : { 'aria-hidden': 'true' }, d.map((x, i) => (typeof x === 'string' ? el('span', { 'aria-hidden': 'true' }, x) : teken(x.k, i))));
}

// Is een naam te lang voor een kaart in de hand, dan worden de letters kleiner. Zo valt er niets van de naam weg.
const NAAMVAK = 6.4; const NAAMLETTER = 1.02; // breedte van het vak en grootte van de letter in rem, zie .hk .naam
const naammaat = new Map(); let meter = null;
function letter(naam) {
  if (!naammaat.has(naam)) {
    meter ||= document.createElement('canvas').getContext('2d'); meter.font = '700 100px Vollkorn, serif';
    const nodig = meter.measureText(naam).width / 100;
    naammaat.set(naam, nodig * NAAMLETTER > NAAMVAK * 0.98 ? `${((NAAMVAK * 0.98) / nodig).toFixed(3)}rem` : '');
  }
  return naammaat.get(naam);
}

// Kaart in de hand. Volledige inhoud zit in het label, zodat een schermlezer niets mist.
// werken: de levenswerken van de speler. Telt de denker voor een ervan mee, dan staat er een zegel op de kaart.
export function handkaart(R, c, { werken = [] } = {}) {
  const k = R.kaarten[c];
  const teltVoor = werken.filter((b) => telt(R, b, c)).map((b) => R.bonussen[b].naam);
  const kr = k.kracht;
  const naam = korteNaam(k);
  return el(`button.hk.t${TRADTEKEN[k.trad]}`, {
    type: 'button', 'data-c': c,
    'aria-label': `${k.naam}. ${k.vp} ${k.vp === 1 ? 'punt' : 'punten'}, ${platteTekst(kostTekst(k))}, kan in ${lijst(k.rijen.map((r) => RIJNAAM[r]))}, ${TRADNAAM[k.trad]}, plaats voor ${k.cap} ${k.cap === 1 ? 'boek' : 'boeken'}. ${kr ? `${KRACHT[kr.kl].naam}: ${platteTekst(krachtTekst(kr))}` : 'Geen kracht.'}${teltVoor.length ? ` Telt mee voor ${teltVoor.join(' en ')}.` : ''}`,
  },
  el('span.beeld', { 'aria-hidden': 'true' }, portret(k)),
  el('span.kop', { 'aria-hidden': 'true' }, kosten(k), punten(k.vp)),
  el('span.tr', { 'aria-hidden': 'true' }, ico(`t${TRADTEKEN[k.trad]}`)),
  teltVoor.length ? el('span.telt', { 'aria-hidden': 'true' }, ico('zegel')) : null,
  el('span.naam', { 'aria-hidden': 'true', stijl: { fontSize: letter(naam) } }, naam),
  el('span.onder', { 'aria-hidden': 'true' }, rijtekens(k), el('span.boektal', {}, k.cap, ico('boek'))),
  el(`span.kr.k${kr ? kr.kl : 'geen'}`, { 'aria-hidden': 'true' }, kr ? picto(kr) : 'geen kracht'));
}

// Telt deze denker mee voor dat levenswerk? Enkel bij levenswerken die naar de kaart zelf kijken.
export const telt = (R, b, c) => !!(R.bonussen[b].past && R.bonussen[b].past[c]);

// De rijen waarin een denker kan staan. Is dat er maar een, dan staat de naam erbij.
const rijkeuze = (k) => el('span.rijen', { role: 'group', 'aria-label': `kan in ${lijst(k.rijen.map((r) => RIJNAAM[r]))}` }, k.rijen.map((r) => metInfo(el(`span.rij.r${r}${k.rijen.length === 1 ? '.met' : ''}`, {}, ico(`r${r}`), k.rijen.length === 1 ? el('span', {}, RIJNAAM[r]) : null), `in${r}`)));
// Een kort citaat staat groter dan een lang.
const citaatmaat = (t) => (t.length <= 24 ? '.kort' : t.length <= 46 ? '' : '.lang');
export const citaat = (k) => el(`blockquote${citaatmaat(k.citaat)}`, {}, el('i', { 'aria-hidden': 'true' }, '\u00ab'), k.citaat, el('i', { 'aria-hidden': 'true' }, '\u00bb'));

// Proef: elke zin van de kracht staat op een eigen regel. Bij een roze kracht staat eerst wanneer ze werkt. Na een vraag toont een
// vinkje wat er gebeurt als het antwoord ja is, en een kruisje wat er anders gebeurt. De woorden zelf blijven die van de kaart. Wat na
// 'Als ...:' komt, staat nu op een eigen regel en begint daarom met een hoofdletter.
function krachtstappen(regel) {
  const [, als, vervolg] = /^(Als [^:]+:) (.+)$/s.exec(regel) ?? [null, null, regel]; let naVraag = false;
  const rest = als ? vervolg.charAt(0).toUpperCase() + vervolg.slice(1) : vervolg;
  return [als ? el('span.als', {}, rijk(als)) : null, ...rest.split(/(?<=[.?!])\s+(?=[A-ZÀ-Ý0-9{])/).map((z) => {
    const anders = /^Anders\b/.test(z); const ja = naVraag && !anders; if (!anders) naVraag = z.endsWith('?');
    return el(`span.zin${ja ? '.ja' : anders ? '.nee' : ''}`, {}, ja ? ico('ja') : anders ? ico('nee') : null, el('span', {}, rijk(z)));
  })];
}

// Proef: wanneer de kracht werkt. Dat is de eerste zin van de uitleg bij de kleur, dezelfde als in de Spelregels. Staat de rij vast,
// dan staat ze er met naam.
const wanneer = (kr, rij) => { const z = KRACHT[kr.kl].uitleg.split(/(?<=\.)\s+/)[0]; return rij === null ? z : z.replace('de rij van deze denker', `{r${rij}}`); };

// Proef B1 tot B5: de korte kracht, zoals op een kaart van Wingspan. De tekst is in elke versie dezelfde (KORT en AANLOOP in
// data/kaartproef.js), de opmaak verschilt. Geeft het blok van de kracht en, bij B5, de regel die boven het citaat komt.
function korteKracht(k, kr, versie, hier, krachtnaam) {
  const naam = korteNaam(k); const tekst = KORT[k.id]; const ref = aanloopVan(k);
  const soort = (inlijn = false) => metInfo(el('b.soort', {}, ico(kr.kl), el('span', {}, `${KRACHT[kr.kl].naam}${inlijn ? ':' : ''}`)), kr.kl);
  const merk = () => metInfo(el('span.kteken', {}, ico(kr.kl)), kr.kl);
  // De naam van de kracht (Navolging, Kritiek ...) staat vet voor de zin. Na een dubbelepunt begint de zin met een kleine letter.
  const zin = (voor = null, laag = false, metNaam = true) => { const kn = metNaam ? krachtnaam : null; return el('p.kort', {}, voor, voor ? ' ' : null, kn ? el('b.kn', {}, `${kn}: `) : null, el('span.doe', {}, rijk(kn || laag ? klein(tekst) : tekst))); };
  const verwijzing = () => el('p.ref', {}, ref);
  // Wanneer de kracht werkt, als begin van een gewone zin.
  const aanzet = { bruin: hier === null ? `Kies je de rij van ${naam}?` : `Kies je {r${hier}}?`, wit: 'Bij aanstelling:', roze: null, blauw: 'Op het einde van de ronde:', geel: 'Op het einde van het spel:' }[kr.kl];
  const klas = `div.gk-kracht.k${kr.kl}.kv.kv${versie[1]}`;
  switch (versie) {
    case 'B1': return [el(klas, {}, el('div.kr-kop', {}, soort()), zin(), verwijzing()), null];
    case 'B2': return [el(klas, {}, merk(), el('div.tekst', {}, zin(aanzet ? el('span.aanzet', {}, rijk(aanzet)) : null, !!aanzet && aanzet.endsWith(':')), verwijzing())), null];
    case 'B3': return [el(klas, {}, el('div.kr-kop', {}, soort(), picto(kr, true)), zin(), verwijzing()), null];
    case 'B4': return [el(klas, {}, el('div.links', {}, merk(), el('b', {}, KRACHT[kr.kl].naam)), el('div.tekst', {}, zin(), verwijzing())), null];
    default: return [el(klas, {}, zin(soort(true), true, false)), el('p.brug', {}, krachtnaam ? el('b', {}, `${krachtnaam}. `) : null, ref)];
  }
}

// Grote kaart om te lezen. slot: toestand op het bord ({e,b,g}) als de denker al aangesteld is. rij: de rij waar hij dan staat.
// werken: de levenswerken van de speler, om te tonen voor welk ervan deze denker meetelt.
export function grotekaart(R, c, { slot = null, rij = null, extra = null, lees = null, werken = [] } = {}) {
  const k = R.kaarten[c];
  const kr = k.kracht; const { naam: krachtnaam, tekst: regel } = krachtDelen(kr);
  const [, naam, ook] = /^(.*?)(?:\s*\(([^)]*)\))?$/.exec(k.naam); // 'Averroes (Ibn Rushd)'
  const teltVoor = werken.filter((b) => telt(R, b, c)).map((b) => R.bonussen[b].naam);
  const citaten = slot && slot.g.length ? slot.g.filter((x) => x >= 0).map((x) => korteNaam(R.kaarten[x])) : [];
  const bij = [
    teltVoor.length ? el('p.teltvoor', {}, metInfo(el('span.telt', {}, ico('zegel')), 'zegel'), el('span', {}, 'Telt mee voor ', el('b', {}, teltVoor.join(' en ')))) : null,
    citaten.length ? el('p', {}, el('b', {}, 'Geciteerde kaarten: '), citaten.join(', ')) : null,
    slot && slot.b ? el('p', {}, el('b', {}, 'Bewaarde ideeën: '), slot.b) : null,
    extra].filter(Boolean);
  const versie = proefVan(k); // de proef met de kracht voorop: zie data/kaartproef.js
  // In de proef staat het blok in een vaste volgorde: wanneer de kracht werkt, wat ze doet, wat dat waard is en wat ze met de denker
  // te maken heeft. De eerste drie zeggen wat de Spelregels zeggen, het laatste is de link met de denker.
  const hier = rij ?? (k.rijen.length === 1 ? k.rijen[0] : null);
  const [kortBlok, brug] = kr && versie in VERSIES ? korteKracht(k, kr, versie, hier, krachtnaam) : [null, null];
  const kracht = kortBlok ?? (kr ? el(`div.gk-kracht.k${kr.kl}${regel.length > 95 ? '.lang' : regel.length < 50 ? '.kort' : ''}`, {},
    el('div.kr-kop', {}, metInfo(el('b', {}, ico(kr.kl), KRACHT[kr.kl].naam), kr.kl), picto(kr, true)),
    versie ? el('p.wanneer', {}, rijk(wanneer(kr, hier))) : null,
    krachtnaam ? el('h4', {}, krachtnaam) : null,
    versie ? null : el('p.aanloop', {}, aanloopVan(k)),
    el('p.regel', {}, versie ? krachtstappen(regel) : rijk(regel)),
    versie ? krachtLevert(kr).map((w) => el('p.waard', {}, el('span.punten', { 'aria-hidden': 'true' }, ico('punt'), el('b', {}, 1)), el('span', {}, WAARD[w]))) : null,
    versie ? el('p.aanloop', {}, el('b', {}, 'Waarom deze kracht? '), aanloopVan(k)) : null) : el('div.gk-kracht.kgeen', {}, el('p.regel', {}, 'Deze denker heeft geen kracht.')));
  const filosofie = versie === 'A' ? el('div.gk-filo', {}, el('p.filo-vraag', {}, k.vraag))
    : versie ? el('div.gk-filo', {}, brug, citaat(k), el('ul.filo-vragen', {}, CITAATVRAGEN[k.id].map((x) => el('li', {}, x)))) : null;
  return el(`article.gk.t${TRADTEKEN[k.trad]}${versie ? '.krachtvoorop' : ''}`, { 'data-c': c, 'aria-label': k.naam },
    el('div.gk-kop', {},
      el('div.beeld', { 'aria-hidden': 'true' }, portret(k, { groot: true })),
      el('div.gk-band', {},
        el('div.wie', {},
          el('h3', {}, naam),
          el('p.jaren', {}, ook ? `${ook} ` : null, leefjaren(k), k.plaats ? [' \u00b7 ', el('span', {}, stad(k.plaats))] : null)),
        metInfo(el('p.trad', {}, ico(`t${TRADTEKEN[k.trad]}`), el('span', {}, TRADNAAM[k.trad])), `t${TRADTEKEN[k.trad]}`))),
    el('div.gk-spel', {},
      el('span', {}, el('small', {}, 'Kost'), kosten(k, { info: true })),
      el('span', {}, el('small', {}, 'Rij'), rijkeuze(k)),
      el('span', {}, el('small', {}, 'Boeken'), !k.cap ? el('b.geen', {}, 'geen') : metInfo(boekjes(k.cap, slot ? slot.e : 0), 'plaats')),
      el('span', {}, el('small', {}, 'Punten'), metInfo(punten(k.vp), 'punt'))),
    versie ? [kracht, filosofie] : [el('div.gk-idee', {},
      citaat(k),
      el('p.vraag-op-kaart', {}, k.vraag),
      el('p.kern', {}, el('b', {}, `${k.begrip}: `), klein(k.kernidee))), kracht],
    bij.length ? el('div.gk-bij', {}, bij) : null,
    lees ? el('button.knop.klein.voorlezen', { type: 'button', onclick: () => lees(leestekst(k)) }, ico('geluid'), 'Lees voor') : null);
}
// Een grote kaart is hoogstens zo hoog als een speelkaart van 420 op 720. Is de tekst langer, dan wordt eerst de tekening
// minder hoog, zolang het hele gezicht erop blijft. Helpt dat niet genoeg, dan worden de letters iets kleiner. Er valt
// nooit tekst weg. Roep dit op als de kaart op het scherm staat.
export function pasKaart(g) {
  if (!g || !g.offsetWidth) return;
  const teHoog = () => g.offsetHeight > (g.offsetWidth * 720) / 420 + 0.5;
  for (let h = 205; h >= 160; h -= 5) { g.style.setProperty('--bh', h); if (!teHoog()) return; }
  for (let m = 0.98; m >= 0.8; m -= 0.02) { g.style.setProperty('--letter', m.toFixed(2)); if (!teHoog()) return; }
}
export const leestekst = (k) => `${k.naam}. ${k.citaat} ${k.vraag} ${k.begrip}. ${k.kernidee} ${k.uitleg}`;

// Zachte koppeltekens, zodat het langste woord in een smalle tegel netjes afbreekt.
const breekbaar = (t) => t.replace('natuurwetenschapper', 'natuur\u00ADweten\u00ADschapper');
const TREDE = (b) => (b.per ? [`${b.per} ${b.per === 1 ? 'punt' : 'punten'} per stuk`] : b.trap.map(([n, v], i, a) => `${i + 1 < a.length ? `${n}${a[i + 1][0] - 1 > n ? ` tot ${a[i + 1][0] - 1}` : ''}` : `${n} of meer`}: ${v} punten`));
// Levenswerk met stand (z = beeld, p = speler).
// kort: enkel de prent, de naam en de stand (de rest staat in de grote tegel bij aanwijzen).
export function levenswerk(R, b, { z = null, p = 0, knop = false, kort = false } = {}) {
  const x = R.bonussen[b];
  const nu = z && z.sp[p].rijen ? telBonus(R, z, p, x) : null;
  const punten = nu === null ? '' : `${bonusPunten(x, nu)} ${bonusPunten(x, nu) === 1 ? 'punt' : 'punten'}`;
  if (kort) return el('button.lw.kort', { type: 'button', 'data-b': b, 'aria-label': `${x.naam}. ${platteTekst(x.tekst)}. Nu ${nu}, goed voor ${punten}` }, prent(`lw:${x.sleutel}`), el('b.lw-naam', {}, x.naam), el('span.lw-nu', {}, `Nu ${nu}: ${punten}`));
  return el(`${knop ? 'button' : 'div'}.lw`, { type: knop ? 'button' : undefined, 'data-b': b },
    prent(`lw:${x.sleutel}`),
    el('b.lw-naam', {}, x.naam),
    el('span.lw-tekst', {}, rijk(breekbaar(x.tekst))),
    el('span.lw-trap', {}, TREDE(x).map((t) => el('span', {}, t))),
    nu === null ? null : el('span.lw-nu', {}, `${z.fase === 'einde' ? '' : 'Nu '}${nu}, goed voor ${punten}`));
}

// De denkrichting van een ronde, met de stand van elke speler.
export function doeltegel(R, z, ronde) {
  const d = R.doelen[z.doelen[ronde]];
  const klaar = z.uitslag[ronde];
  const tel = klaar ? klaar.tel : z.sp.map((_, p) => telDoel(R, z, p, d));
  return { d, tel, pt: klaar ? klaar.pt : null, prijs: R.doelpunten[ronde], naam: RONDENAAM[ronde], klaar: !!klaar };
}
// Een doel in symbolen, voor de bovenbalk als er weinig plaats is.
export function doelkort(d) {
  const rij = (r) => el(`span.rij.r${r}`, {}, ico(`r${r}`)); const trad = (t) => el(`span.vlak.t${TRADTEKEN[t]}`, {}, ico(`t${TRADTEKEN[t]}`)); const w = (t) => el('span.w', {}, t);
  switch (d.tel) {
    case 'rij': return [ico('mens'), w('in'), rij(d.x)];
    case 'boekenRij': return [ico('boek'), w('in'), rij(d.x)];
    case 'boekenTrad': return [ico('boek'), w('op'), trad(d.x)];
    case 'tradBoek': return [trad(d.x), w('met'), ico('boek')];
    case 'sets': return [ico('boek'), 'reeks'];
    default: return [ico('mens'), w('in'), ico('tempel')];
  }
}
export { BOEKKOST };
