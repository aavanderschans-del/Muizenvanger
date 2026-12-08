# Professional development

Herbruikbare Codex-skill voor professionele softwareontwikkeling. De korte hoofdworkflow staat in `SKILL.md`; specialistische instructies worden alleen geladen wanneer de opdracht ze nodig heeft. Er zijn geen runtime-afhankelijkheden, betaalde API's of vereiste plugins.

## Activeren

Open een project in een Codex-omgeving die lokale skills ondersteunt en waarin deze skill is geïnstalleerd en zichtbaar. Vermeld in je opdracht:

> Gebruik $professional-development om deze wijziging uit te voeren. Volg de AGENTS.md van dit project en rapporteer de echte controles en beperkingen.

De skill neemt geen projectstructuur of vaste testcommando's over. De toepasselijke `AGENTS.md` blijft daarvoor de projectbron, binnen de geldende instructiehiërarchie. Noem bij een beperkte opdracht ook de toegestane scope. De skill vraagt geen agents voor kleine klussen en voegt tooling alleen toe bij aantoonbare meerwaarde.

## Controleren of de skill actief is

Controleer eerst of de skill in de beschikbare skillcatalogus of selector van de betreffende Codex-omgeving staat. Herlaad zo nodig de sessie na installatie. Vraag vervolgens bijvoorbeeld:

> Gebruik $professional-development. Meld welk SKILL.md-bestand je hebt gelezen en welke referenties voor deze opdracht relevant zijn. Voer daarna de opdracht uit en rapporteer de controles die je echt hebt uitgevoerd.

Een vermelding van de naam alleen is geen bewijs dat de skill geladen is. Controleer of Codex het concrete bestand kon lezen en de workflow toepast. Vraag geen volledige dump van alle referenties: die zijn bewust conditioneel. Als Codex de skill niet kan vinden, gebruik de beschikbare skillinstallatie van die omgeving of geef het concrete bestand als instructie; dat laatste is handmatig gebruik, geen bevestigde catalogusinstallatie.

## Bestanden en installatiebereik

- `SKILL.md`: naam, beschrijving, instructies en compacte workflow.
- `references/quality-and-tools.md`: kwaliteitsanalyse, toolkeuze, review en tests.
- `references/web-and-visual-qa.md`: browsertests, screenshots, mobiele interactie en ImageGen.
- `references/game-development.md`: gamearchitectuur en volledige speelroutes.
- `agents/openai.yaml`: optionele interfacegegevens voor Codex-versies die dit ondersteunen.

Deze map is een draagbaar skillpakket. De aanwezigheid in een projectmap bewijst geen installatie op gebruikersniveau. Kopieer bij installatie de hele map naar de gebruikers-skillmap die de betreffende Codex-omgeving ondersteunt; behoud de relatieve structuur. Gebruik de werkelijke configuratie of documentatie van die omgeving voor het installatiepad.

Een bevestigde gebruikersinstallatie in deze Cloud-omgeving geldt alleen voor de gebruikerscontext en opslag die daar beschikbaar zijn. Ze installeert de skill niet vanzelf op een andere computer, in een andere account of in een nieuwe Cloud-omgeving. Synchronisatie en persistentie zijn afhankelijk van de omgeving en mogen niet worden aangenomen. Installeer en verifieer het pakket daar afzonderlijk. Dit pakket bevat geen installatie- of synchronisatiescript.

## Validatie

Controleer YAML-frontmatter (`name` en `description`), de optionele interface-YAML en het bestaan van de drie gelinkte referenties. Controleer na installatie herkenning met de activatiestappen hierboven. Validatie van dit documentpakket bewijst geen geslaagde tests van een softwareproject; die voert de skill pas uit bij een concrete opdracht.
