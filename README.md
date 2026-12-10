# Sander Kat: De Grote Muizenjacht

Een Nederlandstalige, handgeschilderde browsergame met Phaser 3, TypeScript en Vite. Alle **24 hoofdproeven en vier extra proeven in zes gebieden** zijn aangesloten, met zijwaarts platformen, achtervolgingen, sluipen, puzzels, muizengevechten en een medaillonfinale. De moeilijkheid loopt op; de speelduur van circa 90 minuten uit de oorspronkelijke briefing is geen gemeten of gegarandeerde speelduur.

## Starten

Vereist: Node.js 22.18+ en npm.

```bash
npm install
npm run dev
```

Open de door Vite getoonde URL. In de Cloudomgeving staat de game op poort 3000, gebonden aan `0.0.0.0`. De ingestelde Cloud HTTP-preview kan deze poort bereikbaar maken voor de eigenaar. Er is geen backend, account of API-sleutel nodig.

```bash
npm test          # voortgang, opslagvalidatie, beloningen en finalebeveiliging
npm run build    # TypeScript-controle en productiebundel in dist/
npm run preview  # serveer de productiebundel op poort 3000
```

Het centrale commando **`npm run quality`** controleert opmaak, ESLint, TypeScript, unit-/regressietests, productiebuild en de browserroutes van alle gebieden. `npm run test:gameplay` controleert het eerste hoofdstuk met echte toetsenbordacties, de verkeerde en juiste puzzeloplossing, opslaan/herladen en de mobiele joystick. `npm run test:clear-play` controleert korte introducties, optionele uitleg, labelvrije springvelden en de exacte krattenopstelling op desktop en mobiel. `npm run test:strict` controleert de drielevensregel, het wissen van checkpoints, herladen en de nieuwe doolhofroute. `npm run test:interludes` controleert de vier extra proeven, de winkel, menuherstel en mobiele invoer. `npm run test:campaign` speelt de overige actieproeven en puzzels vanuit hun checkpoints, plus de finale en mobiele platformbesturing. De tests gebruiken een bestaande ontwikkelserver of starten en stoppen zelf een lokale testserver. Een geïnstalleerde Chromium-browser is nodig (`/usr/bin/chromium`); stel indien nodig `CHROMIUM_PATH` in. `SANDER_URL` kan de doel-URL wijzigen. Schermafdrukken komen standaard in `/tmp/sander-kat-qa`, buiten de broncode. De GitHub Actions-configuratie voert dezelfde centrale controle uit zodra dit project in een GitHub-repository wordt gebruikt; de workflow is nog niet op GitHub uitgevoerd.

De [projectafspraken](AGENTS.md) en [herbruikbare professional-development-skill](docs/professional-development.md) leggen de werkwijze vast. De skill is projectlokaal geplaatst; een globale gebruikersinstallatie was niet mogelijk in de alleen-lezen gebruikersmap van deze Cloudomgeving.

Stop de ontwikkelserver voordat je `npm run preview` start. Om de game te publiceren kun je de inhoud van `dist/` aanbieden met iedere statische webhost. Serveer vanaf de hoofdroute `/`. De gewone `dist/index.html` heeft HTTP(S) nodig. De zelfstandige versie hieronder kun je wel direct als lokaal bestand openen.

## Publiceren via Netlify

Importeer deze GitHub-repository in Netlify en kies branch `main`. `netlify.toml` stelt Node 22, de webbuild en publicatiemap `dist` in. De online build laat de losse download-HTML weg; de gewone game start via `index.html`. Nieuwe pushes naar `main` kunnen daarna automatisch worden gepubliceerd. Voortgang blijft lokaal gekoppeld aan browser en websiteadres.

## Spelen zonder portaal of installatie

Iedere build maakt ook **`dist/Sander-Kat.html`**. Dat ene bestand bevat de engine, wereld, sprites, lettertypen en licenties. Download het, sla het op en open het in Chrome of Edge; een account, webserver of installatie is niet nodig. Dit is de handige fallback als een Cloud-preview toegang weigert.

Met `npm run test:standalone` controleer je het zelfstandige bestand via een interne HTTP-testserver: starten, bewegen, een spoor vinden, opslaan/herladen en het dagboek, zonder aanvullende bestanden of diensten. Met `SANDER_STANDALONE_FILE=1` kun je dezelfde test direct via `file://` uitvoeren waar de browser dat toestaat. De beheerde Cloud-browser blokkeert die lokale bestandsroute; rechtstreekse bestandsopening is hier daarom niet bevestigd. Bewaar het HTML-bestand op dezelfde plek om dezelfde lokale save te blijven gebruiken; browsergedrag bij lokale bestanden kan verschillen.

## De zes gebieden

| Gebied             | Uitdagingen | Spelvormen                                                                                                        |
| ------------------ | ----------- | ----------------------------------------------------------------------------------------------------------------- |
| Dakendorp          | 1–4         | Vier kleurclues, actieve waslijn, logische kleurvolgorde, snellere Rinus                                          |
| Wilde Woud         | 5–8         | Bosparcours, sluiphond, doolhof met poorten en patrouille, Victorachtervolging                                    |
| Vissershaven       | 9–13        | Bewegende boten, vier visdieven, smokkelkrattenpuzzel, foutloze duik tussen balken, drie aanvalsgolven            |
| Muizenlabyrint     | 14–18       | Nachtzicht en muizen vangen met F, alfabetcode, muizen in vallen lokken, uitsprakenraadsel, verticale ontsnapping |
| Onneembare Vesting | 19–22       | Negen hindernissecties, moeilijk gecombineerd parcours, vijf schakelaars, Knaagtands drie fases                   |
| Klokkentoren       | 23–24       | Verticale torenklim, laatste platformachtervolging en vangst, medaillonpuzzel                                     |

De waslijn vraagt lopen, bijsturen en remmen, met slappe stukken en aangekondigde windstoten. Iedere helft heeft 18 seconden (28 met hulp); het rustpunt bewaart de eerste helft. Rinus heeft een snelle sprint met overshoot, een kort vangvenster en soms een aangekondigde tweede sprint. Drie lichaamstreffers kosten de poging.

De platformparcoursen hebben gaten, bewegende platforms, slingerende obstakels, coyote time, checkpoints en herkansingen. Dubbele sprong volgt na proef 5, Snelle poten na 8, Nachtzicht na 13 en Muurklimmen na 18. De kaart laat vrijgespeelde proeven opnieuw bezoeken. Alle acht springparcoursen hebben precies één checkpoint halverwege, ook proef 19 met zijn negen hindernissecties. Elke val, botsing of verlopen klok kost één leven. De eerste twee verliezen hervatten bij de vlag als je die bereikt hebt; bij het derde verlies verdwijnt het checkpoint en begin je dat level helemaal opnieuw. Resterende levens worden opgeslagen, zodat herladen ze niet aanvult. Visjes, eerdere voltooide proeven en gekochte hulp blijven bewaard. Oude tussenpunten worden bij deze update naar het ene nieuwe rustpunt vertaald als je dat al gepasseerd was.

Victor vraagt nu op meerdere plekken verplicht een dubbele sprong; negen boomstammen bewegen heen en weer en de rode achtervolgingslijn gaat sneller. In de haven lopen vier patrouillemuizen over de platforms en vliegen vier vleermuizen door de sprongroutes. Gekochte hulp vertraagt deze vijanden en verruimt landingen.

De grote duik moet foutloos: elke balkbotsing herstart de volledige poging en zet alle alfabetstukjes terug. Dit geldt ook met hulp. In het donker zoek je met Q vier muizen en vang je ze van dichtbij met F of de vangknop, ook als ze bewegen.

## Vier extra proeven

De extra proeven staan tussen de bestaande levels, zonder vervanging: havenkraan na 9, krattenmagazijn na 11, spiegellabyrint na 14 en het spoorbord na 21. Nieuwe spelers doen ze voordat de volgende hoofdproef start. Een eerder voltooide hoofdproef blijft voor oude saves beschikbaar; de extra proeven zijn dan nog via de wereldkaart te bezoeken.

- **Havenkraan:** vier vrachten hijsen met traagheid, slinger, aangekondigde wind, obstakels en twee bewegende losplaatsen. A/D rijdt, W/S hijst, E grijpt/laat los; op mobiel de joystick en E. Drie fouten herstellen de levens; afgeleverde vrachten blijven tijdens de poging bewaard.
- **Krattenmagazijn:** het aangeleverde Sokoban-voorbeeld, vak voor vak overgenomen met dezelfde muren, startpositie, zeven kratten en zeven doelen, in de eigen geschilderde stijl. WASD/pijlen of schermknoppen, Z maakt een stap ongedaan. Een geverifieerde route gebruikt 65 stappen en 17 duwen; een afzonderlijke A*-zoekcontrole vond 17 als minimum aantal duwen. Dit is geen bewijs van de kortste looproute. Trekken kan uitsluitend met gekochte hulp, één keer per poging.
- **Spiegellabyrint:** negen draaibare spiegels, drie ontvangers, zeven alarmsensoren. Twee spiegels leiden af. Eén straal moet alle ontvangers in dezelfde proef raken zonder alarm.
- **Het spoorbord:** vervangt de muizenfabriek door een ander puzzeltype. Verbind vijf gelijke symboolparen op een 6×6-bord, zonder kruisingen, en gebruik alle 36 vakken. Een volledige zoekcontrole bewijst één oplossing. Klik/tik aangrenzende vakken of kies met Enter en teken met de pijlen; Z maakt ongedaan. Hulp zet het correcte pootspoor vast en laat vier verbindingen over. De interne save-ID `factory` blijft behouden voor oude voortgang en aankopen.

De denkpuzzels bewaren hun bord tijdens het wisselen naar de winkel of een ander menu. Een browserherlaadbeurt begint de lopende extra proef opnieuw; voltooide proeven, beloningen en gekochte hulp blijven opgeslagen. Elke extra proef geeft eenmaal één visje.

Gevangenis 18 en toren 23 hebben afwisselende lagen die ook met dubbele sprong, Muurklimmen of hulp niet over te slaan zijn. Parcours 20 heeft smallere stammen en grotere tussenruimtes. De gammele stammen van 20 en 24 vallen één seconde na de eerste landing; met hulp na 1,5 seconde. Bij 24 komen daar vleermuizen en een laser bij: lopen is te langzaam, ook met hulp blijft sprinten nodig. De laser vertrekt pas als je zelf gaat bewegen.

## Uitleg en het cadeauspoor

Iedere proef begint met twee of drie korte zinnen. Uitgebreide, gratis regels staan ingeklapt bij het bord of zijn bereikbaar via **Speluitleg** in de missie en het pauzemenu. Bij de springproeven staan geen teksten meer boven de boomstammen; beweging, verkleuring en scheurtjes blijven gammele stammen aankondigen. Gevonden puzzelaanwijzingen blijven wel zichtbaar waar ze nodig zijn om te redeneren.

Korte overwinningsberichten verbinden iedere proef met het verdwenen cadeau. Het dagboek bewaart de echte codebrieven en heeft daarnaast een inklapbare route met gevonden cadeausporen. Dit verandert de finalevoorwaarden, visprijzen, checkpoints en drielevensregel niet.

## Visjes, hulp en eindscore

Een nieuw avontuur kan maximaal **46 visjes** verdienen: één per nieuwe proef, één extra per hoofdbaasmijlpaal en twee optionele wereldvissen per gebied. Herhalen levert geen nieuwe beloning op. Een hint kost **2 visjes** en is daarna gratis terug te lezen. Hulp voor één proef kost **3 visjes**, blijft voor die proef bewaard en maakt bijvoorbeeld de lijn rustiger, landingen ruimer, vijanden trager of vangmomenten langer. De precieze hulp staat vóór aankoop in de inventaris. Er is geen gratis algemene hulpstand meer.

Elke overgebleven vis is **100 eindpunten** waard. Zonder uitgaven en met alle vissen is dat 4600 punten. Oude visvoorraden blijven behouden bij deze update; daardoor kunnen bestaande saves hoger scoren. Het openingsverhaal, de inventaris en de finale leggen dit uit. De cadeauhint wordt als eindbeloning pas na proef 24, zes verschillende medaillons en een goed opgeloste eindpuzzel getoond.

## Besturing

| Toets           | Actie                                                               |
| --------------- | ------------------------------------------------------------------- |
| WASD / pijltjes | Bewegen                                                             |
| Spatie          | Springen                                                            |
| Shift           | Sprinten                                                            |
| Ctrl / C        | Sluipen                                                             |
| E               | Onderzoeken, praten, waslijn verlaten                               |
| F               | Vangen / pootactie                                                  |
| Q               | Nachtzicht; bij een platformrand een reddingssprong met Muurklimmen |
| I               | Inventaris                                                          |
| J               | Dagboek                                                             |
| M               | Kaart                                                               |
| Esc             | Pauze / menu sluiten                                                |

Op kleine schermen staan een virtuele joystick en actieknoppen in beeld. Met het pijltje rechts sprint je zolang je de knop vasthoudt. De joystick stuurt ook de evenwichtsmeter. Via **Dagboek → Open je inventaris** kun je ook zonder toetsenbord bij je tas en de hints. In de instellingen kun je aanraakbesturing ook op desktop tonen. In de inventaris koop je hulp voor de huidige proef. Wisselen van tabblad pauzeert de game automatisch.

Het levende muizendoolhof vraagt drie zegels, vier tandwielstanden en het ontwijken van twee patrouilles. Alle tandwielen draaien dezelfde as; de open letterpoort volgt die stand. De bordmarkeringen laten de volgende muisstap zien. Spatie of Wacht verbruikt een beurt zonder te bewegen. Hulp opent twee aangrenzende poorten en leidt één muis af; de andere blijft gevaarlijk. De kortste veilige route vraagt 90 beurten zonder hulp, 78 met hulp. Je bord blijft tijdens het wisselen van menu bewaard. Je speelt het in het doolhofvenster met WASD, pijltjestoetsen of de pijlknoppen; elke druk zet één stap. Staat alleen het bosveld in beeld, klik dan op **Start het muizendoolhof** of druk op **E** om het venster te openen.

## Opslaan

Opslag gebeurt uitsluitend lokaal onder `sander-kat.avontuur.v1` in `localStorage`. Gebiedspositie en kaart worden ongeveer iedere 2,5 seconden opgeslagen; gevonden items, opgeloste uitdagingen en instellingen onmiddellijk. Een beschadigde save wordt gevalideerd en waar nodig hersteld naar veilige waarden. Bij geblokkeerde opslag kun je verder spelen; de status meldt dat bewaren niet beschikbaar is.

Saves zijn gekoppeld aan browser en websiteadres. Een andere browser, privévenster of ander previewadres heeft een eigen voortgang. **Nieuw avontuur** vraagt eerst bevestiging voordat de lokale voortgang wordt gewist.

## Bestaande saves en opnieuw proberen

Bestaande saves blijven behouden. De oude pootafdruk wordt gemigreerd naar het groene blad; de nieuwe blauwe knoop is nog op het plein te vinden. Voltooide uitdagingen, vissen en medaillons worden niet gewist. De waslijn en de schoorsteenpuzzel kun je opnieuw spelen via hun gewone interactiepunten. Dat geeft geen dubbele beloningen. De moeilijkere waslijn gebruikt een apart record (`balanceV2`); oude records blijven in de save bewaard.

## Geheime levelkiezer

Typ tijdens het spel achter elkaar **Snellekat** (hoofdletters maken niet uit, niet in een tekstvak). Een scrollbare lijst opent met alle 24 hoofdproeven en vier extra proeven. Selecteer een proef en kies **Start deze proef**. De dakproeven starten rechtstreeks; benodigde eerdere proeven worden vrijgespeeld. Visjes, gekochte hints/hulp en eerder behaalde levels blijven behouden. De gekozen springproef start met drie levens en zonder oud checkpoint; andere pogingrecords blijven bewaard. Dit is een lokale makersfunctie.

`npm run test:secret-levels` controleert de code, rechtstreekse levelwissels, voortgang en tekstvelden in desktop- en mobiele Chromium-emulatie.

## Ontwikkelmenu

Open met **Ctrl + Shift + D** (ook met een Nederlands toetsenbord). Dit is een lokale werkbank voor de maker, geen beveiligde beheerdersomgeving. De maker kan:

- elk van de 24 hoofdproeven en vier extra proeven bij het juiste checkpoint starten;
- vissen en levens instellen;
- vaardigheidsflags wisselen;
- de uiteindelijke cadeauhint aanpassen;
- via Instellingen mobiele knoppen testen of het avontuur opnieuw beginnen.

Het starten van een uitdaging vervangt de lokale voortgang door de noodzakelijke voorgaande checkpoints en vaardigheden. Dit is alleen bedoeld voor ontwikkeling. De gewone wereldkaart bewaart alle voortgang.

## Cadeauhint wijzigen

De standaardwaarde staat in `CONFIG.giftHint` in [`src/data.ts`](src/data.ts). De huidige exacte waarde is vastgelegd volgens de briefing. Voor een bestaande save wijzig je de tekst in het ontwikkelmenu en kies je **Instellingen bewaren**. De opgeslagen waarde heeft voorrang boven de standaardconfiguratie.

De functie `canRevealGift` vereist uitdaging 24, zes verschillende medaillons en een opgeloste eindpuzzel. De eindpuzzel en onthulling zijn aangesloten op deze voorwaarden. De optionele inspectie van het bord in Sander's thuishoek heeft de apart voorgeschreven inspectieregel; dit is geen finale-onthulling.

## Projectstructuur

```text
src/
  main.ts             # opstarten, Phaser-configuratie
  AdventureScene.ts   # wereld, collisions, springen, interacties, waslijn en Rinus
  CampaignScene.ts    # actieproeven in gebied 2–6
  platform.ts         # vaste tijdstappen, sprongfysica en parcoursen
  InterludeScene.ts   # havenkraan en toegang tot extra puzzels
  interludes.ts       # invoegplaatsen, doelen en hulp van vier extra proeven
  crane.ts            # slinger-, wind- en losplaatsfysica
  interlude-puzzles.ts # spiegels en kratten: pure spelregels
  warehouse-board.ts  # exacte Sokoban-referentie en geverifieerde route
  trail-puzzle.ts     # spoorbordregels en oplossingscontrole
  trail-puzzle-ui.ts  # spoorbordbediening en tijdelijk bordherstel
  guide.ts            # korte introducties, volledige regels en cadeaubruggen
  guide-view.ts       # gedeelde weergave van optionele uitleg
  interlude-puzzle-ui.ts # puzzelbediening en tijdelijk bordherstel
  puzzles.ts          # logische borden, poortdoolhof en medaillonpuzzel
  economy.ts          # visprijzen, beloningen en eindscore
  controls.ts         # toetsenbord, actie-invoer, joystickstatus, pauze
  data.ts             # configuratie, zes hoofdstukken, 24 uitdagingen, afhankelijkheden
  state.ts            # save-schema, validatie, voortgang, lokale opslag
  audio.ts            # Web Audio-sfx en lichte melodie
  ui.ts               # HUD, minimap, dagboek, inventaris, puzzel, instellingen, werkbank
  icons.ts            # consistente UI-iconen en spritesheethelpers
  style.css           # gedeelde kleuren, typografie en responsieve varianten
public/assets/        # gegenereerde wereldillustratie en transparante spritebladen
tests/                # regressietests voor voortgang en opslag
docs/visual-concept.png
docs/roadmap.md
```

De zichtbare wereld en personages gebruiken gegenereerde illustraties; tekst, interface, collisiongeometrie, kaarten en spelstatus blijven code. De referentiefoto zelf is niet opgenomen in de game. Fraunces en DM Sans worden lokaal als compacte WOFF2-bestanden meegeleverd, inclusief hun OFL-licenties. De game doet geen externe fontaanvragen; lokale serif-/systeemfallbacks blijven beschikbaar.

## Praktische grenzen

- Er is nog geen gemeten speelduur of moeilijkheidsmeting met verschillende menselijke spelers. Automatische controllers ondersteunen haalbaarheid; zij voorspellen geen aantal pogingen voor iedere speler.
- Muziek is een lichte gesynthetiseerde melodie; aparte composities per gebied ontbreken.
- De spriteanimatie gebruikt richtings- en actieposes.
- Mobiele controles worden in Chromium-emulatie getest. Er zijn geen fysieke iOS-/Android-apparaattests uitgevoerd.
- Er is geen openbare publicatie gedaan. De zelfstandige HTML heeft geen account of portaal nodig.

## Ontwerp

Het [visuele concept](docs/visual-concept.png) bepaalt de terracotta-/olijfgroene wereld, papierkleurige interface, serifkoppen, koraalkleurige acties en de indeling met missie rechts. Voor bestuurbare top-down gameplay is de camera bewust hoger gezet dan in het concept. De ontwikkelde sprites en het afzonderlijk gegenereerde wereldbeeld sluiten daarbij aan.

## Waslijnfinish en vangactie

De waslijn telt aankomst op de zichtbare rechtersteiger als finish. Binnen dezelfde physicsstap krijgt aankomst voorrang op de sectieklok, zodat je na een geslaagde oversteek niet naar het rustpunt teruggaat. Een gewone fout vóór de steiger blijft wel bij het rustpunt herstarten.

F en de vangknop bewaren een druk maximaal 160 ms om een frame- of faseovergang op te vangen. Een geldige druk wordt vóór én na de beweging/fasewissel gecontroleerd. De gouden vangcirkel gebruikt dezelfde positie en afstand als de echte controle. Muizen blijven alleen in hun bestaande vangfase kwetsbaar; in de nachtjacht blijft vangen tijdens bewegen toegestaan. Een knop met een F-label voert nu ook de vangactie uit. `npm run test:rope-capture` controleert de checkpoint-/finishfout, baasovergangen en de mobiele vangknop.
