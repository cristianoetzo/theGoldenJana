# pixelfx

Una scelta degli effetti di [pixelfx](https://github.com/patch-gg/pixelfx) (commit 5294518), copiati senza modifiche in `core/` e `fx/`.
Licenza MIT, Copyright (c) 2026 Patch e Copyright (c) 2026 Hugo Duprez: il testo è in `LICENSE` e va tenuto qui accanto.

Di nostro ci sono solo `index.js`, che elenca gli effetti usati, `index.d.ts`, che ne dà i tipi, e `flame.js`, la fiamma dei fuochi del gioco.
Per aggiungerne uno: copiare il suo file (e l'eventuale `_lib.js` della cartella), aggiungerlo a `index.js` e a `index.d.ts`, e dirgli quando comparire in `src/effects.ts`.
