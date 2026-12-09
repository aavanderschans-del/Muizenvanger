# Sander Kat: De Grote Muizenjacht

Een Nederlandstalige, handgeschilderde browsergame met Phaser 3, TypeScript en Vite. Alle **24 uitdagingen in zes gebieden** zijn aangesloten, met zijwaarts platformen, achtervolgingen, sluipen, puzzels, muizengevechten en een medaillonfinale. De moeilijkheid loopt op; de speelduur van circa 90 minuten uit de oorspronkelijke briefing is geen gemeten of gegarandeerde speelduur.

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

Het centrale commando **`npm run quality`** controleert opmaak, ESLint, TypeScript, unit-/regressietests, productiebuild en de browserroutes van alle gebieden. `npm run test:gameplay` controleert het eerste hoofdstuk met echte toetsenbordacties, de verkeerde en juiste puzzeloplossing, opslaan/herladen en de mobiele joystick. `npm run test:campaign` speelt de overige actieproeven en puzzels vanuit hun checkpoints, plus de finale en mobiele platformbesturing. De tests gebruiken een bestaande ontwikkelserver of starten en stoppen zelf een lokale testserver. Een geïnstalleerde Chromium-browser is nodig (`/usr/bin/chromium`); stel indien nodig `CHROMIUM_PATH` in. `SANDER_URL` kan de doel-URL wijzigen. Schermafdrukken komen standaard in `/tmp/sander-kat-qa`, buiten de broncode. De GitHub Actions-configuratie voert dezelfde centrale controle uit zodra dit project in een GitHub-repository wordt gebruikt; de workflow is nog niet op GitHub uitgevoerd.

De [projectafspraken](AGENTS.md) en [herbruikbare professional-development-skill](docs/professional-development.md) leggen de werkwijze vast. De skill is projectlokaal geplaatst; een globale gebruikersinstallatie was niet mogelijk in de alleen-lezen gebruikersmap van deze Cloudomgeving.

Stop de ontwikkelserver voordat je `npm run preview` start. Om de game te publiceren kun je de inhoud van `dist/` aanbieden met iedere statische webhost. Serveer vanaf de hoofdroute `/`. De gewone `dist/index.html` heeft HTTP(S) nodig. De zelfstandige versie hieronder kun je wel direct als lokaal bestand openen.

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

De platformparcoursen hebben gaten, bewegende platforms, slingerende obstakels, coyote time, checkpoints en herkansingen. Dubbele sprong volgt na proef 5, Snelle poten na 8, Nachtzicht na 13 en Muurklimmen na 18. De kaart laat vrijgespeelde proeven opnieuw bezoeken. Proef 19 bestaat uit negen opeenvolgende hindernissecties met elk een checkpoint.

Victor vraagt nu op meerdere plekken verplicht een dubbele sprong; negen boomstammen bewegen heen en weer en de rode achtervolgingslijn gaat sneller. In de haven lopen vier patrouillemuizen over de platforms en vliegen drie vleermuizen door de sprongroutes. Gekochte hulp vertraagt deze vijanden en verruimt landingen.

De grote duik moet foutloos: elke balkbotsing herstart de volledige poging en zet alle alfabetstukjes terug. Dit geldt ook met hulp. In het donker zoek je met Q vier muizen en vang je ze van dichtbij met F of de vangknop, ook als ze bewegen.

## Visjes, hulp en eindscore

Een nieuw avontuur kan maximaal **42 visjes** verdienen: één per nieuwe proef, één extra per hoofdbaasmijlpaal en twee optionele wereldvissen per gebied. Herhalen levert geen nieuwe beloning op. Een hint kost **2 visjes** en is daarna gratis terug te lezen. Hulp voor één proef kost **3 visjes**, blijft voor die proef bewaard en maakt bijvoorbeeld de lijn rustiger, landingen ruimer, vijanden trager of vangmomenten langer. De precieze hulp staat vóór aankoop in de inventaris. Er is geen gratis algemene hulpstand meer.

Elke overgebleven vis is **100 eindpunten** waard. Zonder uitgaven en met alle vissen is dat 4200 punten. Oude visvoorraden blijven behouden bij deze update; daardoor kunnen bestaande saves hoger scoren. Het openingsverhaal, de inventaris en de finale leggen dit uit. De cadeauhint wordt als eindbeloning pas na proef 24, zes verschillende medaillons en een goed opgeloste eindpuzzel getoond.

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

Het levende muizendoolhof speel je in het doolhofvenster met WASD, pijltjestoetsen of de pijlknoppen; elke druk zet één stap. Staat alleen het bosveld in beeld, klik dan op **Start het muizendoolhof** of druk op **E** om het venster te openen.

## Opslaan

Opslag gebeurt uitsluitend lokaal onder `sander-kat.avontuur.v1` in `localStorage`. Gebiedspositie en kaart worden ongeveer iedere 2,5 seconden opgeslagen; gevonden items, opgeloste uitdagingen en instellingen onmiddellijk. Een beschadigde save wordt gevalideerd en waar nodig hersteld naar veilige waarden. Bij geblokkeerde opslag kun je verder spelen; de status meldt dat bewaren niet beschikbaar is.

Saves zijn gekoppeld aan browser en websiteadres. Een andere browser, privévenster of ander previewadres heeft een eigen voortgang. **Nieuw avontuur** vraagt eerst bevestiging voordat de lokale voortgang wordt gewist.

## Bestaande saves en opnieuw proberen

Bestaande saves blijven behouden. De oude pootafdruk wordt gemigreerd naar het groene blad; de nieuwe blauwe knoop is nog op het plein te vinden. Voltooide uitdagingen, vissen en medaillons worden niet gewist. De waslijn en de schoorsteenpuzzel kun je opnieuw spelen via hun gewone interactiepunten. Dat geeft geen dubbele beloningen. De moeilijkere waslijn gebruikt een apart record (`balanceV2`); oude records blijven in de save bewaard.

## Ontwikkelmenu

Open met **Ctrl + Shift + D** (ook met een Nederlands toetsenbord). Dit is een lokale werkbank voor de maker, geen beveiligde beheerdersomgeving. De maker kan:

- elk van de 24 uitdagingen bij het juiste checkpoint starten;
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
