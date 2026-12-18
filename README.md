# Fuori dal Dojo – Il gioco (Demo)

Parti con la cintura bianca, attraversa dieci livelli e conquista la nera. In questo platform arcade a scorrimento laterale, ispirato al [Kumite dei Cento di Fuori dal Dojo](https://fuoridaldojo.it/kumite-dei-cento), gli avversari sono illusioni magiche del teatro Nō. Le maschere prendono vita e ognuna mette alla prova una tecnica diversa.

[Gioca nel browser](https://andreavullo.github.io/fuori-dal-dojo-gioco/)

![Schermata del titolo](copertina.jpg)

## Avvio

Per giocare dal computer scarica il repository, estrai tutti i file e apri `index.html` in un browser moderno. Puoi giocare offline. La musica parte al primo gesto. L’icona del controller apre la guida e permette di disattivare le scene narrative.

Premi **Gioca** o **Ricomincia** e rispondi alle tre domande del maestro. Usa le frecce o i tasti 1, 2 e 3 per scegliere una risposta e Invio per confermarla. Puoi tornare indietro per correggerla. **Continua** riprende la campagna esistente. **Pausa → Ricomincia** riavvia la stessa mappa e permette di cambiare scuola. La sostituzione del salvataggio richiede una conferma. Restano aspetto, cinture, tesori e record.

La prima volta che avvii una campagna puoi seguire il **tutorial interattivo** o saltarlo. Per ripeterlo, apri la guida dal menu principale.

## Scegli come giocare

- **Gioca** inizia una campagna su una mappa casuale. Affronta nove maschere e un guardiano in ciascuno dei dieci livelli. I quadrati rossi indicano le posizioni iniziali dei rivali rimasti. Se ne salti uno puoi tornare indietro. Dopo la decima vittoria attraversa il portale sul lato destro.
- **Sfida** propone uno Sprint. Scegli uno qualsiasi dei dieci livelli e punta al miglior tempo su dieci incontri. Puoi provare subito il castello o le piattaforme del ghiacciaio. Lo Sprint usa la cintura migliore già ottenuta, con allenamento uguale per tutti sullo stesso livello. La campagna rimane salvata. Se esci dallo Sprint prima del traguardo i suoi progressi vanno persi.
- Sempre in **Sfida** puoi scegliere la campagna completa, la mappa del giorno, una casuale o una identificata da un codice esadecimale. Il codice compare in pausa e a fine partita. Il giorno segue la data locale del dispositivo.
- Dopo la prima cintura nera seleziona **Sfida → Campagna → Maestro**. Ricominci dalla nera su dieci percorsi più difficili, con più ostacoli, due élite aggiuntive per livello e nemici più rapidi e resistenti.
- Durante le scene tocca lo schermo, premi Invio o Spazio per avanzare. Puoi saltare l'intera scena con Esc o **Salta**. Il prologo e l’epilogo mostrano capelli, dogi e ricamo scelti in **Personalizza**. Nei duelli vedi anche cintura e arma equipaggiata. La pausa, i dialoghi e gli acquisti non consumano tempo di gioco.

## Classifica online e locale

A fine partita puoi registrare il punteggio anche se hai perso. Scegli un nickname di massimo 14 caratteri.

- **Pubblica** invia il risultato alla classifica online. Non serve alcun account: bastano il nickname e i dati della prova, che diventano pubblici. Se la rete non risponde, il risultato resta in sospeso e puoi reinviarlo con **Riprova l’invio** nella classifica: un reinvio non crea doppioni.
- **Salva qui** conserva il risultato su questo dispositivo. Il browser memorizza anche una copia delle partite che scegli di inviare online. La traccia degli Sprint resta locale.
- **Classifica → Online** è leggibile da tutti. Mostra il miglior piazzamento di ogni nickname nella top 10 dopo i filtri per campagna, Maestro, Sprint, mappa e ordinamento. I punti includono le sconfitte. I tempi includono solo le vittorie. Le partite si svolgono nel browser e la classifica amichevole si basa sulla correttezza dei partecipanti. Il gioco scarta i risultati incompleti o incoerenti. I risultati sono conservati in un foglio Google gestito dall’autore del gioco, che può togliere nomi o risultati non adatti. Il servizio accetta al massimo 30 invii al minuto e 6 per nickname ogni 10 minuti. Se il servizio è irraggiungibile viene mostrata l’ultima classifica disponibile.

Il servizio della classifica è uno script Google (Apps Script) pubblicato come applicazione web e collegato al foglio «Fuori dal Dojo – Classifica del gioco» nel Drive dell’autore. Il codice è in `classifica-servizio.gs`. Il gioco legge la graduatoria con una richiesta GET e invia il risultato finale con una POST in `text/plain`, senza cookie né account. Lo script controlla formato e coerenza dei dati con le stesse regole del gioco, riconosce i reinvii dallo stesso identificativo e limita gli invii. Per togliere un risultato basta cancellarne la riga nel foglio; dopo una modifica allo script serve un nuovo deployment della stessa applicazione web.

Seleziona un nome per riproporre la stessa prova. Durante uno Sprint il rombo azzurro sulla barra del percorso riproduce le posizioni del miglior tempo locale su quella mappa. La tua posizione è il rombo giallo. La traccia si registra cinque volte al secondo per i primi quattro minuti. La classifica conserva sul dispositivo gli ultimi 250 risultati e i migliori per modalità.

## Comandi

| Tastiera | Azione |
|---|---|
| ← e → oppure A e D | Tieni la direzione per accelerare |
| W, ↑ oppure Spazio | Salta. Davanti a una scala W e ↑ salgono, Spazio salta sempre. Premi di nuovo in aria per la capriola oppure, se un anello è a portata, per agganciarti. Mantieni premuto dal salto per planare in discesa, a 12 MP al secondo. Rilascia per scendere rapidamente |
| E | Raccogli l’arma sul piedistallo, sali su una scala o agganciati a un anello |
| ↓ oppure S | Abbassati a terra per schivare i tiri alti. Premi su un ripiano attraversabile per attraversarlo. In aria accelera la discesa |
| R | Riponi l’arma sulla schiena per usare il karate. Ripremi per estrarla. Puoi anche fare clic sul nome dell’arma sotto le barre HP e MP |
| F | Para a terra o in aria. Una parata perfetta aggiunge il 35% di danni al primo contrattacco con J o K entro 0,9 secondi |
| J | Attacco rapido. Con l’arco scocchi una freccia |
| K | Attacco pesante. Spezza la guardia del Tengu e infligge più danni in aria |
| L | Premi per l’onda rapida. Carica 0,75 secondi per l’onda piena o 1,4 secondi per l’Onda del drago |
| A due volte, D due volte oppure Maiusc | Scatto evasivo, anche in aria, per 10 MP |
| Esc oppure P | Pausa e inventario |
| M | Attiva o disattiva l’audio |

### Touch, joystick e gamepad

Su schermo tattile puoi correre con un dito e attaccare con l’altro. I pulsanti con pugno e calcio corrispondono a J e K anche quando impugni un’arma. Lo scudo corrisponde a F, le frecce verticali di sinistra agli appigli e all’accovacciata, il gancio a E, la doppia freccia allo scatto e il pulsante giallo al salto. In aria, quando un anello è a portata, il pulsante giallo si illumina e ti aggancia. Il pulsante sopra il pugno ripone l’arma sulla schiena e la estrae di nuovo. Puoi anche toccare due volte la stessa direzione per scattare. In verticale, il pulsante di rotazione permette di disporre il gioco in orizzontale.

Per usare un controller, seleziona la finestra del gioco, premi e rilascia un tasto sul gamepad, poi muovi la levetta sinistra. La tabella usa la disposizione standard Xbox e PlayStation.

| Azione | Xbox | PlayStation |
|---|---|---|
| Muoviti, sali o scendi | Levetta sinistra o croce direzionale | Levetta sinistra o croce direzionale |
| Salta, plana tenendo premuto, conferma nei menu | A | Croce |
| Attacco rapido (J) | X | Quadrato |
| Attacco pesante (K), indietro nei menu | B | Cerchio |
| Onda Ki (L) | Y | Triangolo |
| Parata (F) | LB o LT | L1 o L2 |
| Scatto | RB | R1 |
| Riponi o estrai l’arma | Premi la levetta destra | R3 |
| Raccogli, scala o gancio (E) | RT | R2 |
| Pausa, salta il tutorial | Start / Menu | Options |

Nei menu scorri con la levetta destra. Per inserire un nome in classifica, conferma il campo, scegli il carattere con ↑ e ↓, spostati con ← e → e cancella con X su Xbox o Quadrato su PlayStation. Conferma di nuovo per finire.

Il supporto per gamepad, rotazione e schermo intero dipende dal dispositivo e dal browser. Se il controller non risponde nel riquadro di un sito, apri il gioco in una scheda dedicata, rilascia i comandi e riprova. Puoi passare alla tastiera o ai comandi touch.

## Personalizza e prova le combo

Inizi sempre come karateka a mani nude. Le tre risposte indicano la tua affinità con una delle scuole. In caso di parità decide la terza risposta. Quando batti la prima maschera compare sul pianoro una spada, un arco o una lancia. Anche negli Sprint devi prima vincere questo scontro. In ogni livello successivo trovi un solo potenziamento della stessa famiglia. Passaci sopra a piedi o in scatto per equipaggiarla, oppure premi **E** nelle vicinanze (gancio su touch, RT sul controller Xbox). Se vuoi proseguire a mani nude, salta il piedistallo oppure usa **R** per riporre l’arma sulla schiena. La spada entra nel fodero con l’impugnatura sopra la spalla, l’arco si fissa accanto alla faretra e la lancia si aggancia con la punta in alto. Puoi sempre passare dalle combo dell’arma al karate e viceversa. Durante un attacco il cambio avviene a fine animazione. Se raccogli un potenziamento con l’arma riposta, il suo grado aumenta e continui a mani nude.

In **Pausa → Personalizza** puoi scegliere fra le armi trovate nella partita o tornare a mani nude. Puoi visualizzare in anteprima anche le altre armi. L’inventario è legato alla partita salvata. Se riprendi un vecchio salvataggio, conservi livello, cintura e aspetto e puoi raccogliere le armi del livello in corso.

Premi J e K in sequenza per concatenare i colpi più rapidamente. La barra sotto la sequenza indica il tempo per proseguirla. Con F puoi interrompere il recupero del colpo e passare in guardia. Puoi inserire i colpi successivi durante il movimento. Tieni premuto J o K per ripetere l’attacco. A mani nude prova **J → J → K** per il calcio rotante. Sul gamepad Xbox usa **X → X → B**.

| Arma | Sequenza | Tecnica | Effetto |
|---|---|---|---|
| Spada | J J K J K | Doppia luna | Due rotazioni che tagliano anche i proiettili |
| Spada | K J J K K J | Sigillo del tuono | Tre fendenti stordenti |
| Arco | J J K J J | Volo di gru | Cinque frecce a ventaglio |
| Arco | K J K K J J | Pioggia di stelle | Tre frecce perforanti in sequenza |
| Lancia | J J J K K | Ruota del drago | Due spazzate respingenti |
| Lancia | K J K J J J | Mille punte | Quattro affondi |

La spada permette di alternare fendenti e affondi. La lancia colpisce più lontano. Con l’arco, voltati verso il bersaglio prima di tirare. Il personaggio mira automaticamente ai rivali in volo quando attacchi, anche con l’onda Ki. Le frecce seguono una parabola e possono fermarsi sulle piattaforme. Usa K da vicino per tenere a distanza un rivale.

Ogni nuova arma della stessa famiglia aumenta il danno di base. Cambiano anche velocità, portata e tecnica speciale. Cerca la tua arma nella colonna della famiglia e completa la sequenza indicata per attivare l’effetto dell’ultimo colpo.

| Livello | Spada | Arco | Lancia | Effetto |
|---|---|---|---|---|
| 1 | JKJ | JJJ | KJK | Danno finale +40% |
| 2 | KJJ | KKJ | KKK | Doppio colpo |
| 3 | JJJ | JKK | JK | Recuperi 18 MP |
| 4 | KKJ | KJK | KJ | Triplo colpo |
| 5 | JKK | KKK | JJK | Colpo a 360° o freccia perforante |
| 6 | KJK | JK | JKJ | Doppio colpo e 6 punti vita |
| 7 | KKK | KJ | KJJ | Stordimento prolungato |
| 8 | JK | JJK | JJJ | Doppio colpo che respinge |
| 9 | KJ | JKJ | KKJ | Doppio colpo e scudo per un secondo |
| 10 | JJK | KJJ | JKK | Tre colpi a 360° o tre frecce perforanti |

## Onda del drago

Quando la barra MP diventa dorata, tieni premuto **L**, **KI** sul touch oppure **Y / Triangolo** sul gamepad. Rilascia quando la seconda barra è piena, dopo 1,4 secondi. Se continui a tenere premuto, il colpo parte da solo. Il drago attraversa le maschere, distrugge i proiettili e colpisce con sei impulsi e una scarica finale. Puoi muoverti e saltare mentre il fascio è attivo.

La tecnica usa 90 MP, oppure 75 con Cuore azzurro. Se rilasci prima che la barra dorata sia piena, lanci la consueta onda Ki. I colpi del drago non rigenerano MP. Per provarlo con 100 MP senza modificare la partita apri [l’allenamento del drago](https://andreavullo.github.io/fuori-dal-dojo-gioco/#drago). Puoi anche [rivedere il prologo](https://andreavullo.github.io/fuori-dal-dojo-gioco/#prologo).

## Sopra le nuvole

Vicino alla partenza sali sul tetto e cerca la seconda scala. Tieni E o la freccia touch verso l’alto mentre ti avvicini. Puoi anche premere W o ↑ sulla scala. Rilascia per fermarti, tieni S o ↓ per scendere e spostati di lato per uscire. Segui le monete fino al percorso segreto del livello.

Per superare il burrone, salta verso l’anello e ripremi il salto in aria per agganciarti, oppure premi E. La fune conserva la lunghezza che aveva quando l’hai afferrata e si accorcia solo quanto basta per tenerti sopra il suolo e le trappole. Oscilla con ← e →, poi premi Spazio quando ti muovi verso la destinazione. Mantieni la direzione per un lancio lungo oppure rilasciala per atterrare più vicino. Con E o ↓ lasci la fune senza saltare.

Ogni livello nasconde un oggetto da collezione. Raggiungi il tesoro entro 45 secondi dall’ingresso nel percorso segreto per ottenere 4.000 punti. Se impieghi più tempo, ricevi comunque 2.000 punti. In entrambi i casi ottieni anche 40 monete e recuperi fino a 30 punti vita. Trovi la collezione in **Cinture**. Torna sul percorso a terra per concludere il livello.

## Cinture e progressione

I colori delle cinture si ispirano alla progressione del [Global Kyokushin Budokai](https://globalkyokushin.com/it/che-cosa-insegniamo/regolamento-esami/). Le strisce e i traguardi sono adattamenti arcade. Il grado vale solo nel gioco.

| Cintura | Gradi | Traguardo della campagna |
|---|---|---|
| Bianca | Mukyu | Inizio |
| Arancione | 10° e 9° kyu | Cinque vittorie, poi primo portale |
| Blu | 8° e 7° kyu | Portali 2 e 3 |
| Gialla | 6° e 5° kyu | Portali 4 e 5 |
| Verde | 4° e 3° kyu | Portali 6 e 7 |
| Marrone | 2° e 1° kyu | Portali 8 e 9 |
| Nera | 1° dan, Shodan | Decimo portale e 100 vittorie |

**Cinture** mostra il grado massimo raggiunto. Ogni nuova campagna normale riparte dalla bianca.

## Combattimento e salti

- Accanto al ritratto animato del protagonista, controlla la salute e la barra **MP** del Ki. Le icone segnalano i potenziamenti temporanei, come furia, scudo e calamita, e gli effetti negativi, come stordimento e bruciatura.
- Para poco prima dell’impatto per stordire un nemico o rifletterne i proiettili frontali. Le prime tre parate perfette per avversario danno punti. L’onda carica neutralizza i proiettili e costa come quella rapida, 50 MP di base. Se scatti prima di lanciarla, recuperi il Ki speso.
- Le illusioni del teatro usano asce, lance, mazze snodate, shuriken e archi. Scatta sotto la traiettoria dell’ascia, salta l’affondo della lancia e aspetta che la mazza completi il giro. Contro un Tengu alato evita la picchiata e attacca quando atterra.
- Le pedane a molla rilanciano verso l'alto. Tieni la parata per fermare il rimbalzo. Calcola la rincorsa sui nastri, salta prima che i ripiani fragili cedano e usa gli ascensori per arrivare ai tesori.
- Ciascuno dei cinque ambienti dura due livelli. I guardiani cambiano ritmo al 65% e al 30% della salute. Schiva i ventagli di petali, spostati prima che spunti il bambù, salta le onde che si incrociano, evita la pioggia di ghiaccio e le colonne di fuoco alternate.
- La prova facoltativa indicata in pausa vale 1.500 punti e 25 monete al portale. Le tre pergamene di ogni livello danno 20 monete e una vita extra, fino a cinque di riserva. Rompi casse e forzieri per raccogliere monete, salute, Ki, furia, calamita o scudo.
- Tra i livelli scegli una delle tre reliquie proposte. Ce ne sono dodici, con effetti cumulativi. In pausa selezionane una per rileggerne l’effetto. Il negozio permette di cambiare l'offerta, curarsi, acquistare vite o allenarsi fino a cinque volte. Ogni allenamento aumenta i danni del 7%.

## Salvataggi e versione web

Le due bandiere di ogni livello sono punti di rientro. Il gioco salva la campagna periodicamente, in pausa e durante gli acquisti. Scegli **Pausa → Salva ed esci** e riapri la stessa pagina nello stesso browser. Un altro percorso, un profilo diverso o la navigazione privata possono rendere il salvataggio inaccessibile. La demo conserva i suoi dati separatamente dalle edizioni precedenti.

Per il sito trovi un esempio di integrazione in `incorpora.html`. Il [progetto su GitHub](https://github.com/andreaVullo/fuori-dal-dojo-gioco) raccoglie i sorgenti. Per modificare il gioco, parti da `world.js` per il generatore, `engine.js` per la simulazione, `tecniche.js` per armi e combo, `kata.js` per le pose e le prese, `alture.js` per i tesori e `maschere.js` per gli avversari. I comandi del controller e la rotazione sono in `input.js`. L’interfaccia, le classifiche e i salvataggi sono in `index.html`, `style.css`, `mobile.css`, `app.js` e `dojo.js`. La scelta dello stile è in `via.js` e `via.css`, le scene sono in `story.js` e il collegamento a GitHub è in `classifica.js`.

## Crediti

Il protagonista riprende l’illustrazione di Fuori dal Dojo, con capelli scuri, barba e karategi avorio ricamato. Sfondi, personaggi, prologo ed epilogo sono stati realizzati con ImageGen integrato. Il gioco sintetizza musica ed effetti sonori durante la partita.

[Emblema FD](https://globaluserfiles.com/media/353884_899e4d11dc16b0b2cd1d33f4d1ee024464cc9090.webp) da [Fuori dal Dojo](https://fuoridaldojo.it/). Le licenze SIL Open Font License di Oswald e Press Start 2P sono incluse nei file OFL.
