import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { blendFrame, blow, CUES, Effects, type CueId } from './effects';
import { createFrame } from './pixelfx';
import { FOES, type FoeKind } from './tuning';

describe('effetti', () => {
  it.each(Object.keys(CUES) as CueId[])('%s si vede, finisce e non lascia niente in scena', (id) => {
    const scene = new THREE.Scene(), effects = new Effects(scene);
    effects.play(id, [new THREE.Vector3(), new THREE.Vector3(20, 0, 0)], 0.34, { toLeft: id === 'buio' });
    const maps = () => scene.children.flatMap((g) => g.children).map((m) => ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).map as THREE.DataTexture).map((t) => t.image.data as Uint8Array);
    let seen = 0, seconds = 0;
    while (scene.children.length && seconds < 10) { if (maps().some((d) => d.some(Boolean))) seen++; effects.update(0.05); seconds += 0.05; }
    expect(seen).toBeGreaterThan(5);
    expect(seconds).toBeLessThan(3.5);
    expect(scene.children).toHaveLength(0);
  });

  it('il colore copre, la luce si somma, e le righe si capovolgono', () => {
    const f = createFrame(1, 2), out = new Uint8Array(8);
    f.color[0] = 0xff000080; f.light[0] = 0xff000010; f.light[1] = 0xff200000;
    blendFrame(f, out);
    expect([...out]).toEqual([0, 0, 32, 0, 0x90, 0, 0, 255]);
  });

  it('ogni nemico ha il suo colpo', () => {
    for (const kind of Object.keys(FOES) as FoeKind[]) for (const heavy of [true, false]) expect(CUES[blow(kind, heavy)]).toBeDefined();
  });
});
