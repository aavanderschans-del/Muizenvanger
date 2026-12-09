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
