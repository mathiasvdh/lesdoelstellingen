# Linosneden van de denkers

Elk portret is een beschrijving in `denkers/gNN.mjs`. De tekenmachine maakt daar een SVG van 400 op 480 van: een hoofd in 3D, belicht van links vooraan, gesneden in drie vlakken (zwarte inkt, papier en een steunkleur) met fijne gutssneden in haar, baard en stof.

## Tekenen en kijken

```
node teken.mjs blad uit.png g04 --kolommen 5 --schaal .8        een hele groep op een blad
node teken.mjs blad uit.png 54,50,43 --kolommen 3 --schaal 1    losse nummers
node teken.mjs blad uit.png 54 --kolommen 1 --schaal 2 --raster   groot, met hulplijnen
node teken.mjs svg map alles                                    alle svg's (nummer-naam.svg)
```

Rekentijd: ongeveer 1 seconde per portret met 4 draden. In het spel is de kaart smal: enkel x 48 tot 352 is zeker te zien, en op tafel is het portret soms maar 60 beeldpunten breed. Wat op een blad met schaal .3 niet meer te herkennen is, is te klein.

## Een beschrijving

```js
54: {
  naam: 'Nietzsche',
  inkt: 'staal',                      // steunkleur
  huid: 'licht',                      // licht (standaard) | midden | donker
  kop: ['smal', 'oud', { gier: -20 }],   // gezichtstypes en losse maten, wat later staat wint
  ogen: { zwaar: .4 },  wenkbrauw: 'zwaar',  mond: { krul: .03 },  neus: {},
  rimpels: { voorhoofd: 2, frons: 1, kraai: 1, neuslip: 1, wang: 1 },
  haar: ['achterover', { lijn: 'inham' }],  haarkleur: 'donker',
  snor: ['hang', { dik: 1.3 }],  baard: ['vol', { lang: .2 }],
  hoed: ['muts', {}],  bril: 'rond',
  kleed: ['jas19', { jas: 'donker', vest: 'licht', das: 'zwart' }],  kraag: ['sjaal', {}],
  grond: ['schuin'],                  // losse sneden in de achtergrond
  motief: [['bergen'], ['ringen', { n: 1 }]],   // verwijst naar het kernbegrip op de kaart
}
```

Overal geldt: `'naam'` of `['naam', { afwijkingen }]`. `kraag`, `hoed`, `bril` en `motief` mogen een lijst zijn. Een functie mag ook: `hoed: (L, P, K) => [deel, ...]`, `motief: (S, K, k) => svg`, `voor: (k, S, K) => svg` (bovenop alles) of `gelaat: (k, S, K) => svg` (onder haar en baard).

**inkt** terracotta oker rood staal zee kastanje olijf pruim leem lavendel mos roze

**kop** `gier` draait het hoofd (-30 tot 30 graden, negatief kijkt naar links in beeld), `knik` (positief: kin omlaag), `rol`. Types:
smal breed rond hoekig mager vol lang kort voorhoofd vrouw jong oud neusgroot neushaak neusbreed neusklein neusrecht neuswip neusplat lipvol lipdun mondbreed mondklein kinspits kinbreed kinterug kinvooruit kuiltje brauwzwaar ooggroot oogsmal oogdiep oostazie afrika.
Losse maten (standaard in `STD` van `kit.mjs`, 1 = halve hoofdhoogte): `schedelB/H/Z` breedte, hoogte, diepte van de schedel; `voorhoofd` bolling; `slaap` ingevallen slaap; `brauw`, `brauwY`, `brauwZ` wenkbrauwboog; `kas` diepte oogkas; `oogX` halve afstand tussen de ogen; `fisB/fisH` oogspleet; `schuin` stand van de ogen; `wal` wallen; `plooi`; `neusY`, `neusZ`, `bult`, `wip`, `punt`, `vleugel`, `vleugelX`, `brugB`, `brugZ` neus; `wang`, `wangX`, `wangY`, `holte` wang; `juk`, `jukX`, `jukY` jukbeen; `mondY`, `mondB`, `lipBoven`, `lipOnder`, `lipZ`; `kaak`, `kaakX`, `kaakY`, `masseter`; `kinB`, `kinH`, `kinZ`, `kuil`; `halsR`, `adams`; `oorX`.

**licht** regelt waar het zwart en de steunkleur op de huid beginnen: `licht: { T1, TH, eiland }`.
- `T1` (standaard .15): lager geeft minder zwart. Lijkt de schaduw onder de neus op een snorretje, neem dan .03 tot .10.
- `TH` (standaard .36, bij een midden of donkere huid hoger): lager geeft een lichter, zachter gezicht.
- `eiland` (standaard [150, 230, 260]): hoe groot een los vlekje moet zijn om te blijven staan. Blijft er een lichte vlek op de wang in de schaduw, neem dan [150, 900, 900].

**ogen** `zwaar` (0-1 zware leden), `groot` niet, gebruik `kop: ['ooggroot']`, `blik: [x, y]` (max ± .02), `wal`, `plooi`.
**wenkbrauw** gewoon recht boog fijn zwaar frons zorg borstel, opties `dik hoger schuin haren licht`.
**haar** kaal kort scheiding(kant) middenscheiding achterover terugwijkend hoogvoorhoofd kuif(kant) golvend krullen wild kroes afro stoppels tonsuur krans kranskrul plukken halflang lang opgestoken gescheiden bob golfbob kortvrouw pony langvrouw pijpenkrullen, of `['pruik', { soort: 'rollen'|'kort'|'lang', rollen: 1-3 }]`. Opties: `lijn` (haarlijn: normaal laag punt inham hoog vrouw pony), `dik`, `hoog` (volume opzij en boven), `val: { tot, uit, dik, golf }` (hangend haar tot hoogte `tot`), `krul: { sterkte, freq }`, `bobbel: [maat, diepte]`, `bollen: [[x,y,z,rx,ry,rz], ...]`, `knot: 'boven'|'achter'|'hoog'|'laag'|[x,y,z]`.
**haarkleur** zwart donker grijs wit kleur blond. Snor en baard nemen ze over, tenzij je `tint` geeft.
**snor** gewoon dun vol hang lang krul borstel sikkel, opties `dik breed hoog lang`. **baard** stoppels kort vol lang sik ring rand, opties `lang breed punt dik:[boven,onder] krul bobbel`.
**bril** rond ovaal rechthoek hoorn kat piloot half smal, opties `b h dik y glas:'glans'|'donker'|null`.
**hoed** tulband{hoog,breed,n,kruis,punt,staart,rand} sluier wimpel kanten muts baret{kant} hoed{hoog,wijd,rond} band{y,helling,tint} bontmuts geleerde{vleugels,linten} hoorntjes kalot knot krans.
**kleed** pak{jas,hemd,vest,das:'stropdas|strik|open|geen',daskleur,revers:'smal|breed|sjaal',strepen} coltrui{trui,jas} trui{trui,kraagje,vhals} hemd{hemd,open,diep} jurk{stof,hals,wijd,hoog,naad,kraag:'bubi|kant',vierkant} jas19{jas,vest,das:'plastron|strik|zwart',daskleur} rok18{jas,vest,jabot} toga{mantel,tuniek,over:1|-1,bloot} mantel{mantel,tuniek} kruisgewaad{gewaad,rand,onder} kaftan{mantel,kleed,sjerp} pij{pij,mantel,scapulier} tabberd{tabberd,bont,onder}. Stofkleuren: donker kleur licht grijs zwart.
**kraag** molensteen plat bef sjaal{tint,los,kant} parels{laag,breed} kap{tint} (kap van een pij; geef de pij dan `kap: null`).
**grond** schuin schuinop lucht regen golf kring stralen leeg.
**motief** zie `motief.mjs`. Grote motieven staan achter het hoofd, kleine krijgen `{ x, y, r }`. Goede plekken voor kleine motieven: x rond 84-92 en 308-316, y 55-110, r 36-45. Grote motieven rond het hoofd: r hoogstens 150. Het hoofd beslaat ongeveer x 110-290, de schouders beginnen rond y 300.

## Waar je op let

1. Herkenbaar. Wat weten we over het uiterlijk: haarlijn, baard, bril, neus, vorm van het gezicht, kleding van de tijd? Voor wie geen authentiek portret bestaat, volgen we de gangbare voorstelling.
2. Waardig. Geen karikatuur. Trek geen kenmerk zo ver door dat het spot wordt, en al zeker geen kenmerk dat met afkomst te maken heeft.
3. Leesbaar. Eén duidelijk motief bij het kernbegrip, niets belangrijks achter het hoofd.
4. Verschillend. Buren in dezelfde groep mogen niet op elkaar lijken: wissel haar, kleding, houding (`gier` links of rechts) en inkt af.
5. Zonder stereotypen. Gebruik `neushaak` enkel als het portret van die persoon daar duidelijk om vraagt, en niet bij joodse of Arabische denkers.
6. Wit haar mag geen muts lijken: `licht` rond .62 en `afstand` 4.6 geven genoeg strengen. In een witte baard leest glans op de lip als tanden: zet `glans` op 0.
7. Net gesneden. Geen losse vlekjes op de huid, geen naden, geen stof die door haar steekt, geen witte ogen.
