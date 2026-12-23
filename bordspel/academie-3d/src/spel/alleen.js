// Alleen spelen tegen 1, 2 of 3 computers op een van de drie niveaus.
import { NIVEAUS } from './computer.js';

export const TEGEN = [1, 2, 3];

// De dieren van de computers: vanaf een plaats in de rij, zonder het dier van de speler.
export function tegenstanders(dieren, eigen, aantal, van = 0) {
  const rij = dieren.map((_, i) => dieren[(i + van) % dieren.length]).filter(([k]) => k !== eigen);
  return rij.slice(0, aantal);
}

// De spelers rond de tafel: jij eerst, dan de computers. De motor loot wie begint.
export function tafelAlleen({ naam, avatar, tegen, niveau }, dieren, van = 0) {
  return [
    { naam: naam || 'Speler', soort: 'mens', avatar, kleur: 0 },
    ...tegenstanders(dieren, avatar, tegen, van).map(([k, n], i) => ({ naam: n === naam ? `${n} 2` : n, soort: 'computer', niveau, avatar: k, kleur: i + 1 })),
  ];
}

// Is dit een spel voor een speler alleen? Geeft { tegen, niveau } of null.
export function isAlleen(spelers) {
  const computers = spelers.filter((x) => x.soort === 'computer');
  if (computers.length !== spelers.length - 1 || !TEGEN.includes(computers.length)) return null;
  if (!spelers.some((x) => x.soort === 'mens') || computers.some((x) => x.over || x.niveau !== computers[0].niveau)) return null;
  return { tegen: computers.length, niveau: computers[0].niveau };
}

// Hoe ging het al? Per niveau en aantal tegenstanders: gespeeld, gewonnen en beste score.
const sleutel = ({ tegen, niveau }) => `${niveau}-${tegen}`;
export const standVan = (standen, keuze) => standen[sleutel(keuze)] || { gespeeld: 0, gewonnen: 0, beste: 0 };
export function telUitslag(standen, keuze, { gewonnen, punten }) {
  const s = standVan(standen, keuze);
  return { ...standen, [sleutel(keuze)]: { gespeeld: s.gespeeld + 1, gewonnen: s.gewonnen + (gewonnen ? 1 : 0), beste: Math.max(s.beste, punten) } };
}

export function eindzin(keuze, { gewonnen, punten }, vorige) {
  const i = NIVEAUS.findIndex((x) => x.k === keuze.niveau);
  const delen = [`Niveau ${NIVEAUS[i].naam}, tegen ${keuze.tegen} ${keuze.tegen === 1 ? 'computer' : 'computers'}.`];
  if (vorige.gespeeld && punten > vorige.beste) delen.push(`Je beste score tot nu, eerst was dat ${vorige.beste}.`);
  if (gewonnen && NIVEAUS[i + 1]) delen.push(`Volgende stap: ${NIVEAUS[i + 1].naam}.`);
  return delen.join(' ');
}
