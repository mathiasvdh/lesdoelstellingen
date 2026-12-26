# Wingspan → De Academie: volledige mechaniekenanalyse

> Dit document komt uit het spel zelf (`node gereedschap/documenten.mjs` in de map `academie-3d`). De beweringen over de oude app zijn nagekeken in de code van `app/klassiek`.

Van de 29 mechanieken hieronder werkten er in de oude app 5 zoals in Wingspan, 11 deels en 13 niet. In de nieuwe versie zitten ze er allemaal in. Waar "eigen invulling" staat, wijkt De Academie met opzet af.

---

## 1. Alle mechanieken naast elkaar

### Verloop

| Mechaniek | Wingspan | Oude app | Stand oude app | Nieuwe versie |
|---|---|---|---|---|
| Rondes en beurten | 4 rondes met 8, 7, 6 en 5 beurten | hetzelfde | zoals Wingspan | hetzelfde |
| Startspeler | schuift elke ronde door | speler 1 begon elke ronde | ontbrak of week af | het toeval kiest de eerste, daarna schuift het door |
| Begin | 5 vogels en 5 voedsel, samen 5 houden; 1 van 2 bonuskaarten | hetzelfde | zoals Wingspan | hetzelfde, met denkers, ideeën en levenswerken |
| Kaart spelen | voedsel betalen; 2 andere tellen als 1 ontbrekend | hetzelfde, maar de app koos welke ideeën en boeken weggingen | deels | hetzelfde, de speler kiest |
| Eieren per plaats | 0, 1, 1, 2 en 2 | hetzelfde, met boeken | zoals Wingspan | hetzelfde, met boeken |

### Rijen en bronnen

| Mechaniek | Wingspan | Oude app | Stand oude app | Nieuwe versie |
|---|---|---|---|---|
| Opbrengst van de rijen | voedsel 1 1 2 2 3 3, eieren 2 2 3 3 4 4, kaarten 1 1 2 2 3 3 | de app volgde Wingspan, de spelregels zeiden iets anders | deels | hetzelfde, in het spel en in de spelregels |
| Ruilen in een rij | bij 1, 3 en 5 vogels | enkel in het solospel, bij 3 en 5 | deels | bij 1, 3 en 5 denkers |
| Voederhuisje | een genomen dobbelsteen blijft weg tot het leeg is | een gepakte steen werd meteen opnieuw gegooid | ontbrak of week af | hetzelfde als Wingspan |
| Zesde zijde van de steen | twee soorten voedsel, kies er een | joker, maar in het solospel telde je keuze niet | deels | Wilde Idee: telt als elk idee (eigen invulling) |
| Opnieuw gooien | mag als alle stenen gelijk zijn | kon niet, er lagen altijd vijf stenen | ontbrak of week af | hetzelfde als Wingspan |
| Open kaarten | 3, aangevuld na je beurt, vervangen na elke ronde | meteen aangevuld, vervangen na elke ronde | deels | hetzelfde als Wingspan |

### Krachten

| Mechaniek | Wingspan | Oude app | Stand oude app | Nieuwe versie |
|---|---|---|---|---|
| Krachten doen wat er staat | ja | 64 van de 170 deden precies wat er stond, 26 deden nooit iets | ontbrak of week af | alle krachten: tekst en werking komen uit dezelfde gegevens |
| Bruin: bij elke rij-actie | van rechts naar links, je mag weigeren | van rechts naar links | zoals Wingspan | van rechts naar links; weigeren mag bij een kracht die iets kost of ook een ander helpt |
| Wit: bij het spelen | een keer | 6 van de 32 klopten volledig | deels | hetzelfde als Wingspan |
| Roze: tijdens de beurt van een ander | een keer tussen twee beurten | 1 van de 9 deed iets | ontbrak of week af | hetzelfde als Wingspan, met de naam Tijdgeest |
| Einde van de ronde en van het spel | enkel in de uitbreidingen | 14 groenblauwe en 9 gele krachten | ontbrak of week af | 8 groenblauwe en 8 gele krachten (eigen invulling) |
| Voedsel bewaren op een kaart | 1 punt per stuk | de app kon het, maar geen enkele kaart gebruikte het | ontbrak of week af | ideeën bewaren, 1 punt per stuk |
| Kaarten onder een vogel | uit de hand of van de stapel | altijd de bovenste van de stapel | deels | citeren, uit de hand of van de stapel |
| Jagen op vleugelwijdte | bovenste kaart omdraaien: kleiner dan de grens? | bestond niet | ontbrak of week af | Navolging en Kritiek: later of vroeger geboren dan de grens? (eigen invulling) |
| Jagen met dobbelstenen | gooi de stenen buiten het voederhuisje | bestond niet | ontbrak of week af | Out of the box denken: gooi de stenen buiten de Bibliotheek |
| Kracht herhalen | op 3 vogels | bestond niet | ontbrak of week af | op 4 denkers |
| Tweede kaart spelen | op 10 vogels | bestond niet | ontbrak of week af | op 11 denkers |
| Krachten voor alle spelers | op 18 vogels | stond op 3 kaarten, de app deed er niets mee | ontbrak of week af | op 16 denkers |

### Doelen en punten

| Mechaniek | Wingspan | Oude app | Stand oude app | Nieuwe versie |
|---|---|---|---|---|
| Nestsoorten | kom, holte, grond, platform en ster | tradities, met eclectisch als ster | zoals Wingspan | hetzelfde: vier tradities, eclectisch telt overal mee |
| Doel per ronde | vergelijken met de anderen, van 4 punten in ronde 1 tot 7 in ronde 4 | het aantal zelf waren de punten, zonder vergelijken | ontbrak of week af | denkrichtingen, geteld zoals in Wingspan |
| Bonuskaarten | 26, elk een keer, met trappen of punten per stuk | 14, met een vaste bonus; twee spelers konden dezelfde hebben | deels | 26 levenswerken, elk een keer, met trappen of punten per stuk |
| Overgebleven voedsel | enkel bij gelijke stand | 1 punt volgens de documenten, 0 in de app | deels | enkel bij gelijke stand |
| Alleen spelen | Automa met eigen kaarten | Automaat in de spelregels, in de app geen tegenstander | deels | Automaat aan tafel; op de computer 1, 2 of 3 computerspelers op drie niveaus (eigen invulling) |
| Kaarten | 170 verschillende vogels | 170 kaarten, Quine twee keer | deels | 170 verschillende denkers |

---

## 2. Rij-progressie

De opbrengst hangt af van het aantal denkers dat er al staat.

| Denkers in de rij | Lezen: ideeën | Schrijven: boeken | Spreken: kaarten | Ruilen |
|---|---|---|---|---|
| 0 | 1 | 2 | 1 |  |
| 1 | 1 | 2 | 1 | kaart → idee, idee → boek, boek → kaart |
| 2 | 2 | 3 | 2 |  |
| 3 | 2 | 3 | 2 | kaart → idee, idee → boek, boek → kaart |
| 4 | 3 | 4 | 3 |  |
| 5 | 3 | 4 | 3 | kaart → idee, idee → boek, boek → kaart |

Bij Spreken kies je voor elke kaart opnieuw: een open kaart of de stapel.

---

## 3. Boekkosten per kolom

| Kolom | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Boekkosten | 0 | 1 | 1 | 2 | 2 |

De speler haalt die boeken weg bij denkers naar keuze.

---

## 4. Nestsoorten → traditie

| Traditie | Betekenis | Aantal denkers | Voorbeelden |
|---|---|---|---|
| contemplatief | innerlijke reflectie en metafysica | 38 | Anaximander, René Descartes, Martin Heidegger, Avicenna (Ibn Sina), Henri Bergson |
| empirisch | observatie, wetenschap en ervaring | 38 | Thales van Milete, Adam Smith, Willard Van Orman Quine, Ibn Khaldun, Thomas Kuhn |
| dialectisch | dialoog, synthese en tegenstelling | 37 | Heraclitus, Friedrich Engels, Richard Rorty, Empedocles, Julia Kristeva |
| normatief | ethiek en politiek, hoe het moet zijn | 39 | Diogenes van Sinope, Thomas More, Hannah Arendt, Confucius, Amartya Sen |
| eclectisch | over de grenzen heen | 18 | Aristoteles, Denis Diderot, Simone Weil, Hilary Putnam, Susanne K. Langer |

Een eclectische denker telt bij elke traditie mee, zoals een sternest in Wingspan. Tradities tellen voor denkrichtingen, levenswerken en sommige krachten.

---

## 5. Vleugelwijdte → geboortejaar

In een eerdere versie had elke filosoof een invloed van 1 tot 9. Dat getal is weg. Het rangschikte denkers op belang en daar bestaat geen eerlijke meetlat voor. Het geboortejaar is een feit, is op te zoeken en geeft de jacht een betekenis:

- **Navolging**: draai de bovenste kaart om. Is die denker later geboren dan het jaartal op de kaart? Dan schuif je de kaart eronder. Zo wordt Plato gelezen door wie na hem kwam.
- **Kritiek**: hetzelfde, maar dan voor wie vroeger geboren is. Een denker geeft kritiek op voorgangers.

---

## 6. Krachttypes

| Kleur | Wingspan | De Academie | Wanneer | Aantal in Wingspan | Aantal in De Academie |
|---|---|---|---|---|---|
| bruin | When activated | Tijdens de beurt | Werkt telkens als je de actie van deze rij kiest, van rechts naar links. | 116 | 110 |
| wit | When played | Bij aanstelling | Werkt een keer, op het moment dat je deze denker aanstelt. | 36 | 34 |
| roze | Once between turns | Tijdgeest | Werkt tijdens de beurt van een ander, hoogstens een keer tussen twee van jouw beurten. | 12 | 10 |
| groenblauw | End of round (uitbreiding) | Einde van de ronde | Werkt na de laatste beurt van elke ronde, voor de denkrichting geteld wordt. | 0 | 8 |
| geel | Game end (uitbreiding) | Einde van het spel | Levert op het einde van het spel extra punten op. | 0 | 8 |

Wingspan heeft ook 6 vogels zonder kracht. In De Academie heeft elke denker een kracht, met een zin die uitlegt wat die met het werk van de denker te maken heeft.

---

## 7. Terminologie

| Eerdere versie | Nu |
|---|---|
| Tijdens Onderzoek | Tijdens de beurt |
| Tussen beurten | Tijdgeest |
| Bij Aanstelling | Bij aanstelling |
| Paradigmaverschuiving | Denkrichting |
| n.v.t. | Einde van de ronde |
| n.v.t. | Einde van het spel |
| Referentie | geciteerde kaart |
| Opgeslagen idee | bewaard idee |
| Invloed | geboortejaar |

---

## 8. Mechanieken die er nu bij zijn

- **Bewaren** (Wingspan: cache). Een idee op een denker is 1 punt waard, maar je kan er niet meer mee betalen.
- **Navolging, Kritiek en Out of the box denken** (Wingspan: roofvogels). Je hebt geluk nodig: de bovenste kaart of de stenen beslissen.
- **Ruilen** bij 1, 3 en 5 denkers in een rij.
- **Herhalen**: een denker gebruikt de bruine kracht van een andere denker.
- **Een extra denker aanstellen** met een witte kracht.
- **Krachten voor iedereen**: op 16 denkers (Wingspan: 18). Peter Singer geeft alle spelers een idee Ethiek.
- **Roze krachten die werken**: ze letten op wat een ander doet, bijvoorbeeld een denker aanstellen in Lezen.

---

## 9. Open kaarten

- Er liggen altijd 3 kaarten open.
- Neem je er een, dan wordt de plaats op het einde van je beurt aangevuld.
- Aan het einde van elke ronde worden alle 3 de kaarten vervangen.

---

## 10. Eindscore

| Bron | Punten |
|---|---|
| Denkers | waarde op de kaart |
| Boeken | 1 per boek |
| Geciteerde kaarten | 1 per kaart |
| Bewaarde ideeën | 1 per idee op een denker |
| Denkrichtingen | volgens je plaats, per ronde |
| Levenswerk | volgens de trap op de kaart |
| Gele krachten | volgens de kaart |
| Overgebleven ideeën | enkel bij een gelijke stand |

---

## 11. De kaartensets naast elkaar

|  | Wingspan | De Academie |
|---|---|---|
| Kaarten | 170 | 170 |
| Punten per kaart, gemiddeld | 4,02 | 4,15 |
| Plaats voor eieren of boeken, gemiddeld | 2,85 | 2,79 |
| Kost 0 | 3 kaarten, 1,3 punten | 2 kaarten, 1,0 punten |
| Kost 1 | 50 kaarten, 2,4 punten | 44 kaarten, 2,7 punten |
| Kost 2 | 67 kaarten, 3,9 punten | 73 kaarten, 4,0 punten |
| Kost 3 | 50 kaarten, 5,9 punten | 51 kaarten, 5,8 punten |
| Bonuskaarten | 26 | 26 |
| Doelen per ronde | 16 | 16 |
