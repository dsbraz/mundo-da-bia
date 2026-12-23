import { contactShadow } from './contact-shadow';
import { seatPiece, sitsOn } from '../domain/seats';
import { rasterScale } from './rendering';
import type Phaser from 'phaser';
import { fixture, pieceBounds } from '../domain/layout';
import type { Actor, Piece, World } from '../domain/types';
import { fridgeFoodSize, itemPoint, slotsFor } from './targets';
import { ballSize } from './ball-motion';
import { visualContext } from './pose';
import { deskKinds } from '../domain/school';
import { itemKind } from '../domain/item-kind';
import { drawnBox, mirrored } from './furniture-scale';
import { floorTop } from './floor-band';
import { drawnUse, drawUse } from './use-effects';
import { itemTexture } from './art-sheet';
import { fridgeFood } from './fridge-stock';
import { bookTexture, readingCue } from './book-art';
import { reading, readers } from '../domain/library';
export function orderedPieces(state: World) {
  return state.layout.pieces.filter(p => p.room === state.room).sort((a, b) => pieceDepth(a) - pieceDepth(b));
}
export function pieceDepth(piece: Piece) {
  if (piece.kind === 'rug') return 1;
  if (['picture', 'neon', 'board'].includes(piece.kind)) return 2;
  return piece.y + pieceBounds[piece.kind].height - 20;
}
export function drawPieces(scene: Phaser.Scene, state: World, wardrobe: boolean, selected: number | null) {
  const pieces = new Map<number, Phaser.GameObjects.Container>();
  orderedPieces(state).forEach(piece => {
    const container = drawPiece(scene, piece, state, wardrobe); pieces.set(piece.id, container);
    seatFront(scene, piece, state);
    if (selected === piece.id) {
      const box = drawnBox(piece);
      container.add(scene.add.rectangle(box.x - piece.x + box.width / 2, box.y - piece.y + box.height / 2, box.width + 6, box.height + 6)
        .setStrokeStyle(2, 0x477e86).setFillStyle(0xffffff, 0.06));
    }
  });
  if (wardrobe) slotsFor(state).forEach(slot => scene.add.image(slot.x, slot.y, `look-${slot.id}`).setDisplaySize(27, 27).setDepth(pieceDepth(fixture(state, 'wardrobe')!) + 2));
  return pieces;
}
export function drawPiece(scene: Phaser.Scene, piece: Piece, state: World, wardrobe: boolean) {
  const container = scene.add.container(piece.x, piece.y).setDepth(pieceDepth(piece));
  const parts = partsFor(piece, state, wardrobe);
  const box = pieceBounds[piece.kind];
  if (!['rug', 'picture', 'neon', 'cushion', 'board'].includes(piece.kind)) container.add(contactShadow(scene, box.width / 2, box.height - 3, box.width * .76, 8, 0x625642));
  parts.forEach(part => container.add(scene.add.image(box.width / 2, box.height / 2, `piece-${part}-${piece.color}`).setFlipX(mirrored(piece)).setDisplaySize(box.width, box.height)));
  // A piece that is on shows its drawn effect, never text (W3L-09). The bench pieces show steam only while cooking (kitchen-art) and the
  // mirror answers with the reflection (W3L-08): for them an old saved `active` draws nothing.
  if (piece.active && drawnUse(piece.kind)) container.add(drawUse(scene, piece));
  return container;
}
function partsFor(piece: Piece, state: World, wardrobe: boolean): string[] {
  const parts = [piece.kind as string];
  if (piece.kind === 'wardrobe') parts.push(wardrobe ? 'wardrobe-open' : 'wardrobe-closed', state.home.drawer ? 'drawer-open' : 'drawer-closed');
  if (piece.kind === 'fridge') parts.push(state.home.fridge ? 'fridge-open' : 'fridge-closed');
  if (piece.kind === 'lamp') parts.push(state.home.lamp ? 'lamp-on' : 'lamp-off');
  if (piece.active && ['piano', 'tv', 'aquarium', 'reading-lamp'].includes(piece.kind)) parts.push(`${piece.kind}-on`);
  return parts;
}
export function pickPiece(scene: Phaser.Scene, state: World, point: { x: number; y: number }): Piece | undefined {
  return orderedPieces(state).reverse().find(piece => {
    const box = pieceBounds[piece.kind];
    const dx = Math.floor(point.x - piece.x); const dy = Math.floor(point.y - piece.y);
    if (dx < 0 || dy < 0 || dx >= box.width || dy >= box.height) return false;
    const x = mirrored(piece) ? box.width - 1 - dx : dx;
    const keys = [`piece-${piece.kind}-${piece.color}`];
    if (piece.kind === 'lamp') keys.push(`piece-lamp-on-${piece.color}`);
    return keys.some(key => (scene.textures.getPixelAlpha(x * rasterScale, dy * rasterScale, key) ?? 0) > (piece.kind === 'lamp' ? 64 : 16));
  });
}

export function actorDepth(state: World, actor: Actor) {
  const support = actor.seat ? seatPiece(state, actor.seat, actor.room) : undefined;
  if (!support) return Math.max(floorTop(state), actor.y);
  return pieceDepth(support) + (deskKinds.includes(support.kind) ? -1 : 1);
}
/** Whoever the finger carries, and what they hold, goes before every piece and everyone (whose depths stay under 700), under the dark of a room with its lamp off (900). */
export const carriedDepth = 800;

export function objectDepth(state: World, item: import('../domain/types').Item) {
  const holder = state.actors.find(a => a.id === item.holder);
  if (holder) return actorDepth(state, holder) + 2;
  const support = item.spot === 'floor' ? undefined : fixture(state, item.spot === 'drawer' ? 'wardrobe' : item.spot);
  return support ? pieceDepth(support) + 2 : item.y + 1;
}

/** The cats' bed has a rim before whoever lies in it: its lowest rows are drawn again over them. */
function seatFront(scene: Phaser.Scene, piece: Piece, state: World) {
  if (piece.kind !== 'cat-bed' || !state.actors.some(a => sitsOn(a, piece))) return;
  const box = pieceBounds[piece.kind], top = Math.round(box.height * .82);
  scene.add.image(piece.x + box.width / 2, piece.y + box.height / 2, `piece-${piece.kind}-${piece.color}`)
    .setDisplaySize(box.width, box.height).setFlipX(piece.flipped).setCrop(0, top * rasterScale, box.width * rasterScale, (box.height - top) * rasterScale).setDepth(pieceDepth(piece) + 2);
}
/** The loose and held objects of this room, named by id, each at its drawn depth; a book read sitting is drawn open (lot 8C). */
export function drawObjects(scene: Phaser.Scene, state: World) {
  if (navigator.webdriver) scene.game.canvas.dataset.reading = readers(state).join(' ');
  return state.items.flatMap(item => {
    const point = itemPoint(state, item); if (!point) return [];
    const depth = objectDepth(state, item), holder = state.actors.find(a => a.id === item.holder), open = !!holder && reading(state, holder);
    const size = item.spot === 'fridge' && !holder ? fridgeFoodSize : ballSize(itemKind(item), visualContext(state)) * (open ? openBook : 1);
    const image = scene.add.image(point.x, point.y, open ? bookTexture(item, true) : itemTexture(item)).setDisplaySize(size, size).setName(item.id).setDepth(depth);
    if (open) readingCue(scene, image.setData('open', { key: image.texture.key, size, closed: itemTexture(item), closedSize: size / openBook }));
    fridgeFood(scene, state, item, image);
    return [image];
  });
}
/** An open book reads bigger than a closed one in the hand. */
const openBook = 1.35;
