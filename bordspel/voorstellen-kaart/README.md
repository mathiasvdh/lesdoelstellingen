# De grote kaart

De kaart van een denker heeft deze volgorde: tekening met naam en jaren, spelgegevens, kracht, en daaronder de filosofische vraag. Dat is versie A uit de proef, met de korte kracht uit het vervolg. Ze geldt voor alle 170 denkers.

![Twaalf denkers met de nieuwe kaart, op computer](kaart-computer.webp)

## Wat er op de kaart staat

1. **Tekening, naam, jaren, geboorteplaats en traditie.**
2. **Spelgegevens.** Kost, rij, boeken en punten.
3. **Kracht.** Erboven staat wanneer ze werkt, met ernaast de kracht in tekens. Dan volgt wat ze doet. Heeft de kracht een naam (Citeer, Navolging, Kritiek, Out of the box denken), dan staat die er vet voor. Daaronder staat een korte zin over de denker.
4. **Filosofische vraag.**

Kernbegrip, kernidee, citaat, uitleg en de rest staan in het venster "Over deze denker". Dat opent als je op de denker klikt.

## De korte kracht

De kracht zegt wat er gebeurt, in zo weinig mogelijk woorden, zoals op een kaart van Wingspan. Wat vanzelf spreekt of wat het spel zelf afhandelt, staat er niet. De naam van de denker staat er waar de volledige regel "deze denker" zegt.

| Kracht | Volledige regel | Op de kaart |
|---|---|---|
| Navolging (Plato) | Draai de bovenste kaart van de stapel om. Is die denker na 428 v.Chr. geboren? Schuif de kaart onder deze denker. Anders leg je ze af. | Draai de bovenste kaart om. Geboren na 428 v.Chr.? Schuif ze onder Plato. |
| Out of the box denken (Pascal) | Gooi alle stenen die niet in de Bibliotheek liggen. Valt er minstens 1 idee Metafysica? Bewaar 1 idee Metafysica uit de voorraad op deze denker. | Gooi de stenen die naast de Bibliotheek liggen. Valt er een idee Metafysica? Bewaar 1 idee Metafysica uit de voorraad op Pascal. |
| Citeer (Montaigne) | Schuif 1 kaart uit je hand onder deze denker. Doe je dat, dan volgt: pak 1 idee Waarneming of Identiteit uit de voorraad. | Schuif 1 kaart uit je hand onder Montaigne en pak 1 idee Waarneming of Identiteit uit de voorraad. |
| Citeer (Schopenhauer) | Je mag 1 idee Identiteit afgeven. Doe je dat, dan volgt: citeer 2 kaarten van de stapel (schuif ze onder deze denker). | Geef 1 idee Identiteit af en schuif 2 kaarten van de stapel onder Schopenhauer. |
| Tijdgeest (Arendt) | Als een andere speler Spreken kiest: trek 1 kaart. | Kiest een andere speler Spreken? Trek 1 kaart. |
| Tijdens de beurt (Socrates) | Je mag 1 boek weghalen bij een andere denker. Doe je dat, dan volgt: pak 2 ideeën naar keuze uit de voorraad. | Haal 1 boek weg bij een andere denker en pak 2 ideeën naar keuze uit de voorraad. |
| Tijdens de beurt (Rawls) | Wie de minste denkers in Spreken heeft, trekt 1 kaart. Bij een gelijke stand geldt dat voor elk van hen. Jij kiest wie begint. | De speler(s) met de minste denkers in Spreken: trek 1 kaart. |
| Tijdens de beurt (Erasmus) | Ligt deze denker achteraan in de rij? Dan mag je de kaart gratis naar een andere rij verplaatsen. | Staat Erasmus achteraan in de rij? Je mag de kaart gratis naar een andere rij verplaatsen. |
| Bij aanstelling (Thales) | Je mag meteen nog een denker aanstellen in Lezen. Je betaalt de gewone kosten. | Je mag meteen nog een denker aanstellen in Lezen, tegen de gewone kosten. |
| Einde van de ronde (Marcus Aurelius) | Leg 1 boek op deze denker. | Leg 1 boek op Marcus Aurelius. |

De werking van de krachten is niet veranderd. De volledige regel van elke denker staat in `../denkers.md`. De Spelregels leggen per soort kracht uit wat de kaart weglaat, bijvoorbeeld dat de kaart bij Navolging anders wordt afgelegd. Ook de melding die verschijnt als een kracht werkt, gebruikt de korte tekst van de kaart.

De korte tekst komt uit `krachtKort` en `krachtOpKaart` in `../academie-3d/src/data/tekst.js`. Ze ligt voor alle 170 denkers vast in `../academie-3d/test/korte-krachten.json`: die lijst is naast de motor gelegd en nagelezen. Verandert er een woord, dan faalt de test tot iemand de nieuwe tekst naleest. Andere tests kijken na dat de korte tekst dezelfde tekens gebruikt als de volledige, en dat elke denker die meetelt voor het levenswerk Kroniekschrijver of Vrij Onderzoek de naam van die kracht op de kaart toont.

Samen tellen de krachten 2477 woorden in de volledige regels en 1981 woorden op de kaart: 20 % minder. Bij 64 denkers was de regel al kort en is ze gelijk gebleven.

## De zin over de denker

Onder de kracht staat een korte zin over de denker (bij Socrates zijn het er twee). Ze zegt wat de denker met de kracht te maken heeft. De regels:

- Enkel wat vaststaat of wat de kaart zelf al zegt.
- Een gewone, korte zin. Geen slagzin, geen woordspeling op het spel, geen raad of vraag aan de speler.
- Zegt de zin wat de denker vond, dan staat erbij van wie het komt: "Volgens Arendt ...".
- Een feit over het leven of het werk mag zonder "volgens".
- De vraag eronder blijft open: de zin geeft een feit of een vertrekpunt, en de vraag gaat een stap verder.

Van de 170 zinnen zijn er 95 aangepast. Bij 18 staat er enkel bij van wie de gedachte komt. De andere 77 zijn herschreven, zo dicht mogelijk bij de bestaande tekst van de kaart. Elke zin is door twee lezers na elkaar beoordeeld. De tweede lezer keek de feiten na en mocht elke zin afkeuren.

| Denker | Was | Nu |
|---|---|---|
| Plato | Wie na Plato komt, wordt een voetnoot. | Veel latere denkers bouwden voort op het werk van Plato. |
| Pascal | Pascal dacht na over kansen. Dus: gooi. | Pascal legde mee de basis voor de kansrekening. |
| Adam Smith | De onzichtbare hand: als anderen produceren, win jij mee. | Wie zijn eigen belang nastreeft, helpt volgens Smith vaak ongewild ook anderen. |
| Epictetus | Maak je enkel druk om wat je zelf in de hand hebt. | Volgens Epictetus heb je enkel je oordelen en keuzes in de hand. |
| Locke | Ervaring vult het onbeschreven blad, ronde na ronde. | Volgens Locke is de geest bij de geboorte een onbeschreven blad. |
| Kripke | Er zijn meer mogelijke werelden. Welke kies jij? | Volgens Kripke is een mogelijke wereld hoe het ook had kunnen lopen. |
| Arendt | Politiek ontstaat waar mensen samen spreken en handelen. | Volgens Arendt ontstaat politiek waar mensen samen spreken en handelen. |
| Merleau-Ponty | Waarnemen doe je met heel je lichaam. | Voor Merleau-Ponty is de wereld wat we waarnemen. |

Na een nazicht van alle kaarten zijn 28 zinnen nog eens aangepast: 16 gaven het antwoord op de vraag die er vlak onder staat, bij 6 herkende je een boektitel of een begrip niet als dusdanig, en 6 waren krom, dubbelzinnig of eindigden zelf op een vraag. Twee lezers keken die zinnen elk na: de ene de feiten, de andere las de kaart als een leerling van 15. Waar een lezer een betere zin voorstelde, is die overgenomen, en een derde lezer keek die laatste versies na.

Bij 4 kaarten zegt de zin nog altijd wat de denker op de vraag eronder antwoordt: Adam Smith, Chomsky, Vattimo en Roger Bacon. Daar staat op de kaart geen andere zin die even goed bij de kracht past.

De volledige lijst, met per zin de reden, staat in [zinnen.md](zinnen.md).

De zinnen staan in `../academie-3d/src/data/citaten.json`, in het veld `aanloop`.

## Naast de regels van Wingspan

De Academie volgt de regels van Wingspan. De korte kracht volgt de bewoording van de kaarten van Wingspan.

| Kracht op de kaart in De Academie | Kaart van Wingspan, Engels | Kaart van Wingspan, Nederlandse uitgave |
|---|---|---|
| Navolging: "Draai de bovenste kaart om. Geboren na 428 v.Chr.? Schuif ze onder Plato." | "Look at a card from the deck. If <75cm, tuck it behind this bird. If not, discard it." | "bekijk een kaart van de gedekte stapel. Is die < 75 cm, stop hem dan weg onder deze kaart. Zo niet, leg hem dan af." |
| Out of the box denken: "Gooi de stenen die naast de Bibliotheek liggen. Valt er een Metafysica? Bewaar 1 Metafysica uit de voorraad op Pascal." | "Roll all dice not in birdfeeder. If any are rodent, gain 1 rodent and cache it on this card." | "werp alle dobbelstenen die niet in het vogelhuisje liggen. Gooi je ten minste 1 knaagdier, pak dan 1 knaagdier en bewaar die op deze kaart." |
| Citeer: "Schuif 1 kaart uit je hand onder Cicero en trek 1 kaart." | "Tuck a card from your hand behind this bird. If you do, draw 1 card." | "stop een kaart uit je hand onder deze vogel weg. Doe je dat, trek dan 1 kaart." |
| Tijdgeest: "Kiest een andere speler Spreken? Trek 1 kaart." | "When another player takes the 'lay eggs' action, this bird lays 1 egg on another bird with a ground nest." | "als een andere speler de actie 'Eieren leggen' uitvoert, legt deze vogel 1 ei op een andere vogel met een grondnest." |
| "De speler(s) met de minste denkers in Spreken: trek 1 kaart." | "Player(s) with the fewest [wetland] birds: draw 1 [card]." | "de speler(s) met de minste [wetland]-vogels: trek 1 [card]." |

In de citaten van Wingspan staat op de kaart een pictogram waar hier het woord staat (kaart, knaagdier, ei, grondnest).

Wanneer een kracht werkt, lees je in het infovenster bij de naam van de soort. Die uitleg zegt hetzelfde als de regels van Wingspan, met de woorden van De Academie.

| In het infovenster en in de Spelregels | Regels van Wingspan |
|---|---|
| Bruin, Tijdens de beurt: "Werkt telkens als je de rij van deze denker kiest. Bruine krachten in een rij werken van rechts naar links." | WHEN ACTIVATED (brown): "These powers may be activated from right to left whenever you use the corresponding habitat." |
| Wit, Bij aanstelling: "Werkt een keer, op het moment dat je deze denker aanstelt." | WHEN PLAYED (white): "These powers may be activated only when a bird is played (never again after you play the bird)." |
| Roze, Tijdgeest: "Werkt tijdens de beurt van een ander, hoogstens een keer tussen twee van jouw beurten." | ONCE BETWEEN TURNS (pink): "These powers may be triggered on opponents' turns. You can only use a pink power once between each of your own turns (if an opponent triggers it)." |
| Groenblauw, Einde van de ronde: "Werkt na de laatste beurt van elke ronde, voor de denkrichting geteld wordt." | ROUND END (teal): "These powers may be activated at the end of each round (i.e., up to 4 times per bird)." |
| Geel, Einde van het spel: "Levert op het einde van het spel extra punten op." | GAME END (yellow): "These powers activate only once, at the end of the game." |

Twee dingen zijn in De Academie anders dan in Wingspan. Ze waren al zo en zijn niet veranderd.

- **Weigeren.** In Wingspan mag je elke kracht weigeren ("Bird powers are always optional"). In De Academie mag dat enkel bij een kracht die iets kost of ook een ander helpt. Het spel vraagt het dan zelf, en bij zo'n ruil staat het niet meer op de kaart. Waar je vrij kiest zonder dat het iets kost, zoals een denker verplaatsen, staat er "Je mag".
- **Namen.** De Nederlandse uitgave van Wingspan zegt: Als geactiveerd, Als gespeeld, Eenmalig tussen beurten, Einde ronde, Einde spel. De Academie zegt: Tijdens de beurt, Bij aanstelling, Tijdgeest, Einde van de ronde, Einde van het spel.

Waar de tekst van Wingspan vandaan komt:

- De Engelse regels: een overgeschreven versie van het regelboek van Wingspan Azië (bladzijde 12 en 13) in `funbinary/boardgame-rules` op GitHub, nagekeken met een overgeschreven versie van het regelboek van het basisspel (bladzijde 10) in `DallanQ/wingspan_2`.
- De Engelse kaartteksten: `../wingspan_data.csv`.
- De Nederlandse kaartteksten en namen: het vertaalbestand van Wingsearch (`navarog/wingsearch`, `src/assets/data/i18n/nl.json`).
- Het Nederlandse regelboek zelf is niet nagekeken: het was vanuit deze werkomgeving niet te openen.

## Op gsm

Op een liggend gsm-scherm van 844 x 390 staat de tekening naast de naam. Op dat scherm is elke kaart 196 tot 301 punten hoog en is er 305 punten plaats: je moet bij geen enkele denker schuiven om de kaart te lezen. Dat is gemeten voor alle 170 denkers. Telt een kaart mee voor een levenswerk of kan je ze niet spelen, dan komt er een regel bij en kan schuiven wel nodig zijn. Past het teken van de traditie niet naast een lange naam, dan staat het eronder.

![Twaalf denkers met de nieuwe kaart, op een liggend gsm-scherm](kaart-gsm.webp)

## In het spel

![De kaart in het spel, op computer en op gsm](kaart-in-spel.webp)

## Over deze denker

Naast de kaart staan het kernbegrip met het kernidee, het citaat, de uitleg, de bron en de soort van het citaat, de geboorteplaats, de kenmerken, de stroming en het werk. "Waarom deze kracht?" staat er enkel nog als die tekst iets anders zegt dan de zin op de kaart. Dat is zo bij zes denkers: Socrates, Plato, Aristoteles, Averroes, Spinoza en Pico della Mirandola. Bij de anderen zei die tekst hetzelfde als de zin op de kaart.

![Het venster Over deze denker](kaart-venster.webp)

## Hoe de keuze tot stand kwam

De proef begon met twee versies voor zes denkers: A met de filosofische vraag onder de kracht, B met het citaat en twee vragen erover. Daarna kwam een korte kracht in vijf opmaken (Band, Volzin, Pictogram, Twee kolommen, Brug) voor twaalf denkers. De keuze viel op A, met de korte kracht in de opmaak Band. De proefversies zitten niet meer in het spel. Ze staan nog in de geschiedenis van deze map.
