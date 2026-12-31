// Proef met een andere opbouw van de grote kaart: de kracht staat voorop, de filosofie eronder. Enkel voor deze zes denkers, en enkel te
// zien met ?kaart=A of ?kaart=B achter het adres. Zonder dat verandert er niets.
//   A: onder de kracht staat de filosofische vraag (die staat al in de kaartteksten).
//   B: onder de kracht staat het citaat, met twee korte vragen erover. Die vragen staan hier. De twee bij Heraclitus zijn van de maker van
//      het spel, de andere zijn een voorstel.
// Het nummer is dat van de denker in denkers.js.

// De zin bij de kracht. Hij zegt eerlijk en juist waarom deze denker deze kracht heeft, of wat de kracht betekent. Geen slagzinnen, en
// geen herhaling van wat de kracht zelf al zegt.
// In de proef vervangt hij de aanloop uit citaten.json. Die blijft staan tot de maker kiest.
export const AANLOOP = {
  4: 'Volgens Heraclitus verandert alles voortdurend.', // Heraclitus
  7: 'Veel latere denkers volgden Plato na: ze bouwden voort op zijn werk.', // Plato, navolging
  8: 'Aristoteles schreef over veel vakken, van logica tot biologie.', // Aristoteles
  63: 'Volgens Arendt ontstaat politiek waar mensen samen spreken en handelen.', // Hannah Arendt
  43: 'Kant schreef drie Kritieken: over kennen, handelen en oordelen. Deze kracht beloont wie alle drie de rijen uitbouwt.', // Kant
  35: 'Pascal legde mee de basis voor de kansrekening.', // Pascal
};

// Twee korte vragen bij het citaat: de eerste over het citaat zelf, de tweede over de leerling.
export const CITAATVRAGEN = {
  4: ['Wat verandert er: de rivier, jij of allebei?', 'Ben jij nog dezelfde als vijf jaar geleden?'], // Heraclitus
  7: ['Wie verwondert zich meer: een kind of een volwassene?', 'Waarover verwonder jij je soms?'], // Plato
  8: ['Wat zegt meer over iemand: één goede daad of een goede gewoonte?', 'Welke goede gewoonte wil jij hebben?'], // Aristoteles
  63: ['Wie is schuldig: wie een bevel geeft, wie het uitvoert of allebei?', 'Wanneer zou jij nee zeggen tegen een bevel?'], // Hannah Arendt
  43: ['Waarom is er moed nodig om zelf na te denken?', 'Wanneer laat jij een ander voor jou denken?'], // Kant
  35: ['Wie heeft vaker gelijk: je hart of je verstand?', 'Wanneer volgde jij je hart, tegen je verstand in?'], // Pascal
};
export const proef = { versie: null };
// Welke versie geldt voor deze denker? 'A', 'B' of null.
export const proefVan = (k) => (CITAATVRAGEN[k.id] ? proef.versie : null);
// De zin bij de kracht: in de proef de nieuwe, anders die van de kaart.
export const aanloopVan = (k) => (proefVan(k) && AANLOOP[k.id]) || k.aanloop;
