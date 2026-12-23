import type Phaser from 'phaser';
import { streetWidth } from '../domain/neighborhood-geometry';
import { scenery, sceneryKey, streetTrees } from './street-scenery';
/** Living street sky, drawn only: clouds drifting, tree crowns swaying and a bird now and then. Everything is a pure function of time,
 *  so repaints do not jump, and all of it stands still with reduced motion. */
const period = 480, drift = .006, sway = 1.5 * Math.PI / 180, flight = 6000;
export const birdPeriod = 14000;
export function cloudShift(time: number, reduced: boolean) { return reduced ? 0 : (time * drift) % period; }
export function crownSway(time: number, tree: number, reduced: boolean) { return reduced ? 0 : sway * Math.sin(time / 1700 + tree * 1.3); }
export interface View { x: number; y: number; width: number }
/** The world rectangle the canvas shows, as the viewport writes it on the canvas. */
export function shownView(data: DOMStringMap): View {
  return { x: Number(data.viewX ?? 0) + Number(data.cameraX ?? 0), y: Number(data.viewY ?? 0), width: Number(data.viewWidth ?? 1000) };
}
/** The bird crosses the visible view near its top in the last 6 s of every 14 s; `flap` swings its wings. */
export function birdAt(time: number, view: View, reduced: boolean) {
  const into = time % birdPeriod - (birdPeriod - flight);
  if (reduced || into < 0) return null;
  const u = into / flight;
  return { x: view.x - 40 + (view.width + 80) * u, y: view.y + 48 + 12 * Math.sin(u * Math.PI * 6), flap: Math.sin(time / 90) || 1 };
}

type Graphics = Phaser.GameObjects.Graphics;
type Image = Phaser.GameObjects.Image;
interface Sky { clouds: Phaser.GameObjects.Container; crowns: Image[]; bird: Graphics }
/** Clouds, bird and tree crowns of the street backdrop as their own layers; returns what the frame animator moves. */
export function drawSky(scene: Phaser.Scene, plots: number): Sky {
  const clouds = scene.add.container(0, 0).setName('sky-clouds');
  for (let x = -720, n = 0; x < streetWidth(plots) + period; x += period, n++) clouds.add([scenery(scene, 'cloud', x + 50), scenery(scene, 'cloud', x + 290).setAlpha(.6).setScale(.3).setY(178)]);
  // Behind everything else on the street: buildings and trees hide the bird.
  const bird = scene.add.graphics().setName('bird');
  const crowns = streetTrees(plots).map(x => {
    scene.add.image(x, 452, sceneryKey('trunk')).setOrigin(.5, 1).setDisplaySize(24, 90);
    return scene.add.image(x, 385, sceneryKey('crown')).setOrigin(.5, 1).setDisplaySize(58, 100);
  });
  return { clouds, crowns, bird };
}
export function skyAnimator(scene: Phaser.Scene, sky: Sky) {
  const { bird } = sky;
  return (time: number, reduced: boolean) => {
    if (!sky.clouds.active) return;
    const view = shownView(scene.game.canvas.dataset);
    const shift = cloudShift(time, reduced), at = birdAt(time, view, reduced);
    sky.clouds.x = shift;
    sky.crowns.forEach((crown, i) => crown.setRotation(crownSway(time, i, reduced)));
    bird.clear();
    if (at) bird.lineStyle(2.5, 0x6d7a80).beginPath().moveTo(at.x - 9, at.y - 5 * at.flap).lineTo(at.x, at.y).lineTo(at.x + 9, at.y - 5 * at.flap).strokePath();
    scene.game.canvas.dataset.sky = `${shift.toFixed(1)},${crownSway(time, 0, reduced).toFixed(4)},${at ? Math.round(at.x) : '-'}`;
  };
}
