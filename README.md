# The Golden Jana

GDR arcade in pixel art per browser, ambientato in Sardegna. Atzara, una jana del folklore sardo, ha una sola notte per riprendersi il suo filo d'oro.

**Stato:** stanza di prova del combattimento, con cinque ondate di mosche e diavoletti. Lo stile è l'HD-2D: figure in pixel dentro una scena 3D illuminata.

## Comandi

| Azione | Tastiera | Gamepad |
| --- | --- | --- |
| Muoversi | WASD o frecce | Levetta sinistra o croce |
| Frustata: colpisce e ricarica il filo | J | X |
| Lancio: lega un nemico o aggancia una pietra | K | A |
| Schivata | L | B |
| Pausa | Esc | Start |
| Audio | M | |

## Sviluppo

Serve Node.js 22 o successivo.

```sh
npm install
npm run dev     # gioco in locale, si aggiorna a ogni modifica
npm test        # test delle regole di combattimento
npm run build   # crea dist/index.html, un solo file che contiene tutto
```

I numeri che cambiano la sensazione del gioco (velocità, portata, tempi, ondate) sono tutti in `src/tuning.ts`.

## Com'è fatto

- `src/sim.ts`: le regole del combattimento, senza grafica.
- `src/stage.ts`: disegna la simulazione con three.js (luci, ombre, sfocatura, telecamera).
- `src/scenery.ts` e `src/scenery-paint.ts`: il paesaggio e le sue texture.
- `src/figures.ts`: Atzara e i nemici, modellati a tutto tondo dal codice.
- `src/bake.ts`: fotografa i modelli in otto direzioni e li riduce a pixel art.
