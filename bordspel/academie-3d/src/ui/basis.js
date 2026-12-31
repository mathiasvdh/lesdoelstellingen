// Bouwstenen voor de HTML-laag: elementen maken en tekst met pictogrammen tonen.
import { IDEENAAM, IDEETEKEN, RIJNAAM, TRADBIJ, TRADTEKEN, platteTekst } from '../data/tekst.js';
import { icoon } from './iconen.js';

export const $ = (s, w = document) => w.querySelector(s);
export const $$ = (s, w = document) => [...w.querySelectorAll(s)];

// el('button.klas#id', { aria, data, on... }, ...kinderen). Tekst wordt altijd als tekst gezet, nooit als HTML.
export function el(wat, eig = {}, ...kids) {
  const [, tag, rest] = wat.match(/^([a-z0-9]*)(.*)$/);
  const e = document.createElement(tag || 'div');
  for (const x of rest.match(/[.#][^.#]+/g) || []) x[0] === '.' ? e.classList.add(x.slice(1)) : (e.id = x.slice(1));
  for (const [k, v] of Object.entries(eig || {})) {
    if (k.startsWith('aria-') && typeof v === 'boolean') { e.setAttribute(k, String(v)); continue; }
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'stijl') for (const [a, b] of Object.entries(v)) a.startsWith('--') ? e.style.setProperty(a, b) : (e.style[a] = b);
    else if (k in e && !k.includes('-') && k !== 'list') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  voeg(e, kids);
  return e;
}
export function voeg(e, kids) {
  for (const k of kids.flat(9)) if (k !== null && k !== undefined && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k)));
  return e;
}
export const leeg = (e) => { e.textContent = ''; return e; };
// Zet de inhoud van `nieuw` in een knop die al op het scherm staat. De knop zelf blijft, en zo ook de muis en de focus erop.
export function ververs(oud, nieuw) {
  if (oud.outerHTML === nieuw.outerHTML) return oud;
  for (const { name } of [...oud.attributes]) if (!nieuw.hasAttribute(name)) oud.removeAttribute(name);
  for (const { name, value } of [...nieuw.attributes]) oud.setAttribute(name, value);
  oud.replaceChildren(...nieuw.childNodes);
  return oud;
}
// Hetzelfde voor een vak vol knoppen. Doet een knop iets anders dan de vorige op die plaats, maak het vak dan eerst leeg.
export function vul(vak, nieuw) {
  nieuw.forEach((n, i) => { const oud = vak.children[i]; if (oud) ververs(oud, n); else vak.append(n); });
  while (vak.children.length > nieuw.length) vak.lastElementChild.remove();
}
// Met twee vingers kan je de hele pagina vergroten, bijvoorbeeld om iets in een venster te lezen. In het spel zelf vallen de balken
// dan buiten beeld. Staat er geen venster meer open, dan geeft dit de pagina haar gewone maat terug: de browser past ze aan zodra
// de pagina een andere beginmaat vraagt.
let maat = null;
export function gewoneMaat() {
  const m = $('meta[name=viewport]'); if (!m || $('dialog[open]') || !(window.visualViewport?.scale > 1.01)) return;
  maat ??= m.content; m.content = 'width=device-width, initial-scale=1.001, maximum-scale=1.001'; setTimeout(() => { m.content = maat; }, 300);
}
export const ico = (k, klas = '') => { const t = document.createElement('template'); t.innerHTML = icoon(k, klas); return t.content.firstChild; };

// Een idee als munt, met leesbare naam voor de schermlezer.
export function munt(t, { klas = '', stil = false } = {}) {
  const teken = typeof t === 'number' ? IDEETEKEN[t] : t;
  const naam = teken === 'idee' ? 'idee naar keuze' : `idee ${IDEENAAM[IDEETEKEN.indexOf(teken)]}`;
  return el(`span.munt.m${teken}${klas ? `.${klas}` : ''}`, stil ? { 'aria-hidden': 'true' } : { role: 'img', 'aria-label': naam }, ico(teken));
}

// Geeft een teken een infovenster (zie info.js). k: het teken in data/uitleg.js.
export const metInfo = (e, k) => { e.dataset.info = k; return e; };

const LOS = { boek: 'boek', kaart: 'kaart', steen: 'steen', punt: 'punt' };
// Tekst met {tekens} omzetten naar een stukje pagina: pictogram en, waar het helpt, het woord erbij.
// woorden: zet bij een boek of kaart ook het woord. kort: een traditie enkel als teken, voor plaatsen met weinig ruimte.
export function rijk(tekst, { woorden = false, kort = false } = {}) {
  const f = document.createDocumentFragment();
  const zicht = el('span', { 'aria-hidden': 'true' });
  for (let d of tekst.split(/(\{\w+\})/)) {
    if (!d) continue;
    if (d[0] !== '{') {
      // Een punt of komma na een teken blijft erbij staan, en '2 ideeën' blijft samen op een regel.
      const [leesteken] = /^[.,:;?!)]*/.exec(d); const vorig = zicht.lastChild;
      if (leesteken && vorig?.nodeType === 1) { vorig.replaceWith(el('span.samen', {}, vorig.cloneNode(true), leesteken)); d = d.slice(leesteken.length); }
      zicht.append(d.replace(/(\d) /g, '$1\u00a0')); continue;
    }
    const t = d.slice(1, -1); const voor = zicht.lastChild;
    if (IDEETEKEN.includes(t) || t === 'idee') zicht.append(metInfo(munt(t, { klas: 'inl', stil: true }), t));
    else if (t[0] === 'r' && t.length === 2) zicht.append(metInfo(el(`span.rijw.r${t[1]}`, {}, ico(t), RIJNAAM[+t[1]]), t));
    else if (t[0] === 't' && t.length === 2) zicht.append(metInfo(el(`span.tradw.${t}`, {}, ico(t), kort ? '' : TRADBIJ[TRADTEKEN.indexOf(t[1])]), t));
    else zicht.append(metInfo(el('span.ding', {}, ico(t), woorden ? (t === 'boek' && tekst.startsWith('{boek}') ? 'boeken' : LOS[t]) : ''), t));
    // Een getal voor een teken blijft er ook bij staan.
    const getal = voor?.nodeType === 3 && /\d+\u00a0$/.exec(voor.data);
    if (getal) { voor.data = voor.data.slice(0, getal.index); const teken = zicht.lastChild; const samen = el('span.samen'); teken.replaceWith(samen); samen.append(getal[0], teken); }
  }
  f.append(zicht, el('span.sr', {}, platteTekst(tekst)));
  return f;
}
export const plat = platteTekst;

// Staat de app op haar eigen website, en dus niet in een los bestand of een ingebed venster?
export const opSite = () => location.protocol.startsWith('http') && window.self === window.top;

// Instellingen die blijven tussen twee bezoeken. Werkt ook als de browser niets mag bewaren.
const geheugen = {};
export const bewaard = {
  lees(k, anders = null) { try { const x = localStorage.getItem(`academie:${k}`); return x === null ? anders : JSON.parse(x); } catch { return k in geheugen ? geheugen[k] : anders; } },
  zet(k, x) { geheugen[k] = x; try { localStorage.setItem(`academie:${k}`, JSON.stringify(x)); } catch { /* enkel in het geheugen */ } },
  weg(k) { delete geheugen[k]; try { localStorage.removeItem(`academie:${k}`); } catch { /* niets te wissen */ } },
};
