// ============================================================
// Controles die elke partij nakijken, na elke beurt en aan het einde.
//
// test.mjs gebruikt ze op gemengde proefpartijen, meet.mjs op elke partij die gemeten wordt.
// Een fout stopt de meting, met de startwaarde van de partij erbij.
//
//   const c = maakControle();
//   const verslag = speelPartij({ ..., naBeurt: c.naBeurt });
//   c.eind(verslag);
// ============================================================

import { ALL_CARDS, IDEA_TYPES, RIJEN, ROW_TO_SKILL, TURNS_PER_ROUND } from './adapter.mjs';
import { plaatsVan, punten, uitPartij } from './snel.mjs';
import { CATEGORIEEN } from '../metrieken.mjs';

const som = (xs) => xs.reduce((a, x) => a + x, 0);

export function maakControle() {
  let partij = null;
  let beurten = 0;
  let snel;

  const eis = (ok, tekst) => {
    if (!ok) throw new Error(`Controle mislukt: ${tekst} (${partij.n} spelers, startwaarde ${partij.seed}, na beurt ${beurten})`);
  };

  function naBeurt(p) {
    partij = p;
    beurten++;
    const { G, ids } = p;
    const gezien = new Set();
    let kaarten = 0;
    const tel = (lijst) => {
      for (const c of lijst) gezien.add(c.id);
      kaarten += lijst.length;
    };
    tel(G.deck);
    tel(G.openCards);
    eis(G.openCards.length === 3 || G.deck.length === 0, 'de open rij is niet aangevuld');
    eis(G.library.length === 5, 'er liggen geen 5 dobbelstenen');

    for (const id of ids) {
      const q = G.players[id];
      for (const t of IDEA_TYPES) eis(Number.isInteger(q.ideas[t]) && q.ideas[t] >= 0, `${id} heeft ${q.ideas[t]} ideeën van soort ${t}`);
      eis(q.cubesLeft >= 0, `${id} heeft ${q.cubesLeft} blokjes`);
      tel(q.hand);
      let boeken = 0;
      let geciteerd = 0;
      let bewaard = 0;
      for (const rij of RIJEN) {
        const kaartenInRij = q.board[rij];
        eis(kaartenInRij.length <= 5, `${id} heeft ${kaartenInRij.length} kaarten in ${rij}`);
        for (const c of kaartenInRij) {
          eis(c.books >= 0 && c.books <= c.boek_capaciteit, `${c.naam} heeft ${c.books} boeken, er is plaats voor ${c.boek_capaciteit}`);
          eis(c.vaardigheden.includes(ROW_TO_SKILL[rij]), `${c.naam} mag niet in ${rij}`);
          boeken += c.books;
          geciteerd += c.tucked;
          bewaard += c.cached;
        }
        tel(kaartenInRij);
      }
      eis(q.booksOnBoard === boeken, `${id}: de boekenteller staat op ${q.booksOnBoard}, er liggen er ${boeken}`);
      eis(q.tuckedCards === geciteerd, `${id}: de teller van geciteerde kaarten klopt niet`);
      eis(q.cachedIdeas === bewaard, `${id}: de teller van bewaarde ideeën klopt niet`);
    }
    eis(gezien.size === kaarten, 'een kaart komt twee keer voor');
    eis(kaarten <= ALL_CARDS.length, 'er zijn kaarten bijgekomen');
  }

  function eind(verslag) {
    const { G, ids, n } = partij;
    eis(partij.klaar, 'de partij is niet uitgespeeld');
    eis(beurten === 26 * n, `${beurten} beurten`);
    eis(verslag.verloop.length === 4 && verslag.scherm.verloop.length === 4, 'geen 4 rondes in verloop');
    eis(verslag.beurten.length === 26 && verslag.scherm.beurten.length === 26, 'geen 26 tafelrondes in beurten');
    snel = uitPartij(partij, snel);
    ids.forEach((id, s) => {
      const e = verslag.eind[s];
      const q = G.players[id];
      const bord = G.getAllBoardCards(id);
      eis(som(CATEGORIEEN.map((c) => e[c])) === e.totaal, `${id}: de categorieën geven samen niet het totaal`);
      eis(G.calculateScore(id).total === e.totaal, `${id}: calculateScore geeft een ander totaal`);
      eis(punten(snel, plaatsVan(s)) === e.totaal, `${id}: de tweede telling (snel.mjs) geeft een ander totaal`);
      eis(som(bord.map((c) => c.vp)) === e.kaarten, `${id}: gedrukte punten`);
      eis(q.booksOnBoard === e.eieren && q.tuckedCards === e.geciteerd && q.cachedIdeas === e.opgeslagen, `${id}: boeken, geciteerd of bewaard`);
      eis(G.roundGoalScores[id].length === 4 && som(G.roundGoalScores[id]) === e.doelen, `${id}: rondedoelen`);
      eis(verslag.scherm.verloop[3][s] === e.totaal, `${id}: de laatste stand op het scherm is niet het eindtotaal`);
      eis(verslag.verloop[3][s] === e.totaal - e.bonus - e.overig, `${id}: de laatste tafelstand klopt niet`);
      verslag.acties[s].forEach((r, i) => eis(som(r) === TURNS_PER_ROUND[i], `${id}: ${som(r)} beurten in ronde ${i + 1}`));
      eis(som(verslag.rijen[s]) === som(verslag.acties[s].map((r) => r[0])), `${id}: kaarten op het bord en aantal keer aanstellen`);
    });
  }

  return { naBeurt, eind };
}
