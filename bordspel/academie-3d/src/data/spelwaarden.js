// De 170 denkers: spelwaarden. Eén regel per denker, velden gescheiden door |
//
// 1 id
// 2 traditie   C contemplatief, E empirisch, D dialectisch, N normatief, X eclectisch (telt als elke traditie)
// 3 rijen      L Lezen, S Schrijven, P Spreken
// 4 kosten     W ethiek, O waarneming, I identiteit, L logica, M metafysica, ? naar keuze
//              een streepje = gratis, een schuine streep = één van beide ideeën
// 5 punten     zegt niets over hoe belangrijk een denker is: het houdt het spel in evenwicht
// 6 boeken     hoeveel boeken er op deze kaart passen
// 7 kracht     in korte code, zie krachten.js
// 8 waarom     de link tussen de kracht en de denker
export const SPELWAARDEN = `
1|E|L|O|2|1|wit extra L|Thales opent de rij. Na hem durven ook anderen naar een verklaring te zoeken.
2|C|L|M?|2|1|geel rij L|Volgens oude bronnen tekende hij een wereldkaart. Hoe meer je leest, hoe verder die van jou reikt.
3|C|P|L|3|0|trek 1|Zijn volgelingen vormden een hechte gemeenschap.
4|D|L|M|3|1|hergooi|Alles stroomt: de Bibliotheek ligt er telkens anders bij.
5|C|L|M|3|1|+M|Voor Parmenides verandert er niets: je krijgt telkens hetzelfde idee.
6|D|P|WL?|6|0|boek>ideeen 2|In Plato's Phaedrus noemt Socrates het levende gesprek beter dan een geschreven tekst.
7|C|S|WLM|5|4|navolging|Whitehead noemde de Europese filosofie een reeks voetnoten bij Plato.
8|X|S|OL?|4|5|boek *|Hij ordende de kennis van zijn tijd, van dieren tot staten.
9|N|P|-|1|1|*>trek 2|Volgens de verhalen gooide Diogenes weg wat hij niet nodig had, zelfs zijn beker.
10|N|P|W|2|4|trek 1|In zijn tuin waren ook vrouwen en slaven welkom.
11|N|P|W/L|3|3|wit extra P|Na Zeno volgden eeuwen stoïcijnen.
12|N|P|WL|3|4|citeer>trek|Hij gaf de Griekse filosofie door in het Latijn.
13|C|S|WI|5|2|roze S boek C|Seneca schreef brieven om zijn vriend Lucilius beter te leren leven.
14|N|LP|W|2|1|geel hand 4|Maak je enkel druk om wat je zelf in de hand hebt.
15|N|LS|WI|4|3|blauw boek hier|Hij onderzocht zichzelf telkens opnieuw, al schrijvend.
16|C|L|M?|5|3|wit alle M|Alles stroomt voort uit het Ene.
17|E|P|OLM|7|1|onderzoek L|Ze gaf les in wiskunde en sterrenkunde.
18|C|S|IMW|5|4|navolging|Middeleeuwse denkers bouwden eeuwenlang op hem voort.
19|D|LS|LW|3|3|citeer>boek|Boëthius gaf de logica van Aristoteles door aan de middeleeuwen.
20|C|L|LM?|6|2|wit levenswerk|Zijn hele bewijs steunt op één begrip.
21|D|P|LM|3|3|citeer>trek|Sic et non zet uitspraken die elkaar tegenspreken naast elkaar.
22|E|LS|LM|3|4|citeer>L/M|Hij legde Aristoteles uit. In christelijk Europa noemde men hem daarom de Commentator.
23|N|S|WM?|4|4|wit boekelk N|Hij ordende de joodse wet in een werk van veertien boeken.
24|D|S|WLM|6|4|navolging|Zijn Summa was eeuwenlang een vertrekpunt voor latere denkers.
25|E|L|LM|4|3|roze LL bewaar L|Telkens als iemand logisch redeneert, komt zijn scheermes van pas.
26|N|SP|WO?|6|2|wit alle O|Hij wou kijken naar hoe mensen werkelijk zijn.
27|X|LSP|WI|3|4|verplaats|Erasmus reisde een groot deel van zijn leven door Europa.
28|N|LSP|W|4|2|elkbib|Op het eiland Utopia bestaat geen privébezit.
29|X|LS|OI|2|4|citeer>O/I|Zijn essays zitten vol citaten van andere schrijvers.
30|E|S|OOL|6|3|onderzoek O|Kennis bouw je op uit waarnemingen en proeven.
31|N|S|WL?|6|3|wit levenswerk|De Leviathan is het ontwerp van een hele staat.
32|C|L|IL?|6|3|navolging|Veel latere denkers beginnen bij zijn twijfel.
33|C|L|LMW|7|2|bib L/M|In de Ethica bewijst Spinoza zijn stellingen stap voor stap, zoals in de meetkunde.
34|X|S|LM|2|6|boek hier|Leibniz liet meer dan honderdduizend bladzijden na.
35|C|LS|LMO|6|2|onderzoek M|Pascal dacht na over kansen. Dus: gooi.
36|E|L|OWI|7|3|blauw +O|Ervaring vult het onbeschreven blad, ronde na ronde.
37|E|LSP|O/M|4|2|geel idee 4|Voor Berkeley bestaan de dingen om ons heen uit ideeën.
38|E|L|OIL|5|4|bib O bewaar|Door gewoonte verwachten we telkens hetzelfde.
39|D|S|WIO|4|5|wit boekelk D|Voltaire schreef toneel, romans, pamfletten en duizenden brieven.
40|N|LSP|WI|5|3|boek>ideeen 1|Zijn boeken werden verbrand, zijn ideeën leefden verder.
41|N|P|WOL|6|2|wit verdeel|Verdeel de macht, dan houdt ze zichzelf in evenwicht.
42|X|S|OLW|4|5|wit boekelk rij|Aan de Encyclopédie werkten meer dan honderd auteurs mee.
43|N|LS|WLM|4|4|geel kortste 2|Kant schreef drie Kritieken: over weten, handelen en oordelen. Hou jouw drie rijen in evenwicht.
44|E|P|WO|4|2|roze S boek E|De onzichtbare hand: als anderen produceren, win jij mee.
45|N|S|WI|4|3|allen boek N|Ze pleitte voor scholen waar meisjes en jongens, arm en rijk, samen leren.
46|C|LP|I|1|2|+I|Voor Fichte begint alle kennis bij het Ik.
47|C|S|IM|4|3|wit extra S|Als student deelde hij een kamer met Hegel.
48|D|S|ILM|5|4|citeer>L/M|Wat eerst tegenover elkaar stond, wordt opgenomen in iets nieuws.
49|C|SP|IM|4|2|I>stapel 2|Wie zijn verlangen even loslaat, vindt rust.
50|D|S|WOI|6|3|kritiek|Marx nam de economen en filosofen voor hem onder vuur.
51|D|S|WO|4|3|wit extra S|Zonder Engels waren deel II en III van Het kapitaal er niet gekomen.
52|N|L|WOL|7|3|allen +O|Laat meningen vrij botsen, dan leert iedereen bij.
53|C|LSP|IM|4|4|herhaal|In 1843 verscheen ook zijn boek De herhaling.
54|X|LSP|IW?|4|4|herhaal|De eeuwige terugkeer: alles komt opnieuw.
55|E|L|LO|5|2|onderzoek L|Peirce zag denken als onderzoek dat zichzelf blijft verbeteren.
56|E|P|IO|5|3|onderzoek I|Hij richtte aan Harvard een van de eerste psychologische labo's in.
57|E|P|OW?|7|3|allen trek|Democratie leer je door samen te doen.
58|C|LS|OI|2|6|boek hier|Husserl liet ongeveer 40 000 bladzijden aantekeningen na.
59|C|L|MI?|6|3|wit levenswerk|Zijn en tijd bleef onvoltooid: het tweede deel verscheen nooit.
60|C|SP|IW?|4|4|boek *|Filosofie, romans, toneel: Sartre schreef in veel genres.
61|N|S|WI?|6|3|kritiek|Ze onderzocht wat filosofen en schrijvers voor haar over vrouwen beweerden.
62|C|LSP|IM|3|3|hergooi|Sisyphus rolt de steen telkens opnieuw naar boven.
63|N|P|WIO|6|3|roze P trek|Politiek ontstaat waar mensen samen spreken en handelen.
64|X|SP|LI|1|2|boek>trek 2|Later verwierp Wittgenstein een groot deel van zijn eerste boek.
65|E|L|LLW|5|5|wit extra L|Russell moedigde de jonge Wittgenstein aan om filosoof te worden.
66|E|L|L|3|2|+L|Frege bedacht een nieuwe schrijfwijze voor de logica.
67|C|S|LMO|5|3|wit extra S|Aan de Principia Mathematica werkte hij met zijn vroegere student Russell.
68|E|L|OL|5|2|kritiek|Wie een theorie echt wil testen, probeert ze te weerleggen.
69|E|L|LO|5|2|wit levenswerk|Met de Wiener Kreis droomde hij van een taal voor alle wetenschappen.
70|E|LS|LO|4|3|geel citaten 2 5|Onze kennis is een web: alles hangt samen.
71|D|SP|IWM|6|3|kritiek|Adorno bleef zoeken naar wat er niet klopt in een samenleving.
72|D|P|W|2|3|wit extra P|Horkheimer bracht denkers uit verschillende vakken samen in zijn instituut.
73|D|P|W/I|3|3|trek 2 weg 1|Volgens Marcuse zijn veel van onze behoeften aangepraat. Welke laat je los?
74|D|P|WL?|7|3|allen trek|In een vrij gesprek krijgt iedereen het woord.
75|D|S|OIW|6|3|kritiek|Foucault doorzocht archieven om te zien hoe ons idee van normaal gedrag ontstond.
76|D|LS|I?|3|4|citeer>I/L|Derrida schreef bijna altijd in de marge van andere teksten.
77|X|LSP|M?|4|4|herhaal|Een van zijn hoofdwerken heet Verschil en herhaling.
78|D|P|I|2|3|trek 2 weg 1|Liever veel kleine verhalen dan een groot verhaal.
79|D|SP|W|3|3|blauw +W|Aan het einde telt hoe solidair je bent.
80|D|P|I/M|3|4|roze jaag bib|Žižek laat ideeën graag botsen, ook die van anderen.
81|C|L|OI|5|2|bib O/I|Waarnemen doe je met heel je lichaam.
82|N|P|WI|6|2|roze A2 +W|Een nieuw gezicht doet een beroep op jou.
83|D|S|IM|4|3|citeer>boek|We begrijpen ons leven door er een verhaal van te maken.
84|D|P|I|2|3|citeer>trek|Begrijpen is een gesprek met een tekst.
85|X|L|WM|4|2|bib W bewaar|Maak je hoofd leeg en geef al je aandacht aan wat er voor je ligt.
86|N|P|WL?|7|2|minste P trek|Een ongelijke verdeling moet de minst bedeelden vooruithelpen.
87|N|S|LW|3|3|geel boekenhier|Wat je eerlijk verworven hebt, is volgens Nozick van jou.
88|N|S|WI?|7|2|minste S boek|Kijk of iedereen echt de kans krijgt om zich te ontplooien.
89|N|L|WO|7|2|allen +W|Gelijke belangen tellen even zwaar, ook die van een vreemde.
90|X|LSP|I?|4|3|herhaal|Gender ontstaat door het telkens opnieuw te doen.
91|N|S|WI|2|6|boek hier|Naast haar filosofie schreef ze 26 romans.
92|N|S|WL|4|2|boek>boeken 2|Mag je er één opofferen om er meer te redden?
93|E|LS|LI|3|3|citeer>boek|Zij vertaalde de Filosofische onderzoekingen van haar leermeester Wittgenstein in het Engels.
94|D|LP|WI|4|2|bib W/I|Fanon koos als arts en als schrijver partij voor wie onderdrukt werd.
95|D|S|W?|3|5|boek hier|In de gevangenis vulde hij ongeveer dertig schriften.
96|D|P|WIO|6|2|wit levenswerk|Tot het einde bleef ze werken aan een andere samenleving.
97|N|LSP|W?|4|3|verplaats|Confucius trok jaren rond langs verschillende hoven.
98|C|L|-|1|1|bib M|Zonder te forceren neem je wat er toevallig ligt.
99|C|LSP|M/I|4|3|*>*|De dromer wordt een vlinder, de vlinder een dromer.
100|D|P|LM|6|2|L>stapel 2|Laat een vast idee los en er komt ruimte vrij.
101|E|P|O|2|4|trek 2 weg 1|Al-Kindi zocht waarheid bij elk volk.
102|C|LP|LM|3|4|citeer>trek|Hij schreef commentaren op bijna de hele logica van Aristoteles.
103|C|LS|OML|6|3|navolging|Zijn Canon van de geneeskunde was eeuwenlang een handboek.
104|C|P|OM|5|3|O>stapel 2|Een tijdlang vertrouwde hij zijn zintuigen niet meer.
105|C|LSP|OM|5|3|verplaats|Bruno zwierf van stad naar stad door heel Europa.
106|E|L|OL?|7|2|onderzoek O|Hij keek zelf door de telescoop.
107|N|LS|W?|4|2|geel boeken 4|Bentham telt alles op om te zien hoeveel geluk er is.
108|N|S|WI|4|3|wit extra S|Volgens John Stuart Mill was Over vrijheid hun gezamenlijke werk.
109|C|LSP|IM|6|2|allen +M|In de natuur kan iedereen inzicht vinden.
110|C|L|O|2|3|bewaar O|Jarenlang noteerde hij wat hij in de natuur zag.
111|E|LSP|O|2|3|blauw +*|In de grote stad blijven de prikkels komen.
112|E|P|WOL|6|3|wit levenswerk|Wetenschap als beroep vraagt toewijding, schreef Weber.
113|E|L|O|2|1|bewaar L|Atomen kan je niet zien: Democritus beredeneerde ze.
114|D|LSP|OM|3|1|geel tradities|Vier elementen vormen samen alles wat er is.
115|E|LSP|M|4|1|verplaats|Xenophanes trok als dichter rond in de Griekse wereld.
116|D|P|I/L|4|1|boek>ideeen 1|Volgens oude bronnen werden zijn boeken in Athene verbrand.
117|D|P|L|3|1|trek 1|Met zijn woorden maakte hij indruk op het publiek in Athene.
118|C|LSP|M|2|3|bewaar M|De groenkracht laat alles langzaam groeien.
119|N|S|WI|4|4|citeer>boek|Elke vrouw die ze noemt, is een steen in haar stad.
120|D|L|MML|6|2|wit levenswerk|Hoe meer je leert, hoe beter je ziet dat je de waarheid nooit helemaal kent.
121|E|LSP|WO?|5|3|verplaats|Hij diende heersers van Granada tot Caïro.
122|C|S|M|2|3|blauw boek hier|Haar boek verscheen pas na haar dood.
123|C|L|M|4|2|roze A0 +M|Wat anderen doen, is telkens enkel de aanleiding.
124|E|L|O|2|3|+O|Vertrouw op wat je ziet, ook als een filosoof eraan twijfelt.
125|N|S|WL|5|2|wit levenswerk|Zelfs ondergedoken schreef hij over de vooruitgang.
126|N|P|WI|5|2|roze S boek N|Ze schreef haar verklaring als antwoord op die van de mannen.
127|E|L|O|2|4|bewaar O|Stap voor stap verzamelt de wetenschap feiten en zoekt er vaste wetten in.
128|E|LS|OW|3|4|citeer>boek|Ze maakte van het lange werk van Comte een leesbaar boek.
129|X|P|I?|5|1|wit alle I|De enige neemt wat hij het zijne kan maken.
130|X|S|IM|3|4|boek *|In zijn romans krijgt elk personage een eigen stem.
131|C|LP|M?|4|3|blauw bewaar M|Beleefde tijd stapelt zich op.
132|E|L|LO|4|3|bib O/L|Voor Ayer heeft een zin enkel betekenis als je hem met waarneming of logica kan nagaan.
133|E|L|L|2|3|wit extra L|Ryle was de leermeester van Ayer en Dennett.
134|E|P|LLM|7|1|wit levenswerk|Er zijn meer mogelijke werelden. Welke kies jij?
135|X|P|L|3|2|boek>trek 2|Hij durfde zijn eigen standpunten te herzien.
136|E|L|IL|5|2|bib L|Ga ervan uit dat een ander redelijk denkt, dan begrijp je elkaar.
137|E|SP|O?|2|3|ververs+trek|Paradigmaverschuiving: het hele kader wordt vervangen.
138|E|P|O/I|3|3|trek 2 weg 1|Onze hersenen maken tegelijk verschillende versies van wat er gebeurt.
139|E|L|LO?|5|3|wit +3 L|Een kind krijgt van bij de geboorte veel aanleg voor taal mee.
140|X|P|W/I|3|3|wit extra P|Voor West lijkt democratie op jazz: je laat je stem horen en luistert naar anderen.
141|N|P|WI|6|3|allen trek|Lesgeven is voor haar een weg naar vrijheid, voor iedereen.
142|D|SP|IO|3|3|citeer>trek|Ze maakte Derrida bekend bij Engelstalige lezers.
143|D|LSP|IO|4|3|verplaats|Said voelde zich zijn leven lang tussen twee werelden.
144|C|S|IW|4|3|allen boek C|Je wordt jezelf door de erkenning van anderen.
145|N|S|WMI|6|3|kritiek|Om de moraal van nu te begrijpen, ging hij terug in de tijd.
146|D|P|W/L|3|3|wit trek 2|Zijn lessen staan gratis online en trokken een groot publiek.
147|N|L|WO?|7|2|minste L bib|Kijk eerst naar wie het minst vrij is om te kiezen.
148|N|LSP|W?|6|3|allen trek|Wereldburgers blijven met elkaar in gesprek.
149|D|SP|IM?|6|2|kritiek|In Speculum leest ze Plato en Freud opnieuw, tegen de draad in.
150|D|S|IL|3|4|citeer>I|Elke tekst bestaat uit andere teksten.
151|E|P|OI|5|3|onderzoek I|Haraway verbindt biologie met vragen over wie we zijn.
152|D|P|M|3|3|blauw trek 1|Geen enkele uitleg is de laatste.
153|C|L|LMO|6|2|onderzoek M|Met kansrekening onderzoekt hij of God waarschijnlijk bestaat.
154|C|P|LM|5|2|wit levenswerk|Zijn hele loopbaan lang keerde hij terug naar één vraag: is geloven redelijk?
155|X|LSP|OM?|6|3|wit levenswerk|Hij wou kennis uit verschillende vakken samenbrengen in wereldbeelden.
156|D|LSP|I|2|4|blauw +*|Volgens Han komen nieuwe ideeën pas als je tot rust komt.
157|D|S|WML|6|2|wit levenswerk|Zijn project Homo sacer groeide uit tot negen boeken.
158|E|LSP|O|3|2|roze jaag bib|Latour ging kijken hoe anderen onderzoek doen.
159|D|P|LM?|6|3|wit ververs+trek|Een gebeurtenis breekt de gewone orde open.
160|N|P|W?|6|2|allen +W|Afrika staat sterker als alle landen samen vooruitgaan.
161|N|LP|W|2|3|citeer>W|Mencius bouwde verder op Confucius.
162|N|P|W|2|3|trek 1|Zijn leerling Li Si hielp om van China één rijk te maken.
163|C|L|LM|4|3|bewaar M|Volgens hem is elk ding uniek. Wat uniek is, bewaar je goed.
164|E|LS|OL|5|2|onderzoek O|Redeneren volstaat niet: probeer het uit.
165|N|LSP|M/W|4|2|elkbib|In de Zonnestad is alles van iedereen.
166|X|P|M|2|2|citeer>trek|Meer dan 400 van zijn 900 stellingen haalde hij bij andere denkers.
167|X|S|IM|5|3|wit levenswerk|Aan haar laatste werk, over de geest, schreef ze meer dan twintig jaar.
168|C|L|I|3|3|roze LI bewaar I|Empathie: je krijgt mee wat een ander beleeft.
169|N|LSP|W/I|3|3|wit extra *|Wie iets echt weet, handelt er meteen naar.
170|X|SP|LI|1|4|citeer>trek|Elk boek praat met andere boeken.
`;
