import { expect, test, type Page } from '@playwright/test';
import { plotStart } from '../src/domain/neighborhood-geometry';
import { playUntil as play, point, readTown, tap } from './helpers';
import { pixels } from './session';

const late = /\.svg/;
const canvas = (page: Page) => page.locator('canvas');
const playUntil = (page: Page, name: string, value: string) => play(page, () => canvas(page).getAttribute(name), value, 200);
/** Bia's body where the save says she stands. */
async function body(page: Page) {
  const bia = (await readTown(page)).actors.find(a => a.id === 'bia')!;
  const a = await point(page, bia.x - 30, bia.y - 130), b = await point(page, bia.x + 30, bia.y - 10);
  return pixels(page, { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y });
}
/** How much of the two pictures differs (breathing moves a few edges, a missing figure changes most of it). */
const differs = (a: number[][], b: number[][]) => a.filter((p, i) => p.some((v, c) => Math.abs(v - (b[i]?.[c] ?? 0)) > 40)).length / a.length;

test('na primeira visita a um lugar, quem passa pela porta aparece onde está, e não no lugar de antes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.goto('/'); await expect(canvas(page)).toHaveAttribute('data-ready', 'true');
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'));
  // The art of a place is only fetched on the first visit: here it arrives late, as on a slow tablet.
  await page.route(late, async route => { await new Promise(done => setTimeout(done, 150)); await route.continue(); });
  const settle = async () => { await expect(canvas(page)).toHaveAttribute('data-ready', 'true'); await playUntil(page, 'data-transition', ''); await playUntil(page, 'data-strolling', ''); };
  await tap(page, 550, 300); await playUntil(page, 'data-street', 'true'); await settle();
  const street = await body(page); await page.unroute(late);
  await tap(page, plotStart(0) + 220, 380); await playUntil(page, 'data-street', 'false'); await settle();
  await tap(page, 550, 300); await playUntil(page, 'data-street', 'true'); await settle();
  expect(differs(street, await body(page))).toBeLessThan(.15);
});
