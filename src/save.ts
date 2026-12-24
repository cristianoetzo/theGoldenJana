import type { HeroData } from './hero';
import { TALES, FOES, FRIENDS, GEAR, GIFTS, ITEMS, MEMORIES, PLACES, ROOM, SKILLS, SLOTS, SONGS, type Element, type FoeKind, type GearId, type Point } from './tuning';

/** Una partita ferma tra uno scontro e l'altro. */
export interface Save {
  place: number;
  player: Point;
  /** Gruppi ancora in piedi, come posizioni nell'elenco del luogo. */
  bands: number[];
  opened: boolean;
  /** L'eco del luogo è già stata ascoltata; la frana è già spezzata. Mancano nei salvataggi più vecchi. */
  echoed?: boolean;
  broken?: boolean;
  /** Nei luoghi liberi il nemico più forte è già comparso; i segreti trovati qui. Mancano nei salvataggi più vecchi. */
  risen?: boolean;
  /** Il varco è aperto. Manca nei salvataggi di prima degli enigmi. */
  open?: boolean;
  found?: number[];
  /** Difficoltà "Storia". */
  gentle?: boolean;
  hp: number;
  thread: number;
  hero: HeroData;
  known: [FoeKind, Element[]][];
  seconds: number;
}

const KEY = 'golden-jana', VERSION = 2;

/** Il browser può negare la memoria: in quel caso si gioca lo stesso, senza salvare. */
export function store(save: Save | null): boolean {
  try {
    if (save) localStorage.setItem(KEY, JSON.stringify({ version: VERSION, ...save })); else localStorage.removeItem(KEY);
    return true;
  } catch { return false; }
}
export function load(): Save | null { try { return parse(localStorage.getItem(KEY)); } catch { return null; } }

/** Legge un salvataggio; se è rovinato o di un'altra versione è come se non ci fosse. */
export function parse(text: string | null): Save | null {
  try {
    const s = JSON.parse(text ?? 'null'), h = s?.hero;
    const count = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;
    const counts = (o: Record<string, unknown>, keys: string[]) => keys.every((k) => count(o[k]));
    // la spada delle prime partite è diventata la zirogna
    for (const k of Array.isArray(s?.known) ? s.known : []) k[1] = k[1].map((e: unknown) => (e === 'spada' ? 'zirogna' : e));
    const place = PLACES[s?.place], known = (map: object, k: unknown) => typeof k === 'string' && Object.hasOwn(map, k);
    // prima della nuova esplorazione i gruppi erano altri: chi non aveva finito il luogo li ritrova tutti
    if (place?.free && (s.risen === undefined || (s.open === undefined && s.place > 3)) && Array.isArray(s.bands) && s.bands.length) { s.bands = place.encounters.map((_, i) => i); s.risen = false; }
    const good = s?.version === VERSION && place
      && Number.isFinite(s.player.x) && Number.isFinite(s.player.y) && s.player.x >= 0 && s.player.x <= ROOM.width && s.player.y >= 0 && s.player.y <= ROOM.depth
      && s.bands.every((i: unknown) => count(i) && i < place.encounters.length)
      && typeof s.opened === 'boolean' && (s.found ?? []).every((i: unknown) => count(i) && i < (place.finds ?? []).length) && [s.echoed, s.broken, s.risen, s.open, s.gentle].every((b) => b === undefined || typeof b === 'boolean') && count(s.hp) && s.hp > 0 && count(s.thread) && Number.isFinite(s.seconds)
      && count(h.level) && h.level > 0 && count(h.xp) && count(h.pending) && counts(h.gifts, Object.keys(GIFTS)) && counts(h.bag, Object.keys(ITEMS))
      && h.owned.every((g: unknown) => known(GEAR, g)) && h.memories.every((m: unknown) => known(MEMORIES, m)) && h.songs.every((m: unknown) => known(SONGS, m)) && (h.friends ?? []).every((f: unknown) => known(FRIENDS, f)) && (h.tales ?? []).every((t: unknown) => known(TALES, t))
      && SLOTS.every((slot) => h.worn[slot] === undefined || (h.owned.includes(h.worn[slot]) && GEAR[h.worn[slot] as GearId].slot === slot))
      && s.known.every(([kind, list]: [unknown, unknown[]]) => known(FOES, kind) && list.every((e) => known(SKILLS, e)));
    return good ? s as Save : null;
  } catch { return null; }
}
