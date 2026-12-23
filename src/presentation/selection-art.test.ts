import { expect, it } from 'vitest';
import { initialWorld } from '../domain/world';
import { selectionLayout, starRadius } from './selection-art';
import { actorScale, figureHeight } from './pose';
import { selectionPulse } from './motion';

it('the selected label sits above the head, less than 40 px away, at both scales', () => {
  for (const actor of initialWorld().actors.filter(a => !a.seat)) for (const context of ['interior', 'street'] as const) {
    const head = -figureHeight(actor) * actorScale(actor, context);
    const layout = selectionLayout(actor, context);
    expect(layout.labelBottom).toBeLessThan(head + 1);
    expect(head - layout.labelBottom).toBeLessThan(40);
    expect(layout.star).toBeLessThan(layout.labelBottom - 20);
  }
});
it('na rua como em casa, a estrela fica inteira acima da etiqueta do nome', () => {
  // The label's drawn height: 16 px of text plus its padding, never below 75%.
  for (const actor of initialWorld().actors) for (const context of ['interior', 'street'] as const) {
    const layout = selectionLayout(actor, context), label = 28 * layout.labelScale;
    expect(layout.star + starRadius * layout.starScale * 1.1, `${actor.id} ${context}`).toBeLessThanOrEqual(layout.labelBottom - label);
  }
});
it('the star pulses only without reduced motion', () => {
  expect(selectionPulse(0, true)).toBe(1); expect(selectionPulse(400, true)).toBe(1);
  expect(new Set([0, 200, 400, 600].map(t => selectionPulse(t, false))).size).toBeGreaterThan(1);
  expect(Math.max(...[0, 100, 200, 300, 400, 500].map(t => selectionPulse(t, false)))).toBeLessThanOrEqual(1.1);
});
