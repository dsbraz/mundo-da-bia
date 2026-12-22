import { expect, test, type Page } from '@playwright/test';
import { initialWorld } from '../src/domain/world';
import { initialAlbum } from '../src/domain/houses';
import { migrateNeighborhood } from '../src/domain/neighborhood';
import { encodeNeighborhood } from '../src/persistence/neighborhood';
import { readTown, ready } from './helpers';

const book = (page: Page) => page.locator('#recipe-book');
/** Opens the book from the play screen and touches a recipe made in the oven. */
async function touchCake(page: Page) {
  await page.locator('#book-toggle').click();
  await book(page).locator('.book-tab[data-page="forno"]').click();
  await book(page).locator('.book-entry[data-recipe="bolo-simples"]').click();
  await expect(book(page)).toBeHidden();
}

for (const [width, height] of [[844, 390], [1024, 768], [1280, 800]] as const) test(`jogo novo (${width}): a receita tocada no livro leva ao fogão da sala, e o bolo sai`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await ready(page);
  await page.screenshot({ path: `reports/new-game-${width}.png` });
  await touchCake(page);
  const bench = page.locator('#kitchen-bench');
  await expect(bench).toBeVisible();
  for (const id of ['farinha', 'ovo', 'acucar']) await bench.locator(`.bench-pantry [data-ingredient="${id}"]`).click();
  await bench.locator('[data-utensil="forno"]').click();
  await expect.poll(async () => (await readTown(page)).items.filter(i => i.kind === 'prato').map(i => i.recipe)).toEqual(['bolo-simples']);
});

test('jogo novo: a escola e o mercado já estão no Mapa e na rua', async ({ page }) => {
  await ready(page);
  await page.locator('#map-toggle').click();
  await expect(page.locator('#neighborhood-list [data-building]')).toHaveCount(3);
  expect((await readTown(page)).buildings.map(b => b.model)).toEqual(['house', 'school', 'shop']);
  await page.locator('#go-street').click();
  await expect(page.locator('canvas')).toHaveAttribute('data-street', 'true');
  await page.waitForTimeout(600);
  await page.screenshot({ path: 'reports/new-game-street.png' });
  // Away from the stove, the recipe marks the house that has it.
  await touchCake(page);
  await expect(page.locator('#neighborhood-list [data-building="1"]')).toHaveClass(/marked/);
});

test('uma casa antiga sem fogão continua igual, e a receita mostra o que falta', async ({ page }) => {
  await page.addInitScript(value => { if (!localStorage.getItem('mundo-da-bia:neighborhood:v3')) localStorage.setItem('mundo-da-bia:neighborhood:v3', value); },
    encodeNeighborhood(migrateNeighborhood(initialAlbum(initialWorld()))));
  await ready(page);
  expect((await readTown(page)).buildings).toHaveLength(1);
  await touchCake(page);
  await expect(page.locator('.missing-bubble')).toHaveAttribute('data-need', 'stove');
  await expect(page.locator('#build-toggle')).toHaveClass(/wanted/);
});
