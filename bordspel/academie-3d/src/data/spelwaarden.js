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
1|E|L|O|2|1|wit extra L|Na Thales zochten ook anderen naar de oorsprong van alles.
2|C|L|M?|2|1|geel rij L|Volgens oude bronnen tekende hij een wereldkaart.
3|C|P|L|3|0|trek 1|Zijn volgelingen vormden een hechte gemeenschap.
4|D|L|M|3|1|hergooi|Volgens Heraclitus verandert alles voortdurend.
5|C|L|M|3|1|+M|Parmenides vertrouwde het denken meer dan de zintuigen.
6|D|P|WL?|6|0|boek>ideeen 2|In Plato's Phaedrus noemt Socrates het levende gesprek beter dan een geschreven tekst.
7|C|S|WLM|5|4|navolging|Whitehead noemde de Europese filosofie een reeks voetnoten bij Plato.
8|X|S|OL?|4|5|boek *|Hij ordende kennis over dieren, staten en sterren.
9|N|P|-|1|1|*>trek 2|Volgens de verhalen gooide Diogenes zelfs zijn beker weg.
10|N|P|W|2|4|trek 1|In zijn tuin waren ook vrouwen en slaven welkom.
11|N|P|W/L|3|3|wit extra P|Zeno kreeg nog eeuwenlang volgelingen: de stoïcijnen.
12|N|P|WL|3|4|citeer>trek|Hij gaf de Griekse filosofie door in het Latijn.
13|C|S|WI|5|2|roze S boek C|Seneca schreef brieven om een vriend beter te leren leven.
14|N|LP|W|2|1|geel hand 4|Volgens Epictetus heb je enkel je oordelen en keuzes in de hand.
15|N|LS|WI|4|3|blauw boek hier|Hij onderzocht zichzelf telkens opnieuw, al schrijvend.
16|C|L|M?|5|3|wit alle M|Volgens Plotinus verlangt alles terug naar zijn oorsprong.
17|E|P|OLM|7|1|onderzoek L|Ze gaf les in wiskunde en sterrenkunde.
18|C|S|IMW|5|4|navolging|Middeleeuwse denkers bouwden eeuwenlang op hem voort.
19|D|LS|LW|3|3|citeer>boek|Hij gaf de logica van Aristoteles door aan de middeleeuwen.
20|C|L|LM?|6|2|wit levenswerk|Zijn hele bewijs steunt op één begrip.
21|D|P|LM|3|3|citeer>trek|In zijn boek Sic et non staan tegenstrijdige uitspraken naast elkaar.
22|E|LS|LM|3|4|citeer>L/M|Hij legde Aristoteles uit. In christelijk Europa noemde men hem daarom de Commentator.
23|N|S|WM?|4|4|wit boekelk N|Hij ordende de joodse wet in een werk van veertien boeken.
24|D|S|WLM|6|4|navolging|Eeuwenlang vertrokken denkers van zijn Summa.
25|E|L|LM|4|3|roze LL bewaar L|Naar de logicus Ockham is een denkregel genoemd: het scheermes van Ockham.
26|N|SP|WO?|6|2|wit alle O|Hij wou kijken naar hoe mensen werkelijk zijn.
27|X|LSP|WI|3|4|verplaats|Erasmus reisde een groot deel van zijn leven door Europa.
28|N|LSP|W|4|2|elkbib|Op het eiland Utopia bestaat geen privébezit.
29|X|LS|OI|2|4|citeer>O/I|Zijn essays zitten vol citaten van andere schrijvers.
30|E|S|OOL|6|3|onderzoek O|Francis Bacon waarschuwde voor vaste denkfouten die onze blik vertekenen.
31|N|S|WL?|6|3|wit levenswerk|De Leviathan is het ontwerp van een hele staat.
32|C|L|IL?|6|3|navolging|Veel latere denkers begonnen bij zijn twijfel.
33|C|L|LMW|7|2|bib L/M|In de Ethica bewijst Spinoza zijn stellingen stap voor stap, zoals in de meetkunde.
34|X|S|LM|2|6|boek hier|Leibniz liet meer dan honderdduizend bladzijden na.
35|C|LS|LMO|6|2|onderzoek M|Pascal legde mee de basis voor de kansrekening.
36|E|L|OWI|7|3|blauw +O|Volgens Locke is de geest bij de geboorte een onbeschreven blad.
37|E|LSP|O/M|4|2|geel idee 4|Voor Berkeley bestaan de dingen om ons heen uit ideeën.
38|E|L|OIL|5|4|bib O bewaar|Volgens Hume verwachten we door gewoonte telkens hetzelfde.
39|D|S|WIO|4|5|wit boekelk D|Voltaire schreef toneel, romans en duizenden brieven.
40|N|LSP|WI|5|3|boek>ideeen 1|In 1762 werden boeken van Rousseau verboden en verbrand.
41|N|P|WOL|6|2|wit verdeel|Montesquieu onderscheidde drie machten: wetgeving, bestuur en rechtspraak.
42|X|S|OLW|4|5|wit boekelk rij|Aan de Encyclopédie werkten meer dan honderd auteurs mee.
43|N|LS|WLM|4|4|geel kortste 2|Kant schreef drie Kritieken: over weten, handelen en oordelen.
44|E|P|WO|4|2|roze S boek E|Wie zijn eigen belang nastreeft, helpt volgens Smith vaak ongewild ook anderen.
45|N|S|WI|4|3|allen boek N|Ze wou scholen waar meisjes en jongens samen leren.
46|C|LP|I|1|2|+I|Voor Fichte begint alle kennis bij het Ik.
47|C|S|IM|4|3|wit extra S|Als student deelde hij een kamer met Hegel.
48|D|S|ILM|5|4|citeer>L/M|Wat tegenover elkaar stond, gaat volgens Hegel op in iets nieuws.
49|C|SP|IM|4|2|I>stapel 2|Wie zijn verlangen even loslaat, vindt volgens Schopenhauer rust.
50|D|S|WOI|6|3|kritiek|Marx nam eerdere economen en filosofen onder vuur.
51|D|S|WO|4|3|wit extra S|Engels gaf deel II en III van Het kapitaal van Marx uit.
52|N|L|WOL|7|3|allen +O|Volgens Mill leert iedereen bij als meningen vrij mogen botsen.
53|C|LSP|IM|4|4|herhaal|In 1843 verscheen zijn boek De herhaling.
54|X|LSP|IW?|4|4|herhaal|Nietzsche stelde zich voor dat alles eeuwig terugkeert.
55|E|L|LO|5|2|onderzoek L|Voor Peirce is denken onderzoek dat zichzelf verbetert.
56|E|P|IO|5|3|onderzoek I|Hij begon aan Harvard een van de eerste psychologielabo's.
57|E|P|OW?|7|3|allen trek|Volgens Dewey leer je democratie door samen te doen.
58|C|LS|OI|2|6|boek hier|Husserl liet ongeveer 40 000 bladzijden aantekeningen na.
59|C|L|MI?|6|3|wit levenswerk|Heideggers boek Zijn en tijd bleef onvoltooid: deel twee verscheen nooit.
60|C|SP|IW?|4|4|boek *|Sartre schreef filosofie, romans en toneelstukken.
61|N|S|WI?|6|3|kritiek|Ze onderzocht wat eerdere denkers over vrouwen schreven.
62|C|LSP|IM|3|3|hergooi|Camus schreef over Sisyphus, die zijn steen telkens opnieuw naar boven rolt.
63|N|P|WIO|6|3|roze P trek|Volgens Arendt ontstaat politiek waar mensen samen spreken en handelen.
64|X|SP|LI|1|2|boek>trek 2|Later verwierp hij een groot deel van zijn eerste boek.
65|E|L|LLW|5|5|wit extra L|Russell moedigde de jonge Wittgenstein aan om filosoof te worden.
66|E|L|L|3|2|+L|Frege bedacht een nieuwe schrijfwijze voor de logica.
67|C|S|LMO|5|3|wit extra S|Hij schreef de Principia Mathematica samen met Russell.
68|E|L|OL|5|2|kritiek|Volgens Popper test je een theorie door te proberen ze te weerleggen.
69|E|L|LO|5|2|wit levenswerk|Met de Wiener Kreis droomde hij van één taal voor alle wetenschap.
70|E|LS|LO|4|3|geel citaten 2 5|Volgens Quine is onze kennis een web waarin alles samenhangt.
71|D|SP|IWM|6|3|kritiek|Adorno bleef zoeken naar wat niet klopt in de samenleving.
72|D|P|W|2|3|wit extra P|In zijn instituut bracht hij denkers uit vele vakken samen.
73|D|P|W/I|3|3|trek 2 weg 1|Volgens Marcuse zijn veel van onze behoeften aangepraat.
74|D|P|WL?|7|3|allen trek|Volgens Habermas krijgt iedereen het woord in een vrij gesprek.
75|D|S|OIW|6|3|kritiek|Foucault zocht in archieven hoe 'normaal' gedrag ontstond.
76|D|LS|I?|3|4|citeer>I/L|Hij schreef bijna altijd over teksten van anderen.
77|X|LSP|M?|4|4|herhaal|Een van zijn hoofdwerken heet Verschil en herhaling.
78|D|P|I|2|3|trek 2 weg 1|Lyotard had liever veel kleine verhalen dan één groot verhaal.
79|D|SP|W|3|3|blauw +W|Volgens Rorty leren romans ons vaak meer over wreedheid dan theorieën.
80|D|P|I/M|3|4|roze jaag bib|Žižek laat ideeën graag botsen, ook die van anderen.
81|C|L|OI|5|2|bib O/I|Voor Merleau-Ponty is de wereld wat we waarnemen.
82|N|P|WI|6|2|roze A2 +W|Volgens Levinas doet het gezicht van de ander een beroep op jou.
83|D|S|IM|4|3|citeer>boek|Als krijgsgevangene in Duitsland vertaalde Ricœur werk van Husserl.
84|D|P|I|2|3|citeer>trek|Volgens Gadamer breng je bij het lezen je eigen blik mee.
85|X|L|WM|4|2|bib W bewaar|Weil noemde aandacht de zeldzaamste en zuiverste vorm van vrijgevigheid.
86|N|P|WL?|7|2|minste P trek|Volgens Rawls moet ongelijkheid de minst bedeelden vooruithelpen.
87|N|S|LW|3|3|geel boekenhier|Wat je eerlijk verworven hebt, is volgens Nozick van jou.
88|N|S|WI?|7|2|minste S boek|Volgens Nussbaum moet iedereen echt de kans krijgen om zich te ontplooien.
89|N|L|WO|7|2|allen +W|Volgens Singer tellen gelijke belangen even zwaar, ook die van een vreemde.
90|X|LSP|I?|4|3|herhaal|Butler noemt gender een soort imitatie waarvoor geen origineel bestaat.
91|N|S|WI|2|6|boek hier|Naast haar filosofie schreef ze 26 romans.
92|N|S|WL|4|2|boek>boeken 2|In 1967 beschreef Foot het voorbeeld van de op hol geslagen tram.
93|E|LS|LI|3|3|citeer>boek|Ze vertaalde de Filosofische onderzoekingen van haar leermeester Wittgenstein.
94|D|LP|WI|4|2|bib W/I|Als arts en schrijver koos hij partij voor de onderdrukten.
95|D|S|W?|3|5|boek hier|In de gevangenis vulde hij ongeveer dertig schriften.
96|D|P|WIO|6|2|wit levenswerk|Tot het einde bleef ze werken aan een andere samenleving.
97|N|LSP|W?|4|3|verplaats|Confucius trok jaren rond langs verschillende hoven.
98|C|L|-|1|1|bib M|Volgens het boek Daodejing handel je best zonder te forceren.
99|C|LSP|M/I|4|3|*>*|Zhuangzi vertelt dat hij na een droom niet wist of hij mens of vlinder was.
100|D|P|LM|6|2|L>stapel 2|Hij toetste stellingen aan vier mogelijkheden: ja, nee, allebei of geen van beide.
101|E|P|O|2|4|trek 2 weg 1|Al-Kindi waardeerde de waarheid, van welk volk ze ook kwam.
102|C|LP|LM|3|4|citeer>trek|Hij schreef commentaren op de logica van Aristoteles.
103|C|LS|OML|6|3|navolging|Zijn Canon van de geneeskunde was eeuwenlang een handboek.
104|C|P|OM|5|3|O>stapel 2|Een tijdlang vertrouwde hij zijn zintuigen niet meer.
105|C|LSP|OM|5|3|verplaats|Bruno zwierf van stad naar stad door Europa.
106|E|L|OL?|7|2|onderzoek O|Hij keek zelf door de telescoop.
107|N|LS|W?|4|2|geel boeken 4|Bentham wou berekenen welke keuze het meeste geluk geeft.
108|N|S|WI|4|3|wit extra S|Volgens haar man John Stuart Mill was het boek Over vrijheid hun gezamenlijke werk.
109|C|LSP|IM|6|2|allen +M|Volgens Emerson kan iedereen in de natuur inzicht vinden.
110|C|L|O|2|3|bewaar O|Jarenlang noteerde hij wat hij in de natuur zag.
111|E|LSP|O|2|3|blauw +*|Volgens Simmel blijven in de grote stad de prikkels komen.
112|E|P|WOL|6|3|wit levenswerk|Wetenschap als beroep vraagt toewijding, schreef Weber.
113|E|L|O|2|1|bewaar L|Democritus kon atomen niet zien: hij beredeneerde ze.
114|D|LSP|OM|3|1|geel tradities|Volgens Empedocles vormen vier elementen samen alles wat er is.
115|E|LSP|M|4|1|verplaats|Xenophanes trok als dichter rond in de Griekse wereld.
116|D|P|I/L|4|1|boek>ideeen 1|Zijn boeken zouden in Athene verbrand zijn.
117|D|P|L|3|1|trek 1|Met zijn woorden maakte hij indruk op het publiek in Athene.
118|C|LSP|M|2|3|bewaar M|Hildegard schreef over visioenen, planten en geneeskunde.
119|N|S|WI|4|4|citeer>boek|In haar boek bouwt ze een stad uit verhalen over bekende vrouwen.
120|D|L|MML|6|2|wit levenswerk|Volgens Cusanus zie je door te leren beter wat je niet weet.
121|E|LSP|WO?|5|3|verplaats|Hij diende heersers van Granada tot Caïro.
122|C|S|M|2|3|blauw boek hier|Haar boek verscheen pas na haar dood.
123|C|L|M|4|2|roze A0 +M|Wat wij doen, is volgens Malebranche enkel de aanleiding voor wat er gebeurt.
124|E|L|O|2|3|+O|Volgens Reid mag je vertrouwen op wat je ziet, ook als filosofen twijfelen.
125|N|S|WL|5|2|wit levenswerk|Zelfs ondergedoken schreef hij over de vooruitgang.
126|N|P|WI|5|2|roze S boek N|Haar verklaring was een antwoord op die van de mannen.
127|E|L|O|2|4|bewaar O|Volgens Comte verzamelt de wetenschap feiten en zoekt ze er wetten in.
128|E|LS|OW|3|4|citeer>boek|Ze maakte van het lange werk van Comte een leesbaar boek.
129|X|P|I?|5|1|wit alle I|Volgens Stirner neemt 'de enige' wat hij het zijne kan maken.
130|X|S|IM|3|4|boek *|In zijn romans krijgt elk personage een eigen stem.
131|C|LP|M?|4|3|blauw bewaar M|Volgens Bergson stapelt beleefde tijd zich op.
132|E|L|LO|4|3|bib O/L|Voor Ayer heeft enkel betekenis wat je met waarneming of logica kan nagaan.
133|E|L|L|2|3|wit extra L|Ryle was de leermeester van Ayer en Dennett.
134|E|P|LLM|7|1|wit levenswerk|Volgens Kripke is een mogelijke wereld hoe het ook had kunnen lopen.
135|X|P|L|3|2|boek>trek 2|Hij durfde zijn eigen standpunten te herzien.
136|E|L|IL|5|2|bib L|Volgens Davidson begrijp je iemand pas als je aanneemt dat die redelijk denkt.
137|E|SP|O?|2|3|ververs+trek|Bij een paradigmaverschuiving wordt volgens Kuhn het hele denkkader vervangen.
138|E|P|O/I|3|3|trek 2 weg 1|Volgens Dennett maken je hersenen tegelijk meerdere versies van wat er gebeurt.
139|E|L|LO?|5|3|wit +3 L|Volgens Chomsky krijgt een kind bij de geboorte aanleg voor taal mee.
140|X|P|W/I|3|3|wit extra P|Voor West lijkt democratie op jazz: je laat je stem horen en luistert.
141|N|P|WI|6|3|allen trek|Lesgeven is voor haar een weg naar vrijheid, voor iedereen.
142|D|SP|IO|3|3|citeer>trek|Ze maakte Derrida bekend bij Engelstalige lezers.
143|D|LSP|IO|4|3|verplaats|Said voelde zich zijn leven lang tussen twee werelden.
144|C|S|IW|4|3|allen boek C|Volgens Taylor is erkenning een vitale menselijke behoefte.
145|N|S|WMI|6|3|kritiek|Om de moraal van nu te begrijpen, ging hij terug in de tijd.
146|D|P|W/L|3|3|wit trek 2|Zijn lessen staan gratis online en trekken veel volk.
147|N|L|WO?|7|2|minste L bib|Volgens Sen is armoede een gebrek aan vrijheid om te kiezen.
148|N|LSP|W?|6|3|allen trek|Volgens Appiah blijven wereldburgers met elkaar in gesprek.
149|D|SP|IM?|6|2|kritiek|In Speculum leest ze Plato en Freud tegen de draad in.
150|D|S|IL|3|4|citeer>I|Kristeva onderzocht hoe teksten doorwerken in andere teksten.
151|E|P|OI|5|3|onderzoek I|Haraway verbindt biologie met vragen over wie we zijn.
152|D|P|M|3|3|blauw trek 1|Volgens Vattimo is geen enkele uitleg de laatste.
153|C|L|LMO|6|2|onderzoek M|Met kansrekening weegt hij af of God bestaat.
154|C|P|LM|5|2|wit levenswerk|Plantinga verdedigde zijn hele loopbaan lang dat geloof in God redelijk kan zijn.
155|X|LSP|OM?|6|3|wit levenswerk|Hij wou kennis uit vele vakken samenbrengen.
156|D|LSP|I|2|4|blauw +*|Volgens Han komen nieuwe ideeën pas als je tot rust komt.
157|D|S|WML|6|2|wit levenswerk|Zijn project Homo sacer groeide uit tot negen boeken.
158|E|LSP|O|3|2|roze jaag bib|Latour ging kijken hoe anderen onderzoek doen.
159|D|P|LM?|6|3|wit ververs+trek|Volgens Badiou breekt een gebeurtenis de gewone orde open.
160|N|P|W?|6|2|allen +W|Volgens Nkrumah staat Afrika sterker als alle landen samen vooruitgaan.
161|N|LP|W|2|3|citeer>W|Mencius bouwde verder op Confucius.
162|N|P|W|2|3|trek 1|Zijn leerling Li Si hielp om van China één rijk te maken.
163|C|L|LM|4|3|bewaar M|Volgens hem heeft elk ding iets waardoor het uniek is.
164|E|LS|OL|5|2|onderzoek O|Volgens Roger Bacon weet je iets pas zeker als je het uitprobeert.
165|N|LSP|M/W|4|2|elkbib|In de Zonnestad is alles van iedereen.
166|X|P|M|2|2|citeer>trek|Meer dan 400 van zijn 900 stellingen haalde hij bij andere denkers.
167|X|S|IM|5|3|wit levenswerk|Haar laatste werk verscheen in drie delen, tussen 1967 en 1982.
168|C|L|I|3|3|roze LI bewaar I|Stein onderzocht hoe we weten wat een ander beleeft.
169|N|LSP|W/I|3|3|wit extra *|Voor Wang is weten het begin van handelen.
170|X|SP|LI|1|4|citeer>trek|Volgens Eco praat elk boek met andere boeken.
`;
