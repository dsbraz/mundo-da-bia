import { expect, test } from '@playwright/test';
import { initialAlbum } from '../src/domain/houses';
import { migrateNeighborhood } from '../src/domain/neighborhood';
import { encodeNeighborhood } from '../src/persistence/neighborhood';
import { fromPiece } from '../src/domain/layout';
import { initialWorld, transition } from '../src/domain/world';
import { supportedActor, visualPiecePoint } from '../src/presentation/furniture-scale';
import { figureHeight, posePoint } from '../src/presentation/pose';
import type { Piece, World } from '../src/domain/types';
import { drag, read, ready, tap } from './helpers';

/** A guest room with two beds side by side; Bia stands in it. */
function twoBeds(): World {
  const world = initialWorld();
  world.room = 'quarto'; world.layout.rooms.quarto.size = 'medium';
  const bed = (id: number, x: number): Piece => ({ id, kind: 'bed', room: 'quarto', x, y: 145, color: 'original', flipped: false });
  world.layout.pieces = [...world.layout.pieces.filter(p => p.room === 'sala'), bed(8, 20), bed(11, 560)];
  world.layout.nextId = 12;
  world.actors = world.actors.map(a => a.id === 'bia' ? { ...a, room: 'quarto', x: 520, y: 530, seat: null } : { ...a, room: 'sala', seat: null, x: 300 + actorsX(a.id), y: 530 });
  return world;
}
const actorsX = (id: string) => ['luna', 'leo', 'rui', 'mimi', 'nino', 'pipoca'].indexOf(id) * 90;

test('soltar a Bia na segunda cama de um quarto com duas camas a deita ali', async ({ page }) => {
  await page.addInitScript(value => { if (!localStorage.getItem('mundo-da-bia:neighborhood:v2')) localStorage.setItem('mundo-da-bia:neighborhood:v2', value); },
    encodeNeighborhood(migrateNeighborhood(initialAlbum(twoBeds())) as never));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page);
  const world = await read(page), second = world.layout.pieces.find(p => p.id === 11)!;
  expect(world.room).toBe('quarto');
  const mattress = visualPiecePoint(second, fromPiece(second, { x: 790, y: 330 }));
  const bia = world.actors.find(a => a.id === 'bia')!;
  await drag(page, [bia.x, bia.y - 110], [mattress.x, mattress.y]);
  await expect.poll(async () => (await read(page)).actors.find(a => a.id === 'bia')).toMatchObject({ seat: '11.0', resting: true });
  await page.screenshot({ path: 'reports/wave3-life-1b/second-bed-1024.png' });
});

// The bodies at a desk, in bed and at the picnic table are drawn away from the seat's saved place: the touch follows the drawing.
test('tocar no rosto de quem está na carteira, na cama ou no piquenique escolhe essa pessoa, e o save não muda', async ({ page }) => {
  let world = twoBeds();
  const put = (id: number, kind: Piece['kind'], x: number, y: number): Piece => ({ id, kind, room: 'quarto', x, y, color: 'original', flipped: false });
  world.layout.pieces = [...world.layout.pieces.filter(p => p.room === 'sala' || p.id === 8), put(12, 'school-desk', 440, 320), put(13, 'picnic-table', 660, 290)];
  world.layout.nextId = 14;
  world.actors = world.actors.map(a => ['leo', 'luna', 'rui'].includes(a.id) ? { ...a, room: 'quarto', x: 330 } : a.id === 'bia' ? { ...a, x: 200 } : a);
  for (const [actor, seat] of [['leo', '12.0'], ['rui', '13.1']] as const) world = transition(world, { type: 'sit', actor, seat }).state;
  await page.addInitScript(value => { if (!localStorage.getItem('mundo-da-bia:neighborhood:v2')) localStorage.setItem('mundo-da-bia:neighborhood:v2', value); },
    encodeNeighborhood(migrateNeighborhood(initialAlbum(world)) as never));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page);
  // The morning gets everyone out of bed, so the Luna is laid there now.
  const bed = world.layout.pieces.find(p => p.id === 8)!, mattress = visualPiecePoint(bed, fromPiece(bed, { x: 790, y: 330 }));
  await drag(page, [330, 420], [mattress.x, mattress.y]);
  await expect.poll(async () => (await read(page)).actors.find(a => a.id === 'luna')!.seat).toBe('8.0');
  const shown = await read(page);
  for (const [id, name] of [['leo', 'Léo'], ['luna', 'Luna'], ['rui', 'Rui']] as const) {
    const actor = supportedActor(shown, shown.actors.find(a => a.id === id)!), face = posePoint(actor, { x: 0, y: -figureHeight(actor) * .72 });
    expect(actor.seat, id).not.toBeNull();
    await tap(page, face.x, face.y);
    await expect(page.locator('#selected')).toHaveText(name);
  }
  await page.reload(); await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true');
  const after = await read(page);
  for (const id of ['leo', 'rui']) expect(after.actors.find(a => a.id === id)!.seat).toBe(shown.actors.find(a => a.id === id)!.seat);
});

for (const flipped of [false, true]) test(`na escrivaninha${flipped ? ' espelhada' : ''}, tocar no rosto escolhe quem está atrás dela e arrastar pelo rosto tira do assento`, async ({ page }) => {
  let world = twoBeds();
  world.layout.pieces = [...world.layout.pieces.filter(p => p.room === 'sala'), { id: 12, kind: 'desk', room: 'quarto', x: 500, y: 295, color: 'original', flipped }];
  world.layout.nextId = 13;
  world.actors = world.actors.map(a => a.id === 'leo' ? { ...a, room: 'quarto' } : a.id === 'bia' ? { ...a, x: 200 } : a);
  world = transition(world, { type: 'sit', actor: 'leo', seat: '12.0' }).state;
  await page.addInitScript(value => { if (!localStorage.getItem('mundo-da-bia:neighborhood:v2')) localStorage.setItem('mundo-da-bia:neighborhood:v2', value); },
    encodeNeighborhood(migrateNeighborhood(initialAlbum(world)) as never));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ready(page);
  const shown = await read(page), leo = shown.actors.find(a => a.id === 'leo')!;
  expect(leo.seat).toBe('12.0');
  const drawn = supportedActor(shown, leo), face = posePoint(drawn, { x: 0, y: -figureHeight(drawn) * .72 });
  await tap(page, face.x, face.y);
  await expect(page.locator('#selected')).toHaveText('Léo');
  await drag(page, [face.x, face.y], [380, 420]);
  await expect.poll(async () => (await read(page)).actors.find(a => a.id === 'leo')!.seat).toBeNull();
});
