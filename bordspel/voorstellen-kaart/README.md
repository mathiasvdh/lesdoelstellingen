# Proef met de grote kaart: A of B

De kracht staat voorop. De volgorde is: tekening met naam en jaren, spelgegevens, kracht, en daaronder de filosofie.

- **A**: onder de kracht staat de filosofische vraag.
- **B**: onder de kracht staat het citaat, met twee korte vragen erover.

Kernbegrip, kernidee en de rest staan in het venster "Over deze denker". Dat opent als je op de denker klikt. In A staat daar ook het citaat, in B de filosofische vraag.

De proef begon met zes denkers: Heraclitus, Plato, Aristoteles, Arendt, Kant en Pascal. De andere kaarten zijn nog zoals voorheen. Zet `?kaart=A` of `?kaart=B` achter het adres van het spel om een versie te zien. Zonder dat verandert er niets.

## Vervolg: B met een korte kracht, in vijf versies

De keuze viel op B, maar de kracht nam te veel plaats in. In B1 tot B5 is de kracht kort, zoals op een kaart van Wingspan:

- De kracht zegt wat er gebeurt, in zo weinig mogelijk woorden. Wat vanzelf spreekt, staat er niet. Bij Navolging en Kritiek staat er dus niet meer dat de kaart anders wordt afgelegd.
- Er staat een korte verwijzing naar de denker bij.
- De werking van de kracht is niet veranderd. Een test kijkt na dat de korte tekst geen andere tekens of getallen gebruikt dan de volledige.

De tekst is in elke versie dezelfde, enkel de opmaak verschilt:

| Versie | Opmaak |
|---|---|
| B1 Band | Erboven staat wanneer de kracht werkt, dan de korte zin, dan de verwijzing naar de denker. |
| B2 Volzin | Wanneer de kracht werkt, staat in de zin zelf. Het teken van de kleur staat ernaast. |
| B3 Pictogram | De kracht in tekens staat groot bovenaan, de zin klein eronder. |
| B4 Twee kolommen | Links wanneer de kracht werkt, rechts wat ze doet. |
| B5 Brug | In de band staat enkel de kracht. De verwijzing naar de denker staat erna, boven het citaat. |

De proef telt nu twaalf denkers, zodat elke soort kracht erbij zit: Thales, Heraclitus, Socrates, Plato, Aristoteles, Marcus Aurelius, Montaigne, Pascal, Kant, Arendt, Popper en Hildegard van Bingen. Zet `?kaart=B1` tot `?kaart=B5` achter het adres van het spel om een versie te zien.

De korte krachten, de verwijzingen en de vragen staan in `../academie-3d/src/data/kaartproef.js`. Ze zijn een voorstel. Bij Thales, Marcus Aurelius en Montaigne is de verwijzing de bestaande zin van de kaart.

Wat hieronder staat, beschrijft de eerdere proef met A en B. Die versies bestaan nog.

## Wat er in de kracht staat

Het blok van de kracht heeft een vaste volgorde. De eerste drie delen zeggen wat de Spelregels zeggen. Enkel het laatste gaat over de denker.

1. **Wanneer de kracht werkt.** Dit is de zin uit de Spelregels, bij Krachten. Staat de rij vast, dan staat ze er met naam: "Werkt telkens als je Schrijven kiest."
2. **Wat de kracht doet.** Elke stap staat op een eigen regel. Na een vraag toont een vinkje wat er gebeurt als het antwoord ja is, en een kruisje wat er anders gebeurt. De woorden van de kracht zijn niet veranderd.
3. **Wat het waard is.** Dit staat er enkel bij een kracht die een kaart onder een denker schuift of een idee bewaart: "Elke kaart onder een denker is 1 punt waard."
4. **Waarom deze kracht?** Een zin over de denker, onder een lijn. Geen slagzinnen. Bij Plato stond er "Wie na Plato komt, wordt een voetnoot." Nu staat er: "Veel latere denkers volgden Plato na: ze bouwden voort op zijn werk."

## De uitleg naast de regels van Wingspan

De Academie volgt de regels van Wingspan. De uitleg op de kaart zegt hetzelfde als die regels, met de woorden van De Academie.

| Op de kaart en in de Spelregels | Regels van Wingspan |
|---|---|
| Bruin, Tijdens de beurt: "Werkt telkens als je de rij van deze denker kiest. Bruine krachten in een rij werken van rechts naar links." | WHEN ACTIVATED (brown): "These powers may be activated from right to left whenever you use the corresponding habitat." |
| Wit, Bij aanstelling: "Werkt een keer, op het moment dat je deze denker aanstelt." | WHEN PLAYED (white): "These powers may be activated only when a bird is played (never again after you play the bird)." |
| Roze, Tijdgeest: "Werkt tijdens de beurt van een ander, hoogstens een keer tussen twee van jouw beurten." | ONCE BETWEEN TURNS (pink): "These powers may be triggered on opponents' turns. You can only use a pink power once between each of your own turns (if an opponent triggers it)." |
| Groenblauw, Einde van de ronde: "Werkt na de laatste beurt van elke ronde, voor de denkrichting geteld wordt." | ROUND END (teal): "These powers may be activated at the end of each round (i.e., up to 4 times per bird)." |
| Geel, Einde van het spel: "Levert op het einde van het spel extra punten op." | GAME END (yellow): "These powers activate only once, at the end of the game." |
| "Elke kaart onder een denker is 1 punt waard." | "Each tucked card is worth 1 VP at the end of the game." |
| "Elk bewaard idee is 1 punt waard. Je kan er niet meer mee betalen." | Cache: "You cannot spend that food token; instead, it is worth 1 VP at the end of the game." |

De tekst van de krachten zelf volgde de kaarten van Wingspan al. Daar is niets aan veranderd.

| Kracht in De Academie | Kaart van Wingspan, Engels | Kaart van Wingspan, Nederlandse uitgave |
|---|---|---|
| Navolging en Kritiek: "Draai de bovenste kaart van de stapel om. Is die denker na 428 v.Chr. geboren? Schuif de kaart onder deze denker. Anders leg je ze af." | "Look at a card from the deck. If <75cm, tuck it behind this bird. If not, discard it." | "bekijk een kaart van de gedekte stapel. Is die < 75 cm, stop hem dan weg onder deze kaart. Zo niet, leg hem dan af." |
| Out of the box denken: "Gooi alle stenen die niet in de Bibliotheek liggen. Valt er minstens 1 Metafysica? Bewaar 1 Metafysica uit de voorraad op deze denker." | "Roll all dice not in birdfeeder. If any are rodent, gain 1 rodent and cache it on this card." | "werp alle dobbelstenen die niet in het vogelhuisje liggen. Gooi je ten minste 1 knaagdier, pak dan 1 knaagdier en bewaar die op deze kaart." |
| Citeer: "Schuif 1 kaart uit je hand onder deze denker. Doe je dat, dan volgt: ..." | "Tuck a card from your hand behind this bird. If you do, draw 1 card." | "stop een kaart uit je hand onder deze vogel weg. Doe je dat, trek dan 1 kaart." |
| Tijdgeest: "Als een andere speler Spreken kiest: trek 1 kaart." | "When another player takes the 'lay eggs' action, this bird lays 1 egg on another bird with a ground nest." | "als een andere speler de actie 'Eieren leggen' uitvoert, legt deze vogel 1 ei op een andere vogel met een grondnest." |

In de citaten van Wingspan staat op de kaart een pictogram waar hier het woord staat (kaart, knaagdier, ei, grondnest).

Twee dingen zijn in De Academie anders dan in Wingspan. Ze waren al zo en zijn niet veranderd.

- **Weigeren.** In Wingspan mag je elke kracht weigeren ("Bird powers are always optional"). In De Academie mag dat enkel bij een kracht die iets kost of ook een ander helpt.
- **Namen.** De Nederlandse uitgave van Wingspan zegt: Als geactiveerd, Als gespeeld, Eenmalig tussen beurten, Einde ronde, Einde spel. De Academie zegt: Tijdens de beurt, Bij aanstelling, Tijdgeest, Einde van de ronde, Einde van het spel.

Eén zin in de Spelregels is aangepast, omdat ze op een kaart niet duidelijk was. Bij bruin stond er: "Werkt telkens als je de actie van deze rij kiest, van rechts naar links." Nu staat er: "Werkt telkens als je de rij van deze denker kiest. Bruine krachten in een rij werken van rechts naar links." De regel zelf is dezelfde.

Waar de tekst van Wingspan vandaan komt:

- De Engelse regels: een overgeschreven versie van het regelboek van Wingspan Azië (bladzijde 12 en 13) in `funbinary/boardgame-rules` op GitHub, nagekeken met een overgeschreven versie van het regelboek van het basisspel (bladzijde 10) in `DallanQ/wingspan_2`.
- De Engelse kaartteksten: `../wingspan_data.csv`.
- De Nederlandse kaartteksten en namen: het vertaalbestand van Wingsearch (`navarog/wingsearch`, `src/assets/data/i18n/nl.json`).
- Het Nederlandse regelboek zelf is niet nagekeken: het was vanuit deze werkomgeving niet te openen.

## Per denker, op computer

![Plato, kaart A en B](kaart-plato.webp)

![Heraclitus, kaart A en B](kaart-heraclitus.webp)

![Aristoteles, kaart A en B](kaart-aristoteles.webp)

![Hannah Arendt, kaart A en B](kaart-arendt.webp)

![Immanuel Kant, kaart A en B](kaart-kant.webp)

![Blaise Pascal, kaart A en B](kaart-pascal.webp)

Alle zes samen: [kaart-computer.webp](kaart-computer.webp).

## Op gsm

Onder de rode streep moet je de kaart met je vinger omhoog schuiven. Wanneer de kracht werkt, wat ze doet en wat ze waard is, staat altijd volledig op het scherm. Voor "Waarom deze kracht?" moet je bij Plato en Pascal schuiven. Bij B moet je bij elke kaart schuiven om de vragen te lezen.

![Kaart A en B naast elkaar voor zes denkers, op een liggend gsm-scherm van 844 x 390](kaart-gsm.webp)

## In het spel

![Kaart A en B in het spel, op computer en op gsm](kaart-in-spel.webp)

## Over deze denker

"Waarom deze kracht?" staat in de proef op de kaart zelf, en dus niet meer in de tekst ernaast.

![Het venster Over deze denker bij kaart A en B](kaart-venster.webp)

## Wat er nog moet gebeuren

De zin bij "Waarom deze kracht?" en de vragen bij het citaat staan in `../academie-3d/src/data/kaartproef.js`. Ze zijn een voorstel, behalve de twee vragen bij Heraclitus: die komen uit de opdracht. De zinnen over wanneer een kracht werkt en wat ze waard is, staan bij de andere uitleg in `../academie-3d/src/data/tekst.js` en `../academie-3d/src/data/uitleg.js`.

Na de keuze krijgen de 164 andere denkers dezelfde opbouw en een eigen zin bij "Waarom deze kracht?". Kies je B, dan komen er ook twee vragen per denker bij.
