import { pieceBounds } from '../domain/layout';
import { parseSeat, seatPiece } from '../domain/seats';
import { posed } from './posture';
import type { Posed } from './posture';
import type { Actor, Piece, PieceKind, Point, World } from '../domain/types';
import { floorTop } from './floor-band';
const scales: Record<PieceKind, readonly [number, number]> = {
  sofa: [.94, .82], armchair: [.9, .84], bed: [.92, .8], 'cat-bed': [.78, .8],
  wardrobe: [.94, .84], fridge: [.96, .92], lamp: [.85, .84], 'reading-lamp': [.88, .92],
  table: [.96, .82], 'side-table': [.9, .88], counter: [.98, .9], desk: [.96, .9],
  sink: [.96, .9], washer: [.94, .9], stove: [.96, .92], bath: [.94, .86],
  dresser: [.92, .8], shelf: [.92, .96], bookcase: [.96, .96], 'kitchen-cart': [.94, .88],
  'picnic-table': [.96, .88], piano: [.96, .9], tv: [.94, .9], aquarium: [.94, .9],
  stage: [.94, .9], planter: [.94, .9], plant: [1, 1], picture: [1, 1], rug: [1, 1],
  cushion: [.9, .9], neon: [1, 1], speaker: [.92, .94], mirror: [.94, .96], chair: [1, 1],
  'market-shelf': [1, 1], checkout: [1, 1], board: [1, 1], 'school-desk': [1, 1], toilet: [1, 1],
};
/** Whether a piece is drawn mirrored: the neon carries letters, so it reads the same whatever the save says. */
export const mirrored = (piece: Piece) => piece.flipped && piece.kind !== 'neon';
export function visualPiecePoint(piece: Piece, point: Point): Point {
  const box = pieceBounds[piece.kind], [x, y] = scales[piece.kind];
  const cx = piece.x + box.width / 2, cy = piece.y + box.height;
  return { x: cx + (point.x - cx) * x, y: cy + (point.y - cy) * y };
}
/** The piece as drawn (its furniture scale applied). */
export function drawnBox(piece: Piece): { x: number; y: number; width: number; height: number } {
  const box = pieceBounds[piece.kind], a = visualPiecePoint(piece, { x: piece.x, y: piece.y }), b = visualPiecePoint(piece, { x: piece.x + box.width, y: piece.y + box.height });
  return { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y };
}
export function logicalPiecePoint(piece: Piece, point: Point): Point {
  const box = pieceBounds[piece.kind], [x, y] = scales[piece.kind];
  const cx = piece.x + box.width / 2, cy = piece.y + box.height;
  return { x: cx + (point.x - cx) / x, y: cy + (point.y - cy) / y };
}
export function furnitureTransform(kind: PieceKind) {
  const box = pieceBounds[kind], [x, y] = scales[kind];
  return `translate(${(box.x + box.width / 2) * (1 - x)} ${(box.y + box.height) * (1 - y)}) scale(${x} ${y})`;
}
/** Where a seat's body is drawn, from the seat itself (scene units, mirrored with the piece). The seat's own place stays as saved: a save
 *  is only read when whoever sits stands exactly on it. Lying, the head goes up to the pillow; at the desk she leaves the laptop's screen
 *  free; the four at a picnic table spread along the bench. */
function seatShift(piece: Piece, seat: string): Point {
  if (piece.kind === 'bed') return { x: 0, y: -58 };
  if (piece.kind === 'desk') return { x: -46, y: 0 };
  return piece.kind === 'picnic-table' ? { x: (parseSeat(seat)!.slot - 1.5) * 12.5, y: 0 } : { x: 0, y: 0 };
}
/** Where a character is drawn: on its seat's drawn piece (lying on a bed), or with the feet on the painted floor. */
export function supportedActor(world: World, actor: Actor): Posed {
  const piece = actor.seat ? seatPiece(world, actor.seat, actor.room) : undefined;
  if (!piece) return { ...actor, y: Math.max(floorTop(world), actor.y) };
  const at = visualPiecePoint(piece, actor), shift = seatShift(piece, actor.seat!);
  return { ...posed(world, actor), x: at.x + (piece.flipped ? -shift.x : shift.x), y: at.y + shift.y };
}
