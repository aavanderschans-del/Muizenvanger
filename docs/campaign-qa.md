# Controle van de volledige campagne

De uitbreiding omvat 24 proeven, zes medaillons en de eindpuzzel. De volledige `npm run quality`-suite is geslaagd: opmaak, ESLint, 53 unit-/regressietests, TypeScript, productiebuild, eerste hoofdstuk, campagnepuzzels, mobiele invoer, acht platformroutes, zeven grondproeven en de zelfstandige HTML.

Daarna is de winkelcontext bij het opnieuw spelen van dakproeven hersteld. De gerichte browserregressie `tests/roof-assistance.mjs` controleert hulp voor waslijn 2 en schoorstenen 3 met een save waarin het Dakendorp al voltooid is. Zij controleert kosten, bewaren/herladen, gratis opnieuw oplossen en het herstellen van de touchknop na een gebiedswissel. Deze controle is opgenomen in `test:campaign`. Na die reparatie zijn opmaak, ESLint, alle 53 tests, TypeScript/productiebuild, campagnepuzzels, mobiele touch en de zelfstandige HTML opnieuw gecontroleerd en geslaagd.

## Methode en bewijs

- Het eerste hoofdstuk is vanaf een nieuw avontuur gespeeld: vier voorwerpen verzamelen, herladen, opzettelijk van de waslijn vallen, actief uitspelen, verkeerde en juiste kleurcode, drie echte Rinus-treffers verliezen en daarna ontwijken/achtervolgen/vangen.
- De overige proeven gebruiken geldige checkpointfixtures om iedere proef afzonderlijk te controleren. De voltooiing gebeurt met echte toetsen of interfaceknoppen. De spelmodellen worden tijdens het spelen niet aangepast om te winnen.
- Alle acht platformroutes zijn met obstakels zonder gekochte hulp gehaald. De controller maakt ook fouten; checkpoints en herkansingen worden daadwerkelijk gebruikt. De overgang 5 → 6 controleert de nieuwe vaardigheid en vernieuwende HUD. De echte laatste vangst bij 24 gaat door naar de medaillonpuzzel en de cadeauonthulling.
- De zeven grondproeven zijn zonder hulp gehaald. Knaagtand is apart getest op verlies, schone herkansing en de onmogelijkheid om uitsluitend stilstaand spatie/F te blijven gebruiken. Zijn vallen zijn eenmaal per poging bruikbaar.
- Puzzels hebben onafhankelijk geteste unieke oplossingen. De browser weigert verkeerde oplossingen en controleert de eindscore en het herladen van de finale.
- Chromium-emulatie op 390 × 844 controleert native touch-joystick, springen, winkel, aankoop en herladen. Het eerste hoofdstuk controleert ook fullscreen, reset en herhaald werkbankgebruik zonder oplopende tweens.
- De zelfstandige HTML is via een interne server als enig bestand aangeboden. Het eerste spoor en de nieuwe bosregio laden zonder externe assets of diensten. ZIP-inhoud en CRC zijn gecontroleerd.

Screenshots staan buiten de broncode in `/tmp/sander-kat-qa`; relevante desktop-, mobiele en finalebeelden zijn visueel bekeken. `SANDER_SCREENSHOTS` kan de uitvoermap wijzigen, ook in CI.

## Grenzen

Dit is geen menselijke moeilijkheidsmeting en geen gemeten speelduur van 90 minuten. De automatische controllers mogen de spelstatus lezen om hun invoer te kiezen. Echte iOS-/Android-apparaten zijn niet getest. Direct `file://` openen is door het beleid van de beheerde Cloud-browser geblokkeerd; de volledige zelfstandige HTML is intern via HTTP gecontroleerd. Er is geen openbare publicatie of wijziging van portaaltoegang gedaan.

## Reparatie besturing en doolhof — 9 december 2026

Vervaagde dakdecoratie blokkeert Sander niet meer tijdens het Rinus-gevecht; buiten het gevecht blijven de gewone botsingen actief. Snelheden, sprint-/vangvensters, schade en moeilijkheidsinstellingen zijn gelijk gebleven. Het doolhof heeft een blijvende startknop/E-route, WASD/pijltjesbesturing en beter zichtbare mobiele pijlknoppen. De toetsenlistener wordt bij sluiten of wisselen van het venster verwijderd.

`npm run test:reported-bugs` controleert alle vier oude blokkadeplekken, diagonaal ontwijken, de echte sluiproute 6 → doolhof 7 → Victor 8, opnieuw openen vanuit het lege veld, toetsen na sluiten en native mobiele touch. Daarnaast worden de eerste volledige spelroute, alle puzzelborden, de 53 tests en de nieuwe zelfstandige HTML opnieuw gecontroleerd. De zelfstandige test opent ook proef 7 en zet met het toetsenbord een stap. Screenshots: `rinus-free-movement-mobile.png` en `maze-start-mobile.png` in de QA-map. Deze reparatie verandert het save-schema niet.

## Moeilijkheid Victor/haven, foutloze duik en nachtjacht — 9 december 2026

Victor heeft verplichte dubbele sprongen (ook boven de maximale enkele sprong mét hulp), negen horizontaal bewegende stammen en een achtervolgingslijn van 190 in plaats van 165 wereldpixels per seconde. De haven heeft vier patrouillemuizen en drie vleermuizen. Positiehelpers voor de bewegende platforms en vijanden worden gedeeld door physics en rendering. Vaste checkpointplatforms hebben geen patrouille op hun oppervlak.

De platformtests controleren baseline en hulp op 30/60 fps, echte vijandbotsingen en het blokkeren van een route met alleen enkele sprongen. Alle 66 tests slagen. Beide gewijzigde routes zijn met echte toetsen zonder hulp uitgespeeld. `tests/trial-tuning.mjs` controleert een late duikfout met volledige reset, een foutloze voltooiing, F op een muis buiten zijn rustfase, vier bewegende muizen vangen en native mobiele dubbele sprong/vangknop. De duik heeft geen tussenpunten meer; alfabetstukjes resetten bij iedere fout, wereldvissen blijven eenmalig verzameld.

Desktop- en mobiele screenshots zijn visueel bekeken. Onder meer `harbor-moving-enemies.png`, `mobile-victor-double.png` en `mobile-dark-capture.png` staan in de QA-map. De standalonecontrole laadt ook de gewijzigde havenproef met de nieuwe ingesloten sprites. De meeste overige browserroutes zijn niet opnieuw volledig gespeeld; hun platformconfiguraties zijn ongewijzigd en worden door de gedeelde unit-/regressietests gecontroleerd. De savekey en economie zijn gelijk gebleven.

## Vier extra proeven en zwaardere slotparcoursen — 9 december 2026

De campagne bevat nu 24 hoofdproeven en vier extra proeven vóór 10, 12, 15 en 22. Een apart gecontroleerde save-migratie bewaart oude hoofdvoortgang, visvoorraad en finale. Afgeronde hoofdproeven worden niet opnieuw geblokkeerd. Nieuwe spelers doen de extra proeven op hun invoegplaats. De vier eenmalige beloningen verhogen het maximale nieuwe-avontuurbudget naar 46; hints kosten 2 en permanente hulp 3.

De modeltests controleren het niet kunnen overslaan van gevangenis-/torenlagen, ook met drie hogere hulpsprongen. Gammele stammen vallen na 1 seconde (1,5 met hulp); ongebruikte stammen blijven staan, verlaten stammen blijven aftellen en respawn herstelt ze. De finale heeft vleermuizen en een laser die met 290 pixels/s (270 met hulp) sneller dan lopen gaat. Een gesimuleerde looppoging kan zelfs het eerste checkpoint niet veiligstellen; sprinten blijft met hulp nodig. Normale en geholpen modelroutes zijn op 30/60 fps voltooid.

De nieuwe kraan is met echte WASD/E-invoer zonder hulp uitgespeeld: vier vrachten in 61,9 spelseconden, nul fouten. De browser controleert winkelpauze met een vastgegrepen last, de eenmalige visbeloning en doorgang naar 10. Mobiele Chromium-emulatie controleert joystick, E, hulp kopen en hervatten. De mobiele HUD is na visuele controle compacter gemaakt.

De drie nieuwe puzzels hebben volledige modeloplossingen. De krattenroute vraagt 46 stappen en 17 duwen; een afzonderlijke zoekcontrole vond dit als kortste route. De spiegels zijn over alle 512 standen gecontroleerd; alleen de twee afleiders mogen variëren. De fabriek heeft exact één werkend plan onder 4096 instellingen. Het normale tijdvenster is 180 ms, met hulp 480 ms. Vroege, late en ontbrekende invoer laten eerdere geslaagde fabriekspakketten staan. Alle drie zijn in de echte desktopinterface zonder hulp voltooid. De borden herstellen bij wisselen naar winkel/menu; lopende borden worden niet per stap naar localStorage geschreven.

De uitgebreide zelfstandige-HTML-test laadt alle vier extra proeven via hun echte opgeslagen routepositie en opent gesloten puzzels opnieuw met E. De test controleert dat ook hun illustraties zijn ingesloten; er zijn geen externe assets of diensten nodig. Rechtstreeks file:// en fysieke mobiele apparaten blijven buiten deze Cloudtest.

Ook de vier gewijzigde slotroutes zijn met echte toetsen zonder gekochte hulp voltooid: 18 in 95,7 spelseconden met 15 misstappen, 20 in 38,0 met 5, 23 in 37,2 met 1 en 24 in 25,1 met 1. De laatste route is doorgetest van de echte vangst naar medaillonpuzzel, eindscore en cadeauhint. De controllers lezen spelstatus om invoer te kiezen; deze cijfers zijn geen voorspelling van menselijke speelduur of moeilijkheid. De 112 model-/regressietests, ESLint, TypeScript en productiebuild slagen. De aparte integratiereview vond een fout in de vlagnummering van 24; die is gecorrigeerd naar vier platforms per vlag.

De nieuwe browserchecks zijn opgenomen in `npm run test:interludes` en `quality`. Mobiele touch op alle vier extra proeven, betaalde hulp/hints en menuherstel slagen. Ook de bestaande dakproefwinkel, alle oude puzzelborden/finale en de gemelde Rinus-/doolhofregressies zijn opnieuw geslaagd. De bewegingstest wacht nu op verstreken speltijd in plaats van uitsluitend wandkloktijd, zodat lage framerate tijdens gelijktijdige browsertests geen onterechte botsingsmelding geeft. De HTML-controle test tevens de werkbank met alle 28 keuzen, een extra proef en een rechtstreeks hoofdcheckpoint. De overige ongewijzigde actieproeven zijn in deze wijziging niet opnieuw helemaal uitgespeeld.

Na de visuele controle is ook de mobiele platform-HUD teruggebracht tot een smalle statusregel, zodat de volgende klimlaag zichtbaar blijft. De gedetailleerde proefnaam en hulpinformatie blijven via de missie en inventaris beschikbaar. Deze opmaak is opnieuw op de gevangenis, toren en finale in mobiele Chromium-emulatie gecontroleerd.

## Eén checkpoint, drie levens en zwaardere denkpuzzels — 9 december 2026

Alle acht springproeven (5, 8, 9, 18, 19, 20, 23, 24) hebben precies één vast checkpoint in het midden. Start en eindplatform zijn veilig maar tellen niet als checkpoints. De stammen zijn smaller, vaker bewegend of verder uit elkaar; de haven heeft vier vleermuizen. De verplichte dubbele sprongen en het niet kunnen overslaan van klimlagen blijven intact.

Elke val, botsing en verlopen klok verbruikt één leven. De eerste twee verliezen behouden het bereikte checkpoint; het derde wist het onmiddellijk en reset plaats, klok, gammele stammen en achtervolging voor een nieuwe poging. Gekochte hulp, visjes en andere voltooide proeven blijven behouden. Resterende levens staan in compatibele records en worden bij herladen hersteld. Oude tussenpunten worden naar het enige nieuwe checkpoint vertaald als ze daar voorbij lagen. Bij voltooien worden de tijdelijke pogingrecords verwijderd. De aparte browsercheck `platform-lives.mjs` controleert dit op alle acht niveaus, inclusief vallen tijdens respawnbescherming, herladen na het eerste verlies én herladen terwijl het nederlaagvenster nog openstaat.

Het doolhof heeft vier gedeelde tandwielstanden, drie verplichte zegels en twee patrouilles. Alle huidige en volgende muisvakken zijn zichtbaar. Wachten verbruikt een beurt; een dichte wand/poort niet. De kortste veilige route vraagt 90 beurten zonder hulp, 78 met hulp. De hulp opent twee poorten tegelijk en leidt één muis af; de overblijvende muis kan nog steeds vangen. De volledige desktoproute en een mobiele route met hulp zijn met echte toetsen/aanraakknoppen voltooid. Winkel, sluit/heropen, wachten, beloning en luisteren na vensterwissels zijn gecontroleerd.

Het krattenmagazijn bevat vijf kratten in twee schachten met een smalle doorgang. Een afzonderlijke A*-zoekcontrole vond een minimum van 68 duwen; de geverifieerde looproute gebruikt 244 stappen en die 68 duwen. Dit is geen bewijs dat 244 de kortste looproute is. De daadwerkelijke desktoproute is via de toetsen uitgespeeld. Ongedaan maken, menuherstel en mobiele trekhulp blijven beschikbaar.

De modelroutecontroller voorspelt gewone sprongen en kiest vervolgens uitsluitend beweging/spronginvoer; het echte spel wordt niet aangepast om te winnen. De controles passen dezelfde drielevensregel toe en testen normale en geholpen routes op 30/60 fps. De complete set bevat nu 125 geslaagde model- en regressietests. Menselijke moeilijkheidsbeleving en fysieke iOS/Android-apparaten zijn niet gemeten.

Alle acht gewijzigde springroutes zijn met echte toetsen zonder gekochte hulp voltooid, inclusief de laatste vangst, medaillonpuzzel en cadeauonthulling. De controller verloor in 5 twee levens, in 8 nul, in 9 twee, in 18 nul, in 19 in totaal 23 over meerdere volledige pogingen, in 20 één, in 23 nul en in 24 nul. Bij 19 zijn dus ook echte derde-verlies-herstarts doorlopen. Dit zijn geautomatiseerde controllers die de status mogen lezen en voorspellen, geen menselijke moeilijkheidsmeting. De oorspronkelijke puzzelborden/finale en de nieuwe zelfstandige HTML zijn opnieuw gecontroleerd. De overige ongewijzigde actieproeven zijn deze ronde niet volledig herspeeld.

De mobiele springbesturing, gekochte hulp/herladen en alle drie overige extra puzzelregressies (inclusief de drie echte fabriekstikmomenten) zijn daarna ook geslaagd. De productie-HTML laadt het gewijzigde doolhof en krattenbord zonder externe bestanden. Een extra mobiele HTML-controle herstelt proef 23 bij het enige checkpoint met twee resterende levens en controleert de compacte statusregel; screenshot `strict-standalone-mobile.png`. Direct file:// openen blijft in deze beheerde Cloud-browser niet bevestigd.
