# Aanvullende gamekwaliteit

Lees dit bij gameontwikkeling, samen met de webreferentie voor browsergames. Gebruik `$develop-web-game` indien beschikbaar en lees de toepasselijke skill; meld het wanneer die ontbreekt en ga met beschikbare hulpmiddelen door. Deze referentie vervangt geen projectspecifieke gamearchitectuur.

## Ontwikkeling

- Behoud bestaande spelmechanieken en voortgang. Maak bewegingssystemen, vijandgedrag en levels herbruikbaar en modulair waar dit het huidige spel helpt.
- Zorg voor responsieve, vloeiende besturing, een stabiele framerate, consistente spelregels en betrouwbare botsingsdetectie. Baseer performancewijzigingen op metingen, met aandacht voor tijdstappen, framepieken en geheugen waar relevant.
- Ondersteun toetsenbord en touchscreen waar van toepassing; controleer focus, loslaten/annuleren van input en weergave bij verschillende schermformaten.
- Houd animaties en grafische vormgeving professioneel en consistent. Gebruik de asset- en browsercontroles uit de webreferentie.
- Maak checkpoints, respawn en opslag/herstel van voortgang betrouwbaar. Vermijd circulaire afhankelijkheden in spelprogressie en code, onoplosbare puzzels en situaties waarin de speler permanent vastloopt.

## Speeltests

Test afzonderlijke mechanismen én volledige haalbare routes door het spel, inclusief samenhang tussen levels. Controleer waar aanwezig start, pauze/hervatten, verliezen, opnieuw proberen, checkpoints, opslag na herladen, levelovergangen en het einde.

Probeer ongunstige situaties: botsingsranden, vallen, onderbroken input, gelijktijdige acties, herhaald herstarten en ontbrekende opgeslagen voortgang. Verifieer dat de speler kan herstellen en de route kan voltooien.

Stel tijdslimieten, moeilijkheid en uitdagingen af op echte speeltests. Beschrijf de geteste route en omstandigheden; claim geen haalbaarheid op basis van alleen codelezing of een kort gestart spel. Leg relevante screenshots en consolebevindingen vast, herstel problemen en herhaal getroffen routes.
