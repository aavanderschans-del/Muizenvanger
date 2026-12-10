export interface TrialGuide {
  /** The only explanation shown by default: goal, main action and a little motivation. */
  brief: string;
  /** Optional, free rules. Puzzle solutions belong in the paid hints, never here. */
  details: readonly string[];
  /** A short victory bridge back to the search for the gift. */
  story: string;
}

const MOVE =
  'Beweeg met WASD of de pijltjestoetsen. Op een aanraakscherm gebruik je de joystick en de actieknoppen.';
const PLATFORM =
  'Spring met spatie of de springknop en sprint met Shift of de sprintknop. Ieder springparcours heeft één checkpoint halverwege en drie levens per poging. Een val, botsing of verlopen klok kost één leven. De eerste twee verliezen hervatten bij het checkpoint als je dat hebt bereikt; na het derde verlies begint alleen deze proef helemaal opnieuw. Je visjes en gekochte hulp blijven bewaard, ook na herladen.';
const DOUBLE_JUMP =
  'Druk tijdens je sprong nogmaals op spatie voor de dubbele sprong. Met Muurklimmen kun je na twee sprongen bij een platformrand Q gebruiken voor één reddingssprong, zodra die vaardigheid is vrijgespeeld. Na landen is die redding weer beschikbaar.';
const CATCH =
  'De rode baan kondigt een sprint aan. Ontwijk die baan en gebruik F of de vangknop van dichtbij tijdens het herstel erna. De gouden kring en de F-knop laten het vangmoment zien.';

export const GUIDE_TRIALS: Readonly<Record<number, TrialGuide>> = {
  1: {
    brief:
      'De muizen hebben vier gekleurde voorwerpen laten vallen. Loop erheen en druk E om hun spoor naar het cadeau te volgen.',
    details: [
      MOVE,
      'Onderzoek het groene blad, de blauwe knoop, de gele veer en de rode sjaal met E of de onderzoekknop. Hun briefjes komen in je dagboek. Samen geven ze de regels voor de kleurcode bij de schoorstenen.',
      'I opent de inventaris, J het dagboek, M de kaart en Esc het pauzemenu. Hints kosten twee visjes en hulp kost drie; een gekochte hint kun je gratis teruglezen. Elke overgebleven vis is aan het einde honderd punten waard.',
    ],
    story:
      'De vier voorwerpen horen bij dezelfde kleurcode. Het cadeau is dus verder over de daken meegenomen.',
  },
  2: {
    brief:
      'Steek de waslijn over: W loopt, A/D houdt je in evenwicht. Aan de overkant wacht het volgende spoor naar het cadeau.',
    details: [
      'Duw op de joystick omhoog om te lopen en opzij om je evenwicht te herstellen. Op het toetsenbord gebruik je W of omhoog en A/D of links/rechts. Loslaten remt af; sprinten kan, maar laat de lijn sterker wiebelen.',
      'Let op slappe stukken en aangekondigde windstoten. Iedere helft heeft een eigen klok. Halverwege ligt een rustpunt: na een fout op de tweede helft hervat je daar. Op het rustpunt begint de klok pas zodra je weer gaat lopen.',
      'Bereik de zichtbare rechtersteiger om te winnen. E laat je teruggaan naar het dak; een nieuwe oversteek begint dan weer bij het begin. Gekochte hulp maakt de wind rustiger, verruimt je evenwicht en geeft meer tijd.',
    ],
    story:
      'Vanaf de overkant zie je de schoorstenen uit Rinus’ briefje. Daar ligt het volgende spoor naar het cadeau.',
  },
  3: {
    brief:
      'Zet de kleuren in de volgorde die de vier briefjes beschrijven. Klik de schoorstenen aan om Rinus’ vluchtroute te vinden.',
    details: [
      'Gebruik alle vier de aanwijzingen uit je dagboek om één volledige volgorde te maken. Iedere kleur hoort precies één keer in de rij. Een verkeerde poging kun je gratis opnieuw proberen.',
      'Bij de puzzel kun je je gevonden briefjes teruglezen. De uitgebreide regels leggen de bediening uit; een gekochte hint helpt je met de redenering.',
    ],
    story:
      'Een briefje noemt het Blad als begin van de vijf vergeten schakelaars. Rinus bewaakt de route naar het volgende cadeaufragment.',
  },
  4: {
    brief:
      'Ontwijk de rode baan en vang Rinus met F zodra hij duizelig is. Drie vangsten leveren zijn medaillon op: jouw eerste sleutel tot het cadeau.',
    details: [
      MOVE,
      CATCH,
      'Spring met spatie om over zijn sprint te komen en loop daarna naar hem toe. Soms volgt nog een tweede sprint; het vangmoment komt na zijn laatste sprint. Iedere vangst telt één keer. Na drie vangsten win je; na drie verloren hartjes begint het gevecht opnieuw, terwijl je eerdere voortgang blijft bewaard.',
    ],
    story:
      'Rinus laat een medaillon achter en wijst naar het Wilde Woud. Het eerste stukje van het cadeaugeheim is binnen.',
  },
  5: {
    brief:
      'Spring met spatie en sprint met Shift door het bos. Je hebt één checkpoint en drie levens per poging. Aan de overkant gaat het cadeauspoor verder.',
    details: [
      MOVE,
      PLATFORM,
      'Dit parcours speel je met één sprong. De dubbele sprong verdien je aan de overkant. Let op de bewegende stammen en slingerende obstakels voordat je vertrekt.',
    ],
    story:
      'Met je nieuwe dubbele sprong kun je het vluchtspoor volgen dat eerst te hoog lag. Het volgende cadeaufragment ligt verder in het woud.',
  },
  6: {
    brief:
      'Sluip langs de hond met C of Ctrl en sta stil als hij luistert. Zijn bospad leidt naar de muizen die meer over het cadeau weten.',
    details: [
      MOVE,
      'Bereik de vlag rechtsboven. Bewegen maakt geluid en sprinten maakt extra veel geluid. Houd C of Ctrl vast om te sluipen; op mobiel kun je de joystick voorzichtig bewegen.',
      'De meter laat zien hoeveel geluid je hebt gemaakt. Sta tijdens de luisterfase stil en laat de meter weer zakken voordat je verdergaat. Gekochte hulp laat de hond langzamer op je beweging reageren.',
    ],
    story:
      'Achter de slapende hond loopt het muizenspoor het doolhof in. Die route brengt je dichter bij de dief met het volgende medaillon voor het cadeau.',
  },
  7: {
    brief:
      'Verzamel drie zegels en loop naar de vlag. Tandwielen wisselen de poorten; rood toont de volgende muisstap. Wacht met spatie als de weg niet veilig is.',
    details: [
      'Loop met WASD, pijltjes of de pijlknoppen. Iedere geldige stap of wachtbeurt verplaatst ook de patrouilles. Tegen een muur of gesloten poort lopen verbruikt geen beurt.',
      'Alle tandwielen bedienen dezelfde as met vier standen: A, B, C en D. Door opnieuw op een tandwielvak te stappen draai je de as één stand. De letter van de as geeft de open poort aan. Wachten draait de as niet.',
      'Verzamel zegels 1, 2 en 3 voordat de uitgang opengaat. Ontwijk de huidige én volgende vakken van de muizen. De rode bordmarkeringen tonen hun volgende stap. Als je wordt gevangen, begint het doolhof weer bij de ingang. Gekochte hulp opent twee aangrenzende poorten en leidt één muis af; de andere blijft gevaarlijk.',
    ],
    story:
      'De drie routezegels openen Victors pad. Hij heeft het volgende medaillon meegenomen op de vlucht met het cadeau.',
  },
  8: {
    brief:
      'Blijf de rode lijn voor, spring tweemaal en vang Victor met F. Eén checkpoint, drie levens per poging. Zijn medaillon wijst verder richting het cadeau.',
    details: [
      MOVE,
      PLATFORM,
      DOUBLE_JUMP,
      'De hoge stammen vragen verplicht om een dubbele sprong. Blijf de achtervolgingslijn voor en bereik het laatste platform. Victor loopt daar heen en weer; kom dichtbij en gebruik F of de vangknop.',
    ],
    story:
      'Victors brief zegt dat de Poot direct op het Blad volgt. Zijn medaillon en de route naar de haven brengen het cadeau weer dichterbij.',
  },
  9: {
    brief:
      'Spring van boot naar boot en ontwijk muizen en vleermuizen. Eén checkpoint, drie levens per poging. Zoek de havenroute waar het cadeau langs kwam.',
    details: [
      MOVE,
      PLATFORM,
      DOUBLE_JUMP,
      'De boten en stammen bewegen onder je mee. Patrouillemuizen lopen over de stammen en vleermuizen kruisen de sprongroutes. Spring over de muizen en kies een vrije landing; bij deze proef vang je ze niet met F.',
    ],
    story:
      'Je bereikt de havenkern. Tussen de kranen en kades loopt het spoor van de muizen die het cadeau verder brachten.',
  },
  10: {
    brief:
      'Ontwijk de sprintbanen en vang de vier visdieven dichtbij met F. Zij weten waar het cadeauspoor de haven verlaat.',
    details: [
      MOVE,
      CATCH,
      'Vang alle vier de muizen. Ze richten eerst hun sprint en komen daarna kort op adem. Spring met spatie over een rode sprintbaan en ga tijdens hun herstel dichtbij staan.',
    ],
    story:
      'De visdieven wijzen naar een verdachte laadlijst. Tussen hun smokkelkratten ligt de volgende aanwijzing voor het cadeau.',
  },
  11: {
    brief:
      'Maak de juiste laadlijst met de vier kratten. Gebruik de briefjes bij het bord om de volgende cadeauroute te openen.',
    details: [
      'Kies de kratten één voor één in de juiste volgorde. Iedere krat mag precies één keer voorkomen. Alle geschreven aanwijzingen moeten tegelijk kloppen.',
      'Een verkeerde volgorde kun je gratis opnieuw proberen. De regels bij het bord zijn beschikbaar zonder visjes uit te geven; de hint geeft extra hulp bij het afleiden van de volgorde.',
    ],
    story:
      'De havenaantekening verklaart het muizenalfabet. Bewaar die: een volgende poort op de cadeauroute gebruikt dezelfde tekens.',
  },
  12: {
    brief:
      'Stuur tussen de balken door en pak minstens vijf alfabetstukjes. Spatie remt je val; iedere botsing laat de hele duik opnieuw beginnen. Beneden wacht de volgende cadeaubrief.',
    details: [
      'Stuur met A/D, links/rechts of de joystick tijdens het vallen. Spatie of de springknop remt de val kort. Kies op tijd je opening tussen de balken.',
      'Je moet foutloos de bodem bereiken met minstens vijf alfabetstukjes. Iedere balkbotsing herstart de volledige duik en zet alle stukjes van die poging terug. Er zijn geen checkpoints in de duik; ook met gekochte hulp blijft een foutloze oversteek nodig.',
    ],
    story:
      'De duikbrief bevat de tekens van een geheime poort. Samen met het havenalfabet vormt die een nieuw stuk van het cadeauspoor.',
  },
  13: {
    brief:
      'Ontwijk de rode banen en vang de muizen met F tijdens hun herstel. Houd drie golven vol om Simons medaillon voor het cadeau te krijgen.',
    details: [
      MOVE,
      CATCH,
      'Vang alle muizen in drie opeenvolgende aanvalsgolven. Tussen de golven krijg je één hartje terug. Na drie verloren hartjes begin je de huidige golf opnieuw. Het medaillon en Nachtzicht volgen na de derde golf.',
    ],
    story:
      'Simon zegt dat het Anker direct vóór de Sleutel staat. Met zijn medaillon en je nieuwe Nachtzicht kun je het cadeauspoor in het donker volgen.',
  },
  14: {
    brief:
      'Zoek met Q de vier muizen in het donker en vang ze dichtbij met F. Hun sprint blijft gevaarlijk. Eén van hen kent de volgende weg naar het cadeau.',
    details: [
      MOVE,
      'Q of de vaardigheidsknop schakelt Nachtzicht kort in. Daarna moet de vaardigheid opladen. Loop naast een muis en druk F of de vangknop; bij deze nachtjacht kun je ook een bewegende muis vangen.',
      'Vind en vang alle vier de muizen. Hun rode sprintbanen blijven gevaarlijk: ontwijk of spring voordat je dichterbij komt. Gekochte hulp verlengt het Nachtzicht en vergroot je vangbereik.',
    ],
    story:
      'Het donkere muizenspoor eindigt bij een poort vol bekende tekens. Je havenbrief helpt je verder naar het cadeau.',
  },
  15: {
    brief:
      'Vertaal de tekens op de poort met je havenalfabet. De juiste code opent het volgende deel van de cadeauroute.',
    details: [
      'Lees de tekens van links naar rechts en kies voor elk teken de bijbehorende letter. Dezelfde tekens hebben steeds dezelfde betekenis en letters mogen terugkeren.',
      'De alfabetbrief staat bij het bord en in je dagboek. Kies de volledige code om de poort te openen; een verkeerde poging kun je gratis opnieuw doen.',
    ],
    story:
      'De toegangscode opent Sjors’ volgende schuilplaats. Het cadeauspoor loopt door naar de koperen muizenvallen.',
  },
  16: {
    brief:
      'Laat de muizen naar je toe sprinten en spring opzij achter een koperen val. Vang er drie met hun eigen aanval om het volgende cadeaufragment te bereiken.',
    details: [
      MOVE,
      'Zet een val tussen Sander en een muis. Laat de muis op jou richten, wacht tot de sprint begint en spring of loop opzij. Alleen een muis die tijdens zijn sprint de val raakt telt.',
      'F houdt een muis kort bezig, maar de vallen zorgen voor de echte vangst. Lok in totaal drie muizen in een val. Gekochte hulp vertraagt hun aanvalspatroon.',
    ],
    story:
      'Tussen de vallen ligt een sleutelonderdeel. De muizen verraden dat Sjors zich vermomt om het cadeauspoor te verbergen.',
  },
  17: {
    brief:
      'Precies één uitspraak van de drie muizen is waar. Kies achter welke vermomming Sjors zich met de volgende cadeauaanwijzing verstopt.',
    details: [
      'Lees de drie uitspraken bij het bord. Probeer voor iedere verdachte hoeveel uitspraken waar zouden zijn als die muis Sjors was. Alleen de verdachte waarbij precies één uitspraak waar is voldoet.',
      'Kies één naam. Een verkeerde keuze kun je gratis opnieuw proberen; de betaalde hint helpt met de redenering.',
    ],
    story:
      'In Sjors’ jas zit de regel dat de Sleutel de rij afsluit. Hij vlucht naar de gevangenis met een medaillon voor het cadeaugeheim.',
  },
  18: {
    brief:
      'Klim met dubbele sprongen langs iedere laag tot aan het luik. Eén checkpoint, drie levens per poging. Sjors bewaakt het volgende medaillon voor het cadeau.',
    details: [
      MOVE,
      PLATFORM,
      DOUBLE_JUMP,
      'De richels staan om en om en iedere laag is nodig. Ontwijk de slingerende obstakels en land echt bovenaan om Sjors op te sluiten. Na deze proef speel je Muurklimmen vrij.',
    ],
    story:
      'Sjors geeft het vierde medaillon af. Met Muurklimmen kun je nu de vesting in, waar het volgende spoor naar het cadeau ligt.',
  },
  19: {
    brief:
      'Neem negen hindernissecties op weg naar de vesting. Eén checkpoint, drie levens per poging. Tussen de hindernissen ligt een brief over het cadeaugeheim.',
    details: [
      MOVE,
      PLATFORM,
      DOUBLE_JUMP,
      'De negen secties vormen één parcours met één checkpoint. De stammen zijn smal en bewegen soms horizontaal of verticaal. Gebruik het ritme van de obstakels om je sprong te plannen.',
    ],
    story:
      'Op de vestingbrief staat dat de Ster tussen de Poot en het Anker hoort. De aanwijzingen voor het cadeaugeheim beginnen samen te vallen.',
  },
  20: {
    brief:
      'Spring naar de vestingsleutel en vertrek snel van de gammele stammen. Ze vallen na één seconde. Je hebt één checkpoint en drie levens om het cadeauspoor te vervolgen.',
    details: [
      MOVE,
      PLATFORM,
      DOUBLE_JUMP,
      'Gammele stammen vallen één seconde na je eerste landing, ook als je er alweer af bent. Start, eindplatform en checkpoint blijven staan. Met gekochte hulp houden gammele stammen anderhalve seconde en worden landingen ruimer.',
    ],
    story:
      'De vestingsleutel opent de route naar de vijf vergeten schakelaars. Daar heb je de bewaarde brieven van de cadeaujacht nodig.',
  },
  21: {
    brief:
      'Druk de vijf schakelaars in de volgorde uit je oude brieven. Zo open je de binnenste vestingroute naar het volgende cadeaufragment.',
    details: [
      'Kies ieder symbool precies één keer. Combineer de aanwijzingen uit de eerdere gebieden zodat alle regels tegelijk kloppen.',
      'De bewaarde brieven staan in het dagboek en bij het bord. Je kunt een verkeerde volgorde gratis herstellen.',
    ],
    story:
      'De oude brieven passen nu samen. Volg het cadeauspoor over het spoorbord naar Generaal Knaagtand.',
  },
  22: {
    brief:
      'Ontwijk Knaagtands sprint en vang hem zes keer dichtbij met F. Iedere twee vangsten wordt hij sneller; zijn medaillon opent de torenroute naar het cadeau.',
    details: [
      MOVE,
      CATCH,
      'Knaagtand vecht in drie fases en roept na iedere twee vangsten een wachter op. Je moet hem in totaal zes keer vangen. De drie koperen vallen geven ieder één keer per poging een langer vangmoment als hij erdoorheen sprint.',
      'Na drie verloren hartjes begint dit gevecht opnieuw, met zijn fases en vallen hersteld. Je eerdere voortgang en gekochte hulp blijven bewaard.',
    ],
    story:
      'Het vijfde medaillon is binnen. Knaagtand wijst naar de Klokkentoren, waar de laatste dief het cadeaugeheim bewaakt.',
  },
  23: {
    brief:
      'Klim met dubbele sprongen langs iedere laag naar het torenbalkon. Eén checkpoint, drie levens per poging. Boven wacht het laatste spoor naar het cadeau.',
    details: [
      MOVE,
      PLATFORM,
      DOUBLE_JUMP,
      'Iedere laag is verplicht, ook met Muurklimmen en gekochte hulp. Ontwijk de slingerende gewichten en land echt op het hoogste balkon om verder te gaan.',
    ],
    story:
      'Op het balkon zie je De Grote Pieper vluchten. Hij draagt het laatste medaillon dat nog tussen jou en het cadeaugeheim staat.',
  },
  24: {
    brief:
      'Sprint en spring naar het laatste balkon. Je hebt één checkpoint en drie levens; vang De Grote Pieper dichtbij met F. Zijn medaillon opent het laatste cadeaugeheim.',
    details: [
      MOVE,
      PLATFORM,
      DOUBLE_JUMP,
      'Houd Shift of de sprintknop vast: lopen is te langzaam voor de rode laser, ook met gekochte hulp. De laser vertrekt zodra je horizontaal beweegt. Gammele stammen vallen na één seconde en vleermuizen kruisen je sprongen.',
      'Bereik het laatste balkon en vang De Grote Pieper van dichtbij met F of de vangknop. Daarna kun je de zes verschillende medaillons in de eindpuzzel leggen.',
    ],
    story:
      'De zes medaillons zijn compleet. Leg ze in de torensokkels en gebruik de wandregels om de laatste cadeauaanwijzing te openen.',
  },
};

export const EXTRA_GUIDES: Readonly<Record<string, TrialGuide>> = {
  crane: {
    brief:
      'Breng vier vrachten rustig naar hun losplaats: A/D rijdt, W/S hijst en E grijpt of laat los. De havenmeester ruilt je hulp voor een nieuw cadeauspoor.',
    details: [
      'Op mobiel verplaatst de joystick de kraan en bedient E de haak. De kraan heeft traagheid, slinger en aangekondigde windstoten. Pak de vracht links op, hijs hem boven de obstakels en zet hem laag en rustig op de verlichte losplaats neer.',
      'De laatste twee losplaatsen bewegen. Een botsing of te harde landing breekt de vracht. Na drie fouten krijg je nieuwe levens; al afgeleverde vrachten blijven tijdens deze poging staan. Gekochte hulp vermindert wind en slinger en verruimt de landing.',
    ],
    story:
      'De havenmeester geeft je de kraanbrief. Die wijst naar de visdieven die het cadeau langs de kade zagen komen.',
  },
  warehouse: {
    brief:
      'Schuif alle zeven kratten op de gemarkeerde plekken. Maak je ruimte vrij met slimme duwen; achter de stapel ligt het volgende cadeauspoor.',
    details: [
      'Loop met WASD, pijltjes of de pijlknoppen. Je kunt één krat tegelijk vooruit duwen als het vak erachter vrij is. Zorg dat Sander aan de goede kant van een krat kan blijven komen.',
      'Ongedaan maken met Z of de knop en opnieuw beginnen zijn altijd gratis. Met gekochte hulp worden dode hoeken gemarkeerd en kun je één keer per poging een krat achteruit trekken.',
    ],
    story:
      'Achter de opgeruimde kratten ligt de magazijnsleutel. Het cadeauspoor gaat verder door het duikluik.',
  },
  mirrors: {
    brief:
      'Draai de spiegels tot één lichtstraal alle drie de ontvangers raakt. Vermijd de rode alarmen en laat het volgende cadeauspoor oplichten.',
    details: [
      'Klik of tik op een spiegel om hem een kwartslag te draaien en gebruik Lichtproef om je route te controleren. Ontvangers laten de straal door, zodat alle drie in dezelfde proef kunnen branden. De rode sensoren mogen niet geraakt worden.',
      'Twee spiegels leiden af. Je kunt onbeperkt draaien, testen en opnieuw beginnen. Met gekochte hulp worden twee belangrijke spiegels goed vastgezet en blijft de lichtbaan zichtbaar terwijl je draait.',
    ],
    story:
      'In het licht verschijnt een nieuw fragment van de muizenroute. De alfabetpoort brengt je dichter bij het cadeau.',
  },
  factory: {
    brief:
      'Verbind gelijke tekens zonder kruisingen en gebruik ieder vak. Tik steeds een buurvak aan om de route naar het cadeau zichtbaar te maken.',
    details: [
      'Kies een beginteken en teken een aaneengesloten pad naar het gelijke eindteken. Elk spoor loopt alleen door aangrenzende vakken en hoort bij één paar. Ieder vak moet bij precies één spoor horen.',
      'Klik of tik op opeenvolgende buurvakken. Met het toetsenbord kies je een begin met Enter; de pijlen tekenen het spoor en Z maakt de laatste stap ongedaan. Tik op een eerder vak van het actieve spoor om terug te gaan, of begin opnieuw bij een eindpunt.',
      'Alle vijf paren moeten verbonden zijn én alle 36 vakken moeten in een spoor zitten. Een rechtstreekse verbinding kan dus verkeerd zijn als er lege vakken overblijven. Een spoor mag een ander spoor niet kruisen en je mag niet door een ander teken heen. Ongedaan maken en opnieuw beginnen zijn gratis. Gekochte hulp zet het correcte pootspoor vast; de overige vier verbindingen leg je zelf.',
    ],
    story:
      'De verbonden tekens vormen de route naar Knaagtand. Achter hem ligt de volgende sleutel tot het cadeaugeheim.',
  },
};

export function guideFor(id: number | string): TrialGuide | undefined {
  return typeof id === 'number' ? GUIDE_TRIALS[id] : EXTRA_GUIDES[id];
}
