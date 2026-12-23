import { expect, it } from 'vitest';
import { outdoorPoints } from '../domain/outdoor';
import { equipmentDepth } from './plaza-art';
it('quem está atrás do banco ou do balanço fica atrás deles; quem senta fica na frente', () => {
  // The bench's and the swing posts' feet stand at y 446-450; a child let go at 436 or 438 is behind them.
  expect(equipmentDepth).toBeGreaterThan(438); expect(equipmentDepth).toBeLessThan(outdoorPoints.bench.y); expect(equipmentDepth).toBeLessThan(outdoorPoints.swing.y);
  // Above the night's veil, like the garden and everyone on the street.
  expect(equipmentDepth).toBeGreaterThan(.5);
});
