# Kaartteksten

In `kaartteksten.xlsx` staan alle teksten op de kaarten van De Academie: 170 denkers, 26 levenswerken en 16 paradigmaverschuivingen. Pas je een tekst aan en laad je het bestand hier op, dan komt je tekst in het spel. Kosten, punten en spelregels blijven gelijk.

## Zo doe je het

1. Klik op `kaartteksten.xlsx` en haal het bestand op met de knop **Download raw file** (pijltje naar beneden).
2. Pas in Excel de witte cellen aan en bewaar het bestand. Het blad *Zo werkt het* toont welke kolom waar op de kaart staat.
3. Kom terug naar deze map. Klik op **Add file**, dan op **Upload files**, en sleep het bestand in het vak.
4. Klik op **Commit changes**.

Bovenaan de pagina vind je het tabblad **Actions**. Bij *Kaartteksten verwerken* zie je hoe ver het staat:

- **groen vinkje**: je teksten staan in het spel en gaan online;
- **rood kruisje**: er is niets veranderd. Klik op de regel en lees het verslag. Daarin staat welke cel je moet nakijken. Verbeter ze en laad het bestand opnieuw op.

Je kan het bestand ook aan Claude geven, in het gesprek over het spel, met de vraag om je kaartteksten te verwerken.

## Goed om te weten

- Na het verwerken staat hier een nieuw `kaartteksten.xlsx` met je teksten erin. De gele cellen zijn dan weer wit.
- Het bestand mag een andere naam hebben. Na het verwerken blijft enkel `kaartteksten.xlsx` over.
- Werk je verder in een ouder bestand, dan komt enkel wat je daarin veranderde in het spel.
- Een oude versie terughalen kan via **History**.

## Voor wie met de broncode werkt

Het verwerken gebeurt in `../academie-3d/gereedschap/kaartteksten.mjs`, op GitHub gestart door `.github/workflows/kaartteksten.yml`. Zelf doen kan ook, in de map `../academie-3d`:

```bash
npm run teksten -- ../kaartteksten/kaartteksten.xlsx
```

Eerst enkel kijken wat er zou veranderen:

```bash
node gereedschap/kaartteksten.mjs lees ../kaartteksten/kaartteksten.xlsx
```
