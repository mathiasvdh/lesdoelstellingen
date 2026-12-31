// Proef met een andere opbouw van de grote kaart: de kracht staat voorop, de filosofie eronder. Enkel voor de twaalf denkers
// hieronder, en enkel te zien met ?kaart=... achter het adres. Zonder dat verandert er niets.
//   A: onder de kracht staat de filosofische vraag (die staat al in de kaartteksten).
//   B: onder de kracht staat het citaat, met twee korte vragen erover.
//   B1 tot B5: zoals B, maar met een korte kracht zoals op een kaart van Wingspan. De vijf verschillen in opmaak: zie VERSIES.
// Het nummer is dat van de denker in denkers.js. Alles hier is een voorstel, behalve de twee vragen bij Heraclitus: die zijn van de
// maker van het spel.

// De vijf versies met een korte kracht. De tekst is dezelfde, de opmaak verschilt.
export const VERSIES = {
  B1: 'Band: wanneer de kracht werkt staat erboven, dan de korte zin, dan de verwijzing naar de denker.',
  B2: 'Volzin: wanneer de kracht werkt staat in de zin zelf. Het teken van de kleur staat ernaast.',
  B3: 'Pictogram: de kracht in tekens staat groot bovenaan, de zin klein eronder.',
  B4: 'Twee kolommen: links wanneer de kracht werkt, rechts wat ze doet.',
  B5: 'Brug: in de band staat enkel de kracht. De verwijzing naar de denker staat erna, boven het citaat.',
};

// De korte kracht. Ze zegt wat er gebeurt, in zo weinig mogelijk woorden. Wat vanzelf spreekt, staat er niet: bij Navolging en
// Kritiek gaat de kaart die niet past naar de aflegstapel. De werking is die van de kracht in denkers.js.
export const KORT = {
  1: 'Stel meteen nog een denker aan in {r0}, tegen de gewone kosten.', // Thales
  4: 'Gooi alle stenen opnieuw. Pak 1 idee uit de Bibliotheek.', // Heraclitus
  6: 'Haal 1 {boek} weg bij een andere denker en pak 2 ideeën naar keuze.', // Socrates
  7: 'Draai de bovenste {kaart} om. Geboren na 428 v.Chr.? Schuif ze onder Plato.', // Plato, navolging
  8: 'Leg 1 {boek} op een denker naar keuze.', // Aristoteles
  15: 'Leg 1 {boek} op Marcus Aurelius.', // Marcus Aurelius
  29: 'Schuif 1 {kaart} uit je hand onder Montaigne en pak 1 {O} of {I}.', // Montaigne, citeren
  35: 'Gooi de stenen naast de Bibliotheek. Valt er {M}? Bewaar 1 {M} op Pascal.', // Pascal, out of the box denken
  43: '2 punten per denker in je kortste rij.', // Kant
  63: 'Kiest een andere speler {r2}? Trek 1 {kaart}.', // Hannah Arendt
  68: 'Draai de bovenste {kaart} om. Geboren voor 1902? Schuif ze onder Popper.', // Popper, kritiek
  118: 'Bewaar 1 {M} uit de voorraad op Hildegard.', // Hildegard van Bingen
};

// De zin bij de kracht: een korte verwijzing naar de denker. Hij zegt eerlijk en juist waarom deze denker deze kracht heeft. Geen
// slagzinnen, en geen herhaling van wat de kracht zelf al zegt. In de proef vervangt hij de aanloop uit citaten.json. Bij Thales,
// Marcus Aurelius en Montaigne staat hier niets: daar blijft de aanloop van de kaart.
export const AANLOOP = {
  4: 'Volgens Heraclitus verandert alles voortdurend.', // Heraclitus
  6: 'Socrates schreef niets op. Hij verkoos het gesprek.', // Socrates
  7: 'Veel latere denkers volgden Plato na: ze bouwden voort op zijn werk.', // Plato, navolging
  8: 'Aristoteles schreef over veel vakken, van logica tot biologie.', // Aristoteles
  35: 'Pascal legde mee de basis voor de kansrekening.', // Pascal
  43: 'Kant schreef drie Kritieken: over kennen, handelen en oordelen.', // Kant
  63: 'Volgens Arendt ontstaat politiek waar mensen samen spreken en handelen.', // Hannah Arendt
  68: 'Volgens Popper test je een theorie door ze te proberen weerleggen.', // Popper
  118: 'Volgens Hildegard laat de groenkracht alles groeien.', // Hildegard van Bingen
};

// Twee korte vragen bij het citaat: de eerste over het citaat zelf, de tweede over de leerling.
export const CITAATVRAGEN = {
  1: ['Waarom zou Thales net water kiezen?', 'Waaruit is volgens jou alles gemaakt?'], // Thales
  4: ['Wat verandert er: de rivier, jij of allebei?', 'Ben jij nog dezelfde als vijf jaar geleden?'], // Heraclitus
  6: ['Wie is wijzer: wie alles denkt te weten of wie twijfelt?', 'Wanneer gaf jij toe dat je iets niet wist?'], // Socrates
  7: ['Wie verwondert zich meer: een kind of een volwassene?', 'Waarover verwonder jij je soms?'], // Plato
  8: ['Wat zegt meer over iemand: één goede daad of een goede gewoonte?', 'Welke goede gewoonte wil jij hebben?'], // Aristoteles
  15: ['Wat bepaalt je dag meer: wat er gebeurt of wat je erover denkt?', 'Welke gedachte maakt jouw dag beter?'], // Marcus Aurelius
  29: ['Is twijfelen een zwakte of een sterkte?', 'Waarover twijfel jij vaak?'], // Montaigne
  35: ['Wie heeft vaker gelijk: je hart of je verstand?', 'Wanneer volgde jij je hart, tegen je verstand in?'], // Pascal
  43: ['Waarom is er moed nodig om zelf na te denken?', 'Wanneer laat jij een ander voor jou denken?'], // Kant
  63: ['Wie is schuldig: wie een bevel geeft, wie het uitvoert of allebei?', 'Wanneer zou jij nee zeggen tegen een bevel?'], // Hannah Arendt
  68: ['Waarom vinden we zo makkelijk wat we al dachten?', 'Wanneer bleek jij ongelijk te hebben?'], // Popper
  118: ['Wat heeft een mens nodig om te groeien, zoals een plant de zon?', 'Wat geeft jou kracht?'], // Hildegard van Bingen
};

export const proef = { versie: null };
// Mag deze waarde achter ?kaart= staan?
export const isVersie = (v) => v === 'A' || v === 'B' || v in VERSIES;
// Welke versie geldt voor deze denker? 'A', 'B', 'B1' tot 'B5' of null.
export const proefVan = (k) => (CITAATVRAGEN[k.id] ? proef.versie : null);
// De zin bij de kracht: in de proef de nieuwe, anders die van de kaart.
export const aanloopVan = (k) => (proefVan(k) && AANLOOP[k.id]) || k.aanloop;
