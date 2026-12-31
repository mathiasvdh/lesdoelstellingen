// Alles wat rond en boven de 3D-wereld ligt: spelers, doelen, ideeën, hand, vraagbalk en de aanklikbare
// plaatsen. De 3D-wereld zelf is enkel beeld. Elke handeling loopt via gewone knoppen, zodat toetsenbord en
// schermlezer hetzelfde kunnen als de muis.
import { MEEST } from '../scene/zoom.js';
import { BOEKKOST, MAX_RIJ, OPBRENGST, RUIL, tussenstand } from '../engine/motor.js';
import { IDEENAAM, IDEETEKEN, RIJNAAM, RONDENAAM, TRADTEKEN, jaartal, platteTekst } from '../data/tekst.js';
import { korteNaam } from '../data/namen.js';
import { beschrijf, enkelKeuze, overalTeKiezen, rijTekst, waaromNiet } from '../spel/vragen.js';
import { enigeBetaling, gelegd, isVol, leg, maakLeeg, maakVakken, watNog } from '../spel/betaling.js';
import { doelkort, doeltegel, grotekaart, handkaart, kosten, levenswerk } from './kaart.js';
import { portret } from './portret.js';
import { ideekader, ideeknoppen, raadlamp } from './vensters.js';
import { vulTip } from './tip.js';
import { ONDERDEEL } from '../data/uitleg.js';
import { Zoomen } from './zoomen.js';
import { bijLangeDruk, wijsTeken } from './info.js';
import { besteZone, vrijStuk } from './plaatsing.js';
import { dier, prent } from './beelden.js';
import { $, $$, el, ico, leeg, metInfo, munt, rijk, ververs, voeg, vul } from './basis.js';

export const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
const wacht = (ms) => new Promise((ja) => { setTimeout(ja, ms); });
const VLUCHT = 340; // zo lang vliegt een idee naar een vakje van de kost, in ms
const BERICHTEN = 3; // zoveel berichten blijven er hoogstens staan

// Ligt dit punt op het vak van e?
const raakt = (e, x, y, ruim = 0) => { const r = e.getBoundingClientRect(); return r.width > 0 && x >= r.left - ruim && x <= r.right + ruim && y >= r.top - ruim && y <= r.bottom + ruim; };

export class Scherm {
  // doe: { menu, logboek, uitleg(onderdeel), bekijk(p), terug(begin), lees(tekst), geluid(naam, x), tips }
  constructor(laag, { R, wereld, doe }) {
    this.R = R; this.w = wereld; this.doe = doe; this.laag = laag;
    this.z = null; this.kijker = 0; this.bord = 0; // bord = wiens academie nu te zien is
    this.kies = null; // lopende vraag
    this.betaald = []; // ideeën die net uit de vakjes van de kost komen: [idee, plaats op het scherm]
    this.groot = null; // wat de speler nu op de grote kaart leest: { c, slot, bij, vak }. vak is de plaats van knop `bij`
    this.bijStenen = false; // het bord kwam vanzelf dichterbij, omdat de speler op een gsm een steen kiest
    this.wijzers = new WeakMap(); // wat er groot te lezen valt bij een knop
    // Hou je je vinger stil op een kaart op je bord die je nu kan kiezen, dan lees je ze groot. Er gebeurt geen zet.
    bijLangeDruk((knop) => { const x = this.wijzers.get(knop)?.(); if (x) this.toonGroot(knop, x, { vast: true }); });
    this.vaart = [0, 0]; // hoe de muis net bewoog
    this.vatbaar = false; // kan de muis op de grote kaart gaan staan?
    this.bouw();
    this.w.volgers.add(() => this.plaats());
    this.stop = new AbortController();
    // Eerst de gebaren: een klik die bij het slepen hoort, mag nergens anders aankomen. Zoomt of sleept de speler met de muis,
    // dan sluit de grote kaart, want ze ligt over het bord. Met de vinger blijft ze staan.
    this.gebaren = new Zoomen({
      wereld, plekken: this.plekken, signaal: this.stop.signal, kiest: (b) => this.kiest(b),
      metMuis: () => { if (this.groot || this.grootVak.hidden) this.verbergGroot(); }, bijDubbel: () => this.verbergGroot(),
    });
    this.laagScherm = matchMedia('(max-height: 480px)');
    this.laagScherm.addEventListener('change', () => { if (this.z) this.toonWerken(); }, { signal: this.stop.signal });
    addEventListener('keydown', (e) => this.toets(e), { signal: this.stop.signal });
    addEventListener('pointerdown', (e) => {
      this.metToetsen = false; this.vinger = e.pointerType === 'touch';
      if (!this.wildVak.hidden && ![this.wildVak, this.steenKnop[this.wild]].some((x) => x.contains(e.target))) this.sluitWild();
    }, { capture: true, signal: this.stop.signal });
    // Doet de speler nu zelf iets, naast de grote kaart? Dat duurt tot de toets of klik afgehandeld is.
    for (const s of ['keydown', 'keyup', 'pointerdown', 'pointerup', 'click']) addEventListener(s, (e) => { this.zelf = !this.grootVak.contains(e.target); setTimeout(() => { this.zelf = false; }); }, { capture: true, signal: this.stop.signal });
    addEventListener('pointermove', (e) => this.beweeg(e, e.target), { capture: true, signal: this.stop.signal });
    document.documentElement.addEventListener('pointerleave', (e) => this.beweeg(e, null), { signal: this.stop.signal });
    // Een klik naast de grote kaart sluit ze. In een venster telt dat niet: daarachter blijft staan wat je aan het lezen was.
    addEventListener('click', (e) => { if (!this.grootVak.contains(e.target) && !e.target.closest('dialog')) this.verbergGroot(); }, { capture: true, signal: this.stop.signal });
    // Safari op een iPhone of iPad meldt een tik op het doek enkel als het doek zelf ook naar klikken luistert.
    wereld.doek.addEventListener('click', () => this.verbergGroot(), { signal: this.stop.signal });
  }

  // Dit scherm verdwijnt omdat er een nieuw komt: niet meer luisteren naar toetsen en muis.
  weg() { this.stop.abort(); }

  bouw() {
    const d = this.doe;
    this.boven = el('header.boven', {},
      metInfo(el('button.knop.rondje', { type: 'button', 'aria-label': 'Menu', 'aria-keyshortcuts': 'Escape', onclick: () => d.menu() }, ico('tandwiel')), 'menu'),
      this.rondeVak = metInfo(el('div.ronde'), 'beurten'),
      this.doelVak = el('div.doelen', { role: 'group', 'aria-label': 'Denkrichtingen' }),
      this.spelerVak = el('div.spelers', { role: 'group', 'aria-label': 'Spelers' }),
      this.logKnop = metInfo(el('button.knop.rondje', { type: 'button', 'aria-label': 'Logboek', 'aria-keyshortcuts': 'L', onclick: () => d.logboek() }, ico('lijst')), 'logboek'),
      metInfo(el('button.knop.rondje', { type: 'button', 'aria-label': 'Uitleg', 'aria-keyshortcuts': '?', onclick: () => d.uitleg() }, ico('vraag')), 'uitleg'));
    // Bij elk onderdeel een klein vraagteken dat meteen de uitleg ervan opent.
    const vraagje = (k) => el(`button.vraagje${/^rij\d$/.test(k) ? '.bijrij' : ''}`, { type: 'button', 'aria-label': `Uitleg: ${k.startsWith('rij') && k !== 'rijen' ? RIJNAAM[k.at(-1)] : ONDERDEEL[k].kop}`, onclick: () => d.uitleg(k) }, ico('vraag'));
    this.vraagVak = el('section.vraag', { 'aria-label': 'Wat nu?' }, vraagje('vraag'),
      this.vraagTekst = el('div.vraag-tekst', { role: 'status', 'aria-live': 'polite' }),
      this.vraagKnoppen = el('div.vraag-knoppen'));
    this.plekken = el('div.plekken', { role: 'group', 'aria-label': 'Tafel' });
    // Vaste knoppen boven de 3D-plaatsen
    this.rijKnop = [0, 1, 2].map((r) => el(`button.rijbord.r${r}`, { type: 'button', onclick: () => this.klikRij(r) }));
    // Op een lege plaats staan de prijs, de opbrengst en het ruilen. Over elk van die tekens ligt een vakje voor het infovenster.
    const tekens = (r, i) => el('span.slottekens', { 'aria-hidden': 'true' }, metInfo(el('i.op'), `op${r}`), BOEKKOST[i] ? metInfo(el('i.prijs'), 'prijs') : null, RUIL[i] ? metInfo(el('i.ruil'), `ruil${r}`) : null);
    this.slotKnop = [0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((i) => this.aanwijs(el(`button.slot.r${r}`, { type: 'button', onclick: () => this.klikSlot(r, i) }, tekens(r, i)), () => { const x = this.opBord(r, i); return x && { c: x.c, slot: x }; })));
    this.openKnop = [0, 1, 2].map((i) => this.aanwijs(el('button.open', { type: 'button', onclick: () => this.klikOpen(i) }), () => (this.z.open[i] >= 0 ? { c: this.z.open[i] } : null)));
    this.stapelKnop = metInfo(el('button.open.stapel', { type: 'button', onclick: () => this.klikDoel('stapel', () => true) }), 'stapel');
    this.steenKnop = [0, 1, 2, 3, 4].map((i) => el('button.steen', { type: 'button', onclick: () => this.klikSteen(i) }));
    voeg(this.plekken, [this.rijKnop, this.slotKnop, this.steenKnop, this.openKnop, this.stapelKnop]);
    // Met het toetsenbord schuift een ingezoomd bord mee naar de plaats waar je bent.
    this.plekken.addEventListener('focusin', (e) => { if (this.metToetsen) this.toonPlek(e.target); });
    // Ingezoomd loopt het bord door achter de balken en de hand. Daar is het donkerder en vangen deze randen de klikken op.
    this.randen = [el('div.rand'), el('div.rand.onderaan')];
    const zoomknop = (icoon, naam, kant) => metInfo(el('button.knop.rondje', { type: 'button', 'aria-label': naam, onclick: () => this.w.zoomStap(kant) }, ico(icoon)), icoon);
    this.zoomVak = el('div.zoom', { role: 'group', 'aria-label': 'Zoomen op het bord' }, vraagje('zoom'), this.zoomIn = zoomknop('plus', 'Inzoomen', 1), this.zoomUit = zoomknop('min', 'Uitzoomen', -1),
      this.tipKnop = metInfo(el('button.knop.rondje.tipknop', { type: 'button', hidden: true, 'aria-label': 'Tips', 'aria-pressed': 'false', onclick: () => d.tips() }, ico('lamp')), 'lamp'));
    this.onder = el('footer.onder', {},
      this.ideeVak = el('div.ideeen', { role: 'group', 'aria-label': 'Jouw ideeën' }),
      this.handVak = el('div.hand', { role: 'group', 'aria-label': 'Jouw hand' }),
      this.werkVak = el('div.werken', { role: 'group', 'aria-label': 'Jouw levenswerk' }));
    // Met de vinger blijft de grote kaart staan. Een tik erop opent het venster met de uitleg over de denker.
    this.grootVak = el('aside.groot', { hidden: true, 'aria-live': 'off', onclick: () => { const g = this.groot; this.verbergGroot(); if (g && g.c !== undefined) d.denker(g.c, g.slot); } });
    this.wildVak = el('div.wild', { role: 'dialog', 'aria-label': 'Welk idee wordt het?', hidden: true });
    this.meldVak = el('div.melding', { role: 'status', 'aria-live': 'polite' });
    this.berVak = el('div.berichten', { role: 'log', 'aria-label': 'Berichten', hidden: true });
    // Het leerspel: het vak met de tip, en een lampje bij wat de tip aanraadt.
    this.tipVak = el('aside.tipvak', { role: 'status', 'aria-live': 'polite', 'aria-label': 'Tip', hidden: true });
    this.lampje = el('span.lampje', { 'aria-hidden': 'true', hidden: true }, ico('lamp'));
    this.vliegVak = el('div.vlieg', { 'aria-hidden': 'true' });
    this.blad = el('div.blad', { hidden: true });
    // Deze vraagtekens liggen op een eigen laag, zodat een tik erop nooit een zet is, en volgen het onderdeel waar ze bij horen: zie
    // plaatsVraagjes().
    this.vraagjes = Object.fromEntries(['ronde', 'doelen', 'spelers', 'rij0', 'rij1', 'rij2', 'bibliotheek', 'open', 'ideeen', 'hand', 'werken'].map((k) => [k, vraagje(k)]));
    voeg(leeg(this.laag), [this.boven, this.plekken, this.randen, this.zoomVak, this.wildVak, el('div.vraagjes', { role: 'group', 'aria-label': 'Uitleg bij elk onderdeel' }, Object.values(this.vraagjes)), this.berVak, this.tipVak, this.vraagVak, this.meldVak, this.onder, this.grootVak, this.vliegVak, this.blad, this.lampje]);
  }

  // Vrije ruimte voor de 3D-wereld, in pixels. Op een gsm schuift het bord op voor de tips van het leerspel.
  marge() { const r = rem(); return { l: (this.metTips && this.laagScherm.matches ? 14.5 : 0.4) * r, r: 0.4 * r, t: 3.4 * r, b: 10.9 * r }; }

  opBord(r, i) { return this.z ? this.z.sp[this.bord].rijen[r][i] : null; }

  // --- plaatsen van de knoppen boven de 3D-wereld ---
  plaats() {
    const w = this.w;
    const { s } = w.zoom;
    // Ingezoomd worden de letters op de rijblokken mee groter. Op een geschilderd bord horen ze bij de tekening, dus daar groeien ze
    // even snel. Past de naam niet op elk van de drie rijblokken, dan tonen ze alle drie enkel hun teken.
    const groei = w.stijl ? s : Math.max(1, s * 0.55);
    this.plekken.style.setProperty('--groei', groei.toFixed(3));
    this.plekken.classList.toggle('smal', Math.min(...[0, 1, 2].map((r) => w.vakRij(r).b)) < (w.stijl ? 6.6 : 6.8 * groei) * rem());

    const zet = (e, v, ruim = 0) => { e.style.left = `${v.l - ruim}px`; e.style.top = `${v.t - ruim}px`; e.style.width = `${v.b + 2 * ruim}px`; e.style.height = `${v.h + 2 * ruim}px`; };
    for (let r = 0; r < 3; r++) {
      const v = w.vakRij(r);
      zet(this.rijKnop[r], v);
      for (let i = 0; i < 5; i++) zet(this.slotKnop[r][i], w.vakPlek(r, i), 3);
    }
    for (let i = 0; i < 3; i++) zet(this.openKnop[i], w.vakOpen(i), 2);
    zet(this.stapelKnop, w.vakOpen(3), 2);
    for (let i = 0; i < 5; i++) zet(this.steenKnop[i], w.vakSteen(i));
    this.plaatsWild(); this.plaatsVraagjes(); this.plaatsLampje(); this.straksBerichten();
    this.laag.classList.toggle('ingezoomd', s > 1); w.doek.classList.toggle('grijp', s > 1);
    // Kan een knop niets meer doen, dan geeft hij de focus door aan de andere.
    for (const [knop, ander, op] of [[this.zoomIn, this.zoomUit, s >= MEEST], [this.zoomUit, this.zoomIn, s === 1]]) if (knop.disabled !== op) {
      if (op && document.activeElement === knop) { ander.disabled = false; ander.focus(); }
      knop.disabled = op;
    }
  }

  // De vraagtekens op het bord staan naast hun onderdeel en gaan mee als je zoomt. Ligt dat onderdeel dan achter de balken of de
  // hand, dan is het vraagteken weg. De andere hangen aan een hoek van hun vak.
  plaatsVraagjes(vakken = false) {
    const r = rem(); const { w } = this; const [, boven, , onder] = this.vrij();
    const b = this.vraagVak; const balk = b.matches('.open') ? { l: b.offsetLeft, r: b.offsetLeft + b.offsetWidth, t: b.offsetTop, o: b.offsetTop + b.offsetHeight } : null;
    // Een vraagteken van het bord dat onder de vraagbalk valt, is weg: het zou bij die vraag lijken te horen.
    const zet = (k, x, y, bord = false) => { const e = this.vraagjes[k]; e.style.left = `${x}px`; e.style.top = `${y}px`; e.hidden = bord && ((w.zoom.s > 1 && (y < boven || y > onder || x < 0 || x > innerWidth)) || (!!balk && x > balk.l - 0.7 * r && x < balk.r + 0.7 * r && y > balk.t && y < balk.o + 0.7 * r)); };
    // Het vraagteken van een rij staat los van het blok van die rij: een tik ernaast mag de rij niet kiezen. Het raakvlak van dat blok
    // loopt links nog wat door (zie .rijbord::before).
    for (let i = 0; i < 3; i++) { const v = w.vakRij(i); zet(`rij${i}`, w.zoom.s > 1 ? v.l - 2.4 * r : Math.max(0.8 * r, v.l - 2.4 * r), v.t + v.h / 2, true); }
    const bak = w.vakBak(); zet('bibliotheek', bak.l + bak.b + 0.2 * r, bak.t + bak.h / 2, true);
    const [kaart, stapel] = [w.vakOpen(2), w.vakOpen(3)]; const rechts = kaart.l + kaart.b + 0.95 * r;
    if (rechts < innerWidth - r) zet('open', rechts, kaart.t + kaart.h / 2, true); else zet('open', stapel.l + 0.6 * r, stapel.t + stapel.h + 0.95 * r, true);
    if (!vakken) return;
    for (const [k, vak, kant] of [['ronde', this.rondeVak, 0], ['doelen', this.doelVak, 0], ['spelers', this.spelerVak, 0], ['ideeen', this.ideeVak, 1], ['werken', this.werkVak.firstElementChild ?? this.werkVak, 0]]) { const v = vak.getBoundingClientRect(); zet(k, kant ? v.right - 0.15 * r : v.left + 0.15 * r, v.top + 0.15 * r); }
    const h = this.handVak.firstElementChild?.getBoundingClientRect(); if (h) zet('hand', h.left - 0.7 * r, h.bottom - 0.9 * r);
  }

  // --- zoomen ---
  // Maakt een klik op deze knop op het bord nu een keuze? Een kaart bekijken is geen keuze.
  kiest(knop) { return !!knop && !!this.kies && (knop.matches('.kan') || !knop.matches('.slot.vol, .open')); }

  // Het vrije deel van het scherm, tussen de balken en de hand: [links, boven, rechts, onder].
  vrij() { const m = this.marge(); return [m.l, m.t, innerWidth - m.r, innerHeight - m.b]; }

  // Schuift het bord tot deze knop in het vrije deel staat.
  toonPlek(e) {
    const v = e.getBoundingClientRect(); const [l, t, r, o] = this.vrij(); const ruim = 0.6 * rem();
    const nodig = (a, b, min, max) => (a < min + ruim ? min + ruim - a : b > max - ruim ? max - ruim - b : 0);
    const dx = nodig(v.left, v.right, l, r); const dy = nodig(v.top, v.bottom, t, o);
    if ((dx || dy) && !this.w.zoomdoel) this.w.schuif(dx, dy); // niet als het bord al onderweg is naar het volledige beeld
  }

  // Een nieuwe keuze. Ligt er iets wat je kan kiezen buiten beeld of achter de vraagbalk, omdat je ingezoomd bent, dan gaat het
  // bord terug naar het volledige beeld. Moet je op een gsm een steen kiezen, dan komt het bord juist dichterbij, want in het
  // volledige beeld is een steen te klein voor een vinger. Zoom je intussen zelf uit, dan blijft dat zo. Liggen er nog vingers op
  // het bord, dan gebeurt dat als die weg zijn.
  toonKeuzes() {
    this.gebaren.naGebaar(() => {
      const [l, t, r, o] = this.vrij(); const balk = this.vraagVak.getBoundingClientRect(); const { dichtbij } = this.w;
      const weg = ([x, y]) => x < l || x > r || y < t || y > o || (y < balk.bottom && x > balk.left && x < balk.right);
      const kan = $$('.kan', this.plekken); const uitBeeld = dichtbij && kan.some((e) => weg(this.midden(e)));
      const stenen = this.laagScherm.matches ? kan.filter((e) => e.matches('.steen')).map((e) => this.midden(e)) : [];
      if (stenen.length && (uitBeeld || (!dichtbij && !this.bijStenen))) { this.bijStenen = true; this.w.vanDichtbij([(stenen[0][0] + stenen.at(-1)[0]) / 2, stenen[0][1]]); } else if (uitBeeld) this.w.heelBeeld();
    });
  }

  // Na een uitleg staat het bord weer volledig in beeld. Moet de speler nog kiezen, dan komt het zo nodig opnieuw dichterbij.
  naUitleg() { this.bijStenen = false; if (this.kies) this.toonKeuzes(); }

  // Kwam het bord vanzelf dichterbij voor de stenen, dan gaat het ook vanzelf terug.
  vanStenen() { if (this.bijStenen) { this.bijStenen = false; this.w.heelBeeld(); } }

  // --- stand tonen ---
  toon(z, { kijker = this.kijker, bord = this.bord, spelers = this.spelers } = {}) {
    this.z = z; this.kijker = kijker; this.bord = bord; this.spelers = spelers;
    this.toonBoven(); this.toonIdeeen(); this.toonHand(); this.toonWerken(); this.toonTafel(); this.plaatsVraagjes(true); this.plaatsLampje(); this.straksBerichten();
  }

  toonBoven() {
    const { z, R } = this;
    const q = z.sp[z.aan];
    const totaal = [8, 7, 6, 5][Math.min(3, z.ronde)];
    leeg(this.rondeVak).append(el('b', {}, RONDENAAM[Math.min(3, z.ronde)]),
      el('span.blokjes', { role: 'img', 'aria-label': `${q.naam} heeft nog ${q.blok} van ${totaal} beurten in deze ronde` }, Array.from({ length: totaal }, (_, i) => el(`i${i < q.blok ? '' : '.op'}`))));
    // De knoppen zelf blijven staan, ook als hun inhoud verandert. Zo hou je de focus terwijl een ander speelt.
    vul(this.doelVak, [0, 1, 2, 3].map((r) => {
      const t = doeltegel(R, z, r);
      const nu = r === z.ronde && z.fase !== 'einde';
      const mijn = t.tel[this.kijker];
      return el(`button.doel${nu ? '.nu' : ''}${t.klaar ? '.klaar' : ''}`, {
        type: 'button', 'data-info': 'doel', 'data-beeld': 'vlag', 'data-naam': `${t.d.naam}.`, 'data-tekst': `${t.d.tekst}. ${t.klaar ? `Jij kreeg ${t.pt[this.kijker]} punten.` : `Jij hebt er nu ${mijn}.`}`, 'aria-label': `${t.naam}: ${t.d.naam}. ${platteTekst(t.d.tekst)}. ${t.klaar ? `Jij kreeg ${t.pt[this.kijker]} punten` : `Jij hebt er ${mijn}`}`,
        onclick: () => this.doe.doel(r),
      }, z.n > 2 ? null : el('span.doel-tekst', { 'aria-hidden': 'true' }, rijk(t.d.tekst, { kort: true })), el('span.doel-kort', { 'aria-hidden': 'true' }, doelkort(t.d)), el('b', { 'aria-hidden': 'true' }, t.klaar ? `+${t.pt[this.kijker]}` : mijn));
    }));
    this.spelerVak.classList.toggle('veel', z.n > 3);
    this.boven.classList.toggle('veel', z.n > 3);
    vul(this.spelerVak, z.sp.map((s, p) => {
      const sp = this.spelers[p];
      const pt = z.eind ? z.eind[p].totaal : tussenstand(R, z, p);
      return el(`button.speler${p === z.aan && !z.eind ? '.aan' : ''}${p === this.bord ? '.kijk' : ''}`, {
        type: 'button', stijl: { '--kl': `var(--sp${sp.kleur})` }, 'data-p': p,
        'aria-label': `${s.naam}${p === z.aan && !z.eind ? ', aan zet' : ''}. ${pt} punten op tafel, ${s.idee.reduce((a, b) => a + b)} ideeën, ${s.hand.length} kaarten in de hand. Bekijk deze academie`,
        onclick: () => this.doe.bekijk(p),
      }, el('span.avatar', { 'aria-hidden': 'true' }, dier(sp.avatar, sp.kleur)),
      el('span.sp-naam', { 'aria-hidden': 'true' }, s.naam),
      el('span.sp-cijfers', { 'aria-hidden': 'true' }, metInfo(ico('punt'), 'tafelpunten'), el('span', {}, pt), metInfo(ico('idee', 'los'), 'voorraad'), el('span', {}, s.idee.reduce((a, b) => a + b)), metInfo(ico('kaart', 'los'), 'handkaarten'), el('span', {}, s.hand.length)));
    }));
  }

  // Tijdens het betalen zijn de ideeën knoppen. Wat al in een vakje van de kost ligt, telt dan niet meer mee.
  toonIdeeen() {
    const vakken = this.kies?.vakken; const weg = vakken ? gelegd(vakken) : [0, 0, 0, 0, 0];
    const tikken = !!vakken && this.bord === this.kijker && !vakken.every(isVol);
    // In ronde 1 van het leerspel kan je enkel de ideeën aantikken die bij de aangeraden betaling horen.
    const raad = this.kies?.enkel ? this.kies.v.doelen[0]?.x : null; const mag = (t) => !raad || raad[t] > weg[t];
    leeg(this.ideeVak);
    this.z.sp[this.kijker].idee.forEach((heb, t) => {
      const n = heb - weg[t];
      const inhoud = [munt(t, { stil: true }), el('b', { 'aria-hidden': 'true' }, n), el('span.idee-naam', { 'aria-hidden': 'true' }, IDEENAAM[t])];
      this.ideeVak.append(tikken && n && mag(t)
        ? el('button.idee.kan', { type: 'button', 'data-t': t, 'data-info': IDEETEKEN[t], 'aria-label': `Betaal met ${IDEENAAM[t]}. Je hebt er nog ${n}`, onclick: () => this.tikIdee(t) }, inhoud)
        : el(`div.idee${n ? '' : '.nul'}`, { 'data-t': t, 'data-info': IDEETEKEN[t] }, inhoud, el('span.sr', {}, `${n} ${IDEENAAM[t]}`)));
    });
    if (tikken) this.ideeVak.append(el('span.merk', { 'aria-hidden': 'true' }, 'Tik je ideeën aan'));
  }

  toonHand() {
    const { z, R } = this;
    const q = z.sp[this.kijker];
    const werken = this.werken();
    // Krijgt de speler er een levenswerk bij, dan kunnen er andere kaarten meetellen: dan vernieuwen we elke kaart.
    const vers = String(werken) !== this.handVak.dataset.werken; this.handVak.dataset.werken = String(werken);
    // Een kaart die je al had, blijft staan waar ze staat. Zo verdwijnt ze nooit onder je muis of je vinger.
    for (const e of [...this.handVak.children]) if (!q.hand.includes(+e.dataset.c)) e.remove();
    const oud = new Map($$('.hk', this.handVak).map((e) => [+e.dataset.c, e]));
    if (!q.hand.length) this.handVak.append(el('p.hand-leeg', {}, 'Je hand is leeg. Met Spreken trek je kaarten.'));
    q.hand.forEach((c, i) => {
      let e = oud.get(c);
      if (!e) {
        e = this.aanwijs(handkaart(R, c, { werken }), () => ({ c }));
        const knop = e;
        e.addEventListener('click', () => this.klikHand(c, knop));
      } else if (vers) ververs(e, handkaart(R, c, { werken }));
      e.classList.remove('kan', 'gekozen', 'dim');
      if (this.handVak.children[i] !== e) this.handVak.insertBefore(e, this.handVak.children[i] || null);
    });
    this.handVak.style.setProperty('--n', q.hand.length);
  }

  // De levenswerken van wie kijkt. Die van een ander zijn onbekend (-1).
  werken() { return (this.z.sp[this.kijker].bonus || []).filter((b) => b >= 0); }

  toonWerken() {
    const { z, R } = this;
    const eigen = this.werken();
    // Meer dan een levenswerk, of een gsm: korte tegels, zodat de open kaarten en de hand vrij blijven.
    // De volledige tegel komt dan bij aanwijzen of met een tik.
    const heel = eigen.length === 1 && !this.laagScherm.matches;
    this.werkVak.classList.toggle('vol', eigen.length > 3);
    const wat = `${heel}: ${eigen}`; if (this.werkVak.dataset.wat !== wat) leeg(this.werkVak); this.werkVak.dataset.wat = wat;
    vul(this.werkVak, eigen.map((b) => {
      if (heel) return levenswerk(R, b, { z, p: this.kijker });
      const e = this.aanwijs(levenswerk(R, b, { z, p: this.kijker, kort: true }), () => ({ lw: b }));
      e.addEventListener('click', () => this.toonGroot(e, { lw: b }, { vast: this.vinger }));
      return e;
    }));
  }

  toonTafel() {
    const { z, R } = this;
    const q = z.sp[this.bord];
    for (let r = 0; r < 3; r++) {
      const len = q.rijen[r].length;
      const b = this.rijKnop[r];
      leeg(b);
      const wat = ['steen', 'boek', 'kaart'][r];
      const nu = rijTekst(len, r); const zin = `${nu.charAt(0).toUpperCase()}${nu.slice(1)}.`;
      b.append(metInfo(el('span.rb-naam', { 'aria-hidden': 'true' }, ico(`r${r}`), RIJNAAM[r]), `r${r}`), el('span.rb-op', { 'aria-hidden': 'true', 'data-info': `op${r}`, 'data-naam': 'Dit levert de rij nu op:', 'data-tekst': zin }, Array.from({ length: OPBRENGST[r][len] }, () => ico(wat))));
      b.setAttribute('aria-label', `${RIJNAAM[r]}: ${platteTekst(rijTekst(len, r))}`);
      for (let i = 0; i < 5; i++) {
        const x = q.rijen[r][i];
        const s = this.slotKnop[r][i];
        s.classList.toggle('vol', !!x);
        s.setAttribute('aria-label', x ? this.slotTekst(x, r, i) : `Vrije plaats ${i + 1} in ${RIJNAAM[r]}`);
        s.tabIndex = x ? 0 : -1;
      }
    }
    for (let i = 0; i < 3; i++) {
      const c = z.open[i];
      this.openKnop[i].hidden = c < 0;
      if (c >= 0) this.openKnop[i].setAttribute('aria-label', `Open kaart: ${R.kaarten[c].naam}`);
    }
    // Nam een speler zijn zet terug, dan ligt de kaart weer open.
    for (const e of $$('.genomen')) if (z.open.includes(+e.closest('.gk').dataset.c)) e.remove();
    this.stapelKnop.setAttribute('aria-label', `Stapel, nog ${z.stapel} kaarten`);
    for (let i = 0; i < 5; i++) {
      const t = z.bib[i];
      this.steenKnop[i].hidden = t === undefined;
      if (t !== undefined) metInfo(this.steenKnop[i], t === 5 ? 'wild' : IDEETEKEN[t]).setAttribute('aria-label', t === 5 ? 'Steen: het Wilde Idee' : `Steen: ${IDEENAAM[t]}`);
    }
  }

  slotTekst(x, r, i) {
    const k = this.R.kaarten[x.c];
    const d = [`${k.naam}, plaats ${i + 1} in ${RIJNAAM[r]}`, `${x.e} van ${k.cap} boeken`];
    if (x.b) d.push(`${x.b} bewaarde ideeën`);
    if (x.g.length) d.push(`${x.g.length} citaten`);
    return d.join(', ');
  }

  // --- grote kaart bij aanwijzen ---
  // Wat je leest, blijft staan tot je zelf iets anders doet. Terwijl een ander speelt, kan de kaart onder je muis verdwijnen
  // of kan een venster de focus nemen. Dat telt niet: enkel een muis die beweegt, een toets of een klik van de speler zelf.
  aanwijs(e, wat) {
    this.wijzers.set(e, wat);
    e.addEventListener('focus', () => { if (this.metToetsen) this.wijs(e); });
    e.addEventListener('blur', () => { if (this.zelf && this.groot?.bij === e) this.verbergGroot(); });
    return e;
  }

  wijs(e) { const x = this.wijzers.get(e)(); if (x) this.toonGroot(e, x); else this.verbergGroot(); }

  // De muis beweegt en komt op `onder`. De browser meldt dat ook als het scherm verandert onder een muis die stil ligt. Dan
  // is de plaats dezelfde gebleven. Blijft de muis binnen het vak waar de kaart lag, dan lees je gewoon verder, ook als een
  // ander de kaart daar intussen wegnam.
  beweeg(e, onder) {
    const { clientX: x, clientY: y } = e; const { groot } = this; const vak = groot?.vak;
    if (e.pointerType === 'touch' || (x === this.muisX && y === this.muisY)) return;
    const vast = e.timeStamp - this.muisT < 90 ? 0.6 : 0; // lag de muis even stil, dan telt de vorige beweging niet meer
    this.vaart = [vast * this.vaart[0] + x - (this.muisX ?? x), vast * this.vaart[1] + y - (this.muisY ?? y)];
    this.muisX = x; this.muisY = y; this.muisT = e.timeStamp;
    if (this.vatbaar) {
      const vat = this.opTeken(x, y) || !this.opAnder(x, y); const net = vat && !this.grootVak.matches('.vat');
      this.grootVak.classList.toggle('vat', vat); onder &&= document.elementFromPoint(x, y); if (net && this.grootVak.contains(onder)) wijsTeken(onder);
    }
    const opTafel = onder === this.w.doek || this.plekken.contains(onder) || this.onder.contains(onder); // en niet op een balk of venster
    const thuis = vak && opTafel && x >= vak.left && x <= vak.right && y >= vak.top && y <= vak.bottom;
    if (thuis || (groot && this.grootVak.contains(onder))) { clearTimeout(this.grootKlok); this.onderMuis = thuis ? groot.bij : undefined; this.onderKaart = thuis ? groot.c : undefined; return; }
    const b = onder?.closest('button'); const wat = this.wijzers.get(b)?.(); const knop = wat ? b : null; const kaart = wat?.c;
    // Een kaart die onder de grote kaart ligt, telt pas als de muis er even op rust. Zo kom je er ook over naar een teken.
    if (this.vatbaar && raakt(this.grootVak, x, y)) { clearTimeout(this.grootKlok); this.onderMuis = knop; this.onderKaart = kaart; this.grootKlok = setTimeout(() => (knop ? this.wijs(knop) : this.verbergGroot()), 220); return; }
    // Gaat de muis naar de grote kaart, dan blijft die nog even staan. Zo kom je bij de tekens erop, ook als je onderweg over een
    // andere kaart gaat.
    const erheen = this.naarGroot(x, y); const was = this.erheen; this.erheen = erheen;
    if (!erheen && !was && knop === this.onderMuis && kaart === this.onderKaart) return;
    this.onderMuis = knop; this.onderKaart = kaart;
    clearTimeout(this.grootKlok);
    if (knop) this.grootKlok = setTimeout(() => this.wijs(knop), this.grootVak.hidden ? 160 : erheen ? 200 : 40);
    else if (erheen) this.grootKlok = setTimeout(() => this.verbergGroot(), 400); else this.verbergGroot();
  }

  // Ligt er op deze plaats een andere kaart uit de hand of een open kaart onder de grote kaart? Die moet je altijd kunnen aanwijzen en
  // kiezen. Een teken op de grote kaart zelf gaat voor.
  opAnder(x, y) { return [...this.handVak.children, ...this.openKnop].some((e) => e !== this.groot?.bij && raakt(e, x, y)); }
  opTeken(x, y) { return $$('[data-info]', this.grootVak).some((e) => raakt(e, x, y, 3)); }

  // Beweegt de muis naar de grote kaart toe? Dat is zo als de rechte lijn waarop ze beweegt de kaart raakt.
  naarGroot(x, y) {
    if (!this.groot || !this.vatbaar) return false;
    const g = this.grootVak.getBoundingClientRect(); const [dx, dy] = this.vaart; const ruim = 3 * rem();
    if (x > g.left && x < g.right && y > g.top && y < g.bottom) return false; // ze is er al, maar op iets wat eronder ligt
    let van = 0; let tot = dx || dy ? Infinity : -1;
    for (const [p, d, a, b] of [[x, dx, g.left, g.right], [y, dy, g.top - ruim, g.bottom + ruim]]) {
      if (!d) { if (p < a || p > b) return false; continue; }
      van = Math.max(van, Math.min((a - p) / d, (b - p) / d)); tot = Math.min(tot, Math.max((a - p) / d, (b - p) / d));
    }
    return tot > 0 && van <= tot;
  }

  // Ligt er onder de grote kaart niets wat je nu kan kiezen, dan kan de muis erop. Is ze er al, dan blijft dat zo.
  zetVat() {
    const v = this.grootVak; if (!this.groot || v.matches('.vast')) { this.vatbaar = false; v.classList.remove('vat'); return; }
    const g = v.getBoundingClientRect(); const dekt = $$('.kan', this.laag).filter((e) => !this.handVak.contains(e)).map((e) => e.getBoundingClientRect()).some((r) => r.right > g.left && r.left < g.right && r.bottom > g.top && r.top < g.bottom);
    this.vatbaar = this.groot.c !== undefined && (!dekt || (this.vatbaar && v.matches(':hover'))); v.classList.toggle('vat', this.vatbaar);
  }

  // Leest de speler nog iets: een grote kaart, of een venster dat openstaat?
  leest() { return !!this.groot || !!document.querySelector('dialog[open], .rondleiding'); }

  // Loopt af als de speler klaar is met lezen. Van de ene kaart naar de andere gaan, is nog lezen.
  async uitgelezen() { for (let stil = 0; stil < 3; stil = this.leest() ? 0 : stil + 1) await wacht(100); }

  // Een open kaart is weg: speler p nam ze, of er kwamen nieuwe. Leest de speler ze net, dan staat dat op de kaart zelf. De
  // zin komt op de tekening, zodat de tekst blijft staan waar hij stond.
  kaartWeg(c, tekst, p = null) {
    for (const g of $$(`.groot .gk[data-c="${c}"], .denkervenster .gk[data-c="${c}"]`)) {
      $('.genomen', g)?.remove();
      $('.beeld', g).append(el('p.genomen', { stijl: p === null ? {} : { '--kl': `var(--sp${this.spelers[p].kleur})` } }, p === null ? null : el('span.avatar', {}, dier(this.spelers[p].avatar, this.spelers[p].kleur)), tekst));
    }
  }

  // vast: getoond na een tik met de vinger, een tik op de kaart zelf sluit ze.
  // rechts: laat het bord vrij, want daar moet nog een plaats gekozen worden.
  toonGroot(bij, { c, slot = null, lw = null }, { vast = false, rechts = false } = {}) {
    const v = bij.getBoundingClientRect();
    clearTimeout(this.grootKlok); if (vast) this.straksBerichten();
    this.groot = lw === null ? { c, slot, bij, vak: v } : { bij, vak: v };
    this.grootVak.classList.toggle('vast', !!vast);
    this.grootVak.classList.toggle('bijwerk', lw !== null);
    if (lw !== null) { leeg(this.grootVak).append(levenswerk(this.R, lw, { z: this.z, p: this.kijker })); this.grootVak.classList.remove('links', 'vat'); this.vatbaar = false; this.grootVak.hidden = false; return; }
    const reden = !slot && this.kies && ['hoofd', 'extra'].includes(this.kies.d.k) && this.z.sp[this.kijker].hand.includes(c) ? waaromNiet(this.R, this.z.sp[this.kijker], c) : '';
    const rij = slot ? [0, 1, 2].find((r) => bij.classList.contains(`r${r}`)) ?? null : null; // de rij op het bord, voor de uitleg bij een bruine kracht
    leeg(this.grootVak).append(grotekaart(this.R, c, { slot, rij, werken: this.werken(), extra: reden ? el('p.reden', {}, rijk(reden)) : null }));
    const s = this.grootVak.style; s.left = ''; s.right = ''; this.grootVak.hidden = false; this.grootVak.scrollTop = 0;
    const opGsm = getComputedStyle(this.grootVak).overflowY === 'auto'; // daar schuif je de kaart
    if (vast || rechts || opGsm) {
      this.grootVak.classList.toggle('links', !rechts && v.right > innerWidth - this.grootVak.offsetWidth - rem());
      if (!rechts) this.wijk();
      if (opGsm) { s.top = ''; s.fontSize = ''; s.setProperty('--bh', 205); } else this.pasGroot();
    } else this.legGroot(v);
    this.zetVat();
  }

  // Past een lange tekst niet op het scherm, dan wordt eerst de tekening minder hoog. Helpt dat niet genoeg, dan worden de letters op
  // de kaart iets kleiner. Ligt er een tip op dezelfde plaats, dan komt de kaart eronder, zodat je ze samen kan lezen.
  pasGroot() {
    const s = this.grootVak.style; s.top = ''; s.fontSize = ''; s.setProperty('--bh', 205); let laagst = 160;
    const g = this.grootVak.getBoundingClientRect(); const tip = this.tipVak.hidden ? null : this.tipVak.getBoundingClientRect();
    if (tip && tip.right > g.left && tip.left < g.right && innerHeight - tip.bottom > 26 * rem()) { s.top = `${tip.bottom + 0.55 * rem()}px`; laagst = 100; }
    const teLang = () => this.grootVak.getBoundingClientRect().bottom > innerHeight - 6;
    for (let h = 190; h >= laagst && teLang(); h -= 15) s.setProperty('--bh', h);
    for (let m = 0.96; m > 0.7 && teLang(); m -= 0.04) s.fontSize = `calc(${m.toFixed(2)}rem * var(--tekst))`;
  }

  // De plaats van de grote kaart bij de muis en het toetsenbord. Nooit over wat je aanwijst (v). Liefst rechts, want daar blijven de
  // rijen vrij, en anders ernaast of links. Een plaats waar ze niets bedekt wat je nu kan kiezen, gaat voor: daar kan de muis erop.
  // Een smalle rand van wat je aanwijst mag ze wel bedekken: de muis staat daar zelden, en de grote kaart toont dezelfde denker.
  legGroot(v) {
    const r = rem(); const g = this.grootVak; const b = g.offsetWidth; const kan = $$('.kan', this.laag).filter((e) => !this.handVak.contains(e)).map((e) => e.getBoundingClientRect());
    const over = (x, a) => x.right > a.left && x.left < a.right && x.bottom > a.top && x.top < a.bottom; let beste = null;
    for (const links of [innerWidth - b - 0.8 * r, v.left - b - 0.7 * r, v.right + 0.7 * r, 0.8 * r]) {
      if (links < 0.4 * r || links + b > innerWidth - 0.4 * r) continue;
      g.style.left = `${links}px`; g.style.right = 'auto'; this.pasGroot(); const vak = g.getBoundingClientRect();
      const rand = over(vak, v) ? (Math.min(vak.right, v.right) - Math.max(vak.left, v.left)) / Math.max(1, v.width) : 0;
      const last = (rand > 0.4 ? 100 : rand > 0 ? 1 : 0) + (kan.some((x) => over(vak, x)) ? 10 : 0); if (!beste || last < beste.last) beste = { links, last };
      if (!last) break;
    }
    if (beste && `${beste.links}px` !== g.style.left) { g.style.left = `${beste.links}px`; this.pasGroot(); }
    g.classList.toggle('links', !!beste && beste.links < innerWidth / 2 - b / 2);
  }

  // Een kaart die je met de vinger opent, blijft staan. Ligt er iets onder wat je nu kan kiezen, dan gaat ze naar de andere kant.
  wijk() {
    if (this.groot?.c === undefined || !this.grootVak.matches('.vast')) return;
    const g = this.grootVak.getBoundingClientRect(); const kan = $$('.kan', this.laag).map((e) => e.getBoundingClientRect());
    const dekt = (l, r) => kan.filter((v) => v.right > l && v.left < r && v.bottom > g.top && v.top < g.bottom).length;
    if (dekt(g.left, g.right) > dekt(innerWidth - g.right, innerWidth - g.left)) this.grootVak.classList.toggle('links');
  }

  verbergGroot() { if (this.groot && this.grootVak.matches('.vast')) this.straksBerichten(); this.groot = null; clearTimeout(this.grootKlok); this.grootKlok = setTimeout(() => { this.grootVak.hidden = true; }, 60); }

  // --- vragen ---
  // Stelt de vraag en wacht op het antwoord: { i } of { terug: 1 }. In het leerspel: raad is de keuze die de tip aanraadt, en tip de tip
  // zelf. Met enkel kan de speler alleen die keuze maken, en doe zegt dan in de vraagbalk hoe.
  vraag(d, { terug = false, raad = null, enkel = false, doe = null, tip = null } = {}) {
    let v = beschrijf(this.R, this.z, d); if (enkel) v = enkelKeuze(v, raad);
    if (doe) [v.kop, v.uitleg] = doe;
    return new Promise((ja) => {
      // Wie antwoordt, is klaar met lezen. Een gedwongen idee komt ertussen: daarna staat de grote kaart er nog.
      // Volgt er nog een steen, dan blijft het bord dichtbij.
      this.kies = { d, v, kaart: null, terug, raad, enkel, tip, antwoord: (x) => { if (!v.door) this.verbergGroot(); this.wis(d.k === 'steen' && (d.n > 1 || !!d.opt[x.i]?.her)); ja(x); } };
      this.toonVraag(); this.wijk(); this.zetVat(); this.toonKeuzes();
      // Bij het begin van je eigen beurt speelt de regie het beurtgeluid. Hier is het voor een keuze in de beurt van een ander.
      if (this.z.aan !== this.kijker) this.doe.geluid('beurt');
      if (!v.door) this.roep();
      if (this.metToetsen && !this.leest()) this.zetFocus();
    });
  }

  // Het spel wacht op de speler. Leest hij in een venster, dan ligt de vraagbalk daarachter en staat het bovenaan in dat venster.
  roep() { for (const e of $$('dialog[open] > header')) e.after(el('p.roep', { role: 'alert' }, this.z.aan === this.kijker ? 'Het is jouw beurt.' : 'Jij mag nu iets kiezen.')); }

  antwoord(i) {
    const K = this.kies; if (!K) return;
    const o = K.d.opt[i]; const x = o?.a === 'A' && enigeBetaling(this.R.kaarten[o.c], this.z.sp[this.kijker].idee);
    if (x) this.eerstBetalen(i, o.c, x); else K.antwoord({ i });
  }

  // Een denker aanstellen die je maar op een manier kan betalen. De motor vraagt dan niets, dus vraagt het scherm het zelf: de
  // speler ziet altijd de vakjes en tikt zijn ideeën aan. Pas na Betaal gaat keuze i naar de motor. Terug kan altijd nog.
  eerstBetalen(i, c, x) {
    const K = this.kies; const d = { k: 'betaal', p: K.d.p, c, opt: [x] };
    const terug = () => { K.kaart = null; this.kies = K; this.toonIdeeen(); this.toonVraag(); this.toonKeuzes(); if (this.metToetsen) this.zetFocus(); };
    this.kies = { d, v: beschrijf(this.R, this.z, d), kaart: null, terug: true, raad: K.raad === i ? 0 : null, enkel: K.enkel, antwoord: (y) => { if (y.terug) { this.doe.geluid('klik'); terug(); } else K.antwoord({ i }); } };
    this.doe.geluid('klik');
    this.toonVraag(); if (this.metToetsen) this.zetFocus();
  }

  // Kan de speler deze keuze maken terwijl hij naar het bord van een ander kijkt?
  kanVanHier(d) { return overalTeKiezen(beschrijf(this.R, this.z, d)); }

  // Haalt de vraag weg, ook als ze niet beantwoord is (startscherm, verbroken verbinding).
  wis(blijfDichtbij = false) {
    const betaling = this.kies?.vakken;
    this.kies = null;
    if (!blijfDichtbij) this.vanStenen();
    if (betaling) this.toonIdeeen();
    this.vraagVak.classList.remove('open');
    leeg(this.vraagTekst); leeg(this.vraagKnoppen);
    this.wisMerken();
    this.sluitBlad();
    for (const e of $$('.roep')) e.remove();
    if (this.kader) { this.kader.dicht(); this.kader = null; }
    this.plaatsVraagjes(); this.plaatsLampje(); this.straksBerichten();
  }

  // Haalt weg wat toonde wat je kon kiezen.
  wisMerken() {
    for (const e of $$('.kan, .gekozen, .dim, .doelwit', this.laag)) e.classList.remove('kan', 'gekozen', 'dim', 'doelwit');
    for (const e of $$('.merk', this.plekken)) e.remove();
    this.sluitWild(); this.lichtStenen([]);
  }

  kopTekst(kop, uitleg, bron) {
    leeg(this.vraagTekst);
    const van = bron ? this.R.kaarten[this.z.sp[bron[0]].rijen[bron[1]][bron[2]].c] : null;
    this.vraagTekst.append(el('p.vraag-kop', {}, van ? el('span.vraag-bron', {}, korteNaam(van)) : null, rijk(kop)), uitleg ? el('p.vraag-uitleg', {}, rijk(uitleg)) : '');
    this.vraagVak.classList.add('open');
  }

  toonVraag() { this.vulVraag(); this.plaatsVraagjes(); this.plaatsLampje(); this.plaatsBerichten(); }

  vulVraag() {
    const { d, v, kaart, terug } = this.kies;
    const antw = (i) => () => this.antwoord(i);
    this.wisMerken();
    leeg(this.vraagKnoppen);
    // Een idee pakken buiten je beurt: dat gebeurt in een kader in het midden.
    if (v.door) { this.kader ||= ideekader(this.R, v, { bib: this.z.bib, speler: this.spelers[v.door.p], kies: (i) => this.antwoord(i), terug: terug ? () => this.kies.antwoord({ terug: 1 }) : null, tip: this.kies.tip, raad: this.kies.raad }); return; }
    this.kopTekst(v.kop, v.uitleg, v.bron);
    if (v.bron && v.bron[0] === this.bord) this.slotKnop[v.bron[1]][v.bron[2]].classList.add('doelwit');

    const eigen = this.bord === this.kijker;
    if (!eigen && !overalTeKiezen(v)) {
      const q = this.z.sp[this.bord]; const n = q.idee.reduce((a, b) => a + b);
      this.kopTekst(`Dit is de academie van ${q.naam}`, `${q.naam} heeft ${n} ${n === 1 ? 'idee' : 'ideeën'} en ${q.hand.length} ${q.hand.length === 1 ? 'kaart' : 'kaarten'} in de hand. Ga terug naar je eigen bord om te kiezen.`, null);
      this.knop('Naar mijn bord', () => this.doe.bekijk(this.kijker), 'terug');
      if (this.kies.vakken) this.toonIdeeen();
      return;
    }
    if (d.k === 'betaal') { this.toonBetaling(); return; }
    const vrij = v.doelen.filter((x) => x.w === 'vrij');
    const kanHand = new Set([...v.doelen.filter((x) => x.w === 'hand').map((x) => x.c), ...vrij.filter((x) => x.c !== undefined).map((x) => x.c)]);
    if (kanHand.size || ['hoofd', 'extra', 'weg', 'citeer', 'ruilKaart'].includes(d.k)) {
      for (const e of $$('.hk', this.handVak)) {
        const c = +e.dataset.c;
        e.classList.toggle('kan', kanHand.has(c));
        e.classList.toggle('dim', !kanHand.has(c));
        e.classList.toggle('gekozen', kaart === c);
      }
    }
    if (eigen) {
      for (const x of v.doelen) {
        if (x.w === 'plek') this.merk(this.slotKnop[x.r][x.p], x.tekst);
        if (x.w === 'rij' && kaart === null) { this.rijKnop[x.r].classList.add('kan'); const len = this.z.sp[this.bord].rijen[x.r].length; if (len < MAX_RIJ) this.slotKnop[x.r][len].classList.add('kan', 'zacht'); }
        if (x.w === 'vrij' && (x.c === undefined || x.c === kaart)) this.merk(this.slotKnop[x.r][x.p], x.tekst, x.c === undefined ? 'Verhuis hierheen' : `Hier aanstellen${x.boeken ? ` (${x.boeken} {boek})` : ''}`);
      }
    }
    if (kaart !== null) {
      const plaatsen = vrij.filter((x) => x.c === kaart);
      this.kopTekst(plaatsen.length ? `Waar stel je ${korteNaam(this.R.kaarten[kaart])} aan?` : `${korteNaam(this.R.kaarten[kaart])} kan nu niet`, plaatsen.length ? 'Kies een gemarkeerde plaats op je bord.' : waaromNiet(this.R, this.z.sp[this.kijker], kaart), null);
      this.knop('Andere kaart', () => { this.kies.kaart = null; this.verbergGroot(); this.toonVraag(); }, 'terug');
      this.knop(`Over ${korteNaam(this.R.kaarten[kaart])}`, () => this.doe.denker(kaart), 'zoek');
    }
    for (const x of v.doelen) {
      if (x.w === 'open') this.openKnop[x.o].classList.add('kan');
      if (x.w === 'stapel') this.stapelKnop.classList.add('kan');
      if (x.w === 'idee') this.knopMet([munt(x.t), IDEENAAM[x.t]], antw(x.i), x.tekst).dataset.i = x.i;
      if (x.w === 'speler') this.knop(x.tekst, antw(x.i)).dataset.i = x.i;
    }
    this.lichtStenen(this.z.bib.flatMap((t, i) => (v.doelen.some((x) => x.w === 'steen' && x.z === t) ? [i] : [])));
    if (v.doelen.some((x) => x.w === 'kaart' || x.w === 'levenswerk')) this.toonKeuzeblad();
    for (const k of v.knoppen) this.knop(k.tekst, antw(k.i), null, k.hoofd).dataset.i = k.i;
    if (!eigen && v.doelen.some((x) => ['rij', 'plek', 'vrij'].includes(x.w))) this.knop('Naar je eigen bord', () => this.doe.bekijk(this.kijker));
    if (terug && kaart === null) this.knop('Terug', () => this.kies.antwoord({ terug: 1 }), 'terug');
  }

  // --- betalen ---
  // De kost staat in lege vakjes en de speler tikt zijn eigen ideeën aan. Betaal werkt zodra die samen een betaling van de
  // motor zijn. komt: het vakje waar net een idee naartoe vliegt.
  toonBetaling(komt = -1) {
    const { d, v, terug } = this.kies; const { idee } = this.z.sp[this.kijker];
    const vakken = this.kies.vakken ||= maakVakken(this.R.kaarten[d.c], idee);
    const x = gelegd(vakken); const keuze = v.doelen.find((y) => y.x.every((n, t) => n === x[t]));
    this.kopTekst(v.kop, watNog(vakken, idee.map((n, t) => n - x[t])), null);
    leeg(this.vraagKnoppen).append(el('div.kost', { role: 'group', 'aria-label': 'Kost', stijl: { '--duur': `${VLUCHT / this.w.klok.snelheid}ms` } },
      vakken.map((y, j) => this.vakje(y, j, j === komt)),
      el('span.koers', { 'data-info': 'koers' }, el('span', { 'aria-hidden': 'true' }, '2:1'), el('span.sr', {}, 'Twee andere ideeën tellen samen als 1 idee dat je mist.'))));
    const b = this.knop('Betaal', () => { this.betaald = vakken.flatMap((y, j) => y.in.map((t) => [t, this.vakPunt(j)])); this.antwoord(keuze.i); }, null, true);
    b.disabled = !keuze;
    if (keuze) b.setAttribute('aria-label', platteTekst(keuze.tekst));
    if (terug) this.knop('Terug', () => this.kies.antwoord({ terug: 1 }), 'terug');
    this.toonIdeeen(); this.plaatsLampje(); this.straksBerichten(); // de balk kan hoger worden: de tip schuift mee
  }

  // Een vakje van de kost. Leeg toont het wat er gevraagd is. Een tik op een gevuld vakje geeft terug wat erin ligt.
  vakje(v, j, komt) {
    const vraagt = v.vrij ? 'idee naar keuze' : v.past.map((t) => IDEENAAM[t]).join(' of ');
    const teken = v.vrij ? metInfo(munt('idee', { stil: true }), 'idee') : v.past.map((t, i) => [i ? el('span.of', {}, 'of') : null, metInfo(munt(t, { stil: true }), IDEETEKEN[t])]);
    const klas = v.past.length > 1 ? 'vakje.keuze' : 'vakje';
    if (!v.in.length) return el(`span.${klas}`, { role: 'img', 'aria-label': `Leeg vakje: ${vraagt}` }, teken);
    const ligt = v.in.map((t, i) => munt(t, { stil: true, klas: komt && i === v.in.length - 1 ? 'komt' : '' }));
    return el(`button.${klas}.gevuld`, { type: 'button', 'aria-label': `${vraagt}, betaald met ${v.in.map((t) => IDEENAAM[t]).join(' en ')}${isVol(v) ? '' : ', nog 1 idee erbij'}. Tik om terug te nemen`, onclick: () => this.tikVakje(j) },
      v.vrij || v.past.includes(v.in[0]) ? null : el('span.voor', {}, teken), ligt, isVol(v) ? null : el('i.nog'));
  }

  vakPunt(j) { return this.midden($$('.vakje', this.vraagKnoppen)[j]); }

  vliegIdee(t, van, naar) { this.vlieg(munt(t, { stil: true }), van, naar, { duur: VLUCHT, snelheid: this.w.klok.snelheid, recht: true }); }

  // De speler tikt een idee aan. Het vliegt naar het vakje waar het past.
  // De knoppen van de betaling worden telkens opnieuw gemaakt. Stond de focus op de knop, dan gaat hij naar de knop waar je
  // verder kan. Ook wie een schermlezer gebruikt, moet zo niet telkens opnieuw zoeken.
  tikIdee(t) {
    const focus = this.ideeVak.contains(document.activeElement);
    const van = this.midden(this.ideePlek(this.kijker, t)); const oud = this.kies.vakken; const nu = leg(oud, t);
    const tel = (v) => v.in.filter((x) => x === t).length; const j = nu.findIndex((v, i) => tel(v) > tel(oud[i]));
    this.kies.vakken = nu;
    this.doe.geluid('idee', t);
    this.toonBetaling(j);
    this.vliegIdee(t, van, this.vakPunt(j));
    if (focus) ($(`.idee.kan[data-t="${t}"]`, this.ideeVak) || $('.idee.kan', this.ideeVak) || $('.hoofd', this.vraagKnoppen)).focus();
  }

  tikVakje(j) {
    const focus = this.vraagKnoppen.contains(document.activeElement);
    const van = this.vakPunt(j); const weg = this.kies.vakken[j].in;
    this.kies.vakken = maakLeeg(this.kies.vakken, j);
    this.doe.geluid('klik');
    this.toonBetaling();
    for (const t of weg) this.vliegIdee(t, van, this.midden(this.ideePlek(this.kijker, t)));
    if (focus) $(`.idee.kan[data-t="${weg[0]}"]`, this.ideeVak).focus();
  }

  // Waar idee t lag toen de speler op Betaal klikte. Daarvandaan vliegt het naar de tafel.
  uitVakje(t) { const j = this.betaald.findIndex(([x]) => x === t); return j < 0 ? null : this.betaald.splice(j, 1)[0][1]; }

  knop(tekst, doen, icoon = null, hoofd = false) {
    const b = el(`button.knop${hoofd ? '.hoofd' : ''}`, { type: 'button', onclick: doen }, icoon ? ico(icoon) : null, rijk(tekst));
    this.vraagKnoppen.append(b);
    return b;
  }

  knopMet(inhoud, doen, label) {
    const b = el('button.knop.munten', { type: 'button', onclick: doen, 'aria-label': platteTekst(label) }, inhoud);
    this.vraagKnoppen.append(b);
    return b;
  }

  merk(e, label, kort = null) {
    e.classList.add('kan');
    e.setAttribute('aria-label', platteTekst(label));
    e.tabIndex = 0;
    if (kort) e.append(el('span.merk', { 'aria-hidden': 'true' }, rijk(kort)));
  }

  // Kaarten of levenswerken om uit te kiezen. Leest de speler nog een grote kaart, dan wacht het blad, want het zou eronder liggen.
  // Een klik op de knop sluit de grote kaart, zoals elke klik ernaast.
  toonKeuzeblad() {
    const { R, kies } = this; const { v } = kies;
    if (this.groot) {
      const toon = () => { this.toonVraag(); if (this.metToetsen) this.zetFocus(); };
      this.knop(`Toon de ${v.doelen[0].w === 'kaart' ? 'kaarten' : 'levenswerken'}`, toon);
      this.uitgelezen().then(() => { if (this.kies === kies && this.blad.hidden) toon(); });
      return;
    }
    // In het leerspel staat de tip boven de kaarten: het blad ligt over het vak waar hij anders staat.
    leeg(this.blad).append(kies.tip ?? '', el('div.blad-in', { role: 'group', 'aria-label': platteTekst(v.kop) }, v.doelen.map((x) => {
      if (x.w === 'levenswerk') { const b = levenswerk(R, x.b, { z: this.z, p: this.kijker, knop: true }); b.dataset.i = x.i; b.addEventListener('click', () => this.antwoord(x.i)); return b; }
      return el('button.kaartknop', { type: 'button', 'data-i': x.i, 'aria-label': x.tekst, onclick: () => this.antwoord(x.i) }, grotekaart(R, x.c, { werken: this.werken() }));
    })));
    this.blad.hidden = false;
  }

  sluitBlad() { this.blad.hidden = true; leeg(this.blad); }

  // --- tips van het leerspel ---
  // tip: zie vulTip in tip.js. null haalt het vak weg.
  toonTip(tip, knoppen = {}) {
    this.tip = tip; if (tip) vulTip(this.tipVak, this.R, tip, this.spelers, knoppen); else leeg(this.tipVak);
    this.plaatsLampje(); this.plaatsBerichten(); if (tip?.moet && this.metToetsen) $('.tip-knoppen .hoofd', this.tipVak)?.focus();
  }

  // Het vak staat waar het niets bedekt. Past het nergens, dan valt eerst het portret weg (krap), dan worden de letters kleiner (fijn),
  // dan schuif je de tekst (schuif), en pas als er echt geen plaats is blijft enkel de kop over (kort). Wacht het spel op deze tip
  // (moet), dan is er niets te kiezen en mag hij wel iets bedekken.
  plaatsTip() {
    const v = this.tipVak; v.hidden = !this.tip; if (!this.tip) return;
    const r = rem(); const vol = this.hindernissen(); const zones = this.zones(18); const { moet } = this.tip; const ruim = 0.35 * r;
    const zet = (s) => { v.style.width = `${s.r - s.l}px`; v.style.left = `${s.l}px`; v.style.top = `${s.t}px`; };
    const klas = (...aan) => { for (const k of ['krap', 'fijn', 'schuif', 'kort']) v.classList.toggle(k, aan.includes(k)); v.style.maxHeight = ''; };
    const past = (hinder) => { const x = besteZone(zones, hinder, (breedte) => { v.style.width = `${breedte}px`; return [v.offsetHeight]; }, { ruim }); if (x) zet(x.stuk); return !!x; };
    for (const hinder of moet ? [vol, []] : [vol]) for (const k of [[], ['krap'], ['krap', 'fijn']]) { klas(...k); if (past(hinder)) return; }
    const stuk = zones.map((zone) => vrijStuk(zone, moet ? [] : vol, ruim)).filter((s) => s.r - s.l >= 9 * r).sort((a, b) => b.b - b.t - (a.b - a.t))[0];
    if (stuk && stuk.b - stuk.t >= 6 * r) { klas('krap', 'fijn', 'schuif'); zet(stuk); v.style.maxHeight = `${stuk.b - stuk.t}px`; v.scrollTop = 0; return; }
    klas('krap', 'kort'); if (past(vol)) return;
    v.hidden = !moet;
  }

  // Wat hoort er op het scherm bij de keuze die de tip aanraadt? null als die nu niet te zien is.
  raadPlek() {
    const K = this.kies; if (!K || K.raad === null || K.raad === undefined || !this.tip || this.tip.uitleg) return null; // eerst de uitleg lezen
    if (this.bord !== this.kijker && !overalTeKiezen(K.v)) return null;
    const x = K.v.doelen.find((y) => y.i === K.raad); const bijI = (vak) => $(`[data-i="${K.raad}"]`, vak);
    if (!x) return bijI(this.vraagKnoppen);
    switch (x.w) {
      case 'rij': return K.kaart === null ? this.rijKnop[x.r] : null;
      case 'plek': return this.slotKnop[x.r][x.p];
      case 'vrij': return x.c === undefined || K.kaart === x.c ? this.slotKnop[x.r][x.p] : K.kaart === null ? $(`.hk[data-c="${x.c}"]`, this.handVak) : null;
      case 'hand': return $(`.hk[data-c="${x.c}"]`, this.handVak);
      case 'open': return this.openKnop[x.o];
      case 'stapel': return this.stapelKnop;
      case 'steen': return this.wildVak.hidden ? this.steenKnop[this.z.bib.indexOf(x.z)] : $$('.ideeknop', this.wildVak)[K.v.doelen.filter((y) => y.w === 'steen' && y.z === x.z).indexOf(x)];
      case 'betaling': { if (!K.vakken) return null; const al = gelegd(K.vakken); const t = x.x.findIndex((n, j) => n > al[j]); return t >= 0 ? this.ideeVak.children[t] : $('.hoofd:not(:disabled)', this.vraagKnoppen); }
      case 'kaart': case 'levenswerk': return bijI(this.blad) ?? bijI(this.vraagKnoppen);
      default: return bijI(this.vraagKnoppen);
    }
  }

  // Het lampje staat boven wat de tip aanraadt. Een knop in de vraagbalk krijgt het lampje zelf, zodat het nooit over een andere knop
  // ligt. Zou het over de vraagbalk komen, dan staat het eronder.
  plaatsLampje() {
    const e = this.raadPlek(); const oud = $('.raad', this.vraagKnoppen); const inBalk = !!e && this.vraagKnoppen.contains(e);
    if (oud && oud !== e) { oud.classList.remove('raad'); $('.raadlamp', oud)?.remove(); }
    if (inBalk) { if (!e.classList.contains('raad')) { e.classList.add('raad'); e.prepend(raadlamp()); } this.lampje.hidden = true; return; }
    const v = e?.getBoundingClientRect(); this.lampje.hidden = !v?.width; if (!v?.width) return;
    const r = rem(); const x = v.left + v.width / 2; const b = this.vraagVak; const balk = b.matches('.open') ? { l: b.offsetLeft, r: b.offsetLeft + b.offsetWidth, o: b.offsetTop + b.offsetHeight } : null;
    const onder = !!e.closest('.wild') || (!!balk && v.top - 2 * r < balk.o && x + r > balk.l && x - r < balk.r); this.lampje.classList.toggle('onder', onder);
    this.lampje.style.left = `${x}px`; this.lampje.style.top = `${onder ? v.bottom : v.top}px`;
  }

  // --- klikken ---
  klikRij(r) {
    if (!this.kies || this.bord !== this.kijker) return;
    const x = this.kies.v.doelen.find((y) => y.w === 'rij' && y.r === r) || (this.kies.kaart !== null && this.kies.v.doelen.find((y) => y.w === 'vrij' && y.r === r && y.c === this.kies.kaart));
    if (!x || (x.w === 'rij' && this.kies.kaart !== null)) return;
    if (x.letop && this.kies.gewaarschuwd !== r) { this.kies.gewaarschuwd = r; this.letOp(x, r); return; }
    this.antwoord(x.i);
  }

  // Een actie die niets oplevert, vraagt een tweede klik.
  letOp(x, r) {
    this.kopTekst(x.letop, `Kies je toch {r${r}}, dan krijg je geen boeken.`, null);
    leeg(this.vraagKnoppen);
    this.knop(`Toch {r${r}}`, () => this.antwoord(x.i));
    this.knop('Andere actie', () => { this.kies.gewaarschuwd = null; this.toonVraag(); }, 'terug', true);
    if (this.metToetsen) this.zetFocus();
  }

  klikSlot(r, i) {
    const K = this.kies;
    if (K && this.bord === this.kijker) {
      const x = K.v.doelen.find((y) => (y.w === 'plek' || (y.w === 'vrij' && (y.c === undefined || y.c === K.kaart))) && y.r === r && y.p === i);
      if (x) { this.antwoord(x.i); return; }
      if (K.kaart === null && this.z.sp[this.bord].rijen[r].length === i) { this.klikRij(r); return; }
    }
    const x = this.opBord(r, i);
    if (x) this.leesKaart(this.slotKnop[r][i], x.c, x);
  }

  // Een klik op een kaart die nu niets te kiezen geeft, opent het venster met de uitleg over de denker. Met de vinger
  // toont de eerste tik de kaart groot. Een tik op die grote kaart opent dan het venster.
  leesKaart(e, c, slot = null) {
    if (this.vinger) { this.toonGroot(e, { c, slot }, { vast: true }); return; }
    this.verbergGroot(); this.doe.denker(c, slot);
  }

  // Met de vinger kan je een kaart niet aanwijzen. De eerste tik toont ze groot, daarna kies je ze met de
  // knop of met een tweede tik. `doel` is wat de keuze zou doen, of niets als je de kaart enkel bekijkt.
  bekijk(e, c, doel) {
    if (doel) {
      const K = this.kies;
      this.toonVraag();
      K.bekeken = c;
      leeg(this.vraagKnoppen);
      e.classList.add('gekozen');
      this.knop(doel.tekst, () => this.antwoord(doel.i), null, true);
      this.knop('Andere kaart', () => { K.bekeken = null; this.verbergGroot(); this.toonVraag(); }, 'terug');
    }
    this.toonGroot(e, { c }, { vast: true });
  }

  klikOpen(i) {
    const c = this.z.open[i];
    const x = this.kies && this.kies.v.doelen.find((y) => y.w === 'open' && y.o === i);
    if (this.vinger && c >= 0 && !(x && this.kies.bekeken === c)) { this.bekijk(this.openKnop[i], c, x); return; }
    if (x) this.antwoord(x.i); else if (c >= 0) this.leesKaart(this.openKnop[i], c);
  }

  klikHand(c, e) {
    const K = this.kies;
    if (!K) { this.leesKaart(e, c); return; }
    const direct = K.v.doelen.find((x) => x.w === 'hand' && x.c === c);
    if (direct) { if (this.vinger && K.bekeken !== c) this.bekijk(e, c, direct); else this.antwoord(direct.i); return; }
    if (!['hoofd', 'extra'].includes(K.d.k)) { this.leesKaart(e, c); return; }
    const mag = K.v.doelen.filter((x) => x.w === 'vrij' && x.c === c);
    if (K.enkel && !mag.length) { this.leesKaart(e, c); return; } // in ronde 1 van het leerspel kan enkel de aangeraden kaart
    K.kaart = K.kaart === c ? null : c;
    this.doe.geluid(mag.length ? 'kaart' : 'nee');
    this.toonVraag(); if (K.kaart !== null) this.toonKeuzes();
    if (this.vinger && K.kaart !== null) this.toonGroot(e, { c }, { vast: true, rechts: true }); else this.verbergGroot();
    if (mag.length && this.metToetsen && K.kaart !== null) this.slotKnop[mag[0].r][mag[0].p].focus();
  }

  klikDoel(w, f) { const x = this.kies && this.kies.v.doelen.find((y) => y.w === w && f(y)); if (x) this.antwoord(x.i); }

  klikSteen(i) {
    if (!this.kies) return;
    if (!this.wildVak.hidden && this.wild === i) { this.sluitWild(); return; }
    const x = this.kies.v.doelen.filter((y) => y.w === 'steen' && y.z === this.z.bib[i]);
    if (x.length === 1) this.antwoord(x[0].i); else if (x.length) this.openWild(i, x);
  }

  // De stenen die je nu kan kiezen, lichten zelf op in de 3D-wereld. Elke knop ligt precies rond de steen.
  lichtStenen(kan) {
    if (!kan.length && !this.licht) return;
    this.licht = kan.length > 0;
    for (const i of kan) this.steenKnop[i].classList.add('kan');
    this.w.bieb.lichtOp(kan); this.w.vuil = true;
    this.plaats();
  }

  // Het Wilde Idee: een venstertje bij de steen vraagt welk idee het wordt. Escape of een klik ernaast sluit het.
  openWild(i, doelen) {
    this.wild = i;
    leeg(this.wildVak).append(el('p', { 'aria-hidden': 'true' }, 'Welk idee wordt het?'), ideeknoppen(doelen, (n) => this.antwoord(n)));
    this.wildVak.hidden = false;
    this.plaatsWild(); this.plaatsLampje();
    $('button', this.wildVak).focus({ preventScroll: true });
  }

  sluitWild({ focus = false } = {}) {
    if (this.wildVak.hidden) return;
    this.wildVak.hidden = true; leeg(this.wildVak); this.plaatsLampje();
    if (focus) this.steenKnop[this.wild].focus();
  }

  // Boven de steen, met een pijltje ernaar. Is daar geen plaats, dan eronder. Altijd volledig in beeld.
  plaatsWild() {
    const e = this.wildVak; if (e.hidden) return;
    const v = this.steenKnop[this.wild].getBoundingClientRect(); const r = rem(); const rand = 0.6 * r; const ruim = 0.8 * r;
    const x = (v.left + v.right) / 2; const b = e.offsetWidth; const h = e.offsetHeight;
    const links = Math.max(rand, Math.min(x - b / 2, innerWidth - b - rand));
    const eronder = v.top - ruim - h < this.vraagVak.getBoundingClientRect().bottom;
    e.classList.toggle('eronder', eronder);
    e.style.left = `${links}px`;
    e.style.top = `${Math.max(rand, Math.min(eronder ? v.bottom + ruim : v.top - ruim - h, innerHeight - h - rand))}px`;
    e.style.setProperty('--x', `${Math.max(1.2 * r, Math.min(x - links, b - 1.2 * r))}px`);
  }

  zetFocus() { const e = $('.idee.kan', this.ideeVak) || $('.vraag-knoppen button, .slot.kan, .rijbord.kan, .hk.kan, .steen.kan, .open.kan, .blad button', this.laag); if (e) e.focus(); }

  toets(e) {
    if (e.key === 'Tab' || e.key.startsWith('Arrow')) this.metToetsen = true;
    if (e.target.closest && e.target.closest('dialog, input, select, textarea')) return;
    if (document.querySelector('dialog[open], .rondleiding')) return;
    if (document.body.classList.contains('in-menu')) return;
    if (e.key === 'Escape') { e.preventDefault(); if (!this.wildVak.hidden) this.sluitWild({ focus: true }); else if (this.kies && this.kies.kaart !== null) { this.kies.kaart = null; this.toonVraag(); } else this.doe.menu(); return; }
    if ((e.key === 'z' || e.key === 'Z') && this.kies && this.kies.terug) { this.kies.antwoord({ terug: 1 }); return; }
    if ('123'.includes(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { this.klikRij(+e.key - 1); return; }
    if (e.key === 'l' || e.key === 'L') this.doe.logboek();
    if (e.key === '?') this.doe.uitleg();
  }

  // Een vraag met enkel knoppen, los van de motor (beurt afsluiten, scherm doorgeven).
  bevestig(kop, uitleg, knoppen) {
    return new Promise((ja) => {
      this.kopTekst(kop, uitleg, null);
      leeg(this.vraagKnoppen);
      knoppen.forEach(([tekst, waarde, icoon], j) => { const b = this.knop(tekst, () => { this.wis(); ja(waarde); }, icoon, j === 0); if (j === 0 && this.metToetsen && !this.leest()) b.focus(); });
      this.kies = null;
    });
  }

  // --- berichten die blijven staan ---
  // Wie citeert wie, en hoe navolging, kritiek en out of the box denken afliepen. Zo'n bericht blijft staan tot de speler het wegtikt.
  // Er staan er hoogstens drie onder elkaar, het nieuwste onderaan. Wat weg is, staat nog in het logboek.
  // regel: de regel in het logboek. k: de kaart die erbij hoort. lukt: null als het geen toets is.
  bericht(regel, { k = null, lukt = null } = {}) {
    const sp = this.spelers[regel.p];
    const b = el('button.bericht', { type: 'button', stijl: { '--kl': `var(--sp${sp.kleur})` }, onclick: () => this.berichtWeg(b) },
      el('span.avatar', { 'aria-hidden': 'true' }, dier(sp.avatar, sp.kleur)),
      k && el(`span.kaartje.t${TRADTEKEN[k.trad]}${lukt === null ? '' : lukt ? '.lukt' : '.mis'}`, { 'aria-hidden': 'true' }, el('span.beeld', {}, portret(k)), lukt === null ? null : ico(lukt ? 'ja' : 'nee')),
      el('span.bericht-tekst', {}, rijk(regel.tekst)), el('span.wegtik', { 'aria-hidden': 'true' }, '\u00d7'), el('span.sr', {}, ' Weghalen'));
    b.regel = regel; this.berVak.append(b);
    while (this.berVak.children.length > BERICHTEN) this.berVak.firstElementChild.remove();
    this.plaatsBerichten();
  }

  berichtWeg(b) {
    const buur = b.nextElementSibling ?? b.previousElementSibling; const focus = this.metToetsen && document.activeElement === b;
    b.remove(); this.plaatsBerichten();
    if (focus) { if (buur && !buur.hidden) buur.focus(); else this.zetFocus(); }
  }

  // Laat enkel de berichten staan die nog in het logboek staan. Neemt een speler zijn zet terug, dan gaat ook het bericht erover weg.
  berichtenBij(log) {
    const zelfde = (x, y) => ['p', 'soort', 'ronde', 'tekst'].every((v) => x[v] === y[v]);
    for (const b of [...this.berVak.children]) if (!log.some((x) => zelfde(x, b.regel))) b.remove();
    this.plaatsBerichten();
  }

  // Het bord schuift of er verandert iets: zoek straks opnieuw plaats, een keer als alles stilstaat.
  straksBerichten() { if (!this.berVak.children.length && !this.tip) return; clearTimeout(this.berKlok); this.berKlok = setTimeout(() => this.plaatsBerichten(), this.w.beweegt ? 140 : 0); }

  // Waar iets kan blijven staan zonder dat het in de weg zit: boven de toren, boven de rijen of links van het bord. breed: zo breed
  // is het hoogstens, in rem.
  zones(breed = 17) {
    const r = rem(); const [, , , onder] = this.vrij(); const t = this.boven.getBoundingClientRect().bottom + 0.55 * r; const rechts = this.zoomVak.getBoundingClientRect().left - 0.9 * r;
    const rijen = [0, 1, 2].map((i) => this.w.vakRij(i)); const dichtbij = this.w.zoom.s > 1;
    const links = dichtbij ? 11.5 * r : Math.min(...rijen.map((v) => v.l)) - 2 * r;
    const midden = this.vraagVak.getBoundingClientRect(); const naast = (midden.width ? midden.left : innerWidth / 2 - 13 * r) - 1.1 * r;
    const toren = [breed, 14, 11.5].map((b) => ({ l: rechts - b * r, r: rechts, t, b: onder })); // op een smal scherm loopt het bord verder naar rechts
    const Z = {
      links: { l: 0.5 * r, r: Math.max(0.5 * r, links < 9 * r ? 0 : Math.min(links, breed * r)), t, b: this.ideeVak.getBoundingClientRect().top - 0.5 * r },
      hoog: { l: 0.6 * r, r: Math.min(naast, 30 * r), t, b: dichtbij ? t + 9 * r : rijen[0].t - 0.5 * r },
    };
    return this.laagScherm.matches ? [Z.links, ...toren] : [...toren, Z.hoog, Z.links];
  }

  // Wat vrij moet blijven. Bij het volledige beeld is dat het hele bord, ingezoomd enkel wat je nu kan kiezen.
  hindernissen() {
    const bord = this.w.zoom.s > 1 ? $$('.kan', this.plekken) : $$('button', this.plekken);
    const uit = [...bord, this.wildVak, this.zoomVak, this.ideeVak, ...this.handVak.children, ...this.werkVak.children].map((e) => e.getBoundingClientRect());
    // De vraagbalk schuift nog even bij het openen. Hier telt waar ze terechtkomt.
    const b = this.vraagVak; if (b.matches('.open')) uit.push({ left: b.offsetLeft, top: b.offsetTop, right: b.offsetLeft + b.offsetWidth, bottom: b.offsetTop + b.offsetHeight, width: b.offsetWidth, height: b.offsetHeight });
    if (this.groot && this.grootVak.matches('.vast')) uit.push(this.grootVak.getBoundingClientRect()); // een kaart die je met de vinger opent, blijft staan
    return uit.filter((v) => v.width && v.height);
  }

  // Eerst de tip, dan de berichten ernaast. Passen ze niet samen op een plaats, dan komen de oudste ergens anders. Is er nergens nog
  // plaats, dan toont het Logboek hoeveel er nog zijn.
  plaatsBerichten() {
    clearTimeout(this.berKlok); this.plaatsTip(); const v = this.berVak; let rest = [...v.children]; const r = rem(); const tussen = 0.45 * r;
    v.hidden = !rest.length; const tip = this.tipVak.getBoundingClientRect(); const hinder = tip.width ? [...this.hindernissen(), tip] : this.hindernissen();
    while (rest.length) {
      const hoogtes = (breedte) => rest.map((e) => { e.hidden = false; e.style.width = `${breedte}px`; e.classList.toggle('smal', breedte < 14 * r); return e.offsetHeight; });
      const x = besteZone(this.zones(), hinder, hoogtes, { ruim: 0.35 * r, tussen }); if (!x) { for (const e of rest) e.hidden = true; break; }
      const h = hoogtes(x.stuk.r - x.stuk.l); let top = x.stuk.t;
      for (let i = rest.length - x.n; i < rest.length; i++) { rest[i].style.left = `${x.stuk.l}px`; rest[i].style.top = `${top}px`; top += h[i] + tussen; }
      hinder.push({ left: x.stuk.l, right: x.stuk.r, top: x.stuk.t, bottom: top - tussen, width: 1, height: 1 }); rest = rest.slice(0, rest.length - x.n);
    }
    if (rest.length) this.logKnop.dataset.nog = rest.length; else delete this.logKnop.dataset.nog;
  }

  // De speler opent het Logboek: wat niet meer op het scherm paste, leest hij daar.
  gelezen() { for (const b of $$('.bericht[hidden]', this.berVak)) b.remove(); this.plaatsBerichten(); }

  // --- meldingen en vliegende stukken ---
  meld(tekst, { p = null, duur = 0 } = {}) {
    leeg(this.meldVak).append(el('p', { stijl: p === null ? {} : { '--kl': `var(--sp${this.spelers[p].kleur})` } }, p === null ? null : el('span.avatar', { 'aria-hidden': 'true' }, dier(this.spelers[p].avatar, this.spelers[p].kleur)), el('span', {}, rijk(tekst))));
    this.meldVak.classList.add('open');
    clearTimeout(this.meldKlok);
    if (duur) this.meldKlok = setTimeout(() => this.meldVak.classList.remove('open'), duur);
  }

  meldWeg() { clearTimeout(this.meldKlok); this.meldVak.classList.remove('open'); }

  // Een kracht die werkt: naam van de denker, kleur van de kracht en wat ze doet.
  meldKracht(k, kr, tekst, p, wie) {
    leeg(this.meldVak).append(el('p.krachtmeld', { stijl: { '--kl': `var(--sp${this.spelers[p].kleur})` } },
      el('span.avatar', { 'aria-hidden': 'true' }, dier(this.spelers[p].avatar, this.spelers[p].kleur)),
      el('span', {}, el(`span.krachtnaam.k${kr.kl}`, {}, ico(kr.kl), korteNaam(k)), wie === 'Jij' ? '' : el('span.van', {}, `${wie}: `), rijk(tekst))));
    this.meldVak.classList.add('open');
    clearTimeout(this.meldKlok);
  }

  // Groot bericht bij het begin van een ronde.
  toonRonde(ronde, naam, onder, snel) {
    if (snel === Infinity) return;
    const e = el('div.rondebericht', { role: 'status' }, prent(`ronde:${ronde}`), el('b', {}, naam), el('span', {}, onder));
    this.laag.append(e);
    const a = e.animate([{ opacity: 0, transform: 'translate(-50%, 1rem)' }, { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.14 }, { opacity: 1, transform: 'translate(-50%, 0)', offset: 0.82 }, { opacity: 0, transform: 'translate(-50%, -.6rem)' }], { duration: 2400 / snel, easing: 'ease-out' });
    a.finished.catch(() => {}).then(() => e.remove());
  }

  // De omgedraaide kaart bij jouw Navolging of Kritiek. De melding zegt erbij wie wie navolgt of bekritiseert.
  toonToets(k, lukt) {
    leeg(this.blad).append(el(`div.toets${lukt ? '.lukt' : '.mis'}`, {}, el(`div.toets-kaart.t${'CEDNX'[k.trad]}`, {}, el('div.beeld', { 'aria-hidden': 'true' }, portret(k)), el('b', {}, korteNaam(k)), el('span', {}, jaartal(k.maat))), el('span.toets-uit', {}, ico(lukt ? 'ja' : 'nee'), lukt ? 'Gelukt' : 'Niet gelukt')));
    this.blad.hidden = false;
  }

  midden(e) { const v = e.getBoundingClientRect(); return [v.left + v.width / 2, v.top + v.height / 2]; }

  chip(p) { return this.spelerVak.children[p]; }

  ideePlek(p, t) { return p === this.kijker ? this.ideeVak.children[t] : this.chip(p); }

  handPlek(p) { return p === this.kijker ? this.handVak : this.chip(p); }

  // Laat een stuk van a naar b vliegen ([x, y] in pixels), met een boog of recht.
  async vlieg(stuk, a, b, { duur = 520, snelheid = 1, recht = false } = {}) {
    if (snelheid === Infinity || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const e = el('div.vlieger', {}, stuk);
    this.vliegVak.append(e);
    const m = [(a[0] + b[0]) / 2, recht ? (a[1] + b[1]) / 2 : Math.min(a[1], b[1]) - Math.abs(a[0] - b[0]) * 0.12 - 40];
    const anim = e.animate([
      { transform: `translate(${a[0]}px, ${a[1]}px) translate(-50%, -50%) scale(1.1)`, opacity: 1 },
      { transform: `translate(${m[0]}px, ${m[1]}px) translate(-50%, -50%) scale(1.25)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${b[0]}px, ${b[1]}px) translate(-50%, -50%) scale(.8)`, opacity: 1 },
    ], { duration: duur / snelheid, easing: 'cubic-bezier(.4, 0, .3, 1)' });
    await anim.finished.catch(() => {});
    e.remove();
  }
}
export { BOEKKOST, RUIL, IDEETEKEN, kosten, wacht };
