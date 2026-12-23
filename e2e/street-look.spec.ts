import { expect, test, type Page } from '@playwright/test';
import { initialWorld } from '../src/domain/world';
import { initialAlbum } from '../src/domain/houses';
import { migrateNeighborhood, neighborhoodAction } from '../src/domain/neighborhood';
import { plotStart } from '../src/domain/neighborhood-geometry';
import { encodeNeighborhood } from '../src/persistence/neighborhood';
import type { Palette } from '../src/domain/types';
import { point, ready } from './helpers';
import { pixels } from './session';

async function street(page: Page, x: number, color: Palette = 'original') {
  const town = neighborhoodAction(migrateNeighborhood(initialAlbum(initialWorld())), { type: 'construct', plot: 1, model: 'hospital' });
  town.location = { kind: 'street' }; town.buildings[0]!.color = color;
  town.actors = town.actors.map(a => a.id === 'bia' ? { ...a, location: { kind: 'street' }, seat: null, x, y: 520 } : a);
  await page.addInitScript(value => localStorage.setItem('mundo-da-bia:neighborhood:v3', value), encodeNeighborhood(town));
  await ready(page); await expect(page.locator('canvas')).toHaveAttribute('data-street', 'true');
}
/** Where a street x is on the screen now, without panning. */
const onScreen = (page: Page, x: number) => page.locator('canvas').evaluate((canvas, x) => {
  const box = canvas.getBoundingClientRect(); return (x - Number(canvas.dataset.viewX) - Number(canvas.dataset.cameraX)) * box.width / Number(canvas.dataset.viewWidth);
}, x);
/** The middle color of the house's wall, left of its door between the windows and the plate. */
async function wall(page: Page) {
  const at = await point(page, plotStart(0) + 160, 400), colors = await pixels(page, { x: at.x - 4, y: at.y - 4, width: 8, height: 8 });
  return colors[Math.floor(colors.length / 2)]!;
}

for (const [width, height] of [[1024, 768], [844, 390]] as const) test(`recarregar o jogo na rua abre em quem está escolhido (${width}×${height})`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await street(page, plotStart(2) + 200);
  const x = await onScreen(page, plotStart(2) + 200);
  expect(x).toBeGreaterThan(24); expect(x).toBeLessThan(width - 24);
});
test('a cor escolhida para a casa pinta a fachada na rua', async ({ page, context }) => {
  await street(page, 900, 'rose'); const rose = await wall(page);
  const plain = await context.newPage(); await street(plain, 900); const original = await wall(plain);
  // Rose is pinker than the cream wall: more blue against the green.
  expect(rose[2] - rose[1]).toBeGreaterThan(original[2] - original[1] + 20);
});
