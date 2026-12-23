# De Academie 3D: broncode

Hier staat alles waaruit de app gemaakt wordt. De app zelf is een enkel bestand: `../app/index.html`. GitHub Pages zet dat bestand online. De eerste versie van de app staat in `../app/klassiek/`. Met `../app/manifest.webmanifest` en de pictogrammen ernaast kan je het spel op het beginscherm van een gsm zetten; de pictogrammen komen van `gereedschap/icoon.cjs`.

## Aan de slag

Nodig: [Node.js](https://nodejs.org) (gemaakt en getest met versie 22).

| Opdracht | Wat die doet |
|---|---|
| `npm install` | haalt de hulpmiddelen op, een keer nodig |
| `npm run build` | maakt `../app/index.html` |
| `npm test` | controleert of de regels, krachten en beurten nog kloppen |
| `npm run documenten` | maakt de spelregels, de denkerslijst, de analyses, het verslag en de leerlingenhandleiding opnieuw |
| `npm run sim -- 4 1000 denker wingspan academie` | speelt 1000 partijen met 4 computerspelers in elk spel en zet de cijfers naast elkaar |

## Iets aanpassen

| Wat | Waar |
|---|---|
| Jaren, herkomst, kernwerk en kernidee van een denker | `src/data/denkers.js` |
| Traditie, rij, kost, punten, boeken en kracht van een denker | `src/data/spelwaarden.js` |
| Paradigmaverschuivingen en levenswerken | `src/data/set.js` |
| Spelregels | `src/data/regels.js` |
| Hoe sterk de computers spelen | `src/spel/computer.js` |
| Rondleiding | `src/ui/rondleiding.js` |
| Portretten | `gereedschap/lino/denkers/`, zie `gereedschap/lino/HANDLEIDING.md` |

Draai daarna `npm test`, `npm run build` en `npm run documenten`. Pas de documenten niet met de hand aan: `spelregels.md`, `denkers.md`, `ontwerpdocument.md`, `analyse-wingspan-mapping.md`, `balans-analyse.md`, `vergelijking-wingspan.html` en `playtest/handleiding-leerlingen.html` worden telkens overschreven.

Verander je spelwaarden, dan kloppen de metingen in `sim/uitslagen/` niet meer. Meet dan opnieuw met `npm run sim`.

De schermbeelden in de handleiding maak je met `node gereedschap/handleiding/beelden.cjs`. Daarvoor is [Playwright](https://playwright.dev) met Chromium nodig.

## Mappen

| Map | Inhoud |
|---|---|
| `src/engine` | de spelmotor, voor De Academie en voor Wingspan |
| `src/data` | denkers, krachten, doelen en spelregels |
| `src/bots` | de computerspelers |
| `src/spel` | een partij: beurten, wat een speler mag zien, alleen spelen |
| `src/scene` | de 3D-tafel |
| `src/ui` | kaarten, knoppen en vensters |
| `src/net` | samen online spelen |
| `sim` | simulaties, met Wingspan en de eerste app als vergelijking |
| `gereedschap` | maakt documenten, iconen en portretten |
| `test` | testen |
