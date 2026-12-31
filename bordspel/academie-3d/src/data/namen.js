// Korte naam voor kleine plaatsen (plaquette, hand, logboek). Standaard: het laatste woord van de naam.
const KORT = {
  'Thales van Milete': 'Thales', 'Diogenes van Sinope': 'Diogenes', 'Marcus Aurelius': 'Marcus Aurelius', 'Averroes (Ibn Rushd)': 'Averroes', 'Avicenna (Ibn Sina)': 'Avicenna',
  'Anselmus van Canterbury': 'Anselmus', 'Thomas van Aquino': 'Thomas van Aquino', 'Willem van Ockham': 'Ockham', 'Thomas More': 'Thomas More', 'Simone de Beauvoir': 'De Beauvoir',
  'Willard Van Orman Quine': 'Quine', 'Hildegard van Bingen': 'Hildegard', 'Christine de Pizan': 'Christine de Pizan', 'Nicolaas van Cusa': 'Cusanus', 'Wang Yangming': 'Wang Yangming',
  'Zhu Xi': 'Zhu Xi', 'Ibn Khaldun': 'Ibn Khaldun', 'bell hooks': 'bell hooks', 'Pico della Mirandola': 'Pico', 'Giovanni Pico della Mirandola': 'Pico', 'Giordano Bruno': 'Bruno',
  'Mary Wollstonecraft': 'Wollstonecraft', 'Olympe de Gouges': 'De Gouges', 'Harriet Taylor Mill': 'Taylor Mill', 'John Stuart Mill': 'J.S. Mill', 'Edith Stein': 'Edith Stein', 'Simone Weil': 'Simone Weil',
  'Ferdinand de Saussure': 'De Saussure', 'Al-Kindi': 'Al-Kindi', 'Al-Farabi': 'Al-Farabi', 'Al-Ghazali': 'Al-Ghazali', 'Zeno van Citium': 'Zeno', 'Petrus Abaelardus': 'Abaelardus', 'Michel de Montaigne': 'Montaigne',
  'Nicolas de Condorcet': 'Condorcet', 'Francis Bacon': 'Francis Bacon', 'Roger Bacon': 'Roger Bacon', 'Adam Smith': 'Adam Smith', 'William James': 'William James', 'Charles Taylor': 'Charles Taylor',
  'Johannes Duns Scotus': 'Duns Scotus', 'Byung-Chul Han': 'Byung-Chul Han', 'Amartya Sen': 'Amartya Sen', 'Cornel West': 'Cornel West',
};
export function kortUit(naam) {
  if (KORT[naam]) return KORT[naam];
  const zonder = naam.replace(/\s*\(.*\)/, '');
  const w = zonder.split(' ');
  if (w.length === 1) return zonder;
  const i = w.findIndex((x, j) => j > 0 && /^(van|von|de|der|den|du|di|da|la|le|al|ibn)$/i.test(x));
  if (i > 0) return w.slice(i).join(' ').replace(/^./, (x) => x.toUpperCase());
  return w[w.length - 1];
}
// Heeft de kaart een eigen korte naam (zie teksten.js), dan geldt die.
export const korteNaam = (k) => k.kort || kortUit(k.naam);

// In een vaste tekst staat een denker als {d4}, met het nummer uit denkers.js, en een levenswerk als {w:De Klassieken}. Dit zet er de
// naam van nu voor in de plaats. x: een tekst, of een tip met kop en tekst.
export const metNamen = (R, x) => (typeof x !== 'string' ? { ...x, kop: metNamen(R, x.kop), tekst: metNamen(R, x.tekst) }
  : x.replace(/\{d(\d+)\}/g, (_, id) => korteNaam(R.kaarten.find((k) => k.id === +id))).replace(/\{w:([^}]+)\}/g, (_, s) => R.bonussen.find((b) => b.sleutel === s).naam));

// Jaren zoals op de kaart: "(1533-1592)", "(ca. 469-399 v.Chr.)", "(ca. 4 v.Chr.-65 n.Chr.)" en "(°1942)" voor wie nog
// leeft of van wie het sterfjaar onbekend is.
export function leefjaren(k) {
  const voor = k.ca === 'ca' ? 'ca. ' : ''; const geboren = Math.abs(k.geboren); const oud = k.geboren < 0;
  if (k.overleden === null) return `(°${geboren}${oud ? ' v.Chr.' : ''})`;
  const overleden = Math.abs(k.overleden);
  if (oud && k.overleden > 0) return `(${voor}${geboren} v.Chr.-${overleden} n.Chr.)`;
  return `(${voor}${geboren}-${overleden}${oud ? ' v.Chr.' : ''})`;
}
// Op de kaart staat enkel de stad, zonder land. De volledige geboorteplaats staat in het venster bij de kaart.
export const stad = (plaats) => plaats.replace(/\s*\([^)]*\)/g, '').replace(/,.*$/, '');
