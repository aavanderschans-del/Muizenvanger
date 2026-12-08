# Professionele ontwikkelstandaard

De projectafspraken staan in [AGENTS.md](../AGENTS.md). De herbruikbare skill staat in [.agents/skills/professional-development/SKILL.md](../.agents/skills/professional-development/SKILL.md). De hoofdworkflow is kort; de drie specialistische referenties worden alleen gelezen wanneer ze relevant zijn.

## Activatie en controle

Open een nieuwe Codex-sessie in dit project en gebruik:

> Gebruik $professional-development. Meld welk SKILL.md-bestand je hebt gelezen en voer de opdracht uit volgens AGENTS.md.

Controleer de beschikbare skills of skillselector. Laat Codex het concrete bestand noemen dat daadwerkelijk is gelezen. Alleen de naam in een antwoord bewijst geen activatie. Als de omgeving lokale skills niet automatisch registreert, verwijs dan expliciet naar `.agents/skills/professional-development/SKILL.md`; dit is handmatig toepassen, geen bevestigde catalogusregistratie.

## Gebruikersniveau en andere projecten

De skill is **projectlokaal geplaatst en gevalideerd**. De gebruikersmap van deze Cloudomgeving bleek alleen-lezen bij de installatiepoging; een installatie voor de hele gebruiker is daarom niet bevestigd. De skill staat ook niet automatisch op je Windows-computer, in andere Cloudomgevingen of in andere accounts. Dit project behoudt de afspraken via AGENTS.md.

Download het aparte skillpakket en pak het uit. Kopieer de map `professional-development` naar de persoonlijke skillmap van je Codex-installatie, doorgaans:

- Windows: `$HOME\.agents\skills\professional-development`
- Linux/macOS: `~/.agents/skills/professional-development`

Behoud de onderliggende mappen `references` en `agents`. Start daarna een nieuwe sessie en controleer herkenning zoals hierboven. Voor één ander project kun je de map in `<project>/.agents/skills/` plaatsen. Controleer het ondersteunde pad van jouw Codex-versie; globale synchronisatie of blijvende Cloudopslag wordt niet verondersteld.

## Passende tools

Geconfigureerd: ESLint, Prettier, TypeScript, Node's ingebouwde testrunner, Playwright en een GitHub Actions-workflow. Het centrale commando is:

```bash
npm run quality
```

Dit controleert opmaak, lint, types, unit-/regressietests, productiebuild en de volledige geïmplementeerde spelroute. De browsertest hergebruikt de juiste lokale server of start en stopt een eigen Vite-testserver. Een geïnstalleerde Chromium-browser is nodig; geef een afwijkend pad met `CHROMIUM_PATH` op. Testbeelden blijven buiten de broncode.

Niet toegevoegd: Vitest (de bestaande Node-tests volstaan), Knip/jscpd (de huidige omvang rechtvaardigt nog geen extra analyselaag), Lighthouse (een aparte toegankelijkheids-/performance-audit volgt wanneer die nodig is), en Git-hooks (de centrale controle en CI dekken de huidige behoefte). GitHub Actions is als bestand voorbereid, maar niet op GitHub uitgevoerd: er is geen remote repository gepubliceerd.

`skill-creator` en `develop-web-game` zijn in de beschikbare cloud- en executorcatalogi en lokale skillbestanden niet gevonden. De herbruikbare skill is daarom handmatig gemaakt en gevalideerd. Ingebouwde ImageGen en de beschikbare frontend-/cloudvaardigheden zijn gebruikt. De grafische assets zijn in een echte browser bekeken.
