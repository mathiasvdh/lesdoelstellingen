// De raadgever van het leerspel, vanaf ronde 2. Hij weegt elke keuze af zoals de sterkste computerspeler en zegt daarna in gewone
// woorden waarom. Hij gebruikt enkel wat de speler zelf kan zien: de stapel en de hand van Vos zijn voor hem onbekend.
//
// Elke reden is een feit over de stand van nu. Alles wordt hier uitgerekend, zodat een tip nooit iets zegt wat niet klopt. De tips van
// een beurt horen bij elkaar. Raadt hij Lezen aan voor Popper, dan gaat de tip bij de stenen ook over wat Popper vraagt.
import { BOEKKOST, MAX_RIJ, Motor, OPBRENGST, RUIL, STENEN, boekenOp, kloon, telBonus, telDoel, tekort } from '../engine/motor.js';
import { kaartGegevens } from '../bots/schat.js';
import { beurtenOver, kaartInHand } from '../bots/vuist.js';
import { IDEETEKEN, TRADTEKEN } from '../data/tekst.js';
import { gevolg, krachtZinnen, voorTerug } from '../data/krachtzin.js';
import { korteNaam } from '../data/namen.js';
import { UITLEGGERS } from '../data/leerspel.js';
import { maakRaad } from './computer.js';
import { plaatsVoorBoek } from './vragen.js';

const PROEF = 20; // zo vaak speelt hij elke keuze in gedachten uit
// De rode draad: eerst ideeën en kaarten, vanaf ronde 2 Schrijven uitbouwen, in de laatste ronde vooral boeken. Bij keuzes die ongeveer
// even goed zijn, geeft dit de doorslag. In punten, per ronde: [Lezen, Schrijven, Spreken], voor een rij kiezen en voor aanstellen.
const DRAAD = [
  { R: [0.4, 0, 0.4], A: [0, 0, 0] },
  { R: [0.4, 0, 0.4], A: [0, 2.5, 0] },
  { R: [0.2, 0.3, 0.2], A: [0, 0.6, 0] },
  { R: [0, 1, 0], A: [0, 0.3, 0] },
];
const HOUKAART = [1, 2.5, 1, 0]; // kaarten hou je beter voor later: zoveel beter moet ruilen voor een idee zijn, per ronde
// Wat een keuze erbij krijgt omdat ze past bij wat de tip voordien zei, in punten. mist: het idee dat de denker nog mist, dat gaat altijd
// voor. wilde: spaar het Wilde Idee als er een gewone steen ligt. doel en werk: het telt voor de denkrichting van deze ronde of voor een levenswerk.
const PAST = { mist: 99, wilde: -0.5, doel: 3, werk: 1, kan: 0.5, stapel: -1 };
const MEER = ['ideeën', 'boeken', 'kaarten'];
const EEN = ['idee', 'boek', 'kaart'];

const som = (a) => a.reduce((x, y) => x + y, 0);
const teken = (t) => `{${IDEETEKEN[t]}}`;
const lijst = (a, woord = 'en') => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} ${woord} ${a.at(-1)}`);
const veel = (n, r) => `${n} ${n === 1 ? EEN[r] : MEER[r]}`;
const punten = (n) => `${n} ${n === 1 ? 'punt' : 'punten'}`;
// Hoogstens drie zinnen. Een lijst binnen de lijst hoort samen: die komt er helemaal bij of niet.
const drie = (stukken) => stukken.reduce((uit, x) => { const z = [].concat(x).filter((y) => y && !uit.includes(y)); return uit.length + z.length <= 3 ? [...uit, ...z] : uit; }, []);

// Welke ideeën ontbreken er nog voor deze kaart? Per soort hoeveel.
const mist = (k, q) => (k.of && k.kost.some((n, t) => n && q.idee[t]) ? [0, 0, 0, 0, 0] : k.kost.map((n, t) => Math.max(0, n - q.idee[t])));
// Kan deze kracht zelf punten geven?
const geeftPunt = ({ op: [o] }) => ['boek', 'boekElk', 'bewaar', 'jaag', 'gooi', 'citeerHand'].includes(o.o) || ['citeerStapel', 'boek'].includes(o.dan?.[0].o) || o.doe?.[0].o === 'boek';

export class Raad {
  constructor(R) { this.R = R; this.g = kaartGegevens(R, 2); }

  naam(c) { return korteNaam(this.R.kaarten[c]); }

  // --- Kiezen ---
  // De beste optie voor deze stand. Dezelfde stand geeft altijd dezelfde raad.
  kies(s) {
    const d = s.dec; if (d.opt.length < 2) return 0;
    let zaad = s.rng; for (const c of `${s.ronde}${d.k}${d.opt.length}${s.sp[d.p].blok}${s.sp[d.p].idee}`) zaad = Math.imul(zaad ^ c.charCodeAt(0), 16777619);
    const bot = maakRaad(this.R, zaad >>> 0);
    if (['betaal', 'alleOfHer'].includes(d.k)) return bot.vuist.kies(s);
    const past = this.past(s); const w = d.opt.map((o, i) => bot.probeer(s, i, bot.extra(s, i), d.p, PROEF) + past(o));
    return w.reduce((b, v, i) => (v > w[b] ? i : b), 0);
  }

  // Hoeveel krijgt een optie erbij omdat ze past bij de rode draad of bij de vorige tip van deze beurt?
  past(s) {
    const { R } = this; const d = s.dec; const q = s.sp[d.p];
    switch (d.k) {
      case 'hoofd': return (o) => (o.a === 'R' && o.r === 1 && !plaatsVoorBoek(R, q) ? -99 : DRAAD[s.ronde][o.a]?.[o.r] ?? 0);
      case 'ruilKaart': return (o) => (o === -1 ? HOUKAART[s.ronde] : 0);
      case 'soort': case 'steen': { const x = this.doelwit(s); const m = x ? mist(x.k, q) : []; return (o) => (d.k === 'soort' ? (m[o] ? PAST.mist : 0) : (m[o.t] ? PAST.mist : 0) + (o.z === 5 ? PAST.wilde : 0)); }
      case 'leg': return ([r, i]) => { const { doel, werk } = this.telt(s, (y) => { y.rijen[r][i].e++; }); return (doel ? PAST.doel : 0) + (werk ? PAST.werk : 0); };
      case 'trek': return (o) => (o === 3 ? PAST.stapel : (this.voorWerk(s, s.open[o]) ? PAST.werk : 0) + (this.betaalbaar(q, s.open[o]) ? PAST.kan : 0));
      default: return () => 0;
    }
  }

  // De tip bij deze keuze: { i, kop, tekst, soort, over }. soort zegt wie de tip kan uitleggen, over is de denker waarover hij gaat.
  geef(s) {
    const i = this.kies(s); const d = s.dec; const o = d.opt[i];
    // nog: hoeveel beurten de speler na deze nog heeft. Bij de hoofdkeuze telt de motor de beurt van nu nog mee.
    Object.assign(this, { s, p: d.p, q: s.sp[d.p], laatste: s.ronde === 3, nog: this.nogBeurten(s) });
    const { kop, zinnen, soort = null } = this.zeg(d, o, i);
    return { i, kop, tekst: drie(zinnen).join(' '), soort, over: o?.a === 'A' ? o.c : -1 };
  }

  nogBeurten(s) { return beurtenOver(s, s.dec.p) - (s.dec.k === 'hoofd' ? 1 : 0); }

  // De stand na keuze i, en na de keuzes van deze soorten die daar meteen op volgen, telkens volgens de raad. Er speelt nog geen toeval
  // mee: stenen, open kaarten en het bord liggen er al.
  na(i, soorten = []) {
    const c = kloon(this.s); const M = new Motor(this.R, c); M.doe(i);
    while (c.dec && c.dec.p === this.p && soorten.includes(c.dec.k) && !c.dec.bij) M.doe(this.kies(c));
    return c;
  }

  // --- Feiten over de stand ---
  // Hoeveel ideeën pakt de speler ongeveer als hij Lezen kiest?
  perLezen(q) { return OPBRENGST[0][q.rijen[0].length] + q.rijen[0].filter((x) => { const kr = this.R.kaarten[x.c].kracht; return kr?.kl === 'bruin' && ['idee', 'hergooi'].includes(kr.op[0].o); }).length; }

  // De denker in de hand waarvoor de speler best ideeën verzamelt: die levert het meest op en is nog op tijd aan te stellen.
  doelwit(s) {
    const { R } = this; const { p } = s.dec; const q = s.sp[p]; const nog = this.nogBeurten(s); if (nog < 1) return null;
    const perBeurt = this.perLezen(q);
    let beste = null;
    for (const c of q.hand) {
      const k = R.kaarten[c]; if (!k.rijen.some((r) => q.rijen[r].length < MAX_RIJ)) continue;
      const te = tekort(k, q.idee); if (!te || te > perBeurt * nog) continue;
      const w = kaartInHand(R, this.g, s, p, c, nog + 1); if (!beste || w > beste.w) beste = { c, k, te, w };
    }
    return beste && beste.w > -2 ? beste : null;
  }

  // Kan de speler deze denker nu al aanstellen?
  betaalbaar(q, c) { const k = this.R.kaarten[c]; return !tekort(k, q.idee) && k.rijen.some((r) => q.rijen[r].length < MAX_RIJ && BOEKKOST[q.rijen[r].length] <= boekenOp(q)); }

  // De levenswerken waarvoor er nog iets kan bijkomen. Wie het hoogste aantal al heeft, krijgt voor meer geen extra punten.
  werken(s, p) { return s.sp[p].bonus.map((b) => this.R.bonussen[b]).filter((b) => b.per || telBonus(this.R, s, p, b) < b.trap.at(-1)[0]); }
  voorWerk(s, c) { return this.werken(s, s.dec.p).some((b) => b.past?.[c]); }

  // Telt dit mee voor de denkrichting van deze ronde of voor een levenswerk? doe(q) verandert een kopie van de speler.
  telt(s, doe) {
    const { R } = this; const { p } = s.dec; const na = kloon(s); doe(na.sp[p]); const d = R.doelen[s.doelen[s.ronde]];
    return { doel: telDoel(R, na, p, d) > telDoel(R, s, p, d), werk: this.werken(s, p).some((b) => telBonus(R, na, p, b) > telBonus(R, s, p, b)) };
  }

  // Kan deze bruine kracht iets doen als de speler nu rij r kiest? De opbrengst van de rij komt altijd eerst.
  kanIets(op, r, i) {
    const { R, s, q } = this; const rij = q.rijen[r]; const ruimte = (x) => R.kaarten[x.c].cap - x.e;
    const vrij = som(q.rijen.flat().map(ruimte)) - (r === 1 ? OPBRENGST[1][rij.length] : 0);
    switch (op.o) {
      case 'boek': return vrij > 0 && (op.op !== 'hier' || ruimte(rij[i]) > 0);
      case 'gooi': return r === 0 || s.bib.length < STENEN;
      case 'citeerHand': return r === 2 || q.hand.length > 0;
      case 'idee': return op.uit !== 'bib' || op.t === '*' || s.bib.some((z) => z === 5 || [].concat(op.t).includes(z));
      case 'ruilBoek': return r === 1 || q.rijen.flat().some((x) => x.e > 0 && !(op.ander && x === rij[i]));
      case 'ruilIdee': return r === 0 || (op.t === '*' ? som(q.idee) : q.idee[op.t]) > 0;
      case 'verplaats': return i === rij.length - 1 && R.kaarten[rij[i].c].rijen.some((x) => x !== r && q.rijen[x].length < MAX_RIJ);
      case 'minste': return q.rijen[op.rij].length <= s.sp[1 - this.p].rijen[op.rij].length && (op.doe[0].o !== 'boek' || vrij > 0);
      case 'herhaal': return rij.some((x, j) => { const kr = R.kaarten[x.c].kracht; return j !== i && kr?.kl === 'bruin' && kr.op[0].o !== 'herhaal'; });
      default: return true;
    }
  }

  // --- Zinnen over de stand ---
  // Over de denkrichting van deze ronde.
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

  // Wat er nog ontbreekt om deze denker te betalen.
  nodig({ c, k }) {
    const { q } = this; const naam = this.naam(c); const m = mist(k, q);
    if (k.of) return `Voor ${naam} heb je ${lijst(m.flatMap((n, t) => (n ? [teken(t)] : [])), 'of')} nodig.`;
    const wild = Math.max(0, k.wild - (som(q.idee) - som(k.kost.map((n, t) => Math.min(n, q.idee[t])))));
    return `Voor ${naam} mis je nog ${lijst([...m.flatMap((n, t) => (n ? [n > 1 ? `${n} ${teken(t)}` : teken(t)] : [])), ...(wild ? [`${veel(wild, 0)} naar keuze`] : [])])}.`;
  }

  // De bruine krachten die meewerken als de speler deze rij kiest. In de laatste ronde gaat het om wie nog punten kan geven.
  krachten(r) {
    const bruin = this.q.rijen[r].map((x) => this.R.kaarten[x.c]).filter((k, i) => k.kracht?.kl === 'bruin' && this.kanIets(k.kracht.op[0], r, i));
    const punt = bruin.filter((k) => geeftPunt(k.kracht)).map(korteNaam); const n = bruin.map(korteNaam);
    if (this.laatste && punt.length) return `Met ${lijst(punt)} kan je dan nog punten halen.`;
    if (!n.length || !this.nog) return '';
    return n.length > 2 ? `Ook de krachten van ${n.length} denkers in die rij werken dan.` : n.length > 1 ? `Ook de krachten van ${n[0]} en ${n[1]} werken dan.` : `Ook de kracht van ${n[0]} werkt dan.`;
  }

  // De zinnen over de kracht van een denker, als de speler er nog iets aan heeft. hand: hij krijgt de kaart pas.
  kracht(c, r = null, hand = false) {
    const { kracht } = this.R.kaarten[c]; if (!kracht) return [];
    // Een kaart in de hand kost eerst nog een beurt om aan te stellen.
    const nog = this.nog - (hand ? 1 : 0); const punt = geeftPunt(kracht); const { kl, op: [o] } = kracht;
    const loont = kl === 'geel' ? true : kl === 'wit' ? punt || ['speel', 'bonus'].includes(o.o) || nog >= 1 : !this.laatste ? true : kl === 'blauw' ? punt
      : kl === 'roze' ? this.s.sp[1 - this.p].blok > 0 && (punt || nog >= 1) : nog >= 1 && (punt || nog >= 2);
    return loont ? krachtZinnen(kracht, this.naam(c), { hand, r, laatste: this.laatste }) : [];
  }

  // Wat brengt een denker meer op in rij r? Leeg als er niets verandert, of als het in de laatste ronde geen punten meer geeft.
  meerRij(r) {
    const len = this.q.rijen[r].length; const [voor, na] = [OPBRENGST[r][len], OPBRENGST[r][len + 1]]; if (!this.nog || na === undefined || (this.laatste && r !== 1)) return '';
    if (na > voor) return `{r${r}} levert daarna ${veel(na, r)} op in plaats van ${voor}.`;
    return RUIL[len + 1] ? `Daarna mag je in {r${r}} ook ruilen: ${['1 kaart voor 1 extra idee', '1 idee voor 1 extra boek', '1 boek voor 1 extra kaart'][r]}.` : '';
  }

  // Op het einde: waarom een kaart in de hand of een idee toch nog punten geeft, of dat het niets meer opbrengt.
  opHetEinde(wat) {
    const { R, q } = this; const bord = q.rijen.flat().map((x) => R.kaarten[x.c]); const geel = bord.find((k) => k.kracht?.op[0].wat === (wat === 'kaart' ? 'hand' : 'idee'));
    if (geel) return `Met ${korteNaam(geel)} is ${wat === 'kaart' ? 'elke kaart in je hand' : 'elk idee dat je over hebt'} op het einde 1 punt waard.`;
    if (wat === 'kaart' && q.bonus.some((b) => R.bonussen[b].hand)) return 'Kaarten in je hand tellen mee voor je levenswerk.';
    const nut = bord.find((k) => k.kracht?.kl === 'bruin' && (wat === 'kaart' ? k.kracht.op[0].o === 'citeerHand' : k.kracht.op[0].dan?.[0].o === 'citeerStapel'));
    if (nut) return `Met ${korteNaam(nut)} kan je er misschien nog punten mee halen.`;
    return this.nog ? ['Er is geen tijd meer om die denker aan te stellen.', 'Welke kaart je neemt, maakt dus weinig uit.'] : ['Dit is je laatste beurt.', `Een extra ${wat} geeft geen punten meer.`];
  }

  // Waarom deze kaart nemen?
  waaromKaart(c) {
    const { q } = this; const k = this.R.kaarten[c]; const uit = [];
    if (!this.nog || (this.laatste && !this.betaalbaar(q, c) && tekort(k, q.idee) > this.perLezen(q) * (this.nog - 1))) return [this.opHetEinde('kaart')];
    if (this.voorWerk(this.s, c)) uit.push('Die denker telt mee voor je levenswerk.');
    if (this.betaalbaar(q, c)) uit.push('Je kan die denker nu al betalen.');
    if (k.vp >= 6) uit.push(`Die denker is ${k.vp} punten waard.`);
    const kracht = this.kracht(c, k.rijen.length === 1 ? k.rijen[0] : null, true); if (kracht.length) uit.push(kracht);
    return uit.length ? uit : [`Die denker is ${punten(k.vp)} waard.`];
  }

  // Waarom net dit idee?
  waaromIdee(t) {
    if (!this.nog) return this.opHetEinde('idee');
    const { q, s, R } = this; const na = q.idee.slice(); na[t]++; const x = this.doelwit(s);
    if (x) {
      const naam = this.naam(x.c); const m = mist(x.k, q); const ander = m.findIndex(Boolean); const kan = !tekort(x.k, na);
      if (m[t] || ander < 0) return kan ? `Daarmee kan je ${naam} betalen.` : m[t] ? `Dat idee heb je nodig voor ${naam}.` : `Dat brengt je dichter bij ${naam}.`;
      const samen = `Twee andere ideeën tellen samen als ${teken(ander)}`; const ligt = s.bib.some((z) => z === ander || z === 5); // soms mag de kracht het niet pakken
      return kan ? [`Daarmee kan je ${naam} betalen.`, `${samen}.`] : [`Voor ${naam} mis je ${teken(ander)}${s.dec.k !== 'steen' ? '' : ligt ? ', maar dat mag je nu niet pakken' : ', en dat ligt er nu niet'}.`, `${samen}.`];
    }
    const past = q.hand.map((c) => R.kaarten[c]).filter((k) => k.rijen.some((r) => q.rijen[r].length < MAX_RIJ));
    if (!q.hand.length) return ['Je hebt geen kaarten in je hand.', q.idee[t] ? 'Elk idee is nu goed.' : 'Met verschillende ideeën kan je straks de meeste denkers betalen.'];
    if (past.length && past.every((k) => !tekort(k, q.idee))) return [past.length === 1 ? 'De denker in je hand kan je al betalen.' : 'Elke denker in je hand kan je al betalen.', 'Een extra idee komt van pas voor een volgende.'];
    return q.idee[t] ? 'Twee ideeën samen tellen altijd als 1 idee dat je mist.' : 'Dat idee heb je nog niet, en met verschillende ideeën kan je de meeste denkers betalen.';
  }

  // --- De tip zelf ---
  zeg(d, o, i) {
    const { q, R, s, nog } = this; const op = ([r, j]) => this.naam(q.rijen[r][j].c); const niet = o === -1; const meer = q.hand.length > 1;
    switch (d.k) {
      case 'hoofd': return o.a === 'A' ? this.aanstellen(o.c, o.r, i) : [() => this.lezen(), () => this.schrijven(i), () => this.spreken(i)][o.r]();
      case 'extra': return o.a === 'A' ? this.aanstellen(o.c, o.r, i) : { kop: 'Stel nu geen denker aan', zinnen: [nog ? 'Je ideeën hou je beter voor een andere denker.' : 'Dat kost nu meer punten dan het opbrengt.'] };
      case 'steen':
        if (o.t !== undefined) return { kop: `Pak ${teken(o.t)}`, zinnen: [o.z === 5 && nog ? `Met het Wilde Idee kies je zelf, dus neem ${teken(o.t)}.` : '', this.waaromIdee(o.t)] };
        return o.her ? { kop: 'Gooi alle stenen opnieuw', zinnen: [s.bib.length === 1 ? 'Er ligt nog maar 1 steen.' : 'Alle stenen tonen hetzelfde.', 'Na een nieuwe worp heb je meer keuze.'] } : { kop: 'Pak geen idee', zinnen: ['Er ligt niets wat je mag pakken.'] };
      case 'soort': return { kop: `Neem ${teken(o)}`, zinnen: [this.waaromIdee(o)] };
      case 'alleOfHer': return o ? { kop: 'Gooi alle stenen opnieuw', zinnen: [d.kan ? 'Na een nieuwe worp liggen er misschien meer.' : 'Nu ligt er niets wat je mag pakken.'] } : { kop: 'Pak wat er ligt', zinnen: [`Je krijgt meteen ${veel(d.kan, 0)}.`] };
      case 'trek': return o === 3 ? { kop: 'Trek van de stapel', zinnen: [nog ? 'Een onbekende kaart levert je nu gemiddeld meer op dan de open kaarten.' : this.opHetEinde('kaart')] } : { kop: `Neem ${this.naam(s.open[o])}`, zinnen: this.waaromKaart(s.open[o]) };
      case 'kies1': return { kop: `Neem ${this.naam(o)}`, zinnen: this.waaromKaart(o) };
      case 'leg': return { kop: `Leg een boek op ${op(o)}`, zinnen: this.waaromBoek(o) };
      case 'boekkost': return { kop: `Haal een boek weg bij ${op(o)}`, zinnen: ['Zo betaal je de plaats in de rij.', nog ? 'Daar komt weer plaats vrij voor een nieuw boek.' : ''] };
      case 'betaal': return this.betalen(d.c, o);
      case 'ruilKaart': return niet ? { kop: 'Ruil niet', zinnen: [nog ? `Je ${meer ? 'kaarten zijn' : 'kaart is'} nu meer waard dan 1 idee.` : this.opHetEinde('idee')] } : { kop: `Leg ${this.naam(o)} af voor een extra idee`, zinnen: [meer ? 'Die kaart kan je het best missen.' : '', 'Een extra idee is nu meer waard dan die kaart.'] };
      case 'ruilIdee': return niet ? { kop: 'Ruil niet', zinnen: [nog ? 'Je ideeën heb je nog nodig om denkers te betalen.' : this.opHetEinde('idee')] } : { kop: `Geef ${teken(o)} af voor een extra boek`, zinnen: [nog ? `Een boek is 1 punt, en ${teken(o)} kan je het best missen.` : 'Een boek is 1 punt.'] };
      case 'ruilBoek': return niet ? { kop: 'Ruil niet', zinnen: [nog ? 'Een boek is 1 punt, en dat is nu meer waard dan een extra kaart.' : 'Een boek is 1 punt.'] } : { kop: `Haal een boek weg bij ${op(o)}`, zinnen: [nog ? 'Een extra kaart is nu meer waard dan 1 boek.' : this.opHetEinde('kaart')] };
      case 'bewaren': return o ? { kop: 'Bewaar het idee', zinnen: ['Een bewaard idee is 1 punt.', nog ? 'Je hebt het nu niet nodig om te betalen.' : ''] } : { kop: 'Hou het idee zelf', zinnen: ['Je kan het nog gebruiken om een denker te betalen.'] };
      case 'citeer': return niet ? { kop: 'Citeer niet', zinnen: [nog ? `Je ${meer ? 'kaarten' : 'kaart'} heb je nog nodig.` : this.opHetEinde('kaart')] } : { kop: `Schuif ${this.naam(o)} onder ${op([d.r, d.i])}`, zinnen: ['Een geciteerde kaart is 1 punt.', !nog ? '' : meer ? 'Deze kaart kan je het best missen.' : 'Dat is nu meer waard dan die kaart in je hand.'] };
      case 'kostBoek': return niet ? { kop: 'Gebruik de kracht niet', zinnen: ['Een boek is 1 punt, en dat hou je nu beter.'] } : { kop: `Haal een boek weg bij ${op(o)}`, zinnen: [voorTerug(d.op.dan, op([d.r, d.i])), 'Dat is nu meer waard dan 1 boek.'] };
      case 'kostIdee': return niet ? { kop: 'Gebruik de kracht niet', zinnen: [nog ? 'Je ideeën heb je nog nodig.' : 'Dat levert nu geen punten meer op.'] } : { kop: `Geef ${teken(o)} af`, zinnen: [d.op.dan[0].o === 'idee' ? 'Je krijgt er een ander idee voor.' : voorTerug(d.op.dan, op([d.r, d.i])), 'Dat idee kan je het best missen.'] };
      case 'verplaats': return niet ? { kop: 'Laat de denker staan', zinnen: ['In deze rij heb je nu het meest aan die denker.'] } : { kop: `Verhuis naar {r${o}}`, zinnen: [this.meerRij(o) || 'Daar heb je nu het meest aan die denker.'] };
      case 'herhaal': { if (niet) return { kop: 'Herhaal niets', zinnen: ['Dat levert nu niets op.'] }; const x = q.rijen[d.r][o].c; const [wat, erbij] = gevolg(R.kaarten[x].kracht.op, { zelf: this.naam(x), extra: true }); return { kop: `Herhaal de kracht van ${this.naam(x)}`, zinnen: [wat ? [`Dan ${wat}.`, erbij] : 'Zo werkt die kracht nog een keer.'] }; }
      case 'weg': return { kop: `Leg ${this.naam(o)} af`, zinnen: ['Die kaart kan je het best missen.'] };
      case 'bonus': { const b = R.bonussen[o]; const n = telBonus(R, s, this.p, b); return { kop: `Kies het levenswerk ${b.naam}`, zinnen: [!n ? 'Dat past het best bij je academie en je kaarten.' : b.hand ? `Je hebt nu ${veel(n, 2)} in je hand.` : n === 1 ? 'Je hebt al 1 denker die ervoor meetelt.' : `Je hebt al ${n} denkers die ervoor meetellen.`, 'Een levenswerk geeft punten op het einde van het spel.'] }; }
      case 'blauw': return { kop: `Eerst ${op(o)}`, zinnen: ['Zo haal je het meest uit je krachten.'] };
      case 'begin':
        if (niet) return { kop: 'Gebruik de kracht niet', zinnen: ['Dat zou Vos nu meer opleveren dan jou.'] };
        return o === this.p ? { kop: 'Begin zelf', zinnen: ['Wie als eerste kiest, heeft de meeste keuze.'] } : { kop: `Laat ${s.sp[o].naam} beginnen`, zinnen: [!d.op && s.bib.length === 1 ? 'Er ligt nog maar 1 steen, dus na Vos worden alle stenen opnieuw gegooid.' : 'Dat levert jou nu het meest op.'] };
      case 'wil':
        if (!o) return { kop: 'Gebruik de kracht niet', zinnen: ['Dat zou Vos nu meer opleveren dan jou.'] };
        return ['allen', 'minste', 'verdeel'].includes(d.soort) ? { kop: 'Gebruik de kracht', zinnen: ['Dat levert jou nu meer op dan Vos.'] } : { kop: 'Probeer het', zinnen: ['Lukt het, dan is dat 1 punt.', 'Lukt het niet, dan verlies je niets.'] };
      default: return { kop: 'Kies wat het lampje toont', zinnen: ['Dat levert nu het meest op.'] };
    }
  }

  aanstellen(c, r, i) {
    const { q, laatste } = this; const k = this.R.kaarten[c]; const naam = this.naam(c); const eerstPunten = laatste || k.vp >= 7;
    const { doel, werk } = this.telt(this.s, (y) => y.rijen[r].push({ c, e: 0, b: 0, g: [], u: 0 }));
    let kracht = this.kracht(c, r);
    // Mag er daarna nog een denker bij, zeg dan welke. Heeft de speler er geen die kan, dan heeft hij nu niets aan die kracht.
    if (k.kracht?.op[0].o === 'speel') {
      const na = this.na(i, ['betaal', 'boekkost']); const x = na.dec?.k === 'extra' && na.dec.p === this.p ? na.dec.opt[this.kies(na)] : null;
      kracht = x?.a === 'A' ? [`Daarna kan je meteen ook ${this.naam(x.c)} aanstellen.`] : [];
    }
    const deel = [k.vp ? `is ${punten(k.vp)} waard` : '', werk ? 'telt mee voor je levenswerk' : ''].filter(Boolean);
    const telt = deel.length ? `${!eerstPunten && kracht.some((z) => z.includes(naam)) ? 'Die denker' : naam} ${deel.join(' en ')}.` : '';
    const rij = this.meerRij(r); const richting = doel ? this.overDoel() : '';
    // Vanaf ronde 2 bouwt de speler Schrijven uit: dan staat eerst wat die rij daarna opbrengt.
    const zinnen = eerstPunten ? [telt, richting, kracht, rij] : r === 1 && q.rijen[1].length ? [rij, kracht, telt, richting] : [kracht, telt, richting, rij];
    return { kop: `Stel ${naam} aan in {r${r}}`, zinnen, soort: `aanstellen${r}` };
  }

  lezen() {
    const { q, R } = this; const n = som(q.idee); const kracht = this.krachten(0);
    if (!this.nog) return { kop: 'Kies {r0}', zinnen: ['Dit is je laatste beurt.', plaatsVoorBoek(R, q) ? '' : 'Op je denkers is geen plaats meer voor een boek.', kracht], soort: 'lezen' };
    const x = this.doelwit(this.s);
    return { kop: 'Kies {r0}', soort: 'lezen', zinnen: [n ? '' : 'Je hebt geen ideeën meer.', x ? this.nodig(x) : n && n < 3 ? `Je hebt nog maar ${veel(n, 0)}.` : '',
      x && this.laatste && x.k.vp > 1 ? `Die denker is ${x.k.vp} punten waard.` : '', kracht, `Je pakt ${veel(OPBRENGST[0][q.rijen[0].length], 0)} uit de Bibliotheek.`, 'Met meer ideeën kan je straks sneller een denker aanstellen.'] };
  }

  spreken(i) {
    const { q, s } = this; const n = q.hand.length; const kracht = this.krachten(2);
    if (!this.nog) return { kop: 'Kies {r2}', zinnen: ['Dit is je laatste beurt.', kracht || this.opHetEinde('kaart')], soort: 'spreken' };
    // Noem een open kaart enkel als de volgende tip die ook aanraadt.
    const c = this.na(i); const o = c.dec?.k === 'trek' && c.dec.p === this.p ? c.dec.opt[this.kies(c)] : 3; const open = o < 3 ? s.open[o] : -1; const kan = s.dec.opt.some((y) => y.a === 'A');
    return { kop: 'Kies {r2}', soort: 'spreken', zinnen: [!n ? 'Je hebt geen kaarten meer in je hand.' : n === 1 ? 'Je hebt nog maar 1 kaart in je hand.' : !kan ? 'De denkers in je hand kan je nu niet aanstellen.' : `Je trekt ${veel(OPBRENGST[2][q.rijen[2].length], 2)}.`,
      open < 0 ? '' : this.voorWerk(s, open) ? `${this.naam(open)} ligt open en telt mee voor je levenswerk.` : this.betaalbaar(q, open) ? `${this.naam(open)} ligt open, en die denker kan je al betalen.` : '', kracht, 'Met meer kaarten heb je meer keuze.'] };
  }

  schrijven(i) {
    const { q, R, s, p, nog } = this; const vrij = som(q.rijen.flat().map((x) => R.kaarten[x.c].cap - x.e)); const n = Math.min(vrij, OPBRENGST[1][q.rijen[1].length]);
    // Noem de denkrichting enkel als de volgende tips er ook boeken voor leggen.
    const c = this.na(i, ['leg']);
    const d = R.doelen[s.doelen[s.ronde]]; const doel = c.ronde === s.ronde && telDoel(R, c, p, d) > telDoel(R, s, p, d);
    const rij = nog ? q.hand.map((y) => R.kaarten[y]).filter((k) => !tekort(k, q.idee)).flatMap((k) => k.rijen).find((r) => q.rijen[r].length < MAX_RIJ && BOEKKOST[q.rijen[r].length] > boekenOp(q)) : undefined;
    return { kop: 'Kies {r1}', soort: 'schrijven', zinnen: [nog ? '' : 'Dit is je laatste beurt.', n === 1 ? 'Je legt 1 boek, en dat is 1 punt.' : `Je legt ${n} boeken, en elk boek is 1 punt.`,
      rij === undefined ? '' : `Je hebt ook boeken nodig om de volgende plaats in {r${rij}} te betalen.`, doel ? this.overDoel() : '', this.krachten(1),
      this.laatste ? 'In de laatste ronde tellen vooral punten.' : 'Met boeken betaal je straks ook verdere plaatsen in een rij.'] };
  }

  waaromBoek([r, j]) {
    const x = this.q.rijen[r][j]; const k = this.R.kaarten[x.c]; const { doel, werk } = this.telt(this.s, (q) => { q.rijen[r][j].e++; }); const over = k.cap - x.e;
    const extra = k.kracht?.op[0].wat === 'boekenHier'; const overal = k.trad === 4 && ['boekenTrad', 'tradBoek'].includes(this.R.doelen[this.s.doelen[this.s.ronde]].tel);
    return [doel ? [this.overDoel(), overal ? 'Een {tX} denker telt bij elke traditie mee.' : ''] : '', werk ? 'Dat telt mee voor je levenswerk.' : '', extra ? `Op ${this.naam(x.c)} is elk boek 1 punt extra waard.` : '',
      doel || werk || extra ? '' : 'Elk boek is 1 punt, waar je het ook legt.', `Hier is nog plaats voor ${veel(over, 1)}.`];
  }

  betalen(c, x) {
    const { q, R } = this; const k = R.kaarten[c]; const over = q.idee.map((n, t) => n - x[t]); let hou = '';
    for (const a of q.hand) {
      const y = R.kaarten[a]; if (a === c || y.of) continue;
      const t = y.kost.findIndex((n, j) => n && over[j]); if (t >= 0) { hou = `Zo hou je nog ${over[t]} ${teken(t)} over voor ${this.naam(a)}.`; break; }
    }
    const mis = k.of ? [] : k.kost.flatMap((n, t) => (x[t] < n ? [teken(t)] : []));
    return { kop: `Betaal met ${lijst(x.flatMap((n, t) => (n ? [`${n} ${teken(t)}`] : [])))}`,
      zinnen: [mis.length ? `Je mist ${lijst(mis)}, dus geef je ${mis.length > 1 ? 'telkens ' : ''}twee andere ideeën in de plaats.` : k.wild ? 'Een idee naar keuze betaal je best met wat je het minst nodig hebt.' : 'Dat is wat de kaart vraagt.', hou] };
  }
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
