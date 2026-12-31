# Kaartteksten

In `kaartteksten.xlsx` staan de teksten van De Academie die je zelf kan aanpassen: die van 170 denkers, 26 levenswerken en 16 denkrichtingen. Pas je een tekst aan en laad je het bestand hier op, dan komt je tekst in het spel. Kosten, punten en spelregels blijven gelijk.

## Zo doe je het

1. Klik op `kaartteksten.xlsx` en haal het bestand op met de knop **Download raw file** (pijltje naar beneden).
2. Pas in Excel de witte cellen aan en bewaar het bestand. Het blad *Zo werkt het* toont welke kolom waar op de kaart staat.
3. Kom terug naar deze map. Klik op **Add file**, dan op **Upload files**, en sleep het bestand in het vak.
4. Klik op **Commit changes**.

Bovenaan de pagina vind je het tabblad **Actions**. Bij *Kaartteksten verwerken* zie je hoe ver het staat. Klik op die regel voor het verslag:

- **groen vinkje**: het bestand is verwerkt. Het verslag toont welke teksten veranderd zijn. Kort daarna staan ze online.
- **rood kruisje**: er is niets veranderd. Het verslag zegt welke cel je moet nakijken. Verbeter ze en laad het bestand opnieuw op, met dezelfde naam.

Je kan het bestand ook aan Claude geven, in het gesprek over het spel, met de vraag om je kaartteksten te verwerken.

## Goed om te weten

- Na het verwerken staat hier een nieuw `kaartteksten.xlsx` met je teksten erin. De gele cellen zijn dan weer wit. Werk daarin verder.
- Het bestand mag een andere naam hebben. Na het verwerken blijft enkel `kaartteksten.xlsx` over.
- Laad je een ouder bestand op, dan tellen enkel de teksten die je daarin veranderd hebt (geel of oranje). Waar een cel wit is, blijft de tekst die nu in het spel staat.
- Een oude tekst terug? Klik op `kaartteksten.xlsx` en dan op **History**, en haal een vroegere versie op. Kopieer de tekst naar het bestand van nu. Wil je alles uit die versie terug, kies er dan op het blad *Zo werkt het* bij "Dit komt in het spel" voor "Alle cellen van dit bestand", en laad ze op. Staat die keuze er niet, neem dan de versie erboven.
- Iedereen kan deze map bekijken. Zet dus geen namen van leerlingen in het bestand.
- Het citaat, de vraag, de zin onder de kracht en de bron staan niet in de Excel. Je vindt ze in `../academie-3d/src/data/citaten.json`.
- Op de kaart staat een kracht korter dan in de kolom *Tekst van de kracht*. Pas je die tekst aan, dan komt jouw tekst voluit op de kaart.
- De voorbeeldkaart op het blad *Zo werkt het* en de schermbeelden in de leerlingenhandleiding tonen de oorspronkelijke teksten.

## Voor wie met de broncode werkt

Het verwerken gebeurt in `../academie-3d/gereedschap/kaartteksten.mjs`, op GitHub gestart door `.github/workflows/kaartteksten.yml`. Zelf doen kan ook, in de map `../academie-3d`:

```bash
npm run teksten -- ../kaartteksten/kaartteksten.xlsx
```

Eerst enkel kijken wat er zou veranderen:

```bash
node gereedschap/kaartteksten.mjs lees ../kaartteksten/kaartteksten.xlsx
```
