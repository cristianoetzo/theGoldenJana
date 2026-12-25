// La fiamma dei fuochi del gioco: la ricetta di pixelfx, senza la legna, che nella scena c'è già in 3D.
import { fit } from "./core/index.js";
import { burn, hotFirst, noiseFor } from "./fx/fire/_lib.js";

export const meta = {
  name: "Flame",
  size: [88, 100],
  origin: [44, 88],
  duration: 2,
  loop: true,
  options: { palette: ["#4a1712", "#8a1f17", "#c9281f", "#f2561d", "#ff8a2a", "#ffc23d", "#ffe26b", "#fff3a6", "#ffffff"], height: 20, seed: 4 },
};

const NL = noiseFor(meta.duration);

export function draw(p, t, o) {
  const k = o.height / 20, tongues = [[-3, -1, 0.74, 2.2, 1], [3.2, -1, 0.7, 2.2, 1], [-5.4, 0.5, 0.36, 1.8, 0], [5.6, 0.5, 0.4, 1.8, 0], [-2.6, 0, 0.62, 2.4, 0], [2.8, 0, 0.66, 2.4, 0], [0, 0, 1, 3.2, 0]];
  burn(p, t, tongues.map(([x, y, h, w, back]) => [x * k, y, h, w * Math.sqrt(k), back]), {
    H: hotFirst(fit(o.palette, 9)), D: meta.duration, NL, S: o.seed, height: o.height, spread: 5 * k, puffs: 8, licks: 4, smoke: 6, smokeSize: 2.3, smokeLife: [1, 1.7], embers: 8, glowR: 26 * k, glow: 0.8,
  });
}
