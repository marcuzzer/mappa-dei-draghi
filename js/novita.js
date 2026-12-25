/* Versione dell'app, novità da provare in debug e bottone "aggiorna".
   Il bottone aggiorna sta accanto all'ingranaggio, sulla mappa e sulla casetta: si tiene premuto 1 secondo
   (come l'ingranaggio, così un tocco per caso non fa niente). Riscarica i file dell'app saltando la cache
   e ricarica la pagina, così si vede l'ultima versione senza chiudere e riaprire l'app.
   Ogni volta che si pubblica una novità: aggiornare VERSION e aggiungere una voce in cima a LIST. */
(function () {
  const VERSION = '25/12/2026, sera';

  /* le novità, dalla più recente. Nell'area genitori si leggono a piramide:
     title; short: una frase sola su cosa cambia (con l'eventuale "Attenzione"), sempre visibile;
     text: tutto il resto, dentro "Tutti i dettagli" (i punti "1) ... 2) ..." diventano un elenco).
     Senza short si usa la prima frase di text. provato: 'GG/MM' quando l'adulto dice di aver provato la novità:
     la voce passa nell'accordion chiuso "Già provate".
     try: bottoni "Prova" che preparano il profilo di debug e portano alla scena.
     Ogni bottone deve portare a una scena che si vede subito, qualunque siano i dati del bambino.
     go: 'map' (mappa del cucciolo) o 'home' (casetta); tana: preparazione (Store.debugTana); two: casetta con due draghi;
     game: apre subito quel gioco con le torce di oggi accese (level: a quel livello; firstTime: come la primissima partita);
     reveal: la terra torna nella nebbia e, sulla mappa, la nebbia si alza. */
  const LIST = [
    {
      date: '25/12, sera', title: 'Il debug mostra la prossima cosa che vedrà',
      short: 'Acceso il debug, si vede la situazione vera di chi gioca (gemme, livelli, terre, torce) al momento giusto: oggi, se ha ancora partite; se le ha finite, domani mattina. Per il bambino non cambia niente.',
      text: '1) In cima all\'area genitori scegliete il giocatore: ognuno ha il suo prossimo scenario. 2) La fascia arancione dice chi state guardando, che giorno è e a quando arrivano i dati. 3) "Prossimo scenario" riparte dai dati; "Simula: il giorno dopo" va avanti di un giorno. Se la sera della tana è ancora da vedere, c\'è un bottone anche per quella. 4) I bottoni "Prova" ripartono sempre dalla situazione vera e cambiano solo quella cosa; se state guardando la draghina resta lei (la tana per ora è solo del cucciolo). 5) Su un dispositivo senza partite il debug lo dice e chiede il file "Manda i dati", invece di partire da zero senza avvisare. 6) I dati veri non cambiano mai.'
    },
    {
      date: '25/12', title: 'Le terre nuove si aprono da sole, e le vostre note sono in alto',
      short: 'Bosco e torre non aspettano più la vostra conferma. A fine partita il riquadro "Per voi (tenete premuto)" è in alto a destra, dove la mano del bambino non lo copre.',
      text: '1) Il bosco e la torre si aprono da soli come il ponte: alla prima apertura della mappa di un giorno, quando le condizioni sono a posto. Il bosco non prima del 16 gennaio; la torre almeno 14 giorni di gioco dopo il bosco. 2) Se dopo 20 giorni di gioco mancano solo le condizioni su ponte e vulcano, si aprono lo stesso. 3) Si apre al massimo una terra al giorno, e quel giorno negli altri giochi non arrivano cose nuove. 4) Nell\'area genitori vedete a che punto sono le condizioni; "Rimanda di un giorno" e "Apri adesso" ci sono ancora, ma non servono. 5) Il riquadro di fine partita è in alto a destra nel drago, nel bosco e nella torre. Si cambia sempre tenendo premuto un secondo (sì, no, –): un tocco veloce non fa nulla.',
      try: [
        { label: 'Drago: il riquadro in alto a destra', game: 'drago', level: 1, set: { guidedLeft: 0 }, hint: 'Livello 1 per arrivare presto alla fine: dopo il solletico, in alto a destra, tenete premuto «Sbuffo per ridere?».' },
        { label: 'La nebbia del bosco si alza', reveal: 'bosco', go: 'map' }
      ]
    },
    {
      date: '24/12', title: 'I livelli fanno tutto da soli',
      short: 'Nessun livello aspetta più una vostra scelta: il gioco sale, aspetta o torna un passo indietro da solo. Attenzione: il prossimo giorno in cui gioca al drago arriva la prima stalattite; prima di giocare dite «Oggi nella grotta c\'è la tua idea: cose che cadono dall\'alto.»',
      text: '1) Una regola sola per tutti i giochi, anche per i livelli che verranno: due partite buone e si passa. 2) Al massimo un livello al giorno per gioco e due in tutta la mappa; una sola cosa nuova al giorno, alla prima partita di quel gioco. Se più giochi sono pronti passa prima chi aspetta da più tempo. 3) Se un livello resta fermo 4 giorni, bastano due partite buone. 4) Se due delle ultime tre partite finiscono male torna un passo indietro da solo, poi risale con calma. Dopo una giornata faticosa niente cose nuove. 5) Drago: i finti risvegli (si muove ma continua a russare) adesso ci sono in ogni partita del livello 5, e dal 7 qualche giorno dopo la stalattite. Il livello 6 non c\'è più: dal 5 si va al 7. La spinta indietro è sempre quella corta. 6) Il primo giorno le stalattiti sono tutte guidate: il gioco aspetta che stacchi il dito. 7) Vulcano: al livello 6 in ogni partita almeno una volta bisogna spostare la leva quando cambia la lava, e si sale quando comincia a prevederla. 8) I bottoni per cambiare il livello a mano ci sono ancora, chiusi: non servono.',
      try: [
        { label: 'Drago: la prima stalattite', game: 'drago', level: 7, set: { stalGuidedLeft: 2, stalDay: undefined, stirsOn: undefined, guidedLeft: 0, longSleepNext: true }, hint: 'È quella che vedrà alla prossima partita. Tenete premuto: quando la stalattite trema il gioco aspetta che stacchiate il dito.' },
        { label: 'Drago 5: il finto risveglio', game: 'drago', level: 5, set: { guidedLeft: 0 }, hint: 'Dalla seconda gemma: il drago si muove ma continua a russare. Si può continuare a camminare.' },
        { label: 'Drago 7, qualche giorno dopo', game: 'drago', level: 7, set: { stalGuidedLeft: 0, stalDay: '2026-01-01', tryStirs: true, guidedLeft: 0 }, hint: 'Due viaggi con la stalattite e uno con il finto risveglio.' }
      ]
    },
    {
      date: '24/12', title: 'Area genitori più corta',
      short: 'Le descrizioni dei giochi e le altre spiegazioni ora sono chiuse: si aprono toccandole. Il livello e le ultime partite restano sempre visibili. Per il bambino non cambia niente.',
      text: '1) In ogni gioco trovate "Come funziona e cosa dire", "Che cosa cambia a ogni livello" e "Che cosa vogliono dire le colonne". 2) Una riga dice a che punto è il livello, quando è salito l\'ultima volta e che cosa succede alla prossima partita. 3) Si vedono le ultime 6 partite; le altre sono in "Partite più vecchie". 4) Anche tana, torce, frasi per voi, aperture delle terre e consigli hanno le spiegazioni chiuse. 5) Quello che aprite resta aperto finché non chiudete l\'app.'
    },
    {
      date: '23/12, sera', title: 'Quinto gioco: la torre di Dedalo',
      short: 'Pronto per la terra "La torre dei piani": il bambino prepara la strada appendendo le stanze a un filo, poi fa partire il cucciolo. Attenzione: resta nella nebbia, si apre da sola dopo il bosco.',
      text: '1) In cima alla torre Dedalo costruisce un drago di legno su ruote. Ogni stanza ha un guaio (buio, pioggia, gradino altissimo, lucchetto, polvere) e un oggetto che ne risolve un altro. 2) Si appendono le stanze al filo nell\'ordine pensato, poi si tocca il cucciolo e si guarda il piano succedere. Le stanze si possono anche trascinare: lasciate che lo scopra da solo. Allena a pensare prima di fare. 3) Se manca un oggetto il cucciolo si siede davanti al guaio, il filo resta com\'è e si cambia un pezzo. La gemma è sempre la stessa. 4) Un tocco sulla testa del drago grande mostra cosa serve in cima, un altro fa addormentare una stanza che non serve; dalla terza fermata il drago tiene una stanza giusta con una molletta dorata. 5) Ogni torre ha sempre una soluzione: il gioco lo controlla da solo prima di proporla. 6) Dopo la terza gemma c\'è il concertino: le stanze suonano nell\'ordine che si vuole. 7) Con il passare delle partite il drago di legno cambia: non annunciatelo. 8) Si apre almeno 14 giorni di gioco dopo il bosco, con le altre condizioni scritte in "La torre dei piani: quando si apre", massimo 2 partite al giorno. 9) Istruzioni, frasi da dire e note "Suggerito?" e "Apposta?" sono nella sezione del gioco.',
      try: [
        { label: 'Torre: la primissima partita', game: 'torre', level: 1, firstTime: true, hint: 'È quella che vedrà la prima volta: la mano indica la stanza da toccare, poi il cucciolo.' },
        { label: 'Livello 4: una stanza che non serve', game: 'torre', level: 4, set: { firstDone: true }, hint: 'Provate a sbagliare apposta tre volte, per vedere le mollette dorate.' },
        { label: 'Livello 6: la strada troppo lunga', game: 'torre', level: 6, set: { firstDone: true }, hint: 'Toccate la testa del drago grande: mostra cosa serve in cima.' },
        { label: 'Livello 8: Dedalo chiede due cose', game: 'torre', level: 8, set: { firstDone: true } },
        { label: 'La nebbia della torre si alza', reveal: 'torre', go: 'map' }
      ]
    },
    {
      date: '23/12, sera', title: 'Quarto gioco: il taxi del Sole e della Luna',
      short: 'Pronto per la terra "Il bosco che cambia": il cucciolo porta a casa gli animali e, quando cambia il cielo, cambia la regola. Attenzione: resta nella nebbia, si apre da solo non prima del 16 gennaio.',
      text: '1) Con il Sole gli animali hanno fame e conta il cibo che portano nello zainetto; con la Luna hanno sonno e conta quanto sono grandi: a ognuno il letto della sua misura. Lo stesso topo grande va in due case diverse. 2) Allena a cambiare regola quando cambia la situazione. Una partita sono 15 animali e 3 gemme, circa 2 minuti. 3) Se la casa è un\'altra, l\'animale resta in groppa e si tocca la pancia o sbadiglia. Al secondo errore la casa giusta si illumina, al terzo resta aperta solo quella. La gemma è sempre la stessa. 4) Nei livelli 1-4 il cambio lo chiama il bambino toccando il Sole o la Luna; dal 5 il cielo cambia anche da solo e prima si stiracchia; dal 7 una nuvola lo copre; dall\'8 a volte torna lo stesso cielo; il 9 mescola tutto. 5) Il bosco si apre da solo quando le condizioni sono a posto: le vedete nell\'area genitori. 6) Le istruzioni, le frasi da dire e le note "Colpa al gioco?" e "Apposta?" sono nella sezione del gioco.',
      try: [
        { label: 'Bosco: la primissima partita', game: 'bosco', level: 1, firstTime: true, hint: 'È quella che vedrà la prima volta. Dopo la prima gemma toccate il Sole: provate a portare lo stesso topo dove andava prima.' },
        { label: 'Livello 3: tre case', game: 'bosco', level: 3, set: { firstDone: true }, hint: 'Sul tronco aspettano due animali: toccate chi parte per primo.' },
        { label: 'Livello 5: il cielo cambia da solo', game: 'bosco', level: 5, set: { firstDone: true }, hint: 'Il primo cambio lo chiamate voi. Gli altri arrivano da soli: il Sole o la Luna prima si stiracchia.' },
        { label: 'Livello 7: la nuvola', game: 'bosco', level: 7, set: { firstDone: true }, hint: 'Se non ricordate il cielo, toccate la nuvola oppure la testa del drago grande.' },
        { label: 'Copertine al posto delle misure', game: 'bosco', level: 3, set: { firstDone: true, covers: true }, hint: 'È la riserva se dice spesso "ci sta anche nel letto grande". Di notte conta la mantellina: pallini, righe o stelle.' },
        { label: 'La nebbia del bosco si alza', reveal: 'bosco', go: 'map' }
      ]
    },
    {
      date: '23/12, sera', title: 'Al massimo un livello nuovo al giorno, in tutta la mappa',
      short: 'Cambiata il 24/12, vedi «I livelli fanno tutto da soli». Se in un giorno un gioco è già salito di livello, gli altri aspettano un giorno dopo. Vale per drago, vulcano, ponte e bosco.',
      text: '1) La salita non si perde: resta in sospeso e scatta da sola all\'inizio di una partita di un altro giorno. Intanto quel gioco non scende. 2) Nel giorno in cui si apre una terra nuova non sale nessun livello: una novità alla volta. 3) Il bambino non vede niente di tutto questo.'
    },
    {
      date: '23/12', title: 'Mai una situazione impossibile',
      short: 'Vulcano e ponte controllano da soli che ogni stampo e ogni percorso si possano risolvere. Per il bambino non cambia niente: con i posti di oggi non era mai successo.',
      text: '1) Vulcano: prima di proporre uno stampo con una lava controlla che ci sia almeno una tacca giusta della leva, altrimenti ne sceglie un altro; se un giorno non restasse niente, usa una scelta sicura e lo segna nei dati della partita. Una prova automatica passa tutte le scelte dei livelli 1-10. 2) Ponte: ricontrolla ogni percorso prima di proporlo; se un livello restasse senza percorsi usa quelli del livello 1 invece di bloccarsi. 3) Drago: non serve, ogni richiesta (drago sveglio, stalattite) si risolve alzando il dito. 4) Da oggi è una regola per tutti i giochi, anche quelli nuovi.'
    },
    {
      date: '22/12, sera', title: 'Novità più corte da leggere',
      short: 'Ogni novità mostra il titolo, una frase e i bottoni "Prova"; il resto è in "Tutti i dettagli". Quando dite di averne provata una, passa in "Già provate", in fondo a questo riquadro, chiusa.',
      text: 'Le spiegazioni lunghe con i punti 1), 2)... diventano un elenco numerato. Quando i suggerimenti per le prove sono lunghi stanno in "Come provarle". Gli accordion aperti restano aperti finché non uscite dall\'area genitori.'
    },
    {
      date: '22/12, sera', title: 'Il drago: le vostre note a fine partita, frasi una per una',
      text: 'A fine partita del drago, in alto a destra (dal 25/12), compare "Per voi (tenete premuto)" con «Sbuffo per ridere?» e, dal livello 7, «Partita pesante?». Sono le note "Apposta?" e "Arrabbiato?" della tabella, con etichette scelte dallo psicologo perché non descrivono il bambino. Si cambiano tenendo premuto un secondo (sì, no, –): un tocco veloce non fa nulla. Compaiono a ogni fine partita, anche senza sbuffi, così non diventano un segnale d\'errore; nella nanna dopo la frase del sogno. Le frasi per voi del drago ora si accendono e spengono una per una, come quelle del vulcano. Controllati tutti i giochi: in nessuno si può finire in una situazione senza soluzione.',
      try: [
        { label: 'Drago: note a fine partita', game: 'drago', level: 1, set: { guidedLeft: 0 }, hint: 'Livello 1 per arrivare presto alla fine: dopo il solletico, in alto a destra, tenete premuto «Sbuffo per ridere?».' }
      ]
    },
    {
      date: '22/12, sera', title: 'Il vulcano: frasi per voi sullo schermo, una per una',
      short: 'Nel vulcano compaiono le frasi "Per voi:": all\'inizio solo due accese, le altre si accendono una per una nell\'area genitori.',
      text: 'Come nel drago, in basso compare ogni tanto una riga "Per voi:" con una frase da dire o una cosa da evitare. Scelte da neuropsicologo e psicologo. Solo fuori dalla partita: prima di premere play (sparisce al tocco), a fine partita (sparisce quando arrivano i bottoni "ancora" e "mappa") e nella nanna. Una per partita, ognuna solo le prime volte. Le frasi di partenza compaiono solo nella prima partita di vulcano del giorno, così nella seconda resta posto per la frase di fine: "Hai guardato il secchio prima di tirare: per questo è entrata" se ha previsto la lava, altrimenti "Facciamo aaah anche noi, come il vulcano". Nella sezione "Frasi per voi sullo schermo" c\'è un interruttore per ogni frase: all\'inizio sono accese solo due, "Questa è l\'ultima partita di oggi" e quella sul primo tiro dopo un cambio nel secchio; le altre si accendono lì, una per una. In debug, accanto a ogni frase, "Prova" la fa vedere da sola al suo momento, e "Esporta la configurazione" porta la vostra scelta nel profilo vero. Nell\'avviso giallo "Livello nuovo" dal 7: "Non promettete gli oggetti del vulcano". Nelle istruzioni del vulcano: dal 7 nessuna domanda sul secchio durante la partita, e "Io dico che arriva qui. E tu?" si gioca in cucina, con il miele.',
      try: [
        { label: 'Vulcano: una frase prima di play', game: 'vulcano', set: { tryTip: 'chiedi' }, hint: 'Le prove fanno vedere una frase sola anche se è spenta o già vista; tutte le frasi, una per una, nella sezione "Frasi per voi sullo schermo" (in debug).' },
        { label: 'Vulcano: la frase di fine partita', game: 'vulcano', level: 1, set: { tryTip: 'aaah' } }
      ]
    },
    {
      date: '22/12, sera', title: 'Il vulcano: si vede perché la lava cambia, livelli fino al 10',
      short: 'Quando la lava cambia si vede perché: grumi scuri, gocce gialle o un fiotto arancione scendono dallo scivolo. I livelli arrivano al 10 e sul fianco del vulcano nasce la fucina di Efesto.',
      text: 'Dopo la revisione degli esperti. 1) Quando la lava cambia, adesso si vede perché: dal vulcano scendono lungo lo scivolo grumi scuri ("blob", lava densa, va meno lontano), gocce gialle ("plic", lava fluida, va più lontano) o un fiotto arancione ("glu", torna normale). Poi il cucciolo si gira e infila il rametto nel secchio. La maniglia si sblocca dopo circa due secondi e mezzo; la leva resta sempre libera. 2) Livelli nuovi. 7: lo stampo è stretto, una sola tacca giusta, e la lava cambia a ogni gemma. 8: a volte lo stampo scivola in un altro posto, a volte cambia la lava. 9: una volta cambiano tutte e due insieme. 10: ogni partita è uno dei livelli dal 4 al 9, mai lo stesso due volte di fila. 3) Dal 6 si sale più piano: due partite di fila con al massimo 2 tiri per gemma, giocate in almeno due giorni diversi su quel livello. Per lasciare il 7 deve spostare la leva prima di tirare almeno una volta su due quando la lava cambia; per lasciare l\'8 deve prendere al primo tiro almeno metà delle gemme. Dal 7 si scende solo dopo due partite di fila sopra i 3 tiri per gemma, o dopo un\'uscita subito dopo un tiro non riuscito. Se resta 4 giorni al 7 o all\'8 non sale da solo: compare un avviso giallo e decidete voi. 4) Sul fianco del vulcano compare la fucina di Efesto, un oggetto per ogni livello raggiunto (incudine, mantice, campana, cagnolino d\'oro). Fanno lo stesso suono a ogni gemma, anche quelle aiutate: non prometteteli mai come premio. 5) Nella tabella del vulcano: "Prevede la lava" (quante volte, dopo un cambio di lava, ha spostato la leva prima del primo tiro, e dopo quanti secondi), "Colpa al gioco?" da tenere premuto un secondo, e avvisi gialli (livello nuovo, discesa, fermo da giorni, fretta, partite troppo corte). Frasi da dire, cose da evitare e il gioco del miele e dell\'acqua: nelle istruzioni del vulcano qui sotto.',
      try: [
        { label: 'Livello 6: lava densa, poi fluida', game: 'vulcano', level: 6, set: { trySeq: ['d', 'f'] }, hint: 'Nelle prove del livello 6 la lava cambia sempre nello stesso ordine: guardate cosa scende dallo scivolo e il cucciolo che si gira verso il secchio.' },
        { label: 'Livello 6: lava fluida, poi normale', game: 'vulcano', level: 6, set: { trySeq: ['f', 'n'] } },
        { label: 'Livello 7', game: 'vulcano', level: 7 },
        { label: 'Livello 8', game: 'vulcano', level: 8 },
        { label: 'Livello 9: la gemma doppia', game: 'vulcano', level: 9, set: { tryBoth: true }, hint: 'Al 9 la seconda gemma cambia insieme lava e posto: prima il secchio, una piccola pausa, poi lo stampo scivola.' },
        { label: 'Livello 10 e fucina completa', game: 'vulcano', level: 10, set: { maxLevel: 10 }, hint: 'La fucina mostra gli oggetti del livello più alto mai raggiunto nella copia di debug: dopo il 10 restano tutti anche ai livelli bassi.' }
      ]
    },
    {
      date: '22/12, sera', title: 'Il drago: lo sbuffo diventa noioso, la sfida cresce',
      short: 'Gli sbuffi cercati apposta non fanno più scendere il livello e lo sbuffo è più noioso. A fine partita c\'è il solletico, e dal livello 7 arrivano le stalattiti (fino al 10). Attenzione: con la regola nuova il ponte si apre domattina, se non premete "Rimanda di un giorno".',
      text: 'Dopo la revisione degli esperti. 1) Il livello non scende più quando il bambino rimette il dito a drago sveglio per farsi sbuffare (ritocco): scende solo se il drago lo vede mentre cammina ancora, in due partite di fila. Una volta sola, in silenzio, il livello torna al 5. 2) Lo sbuffo è più povero: "mmh" assonnato, una nuvoletta grigia lo avvolge e lo porta indietro, niente tosse. 3) A fine partita, anche nella versione A, il drago si sveglia contento e si gioca al solletico; una volta per partita lo "sbuffo bello" con la capriola: è il momento in cui svegliarlo è permesso. 4) Dal livello 7 la sua idea delle cose che cadono: una stalattite trema e ci si ferma anche lì; se è fermo, un cristallo va sulla parete vicino al nido e ci resta per sempre. Livelli fino al 10. 5) Dal terzo giorno di gioco il drago fa scenette quando si riaddormenta e i falsi allarmi hanno quattro forme; dal quinto un sogno diverso ogni sera nella nanna. Arrivano una alla volta apposta; in debug ci sono subito. Nella tabella del drago: "Visto camminando", "Ritocchi" e i bottoni "Apposta?" e "Arrabbiato?" da tenere premuti un secondo (un tocco veloce non fa nulla). 6) Frasi per voi sullo schermo: in basso, "Per voi:", solo prima di premere play, alla festa e al solletico finali e nella nanna, mai durante la partita, una per partita e solo le prime volte. Si spengono nella sezione "Frasi per voi sullo schermo". Attenzione: con la nuova regola il ponte risulta pronto e si apre domattina; se volete aspettare, "Rimanda di un giorno" nella sezione del ponte. Tutte le frasi e le cose da osservare: nelle istruzioni del drago qui sotto.',
      try: [
        { label: 'Drago: fine partita e solletico', game: 'drago', level: 1, set: { guidedLeft: 0 }, hint: 'Livello 1 per arrivare presto alla fine: dopo la terza gemma toccate il drago tre volte (o con due dita) per lo sbuffo bello.' },
        { label: 'Livello 7: prima stalattite', game: 'drago', level: 7, set: { stalGuidedLeft: 2, guidedLeft: 0 }, hint: 'Tenete premuto: quando la stalattite trema, se il dito resta giù compare la mano che dice di staccarlo. Le prime due sono guidate, poi no.' },
        { label: 'Livello 10', game: 'drago', level: 10, set: { stalGuidedLeft: 0, guidedLeft: 0 }, hint: 'Con l\'anfora, la pittura e lo scudo sulla parete. A volte la stalattite trema proprio mentre il drago si sta svegliando.' },
        { label: 'Ultima partita: la nanna col sogno', game: 'drago', level: 1, dayLimit: 1, set: { guidedLeft: 0 }, hint: 'È l\'ultima partita di oggi nella copia di debug: dopo il solletico, nanna con il sogno della sera.' }
      ]
    },
    {
      date: '22/12', title: 'Il traguardo parte con un tocco',
      text: 'Il traguardo (quinto pezzo) non chiede più di tenere premuto il forziere: la sera, a torce spente, basta il tocco del bambino sul fiocco, come per gli altri pezzi. Prima un tocco breve dava solo la buonanotte e il traguardo slittava alla sera dopo. Se potete, state accanto al bambino in quel momento, ma non serve fare niente. In debug: "Traguardo di sera" usa l\'oggetto vero del bambino portato a 4 pezzi; "Simula: domani mattina" chiude l\'area genitori e porta subito alla mappa del giorno dopo.',
      try: [
        { label: 'Traguardo di sera', tana: 'traguardo', go: 'map', hint: 'Sulla mappa, a torce spente, toccate il forziere con il fiocco.' }
      ]
    },
    {
      date: '20/12', title: 'Le gemme a decine', provato: '22/12',
      text: 'Alla scena della sera il cucciolo raccoglie le gemme del prato a decine, anche quelle vinte oggi: sul coperchio ne restano 24, sul prato meno di 10. Al massimo 3 pezzi a sera; dal secondo pezzo le gemme entrano più in fretta, la scena dura al massimo 10 secondi circa. Il quinto pezzo resta da solo: se la raccolta ci arriverebbe, ci si ferma al quarto e il traguardo è la sera dopo. Nella sezione della tana la riga azzurra dice quante ne raccoglierà stasera.',
      try: [
        { label: 'Sera con il suo prato', tana: 'prossimo', go: 'map', hint: '"Sera con il suo prato" parte dalle gemme e dalla tana vere del bambino (che non cambiano), a torce spente: toccate il forziere con il fiocco.' }
      ]
    },
    {
      date: '20/12', title: 'La tana la sera', provato: '22/12',
      text: 'La scena dei pezzi è diventata l\'ultima della giornata. Quando le torce sono finite, sul forziere compare il fiocco: il bambino lo tocca, il cucciolo fa i pezzi pronti e poi papà e cucciolo si addormentano. Se non ci sono pezzi pronti, solo la buonanotte (3 secondi). I pezzi si contano con le gemme fino a ieri: nessuna partita di oggi "fa" il pezzo di stasera. Il traguardo (quinto pezzo) parte con lo stesso tocco. Se la sera salta, la scena si vede la mattina dopo, prima della prima partita. Di notte la tana si visita: dentro dormono, dopo un minuto il cucciolo riporta alla mappa. Nell\'area genitori, sezione della tana: "Buonanotte: chiudi la giornata adesso" per i giorni in cui non finisce le torce.',
      try: [
        { label: 'Sera con un pezzo', tana: 'primo-pezzo', go: 'map', hint: 'Sulla mappa, a torce spente, toccate il forziere con il fiocco. Finita la scena, toccate la casetta per entrare nella tana di notte.' },
        { label: 'Sera senza pezzi', tana: 'buonanotte', go: 'map' },
        { label: 'Traguardo di sera', tana: 'traguardo', go: 'map', hint: 'Sulla mappa, a torce spente, toccate il forziere con il fiocco.' }
      ]
    },
    {
      date: '19/12', title: 'Il ponte di Iride (ancora nella nebbia)', provato: '22/12',
      short: 'Il terzo gioco: la farfalla di Iride mostra su quali pietre saltare e il cucciolo le rifà nello stesso ordine. Per il bambino resta nella nebbia finché le sue partite non dicono che è pronto.',
      text: 'Il terzo gioco, per tenere a mente una strada. La farfalla di Iride mostra su quali pietre saltare, il cucciolo le rifà nello stesso ordine; all\'arrivo i colori delle pietre diventano un arcobaleno. Per il bambino resta nella nebbia: si apre da solo quando le sue partite lo dicono (vedi "Il ponte della memoria: quando si apre", più sotto), oppure con "Apri adesso". Le prove qui sotto sono sulla copia di debug.',
      try: [
        { label: 'Gioca al ponte', game: 'ponte', hint: '"Gioca al ponte" apre il gioco al livello della copia di debug (all\'inizio è il 1). "La prima volta" è come la vedrà il bambino: goccia già scelta, strada lenta, mano sulla prima pietra.' },
        { label: 'La prima volta', game: 'ponte', level: 1, firstTime: true },
        { label: 'Livello 5 (la barchetta)', game: 'ponte', level: 5 },
        { label: 'Livello 6 (il ritorno)', game: 'ponte', level: 6 },
        { label: 'La nebbia che si alza', reveal: 'ponte', go: 'map', hint: '"La nebbia che si alza" porta alla mappa e fa vedere la scena dell\'apertura del ponte (circa 5 secondi).' }
      ]
    },
    {
      date: '19/12', title: 'Il debug è una copia dei profili veri', provato: '22/12',
      text: 'Accendendo il debug si copia tutto quello del bambino (gemme, tana, livelli, torce, terre aperte) e si gioca sulla copia: l\'app è identica alla sua, i dati veri non cambiano. Nel riquadro arancione: "Simula: domani mattina", "+10 gemme", "Ricopia dai profili veri". Nella sezione della tana una riga azzurra dice se toccando il forziere parte una scena, e se no perché. Accanto all\'ingranaggio c\'è il bottone aggiorna: tenerlo premuto un secondo.'
    },
    {
      date: '19/12', title: 'La tana a pezzi', provato: '22/12',
      text: 'Ogni oggetto della tana ha 5 pezzi da 10 gemme. Sul banco c\'è l\'oggetto in costruzione; ogni pezzo aggiunge una nota. Il quinto arriva sempre da solo, con la scena del traguardo. Le frasi da dire stanno nella sezione della tana, qui sotto.',
      try: [
        { label: 'Primo pezzo dei sandali', tana: 'primo-pezzo', go: 'map', hint: 'Sulla mappa toccate il forziere con il fiocco.' },
        { label: 'Il traguardo (quinto pezzo)', tana: 'traguardo', go: 'map', hint: 'Sulla mappa toccate il forziere con il fiocco.' },
        { label: 'Il suo prossimo pezzo', tana: 'prossimo', go: 'map', hint: '"Il suo prossimo pezzo" parte dalla tana vera del bambino (che non cambia) e aggiunge le gemme che mancano, se mancano: è la scena che vedrà quando avrà le gemme.' }
      ]
    },
    {
      date: '18/12', title: 'Due giocatori', provato: '22/12',
      text: 'La casetta con il papà drago: il cucciolo verde a sinistra, la draghina lilla a destra. Chi ha finito le partite dorme sotto l\'ala.',
      try: [{ label: 'Apri la casetta', go: 'home', two: true }]
    },
    {
      date: '18/12', title: 'Il drago conta meglio', provato: '22/12',
      text: 'Il livello del drago sale o scende contando solo i risvegli in cui il cucciolo stava camminando. Non si vede sullo schermo: cambia solo quando il gioco diventa più facile o più difficile.'
    },
    {
      date: '18/12', title: 'La prima volta nella tana', provato: '22/12',
      text: 'La prima scena della tana, da guardare insieme: le gemme volano dal forziere alla casetta e nasce il primo pezzo.',
      try: [{ label: 'La prima volta', tana: 'prima-volta', go: 'map', hint: 'Sulla mappa toccate il forziere con il fiocco.' }]
    }
  ];

  const CSS = `
.refresh { position:absolute; top: calc(14px + env(safe-area-inset-top)); right: calc(82px + env(safe-area-inset-right));
  width:56px; height:56px; border-radius:50%; border:0; padding:0; background: rgba(43,36,64,.12); display:grid; place-items:center; }
#home-root .refresh { background: rgba(255,255,255,.35); }
.refresh svg { width:28px; height:28px; grid-area: 1 / 1; }
.refresh .prog { width:56px; height:56px; }
.refresh.loading .arrow { animation: refreshSpin .9s linear infinite; transform-origin: 50% 50%; }
@keyframes refreshSpin { to { transform: rotate(360deg); } }
.refresh.failed .arrow { stroke: #C9C2D4; }
`;
  try { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); } catch (e) { /* va bene così */ }

  const BUTTON = `<button class="refresh" aria-label="Aggiorna l'app">
    <svg class="prog" viewBox="0 0 56 56"><circle cx="28" cy="28" r="25" fill="none" stroke="#2B2440" stroke-width="4" stroke-dasharray="157" stroke-dashoffset="157" transform="rotate(-90 28 28)"/></svg>
    <svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="#6B6478" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20.5 3.5v5h-5"/></svg>
  </button>`;

  /* riscarica index.html, script, fogli di stile e manifest saltando la cache, poi ricarica la pagina.
     Senza rete non ricarica (la pagina resterebbe bianca): il bottone diventa grigio per un momento. */
  async function refreshNow(btn) {
    btn.classList.add('loading');
    const here = location.href.split('#')[0];
    const urls = [here]
      .concat([...document.scripts].map(s => s.src).filter(Boolean))
      .concat([...document.querySelectorAll('link[rel="stylesheet"], link[rel="manifest"]')].map(l => l.href));
    const get = u => Promise.race([
      fetch(u, { cache: 'reload' }).then(r => { if (!r.ok) throw new Error(r.status); return r; }),
      new Promise((_, no) => setTimeout(() => no(new Error('tempo')), 10000))
    ]);
    try {
      await get(here);   // prima la pagina: se non arriva, niente ricarica
      await Promise.allSettled(urls.slice(1).map(get));
      location.replace(here);
    } catch (e) {
      btn.classList.remove('loading'); btn.classList.add('failed');
      setTimeout(() => btn.classList.remove('failed'), 2500);
    }
  }

  /* tenere premuto 1 secondo, con l'anello che si riempie */
  function wire(container) {
    const btn = container.querySelector('.refresh');
    if (!btn) return;
    const ring = btn.querySelector('.prog circle');
    let start = 0, rafId = null, busy = false;
    const cancel = () => { cancelAnimationFrame(rafId); ring.setAttribute('stroke-dashoffset', 157); };
    const tick = now => {
      const k = Math.min(1, (now - start) / 1000);
      ring.setAttribute('stroke-dashoffset', 157 * (1 - k));
      if (k >= 1) { cancel(); busy = true; refreshNow(btn).finally(() => { busy = false; }); return; }
      rafId = requestAnimationFrame(tick);
    };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); if (busy) return; start = performance.now(); rafId = requestAnimationFrame(tick); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, cancel));
    btn.addEventListener('contextmenu', e => e.preventDefault());
  }

  window.Novita = { VERSION, LIST, BUTTON, wire, refreshNow };
})();
