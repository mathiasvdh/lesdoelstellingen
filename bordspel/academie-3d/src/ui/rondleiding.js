// Een rondleiding langs het scherm: telkens een onderdeel in het licht, met korte uitleg.
import { platteTekst } from '../data/tekst.js';
import { $, $$, el, ico, leeg, rijk } from './basis.js';

const STAPPEN = [
  { bij: null, kop: 'Welkom in je academie', tekst: 'Je bouwt een school van denkers. Elke denker brengt punten en een kracht mee. Deze rondleiding duurt ongeveer een minuut.' },
  { bij: ['.plekken .rijbord', '.plekken .slot'], kop: 'Drie rijen', tekst: 'In {r0} verzamel je ideeën, in {r1} schrijf je boeken en in {r2} trek je kaarten. In elke rij passen vijf denkers. De eerste lege plaats in een rij toont wat die rij nu opbrengt.' },
  { bij: ['.hand'], kop: 'Je hand', tekst: 'Linksboven op een kaart staat de prijs in ideeën, rechtsboven de punten. De tekens onderaan zeggen in welke rij de denker past en hoeveel boeken erop kunnen. Ga over een kaart of tik erop om ze groot te lezen. Klik je op een denker op tafel, dan lees je er meer over.' },
  { bij: ['.ideeen'], kop: 'Je ideeën', tekst: 'Hiermee betaal je denkers. Je tikt hier de ideeën aan die je geeft. Mis je een idee, dan tellen twee andere samen als het idee dat je mist.' },
  { bij: ['.plekken .steen'], kop: 'De Bibliotheek', tekst: 'De stenen tonen welke ideeën er nu zijn. Je pakt ze met {r0}. De ster is het Wilde Idee: dat telt als elk idee.' },
  { bij: ['.plekken .open'], kop: 'Open kaarten en stapel', tekst: 'Met {r2} neem je een open kaart of de bovenste van de stapel.' },
  { bij: ['.zoom'], kop: 'Dichterbij kijken', tekst: 'Met plus en min zoom je in en uit. Dat kan ook met het wiel van de muis, of door met twee vingers te knijpen. Sleep het bord om een ander deel te zien. Met de vinger tik je twee keer op het bord om weer alles te zien.' },
  { bij: ['.doelen'], kop: 'Denkrichtingen', tekst: 'Er is er een per ronde. Die met de donkere rand telt op het einde van deze ronde. Wie er dan het meest van heeft, krijgt de meeste punten. Het getal toont hoeveel jij er nu hebt.' },
  { bij: ['.werken'], kop: 'Je levenswerk', tekst: 'Dit doel ken jij alleen. Het telt op het einde van het spel. Staat er een zegel op een kaart, dan telt die denker ervoor mee.' },
  { bij: ['.spelers'], kop: 'De spelers', tekst: () => ($('.spelers.veel') ? 'Je ziet hoeveel punten elke speler op tafel heeft. Klik op een speler om die academie te bekijken. Dan lees je ook hoeveel ideeën en kaarten die heeft. Is het jouw beurt, dan staat je eigen bord er weer.' : 'Je ziet de punten op tafel, de ideeën en het aantal kaarten van elke speler. Klik op een speler om die academie te bekijken. Is het jouw beurt, dan staat je eigen bord er weer.') },
  { bij: ['.ronde'], kop: 'Beurten', tekst: 'Elk vol blokje is een beurt die je in deze ronde nog hebt. Na vier rondes is het spel gedaan.' },
  { bij: ['.vraag'], kop: 'Jouw keuze', tekst: 'Hier staat altijd wat je kan doen. Wat geel omrand is, kan je aanklikken. Begin met een denker aan te stellen, of kies {r0} als je nog ideeën mist.' },
];

// Plaats van het tekstvak bij het verlichte vak v: eronder, erboven of ernaast. Is er nergens plaats, dan
// nemen we de rand waar het vak het minst bedekt wordt. Zo staat de tekst altijd volledig in beeld.
function plek(v, b, h) {
  const m = 12; const ruim = 14;
  const klem = (x, max) => Math.max(m, Math.min(x, max - m));
  if (!v) return [(innerWidth - b) / 2, klem(innerHeight * 0.3, innerHeight - h)];
  const x = klem((v.l + v.r) / 2 - b / 2, innerWidth - b);
  if (v.b + ruim + h <= innerHeight - m) return [x, v.b + ruim];
  if (v.t - ruim - h >= m) return [x, v.t - ruim - h];
  const y = klem((v.t + v.b) / 2 - h / 2, innerHeight - h);
  if (v.l - ruim - b >= m) return [v.l - ruim - b, y];
  if (v.r + ruim + b <= innerWidth - m) return [v.r + ruim, y];
  const dekt = ([q, w]) => Math.max(0, Math.min(q + b, v.r) - Math.max(q, v.l)) * Math.max(0, Math.min(w + h, v.b) - Math.max(w, v.t));
  return [[x, innerHeight - h - m], [innerWidth - b - m, y], [m, y], [x, m]].sort((p, q) => dekt(p) - dekt(q))[0];
}

export async function rondleiding(laag, { lees = null } = {}) {
  const vorig = document.activeElement;
  const gat = el('div.gat');
  const tekst = el('div.gids-tekstvak', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Rondleiding' });
  const dek = el('div.rondleiding', {}, gat, tekst);
  laag.append(dek);
  // Tab blijft binnen het tekstvak, Esc stopt de rondleiding.
  dek.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') dek.kies(99);
    if (e.key !== 'Tab') return;
    const k = $$('button', tekst); e.preventDefault();
    k[(k.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1) + k.length) % k.length].focus();
  });
  // Onderdelen die er nu niet zijn, zoals een lege Bibliotheek, slaan we over.
  const vakVan = (s) => {
    const v = (s.bij || []).flatMap((q) => [...laag.querySelectorAll(q)]).filter((e) => !e.hidden && e.offsetWidth).map((e) => e.getBoundingClientRect());
    return v.length ? { l: Math.min(...v.map((r) => r.left)) - 8, t: Math.min(...v.map((r) => r.top)) - 8, r: Math.max(...v.map((r) => r.right)) + 8, b: Math.max(...v.map((r) => r.bottom)) + 8 } : null;
  };
  const stappen = STAPPEN.filter((s) => !s.bij || vakVan(s));
  const bijMaat = () => requestAnimationFrame(() => dek.zet && dek.zet());
  addEventListener('resize', bijMaat);
  let i = 0;
  while (i >= 0 && i < stappen.length) {
    const s = stappen[i]; const laatste = i === stappen.length - 1;
    const uitleg = typeof s.tekst === 'function' ? s.tekst() : s.tekst; // met veel spelers toont de balk minder
    const stap = await new Promise((ja) => {
      dek.kies = ja;
      leeg(tekst).append(el('p.stapteller', {}, `${i + 1} van ${stappen.length}`), el('h3', {}, s.kop), el('p', {}, rijk(uitleg)),
        el('div.knoppen', {}, i ? el('button.knop', { type: 'button', onclick: () => ja(-1) }, 'Vorige') : null,
          laatste ? null : el('button.knop', { type: 'button', onclick: () => ja(99) }, 'Overslaan'),
          lees ? el('button.knop', { type: 'button', 'aria-label': 'Lees voor', onclick: () => lees(`${s.kop}. ${platteTekst(uitleg)}`) }, ico('geluid')) : null,
          el('button.knop.hoofd', { type: 'button', onclick: () => ja(1) }, laatste ? 'Aan de slag' : 'Volgende')));
      const zet = () => {
        const v = s.bij ? vakVan(s) : null;
        Object.assign(gat.style, v ? { left: `${v.l}px`, top: `${v.t}px`, width: `${v.r - v.l}px`, height: `${v.b - v.t}px`, opacity: 1 } : { left: '50%', top: '50%', width: '0', height: '0', opacity: 0 });
        const [x, y] = plek(v, tekst.offsetWidth, tekst.offsetHeight);
        Object.assign(tekst.style, { left: `${x}px`, top: `${y}px` });
      };
      zet();
      dek.zet = zet;
      $('.hoofd', tekst).focus({ preventScroll: true });
    });
    i = stap === 99 ? -1 : i + stap;
  }
  removeEventListener('resize', bijMaat);
  dek.remove();
  if (vorig?.isConnected) vorig.focus({ preventScroll: true });
}
