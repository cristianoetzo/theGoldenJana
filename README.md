# The Golden Jana

GDR arcade in pixel art per browser, ambientato in Sardegna. Atzara, una jana del folklore sardo, ha una sola notte per riprendersi il suo filo d'oro.

**Stato:** il capitolo primo, "Le tre matasse", si gioca dal prologo al finale in tre luoghi: la corte, la vigna e il nuraghe di notte. Si esplora in tempo reale e si combatte a turni. Lo stile è l'HD-2D: figure in pixel dentro una scena 3D, con ombre, sfocatura tilt-shift e Bloom.

## La storia

Un uomo apre la cassapanca sbagliata nel nuraghe. Ne escono le mosche macedde, che strappano l'oro dal telaio di Atzara e lo disperdono in tre matasse. Lei ha tempo dal tramonto all'alba, perché il sole può ucciderla.

Dalla tradizione sarda:

- **Janas:** [fate che tessono oro e argento di notte](https://www.unionesarda.it/bella-sardegna/le-janas-le-fate-sarde-della-notte-e-della-memoria-vbuhoaml) e vivono nelle domus de janas.
- **Musca macedda:** [due recipienti identici](https://abookofcreatures.com/category/sardinia/), uno di ricchezze e uno di mosche.
- **Sa Filonzana:** la [filatrice in nero del carnevale di Ottana](https://www.sardegnacultura.it/index.php/en/articles/carnevale-di-ottana), che predice bene o male secondo il vino offerto.
- **Su Erchitu:** l'uomo colpevole che [diventa un bue bianco e muggisce tre volte](https://www.unionesarda.it/bella-sardegna/le-notti-maledette-de-su-erchitu-l67xc01g); lo libera chi [spegne d'un soffio le candele sulle corna](https://en.wikipedia.org/wiki/Erchitu).
- **Sant'Antonio:** il santo che [rubò il fuoco all'inferno](https://www.unionesarda.it/bella-sardegna/ricorrenze/santantonio-abate-che-rubo-il-fuoco-agli-inferi-il-rito-in-sardegna-e-il-programma-del-2024-rqazad5r) con un porcellino e un bastone di ferula.

Sono invenzioni del gioco Atzara, Tzia Grazia e Bore, il legame tra queste leggende, i diavoletti infreddoliti e Sa Filonzana seduta al telaio.

## Come si gioca

Tocca un nemico per affrontarlo. Ogni nemico ha uno scudo e due punti deboli nascosti:

- **Break:** un colpo su un punto debole toglie uno scudo. A zero il nemico perde il turno e subisce il doppio.
- **Boost:** si guadagna un punto a ogni giro, se nel precedente non ne hai spesi. Se ne usano fino a tre per colpire più volte o più forte.
- **Livelli:** ogni scontro vinto dà esperienza. A ogni livello Atzara cresce da sola e sceglie un dono: vita, filo o danni.
- **Bottino:** nemici e forzieri lasciano provviste (pane carasau, mirto) e pezzi unici da indossare. Si gestiscono dalla bisaccia; in battaglia una provvista costa il turno.
- **Salvataggio:** la partita si salva da sola nel browser dopo scontri, forzieri, bisaccia e pause. Resta su quel browser e quel dispositivo.
- **Ordine dei turni:** è in alto a sinistra, con il giro successivo dopo "poi".

| Azione | Tastiera | Gamepad | Mouse o dito |
| --- | --- | --- | --- |
| Camminare | WASD o frecce | Levetta o croce | Tieni premuto sul terreno |
| Scegliere mossa e bersaglio | Su e giù, sinistra e destra | Levetta o croce | Tocca |
| Confermare | Invio, Spazio o J | A | Agisci |
| Boost | Q, E | LB, RB | − e + |
| Bisaccia | B | Y | Pulsante in alto a destra |
| Avanti nelle scene | Invio, Spazio o J | A | Tocca |
| Saltare una scena | Esc | Start | Salta la scena |
| Pausa | Esc | Start | |
| Audio | M | | |

## Sviluppo

Serve Node.js 22 o successivo.

```sh
npm install
npm run dev     # gioco in locale, si aggiorna a ogni modifica
npm test        # test delle regole
npm run build   # crea dist/index.html, un solo file che contiene tutto
```

I numeri che cambiano la sensazione del gioco (abilità, nemici, scudi, luoghi) sono tutti in `src/tuning.ts`.

## Com'è fatto

- `src/battle.ts`: le regole dello scontro a turni, senza grafica. Producono una lista di eventi.
- `src/hero.ts`: livelli, doni, bottino ed equipaggiamento, senza grafica.
- `src/save.ts`: il salvataggio nel browser, con il controllo dei dati riletti.
- `src/hero-view.ts`: i premi dopo uno scontro e la bisaccia.
- `src/battle-view.ts`: la schermata di battaglia, che racconta quegli eventi.
- `src/world.ts`: l'esplorazione, con i gruppi di nemici e il passaggio tra i luoghi.
- `src/story.ts`: le scene del capitolo, scritte come elenchi di passi (battute, inquadrature, movimenti).
- `src/scene.ts`: il regista che le recita e permette di saltarle.
- `src/puppet.ts`: Atzara. Le sue otto viste in `src/assets` si piegano a ogni fotogramma; in battaglia il braccio si stacca.
- `src/stage.ts`: disegna tutto con three.js (luci, ombre, sfocatura, telecamera).
- `src/corte.ts`, `src/vigna.ts`, `src/nuraghe.ts` e `src/kit.ts`: i tre luoghi e i pezzi con cui sono costruiti.
- `src/figures.ts` e `src/bake.ts`: nemici e personaggi, modellati in 3D e ridotti a pixel art.
