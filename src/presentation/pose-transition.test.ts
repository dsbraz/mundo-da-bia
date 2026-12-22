import { expect, it } from 'vitest';
import { kneeFold, settlePose } from './pose';
it('approaches the new pose without snapping and honors reduced motion', () => {
  expect(settlePose(0, -Math.PI / 2, false)).toBeLessThan(0);
  expect(settlePose(0, -Math.PI / 2, false)).toBeGreaterThan(-Math.PI / 2);
  expect(settlePose(0, -Math.PI / 2, true)).toBe(-Math.PI / 2);
  let angle = 0; for (let n = 0; n < 80; n++) angle = settlePose(angle, -Math.PI / 2, false);
  expect(angle).toBe(-Math.PI / 2);
});
it('ao sentar, a parte de baixo da roupa dobra sem girar: a barra continua colada na linha do joelho, sem fenda', () => {
  for (const amount of [0, .3, 1]) {
    const { scaleY, rotation } = kneeFold(amount);
    expect(scaleY).toBeCloseTo(1 - .35 * amount);
    for (const x of [-70, 70]) expect(Math.sin(rotation) * x).toBeCloseTo(0);
  }
});
