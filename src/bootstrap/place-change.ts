import type { ActorId, Point, RoomId, World } from '../domain/types';
import type { Location, Neighborhood } from '../domain/neighborhood-types';
import { doorTo } from '../presentation/neighborhood-doors';
import { placeTransition, type PlaceStep } from '../presentation/place-transition';
import { worldToScreen } from '../presentation/viewport';

interface PlaceDeps { root: HTMLElement; town: () => Neighborhood; state: () => World; selected: () => ActorId;
  /** Runs `then` once the latest repaint is really drawn (a place's art loads on its first visit). */
  drawn: (then: () => void) => void }
/** W3L-04: every place change (door, map, Ir, swipe) is painted under a cover. Callers say what the next change looks like with
 *  `next` (a door and its screen point, a swipe); anything else fades. */
export function placeChange(deps: PlaceDeps) {
  const canvas = () => deps.root.querySelector('canvas');
  const places = placeTransition(deps.root.querySelector<HTMLElement>('#world')!, canvas);
  const key = () => `${JSON.stringify(deps.town().location)}|${deps.state().room}`;
  let shown = '', step: PlaceStep = { kind: 'fade' }, after: (() => void)[] = [];
  const flush = () => { const due = after; after = []; due.forEach(then => then()); };
  /** Where the selected character stands in the new place: the opening iris starts there (the arrival door). */
  function arrival(): Point | undefined {
    const state = deps.state(), actor = state.actors.find(a => a.id === deps.selected() && a.room === state.room), c = canvas();
    return actor && c ? worldToScreen(c, { x: actor.x, y: actor.y - 90 }) : undefined;
  }
  return {
    next(value: PlaceStep) { step = value; },
    /** The screen point of a scene point (for a door). */
    screen(point: Point) { const c = canvas(); return c ? worldToScreen(c, point) : point; },
    /** Repaints now, or under the cover when the place changed; while the cover closes, the paint under it shows the latest state.
     *  `then` runs right after that paint (whoever came through the door walks out of it in the new place); `controls` updates the
     *  buttons and trays at once while the cover is closing, so a tap on them never reads a stale mode. */
    refresh(repaint: () => void, then?: () => void, controls?: () => void) {
      if (then) after.push(then);
      if (places.busy()) { controls?.(); return; }
      const now = key(), changed = shown !== '' && now !== shown && canvas()?.dataset.ready === 'true';
      shown = now;
      const current = step; step = { kind: 'fade' };
      if (changed) places.run(current, done => { repaint(); deps.drawn(() => { flush(); done(); }); }, arrival); else { repaint(); if (after.length) deps.drawn(flush); }
    },
  };
}
/** How going through the way to `to` looks: across a floor edge (lot 8A) the view slides to that side room as a swipe does; through a
 *  door or the stairs the iris closes on `at` (screen point). */
export function throughStep(town: Neighborhood, to: Location, at: Point, slide: (room: RoomId, from: number, ms: number) => void): PlaceStep {
  const edge = doorTo(town, to);
  if (edge?.kind !== 'edge' || to.kind !== 'interior') return { kind: 'door', at };
  const from = edge.box.x > 0 ? -.001 : .001;
  return { kind: 'swipe', during: ms => slide(to.room, from, ms) };
}
