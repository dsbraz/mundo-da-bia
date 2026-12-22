import { expect, it } from 'vitest';
import { furnishedStreet } from './new-game';
import { migrateNeighborhood, localWorld } from './neighborhood';
import { initialAlbum } from './houses';
import { initialWorld } from './world';
import { canPlace, footprint } from './placement';
import { hasMarket } from './market';
import { destination } from './routine';
import { pieceBounds } from './layout';

const base = () => migrateNeighborhood(initialAlbum(initialWorld()));
it('a rua do jogo novo tem a escola e o mercado ao lado da casa, e ainda um terreno livre', () => {
  const town = furnishedStreet(base());
  expect(town.buildings.map(b => [b.id, b.model, b.plot])).toEqual([[1, 'house', 0], [2, 'school', 1], [3, 'shop', 2]]);
  expect(hasMarket(town)).toBe(true); expect(town.nextBuilding).toBe(4); expect(town.plots).toBe(4);
  expect(town.buildings.every(b => !/\d/.test(b.name))).toBe(true);
  // The morning's backpack leads somewhere from the first minute.
  expect(destination(town, 'mochila', town.location)).toEqual({ kind: 'building', building: 2 });
});
it('o fogão fica ao lado da geladeira, ele e o palco cabem onde estão e ninguém fica na frente do fogão nem dentro de um móvel', () => {
  const world = localWorld(furnishedStreet(base())), stove = world.layout.pieces.find(p => p.kind === 'stove')!, fridge = world.layout.pieces.find(p => p.kind === 'fridge')!;
  expect(stove.x).toBeGreaterThanOrEqual(fridge.x + pieceBounds.fridge.width); expect(stove.x - fridge.x - pieceBounds.fridge.width).toBeLessThan(20);
  for (const piece of world.layout.pieces.filter(p => p.kind === 'stove' || p.kind === 'stage')) expect(canPlace(world, piece), piece.kind).toBe(true);
  for (const a of world.actors.filter(a => a.room === 'sala' && !a.seat)) {
    expect(a.x > stove.x - 30 && a.x < stove.x + pieceBounds.stove.width + 30, a.id).toBe(false);
    for (const f of world.layout.pieces.filter(p => p.room === 'sala').map(footprint)) if (f) expect(a.x > f.left && a.x < f.right && a.y > f.top && a.y < f.bottom, a.id).toBe(false);
  }
});
it('parte do bairro recebido sem mexer nele', () => {
  const town = base(), before = structuredClone(town); furnishedStreet(town); expect(town).toEqual(before);
});
