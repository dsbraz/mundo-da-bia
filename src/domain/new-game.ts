import { construct } from './buildings';
import type { Neighborhood } from './neighborhood-types';
import type { Piece, PieceKind } from './types';

/** The living room of a new game: the stove stands beside the fridge, and the stage, with Rui by its microphone, moves to its right. */
const stoveX = 770, stageX = 884, singerX = 910;
/** A new game's town: the first house can cook, and the school and the market already stand on the street, so the first morning leads
 *  somewhere; the plot beside the house stays free, so whoever steps out still sees its sign. Only for a game without any save: an older street stays as the child built it. */
export function furnishedStreet(town: Neighborhood): Neighborhood {
  const kitchen = { ...town, buildings: town.buildings.map((b, index) => index ? b : { ...b, layout: withStove(b.layout) }),
    actors: town.actors.map(a => a.id === 'rui' ? { ...a, x: singerX } : a) };
  const school = construct(kitchen, 2, 'school');
  const named = { ...school, buildings: school.buildings.map(b => b.model === 'school' ? { ...b, name: 'Escola' } : b) };
  return construct(named, 3, 'shop', 'market');
}
function withStove(layout: Neighborhood['buildings'][number]['layout']) {
  const at = (kind: PieceKind, x: number) => (p: Piece) => p.kind === kind ? { ...p, x } : p;
  const stove: Piece = { id: layout.nextId, kind: 'stove', room: 'sala', x: stoveX, y: 250, color: 'original', flipped: false };
  return { ...layout, nextId: layout.nextId + 1, pieces: [...layout.pieces.map(at('stage', stageX)), stove] };
}
