import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { onPiece, ready, tap, tray } from './helpers';

const phone = { width: 844, height: 390 }, tablet = { width: 1024, height: 768 };
const box = async (page: Page, selector: string) => (await page.locator(selector).boundingBox())!;
const background = (page: Page, selector: string) => page.locator(selector).evaluate(e => getComputedStyle(e).backgroundColor);

for (const size of [tablet, phone]) test(`Ampliar com uma peça escolhida: a cena não muda de lugar e o painel da peça sai, a ${size.width}`, async ({ page }) => {
  await page.setViewportSize(size); await ready(page);
  await page.locator('#build-toggle').click();
  await tap(page, ...await onPiece(page, 'sofa', 180, 380));
  await expect(page.locator('#build-inspector')).toBeVisible();
  const before = await box(page, '#world');
  await page.locator('#construct-mode').click();
  await expect(page.locator('#build-inspector')).toBeHidden();
  expect(await box(page, '#world')).toEqual(before);
  expect(before.y).toBeGreaterThanOrEqual((await box(page, 'header')).y + 60);
  await page.locator('#decorate-mode').click();
  await expect(page.locator('#build-inspector')).toBeVisible();
});

test('a aba tocada fica verde como a que abre escolhida', async ({ page }) => {
  await page.setViewportSize(tablet); await ready(page);
  await page.locator('#tray-toggle').click();
  const opened = await background(page, '[data-play-tab="cast"]');
  await page.locator('[data-play-tab="looks"]').tap();
  await expect(page.locator('[data-play-tab="looks"]')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => background(page, '[data-play-tab="looks"]')).toBe(opened);
});

for (const size of [tablet, phone]) test(`cabeçalho: Brincar e Criar não saem do lugar ao trocar de modo, e Turma cabe na linha, a ${size.width}`, async ({ page }) => {
  await page.setViewportSize(size); await ready(page);
  const play = await box(page, '#play-mode'), cast = await box(page, '#tray-toggle'), map = await box(page, '#map-toggle');
  expect(cast.height).toBeLessThanOrEqual(map.height + 4);
  for (const other of ['#map-toggle', '#book-toggle', '#sound-toggle', '#tray-toggle']) {
    const at = await box(page, other), modes = await box(page, '.modes');
    expect(at.x >= modes.x + modes.width || at.x + at.width <= modes.x, other).toBe(true);
  }
  await page.locator('#build-toggle').click();
  expect((await box(page, '#play-mode')).x).toBeCloseTo(play.x, 0);
  for (const mode of ['#decorate-mode', '#construct-mode']) {
    await page.locator(mode).click(); const modes = await box(page, '.modes');
    for (const other of ['#map-toggle', '#sound-toggle', '#tray-toggle']) {
      const at = await box(page, other);
      expect(at.x >= modes.x + modes.width || at.x + at.width <= modes.x, `${mode} ${other}`).toBe(true);
    }
  }
});

test('o som desligado tem o próprio desenho', async ({ page }) => {
  await ready(page);
  const icon = () => page.locator('#sound-toggle').evaluate(e => getComputedStyle(e, '::before').backgroundImage);
  const on = await icon();
  await page.locator('#sound-toggle').click();
  await expect(page.locator('#sound-toggle')).toHaveAttribute('aria-pressed', 'false');
  expect(await icon()).not.toBe(on);
});

for (const size of [tablet, phone]) test(`Mapa rolado: nada aparece entre o título e as abas, a ${size.width}`, async ({ page }) => {
  await page.setViewportSize(size); await ready(page);
  await page.locator('#map-toggle').click();
  await page.locator('#room-dialog').evaluate(e => { e.scrollTop = 160; });
  const gap = await page.evaluate(() => {
    const dialog = document.querySelector('#room-dialog')!, r = dialog.getBoundingClientRect(), tabs = document.querySelector('.home-tabs')!.getBoundingClientRect();
    const fixed = (y: number) => !!document.elementFromPoint(r.left + r.width / 2, y)?.closest('.dialog-heading,.home-tabs');
    return Array.from({ length: Math.floor(tabs.bottom - r.top - 8) }, (_, i) => r.top + 5 + i).filter(y => !fixed(y));
  });
  expect(gap).toEqual([]);
  if (size === phone) {
    await page.locator('#room-dialog').evaluate(e => { e.scrollTop = 0; });
    const dialog = await box(page, '#room-dialog'), tabs = await box(page, '.home-tabs');
    expect(tabs.y + tabs.height - dialog.y).toBeLessThan(80);
  }
});

test('no celular deitado, com uma peça escolhida o catálogo continua à vista, e o livro de receitas cabe inteiro', async ({ page }) => {
  await page.setViewportSize(phone); await ready(page);
  await page.locator('#book-toggle').click();
  const book = await page.locator('#recipe-book').evaluate(e => ({ scroll: e.scrollHeight, height: e.clientHeight }));
  expect(book.scroll).toBeLessThanOrEqual(book.height + 1);
  await page.locator('.book-close').click();
  await page.locator('#build-toggle').click();
  await tap(page, ...await onPiece(page, 'sofa', 180, 380));
  await tray(page);
  await expect(page.locator('#flip-piece')).toBeInViewport({ ratio: 1 });
  const catalog = await box(page, '#build-catalog'), panel = await box(page, '#build-inspector');
  expect(catalog.height).toBeGreaterThan(180);
  expect(catalog.y + catalog.height).toBeLessThanOrEqual(panel.y + 1);
  // A piece can be reached: nothing pinned covers it.
  const card = page.locator('.catalog-piece').first(); await card.scrollIntoViewIfNeeded();
  await expect(card).toBeInViewport({ ratio: 1 });
  expect(await card.evaluate(e => { const r = e.getBoundingClientRect(); return [.1, .5, .9].every(k => e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height * k))); })).toBe(true);
});

test('Turma: na primeira abertura os adultos já aparecem de corpo inteiro, com a roupa deles', async ({ page }) => {
  await page.setViewportSize(tablet); await ready(page); await tray(page);
  for (const id of ['daniel', 'fabiana', 'laura']) await expect(page.locator(`#cast .character[data-actor="${id}"] img`)).toHaveAttribute('src', /^data:image/);
});

test('catálogo: a prateleira e o caixa do mercado mostram a própria figura', async ({ page }) => {
  await page.setViewportSize(tablet); await ready(page);
  await page.locator('#build-toggle').click();
  for (const kind of ['market-shelf', 'checkout']) await expect(page.locator(`.catalog-piece[data-kind="${kind}"] img`)).toHaveAttribute('src', /^data:image/);
});

test('Turma: o lápis não cobre o rosto de quem está escolhido; Objetos: cartões da mesma linha têm a mesma altura', async ({ page }) => {
  await page.setViewportSize(tablet); await ready(page); await tray(page);
  const face = await box(page, '#cast .character-card:has(.rename:visible) .character img');
  const pencil = await page.locator('#cast .rename:visible').evaluate(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y + r.height / 2 - 13 }; });
  // The head is the upper half of the portrait.
  expect(pencil.y).toBeGreaterThanOrEqual(face.y + face.height * .4);
  // The middle of the card still chooses the character.
  const card = await box(page, '#cast .character-card:has(.rename:visible) .character');
  expect(pencil.x).toBeGreaterThan(card.x + card.width / 2);
  await page.locator('[data-play-tab="objects"]').tap();
  const [first, second] = await page.locator('#objects .character-card > button:first-child').evaluateAll(all => all.map(e => e.getBoundingClientRect().height));
  expect(first).toBeCloseTo(second!, 0);
});
