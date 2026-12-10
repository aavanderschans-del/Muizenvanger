# Sander Kat — projectafspraken

## Scope en bestaande werking

Dit project bevat zes gebieden, 24 hoofdproeven, vier extra proeven en een medaillonfinale. De extra proeven staan vóór 10, 12, 15 en 22; behoud de bestaande spelroute en oude voortgang. Lees `README.md` en `docs/roadmap.md` voor de actuele scope; presenteer geplande functies nooit als speelbaar. Behoud werkende functionaliteit, saves en toetsenbord-/aanraakbesturing. Begin niet opnieuw.

## Programmeerprincipes

- **DRY:** hergebruik bestaande functies; houd één bron voor configuratie en voortgangsregels.
- **KISS:** kies de eenvoudigste betrouwbare oplossing.
- **YAGNI:** bouw alleen wat de huidige opdracht nodig heeft.
- Scheid verantwoordelijkheden; houd functies, modules en bestanden overzichtelijk en vermijd onnodig grote bestanden.
- Gebruik duidelijke, consistente namen; maak functionaliteit modulair en herbruikbaar zonder onnodige abstracties, complexiteit of afhankelijkheden.
- Verwijder aantoonbaar ongebruikte code. Optimaliseer alleen waar metingen of concrete problemen meerwaarde aantonen.
- Hardcode geen gegevens die configureerbaar horen te zijn. Bewaar geen gevoelige gegevens in publieke broncode.
- Bewaak compatibiliteit, veiligheid, schaalbaarheid en onderhoudbaarheid. Migreer of herschrijf alleen met aantoonbare meerwaarde.

## Architectuur en configuratie

Phaser 3 + TypeScript + Vite, zonder backend. `data.ts` beheert de configuratie, hoofdstukken en dependency map. `state.ts` beheert validatie, lokale saves en eenmalige beloningen. `controls.ts` beheert invoer. `AdventureScene.ts` beheert het Dakendorp, de waslijn en Rinus. `CampaignScene.ts` beheert de overige actieproeven met herbruikbare regels uit `platform.ts`; `platform-attempt.ts` beheert compatibele pogingrecords en de drielevensregel. `InterludeScene.ts` en `crane.ts` beheren de havenkraan; `interlude-puzzles.ts` en `interlude-puzzle-ui.ts` de spiegels en kratten, met het exacte referentiebord in `warehouse-board.ts`. `trail-puzzle.ts` en `trail-puzzle-ui.ts` beheren het spoorbord; de interne save-ID blijft `factory` voor compatibiliteit. Metadata staat in `interludes.ts`. `guide.ts` beheert de korte introducties, gratis volledige spelregels en cadeaubruggen; `guide-view.ts` de optionele weergave. `puzzles.ts` bevat de detectiveborden en medaillonpuzzel. `economy.ts` beheert prijzen, beloningen en score. `ui.ts` beheert DOM-interface en menu's. Houd nieuwe gebiedscontent modulair; maak geen extra mega-scene van alle zes gebieden.

Savekey: `sander-kat.avontuur.v1`. Wijzig het schema alleen met compatibele validatie/migratie en regressietests. Gegevens blijven lokaal. De verborgen werkbank is een lokale ontwikkelfunctie en geen beveiligingsgrens. De finale mag de hint alleen via de volledige finalevoorwaarden onthullen. De afzonderlijk voorgeschreven bordinspectie blijft intact.

Springproeven 5, 8, 9, 18, 19, 20, 23 en 24 hebben elk precies één checkpoint halverwege. Na drie verloren levens begint alleen dat level opnieuw en wordt het checkpoint gewist. Levens blijven bij herladen bewaard; visjes, gekochte hulp en eerder voltooide proeven blijven behouden. Bewaak deze regels bij latere uitbreidingen.

## Proportionele ontwikkelcyclus

Analyseer bestaande code en hergebruik, afhankelijkheden en concrete risico's. Maak een passend plan, implementeer, voer een afzonderlijke review uit, controleer duplicatie en complexiteit, test de echte werking, herstel fouten, controleer regressies en werk relevante documentatie bij. Gebruik Git om werkende versies te bewaren; maak kleine, duidelijke commits en publiceer niet zonder opdracht.

Gebruik bij grotere opdrachten waar zinvol een onafhankelijke reviewer/tester of andere specialist. Wijs ieder bestand aan één schrijver toe. Kleine veranderingen hebben geen agententeam nodig. Vraag alleen om wezenlijke ontbrekende informatie of toestemming; houd de bestaande opdracht gaande.

## Kwaliteitscontroles

- `npm run quality`: opmaakcontrole, ESLint, TypeScript, unit-/regressietests, productiebuild en browserroutes.
- `npm run test:gameplay`: volledige eerste spelroute in Chromium, saves/herladen, puzzel, Rinus en mobiele joystick. De test start zelf zo nodig een lokale server en gebruikt een geïsoleerd browserprofiel.
- `npm run test:strict`: checkpoint-/levensverlies en herladen in alle acht springproeven, plus de nieuwe doolhofroute en mobiele invoer.
- `npm run test:interludes`: vier extra proeven met echte bediening, winkel/menuherstel en mobiele emulatie.
- `npm run format`: bewuste opmaakwijzigingen.

Gebruik alleen passende tools: Prettier, ESLint, TypeScript, Node's ingebouwde testrunner en Playwright. Voeg Vitest, jscpd, Knip, Lighthouse of hooks pas toe bij aangetoonde meerwaarde. Verzwak geen tests of controles om een fout te verbergen. CI voert de relevante kwaliteitscontroles en de spelroute uit.

Na wijzigingen in zichtbaar gedrag: open de echte app, controleer desktop en mobiel, toetsenbord en joystick, menu's, console, opslag/herstel en relevante randgevallen. Bewaar testbeelden buiten de broncode en beoordeel ze visueel. Rapporteer concreet wat wel/niet is getest en welke beperkingen overblijven.

Houd introducties bij twee of drie korte zinnen en volledige spelregels opvraagbaar. Zet geen tekstlabels boven boomstammen; behoud visuele waarschuwingen voor gevaar. Bewaar echte puzzelaanwijzingen en de finalevoorwaarden. Verander de exacte Sokoban-referentie niet ongemerkt.

## Game en beelden

Gebruik de beschikbare gameontwikkelingsskill als die aanwezig is; verzin geen niet-beschikbare tool. Test complete routes, haalbaarheid, checkpoints, botsingen, eerlijke aangekondigde aanvallen en herstel na fouten. Voorkom vastlopen en circulaire progressie. Stem moeilijkheid af op echte pogingen. Controleer framerate en geheugen bij concrete signalen.

Gebruik de ingebouwde ImageGen voor professionele art; houd stijl, personages en poses consistent. De referentiefoto dient alleen als karakterinspiratie. Geen emoji's of simpele placeholders als definitieve gameart. Bewaar vervangbare assets in `public/assets`, controleer transparantie en spritesheetuitsnedes, en weeg bestandsgrootte af tegen beeldkwaliteit. HUD, iconen, invoer en spelregels blijven code. Gebruik geen betaalde externe API zonder toestemming.

## Herbruikbare werkwijze

De skill `.agents/skills/professional-development/SKILL.md` beschrijft de projectoverstijgende workflow en conditionele verdiepingen en is in dit project geplaatst. De gebruikersmap van deze Cloudomgeving is alleen-lezen; een globale gebruikersinstallatie is hier niet bevestigd. Zie `docs/professional-development.md` voor activatie en meenemen naar andere projecten. Deze `AGENTS.md` is de bron voor projectspecifieke scope, architectuur en commando's; voorkom dubbele of strijdige projectregels in de skill. De expliciete opdracht van de gebruiker blijft leidend.
