import { lying, posed } from './posture';
import { supportedActor, visualPiecePoint } from './furniture-scale';
import { handAnchor, posePoint, contextScale, visualContext, stature, lyingShift } from './pose';
import type { VisualContext } from './pose';
import { fixture, fromPiece } from '../domain/layout';
import { availableSpot, spotKind } from '../domain/furniture';
import { lookIds } from '../domain/types';
import type { Actor, Item, ItemId, ItemKind, LookId, Piece, Point, World } from '../domain/types';
import { floorTop } from './floor-band';
import { ballSize } from './ball-motion';
import { itemKind } from '../domain/item-kind';
export type VisibleWorld = World & {
  visibleItems?: ReadonlyMap<ItemId, Point>; visibleDepth?: ReadonlyMap<string, number>;
  occludingDepth?: (point: Point) => number; itemDepth?: ReadonlyMap<ItemId, number>;
  actorHit?: (actor: Actor, point: Point) => boolean;
  /** How far around a character's body (scene units) a finger still takes it: 28 screen pixels, so a child's finger never misses. */
  grabSlack?: number;
  /** Who wins a near miss shared with others: the one being played with. */
  grabFirst?: Actor['id'];
};
export type DragToken = { kind: 'item'; id: ItemId } | { kind: 'look'; id: LookId };
export type DragPreview = DragToken & { point: Point };
// The physical wardrobe has twenty hangers; the Looks tray contains the full catalog.
export const wardrobeSlots = lookIds.slice(0, 20).map((id, index) => ({ id, x: 335 + index % 4 * 46, y: 180 + Math.floor(index / 4) * 34 }));
export function slotsFor(state: World) {
  const wardrobe = fixture(state, 'wardrobe');
  return wardrobe?.room === state.room ? wardrobeSlots.map(slot => ({ ...slot, ...visualPiecePoint(wardrobe, fromPiece(wardrobe, slot)) })) : [];
}
export function actorAt(state: VisibleWorld, p: Point) {
  return [...state.actors].sort((a, b) => (state.visibleDepth?.get(a.id) ?? a.y) - (state.visibleDepth?.get(b.id) ?? b.y)).reverse().find(a => a.room === state.room
    && (state.visibleDepth?.get(a.id) ?? a.y) >= (state.occludingDepth?.(p) ?? 0)
    && (state.actorHit ? state.actorHit(a, p) : actorContains(posed(state, a), p, visualContext(state))));
}
/** Who a touch at `p` takes: the drawn pixel first, then, among bodies whose capsule (the body widened by `grabSlack`) holds the
 *  point, the selected one or else the nearest, in front of furniture. */
export function grabActor(state: VisibleWorld, p: Point) {
  const exact = actorAt(state, p); if (exact || !state.grabSlack) return exact;
  const context = visualContext(state), slack = state.grabSlack;
  const near = state.actors.filter(a => a.room === state.room && actorContains(posed(state, a), p, context, slack));
  return near.find(a => a.id === state.grabFirst) ?? near.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
}
/** How big the snack and the fish are drawn on the open fridge's shelves, beside the pantry. */
export const fridgeFoodSize = 30;
/** Where the fridge's own food is drawn: the snack on the first shelf, the fish on the second, whatever point an older save kept. */
export const fridgeShelf = (fridge: Piece, kind: ItemKind): Point => visualPiecePoint(fridge, fromPiece(fridge, { x: 680, y: kind === 'lanche' ? 289 : 323 }));
export function itemPoint(state: VisibleWorld, item: Item): Point | null {
  const visible = state.visibleItems?.get(item.id); if (visible) return visible;
  const holder = state.actors.find(a => a.id === item.holder);
  if (holder) return holder.room === state.room ? handPoint(state.visibleItems ? posed(state, holder) : supportedActor(state, holder), visualContext(state)) : null;
  if (item.room !== state.room || !availableSpot(state, item.spot)) return null;
  const point = { x: item.x, y: restingY(state, item) - 28 * contextScale(visualContext(state)) };
  return onSupport(state, item, point);
}
/** `point` on the piece the item rests on (the fridge keeps its own food on its shelves), or as it is on the floor. */
function onSupport(state: World, item: Item, point: Point): Point {
  const support = item.spot !== 'floor' && fixture(state, spotKind(item.spot));
  if (!support) return point;
  return item.spot === 'fridge' ? fridgeShelf(support, itemKind(item)) : visualPiecePoint(support, point);
}
/** Floor objects saved outside the floor band are drawn resting on it; the save keeps its value. */
function restingY(state: World, item: Item) { return item.spot === 'floor' && !state.streetWidth ? Math.max(floorTop(state), Math.min(540, item.y)) : item.y; }
export function sourceAt(state: VisibleWorld, p: Point, wardrobe: boolean): DragToken | undefined {
  const foreground = foregroundDepth(state, p);
  const item = [...state.items].reverse().sort((a, b) => (state.itemDepth?.get(b.id) ?? b.y) - (state.itemDepth?.get(a.id) ?? a.y)).find(i => {
    const position = itemPoint(state, i);
    return position && (state.itemDepth?.get(i.id) ?? Infinity) >= foreground && Math.abs(position.x - p.x) <= ballSize(itemKind(i), visualContext(state)) / 2 && Math.abs(position.y - p.y) <= ballSize(itemKind(i), visualContext(state)) / 2;
  });
  if (item) return { kind: 'item', id: item.id };
  if (actorAt(state, p)) return undefined;
  if (wardrobe) {
    const look = slotsFor(state).find(slot => Math.abs(slot.x - p.x) < 14 && Math.abs(slot.y - p.y) < 14);
    if (look) return { kind: 'look', id: look.id };
  }
  return undefined;
}

function actorContains(actor: Actor, point: Point, context: VisualContext, slack = 0): boolean {
  const scale = contextScale(context), m = slack / scale;
  const p = { x: actor.x + (point.x - actor.x) / scale, y: actor.y + (point.y - actor.y) / scale };
  const x = actor.x + lyingShift(actor);
  if (lying(actor)) return p.x >= x - 185 * stature(actor) - m && p.x <= x + 20 + m && Math.abs(p.y - actor.y) < 45 + m;
  return Math.abs(actor.x - p.x) < 43 + m && p.y <= actor.y + 20 + m && p.y >= actor.y - (actor.kind === 'cat' ? 100 : 175 * stature(actor)) - m;
}

export function handPoint(actor: Actor, context: VisualContext = 'interior'): Point {
  return posePoint(actor, handAnchor(actor), context);
}

export function previewPoint(state: World, drag: DragPreview): Point {
  const target = actorAt(state, drag.point);
  return target && drag.kind === 'item' ? handPoint(target, visualContext(state)) : drag.point;
}

function foregroundDepth(state: VisibleWorld, point: Point) {
  return Math.max(state.occludingDepth?.(point) ?? 0, state.visibleDepth?.get(actorAt(state, point)?.id ?? '') ?? 0);
}
