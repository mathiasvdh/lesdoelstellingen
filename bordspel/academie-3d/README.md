# De Academie 3D: broncode

Hier staat alles waaruit de app gemaakt wordt. De app zelf is een enkel bestand: `../app/index.html`. In `../app/denkers/` staan de tekeningen van de denkers op volle grootte. Zonder die map werkt het spel ook, met iets minder scherpe tekeningen. GitHub Pages zet de map `../app` online. De oude app staat in `../app/klassiek/`. Met `../app/manifest.webmanifest` en de pictogrammen ernaast kan je het spel op het beginscherm van een gsm zetten.

## Aan de slag

Nodig: [Node.js](https://nodejs.org) (gemaakt en getest met versie 22).

| Opdracht | Wat die doet |
|---|---|
| `npm install` | haalt de hulpmiddelen op, een keer nodig |
| `npm run build` | maakt `../app/index.html` |
| `npm test` | controleert of de regels, de krachten, de beurten en het online spelen nog kloppen |
| `npm run teksten -- bestand.xlsx` | zet de teksten uit een aangepaste Excel op de kaarten en maakt de app, de documenten en de Excel opnieuw |
| `npm run teksten:maak` | maakt `../kaartteksten/kaartteksten.xlsx` opnieuw, behalve als er nog teksten in staan die niet verwerkt zijn |
| `npm run documenten` | maakt de spelregels, de denkerslijst, de analyses, het verslag en de leerlingenhandleiding opnieuw |
| `npm run sim -- 4 1000 denker wingspan academie` | speelt 1000 partijen met 4 computerspelers in elk spel en toont de cijfers naast elkaar op het scherm |
| `npm run meten` | speelt alle partijen voor de documenten opnieuw en bewaart de cijfers in `sim/uitslagen/`; dat duurt een half uur of langer |

## Iets aanpassen

| Wat | Waar |
|---|---|
| Teksten op de kaarten | `../kaartteksten/kaartteksten.xlsx`, zie `../kaartteksten/README.md` |
| Jaren van een denker, en de basistekst op de kaart | `src/data/denkers.js` |
| Traditie, rij, kost, punten, boeken en kracht van een denker | `src/data/spelwaarden.js` |
| Denkrichtingen en levenswerken | `src/data/set.js` |
| Spelregels | `src/data/regels.js` |
| Hoe sterk de computers spelen | `src/spel/computer.js` |
| Alle uitleg in het spel: de tekens, de onderdelen van het scherm en de krachten | `src/data/uitleg.js`; het infovenster, de symbolenlijst in de Spelregels, de vraagtekens op het bord en de rondleiding halen hun tekst daar |
| Leerspel: de vaste start, de zetten van ronde 1 en de tekst van de tips | `src/data/leerspel.js` |
| Leerspel: wat de tips vanaf ronde 2 aanraden en hoe ze dat uitleggen | `src/spel/raad.js`, met de zinnen over elke kracht in `src/data/krachtzin.js` |
| Citaat, vraag, aanloop en bron op de kaarten | `src/data/citaten.json`, met ook de herkomst van de Nederlandse tekst |
| Proef met een andere grote kaart, te zien met `?kaart=A`, `?kaart=B` of `?kaart=B1` tot `?kaart=B5` achter het adres | `src/data/kaartproef.js` (de korte kracht, de zin bij de kracht en de vragen bij het citaat), met de uitleg in `../voorstellen-kaart/` |
| Tekeningen van de denkers | `../app/denkers/`, webp van 840 op 456 beeldpunten |
| Andere prenten | `../prenten/`, met in `prenten.json` welk bestand waarbij hoort |

Wat via de Excel veranderd is, staat in `src/data/eigen-teksten.json` en gaat voor op de basistekst. Voor de Excel is Python 3 nodig met `XlsxWriter` en `openpyxl` (`pip install XlsxWriter openpyxl`).

Vervang je een tekening of een prent, draai dan `python3 gereedschap/beelden.py` (vraagt Python 3 met `Pillow`) en daarna `npm run build`. In `prenten.json` staat bij elke denker ook waar het gezicht zit, van 0 (links) tot 1 (rechts). Kleine kaarten tonen dat deel van de tekening.

Pas je iets aan in `src/`, draai dan `npm test`, `npm run build`, `npm run documenten` en `npm run teksten:maak`. Pas de documenten niet met de hand aan: `spelregels.md`, `denkers.md`, `ontwerpdocument.md`, `analyse-wingspan-mapping.md`, `balans-analyse.md`, `vergelijking-wingspan.html` en `playtest/handleiding-leerlingen.html` worden telkens overschreven.

Verander je spelwaarden, dan kloppen de metingen in `sim/uitslagen/` niet meer. Draai dan `npm run meten` en daarna `npm run documenten`. Verander je de spelmotor, meet dan ook Wingspan opnieuw: `npm run meten -- wingspan`.

## Het bord

Bij Instellingen kiest elke speler een bord: Schetsboek, Drie plekken, Stof en papier of Effen. Welk bord iemand ziet die niets koos, staat bij `STANDAARDBORD` in `src/scene/bordstijlen.js`. Daar staat ook hoe een lege plaats eruitziet. Met `?bord=0`, `1`, `2` of `3` achter het adres toon je een bord zonder de keuze te bewaren. De beelden en de uitleg staan in `../voorstellen-bord/`.

De geschilderde borden zitten in `../app/bord/`. `npm run build` zet het standaardbord in de app zelf. De andere worden pas opgehaald als iemand ze kiest. Met `npm run build -- --met-borden --uit proef.html` krijg je een los bestand waar alle borden in zitten.

Je maakt de tekeningen opnieuw met `python3 gereedschap/bord/maak.py werkmap` (vraagt `g++` en Python 3 met `numpy`, `scipy`, `opencv-python` en `Pillow`, en voor de achtergronden Playwright). De vormen staan in `motor.cpp`, de kleuren en patronen in `plekken.py`, `schets.py`, `kleden.py` en `achtergrond.py`, de verf in `schilder.py`. De schermbeelden en de kleine beelden bij Instellingen maak je daarna met `node gereedschap/bord/beelden.cjs`. Veranderde er een klein beeld, voeg het dan toe met `python3 gereedschap/beelden.py` en bouw opnieuw.

## Handleiding

De schermbeelden in de handleiding maak je met `node gereedschap/handleiding/beelden.cjs`. Daarvoor is [Playwright](https://playwright.dev) met Chromium nodig.

## Mappen

| Map | Inhoud |
|---|---|
| `src/engine` | de spelmotor, voor De Academie en voor Wingspan |
| `src/data` | denkers, krachten, doelen en spelregels |
| `src/bots` | de computerspelers |
| `src/spel` | een partij: beurten, wat een speler mag zien, alleen spelen |
| `src/scene` | de 3D-tafel en de borden |
| `src/ui` | kaarten, knoppen en vensters |
| `src/net` | samen online spelen |
| `src/audio` | geluid en voorlezen |
| `sim` | simulaties, met Wingspan en de oude app als vergelijking |
| `gereedschap` | maakt documenten en iconen, en pakt de tekeningen in |
| `test` | testen |

Naast deze map staan nog bestanden van de oude versie: `../kaarten.json`, `../rebalance.js`, `../rebalance.py`, `../analyze_cards.py` en `../app/rebalance.py`. Het spel gebruikt ze niet meer.
