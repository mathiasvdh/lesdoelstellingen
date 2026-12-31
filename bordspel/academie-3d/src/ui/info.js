// Het infovenster: wijs een teken aan met de muis, tik erop of ga er met het toetsenbord naartoe, en je leest wat het is en wat
// je ermee doet. Welk teken het is, staat in data-info. De teksten staan in data/uitleg.js. Hangt de tekst van de stand af, dan
// staat hij in data-naam en data-tekst.
//
// Een tik voor uitleg voert nooit een zet uit. Ligt het teken op iets wat je nu kan kiezen, dan is een gewone tik een keuze en
// krijg je de uitleg door je vinger even stil te houden. Na zo'n lange tik gebeurt er verder niets. Hetzelfde geldt voor een kaart op
// je bord die je kan kiezen: hou je je vinger erop, dan lees je ze groot.
import { TEKEN } from '../data/uitleg.js';
import { IDEETEKEN, platteTekst } from '../data/tekst.js';
import { $$, el, ico, leeg, munt, rijk } from './basis.js';

const WACHT = 260; // zo lang rust de muis op een teken voor de uitleg komt, in ms
const LANG = 450; // vanaf zo lang is het een lange tik
const NET = 120; // zo kort na een toets hoort een verplaatsing van de focus nog bij die toets, in ms

// Het teken zelf, zoals het in de symbolenlijst en in het infovenster staat.
const KAAL = { op0: 'steen', op1: 'boek', op2: 'kaart', plaats: 'boek', stapel: 'kaart', handkaarten: 'kaart', elk: 'mensen', voorraad: 'idee', tafelpunten: 'punt', beurten: 'lijst', menu: 'tandwiel', logboek: 'lijst', uitleg: 'vraag' };
const RUILT = [['kaart', 'steen'], ['steen', 'boek'], ['boek', 'kaart']];
export function tekenbeeld(k) {
  if (/^ruil[012]$/.test(k)) { const [weg, erbij] = RUILT[k.at(-1)]; return el('span.vlak.wissel', {}, ico(weg), '\u2192', ico(erbij)); }
  if (k === 'prijs') return el('span.vlak.prijs', {}, '\u2212', ico('boek'));
  if (k === 'koers') return el('span.vlak.wissel', {}, '2:1');
  if (IDEETEKEN.includes(k) || k === 'idee' || k === 'wild') return munt(k === 'wild' ? 'idee' : k, { stil: true });
  if (/^(r|in)[012]$/.test(k)) return el(`span.rij.r${k.at(-1)}`, {}, ico(`r${k.at(-1)}`));
  if (/^t[CEDNX]$/.test(k)) return el(`span.vlak.${k}`, {}, ico(k));
  if (['bruin', 'wit', 'roze', 'blauw', 'geel'].includes(k)) return el(`span.vlak.k${k}`, {}, ico(k));
  return el('span.vlak.kaal', {}, ico(KAAL[k] ?? k));
}

const lees = (e) => {
  const k = e.dataset.info; const x = TEKEN[k];
  return { beeld: x || e.dataset.beeld ? tekenbeeld(e.dataset.beeld || k) : null, naam: e.dataset.naam || x?.naam, tekst: e.dataset.tekst || x?.tekst || '' };
};

let vak = null; // het infovenster
let bij = null; // het teken waar het nu bij staat
let klok = 0; let vinger = null; let muis = [-1, -1]; let getoetst = -Infinity;
let langeDruk = null; // wat er gebeurt als je je vinger stilhoudt op een kaart op het bord die je kan kiezen
export const bijLangeDruk = (f) => { langeDruk = f; };

function verberg() {
  clearTimeout(klok);
  if (!bij) return;
  bij.removeAttribute('aria-describedby'); bij = null; vak.hidden = true;
}

// Boven het teken, met een pijltje ernaar. Is daar geen plaats, dan eronder. ruim: plaats voor de vinger.
function toon(e, ruim = 10) {
  clearTimeout(klok);
  if (!e.isConnected || !e.getClientRects().length) return;
  const { beeld, naam, tekst } = lees(e); if (!naam) return;
  verberg(); bij = e;
  leeg(vak).append(beeld ?? '', el('p', {}, el('b', {}, naam), ' ', rijk(tekst)));
  (e.closest('dialog') || document.body).append(vak); // een venster ligt boven al de rest
  vak.hidden = false; e.setAttribute('aria-describedby', 'infovenster');
  const v = e.getBoundingClientRect(); const b = vak.offsetWidth; const h = vak.offsetHeight; const rand = 8;
  const x = (v.left + v.right) / 2; const links = Math.max(rand, Math.min(x - b / 2, innerWidth - b - rand));
  const eronder = v.top - ruim - h < rand;
  vak.classList.toggle('eronder', eronder);
  Object.assign(vak.style, { left: `${links}px`, top: `${Math.max(rand, Math.min(eronder ? v.bottom + ruim : v.top - ruim - h, innerHeight - h - rand))}px` });
  vak.style.setProperty('--x', `${Math.max(16, Math.min(x - links, b - 16))}px`);
}

// Gaat een tik hier eerst naar de knop waar het teken op staat? Dat is zo voor alles wat je nu kan kiezen en voor knoppen die zelf
// iets tonen. Op een grote kaart en op een leeg stuk van het bord gaat de uitleg voor. Bij de startkeuze kan je je keuze nog
// veranderen: daar geven enkel de losse tekens in de strook uitleg, en telt een tik in het vak van de kracht als een tik op de
// kaart. Dat vak staat midden op de kaart, waar je vinger landt. Hou je vinger er even stil, dan krijg je de uitleg toch.
function knopEerst(t) {
  const knop = t.closest('button');
  if (!knop || knop.matches('.kaartknop, .blad .lw')) return false;
  if (knop.matches('.kies-kaart')) return !!t.closest('.gk-kracht');
  return !(knop.closest('.plekken') && !knop.matches('.kan'));
}

const vind = (e) => e?.closest?.('[data-info]') ?? null;

// De muis ligt op dit element, ook al meldt de browser dat niet omdat het er net bij kwam.
export function wijsTeken(e) { const t = vind(e); if (!t || t === bij) return; clearTimeout(klok); klok = setTimeout(() => toon(t), WACHT); }

// Roep dit op voor het spel zelf begint te luisteren. Dan komt de uitleg altijd eerst, ook als je ingezoomd bent: daar houdt
// zoomen.js een tik op een keuze nog even vast.
export function startInfo() {
  if (vak) return;
  vak = el('div.info', { id: 'infovenster', role: 'tooltip', hidden: true });
  document.body.append(vak);
  const luister = (soort, doen) => addEventListener(soort, doen, true);
  // Met de muis. Verschuift er iets onder een muis die stil ligt, dan komt er geen uitleg.
  luister('pointerover', (e) => {
    if (e.pointerType === 'touch' || (e.clientX === muis[0] && e.clientY === muis[1])) return;
    const t = vind(e.target); if (t && t === bij) return;
    verberg(); if (t && !e.buttons) klok = setTimeout(() => toon(t), WACHT);
  });
  luister('pointermove', (e) => {
    if (e.pointerType !== 'touch') { muis = [e.clientX, e.clientY]; return; }
    if (vinger && !vinger.lang && Math.hypot(e.clientX - vinger.x, e.clientY - vinger.y) > 8) { clearTimeout(klok); vinger = null; }
  });
  document.documentElement.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') verberg(); });
  // Met de vinger. Een tik ergens anders sluit de uitleg.
  luister('pointerdown', (e) => {
    const t = vind(e.target); verberg(); vinger = null;
    if (e.pointerType !== 'touch') return;
    vinger = { t, x: e.clientX, y: e.clientY, lang: false };
    const kaart = t ? null : e.target.closest?.('.plekken .slot.vol.kan');
    if (t) klok = setTimeout(() => { if (vinger) { vinger.lang = true; toon(t, 22); } }, LANG);
    else if (kaart && langeDruk) klok = setTimeout(() => { if (vinger) { vinger.lang = true; langeDruk(kaart); } }, LANG);
  });
  luister('pointerup', () => { if (vinger && !vinger.lang) clearTimeout(klok); });
  luister('pointercancel', () => { clearTimeout(klok); vinger = null; });
  luister('contextmenu', (e) => { if (vinger) e.preventDefault(); });
  luister('click', (e) => {
    const v = vinger; vinger = null;
    if (!v || !e.detail) return;
    if (!v.lang && (!v.t || vind(e.target) !== v.t || knopEerst(v.t))) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (!v.lang) toon(v.t, 16);
  });
  // Met het toetsenbord. Een knop op het bord toont de uitleg van zijn eerste teken. Zet het spel zelf de focus ergens, dan komt er
  // niets. Escape sluit eerst de uitleg en doet pas daarna iets anders.
  luister('keydown', (e) => {
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) getoetst = performance.now();
    if (e.key === 'Escape' && bij) { verberg(); e.preventDefault(); e.stopImmediatePropagation(); }
  });
  luister('focusin', (e) => {
    if (performance.now() - getoetst > NET) return;
    const t = e.target.matches('[data-info]') ? e.target : e.target.matches('.plekken button') ? $$('[data-info]', e.target).find((x) => x.getClientRects().length) : null;
    if (t) toon(t); else verberg();
  });
  luister('focusout', (e) => { if (bij && e.target.contains(bij)) verberg(); });
  addEventListener('resize', verberg); luister('scroll', verberg); luister('close', verberg);
}

// Tekens op een grote kaart in een venster: een tabstop voor heel de kaart, en met de pijltjes ga je van teken naar teken.
export function metPijltjes(kaart) {
  const tekens = $$('[data-info]', kaart).filter((e) => !e.parentElement.closest('[aria-hidden=true]'));
  tekens.forEach((e, i) => { e.removeAttribute('aria-hidden'); e.tabIndex = i ? -1 : 0; e.setAttribute('role', 'img'); if (!e.hasAttribute('aria-label')) e.setAttribute('aria-label', platteTekst(lees(e).naam)); });
  kaart.addEventListener('keydown', (e) => {
    const i = tekens.indexOf(document.activeElement); const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (i < 0 || !d) return;
    e.preventDefault(); const n = tekens[(i + d + tekens.length) % tekens.length];
    tekens[i].tabIndex = -1; n.tabIndex = 0; n.focus();
  });
}
