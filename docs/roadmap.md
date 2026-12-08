# Gefaseerde bouw en afhankelijkheden

De aangeleverde spelbeschrijving is de productbriefing. De huidige implementatie is de eerste speelbare bouwfase; geplande onderdelen worden niet als werkend voorgesteld.

| Bouwfase                                        | Status                                                                            |
| ----------------------------------------------- | --------------------------------------------------------------------------------- |
| Engine, input, camera, collisions               | Werkend voor het Dakendorp                                                        |
| Top-down wereld, fog of war, minimap, saves, UI | Werkend voor het Dakendorp                                                        |
| Inventaris, dagboek, hints, flags               | Werkende basis; content groeit per gebied                                         |
| Movement                                        | Lopen, sprint, sluipen, springen, dubbele-sprongflag en balans; muurklimmen volgt |
| Gebied 1 en 2                                   | Gebied 1 speelbaar; gebied 2 volgt                                                |
| Gebied 3 en 4                                   | Gepland                                                                           |
| Gebied 5 en 6                                   | Gepland                                                                           |
| Bosses, eindpuzzel, eindhint                    | Rinus speelbaar; overige bosses en finale volgen                                  |
| Mobiele optimalisatie en balancing              | Eerste responsieve versie; apparaattests volgen                                   |
| Documentatie en publiceren                      | Startinstructies en statische build beschikbaar; geen openbare publicatie gedaan  |

## Programmeerbare dependency map

`CHALLENGES` in `src/data.ts` bevat de metadata en de voorgaande uitdagingen. `canStart` houdt toekomstige implementaties voorlopig dicht. Gebiedsontgrendeling moet bij uitbreiding zowel de challenge-afhankelijkheden als de vaardigheidseisen controleren.

```mermaid
flowchart LR
  C1[1. Vier kleurclues] --> C2[2. Waslijn]
  C2 --> C3[3. Schoorstenen]
  C3 --> C4[4. Rinus / medaillon 1]
  C4 -.-> C5[5. Bosparcours / dubbele sprong]
  C5 -.-> C6[6. Stealth / afleiding]
  C6 -.-> C7[7. Levend doolhof]
  C7 -.-> C8[8. Victor / medaillon 2]
  C8 -.-> Haven[9–13. Haven / nachtzicht / medaillon 3]
  Haven -.-> Lab[14–18. Labyrint / muurklimmen / medaillon 4]
  Lab -.-> Vesting[19–22. Vesting / terugkeerpuzzel / medaillon 5]
  Vesting -.-> Toren[23–24. Toren / medaillon 6]
  Toren -.-> Finale[Eindpuzzel / configureerbare cadeauhint]
```

Stippellijnen zijn gepland. De finale mag pas de cadeauhint presenteren als `canRevealGift(completed, medallions, finalSolved)` waar is. Zes duplicaten van hetzelfde medaillon voldoen niet.

## Eerstvolgende concrete stap

Het Wilde Woud toevoegen als eigen scene met een overgang bij de oostelijke brug. Hergebruik het save-/UI-/invoersysteem. Maak vervolgens een afzonderlijke platformcontroller met jump-buffer, coyote time, checkpoints en replaydata voor het bosparcours. Voeg daarna de stealthproef, het bewegende doolhof en Victor toe. Leg dubbele sprong en afleiding vast als expliciete vereisten voor terugkeer- en bossroutes.

Voer voor iedere nieuwe scene opnieuw een volledige spelronde, een reload-check, een mobiele invoertest en een controle op onbedoelde finale-onthulling uit.
