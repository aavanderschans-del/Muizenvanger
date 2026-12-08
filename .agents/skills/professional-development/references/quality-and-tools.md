# Toolselectie en kwaliteitschecks

Lees deze referentie wanneer kwaliteitsanalyse, checks of tooling deel van de opdracht zijn. Volg bestaande `AGENTS.md`, stack en scripts; gebruik geen verzonnen standaardcommando's.

## Proportionele analyse

Bekijk de gewijzigde onderdelen en hun aanroepers. Onderzoek waar relevant duplicatie, ongebruikte functies/bestanden/afhankelijkheden, te grote bestanden, inconsistente patronen, onnodige complexiteit, performance, geheugenlekken, beveiliging, foutafhandeling, ontbrekende tests, mobiele problemen en visuele inconsistenties. Leg een concreet symptoom, risico of meetresultaat vast voordat je opruimt of optimaliseert. Let bij dynamische imports, reflectie en configuratie op vals-positieve meldingen van ongebruikte code.

## Kies hulpmiddelen op meerwaarde

Inventariseer eerst geïnstalleerde tools, package scripts, lockfiles, hooks en CI. Voer bestaande relevante controles uit. Introduceer alleen ontbrekende tooling die de huidige stack en opdracht aantoonbaar helpt; een volledige lijst installeren is geen doel. Voeg geen onnodige afhankelijkheden toe en migreer niet uitsluitend om een hieronder genoemd hulpmiddel te gebruiken. Respecteer gebruikersinstructies over installaties en kosten.

| Hulpmiddel                            | Wanneer passend                                                                                |
| ------------------------------------- | ---------------------------------------------------------------------------------------------- |
| ESLint                                | Lintregels voor bestaande JavaScript/TypeScript-code.                                          |
| Prettier                              | Consistente opmaak wanneer het project dit gebruikt of nodig heeft; voorkom brede opmaakruis.  |
| TypeScript/typechecker                | Bestaande typecontrole en gerichte typefouten; geen ongevraagde stackmigratie.                 |
| jscpd                                 | Vermoedelijke duplicatie bij grotere of terugkerende patronen; beoordeel resultaten handmatig. |
| Knip                                  | Analyse van ongebruikte code, bestanden en afhankelijkheden bij ondersteunde projecten.        |
| Vitest of bestaande testrunner        | Gedrag, regressies en relevante randgevallen.                                                  |
| Playwright Interactive / Playwright   | Werkelijke browserflows en integratie; zie de webreferentie.                                   |
| Lighthouse                            | Relevante problemen met prestaties en toegankelijkheid meten.                                  |
| GitHub Actions / bestaande CI / hooks | Belangrijke reproduceerbare checks automatisch uitvoeren waar de repository dit ondersteunt.   |

Maak waar nuttig één centraal kwaliteitscommando dat de relevante bestaande checks samenbrengt. Gebruik echte exitcodes; maskeer falen niet. Zorg dat lokaal en CI hetzelfde gedrag controleren. Vermijd hooks of CI die alleen bestaan om een lijst af te vinken.

## Review en verificatie

- Review de uiteindelijke diff, inclusief configuratie, dependencies en gegenereerde bestanden. Controleer onverwachte wijzigingen en grensgevallen.
- Gebruik risico en gewijzigd gedrag om tests te kiezen. Schrijf betekenisvolle regressietests wanneer nodig; geen tests die alleen de implementatie herhalen of triviale documentwijzigingen afvinken.
- Controleer invoer, fouten, permissies en opslag waar relevant. Meet performance en geheugen bij een concrete verdenking met een passende profiler of reproduceerbare workload.
- Verifieer na een correctie opnieuw de getroffen controles. Verbreed tests alleen wanneer risico, fouten of nieuwe wijzigingen dat rechtvaardigen.
- Rapporteer welke commando's en scenario's echt zijn uitgevoerd, met resultaat. Scheid geslaagde checks, falende checks, reeds bestaande problemen en niet-uitgevoerde checks; verberg geen falen of ontbrekend testgereedschap.
