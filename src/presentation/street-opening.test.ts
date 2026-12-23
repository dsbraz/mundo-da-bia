import { expect, it } from 'vitest';
import { initialWorld } from '../domain/world';
import { initialAlbum } from '../domain/houses';
import { migrateNeighborhood, neighborhoodAction } from '../domain/neighborhood';
import { plotStart } from '../domain/neighborhood-geometry';
import { arrivalStep, nearestFreePlot, placard, streetArrival, streetExit, streetReopen } from './street-opening';
import { openingX } from './viewport';

const town = () => neighborhoodAction(migrateNeighborhood(initialAlbum(initialWorld())), { type: 'construct', plot: 1, model: 'shop' });
it('acha o terreno livre mais perto, à direita no empate', () => {
  const t = town();
  expect(nearestFreePlot(t, 1)).toBe(2);
  expect(nearestFreePlot({ ...t, buildings: t.buildings.filter(b => b.plot !== 0) }, 1)).toBe(2);
  expect(nearestFreePlot({ ...t, buildings: t.buildings.filter(b => b.plot !== 0), plots: 2 }, 1)).toBe(0);
  expect(nearestFreePlot({ ...t, plots: 2 }, 1)).toBeUndefined();
});
it('quem sai de casa chega ao lado da porta, do lado da placa, e abre inteiro junto da placa inteira; no celular, quem saiu vem inteiro', () => {
  const t = town(), shop = t.buildings.find(b => b.plot === 1)!, exit = streetExit(t, shop.id), local = (x: number) => x - exit.camera;
  expect(streetArrival(t, 1)).toBe(plotStart(1) + 220 + arrivalStep);
  const sign = { left: local(placard(2).left), right: local(placard(2).right) }, ring = { left: local(plotStart(1) + 248), right: local(plotStart(1) + 332) };
  expect(exit.must).toEqual([{ left: ring.left, right: sign.right }, ring]);
  expect(exit.spans).toEqual([{ left: local(plotStart(1)), right: local(plotStart(1) + 440) }]);
  expect(exit.people).toEqual([ring]);
  // Visible street widths: 1024×768 (504), 768×1024 (553), older docks (628, 653), 1280×800 (657); margins are 24 px in units.
  const open = (visible: number, margin: number) => openingX(exit.spans, visible, 1000, exit.must!.map(m => ({ left: m.left - margin, right: m.right + margin })), exit.people);
  for (const [visible, margin] of [[504, 17.2], [553, 17.3], [628, 17], [653, 17], [657, 16.5]] as const) {
    const x = open(visible, margin);
    expect(x).toBeLessThanOrEqual(ring.left - margin); expect(x + visible).toBeGreaterThanOrEqual(sign.right + margin);
  }
  for (const [visible, margin] of [[375, 23], [410, 23]] as const) {
    const phone = open(visible, margin); expect(phone).toBeLessThanOrEqual(ring.left - margin); expect(phone + visible).toBeGreaterThanOrEqual(ring.right + margin);
  }
  // The sign on the left of the house mirrors it.
  const lone = { ...t, plots: 2, buildings: t.buildings.filter(b => b.plot !== 0) }, left = streetExit(lone, shop.id);
  expect(streetArrival(lone, 1)).toBe(plotStart(1) + 220 - arrivalStep);
  expect(left.must![0]).toEqual({ left: placard(0).left - left.camera, right: plotStart(1) + 192 - left.camera });
});
it('sem terreno livre, abre na porta da casa', () => {
  const t = { ...town(), plots: 2 }, exit = streetExit(t, t.buildings.find(b => b.plot === 1)!.id);
  expect(streetArrival(t, 1)).toBe(plotStart(1) + 220);
  expect(exit.must).toEqual([{ left: plotStart(1) + 178 - exit.camera, right: plotStart(1) + 262 - exit.camera }]); expect(exit.camera).toBe(Math.min(plotStart(1) + 220 - 500, 660 + 2 * 440 - 1000));
});
it('com o terreno livre mais perto longe demais, abre em quem saiu, e não no meio do caminho', () => {
  const base = migrateNeighborhood(initialAlbum(initialWorld())), home = base.buildings[0]!.id;
  const t = [1, 2].reduce((next, plot) => neighborhoodAction(next, { type: 'construct', plot, model: 'shop' }), base), exit = streetExit(t, home);
  expect(nearestFreePlot(t, 0)).toBe(3);
  const x = streetArrival(t, 0) - exit.camera;
  expect(exit.must).toEqual([{ left: x - 42, right: x + 42 }]);
  expect(x - 42).toBeGreaterThanOrEqual(24); expect(x + 42).toBeLessThanOrEqual(1000 - 24);
});
it('ao reabrir o jogo na rua, a vista abre em quem está escolhido, em qualquer ponto dela', () => {
  const base = town(), at = (x: number) => ({ ...base, location: { kind: 'street' as const }, actors: base.actors.map(a => a.id === 'bia' ? { ...a, location: { kind: 'street' as const }, x, y: 520 } : a) });
  for (const x of [60, 300, 900, 1500, 2300]) {
    const opening = streetReopen(at(x), 'bia'), local = x - opening.camera, view = openingX(opening.spans, 504, 1000, opening.must ?? [], opening.people);
    expect(opening.camera).toBeGreaterThanOrEqual(0); expect(opening.camera).toBeLessThanOrEqual(660 + base.plots * 440 - 1000);
    expect(local - 42, String(x)).toBeGreaterThanOrEqual(view); expect(local + 42, String(x)).toBeLessThanOrEqual(view + 504);
  }
  // Inside a house, or with the chosen one elsewhere, nothing to look for.
  expect(streetReopen(base, 'bia')).toEqual({ camera: 0, spans: [], people: [] });
});
