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
test('trocar a cor na rua repinta a casa sem ninguém sumir no caminho', async ({ page }) => {
  await street(page, 900); const before = await wall(page);
  await page.locator('#map-toggle').click(); await page.getByRole('button', { name: 'Organizar', exact: true }).click();
  await page.getByRole('button', { name: /^Ações de Minha casa/ }).click(); await page.getByText('Nome e cores').click();
  // Every frame from the tap on: Bia's yellow shirt must be on the canvas, with the old wall or the new one.
  const at = await point(page, 900, 475);
  await page.evaluate(({ x, y }) => {
    const canvas = document.querySelector('canvas')!, box = canvas.getBoundingClientRect(), seen = { frames: 0, missing: 0 }; Object.assign(window, { seen });
    const look = () => {
      const k = canvas.width / box.width, d = canvas.getContext('2d')!.getImageData((x - box.x - 8) * k, (y - box.y - 8) * k, 16 * k, 16 * k).data;
      let yellow = 0; for (let i = 0; i < d.length; i += 4) if (d[i]! > 200 && d[i + 1]! > 140 && d[i + 2]! < 130) yellow++;
      seen.frames++; if (!yellow) seen.missing++; requestAnimationFrame(look);
    };
    look();
  }, at);
  await page.getByRole('button', { name: 'Cor Rosa', exact: true }).click();
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true');
  await expect.poll(() => page.evaluate(() => (window as unknown as { seen: { frames: number } }).seen.frames)).toBeGreaterThan(20);
  expect(await page.evaluate(() => (window as unknown as { seen: { missing: number } }).seen.missing)).toBe(0);
  if (await page.locator('#room-dialog').isVisible()) await page.keyboard.press('Escape');
  await expect(page.locator('#room-dialog')).toBeHidden();
  const after = await wall(page); expect(after[2]! - after[1]!).toBeGreaterThan(before[2]! - before[1]! + 20);
});
