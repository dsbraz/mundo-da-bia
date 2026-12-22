import type Phaser from 'phaser';
import { basics, stockLimit } from '../domain/ingredients';
import type { Basic, Stock } from '../domain/ingredients';
import type { Neighborhood } from '../domain/neighborhood-types';
import { familyHome, stockOf } from '../domain/stock';
import { isMarket } from '../domain/market';
import type { Item, World } from '../domain/types';
import { itemKind } from '../domain/item-kind';
import { runOut } from '../domain/larder';
import { fixture, pieceBounds } from '../domain/layout';
import { fridgeFoodSize, fridgeShelf } from './targets';
import { drawShelfGoods } from './market-art';
import { drawFridgeDrawings } from './school-art';
import { drawBookcases } from './book-art';

/** Icon size in piece units: about 27 screen px at 1024 (W3L-23 art pass). */
export const fridgeIcon = 24;
const top = 98, middle = 132, low = 166, left = 24, right = 97, door = { x: 124, y: 120 };
/** Where each basic stands inside the open fridge (piece coordinates): one on each side of the snack and of the fish, a row of 4 on the
 *  shelf below, the oil on the door. */
const places: Record<Basic, { x: number; y: number }> = {
  pao: { x: left, y: top }, leite: { x: right, y: top }, queijo: { x: left, y: middle }, peixe: { x: right, y: middle },
  farinha: { x: left, y: low }, acucar: { x: 48, y: low }, batata: { x: 72, y: low }, ovo: { x: right, y: low },
  oleo: door,
};
export type FridgeSpot = { id: Basic; x: number; y: number; back: boolean };
/** The open fridge's pantry (W3L-23): one icon per unit, up to 4; the extra units stand just behind the front one, a little up and to
 *  the right (to the left in the last column, inside the fridge), so a shelf reads as a row and never as a tower. Empty draws nothing.
 *  Never a number. */
export function fridgeSpots(stock: Stock): FridgeSpot[] {
  return basics.flatMap(id => {
    const count = Math.min(stockLimit, stock[id] ?? 0), place = places[id], lean = place.x === right ? -3 : 3;
    return Array.from({ length: count }, (_, n) => {
      const depth = count - 1 - n;
      return { id, x: place.x + depth * lean, y: place.y - depth * 3, back: depth > 0 };
    });
  }).sort((a, b) => Number(b.back) - Number(a.back));
}
/** The fridge's own food (lot 6F): what ran out stays in its place as a silhouette (a touch on it shows the market); each snack left
 *  beyond the first stands just behind it, so the fridge shows how many are left without a number. Drawn beside `image`, never moved. */
export function fridgeFood(scene: Phaser.Scene, state: World, item: Item, image: Phaser.GameObjects.Image) {
  if (!state.larder) return;
  if (item.spot === 'fridge' && !item.holder && runOut(state, item)) { image.setTint(0x4f443d).setAlpha(.5); return; }
  const at = itemKind(item) === 'lanche' ? snackSpot(state, item, image) : null;
  for (let n = 0; at && n < Math.min(stockLimit, state.larder.lanche) - 1; n++) {
    const step = n + at.start;
    scene.add.image(at.x + 5 * step, at.y - 3 * step, image.texture.key).setDisplaySize(fridgeFoodSize, fridgeFoodSize).setTint(0xe2d6c4).setDepth(at.depth - step * .01);
  }
}
/** Where the snacks left stand: behind the one in the fridge, or, while one is in her hand, in the open fridge where it came from. */
function snackSpot(state: World, item: Item, image: Phaser.GameObjects.Image): { x: number; y: number; start: number; depth: number } | null {
  if (!item.holder) return item.spot === 'fridge' ? { x: image.x, y: image.y, start: 1, depth: image.depth } : null;
  const fridge = state.home.fridge ? fixture(state, 'fridge') : undefined;
  // Just in front of the fridge, as its own objects are (`objectDepth`).
  return fridge?.room === state.room ? { ...fridgeShelf(fridge, 'lanche'), start: 0, depth: fridge.y + pieceBounds.fridge.height - 18 } : null;
}
/** The room's open fridges draw the house's pantry. */
function drawFridgeStock(scene: Phaser.Scene, state: World, pieces: Map<number, Phaser.GameObjects.Container>, stock: Stock) {
  if (!state.home.fridge || !scene.textures.exists('ing-pao')) return;
  state.layout.pieces.filter(p => p.room === state.room && p.kind === 'fridge').forEach(piece => {
    const container = pieces.get(piece.id), width = pieceBounds.fridge.width;
    fridgeSpots(stock).forEach(spot => {
      const image = scene.add.image(piece.flipped ? width - spot.x : spot.x, spot.y, `ing-${spot.id}`).setDisplaySize(fridgeIcon, fridgeIcon);
      container?.add(spot.back ? image.setTint(0xe2d6c4) : image);
    });
  });
}
/** The pantry an open fridge shows (decision #11): the family home's, the only one; the market's fridge keeps the market's. */
function shownPantry(town: Neighborhood | null): Stock {
  const where = town?.location, house = where?.kind === 'interior' ? town!.buildings.find(b => b.id === where.building) : undefined;
  if (!house || where?.kind !== 'interior') return {};
  return stockOf(isMarket(house.layout, where.room) ? house : familyHome(town!));
}
/** What the room shows of the market (§3.4): the shelves' goods, and in an open fridge the house's pantry; the school's drawings
 *  on the fridge door (W3L-26); and the books each bookcase has left (lot 8C). */
export function drawPantries(scene: Phaser.Scene, state: World, pieces: Map<number, Phaser.GameObjects.Container>, town: Neighborhood | null) {
  drawShelfGoods(scene, state, pieces, town?.progress.shelves ?? []);
  drawFridgeStock(scene, state, pieces, shownPantry(town));
  drawFridgeDrawings(scene, state, pieces, town?.progress.drawings ?? []);
  drawBookcases(scene, state, pieces, town);
}
