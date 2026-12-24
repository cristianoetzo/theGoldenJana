/**
 * Lo schermo intero. Il browser lo concede solo dopo un tocco: sul telefono parte al primo,
 * sul computer si accende dalla pausa. Dove non esiste (gli iPhone) il gioco resta com'è.
 */
const KEY = 'golden-jana-schermo', touch = matchMedia('(pointer: coarse)').matches;
let wanted = touch;
try { const kept = localStorage.getItem(KEY); if (kept) wanted = kept === 'si'; } catch { /* senza memoria vale la scelta del dispositivo */ }

export const canFill = () => !!document.fullscreenEnabled;
export const isFull = () => !!document.fullscreenElement;
/** Va chiamata mentre si gestisce un tocco. */
export function fill(): void {
  if (wanted && canFill() && !isFull()) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => { /* il browser ha detto di no: si gioca nella pagina */ });
}
export function toggleFull(): void {
  wanted = !isFull();
  try { localStorage.setItem(KEY, wanted ? 'si' : 'no'); } catch { /* vale per questa volta */ }
  if (wanted) fill(); else document.exitFullscreen().catch(() => {});
}
