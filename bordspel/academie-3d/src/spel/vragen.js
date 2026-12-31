// Zet een keuze van de motor om in een vraag die de interface kan stellen.
//
// Resultaat: { kop, uitleg, bron, doelen, knoppen, door }
//   kop       korte opdracht
//   uitleg    een zin extra, of leeg
//   bron      [speler, rij, plaats] van de denker die de vraag stelt, of null
//   doelen    wat je op het bord, in de hand of in de Bibliotheek kan aanklikken; `i` is het optienummer
//   knoppen   keuzes die nergens op tafel liggen (niet ruilen, opnieuw gooien, ...)
//   door      enkel als een speler buiten de eigen beurt een idee pakt: { p, c, wat, waarom }. Dat is de speler die aan
//             de beurt is, de kaart die het veroorzaakt en twee zinnen daarover.
// In teksten staan tekens tussen accolades ({W}, {boek}, {r0}) voor pictogrammen. Zie data/tekst.js.
import { BOEKKOST, MAX_RIJ, OPBRENGST, RUIL, betaalbaar, boekenOp, tekort } from '../engine/motor.js';
import { IDEENAAM, IDEETEKEN, RIJNAAM, aanleiding, jaartal } from '../data/tekst.js';
import { korteNaam } from '../data/namen.js';

export const PLAATS = ['eerste', 'tweede', 'derde', 'vierde', 'vijfde'];
const veel = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
const lijst = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} en ${a.at(-1)}`);

// Wat levert deze rijactie nu op?
export function rijTekst(len, r) {
  const n = OPBRENGST[r][len];
  const wat = r === 0 ? `pak ${veel(n, 'idee', 'ideeën')} uit de Bibliotheek`
    : r === 1 ? `leg ${veel(n, 'boek', 'boeken')} op je denkers` : `trek ${veel(n, 'kaart', 'kaarten')}`;
  const ruil = !RUIL[len] ? '' : r === 0 ? '. Je mag 1 kaart ruilen voor 1 extra idee' : r === 1 ? '. Je mag 1 idee ruilen voor 1 extra boek' : '. Je mag 1 boek ruilen voor 1 extra kaart';
  return `${wat}${ruil}`;
}

// Ligt er een denker op het bord waar nog een boek bij kan?
export const plaatsVoorBoek = (R, q) => q.rijen.some((rij) => rij.some((x) => x.e < R.kaarten[x.c].cap));

// Waarom kan deze kaart nu niet aangesteld worden? Leeg als het wel kan.
export function waaromNiet(R, q, c) {
  const k = R.kaarten[c];
  const open = k.rijen.filter((r) => q.rijen[r].length < MAX_RIJ);
  if (!open.length) return `De ${k.rijen.length === 1 ? 'rij' : 'rijen'} ${lijst(k.rijen.map((r) => RIJNAAM[r]))} ${k.rijen.length === 1 ? 'is' : 'zijn'} vol.`;
  const redenen = [];
  if (!betaalbaar(k, q.idee)) {
    if (k.of) redenen.push(`Je hebt 1 van deze ideeën nodig: ${k.kost.map((n, i) => (n ? `{${IDEETEKEN[i]}}` : '')).filter(Boolean).join(' of ')}`);
    else {
      const mis = k.kost.map((n, i) => Math.max(0, n - q.idee[i]));
      const los = mis.flatMap((n, i) => Array.from({ length: n }, () => `{${IDEETEKEN[i]}}`));
      redenen.push(los.length ? `Je komt ${los.join(' ')} te kort` : `Je komt ${veel(tekort(k, q.idee) || 1, 'idee', 'ideeën')} te kort`);
    }
  }
  const nodig = Math.min(...open.map((r) => BOEKKOST[q.rijen[r].length]));
  const heb = boekenOp(q);
  if (heb < nodig) redenen.push(`Voor de volgende plaats betaal je ${nodig} {boek} en je hebt er ${heb}`);
  return redenen.length ? `${redenen.join('. ')}.` : '';
}

// De regel onderaan bij de startkeuze. De speler houdt samen 5 kaarten en ideeën, en 1 levenswerk. De kop telt mee, de
// uitleg zegt wat hij nu houdt. werk: is er al een levenswerk gekozen? klaar: het spel kan beginnen.
export function startregel(kaarten, ideeen, werk) {
  const n = kaarten + ideeen; const ook = werk ? '' : ' Kies ook een levenswerk.';
  const houdt = `Je houdt ${[kaarten && veel(kaarten, 'kaart', 'kaarten'), ideeen && veel(ideeen, 'idee', 'ideeën')].filter(Boolean).join(' en ')}.`;
  if (n > 5) return { kop: `${n - 5} te veel.`, uitleg: `${houdt} Leg er nog ${n - 5} weg.`, klaar: false };
  if (n < 5) return { kop: `Nog ${5 - n} kiezen.`, uitleg: `${n ? houdt : 'Tik op de kaarten en ideeën die je wil houden.'}${ook}`, klaar: false };
  return { kop: werk ? 'Klaar.' : 'Kies nog een levenswerk.', uitleg: `${houdt}${kaarten ? '' : ' Zonder kaarten kan je nog geen denker aanstellen.'}`, klaar: werk };
}

// Kan je dit kiezen terwijl je naar het bord van een ander kijkt? Stenen, open kaarten en de stapel liggen naast elk bord, en
// een idee buiten je beurt kies je in een kader. v: het resultaat van beschrijf().
export const overalTeKiezen = (v) => !!v.door || v.doelen.some((x) => ['open', 'stapel', 'steen'].includes(x.w));

// Ronde 1 van het leerspel: enkel keuze i blijft over.
export const enkelKeuze = (v, i) => ({ ...v, doelen: v.doelen.filter((x) => x.i === i), knoppen: v.knoppen.filter((x) => x.i === i).map((x) => ({ ...x, hoofd: true })) });

export function beschrijf(R, z, d) {
  const q = z.sp[d.p];
  const kaart = (c) => korteNaam(R.kaarten[c]);
  const op = (r, i) => kaart(q.rijen[r][i].c);
  const V = { kop: '', uitleg: '', bron: null, doelen: [], knoppen: [], door: null };
  const bron = d.bij || (d.r !== undefined && !['betaal'].includes(d.k) ? [d.p, d.r, d.i] : null);
  if (bron && z.sp[bron[0]].rijen[bron[1]] && z.sp[bron[0]].rijen[bron[1]][bron[2]]) V.bron = bron;
  const doel = (w, i, x, tekst) => V.doelen.push({ w, i, tekst, ...x });
  const knop = (tekst, i, hoofd = false) => V.knoppen.push({ tekst, i, hoofd });
  const opPlek = (maakTekst) => d.opt.forEach((o, i) => { if (o !== -1) doel('plek', i, { r: o[0], p: o[1] }, maakTekst(o)); });
  const uitHand = (maakTekst) => d.opt.forEach((c, i) => { if (c !== -1) doel('hand', i, { c }, maakTekst(c)); });
  const ideeen = (maakTekst) => d.opt.forEach((t, i) => { if (t !== -1) doel('idee', i, { t }, maakTekst(t)); });
  const niet = (tekst) => { const i = d.opt.indexOf(-1); if (i >= 0) knop(tekst, i); };
  const nog = d.n > 1 ? ` Je mag er nog ${d.n} kiezen.` : '';

  switch (d.k) {
    case 'hoofd':
      V.kop = 'Kies je actie';
      V.uitleg = d.opt.some((o) => o.a === 'A') ? 'Stel een denker aan uit je hand, of kies {r0}, {r1} of {r2}.' : 'Je kan nu geen denker aanstellen. Kies {r0}, {r1} of {r2}.';
      d.opt.forEach((o, i) => {
        if (o.a === 'R') doel('rij', i, { r: o.r, letop: o.r === 1 && !plaatsVoorBoek(R, q) ? 'Er is nergens plaats voor een {boek}' : null }, `${RIJNAAM[o.r]}: ${rijTekst(q.rijen[o.r].length, o.r)}`);
        else aanstellen(o, i);
      });
      break;
    case 'extra':
      V.kop = 'Stel nog een denker aan';
      V.uitleg = 'Je betaalt de gewone kosten. Kies een kaart uit je hand.';
      d.opt.forEach((o, i) => { if (o.a === 'A') aanstellen(o, i); else knop('Geen denker aanstellen', i); });
      break;
    case 'betaal':
      V.kop = `Betaal voor ${kaart(d.c)}`;
      // De regel eronder zegt wat er nog ontbreekt en verandert met elk idee dat de speler aantikt: zie betaling.js.
      d.opt.forEach((x, i) => doel('betaling', i, { x }, `Betaal ${lijst(x.map((n, t) => (n ? `${n} {${IDEETEKEN[t]}}` : '')).filter(Boolean))}`));
      break;
    case 'boekkost':
      V.kop = d.n > 1 ? `Haal ${d.n} boeken weg` : 'Haal 1 boek weg';
      V.uitleg = 'Dat is de prijs voor deze plaats in de rij. Kies van welke denker.';
      opPlek(([r, i]) => `Haal 1 {boek} weg bij ${op(r, i)}`);
      break;
    case 'steen': {
      const kan = d.opt.some((o) => o.z !== undefined);
      V.kop = kan ? 'Pak een idee uit de Bibliotheek' : 'Er ligt geen passend idee';
      V.uitleg = d.opt.some((o) => o.her) ? (z.bib.length === 1 ? 'Er ligt nog maar 1 steen. Je mag eerst alle stenen opnieuw gooien.' : 'Alle stenen tonen hetzelfde. Je mag ze eerst opnieuw gooien.') : nog.trim();
      d.opt.forEach((o, i) => {
        if (o.z !== undefined) doel('steen', i, { z: o.z, t: o.t }, `Pak 1 {${IDEETEKEN[o.t]}}${o.z === 5 ? ' met het Wilde Idee' : ''}`);
        else knop(o.her ? 'Alle stenen opnieuw gooien' : 'Geen idee pakken', i, !kan && !!o.her);
      });
      if (V.bron && d.p !== z.aan) V.door = door(z.sp[V.bron[0]].rijen[V.bron[1]][V.bron[2]].c);
      break;
    }
    case 'alleOfHer':
      V.kop = z.bib.length === 1 ? 'Er ligt nog maar 1 steen' : 'Alle stenen tonen hetzelfde';
      V.uitleg = 'Je mag eerst alle stenen opnieuw gooien.';
      d.opt.forEach((o, i) => knop(o ? 'Alle stenen opnieuw gooien' : d.kan ? `Pak ${veel(d.kan, 'idee', 'ideeën')}` : 'Geen idee pakken', i, !o && !!d.kan));
      break;
    case 'bewaren':
      V.kop = `Bewaar je {${IDEETEKEN[d.soort]}} op ${op(d.r, d.i)}?`;
      V.uitleg = 'Een bewaard idee is 1 punt waard op het einde. Je kan er niet meer mee betalen.';
      d.opt.forEach((o, i) => knop(o ? 'Bewaren voor 1 punt' : 'Zelf houden', i, !!o));
      break;
    case 'leg':
      V.kop = d.n > 1 ? `Leg een boek (nog ${d.n})` : 'Leg een boek';
      V.uitleg = 'Elk boek is 1 punt waard op het einde.';
      opPlek(([r, i]) => { const x = q.rijen[r][i]; return `Leg 1 {boek} op ${op(r, i)} (${x.e + 1} van ${R.kaarten[x.c].cap})`; });
      break;
    case 'trek':
      V.kop = d.n > 1 ? `Trek een kaart (nog ${d.n})` : 'Trek een kaart';
      V.uitleg = d.taak && d.taak.t === 'verdeel' ? 'Deze kaarten verdeel je straks onder alle spelers.' : 'Neem een open kaart of de bovenste van de stapel.';
      d.opt.forEach((o, i) => (o === 3 ? doel('stapel', i, {}, 'Trek de bovenste kaart van de stapel') : doel('open', i, { o }, `Neem ${R.kaarten[z.open[o]].naam}`)));
      break;
    case 'ruilKaart':
      V.kop = 'Ruil je een kaart voor een extra idee?';
      V.uitleg = 'Kies een kaart uit je hand om af te leggen.';
      uitHand((c) => `Leg ${kaart(c)} af voor 1 extra idee`);
      niet('Niet ruilen');
      break;
    case 'ruilIdee':
      V.kop = 'Ruil je een idee voor een extra boek?';
      V.uitleg = 'Kies welk idee je afgeeft.';
      ideeen((t) => `Geef 1 {${IDEETEKEN[t]}} af`);
      niet('Niet ruilen');
      break;
    case 'ruilBoek':
      V.kop = 'Ruil je een boek voor een extra kaart?';
      V.uitleg = 'Kies bij welke denker je een boek weghaalt.';
      opPlek(([r, i]) => `Haal 1 {boek} weg bij ${op(r, i)}`);
      niet('Niet ruilen');
      break;
    case 'soort':
      V.kop = d.n > 1 ? `Kies een idee (nog ${d.n})` : 'Kies een idee';
      V.uitleg = 'Je krijgt het uit de voorraad.';
      ideeen((t) => `Neem 1 {${IDEETEKEN[t]}}`);
      break;
    case 'citeer':
      V.kop = 'Kies een kaart om te citeren';
      V.uitleg = `Schuif een kaart uit je hand onder ${op(d.r, d.i)}. Een geciteerde kaart is 1 punt waard.`;
      uitHand((c) => `Kies ${kaart(c)}`); // wie van de twee citeert, zegt het bericht: zie verhaal.js
      niet('Niet citeren');
      break;
    case 'kostBoek':
      V.kop = 'Haal je een boek weg?';
      V.uitleg = 'Kies bij welke denker, dan werkt de rest van de kracht.';
      opPlek(([r, i]) => `Haal 1 {boek} weg bij ${op(r, i)}`);
      niet('Kracht niet gebruiken');
      break;
    case 'kostIdee':
      V.kop = 'Geef je een idee af?';
      V.uitleg = 'Doe je dat, dan werkt de rest van de kracht.';
      ideeen((t) => `Geef 1 {${IDEETEKEN[t]}} af`);
      niet('Kracht niet gebruiken');
      break;
    case 'verplaats':
      V.kop = `Verhuist ${op(d.r, d.i)} naar een andere rij?`;
      V.uitleg = 'Boeken, bewaarde ideeën en citaten verhuizen mee.';
      d.opt.forEach((r, i) => { if (r !== -1) doel('vrij', i, { r, p: q.rijen[r].length }, `Verhuis naar ${RIJNAAM[r]}`); });
      niet('Laten staan');
      break;
    case 'herhaal': {
      // Wie enkel achteraan in de rij mag verhuizen, levert hier niets op. Zeg dat vooraf.
      const vast = d.opt.filter((o) => o !== -1 && o !== q.rijen[d.r].length - 1 && R.kaarten[q.rijen[d.r][o].c].kracht.op[0].o === 'verplaats').map((o) => op(d.r, o));
      V.kop = 'Welke kracht herhaal je?';
      V.uitleg = `Kies een denker met een bruine kracht in deze rij.${vast.length ? ` ${lijst(vast)} ${vast.length > 1 ? 'liggen niet achteraan en kunnen' : 'ligt niet achteraan en kan'} nu niet verhuizen.` : ''}`;
      d.opt.forEach((o, i) => { if (o !== -1) doel('plek', i, { r: d.r, p: o }, `Herhaal de kracht van ${op(d.r, o)}`); });
      niet('Niets herhalen');
      break;
    }
    case 'blauw':
      V.kop = 'Welke kracht werkt eerst?';
      V.uitleg = 'De ronde is voorbij. Kies de volgorde van je groenblauwe krachten.';
      opPlek(([r, i]) => `Eerst ${op(r, i)}`);
      break;
    case 'weg':
      V.kop = 'Leg een kaart af';
      V.uitleg = 'Dat hoort bij een kracht die je deze beurt gebruikte.';
      uitHand((c) => `Leg ${kaart(c)} af`);
      break;
    case 'bonus':
      V.kop = 'Kies een levenswerk';
      V.uitleg = 'Je houdt er 1. Het telt mee op het einde van het spel.';
      d.opt.forEach((b, i) => doel('levenswerk', i, { b }, `Kies ${R.bonussen[b].naam}`));
      break;
    case 'kies1':
      V.kop = 'Kies een kaart';
      V.uitleg = d.taak.baas === d.p ? 'Jij kiest eerst. De kaart die overblijft, is ook voor jou.' : `${z.sp[d.taak.baas].naam} verdeelt kaarten. Neem er 1.`;
      d.opt.forEach((c, i) => doel('kaart', i, { c }, `Neem ${R.kaarten[c].naam}`));
      break;
    case 'begin': {
      const doe = d.op && d.op.doe[0];
      V.kop = doe && doe.o === 'trek' ? 'Wie trekt eerst een kaart?' : 'Wie pakt eerst een idee?';
      V.uitleg = d.op ? `${lijst(d.opt.slice(1).map((p) => z.sp[p].naam))} hebben de minste denkers in ${RIJNAAM[d.op.rij]}.` : 'Elke speler pakt 1 idee uit de Bibliotheek. Jij kiest wie begint.';
      d.opt.forEach((p, i) => { if (p !== -1) doel('speler', i, { speler: p }, p === d.p ? 'Ik begin' : `${z.sp[p].naam} begint`); });
      niet('Kracht niet gebruiken');
      break;
    }
    case 'wil': wil(); break;
    default: throw new Error(`Geen vraag voor ${d.k}`);
  }
  return V;

  // Waarom pakt deze speler nu een idee, terwijl een ander aan de beurt is? Door de kracht van die ander, of door een
  // eigen denker die op die ander reageert.
  function door(c) {
    const { bij, op: [o] } = R.kaarten[c].kracht; const wie = z.sp[z.aan].naam;
    if (V.bron[0] === d.p) return { p: z.aan, c, wat: `Jouw denker ${kaart(c)} reageert op ${wie}.`, waarom: bij ? `${aanleiding(bij)}, pak jij 1 idee uit de Bibliotheek.` : 'Jij pakt 1 idee uit de Bibliotheek.' };
    return { p: z.aan, c, wat: `${wie} gebruikt de kracht van ${kaart(c)}.`, waarom: `${o.o === 'minste' ? `Wie de minste denkers in {r${o.rij}} heeft,` : 'Elke speler'} pakt 1 idee uit de Bibliotheek.` };
  }

  function aanstellen(o, i) {
    const n = q.rijen[o.r].length;
    const b = BOEKKOST[n];
    doel('vrij', i, { c: o.c, r: o.r, p: n, boeken: b }, `Stel ${kaart(o.c)} aan in ${RIJNAAM[o.r]}, op de ${PLAATS[n]} plaats${b ? ` (kost ${b} {boek})` : ''}`);
  }

  function wil() {
    const o = d.op && d.op.doe ? d.op.doe[0] : null;
    const ja = (tekst) => { d.opt.forEach((x, i) => knop(x ? tekst : 'Kracht niet gebruiken', i, !!x)); };
    const wat = () => (o.o === 'trek' ? '1 {kaart}' : o.o === 'boek' ? '1 {boek}' : o.uit === 'bib' ? '1 idee uit de Bibliotheek' : `1 {${IDEETEKEN[o.t]}}`);
    if (d.soort === 'allen') {
      V.kop = `Geef je elke speler ${wat()}?`;
      V.uitleg = d.op.extra ? 'Jij legt een tweede boek op een andere denker.' : 'Je krijgt er zelf ook een.';
      ja('Kracht gebruiken');
    } else if (d.soort === 'minste') {
      const namen = lijst(d.wie.map((p) => (p === d.p ? 'jij' : z.sp[p].naam)));
      V.kop = `Geef je ${wat()} aan wie de minste denkers in ${RIJNAAM[d.op.rij]} heeft?`;
      V.uitleg = `Dat ${d.wie.length === 1 ? 'is' : 'zijn'} nu ${namen}.`;
      ja('Kracht gebruiken');
    } else if (d.soort === 'verdeel') {
      V.kop = 'Verdeel je kaarten onder alle spelers?';
      V.uitleg = 'Je trekt 1 kaart per speler en nog 1 extra. Iedereen kiest er 1, jij eerst. De laatste is voor jou.';
      ja('Kaarten verdelen');
    } else {
      const k = d.op;
      V.kop = d.soort === 'gooi' ? 'Denk je out of the box?' : k.na !== undefined ? 'Zoek je navolging?' : 'Geef je kritiek?';
      V.uitleg = `${d.soort === 'gooi' ? `Je zoekt een {${IDEETEKEN[k.t]}}` : `De bovenste kaart moet een denker zijn die ${k.na !== undefined ? `na ${jaartal(k.na)}` : `voor ${jaartal(k.voor)}`} geboren is`}. Lukt het, dan levert dat ook een andere speler iets op.`;
      ja('Ja, proberen');
    }
  }
}
