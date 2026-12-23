import type Phaser from 'phaser';
import type { Phase } from '../domain/clock';
import type { Neighborhood } from '../domain/neighborhood-types';
import type { Point, World } from '../domain/types';
import { roomWidth } from '../domain/geometry';
import { floorCount } from '../domain/modules';
import { plotStart } from '../domain/neighborhood-geometry';
import { doorway } from '../domain/doorway';
import { facadeSvg } from './architecture-art';
import { glassRects, type Rect } from './glass-rects';
import { roomWindows } from './night-windows';
import { lampPosts } from './street-scenery';
import { roofTop, schoolBellPoint } from './panoramic-facade';

/** How a phase of the session's day looks (W3L-11): a tinted veil over the backdrop only (furniture and faces keep their colors), the
 *  moon and stars at night, and lit windows from dusk on. A lamp on keeps a room brighter. Never saved: the session starts in the morning. */
export interface Light { veil: number; color: number; stars: boolean; lit: boolean }
const tints: Record<Phase, [number, number]> = {
  manha: [0, 0x15206a], tarde: [0, 0x15206a], entardecer: [.24, 0x6e4a86], noite: [.5, 0x15206a], amanhecer: [.16, 0xe0907a],
};
export function lightOf(phase: Phase, lamp: boolean): Light {
  const [veil, color] = tints[phase];
  return { veil: lamp ? veil * .7 : veil, color, stars: phase === 'noite', lit: phase === 'entardecer' || phase === 'noite' };
}
/** What hides the sky at night: each building up to its roof, and the plaza's big tree. */
export function skyline(town: Neighborhood): Rect[] {
  return [{ x: -40, y: 50, width: 230, height: 400 }, ...town.buildings.map(b => ({ x: plotStart(b.plot) + 12, y: roofTop(floorCount(b.layout)) - 58, width: 416, height: 400 }))];
}
/** Fixed stars over `width` of sky (the same on every repaint), none of them over `blocks`. */
export function starsAt(width: number, blocks: Rect[] = []) {
  return Array.from({ length: Math.ceil(width / 55) }, (_, i) => ({ x: (i * 137.5 + 31) % width, y: 26 + (i * 53) % 200, r: 1.6 + (i % 3) * .7 }))
    .filter(s => !blocks.some(b => s.x > b.x - 4 && s.x < b.x + b.width + 4 && s.y > b.y - 4 && s.y < b.y + b.height));
}
/** A star's brightness this frame; with reduced motion they shine without blinking. */
export function twinkle(time: number, index: number, reduced: boolean) { return reduced ? 1 : .55 + .45 * Math.sin(time / 650 + index * 1.7); }

type Graphics = Phaser.GameObjects.Graphics;
const memo = new Map<string, Rect[]>();
const panes = (key: string, svg: () => string) => { if (!memo.has(key)) memo.set(key, glassRects(svg())); return memo.get(key)!; };
const warm = 0xffd98a;
/** The street lamps, and the lit windows (and, softer, the glass doors) of the buildings with a lamp on in any room. */
function litWindows(g: Graphics, town: Neighborhood) {
  lampPosts(town.plots).forEach(x => g.fillStyle(warm, .12).fillCircle(x, 341, 46).fillStyle(warm, .2).fillCircle(x, 341, 24).fillStyle(0xfff0bd).fillRect(x - 7, 333, 14, 16));
  town.buildings.filter(b => Object.values(b.layout.rooms).some(r => r.home.lamp)).forEach(b => {
    const floors = floorCount(b.layout), x = plotStart(b.plot);
    panes(`${b.model}-${floors}`, () => facadeSvg(b.model, floors)).forEach(r => r.y + r.height > doorway.facade.y + 100 ? g.fillStyle(warm, .5).fillRect(x + r.x, r.y, r.width, r.height) : litPane(g, x + r.x, r.y, r.width, r.height));
  });
}
/** A window lit from inside: a soft halo, the warm pane and its cross bars. */
function litPane(g: Graphics, x: number, y: number, w: number, h: number) {
  g.fillStyle(warm, .22).fillRoundedRect(x - 7, y - 7, w + 14, h + 14, 8).fillStyle(warm, .95).fillRect(x, y, w, h);
  g.lineStyle(2.5, 0xc7934a, .7).lineBetween(x + w / 2, y, x + w / 2, y + h).lineBetween(x, y + h / 2, x + w, y + h / 2);
}
/** In the morning the bell of every school on the street glows (W3L-27): a warm halo and a few short rays around it. */
export function schoolBells(town: Neighborhood | null, phase: Phase): { x: number; y: number }[] {
  return phase === 'manha' && town ? town.buildings.filter(b => b.model === 'school').map(b => { const at = schoolBellPoint(floorCount(b.layout)); return { x: plotStart(b.plot) + at.x, y: at.y }; }) : [];
}
function bellGlow(g: Graphics, at: { x: number; y: number }) {
  g.fillStyle(warm, .3).fillCircle(at.x, at.y, 30).fillStyle(warm, .45).fillCircle(at.x, at.y, 20);
  g.lineStyle(3, 0xf2b630, .9);
  for (const angle of [-2.6, -2.2, -.95, -.55]) g.lineBetween(at.x + Math.cos(angle) * 26, at.y + Math.sin(angle) * 26, at.x + Math.cos(angle) * 36, at.y + Math.sin(angle) * 36);
}
/** A crescent's outline: the disc of radius `r` without the bite a second disc takes from its upper right. */
export function crescent(x: number, y: number, r: number): Point[] {
  const bite = { x: x + r * .46, y: y - r * .3, r: r * .85 }, steps = 24, points: Point[] = [];
  const arc = (cx: number, cy: number, radius: number, from: number, to: number) => { for (let i = 0; i <= steps; i++) { const a = from + (to - from) * i / steps; points.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius }); } };
  // Where the two circles cross, seen from each centre.
  const d = Math.hypot(bite.x - x, bite.y - y), toward = Math.atan2(bite.y - y, bite.x - x);
  const outer = Math.acos((r * r + d * d - bite.r * bite.r) / (2 * r * d)), inner = Math.acos((bite.r * bite.r + d * d - r * r) / (2 * bite.r * d));
  arc(x, y, r, toward + outer, toward + 2 * Math.PI - outer);
  arc(bite.x, bite.y, bite.r, toward + Math.PI + inner, toward + Math.PI - inner);
  return points;
}
function moon(g: Graphics, x: number) {
  g.fillStyle(0xfff4cf, .16).fillCircle(x, 228, 42).fillStyle(0xfff4cf).fillPoints(crescent(x, 228, 26), true);
}
/** The night layer of the scene: painted with every repaint, cross-faded when the phase changes (120 ms with reduced motion). */
export function dayNight(scene: Phaser.Scene) {
  let phase: Phase = 'manha', layer: Phaser.GameObjects.Container | null = null, stars: Graphics | null = null, sky: ReturnType<typeof starsAt> = [];
  let world: World | null = null, town: Neighborhood | null = null;
  function mark(reduced: boolean) {
    if (!navigator.webdriver) return;
    const light = world ? lightOf(phase, world.streetWidth ? false : world.home.lamp) : lightOf(phase, true);
    scene.game.canvas.dataset.night = `${phase}:${light.veil.toFixed(2)}:${stars ? (reduced ? 'still' : 'twinkle') : 'none'}`;
  }
  /** What the street shows over its veil: lit windows and lamps, the school bell in the morning, the moon and the stars. */
  function streetLights(light: Light, width: number): Phaser.GameObjects.GameObject[] {
    const panes = scene.add.graphics(), bells = schoolBells(town, phase); if (light.lit && town) litWindows(panes, town);
    bells.forEach(at => bellGlow(panes, at)); markBell(bells.length > 0);
    if (!light.stars) return [panes];
    const glow = scene.add.graphics(); moon(glow, 560);
    sky = starsAt(width, town ? skyline(town) : []); stars = scene.add.graphics();
    return [stars, glow, panes];
  }
  /** The room's windows; the first time they are drawn they join the layer (still under its veil) as soon as they are ready. */
  function outside(state: World, light: Light): Phaser.GameObjects.Image | null {
    const kind = light.stars ? 'night' as const : 'dusk' as const, shown = phase;
    return roomWindows(scene, state, kind, () => { const late = phase === shown && world === state && layer?.active && roomWindows(scene, state, kind, () => {}); if (late) layer!.addAt(late, 0); });
  }
  function markBell(on: boolean) { if (navigator.webdriver) scene.game.canvas.dataset.bell = on ? 'on' : ''; }
  function build(state: World): Phaser.GameObjects.Container {
    const street = !!state.streetWidth, light = lightOf(phase, street ? false : state.home.lamp), width = state.streetWidth ?? roomWidth(state);
    stars = null; sky = [];
    const sight = light.lit && !street ? outside(state, light) : null;
    const veil = scene.add.graphics().fillStyle(light.color, light.veil).fillRect(-10000, -10000, width + 20000, 20600);
    if (!street) markBell(false);
    return scene.add.container(0, 0, [...sight ? [sight] : [], veil, ...street ? streetLights(light, width) : []]).setDepth(.5).setName('night');
  }
  return {
    paint(state: World, current: Neighborhood | null) {
      world = state; town = current; if (layer) scene.tweens.killTweensOf(layer);
      layer = build(state); mark(false);
    },
    set(next: Phase, reduced: boolean) {
      if (next === phase) return;
      phase = next; if (!world || !layer?.active) return;
      const old = layer; layer = build(world).setAlpha(0);
      scene.tweens.add({ targets: layer, alpha: 1, duration: reduced ? 120 : 1200 });
      scene.tweens.add({ targets: old, alpha: 0, duration: reduced ? 120 : 1200, onComplete: () => old.destroy() });
      mark(reduced);
    },
    frame(time: number, reduced: boolean) {
      if (!stars?.active) return;
      stars.clear(); sky.forEach((s, i) => stars!.fillStyle(0xfffbe8, twinkle(time, i, reduced)).fillCircle(s.x, s.y, s.r));
      mark(reduced);
    },
    phase: () => phase,
  };
}
