import { lying } from './posture';
import type Phaser from 'phaser';
import type { VisualContext } from './pose';
import { actorScale, contextScale, figureHeight, lyingShift, seatDrop, stature } from './pose';
import { textStyle } from './text-style';
import { hex } from './palette';
import type { Actor } from '../domain/types';

export const starRadius = 14;
/** The name label's drawn height at full size: its text with the padding. */
const labelHeight = 30;
/** Vertical anchors (relative to the feet) and scales for the selected label and the star right above it. */
export function selectionLayout(actor: Actor, context?: VisualContext) {
  const starScale = contextScale(context), labelScale = Math.max(.75, starScale), rise = labelHeight * labelScale + (starRadius + 2) * starScale;
  if (lying(actor)) return { x: -80 * stature(actor) + lyingShift(actor), labelBottom: -70, star: -70 - rise, labelScale, starScale };
  const head = -figureHeight(actor) * actorScale(actor, context);
  const seated = actor.seat ? seatDrop(actor) * actorScale(actor, context) : 0;
  return { x: 0, labelBottom: head + seated - 6, star: head + seated - 6 - rise, labelScale, starScale };
}
export function drawSelection(scene: Phaser.Scene, container: Phaser.GameObjects.Container, actor: Actor, name: string, context?: VisualContext) {
  const layout = selectionLayout(actor, context), scale = contextScale(context);
  const halo = scene.add.graphics().setName('selection-halo');
  halo.fillStyle(hex('turquoise'), .3).fillEllipse(layout.x, 2, (lying(actor) ? 150 : 84) * scale, 24 * scale);
  halo.lineStyle(3, hex('turquoise')).strokeEllipse(layout.x, 2, (lying(actor) ? 150 : 84) * scale, 24 * scale);
  container.addAt(halo, 0);
  container.add(scene.add.text(layout.x, layout.labelBottom, name, textStyle('label')).setOrigin(.5, 1).setScale(layout.labelScale).setName('selection-label'));
  const star = scene.add.graphics({ x: layout.x, y: layout.star }).setName('selection-star');
  const points = Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 6 : starRadius, a = -Math.PI / 2 + i * Math.PI / 5; return { x: Math.cos(a) * r, y: Math.sin(a) * r }; });
  star.fillStyle(hex('sun')).fillPoints(points, true).lineStyle(1.5, hex('outline')).strokePoints(points, true);
  container.add(star.setScale(scale).setData('base', scale));
}
