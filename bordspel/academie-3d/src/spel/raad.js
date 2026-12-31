// De raadgever van het leerspel, vanaf ronde 2. Hij weegt elke keuze af zoals de sterkste computerspeler en zegt daarna in gewone
// woorden waarom. Hij gebruikt enkel wat de speler zelf kan zien: de stapel en de hand van Vos zijn voor hem onbekend.
//
// Elke reden is een feit over de stand van nu. Alles wordt hier uitgerekend, zodat een tip nooit iets zegt wat niet klopt.
import { BOEKKOST, MAX_RIJ, OPBRENGST, boekenOp, kloon, telBonus, telDoel, tekort } from '../engine/motor.js';
import { kaartGegevens } from '../bots/schat.js';
import { beurtenOver, kaartInHand } from '../bots/vuist.js';
import { IDEETEKEN, TRADTEKEN, krachtTekst } from '../data/tekst.js';
import { korteNaam } from '../data/namen.js';
import { UITLEGGERS } from '../data/leerspel.js';
import { maakRaad } from './computer.js';
import { plaatsVoorBoek } from './vragen.js';

const PROEF = 10; // zo vaak speelt hij elke keuze in gedachten uit
// De rode draad: eerst ideeën en kaarten, vanaf ronde 2 Schrijven uitbouwen, in de laatste ronde vooral boeken. Bij keuzes die ongeveer
// even goed zijn, geeft dit de doorslag. In punten, per ronde: [Lezen, Schrijven, Spreken], voor een rij kiezen en voor aanstellen.
const DRAAD = [
  { R: [0.4, 0, 0.4], A: [0, 0, 0] },
  { R: [0.4, 0, 0.4], A: [0, 2.5, 0] },
  { R: [0.2, 0.3, 0.2], A: [0, 0.6, 0] },
  { R: [0, 1, 0], A: [0, 0.3, 0] },
];
const HOUKAART = [1, 2.5, 1, 0]; // kaarten hou je beter voor later: zoveel beter moet ruilen voor een idee zijn, per ronde
const MEER = ['ideeën', 'boeken', 'kaarten'];
const EEN = ['idee', 'boek', 'kaart'];

const teken = (t) => `{${IDEETEKEN[t]}}`;
const lijst = (a, woord = 'en') => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} ${woord} ${a.at(-1)}`);
const veel = (n, r) => `${n} ${n === 1 ? EEN[r] : MEER[r]}`;

// Wat doet een kracht, na het woordje 'Met Laozi ...'? Begint met het werkwoord. Leeg als het in een zin te ingewikkeld wordt.
// Bij ~ kan 'nu meteen' komen, voor een witte kracht.
export function doet(ops) {
  const een = (op) => {
    const i = op.t === undefined || op.t === '*' ? 'idee' : lijst([].concat(op.t).map(teken), 'of');
    switch (op.o) {
      case 'idee':
        if (op.alle) return `pak je ~alle ${i} uit de Bibliotheek`;
        if (op.uit === 'bib') return op.t === '*' ? 'pak je 1 idee uit de Bibliotheek' : `pak je 1 ${i} uit de Bibliotheek, als het er ligt`;
        return op.t === '*' ? `krijg je ~${op.n > 1 ? `${op.n} ideeën` : '1 idee'} naar keuze` : `krijg je ~${op.n || 1} ${i}`;
      case 'trek': return op.weg ? 'trek je 2 kaarten en leg je er daarna 1 af' : `trek je ~${veel(op.n || 1, 2)}`;
      case 'boek':
        if (op.op === 'hier') return 'leg je 1 boek op die kaart';
        return op.trad === undefined ? `leg je ${veel(op.n || 1, 1)}` : `leg je 1 boek op een {t${TRADTEKEN[op.trad]}} denker`;
      case 'boekElk': return op.rij === undefined ? `leg je ~1 boek op elke {t${TRADTEKEN[op.trad]}} denker` : `leg je ~1 boek op elke denker in {r${op.rij}}`;
      case 'bewaar': return `bewaar je 1 ${i}, en dat is 1 punt`;
      case 'citeerStapel': return `citeer je ${veel(op.n || 1, 2)}`;
      case 'citeerHand': return `citeer je een kaart uit je hand en ${een(op.dan[0])}`;
      case 'jaag': return op.voor === undefined ? 'zoek je navolging, voor 1 punt als het lukt' : 'geef je kritiek, voor 1 punt als het lukt';
      case 'gooi': return `denk je out of the box, voor 1 punt als ${i} valt`;
      case 'ruilBoek': return `mag je 1 boek ruilen: dan ${een(op.dan[0])}`;
      case 'ruilIdee': return op.dan[0].o === 'idee' ? 'mag je 1 idee ruilen voor een ander idee' : `mag je 1 ${i} ruilen: dan ${een(op.dan[0])}`;
      case 'elkBib': return 'pakt elke speler 1 idee uit de Bibliotheek, en kies jij wie begint';
      case 'herhaal': return 'herhaal je de kracht van een andere denker in die rij';
      case 'bonus': return 'krijg je er ~een levenswerk bij';
      case 'verdeel': return 'verdeel je ~kaarten onder alle spelers, en kies jij eerst';
      case 'allen': return op.doe[0].o === 'trek' ? 'trekt elke speler 1 kaart' : op.doe[0].o === 'idee' ? `krijgt elke speler 1 ${teken(op.doe[0].t)}` : `legt elke speler 1 boek op een {t${TRADTEKEN[op.doe[0].trad]}} denker, en jij 2`;
      default: return '';
    }
  };
  if (ops[0].o === 'hergooi') return 'gooi je alle stenen opnieuw en pak je 1 idee';
  if (ops[0].o === 'ververs') return 'krijg je ~nieuwe open kaarten en trek je er 1';
  return een(ops[0]);
}
const gewoon = (v) => v.replaceAll('~', '');

const wanneer = (bij) => {
  if (bij === 'S') return 'als Vos {r1} kiest';
  if (bij === 'P') return 'als Vos {r2} kiest';
  if (bij[0] === 'A') return `als Vos een denker aanstelt in {r${bij[1]}}`;
  if (bij[0] === 'L') return `als Vos ${teken(+bij[1])} pakt met {r0}`;
  return 'als kritiek, navolging of out of the box denken bij Vos lukt';
};

export class Raad {
  constructor(R) { this.R = R; this.g = kaartGegevens(R, 2); }

  naam(c) { return korteNaam(this.R.kaarten[c]); }

  // De beste optie voor deze stand. Dezelfde stand geeft altijd dezelfde raad.
  kies(s) {
    const d = s.dec; if (d.opt.length < 2) return 0;
    let zaad = s.rng; for (const c of `${s.ronde}${d.k}${d.opt.length}${s.sp[d.p].blok}${s.sp[d.p].idee}`) zaad = Math.imul(zaad ^ c.charCodeAt(0), 16777619);
    const bot = maakRaad(this.R, zaad >>> 0);
    if (['betaal', 'alleOfHer'].includes(d.k)) return bot.vuist.kies(s);
    const w = d.opt.map((o, i) => bot.probeer(s, i, bot.extra(s, i), d.p, PROEF) + (d.k === 'hoofd' ? this.draad(s, o) : d.k === 'ruilKaart' && o === -1 ? HOUKAART[s.ronde] : 0));
    return w.reduce((b, v, i) => (v > w[b] ? i : b), 0);
  }

  draad(s, o) {
    if (o.a === 'R' && o.r === 1 && !plaatsVoorBoek(this.R, s.sp[s.dec.p])) return -99;
    return DRAAD[s.ronde][o.a]?.[o.r] ?? 0;
  }

  // De tip bij deze keuze: { i, kop, tekst, soort, over }. soort zegt wie de tip kan uitleggen, over is de denker waarover hij gaat.
  geef(s) {
    const i = this.kies(s); const d = s.dec; const o = d.opt[i];
    this.s = s; this.p = d.p; this.q = s.sp[d.p]; this.T = beurtenOver(s, d.p); this.laatste = s.ronde === 3;
    const { kop, zinnen, soort = null } = this.zeg(d, o, i);
    return { i, kop, tekst: zinnen.filter(Boolean).slice(0, 3).join(' '), soort, over: o?.a === 'A' ? o.c : -1 };
  }

  // --- Feiten over de stand ---
  // De denker in de hand die het meest oplevert en die nog niet betaald kan worden. mist: enkel als er iets ontbreekt.
  doelwit(behalve = -1) {
    let beste = null;
    for (const c of this.q.hand) {
      if (c === behalve) continue;
      const k = this.R.kaarten[c]; if (!k.rijen.some((r) => this.q.rijen[r].length < MAX_RIJ)) continue;
      const te = tekort(k, this.q.idee); if (!te || te + 1 >= this.T) continue;
      const w = kaartInHand(this.R, this.g, this.s, this.p, c, this.T); if (!beste || w > beste.w) beste = { c, k, te, w };
    }
    return beste && beste.w > -2 ? beste : null;
  }

  mist(k) { return k.of ? [] : k.kost.flatMap((n, t) => (n > this.q.idee[t] ? [t] : [])); }

  // De levenswerken waarvoor er nog iets kan bijkomen. Wie het hoogste aantal al heeft, krijgt voor meer geen extra punten.
  werken() { const { R, s, p } = this; return this.q.bonus.map((b) => R.bonussen[b]).filter((b) => b.per || telBonus(R, s, p, b) < b.trap.at(-1)[0]); }

  // Telt dit mee voor de denkrichting van deze ronde of voor een levenswerk? doe(q) verandert een kopie van de speler.
  telt(doe) {
    const { R, s, p } = this; const na = kloon(s); doe(na.sp[p]); const d = R.doelen[s.doelen[s.ronde]];
    return { doel: telDoel(R, na, p, d) > telDoel(R, s, p, d), werk: this.werken().some((b) => telBonus(R, na, p, b) > telBonus(R, s, p, b)) };
  }

  // Een zin over de denkrichting van deze ronde, als die naar boeken of naar denkers kijkt.
  overDoel() {
    const d = this.R.doelen[this.s.doelen[this.s.ronde]]; const nu = 'de denkrichting van deze ronde'; const tr = `{t${TRADTEKEN[d.x]}}`;
    switch (d.tel) {
      case 'rij': return `Denkers in {r${d.x}} tellen voor ${nu}.`;
      case 'totaal': return `Elke denker telt voor ${nu}.`;
      case 'boekenRij': return `Boeken in {r${d.x}} tellen voor ${nu}.`;
      case 'boekenTrad': return `Boeken op ${tr} denkers tellen voor ${nu}.`;
      case 'tradBoek': return `Voor ${nu} tellen ${tr} denkers met een boek.`;
      default: return `Voor ${nu} tellen reeksen van 1 boek in elke rij.`;
    }
  }

  // De bruine krachten in een rij: die werken mee als je de rij kiest. In de laatste ronde gaat het om krachten die punten geven.
  krachten(r) {
    const bruin = this.q.rijen[r].map((x) => this.R.kaarten[x.c]).filter((k) => k.kracht?.kl === 'bruin');
    const punt = bruin.filter((k) => k.kracht.op.some((o) => ['boek', 'bewaar', 'jaag', 'gooi', 'citeerHand'].includes(o.o)) || k.kracht.op[0].dan?.some((o) => o.o === 'citeerStapel'));
    if (this.laatste && punt.length) return `Met ${lijst(punt.map((k) => korteNaam(k)))} kan je dan nog punten halen.`;
    const n = bruin.map((k) => korteNaam(k));
    if (!n.length) return ''; if (n.length > 2) return `Ook de krachten van je ${n.length} denkers in die rij werken dan.`;
    return n.length === 1 ? `Ook de kracht van ${n[0]} werkt dan.` : `Ook de krachten van ${n[0]} en ${n[1]} werken dan.`;
  }

  // Wat de kracht van een denker oplevert als die in rij r staat.
  kracht(c, r = null) {
    const k = this.R.kaarten[c]; if (!k.kracht) return '';
    const { kl, op, bij } = k.kracht; const met = `Met ${this.naam(c)}`;
    if (kl === 'geel') return `${met} krijg je op het einde ${krachtTekst(k.kracht).split('.')[0].replace(/^./, (x) => x.toLowerCase())}.`;
    if (op[0].o === 'speel') return `Daarna mag je meteen nog een denker aanstellen${op[0].rij.length === 1 ? ` in {r${op[0].rij[0]}}` : ''}.`;
    const v = doet(op); if (!v) return '';
    if (kl === 'wit') return `${met} ${v.replace('~', 'nu meteen ')}.`;
    if (kl === 'blauw') return `${met} ${gewoon(v)} op het einde van elke ronde.`;
    if (kl === 'roze') return `${met} ${gewoon(v)} ${wanneer(bij)}.`;
    return `${met} ${gewoon(v)}, telkens als je ${r === null ? 'die rij' : `{r${r}}`} kiest.`;
  }

  // Waarom deze kaart nemen of hebben?
  waaromKaart(c) {
    const k = this.R.kaarten[c]; const uit = [];
    if (this.werken().some((b) => b.past?.[c])) uit.push('Die denker telt mee voor je levenswerk.');
    if (!tekort(k, this.q.idee) && k.rijen.some((r) => this.q.rijen[r].length < MAX_RIJ && BOEKKOST[this.q.rijen[r].length] <= boekenOp(this.q))) uit.push('Je kan die denker nu al betalen.');
    if (k.vp >= 6) uit.push(`Die denker is ${k.vp} punten waard.`);
    if (uit.length < 2) uit.push(this.kracht(c, k.rijen.length === 1 ? k.rijen[0] : null));
    return uit.length ? uit : [`Die denker is ${k.vp} ${k.vp === 1 ? 'punt' : 'punten'} waard.`];
  }

  // Waarom net dit idee?
  waaromIdee(t) {
    const na = this.q.idee.slice(); na[t]++; let beste = null;
    for (const c of this.q.hand) {
      const k = this.R.kaarten[c]; if (!k.rijen.some((r) => this.q.rijen[r].length < MAX_RIJ)) continue;
      const voor = tekort(k, this.q.idee); const te = tekort(k, na); if (!voor || te >= voor) continue;
      const w = kaartInHand(this.R, this.g, this.s, this.p, c, this.T) + (te ? 0 : 5); if (!beste || w > beste.w) beste = { c, te, w };
    }
    if (beste) return beste.te ? `Dat brengt je dichter bij ${this.naam(beste.c)}.` : `Daarmee kan je ${this.naam(beste.c)} betalen.`;
    return this.q.idee[t] ? 'Je kaarten vragen nu niets van wat er ligt. Twee ideeën samen tellen wel als 1 idee dat je mist.' : 'Dat idee heb je nog niet, en zo kan je later meer denkers betalen.';
  }

  // --- De tip zelf ---
  zeg(d, o, i) {
    const { q, R, s } = this; const op = ([r, j]) => this.naam(q.rijen[r][j].c); const niet = o === -1;
    switch (d.k) {
      case 'hoofd': return o.a === 'A' ? this.aanstellen(o.c, o.r) : [() => this.lezen(), () => this.schrijven(), () => this.spreken()][o.r]();
      case 'extra': return o.a === 'A' ? this.aanstellen(o.c, o.r) : { kop: 'Stel nu geen denker aan', zinnen: ['Je ideeën hou je beter voor een andere denker.'] };
      case 'steen':
        if (o.t === undefined) return o.her ? { kop: 'Gooi alle stenen opnieuw', zinnen: ['Dan heb je meer keuze.'] } : { kop: 'Pak geen idee', zinnen: ['Er ligt niets wat past.'] };
        return { kop: `Pak ${teken(o.t)}`, zinnen: [o.z === 5 ? `Met het Wilde Idee kies je zelf, dus neem ${teken(o.t)}.` : '', this.waaromIdee(o.t)] };
      case 'soort': return { kop: `Neem ${teken(o)}`, zinnen: [this.waaromIdee(o)] };
      case 'alleOfHer': return o ? { kop: 'Gooi alle stenen opnieuw', zinnen: ['Dan heb je meer keuze.'] } : { kop: 'Pak wat er ligt', zinnen: ['Opnieuw gooien is hier niet nodig.'] };
      case 'trek': return o === 3 ? { kop: 'Trek van de stapel', zinnen: ['De open kaarten passen nu minder goed bij wat je hebt.'] } : { kop: `Neem ${this.naam(s.open[o])}`, zinnen: this.waaromKaart(s.open[o]) };
      case 'kies1': return { kop: `Neem ${this.naam(o)}`, zinnen: this.waaromKaart(o) };
      case 'leg': return { kop: `Leg een boek op ${op(o)}`, zinnen: this.waaromBoek(o) };
      case 'boekkost': return { kop: `Haal een boek weg bij ${op(o)}`, zinnen: ['Zo betaal je de plaats in de rij.', 'Daar komt weer plaats vrij voor een nieuw boek.'] };
      case 'betaal': return this.betalen(d.c, o);
      case 'ruilKaart': return niet ? { kop: 'Ruil niet', zinnen: ['Je kaarten zijn nu meer waard dan 1 idee.'] } : { kop: `Leg ${this.naam(o)} af voor een extra idee`, zinnen: ['Die kaart kan je het best missen.', 'Een extra idee is nu meer waard.'] };
      case 'ruilIdee': return niet ? { kop: 'Ruil niet', zinnen: ['Je ideeën heb je nog nodig om denkers te betalen.'] } : { kop: `Geef ${teken(o)} af voor een extra boek`, zinnen: [`Een boek is 1 punt, en ${teken(o)} kan je het best missen.`] };
      case 'ruilBoek': return niet ? { kop: 'Ruil niet', zinnen: ['Een boek is 1 punt, en dat is nu meer waard dan een kaart.'] } : { kop: `Haal een boek weg bij ${op(o)}`, zinnen: ['Een extra kaart is nu meer waard dan 1 boek.'] };
      case 'bewaren': return o ? { kop: 'Bewaar het idee', zinnen: ['Een bewaard idee is 1 punt.', this.laatste ? 'Een idee dat je overhoudt, is op het einde niets waard.' : 'Je hebt het nu niet nodig om te betalen.'] } : { kop: 'Hou het idee zelf', zinnen: ['Je kan het nog gebruiken om een denker te betalen.'] };
      case 'citeer': return niet ? { kop: 'Citeer niet', zinnen: ['Je kaarten heb je nog nodig.'] } : { kop: `Kies ${this.naam(o)}`, zinnen: ['Een geciteerde kaart is 1 punt.', 'Deze kaart kan je het best missen.'] };
      case 'kostBoek': return niet ? { kop: 'Gebruik de kracht niet', zinnen: ['Een boek is 1 punt, en dat hou je nu beter.'] } : { kop: `Haal een boek weg bij ${op(o)}`, zinnen: ['Wat je ervoor krijgt, is nu meer waard dan 1 boek.'] };
      case 'kostIdee': return niet ? { kop: 'Gebruik de kracht niet', zinnen: ['Je ideeën heb je nog nodig.'] } : { kop: `Geef ${teken(o)} af`, zinnen: ['Dat idee kan je het best missen.', 'Wat je ervoor krijgt, is nu meer waard.'] };
      case 'verplaats': return niet ? { kop: 'Laat de denker staan', zinnen: ['In deze rij heb je nu het meest aan die denker.'] } : { kop: `Verhuis naar {r${o}}`, zinnen: [`Met een denker meer levert {r${o}} straks meer op.`] };
      case 'herhaal': return niet ? { kop: 'Herhaal niets', zinnen: ['Dat levert nu niets op.'] } : { kop: `Herhaal de kracht van ${op([d.r, o])}`, zinnen: [this.herhaald(q.rijen[d.r][o].c)] };
      case 'weg': return { kop: `Leg ${this.naam(o)} af`, zinnen: ['Die kaart kan je het best missen.'] };
      case 'bonus': { const n = telBonus(R, s, this.p, R.bonussen[o]); return { kop: `Kies ${R.bonussen[o].naam}`, zinnen: [n ? `Daarvan heb je er nu al ${n}.` : 'Dat past het best bij je academie en je kaarten.', 'Je levenswerk geeft punten op het einde van het spel.'] }; }
      case 'blauw': return { kop: `Eerst ${op(o)}`, zinnen: ['Zo haal je het meest uit je krachten.'] };
      case 'begin': return niet ? { kop: 'Gebruik de kracht niet', zinnen: ['Dat zou Vos nu meer opleveren dan jou.'] } : { kop: o === this.p ? 'Begin zelf' : `Laat ${s.sp[o].naam} beginnen`, zinnen: o === this.p ? ['Wie eerst kiest, heeft de meeste keuze.'] : ['Wie laatst kiest, krijgt soms nieuwe stenen.'] };
      case 'wil':
        if (!o) return { kop: 'Gebruik de kracht niet', zinnen: ['Dat zou Vos nu meer opleveren dan jou.'] };
        return ['allen', 'minste', 'verdeel'].includes(d.soort) ? { kop: 'Gebruik de kracht', zinnen: ['Dat levert jou nu meer op dan Vos.'] } : { kop: 'Probeer het', zinnen: ['Lukt het, dan is dat 1 punt.', 'Lukt het niet, dan verlies je niets.'] };
      default: return { kop: 'Kies wat het lampje toont', zinnen: ['Dat levert nu het meest op.'] };
    }
  }

  aanstellen(c, r) {
    const k = this.R.kaarten[c]; const len = this.q.rijen[r].length; const naam = this.naam(c);
    const { doel, werk } = this.telt((q) => q.rijen[r].push({ c, e: 0, b: 0, g: [], u: 0 }));
    const punten = k.vp ? `${naam} is ${k.vp} ${k.vp === 1 ? 'punt' : 'punten'} waard.` : '';
    const telt = [werk ? `${naam} telt mee voor je levenswerk.` : '', doel ? this.overDoel() : ''];
    const rij = OPBRENGST[r][len + 1] > OPBRENGST[r][len] ? `{r${r}} levert daarna ${veel(OPBRENGST[r][len + 1], r)} op.` : '';
    // In de laatste ronde gaat het om punten. Een bruine kracht telt dan enkel als de speler die rij nog enkele keren kan kiezen.
    const nut = k.kracht?.kl === 'bruin' && this.laatste && this.T < 4 ? '' : this.kracht(c, r);
    const zinnen = this.laatste || k.vp >= 7 ? [punten, ...telt, nut, rij] : [nut, ...telt, k.vp >= 5 ? punten : '', rij, punten];
    return { kop: `Stel ${naam} aan in {r${r}}`, zinnen: [...new Set(zinnen.filter(Boolean))], soort: `aanstellen${r}` };
  }

  lezen() {
    const { q } = this; const n = q.idee.reduce((a, b) => a + b); const x = this.doelwit(); const zinnen = [];
    if (!n) zinnen.push('Je hebt geen ideeën meer.');
    if (x) {
      const mis = this.mist(x.k); const naam = this.naam(x.c);
      if (x.k.of) zinnen.push(`Voor ${naam} heb je ${lijst(x.k.kost.flatMap((v, t) => (v ? [teken(t)] : [])), 'of')} nodig.`);
      else if (mis.length) zinnen.push(`Voor ${naam} mis je nog ${lijst(mis.map(teken))}.`);
      else zinnen.push(`Voor ${naam} kom je nog ${veel(x.te, 0)} te kort.`);
    } else if (n && n < 3) zinnen.push(`Je hebt nog maar ${veel(n, 0)}.`);
    zinnen.push(this.krachten(0));
    zinnen.push(this.laatste ? (x ? `Zo kan je ${this.naam(x.c)} nog aanstellen voor het einde.` : '') : x ? 'Er komen nog genoeg beurten om je ideeën te gebruiken.' : 'Met ideeën in voorraad kan je straks sneller een denker aanstellen.');
    if (zinnen.filter(Boolean).length < 2) zinnen.push(`Je pakt ${veel(OPBRENGST[0][q.rijen[0].length], 0)}.`);
    return { kop: 'Kies {r0}', zinnen, soort: 'lezen' };
  }

  spreken() {
    const { q, s } = this; const n = q.hand.length; const zinnen = [];
    const kan = s.dec.opt.some((o) => o.a === 'A');
    zinnen.push(!n ? 'Je hebt geen kaarten meer in je hand.' : n === 1 ? 'Je hebt nog maar 1 kaart in je hand.' : !kan ? 'De denkers in je hand kan je nu niet aanstellen.' : `Je trekt ${veel(OPBRENGST[2][q.rijen[2].length], 2)}.`);
    const open = s.open.filter((c) => c >= 0 && this.werken().some((b) => b.past?.[c]));
    if (open.length) zinnen.push(open.length === 1 ? `${this.naam(open[0])} ligt open en telt mee voor je levenswerk.` : `${lijst(open.map((c) => this.naam(c)))} liggen open en tellen mee voor je levenswerk.`);
    zinnen.push(this.krachten(2), 'Met meer kaarten heb je meer keuze.');
    return { kop: 'Kies {r2}', zinnen, soort: 'spreken' };
  }

  schrijven() {
    const { q, R } = this; let vrij = 0; let doel = false;
    q.rijen.forEach((rij, r) => rij.forEach((x, j) => { if (x.e >= R.kaarten[x.c].cap) return; vrij += R.kaarten[x.c].cap - x.e; doel ||= this.telt((y) => { y.rijen[r][j].e++; }).doel; }));
    const n = Math.min(vrij, OPBRENGST[1][q.rijen[1].length]);
    const nodig = q.hand.map((c) => R.kaarten[c]).filter((k) => !tekort(k, q.idee)).flatMap((k) => k.rijen).find((r) => q.rijen[r].length < MAX_RIJ && BOEKKOST[q.rijen[r].length] > boekenOp(q));
    return { kop: 'Kies {r1}', soort: 'schrijven', zinnen: [n === 1 ? 'Je legt 1 boek, en dat is 1 punt.' : `Je legt ${n} boeken, en elk boek is 1 punt.`,
      nodig === undefined ? '' : `Je hebt ook boeken nodig om de volgende plaats in {r${nodig}} te betalen.`, doel ? this.overDoel() : '', this.krachten(1),
      this.laatste ? 'In de laatste ronde tellen vooral punten.' : 'Boeken heb je straks ook nodig om verdere plaatsen te betalen.'] };
  }

  waaromBoek([r, j]) {
    const x = this.q.rijen[r][j]; const k = this.R.kaarten[x.c]; const { doel, werk } = this.telt((q) => { q.rijen[r][j].e++; }); const over = k.cap - x.e;
    return [doel ? this.overDoel() : '', werk ? 'Dat telt mee voor je levenswerk.' : '', k.kracht?.op[0].wat === 'boekenHier' ? 'Op die kaart is elk boek 1 punt extra waard.' : '',
      doel || werk ? '' : 'Elk boek is 1 punt.', doel && werk ? '' : `Op die kaart ${over === 1 ? 'past nog 1 boek' : `passen nog ${over} boeken`}.`];
  }

  betalen(c, x) {
    const geef = x.flatMap((n, t) => (n ? [`${n} ${teken(t)}`] : [])); const over = this.q.idee.map((n, t) => n - x[t]); let hou = '';
    for (const a of this.q.hand) {
      const k = this.R.kaarten[a]; if (a === c || k.of) continue;
      const t = k.kost.findIndex((n, i) => n && over[i]); if (t >= 0) { hou = `Zo hou je ${teken(t)} over voor ${this.naam(a)}.`; break; }
    }
    return { kop: `Betaal met ${lijst(geef)}`, zinnen: [hou || 'Dat zijn de ideeën die je het best kan missen.'] };
  }

  herhaald(c) { const v = doet(this.R.kaarten[c].kracht.op); return v ? `Dan ${gewoon(v)}.` : 'Zo werkt die kracht nog een keer.'; }
}

// Wie legt deze tip uit? Komt de keuze van een kracht, dan de denker zelf. Bij een nieuwe beurt telkens een andere denker, en tijdens de
// beurt blijft het dezelfde. leer.sprekers onthoudt wie er laatst aan het woord was. behalve: de denker waarover de tip gaat.
export function uitlegger(R, leer, s, soort, behalve = -1) {
  const d = s.dec; const bron = d.bij ?? (d.r !== undefined && d.i !== undefined && d.k !== 'betaal' ? [d.p, d.r, d.i] : null);
  const x = bron && s.sp[bron[0]].rijen[bron[1]]?.[bron[2]]; if (x) return R.kaarten[x.c].id;
  if (!soort && leer.sprekers.length) return leer.sprekers.at(-1);
  const alle = UITLEGGERS[soort ?? 'lezen']; const bij = [behalve, ...s.sp[d.p].hand].map((c) => R.kaarten[c]?.id); // niet iemand die de speler nu in de hand heeft
  const kan = alle.some((y) => !bij.includes(y)) ? alle.filter((y) => !bij.includes(y)) : alle; const id = kan.find((y) => !leer.sprekers.includes(y)) ?? kan.reduce((a, b) => (leer.sprekers.lastIndexOf(b) < leer.sprekers.lastIndexOf(a) ? b : a));
  leer.sprekers = [...leer.sprekers.filter((y) => y !== id), id].slice(-24);
  return id;
}
