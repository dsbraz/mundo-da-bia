import type Phaser from 'phaser';
import type { RoomTemplate, World } from '../domain/types';
import { roomWidth } from '../domain/geometry';
import { architectureKey, roomArchitecture, svgUrl } from './architecture-art';
import { glassRects, type Rect } from './glass-rects';
import { rasterScale } from './rendering';

/** A room's windows after sunset: the same wall art with another sky behind the glass, so curtains, cross bars and shelves stay in
 *  front of it. Only the box around the windows is kept, and only the room shown draws it. */
export type WindowLight = 'dusk' | 'night';
const stars = [[24, 28, 2.8], [96, 54, 2], [150, 17, 2.4], [212, 70, 3], [283, 33, 2.2], [58, 112, 2.2], [131, 131, 3.2], [246, 148, 2], [301, 120, 2.8], [38, 196, 3], [178, 208, 2.2], [269, 228, 3]];
const skies: Record<WindowLight, string> = {
  dusk: '<linearGradient id="glass" x2="0" y2="1"><stop stop-color="#c9a0c4"/><stop offset=".55" stop-color="#f2a58c"/><stop offset="1" stop-color="#ffd09a"/></linearGradient>',
  night: `<pattern id="glass" width="330" height="260" patternUnits="userSpaceOnUse"><rect width="330" height="260" fill="#44549a"/>${stars.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffdf0"/>`).join('')}</pattern>`,
};
const margin = 12;
export function windowArt(template: RoomTemplate, stairs: boolean, light: WindowLight): { svg: string; box: Rect } | null {
  const svg = roomArchitecture(template, stairs), panes = glassRects(svg, stairs); if (!panes.length) return null;
  const x = Math.max(0, Math.floor(Math.min(...panes.map(p => p.x))) - margin), y = Math.max(0, Math.floor(Math.min(...panes.map(p => p.y))) - margin);
  const width = Math.ceil(Math.min(1000, Math.max(...panes.map(p => p.x + p.width)) + margin)) - x, height = Math.ceil(Math.max(...panes.map(p => p.y + p.height)) + margin) - y;
  return { box: { x, y, width, height }, svg: svg.replace(/<linearGradient id="glass".*?<\/linearGradient>/, skies[light])
    .replace('width="1000" height="600" viewBox="0 0 1000 600"', `width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}"`) };
}
const drawing = new Map<string, Promise<void>>();
/** Draws the picture on its own, outside the scene's loader: the evening may come at any moment and must not hold (or lose) a repaint. */
function draw(scene: Phaser.Scene, key: string, art: { svg: string; box: Rect }): Promise<void> {
  const under = drawing.get(key) ?? rasterize(scene, key, art).finally(() => drawing.delete(key));
  drawing.set(key, under); return under;
}
async function rasterize(scene: Phaser.Scene, key: string, { svg, box }: { svg: string; box: Rect }) {
  const image = new Image(); image.src = svgUrl(svg); await image.decode();
  const canvas = scene.textures.createCanvas(key, box.width * rasterScale, box.height * rasterScale); if (!canvas) return;
  canvas.context.drawImage(image, 0, 0, canvas.width, canvas.height); canvas.refresh();
}
/** The room's windows under `light`, to go over its wall and under the night's veil; null when the room has none, or while they are
 *  drawn for the first time (`then` runs once they are ready). */
export function roomWindows(scene: Phaser.Scene, state: World, light: WindowLight, then: () => void): Phaser.GameObjects.Image | null {
  const { key, stairs } = architectureKey(state), texture = `${key}-${light}`, art = windowArt(state.layout.rooms[state.room]!.template, stairs, light);
  if (!art) return null;
  if (!scene.textures.exists(texture)) { void draw(scene, texture, art).then(then); return null; }
  const { box } = art, scale = roomWidth(state) / 1000;
  return scene.add.image(box.x * scale, box.y, texture).setOrigin(0).setDisplaySize(box.width * scale, box.height);
}
