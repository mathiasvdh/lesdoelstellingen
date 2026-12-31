# De Academie - Ontwerpdocument

## Bordspel met de mechanieken van Wingspan, vertaald naar de wereld van de filosofie

> Dit document komt uit het spel zelf (`node gereedschap/documenten.mjs` in de map `academie-3d`). De volledige regels staan in `spelregels.md`, alle kaarten in `denkers.md`.

---

## 1. Het concept

Spelers bouwen een **Academie** op. Ze stellen denkers aan, verzamelen ideeën, schrijven boeken en laten denkers elkaar citeren. In plaats van vogels in biotopen verzamelt de speler **filosofen** in drie vaardigheden: **Lezen**, **Schrijven** en **Spreken**. Het spel is een engine-builder: elke denker maakt een rij sterker.

| Eigenschap | Waarde |
|---|---|
| Aantal spelers | 1 tot 5 |
| Speelduur | 40 tot 70 minuten (schatting, nog te meten aan tafel) |
| Leeftijd | 14+ |
| Taal | Nederlands |
| Rondes | 4, met 8, 7, 6 en 5 beurten |

---

## 2. De kernmechanieken

| Wingspan | De Academie | Functie |
|---|---|---|
| Voedsel | **Ideeën** | waarmee je denkers betaalt |
| Eieren | **Boeken** | punten, en nodig om verder in een rij te komen |
| Biotopen | **Vaardigheden** (Lezen, Schrijven, Spreken) | de drie rijen van het bord |
| Vogels | **Denkers** | kaarten met een eigen kracht |
| Voederhuisje | **De Bibliotheek** | waar de ideeën vandaan komen |
| Kaarten trekken | **Dialoog** | nieuwe denkers leren kennen |
| Nestsoort | **Traditie** | voor doelen en levenswerken |
| Vleugelwijdte | **Geboortejaar** | voor Navolging en Kritiek |
| Kaarten onder een vogel | **Citeren** | 1 punt per kaart |
| Voedsel op een vogel | **Bewaren** | 1 punt per idee |
| Doel per ronde | **Denkrichting** | gemeenschappelijk doel |
| Bonuskaart | **Levenswerk** | eigen doel |
| Automa | **Automaat** | alleen spelen |

De volledige vergelijking staat in `analyse-wingspan-mapping.md`.

---

## 3. De vijf ideeën

| Symbool | Naam | Domein | Kleur |
|---|---|---|---|
| Weegschaal | Ethiek | recht, politiek, moraalfilosofie | goud |
| Oog | Waarneming | wetenschap, kennisleer | blauw |
| Spiegel | Identiteit | antropologie, existentialisme, mensbeeld | paars |
| Passer | Logica | structuur, taalfilosofie, wiskunde | groen |
| Sfeer | Metafysica | ontologie, het universele, kosmologie | wit |

### De Bibliotheek

- Vijf stenen met de vijf symbolen en een zijde met het Wilde Idee.
- Een gepakte steen blijft weg tot de Bibliotheek leeg is, zoals bij het voederhuisje.

---

## 4. Het spelersbord

### Lezen

> *"De ongelezen wereld is een onontgonnen wereld."*

- **Actie:** ideeën pakken uit de Bibliotheek
- **Opbrengst bij 0 tot 5 denkers:** 1, 1, 2, 2, 3, 3
- **Denkers die enkel hier passen:** 37, bijvoorbeeld Thales van Milete, David Hume, Peter Singer, Gilbert Ryle

### Schrijven

> *"Een filosoof zonder oeuvre is als een boom zonder wortels."*

- **Actie:** boeken leggen op denkers
- **Opbrengst bij 0 tot 5 denkers:** 2, 2, 3, 3, 4, 4
- **Denkers die enkel hier passen:** 35, bijvoorbeeld Plato, Voltaire, Michel Foucault, Anne Conway

### Spreken

> *"In de dialoog wordt de waarheid geboren."*

- **Actie:** nieuwe kaarten trekken
- **Opbrengst bij 0 tot 5 denkers:** 1, 1, 2, 2, 3, 3
- **Denkers die enkel hier passen:** 43, bijvoorbeeld Pythagoras, John Dewey, Nāgārjuna, Cornel West

---

## 5. De denkerskaarten

### Wat er op een kaart staat

- bovenaan de tekening van de denker, over de volle breedte
- een band in de kleur van de traditie, met de naam, de jaartallen, de geboorteplaats en het teken van de traditie
- een strook met de kost in ideeën, de rijen waar de denker past, het aantal boeken dat erop past en de punten
- de kracht in haar eigen kleur, kort zoals op een kaart van Wingspan: wanneer ze werkt, haar naam als ze er een heeft, wat je doet en een zin over de denker
- onderaan een filosofische vraag bij de denker

Klik je op de kaart, dan lees je het kernbegrip met het kernidee, het citaat, de uitleg, waar het citaat vandaan komt en de volledige geboorteplaats. Daar staan ook de kenmerken die meetellen voor een levenswerk, bijvoorbeeld "vrouw" of "schreef ook literair werk". Een kaart die meetelt voor jouw levenswerk, krijgt tijdens het spel een zegel.

De eerste versie had citaten. Veel daarvan waren verdacht of niet te controleren. Nu heeft elke kaart een nieuw citaat, met de bron erbij: 127 letterlijk, 34 naar de denker, 8 toegeschreven en 1 over de denker.

### Krachten

| Kleur | Naam | Aantal | Wanneer |
|---|---|---|---|
| bruin | Tijdens de beurt | 110 | Werkt telkens als je de rij van deze denker kiest. Bruine krachten in een rij werken van rechts naar links. |
| wit | Bij aanstelling | 34 | Werkt een keer, op het moment dat je deze denker aanstelt. |
| roze | Tijdgeest | 10 | Werkt tijdens de beurt van een ander, hoogstens een keer tussen twee van jouw beurten. |
| groenblauw | Einde van de ronde | 8 | Werkt na de laatste beurt van elke ronde, voor de denkrichting geteld wordt. |
| geel | Einde van het spel | 8 | Levert op het einde van het spel extra punten op. |

---

## 6. Spelverloop

| Ronde | Naam | Beurten per speler | Punten voor de eerste, tweede en derde |
|---|---|---|---|
| 1 | De Oudheid | 8 | 4, 1, 0 |
| 2 | De Middeleeuwen | 7 | 5, 2, 1 |
| 3 | De Verlichting | 6 | 6, 3, 2 |
| 4 | De Moderne Tijd | 5 | 7, 4, 3 |

Een speler doet per beurt een van vier acties: een denker aanstellen, Lezen, Schrijven of Spreken. Bij de laatste drie werken daarna de bruine krachten in die rij, van rechts naar links.

---

## 7. Punten

| Bron | Punten | Aandeel bij 4 computerspelers |
|---|---|---|
| Denkers | waarde op de kaart | 43,8% |
| Boeken | 1 per boek | 24,9% |
| Denkrichtingen | volgens je plaats | 10,3% |
| Citeren | 1 per kaart | 10,7% |
| Levenswerk | volgens de kaart | 6,7% |
| Bewaarde ideeën | 1 per idee | 3,0% |
| Gele krachten | volgens de kaart | 0,6% |

---

## 8. Denkrichtingen

Er zijn 8 tegels met twee kanten. Per spel gebruik je er 4.

| Doel | Wat telt |
|---|---|
| De Leeskring | Denkers in Lezen |
| De Leeszaal | Boeken in Lezen |
| De Schrijftafel | Denkers in Schrijven |
| Het Oeuvre | Boeken in Schrijven |
| Het Grote Debat | Denkers in Spreken |
| Het Gedrukte Woord | Boeken in Spreken |
| Diepe Gedachten | Boeken op contemplatieve denkers |
| De Contemplatieve Traditie | Contemplatieve denkers met minstens 1 boek |
| Het Laboratorium | Boeken op empirische denkers |
| De Analytische School | Empirische denkers met minstens 1 boek |
| Het Twistgesprek | Boeken op dialectische denkers |
| Kritische Massa | Dialectische denkers met minstens 1 boek |
| Het Wetboek | Boeken op normatieve denkers |
| De Ethische School | Normatieve denkers met minstens 1 boek |
| De Brede Academie | Reeksen van 1 boek in Lezen, Schrijven en Spreken |
| De Polymath | Denkers in heel je academie |

---

## 9. Levenswerken

| Levenswerk | Wat telt |
|---|---|
| Diep Denken | Denkers uit de contemplatieve traditie |
| De Empirist | Denkers uit de empirische traditie |
| De Dialecticus | Denkers uit de dialectische traditie |
| De Moralist | Denkers uit de normatieve traditie |
| Meester-Lezer | Denkers die enkel in Lezen kunnen staan |
| Meester-Schrijver | Denkers die enkel in Schrijven kunnen staan |
| Redenaar | Denkers die enkel in Spreken kunnen staan |
| De Rechtvaardige | Denkers met Ethiek in hun kosten |
| De Waarnemer | Denkers met Waarneming in hun kosten |
| Ken Jezelf | Denkers met Identiteit in hun kosten |
| De Logicus | Denkers met Logica in hun kosten |
| De Metafysicus | Denkers met Metafysica in hun kosten |
| De Stem van het Volk | Denkers met minder dan 4 punten |
| Kroniekschrijver | Denkers met Citeer in hun kracht |
| Vrij Onderzoek | Denkers met Out of the box denken, Kritiek of Navolging als kracht |
| De Boekenplank | Denkers met minstens 4 boeken |
| Bibliothecaris | Denkers met minstens 1 boek |
| Universeel Genie | Denkers in je kortste rij |
| De Verzamelaar | Kaarten in je hand op het einde |
| De Stad der Vrouwen | Vrouwen in je academie |
| Wereldburger | Denkers geboren buiten Europa, de VS en Canada |
| Dichters en Denkers | Denkers die ook literair werk schreven |
| Verboden Denkers | Denkers die vervolgd werden om politiek, geloof of afkomst |
| De Natuurfilosoof | Denkers die ook wiskundige, natuurwetenschapper of arts waren |
| De Klassieken | Denkers geboren voor 1600 |
| Tijdgenoten | Denkers geboren in 1900 of later |

---

## 10. Wie zit er in het spel

- 170 denkers, van Thales van Milete tot nu. De volledige lijst staat in `denkers.md`.
- Hoofdstuk 11 van de eerste versie noemde vier mogelijke uitbreidingen: oosterse, islamitische, Afrikaanse en politieke filosofie. Denkers uit die vier groepen zitten in het basisspel.
- De feiten zijn in december 2026 nagekeken met zoekresultaten op het web, niet in de boeken zelf. Wie nog leeft, moet je voor het drukken opnieuw nakijken.
- Van veel denkers uit de oudheid en de middeleeuwen bestaat geen portret dat tijdens hun leven gemaakt is. Hun beeld is een verbeelding.

---

## 11. De computerversie

- Draait in de browser, als een bestand, ook zonder internet.
- Drie terrassen in 3D: achteraan Lezen, in het midden Schrijven, vooraan Spreken. Naast het bord staan de Bibliotheek en de open kaarten.
- Het decor en het licht veranderen per ronde.
- In je eentje tegen 1, 2 of 3 computerspelers op drie niveaus, samen op een toestel, of online met een code.
- De computer en het spel aan tafel volgen dezelfde regels en kaarten. Enkel alleen spelen verschilt: aan tafel is er de Automaat, op de computer zijn er computerspelers.

---

## 12. Componentenlijst

De lijst staat in `spelregels.md` bij "In de doos". Tegenover de eerste versie zijn er 120 boek-fiches in plaats van 75: in de simulaties lagen er met 5 spelers vaak meer dan 75 op tafel.
