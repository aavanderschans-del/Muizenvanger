# Web en visuele kwaliteitscontrole

Lees deze referentie bij webinterfaces, mobiele interacties, grafische assets of browsertests. Gebruik de bestaande projectstructuur en testcommando's.

## Test echte werking

Gebruik Playwright Interactive indien beschikbaar en geschikt; gebruik anders reguliere Playwright waar passend en beschikbaar. Als beide ontbreken, gebruik een beschikbare browsermogelijkheid. Benoem wat niet getest kon worden; codeanalyse vervangt geen browsertest.

Start de applicatie en open haar daadwerkelijk. Kies scenario's passend bij de wijziging en de regressierisico's:

- Vormgeving, navigatie, knoppen, formulieren, interacties en foutmeldingen.
- Desktop en relevante mobiele viewport; test touchbesturing waar van toepassing. Noem emulatie als emulatie, niet als test op een fysiek apparaat.
- Consolefouten, mislukte requests, laadgedrag en relevante laadtijden.
- Opslaan, herladen en herstellen van gegevens, lege/ongeldige invoer, randgevallen en bestaande kernflows.
- Toegankelijkheid waar relevant: toetsenbord, focus, labels, contrast en semantiek.

Maak screenshots op betekenisvolle momenten en bekijk ze ook visueel. Een opgeslagen screenshot of groene assertie alleen bewijst geen goede vormgeving. Herstel aangetroffen problemen en herhaal relevante scenario's. Vermeld screenshotlocaties en beperkingen in de oplevering wanneer nuttig.

## Visuele assets en ImageGen

Controleer of ingebouwde ImageGen (`$imagegen` of de beschikbare equivalente tool) beschikbaar is. Gebruik die bij passende visuele projecten voor originele illustraties, personages, achtergronden, sprites, spritesheets, gameassets, objecten/iconen, interface-elementen, start/eindschermen, animatieframes of stijlreferenties. Gebruik bestaande passende assets en aangeleverde referenties waar zinvol; genereer geen beelden zonder doel. Als ImageGen ontbreekt, meld dit en gebruik beschikbare, geschikte assets binnen de opdracht.

- Houd stijl, kleuren, personages en animatieframes consistent; gebruik relevante referentiefoto's volgens de beschikbare toolinstructies.
- Gebruik geen emoji's of simpele placeholders als definitieve graphics wanneer professionele illustraties gewenst zijn. Vervang tijdelijke placeholders vóór definitieve oplevering, of benoem expliciet de onvoltooide assets als vervanging geblokkeerd is.
- Organiseer bestanden volgens het project. Houd assets eenvoudig vervangbaar; vermijd onnodige koppeling van gameplay of interfacecode aan één afbeelding.
- Optimaliseer resolutie, bestandsgrootte en laadtijd. Controleer transparantie, uitsnedes, randen, spritesheet-indeling en animatie-overgangen.
- Beoordeel het uiteindelijke gebruik in een echte browser, op desktop en relevante mobiele weergaven. Controleer de compositie in context, niet alleen het losse bronbestand.
- Gebruik geen betaalde externe API zonder expliciete toestemming; installeer geen plugin alleen om een ontbrekende tool stilzwijgend te vervangen.
