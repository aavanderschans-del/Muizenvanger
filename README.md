# Sander Kat: De Grote Muizenjacht

Een Nederlandstalige, handgeschilderde browsergame met Phaser 3, TypeScript en Vite. Deze eerste speelbare bouwfase bevat **de vier uitdagingen van Het Dakendorp**. De overige twintig uitdagingen hebben metadata en voortgangsafhankelijkheden, maar zijn nog niet speelbaar. Dit is dus nog niet de volledige game van circa 90 minuten.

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

Het centrale commando **`npm run quality`** controleert opmaak, ESLint, TypeScript, unit-/regressietests, productiebuild en de volledige browserroute. `npm run test:gameplay` controleert het eerste hoofdstuk met echte toetsenbordacties, de verkeerde en juiste puzzeloplossing, opslaan/herladen en de mobiele joystick. De test hergebruikt de juiste ontwikkelserver of start en stopt een eigen lokale testserver. Een geïnstalleerde Chromium-browser is nodig (`/usr/bin/chromium`); stel indien nodig `CHROMIUM_PATH` in. `SANDER_URL` kan de doel-URL wijzigen. Schermafdrukken komen standaard in `/tmp/sander-kat-qa`, buiten de broncode. De GitHub Actions-configuratie voert dezelfde centrale controle uit zodra dit project in een GitHub-repository wordt gebruikt; de workflow is nog niet op GitHub uitgevoerd.

De [projectafspraken](AGENTS.md) en [herbruikbare professional-development-skill](docs/professional-development.md) leggen de werkwijze vast. De skill is projectlokaal geplaatst; een globale gebruikersinstallatie was niet mogelijk in de alleen-lezen gebruikersmap van deze Cloudomgeving.

Stop de ontwikkelserver voordat je `npm run preview` start. Om de game te publiceren kun je de inhoud van `dist/` aanbieden met iedere statische webhost. Serveer vanaf de hoofdroute `/`. De gewone `dist/index.html` heeft HTTP(S) nodig. De zelfstandige versie hieronder kun je wel direct als lokaal bestand openen.

## Spelen zonder portaal of installatie

Iedere build maakt ook **`dist/Sander-Kat.html`**. Dat ene bestand bevat de engine, wereld, sprites, lettertypen en licenties. Download het, sla het op en open het in Chrome of Edge; een account, webserver of installatie is niet nodig. Dit is de handige fallback als een Cloud-preview toegang weigert.

Met `npm run test:standalone` controleer je het zelfstandige bestand via een interne HTTP-testserver: starten, bewegen, een spoor vinden, opslaan/herladen en het dagboek, zonder aanvullende bestanden of diensten. Met `SANDER_STANDALONE_FILE=1` kun je dezelfde test direct via `file://` uitvoeren waar de browser dat toestaat. De beheerde Cloud-browser blokkeert die lokale bestandsroute; rechtstreekse bestandsopening is hier daarom niet bevestigd. Bewaar het HTML-bestand op dezelfde plek om dezelfde lokale save te blijven gebruiken; browsergedrag bij lokale bestanden kan verschillen.

## Wat is speelbaar?

1. **Het spoor van de dieven:** verken het plein, verzamel vier gekleurde voorwerpen en open het opsporingsdagboek.
2. **De wiebelende waslijnen:** loop zelf vooruit met W/↑ en stuur tegelijk bij met A/D of ←/→. Lopen en sprinten laten de lijn sterker wiebelen. Rem af voor slappe stukken en aangekondigde windstoten. Iedere helft heeft 20 seconden (28 met hulp); het rustpunt bewaart de eerste helft. De totale pogingstijd, inclusief herkansingen, wordt als record voor deze versie bewaard.
3. **Het geheim van de schoorstenen:** combineer de briefjes bij het groene blad, de blauwe knoop, de gele veer en de rode sjaal. De vier voorwaarden laten precies één volgorde toe. Verkeerde combinaties zijn onbeperkt opnieuw te proberen.
4. **Een kat landt altijd op zijn pootjes:** ontwijk de aangekondigde sprint van Razende Rinus, spring over hem heen en gebruik drie korte vangmomenten. Verdien je eerste medaillon.

De openingsvertelling, vissen, minimap, mist op de kaart, grotere wereldkaart, inventaris, dagboek, hints, instellingen, checkpointopslag en het ontwikkelmenu zijn aangesloten. Na Rinus is duidelijk aangegeven dat de volgende bouwfase nog volgt. De eindhint wordt hier niet als eindbeloning getoond.

## Besturing

| Toets           | Actie                                                                 |
| --------------- | --------------------------------------------------------------------- |
| WASD / pijltjes | Bewegen                                                               |
| Spatie          | Springen                                                              |
| Shift           | Sprinten                                                              |
| Ctrl / C        | Sluipen                                                               |
| E               | Onderzoeken, praten, waslijn verlaten                                 |
| F               | Vangen / pootactie                                                    |
| Q               | Speciale vaardigheid (dubbele sprong indien via ontwikkelmenu actief) |
| I               | Inventaris                                                            |
| J               | Dagboek                                                               |
| M               | Kaart                                                                 |
| Esc             | Pauze / menu sluiten                                                  |

Op kleine schermen staan een virtuele joystick en actieknoppen in beeld. Met het pijltje rechts sprint je zolang je de knop vasthoudt. De joystick stuurt ook de evenwichtsmeter. Via **Dagboek → Open je inventaris** kun je ook zonder toetsenbord bij je tas en de hints. In de instellingen kun je aanraakbesturing ook op desktop tonen. De hulpstand vergroot de balanstolerantie en de reactietijd bij Rinus. Wisselen van tabblad pauzeert de game automatisch.

## Opslaan

Opslag gebeurt uitsluitend lokaal onder `sander-kat.avontuur.v1` in `localStorage`. Gebiedspositie en kaart worden ongeveer iedere 2,5 seconden opgeslagen; gevonden items, opgeloste uitdagingen en instellingen onmiddellijk. Een beschadigde save wordt gevalideerd en waar nodig hersteld naar veilige waarden. Bij geblokkeerde opslag kun je verder spelen; de status meldt dat bewaren niet beschikbaar is.

Saves zijn gekoppeld aan browser en websiteadres. Een andere browser, privévenster of ander previewadres heeft een eigen voortgang. **Nieuw avontuur** vraagt eerst bevestiging voordat de lokale voortgang wordt gewist.

## Bestaande saves en opnieuw proberen

Bestaande saves blijven behouden. De oude pootafdruk wordt gemigreerd naar het groene blad; de nieuwe blauwe knoop is nog op het plein te vinden. Voltooide uitdagingen, vissen en medaillons worden niet gewist. De waslijn en de schoorsteenpuzzel kun je opnieuw spelen via hun gewone interactiepunten. Dat geeft geen dubbele beloningen. De moeilijkere waslijn gebruikt een apart record (`balanceV2`); oude records blijven in de save bewaard.

## Ontwikkelmenu

Open met **Ctrl + Shift + D** (ook met een Nederlands toetsenbord). Dit is een lokale werkbank voor de maker, geen beveiligde beheerdersomgeving. De maker kan:

- elk van de vier geïmplementeerde uitdagingen bij het juiste checkpoint starten;
- vissen en levens instellen;
- vaardigheidsflags wisselen;
- de uiteindelijke cadeauhint aanpassen;
- via Instellingen mobiele knoppen en hulpstand testen of het avontuur opnieuw beginnen.

Het starten van een uitdaging vervangt de lokale voortgang door de noodzakelijke voorgaande checkpoints. Nachtzicht en muurklimmen zijn nu alleen opgeslagen flags; de gebieden die deze vaardigheden nodig hebben volgen later. Geplande uitdagingen zijn bewust uitgeschakeld in de keuzelijst.

## Cadeauhint wijzigen

De standaardwaarde staat in `CONFIG.giftHint` in [`src/data.ts`](src/data.ts). De huidige exacte waarde is vastgelegd volgens de briefing. Voor een bestaande save wijzig je de tekst in het ontwikkelmenu en kies je **Instellingen bewaren**. De opgeslagen waarde heeft voorrang boven de standaardconfiguratie.

De functie `canRevealGift` vereist uitdaging 24, zes verschillende medaillons en een opgeloste eindpuzzel. De eindpuzzel en onthulling zijn **nog niet geïmplementeerd**. De optionele inspectie van het bord in Sander's thuishoek heeft de apart voorgeschreven inspectieregel; dit is geen finale-onthulling.

## Projectstructuur

```text
src/
  main.ts             # opstarten, Phaser-configuratie
  AdventureScene.ts   # wereld, collisions, springen, interacties, waslijn en Rinus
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

## Bekende beperkingen / volgende bouwfasen

- Hoofdstuk 2–6 en uitdagingen 5–24 zijn nog niet speelbaar; zie de [roadmap](docs/roadmap.md).
- Dit eerste hoofdstuk is een compacte demonstratie, geen gebalanceerde speelduur van 90 minuten. De vier kleurclues zijn een logische introductiepuzzel; de waslijn vraagt actief lopen en balanceren.
- De huidige waslijn combineert zelf lopen, tegensturen, remmen, slappe stukken en aangekondigde windstoten. Een uitgebreidere dakroute, bewegende obstakels en perfecte-landingsreeksen volgen in een volgende art-/movementpass.
- Rinus heeft één duidelijk aangekondigd sprintpatroon met drie vangmomenten. Uitgebreidere acrobatische bossfases volgen later.
- Dubbele sprong en de snelheidsflag hebben al effect via de werkbank. Nachtzicht en muurklimmen moeten nog aan hun eigen gebieden gekoppeld worden.
- De openingsscène is een geïllustreerde tekstvertelling, nog geen geanimeerde cutscene.
- Muziek is een lichte gesynthetiseerde melodie; afzonderlijke arrangementen per toekomstig gebied ontbreken nog. Geluid staat aanvankelijk uit en wordt pas na een gebruikersactie gestart.
- De spriteanimatie gebruikt richtings- en actieposes, nog geen volledige loopcycli.
- Grootste bundel is de Phaser-engine (ongeveer 360 kB gecomprimeerd inclusief spelcode). De illustraties worden lokaal meegeleverd.
- Mobiele layout en virtuele invoer worden in Chromium gecontroleerd; echte iOS-/Android-apparaten moeten in de mobiele optimalisatiefase worden getest.

## Ontwerp

Het [visuele concept](docs/visual-concept.png) bepaalt de terracotta-/olijfgroene wereld, papierkleurige interface, serifkoppen, koraalkleurige acties en de indeling met missie rechts. Voor bestuurbare top-down gameplay is de camera bewust hoger gezet dan in het concept. De ontwikkelde sprites en het afzonderlijk gegenereerde wereldbeeld sluiten daarbij aan.
