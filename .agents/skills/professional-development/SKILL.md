---
name: professional-development
description: 'Professionele, proportionele softwareontwikkeling voor nieuwe en bestaande projecten: analyse, behoud van functionaliteit, hergebruik, implementatie, onafhankelijke review, echte tests en transparante oplevering. Gebruik bij softwareontwikkeling, kwaliteitsonderzoek, webapps, onderwijsapps, dashboards, mobiele webapps en browsergames, of wanneer de gebruiker $professional-development noemt.'
---

# Professional development

Pas deze workflow toe met zo weinig mogelijk context en hulpmiddelen. Behoud werkende functionaliteit en gemaakte voortgang. Begin geen herbouw of grote refactoring zonder aantoonbare meerwaarde voor de opdracht.

## Instructies en context

1. Lees de toepasselijke `AGENTS.md` en volg de geldende instructiehiërarchie. Het projectbestand is de bron voor projectstructuur, scope, conventies en commando's; deze skill beschrijft de algemene werkwijze. Vraag alleen om tussenkomst bij een wezenlijke beslissing, noodzakelijke toestemming of ontbrekende informatie die niet zelfstandig te achterhalen is.
2. Controleer beschikbare ingebouwde skills, tools, plugins en ontwikkelhulpmiddelen. Gebruik wat beschikbaar en passend is; meld ontbrekende mogelijkheden zonder hun beschikbaarheid te veronderstellen. Geef ingebouwde mogelijkheden en betrouwbare bestaande bibliotheken voorrang. Gebruik geen betaalde externe API zonder expliciete toestemming.
3. Maak of verbeter bij toepassing op een project zo nodig de hoofdmap-`AGENTS.md`: leg ontbrekende duurzame projectregels vast en verwijs voor deze workflow naar de skill. Kopieer deze skill niet integraal en behoud bestaande specifieke instructies. Voer geen projectbrede instructiewijziging uit wanneer de afgesproken scope dat uitsluit.
4. Lees alleen de benodigde referenties:
   - [Toolselectie en kwaliteitschecks](references/quality-and-tools.md): bij kwaliteitsanalyse, keuze/configuratie van hulpmiddelen, review, tests of CI.
   - [Web en visuele QA](references/web-and-visual-qa.md): bij webinterfaces, mobiele interacties, visuele assets of browsertests.
   - [Gamekwaliteit](references/game-development.md): aanvullend bij games.

## Kernprincipes

- DRY, KISS en YAGNI: hergebruik bestaande functies; kies de eenvoudigste betrouwbare oplossing en bouw alleen benodigde functionaliteit.
- Scheid verantwoordelijkheden. Houd functies, bestanden en modules overzichtelijk en modulair, met duidelijke, consistente namen; voorkom onnodig grote bestanden en abstracties.
- Verwijder alleen aantoonbaar ongebruikte code. Voeg alleen nuttige afhankelijkheden toe; wissel niet onnodig van stack.
- Maak variabele gegevens configureerbaar. Zet geen geheimen in publieke broncode of uitvoer. Bewaak veiligheid, foutafhandeling, compatibiliteit en onderhoudbaarheid.
- Onderbouw prestatieoptimalisatie en schaalbaarheidswerk met concrete eisen of metingen. Voorkom theoretische over-refactoring.

## Werkcyclus

Schaal de diepgang naar impact en risico. Een kleine wijziging vraagt geen uitgebreide analyse, plan of agents; controleer wel het gewijzigde gedrag en relevante regressies.

1. **Verken:** lees code en architectuur, gitstatus, bestaande tests en projectcommando's. Begrijp huidig gedrag, herbruikbare onderdelen, afhankelijkheden en risico's. Respecteer bestaand gebruikerswerk.
2. **Plan:** maak bij substantiële wijzigingen een kort plan met doel, beperkte scope, implementatiestappen en bewijs van goede werking. Onderzoek kwaliteitsproblemen proportioneel; neem alleen aangetoonde problemen binnen de opdracht mee.
3. **Implementeer:** voer samenhangende, terug te draaien wijzigingen uit. Gebruik Git waar beschikbaar, behoud werkende versies en maak duidelijke commitberichten wanneer commits gevraagd of passend zijn. Neem geen geheimen of gevoelige bestanden op in publieke repositories.
4. **Review apart:** bekijk na implementatie de daadwerkelijke diff opnieuw op fouten, duplicatie, complexiteit, ongebruikte code, veiligheid en compatibiliteit. Gebruik bij grotere opdrachten beschikbare gespecialiseerde subagents waar hun onafhankelijke beoordeling aantoonbaar helpt. Verdeel architectuur, implementatie, review, tests, performance, security, UX/UI of gamedesign naar behoefte; wijs duidelijke scope en bestandseigenaars toe. Laat niet meerdere agents ongecoördineerd dezelfde bestanden wijzigen. Gebruik geen agents bij kleine klussen; bewaak tijd, tokens en context. Zonder subagents: voer een aparte reviewronde uit en noem deze geen onafhankelijke agentreview.
5. **Verifieer en herstel:** voer passende bestaande checks en echte functionele tests uit. Beoordeel waar relevant browsergedrag en screenshots. Herstel ontdekte fouten en herhaal de getroffen tests, inclusief regressies. Verzwak of verwijder geen tests om ze kunstmatig te laten slagen.
6. **Lever op:** documenteer relevante wijzigingen en rapporteer resultaat, werkelijk uitgevoerde checks en uitkomsten, niet-uitgevoerde checks met reden, en bekende beperkingen. Claim geen bewijs dat niet is verzameld.

## Gereed wanneer

Het gevraagde gedrag werkt aantoonbaar; relevante tests slagen; er zijn geen nieuwe ernstige lint- of typefouten; duplicatie en onderhoudbaarheid zijn beoordeeld; bestaande functionaliteit en compatibiliteit zijn behouden. Waar relevant zijn interface, mobiel gedrag en prestaties daadwerkelijk gecontroleerd. Als verificatie geblokkeerd is, meld de beperking en de resterende controle expliciet; presenteer ongeteste werking niet als bewezen.
