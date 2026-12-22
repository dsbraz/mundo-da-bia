import { expect, it } from 'vitest';
import { benchWay } from './bench-way';
import { construct } from './buildings';
import { migrateNeighborhood } from './neighborhood';
import { initialAlbum } from './houses';
import { initialWorld } from './world';
import type { Neighborhood } from './neighborhood-types';
import type { Piece, PieceKind, RoomId } from './types';

const piece = (id: number, kind: PieceKind, room: RoomId = 'sala'): Piece => ({ id, kind, room, x: 300, y: 250, color: 'original', flipped: false });
/** The first house with only `pieces`, a school beside it, and the view in `room` of building `at` (or on the street). */
function town(pieces: Piece[], at: { building: number; room: RoomId } | 'street' = { building: 1, room: 'sala' }): Neighborhood {
  const base = construct(migrateNeighborhood(initialAlbum(initialWorld())), 1, 'school');
  const buildings = base.buildings.map(b => b.id === 1 ? { ...b, layout: { ...b.layout, pieces } } : { ...b, layout: { ...b.layout, pieces: [] } });
  return { ...base, buildings, location: at === 'street' ? { kind: 'street' } : { kind: 'interior', ...at } };
}
it('com o fogão neste cômodo, é até ele que se anda', () => {
  expect(benchWay(town([piece(8, 'sofa'), piece(9, 'stove')]), 'forno')).toEqual({ kind: 'here', piece: 9 });
  expect(benchWay(town([piece(9, 'stove'), piece(10, 'kitchen-cart')]), 'tabua')).toEqual({ kind: 'here', piece: 10 });
});
it('em outro cômodo desta casa, ou em lugar nenhum, o balão mostra o que falta', () => {
  expect(benchWay(town([piece(9, 'stove', 'quarto')]), 'panela')).toEqual({ kind: 'lack', want: 'stove' });
  expect(benchWay(town([piece(9, 'stove')]), 'liquidificador')).toEqual({ kind: 'lack', want: 'counter' });
  expect(benchWay(town([], 'street'), 'forno')).toEqual({ kind: 'lack', want: 'stove' });
});
it('fora de casa, o Mapa marca a casa que tem o fogão', () => {
  const school = migrateNeighborhood(initialAlbum(initialWorld())).nextBuilding;
  expect(benchWay(town([piece(9, 'stove')], 'street'), 'forno')).toEqual({ kind: 'home', building: 1 });
  expect(benchWay(town([piece(9, 'stove', 'quarto')], { building: school, room: 'sala' }), 'forno')).toEqual({ kind: 'home', building: 1 });
});
