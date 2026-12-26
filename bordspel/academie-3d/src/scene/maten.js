// Maten van de wereld. Eén eenheid is ongeveer een halve kaartbreedte. x naar rechts, y omhoog, z naar de speler.
export const STAP = 1.15; // hoogteverschil tussen twee terrassen
export const DIEP = 2.15; // diepte van een terras
export const TUSSEN = 2.42; // afstand tussen twee plaatsen in een rij
export const PLAAT = { b: 2.16, h: 1.42, helling: 0.52 }; // plaquette van een denker
export const HELLING = (36 * Math.PI) / 180; // kijkhoek van de camera boven de horizon
export const LINKS = -8.05; // linkerrand van de terrassen
export const RECHTS = 6.3; // rechterrand van de terrassen
export const plekX = (i) => (i - 2) * TUSSEN;
export const rijY = (r) => (2 - r) * STAP;
export const rijZ = (r) => (r - 1) * DIEP;
// Rechts van de terrassen: de Bibliotheek met haar stenen en de open kaarten.
export const TOREN = { x: 8.55, y: 0, z: -2.75 };
export const BAK = { x: 8.55, y: 0, z: -0.15 };
export const OPEN = { x: 8.62, y: 0, z: 2.92 };
export const KAART = { b: 1.06, h: 1.484 }; // open kaart
export const kaartX = (i) => OPEN.x + (i - 1.5) * 1.12; // 0 = stapel, 1 tot 3 = open kaarten
export const KLEUR = {
  rij: ['#2f7480', '#b8563a', '#7f9a45'],
  rijDonker: ['#235863', '#93402a', '#647b34'],
  rijLicht: ['#a5c9cd', '#e6c0ac', '#ccd6a8'],
  idee: ['#e2a613', '#2f7bd9', '#9145cf', '#159a63', '#f3f4ee'],
  ideeInkt: ['#3b2a00', '#ffffff', '#ffffff', '#ffffff', '#33424d'],
  trad: ['#5f4a9c', '#23689f', '#b3363c', '#2f7a55', '#c26a17'],
  kracht: { bruin: '#8a5a33', wit: '#f7f5ee', roze: '#e8799d', blauw: '#1f8a92', geel: '#efc235' },
  krachtInkt: { bruin: '#ffffff', wit: '#22333b', roze: '#2c1020', blauw: '#ffffff', geel: '#2c2300' },
  speler: ['#d8402f', '#2456b8', '#e0a01b', '#2e8b57', '#8d4bb8'],
  papier: '#fbfaf5',
  inkt: '#17303a',
  kan: '#ffd43b', // wat je kan kiezen, zoals --kan in stijl.css
};
