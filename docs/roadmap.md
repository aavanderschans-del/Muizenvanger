# Gebieden, afhankelijkheden en verdere afwerking

De 24 hoofdproeven, vier extra proeven en de medaillonfinale zijn aangesloten. De kaart opent alleen proeven waarvan de voorgaande proef voltooid is; na iedere gebiedsmijlpaal komt het volgende gebied vrij. Eerdere proeven blijven herhaalbaar zonder extra visbeloning.

1. Dakendorp (1–4): aanwijzingen → waslijn → kleurcode → Rinus / medaillon 1.
2. Wilde Woud (5–8): bosparcours / dubbele sprong → sluipen → poortdoolhof → Victor / medaillon 2 / Snelle poten.
3. Vissershaven (9–13): boten → **havenkraan** → visdieven → krattenlogica → **krattenmagazijn** → duik / alfabet → drie muizengolven / medaillon 3 / Nachtzicht.
4. Muizenlabyrint (14–18): nachtjacht met F → **spiegellabyrint** → alfabetpoort → muizenval → vermomming → gevangenisklim / medaillon 4 / Muurklimmen.
5. Vesting (19–22): negen hindernissecties → gecombineerd parcours → vijf schakelaars → **muizenfabriek** → Knaagtand / medaillon 5.
6. Klokkentoren (23–24): torenklim → laatste achtervolging / medaillon 6 → medaillonpuzzel → cadeauhint en visjesscore.

`interludes.ts` bepaalt de vier invoegplaatsen; afgeronde hoofdproeven van oude saves blijven toegankelijk. Iedere extra proef geeft één keer één visje. `data.ts` is de bron voor doelen en afhankelijkheden. `economy.ts` bepaalt prijzen en de eindscore. De finale toont de cadeauhint alleen als `canRevealGift(completed, medallions, finalSolved)` waar is. Zes duplicaten van hetzelfde medaillon voldoen niet.

Verdere afwerking: menselijke moeilijkheidstests, fysieke mobiele apparaten, extra animatieframes en gebiedsmuziek. Dit zijn kwaliteitsverbeteringen; de gebieden zijn niet langer toekomstige bouwfasen. De oorspronkelijke 90-minutendoelstelling is niet als gemeten speelduur bevestigd.

Springproeven 5, 8, 9, 18, 19, 20, 23 en 24 hebben elk één vast checkpoint en drie levens per poging; bij het derde verlies begint alleen die proef opnieuw. Het doolhof heeft drie verplichte zegels, vier asstanden en twee patrouilles. Het krattenmagazijn heeft vijf kratten en een geverifieerde route van 244 stappen / 68 duwen.
