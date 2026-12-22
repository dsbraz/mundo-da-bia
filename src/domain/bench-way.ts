import { benchUtensils, utensilPiece } from './recipes';
import { familyHome } from './stock';
import type { Utensil } from './ingredients';
import type { Building, Neighborhood } from './neighborhood-types';

/** Where a recipe touched in the book is made: a bench of this room, the family home seen from elsewhere, or the piece that is missing
 *  here (in another room of this building, or nowhere). */
export type BenchWay = { kind: 'here'; piece: number } | { kind: 'home'; building: number } | { kind: 'lack'; want: 'stove' | 'counter' };
const benches = (building: Building | undefined, utensil: Utensil) =>
  building?.layout.pieces.filter(p => benchUtensils[p.kind as keyof typeof benchUtensils]?.includes(utensil)) ?? [];
export function benchWay(town: Neighborhood, utensil: Utensil): BenchWay {
  const where = town.location, home = familyHome(town);
  const here = where.kind === 'interior' ? benches(town.buildings.find(b => b.id === where.building), utensil) : [];
  const near = where.kind === 'interior' ? here.find(p => p.room === where.room) : undefined;
  if (near) return { kind: 'here', piece: near.id };
  return !here.length && benches(home, utensil).length ? { kind: 'home', building: home.id } : { kind: 'lack', want: utensilPiece(utensil) };
}
