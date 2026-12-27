import { expect, test } from 'vitest';
import data from './assets/figures/figures.json';
import { CAST, poses } from './cast';
import { fingerprint } from './fingerprint';

test('i fogli delle figure sono aggiornati: se fallisce, npm run figure', () => {
  expect(data.from).toBe(fingerprint());
});

test('ogni posa che serve al gioco è già pronta, e ogni volto', () => {
  const sheets = data.sheets as Record<string, { at: Record<string, number> }>;
  for (const [kind, { steps, turns }] of poses()) for (const s of steps) for (let d = 0; d < turns; d++) expect(sheets[kind]?.at[`${s}-${d}`], `${kind} ${s}-${d}`).toBeDefined();
  expect(data.faces).toEqual(Object.keys(CAST));
});
