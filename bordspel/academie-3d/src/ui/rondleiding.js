// Een rondleiding langs het scherm: telkens een onderdeel in het licht, met korte uitleg.
import { $, el, ico, leeg, rijk } from './basis.js';

const STAPPEN = [
  { bij: null, kop: 'Welkom in je academie', tekst: 'Je bouwt een school van denkers. Elke denker brengt punten en een kracht mee. Deze rondleiding duurt ongeveer een minuut.' },
  { bij: ['.rijbord.r0', '.slot'], kop: 'Drie rijen', tekst: 'In {r0} verzamel je ideeën, in {r1} schrijf je boeken en in {r2} trek je kaarten. In elke rij passen vijf denkers. Een lege plaats toont wat je daar krijgt.' },
  { bij: ['.hand'], kop: 'Je hand', tekst: 'Linksboven op een kaart staat de prijs in ideeën, rechtsboven de punten. De tekens onderaan zeggen in welke rij de denker past. Ga over een kaart of tik erop om ze groot te lezen.' },
  { bij: ['.ideeen'], kop: 'Je ideeën', tekst: 'Hiermee betaal je denkers. Mis je een idee, dan tellen twee andere samen als het idee dat je mist.' },
  { bij: ['.steen'], kop: 'De Bibliotheek', tekst: 'De stenen tonen welke ideeën er nu zijn. Je pakt ze met {r0}. De ster is het Wilde Idee: dat telt als elk idee.' },
  { bij: ['.open'], kop: 'Open kaarten en stapel', tekst: 'Met {r2} neem je een open kaart of de bovenste van de stapel.' },
  { bij: ['.doelen'], kop: 'Paradigmaverschuivingen', tekst: 'Op het einde van elke ronde krijgt wie hier het meest van heeft, de meeste punten. Het getal toont hoeveel jij er nu hebt.' },
  { bij: ['.werken'], kop: 'Je levenswerk', tekst: 'Dit doel ken jij alleen. Het telt op het einde van het spel.' },
  { bij: ['.spelers'], kop: 'De spelers', tekst: 'Je ziet de punten op tafel, de ideeën en het aantal kaarten van elke speler. Klik op een speler om die academie te bekijken.' },
  { bij: ['.ronde'], kop: 'Beurten', tekst: 'Elk blokje is een beurt die je in deze ronde nog hebt. Na vier rondes is het spel gedaan.' },
  { bij: ['.vraag'], kop: 'Jouw keuze', tekst: 'Hier staat altijd wat je kan doen. Wat geel omrand is, kan je aanklikken. Begin met een denker aan te stellen, of kies {r0} als je nog ideeën mist.' },
];

export async function rondleiding(laag, { lees = null } = {}) {
  const gat = el('div.gat');
  const tekst = el('div.gids-tekstvak', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Rondleiding' });
  const dek = el('div.rondleiding', {}, gat, tekst);
  laag.append(dek);
  let i = 0;
  while (i >= 0 && i < STAPPEN.length) {
    const s = STAPPEN[i];
    const vakken = (s.bij || []).flatMap((q) => [...laag.querySelectorAll(q)]).filter((e) => !e.hidden && e.offsetWidth).map((e) => e.getBoundingClientRect());
    if (s.bij && !vakken.length) { i++; continue; }
    if (vakken.length) {
      const l = Math.min(...vakken.map((v) => v.left)) - 8; const t = Math.min(...vakken.map((v) => v.top)) - 8;
      const r = Math.max(...vakken.map((v) => v.right)) + 8; const b = Math.max(...vakken.map((v) => v.bottom)) + 8;
      Object.assign(gat.style, { left: `${l}px`, top: `${t}px`, width: `${r - l}px`, height: `${b - t}px`, opacity: 1 });
      const onder = b < innerHeight * 0.56;
      Object.assign(tekst.style, { left: `${Math.min(Math.max(12, (l + r) / 2 - tekst.offsetWidth / 2), innerWidth - tekst.offsetWidth - 12)}px`, top: onder ? `${b + 14}px` : 'auto', bottom: onder ? 'auto' : `${innerHeight - t + 14}px` });
    } else {
      Object.assign(gat.style, { left: '50%', top: '50%', width: '0', height: '0', opacity: 0 });
    }
    const stap = await new Promise((ja) => {
      leeg(tekst).append(el('p.stapteller', {}, `${i + 1} van ${STAPPEN.length}`), el('h3', {}, s.kop), el('p', {}, rijk(s.tekst)),
        el('div.knoppen', {}, i ? el('button.knop', { type: 'button', onclick: () => ja(-1) }, 'Vorige') : null, el('button.knop', { type: 'button', onclick: () => ja(99) }, 'Overslaan'), lees ? el('button.knop', { type: 'button', 'aria-label': 'Lees voor', onclick: () => lees(`${s.kop}. ${tekst.querySelector('.sr')?.textContent || ''}`) }, ico('geluid')) : null, el('button.knop.hoofd', { type: 'button', onclick: () => ja(1) }, i === STAPPEN.length - 1 ? 'Aan de slag' : 'Volgende')));
      if (!s.bij) Object.assign(tekst.style, { left: `${(innerWidth - tekst.offsetWidth) / 2}px`, top: `${innerHeight * 0.3}px`, bottom: 'auto' });
      else { const v = tekst.getBoundingClientRect(); if (v.right > innerWidth - 12) tekst.style.left = `${innerWidth - v.width - 12}px`; }
      $('.hoofd', tekst).focus({ preventScroll: true });
    });
    i = stap === 99 ? -1 : i + stap;
  }
  dek.remove();
}
