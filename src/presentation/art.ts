import { lying, sitting } from './posture';
import type { VisualContext } from './pose';
import { textStyle } from './text-style';
import { actorScale, bodySpan, kneeFold, sleepMark, settlePose, contextScale, figureHeight, figureWidth, artHeight, lyingShift, seatDrop, stature } from './pose';
import Phaser from 'phaser';
import { applyReaction } from './feedback';
import { drawSelection } from './selection-art';
import { selectionPulse } from './motion';
import { actors } from '../content/catalog';
import { contactShadow } from './contact-shadow';
import { catTail, phaseOf } from './idle-life';
import { catTrot, gaitFrame } from './gait';
import { addCatTail, curlLayers, curled, poseTail } from './cat-pose';
import { expressionOf, faceParts, paintFace, type Expression } from './expression';
import type { Actor } from '../domain/types';
import { isAdult } from '../domain/family';
import { partKey } from './outfit';
import { addRaisedSleeves } from './raised-sleeves';

export function drawActor(scene: Phaser.Scene, actor: Actor, selected: boolean, context?: VisualContext): Phaser.GameObjects.Container {
  const container = scene.add.container(actor.x, actor.y).setName(actor.id);
  const body = lying(actor) ? bodySpan(actor) : { x: 0, width: 75 };
  const shadow = contactShadow(scene, body.x, 2, body.width * (lying(actor) ? .45 : .75), 8, 0x716858).setScale(contextScale(context));
  shadow.setData('base', shadow.scaleX);
  container.add(shadow);
  const pose = scene.add.container(0, 0).setName('pose').setScale(actorScale(actor, context));
  container.add(pose);
  // A grown-up's arms (lot 8B) are drawn over its garment, the sleeve overlapping the shirt at the shoulder; a child's under it.
  const clothed = isAdult(actor.id) ? [actor.look, 'hands'] : ['hands', actor.look];
  const parts = actor.kind === 'human' ? ['hair-back', 'legs', ...clothed, 'face', 'hair', ...faceParts.human] : ['tail', 'ears', 'body', ...faceParts.cat, 'curl'];
  heroLayer(scene, pose, actor, 'back');
  parts.forEach(part => addPart(scene, pose, actor, part));
  heroLayer(scene, pose, actor, 'front');
  if (actor.kind === 'cat') pivotCat(pose);
  animateActor(container, actor, 500, 0, false);
  coverActor(scene, container, actor);
  if (selected) drawSelection(scene, container, actor, actorLabel(actor), context);
  if (actor.resting) { const at = sleepMark(actor, context); container.add(scene.add.text(at.x, at.y, 'z z Z', textStyle('mark'))); }
  return container;
}
/** The face this frame: an expression (from events) and whether the eyes blink. */
export interface FaceFrame { expression: Expression; blink: boolean; arms?: boolean }
export function animateActor(figure: Phaser.GameObjects.Container, actor: Actor, time: number, index: number, show: boolean, reduced = false, face?: FaceFrame) {
  const pose = figure.getByName<Phaser.GameObjects.Container>('pose');
  const covered = lying(actor) && actor.resting;
  figure.getByName<Phaser.GameObjects.Graphics>('blanket')?.setVisible(covered);
  // Under the blanket the arms are tucked in (a grown-up's longer arms would peek out of it).
  pose.getByName<Phaser.GameObjects.Image>('hands')?.setVisible(!covered);
  pose.x = lyingShift(actor); pose.y = 0;
  shiftFace(pose, 0);
  const shown = face ?? { expression: expressionOf({ ...actor, show: false }, null), blink: actor.resting };
  paintFace(pose, actor.kind, shown.expression, shown.blink, shown.arms);
  bodyLayers(pose, actor, time, reduced);
  const angle = lying(actor) ? -Math.PI / 2 : 0;
  const restingAngle = settlePose(pose.getData('restingAngle') ?? angle, angle, reduced);
  pose.setData('restingAngle', restingAngle);
  pose.rotation = restingAngle + danceAngle(time, index, show && !actor.resting);
  applyReaction(figure, pose);
  pulseStar(figure, time, reduced);
}
/** The cat's ears turn about the head (70, 45), in the 140 × 120 art. */
function pivotCat(pose: Phaser.GameObjects.Container) {
  pose.getByName<Phaser.GameObjects.Image>('ears').setOrigin(.5, 45 / 120).setPosition(0, -75);
}
function bodyLayers(pose: Phaser.GameObjects.Container, actor: Actor, time: number, reduced: boolean) {
  if (actor.kind === 'human') seatLayers(pose, actor, reduced);
  else { poseTail(pose, catTail(time, phaseOf(actor.id), actor.resting, reduced)); curlLayers(pose, curled(actor)); }
}
function pulseStar(figure: Phaser.GameObjects.Container, time: number, reduced: boolean) {
  const star = figure.getByName<Phaser.GameObjects.Graphics>('selection-star');
  star?.setScale(selectionPulse(time, reduced) * star.getData('base'));
}
function danceAngle(time: number, index: number, dancing: boolean) { return dancing ? Math.sin(time / 220 + index) * 0.06 : 0; }


export function actorLabel(actor: Actor) { return actor.name ?? actors[actor.id].name; }

function cover(scene: Phaser.Scene, container: Phaser.GameObjects.Container, actor: Actor) {
  // A grown-up's blanket is as much longer as the body under it; a cat's starts below its chin.
  const cat = actor.kind === 'cat', width = cat ? 32 : 104, length = cat ? 84 : 116;
  const blanket = scene.add.graphics({ x: lyingShift(actor) }).setScale(stature(actor), 1).setName('blanket');
  blanket.fillStyle(0xa8c9b8).fillRoundedRect(-width, -44, length, 88, 12);
  blanket.lineStyle(1.5, 0x789f8b).strokeRoundedRect(-width, -44, length, 88, 12);
  blanket.lineStyle(5, 0xdce9d1).lineBetween(-width + 8, -36, -width + 8, 36);
  blanket.lineStyle(1, 0x789f8b, .5).lineBetween(-width + 26, 32, length - width - 12, 36);
  container.add(blanket);
}

function coverActor(scene: Phaser.Scene, container: Phaser.GameObjects.Container, actor: Actor) {
  if (lying(actor) && actor.resting) cover(scene, container, actor);
}

const textureOf = (actor: Actor, part: string) => actor.kind === 'human' ? partKey(actor, part) : `${actor.id}-${part}`;
/** Raised, a grown-up's arms are their own drawing (feedback's `raiseArms` swaps it in); a cape hangs from the shoulders. */
function ownTraits(image: Phaser.GameObjects.Image, actor: Actor, part: string) {
  if (part === 'hands' && isAdult(actor.id)) image.setData('arms', { down: partKey(actor, part), up: partKey(actor, 'up') });
  if (part === 'cape-superman') image.setOrigin(.5, capeTop / 220).setY(capeTop - 220).setData('hang', image.scaleY);
}
function addPart(scene: Phaser.Scene, pose: Phaser.GameObjects.Container, actor: Actor, part: string) {
  if (actor.kind === 'cat' && part === 'tail') { addCatTail(scene, pose, actor); return; }
  const key = textureOf(actor, part);
  const height = figureHeight(actor), width = figureWidth(actor), tall = stature(actor), art = artHeight(actor) / 220;
  const image = scene.add.image(0, 0, key).setDisplaySize(width, height).setOrigin(.5, 1).setName(part);
  pose.add(image);
  ownTraits(image, actor, part);
  if (actor.kind !== 'human' || (part !== 'legs' && part !== actor.look)) return;
  // The knees bend 60 units above the feet of a child's drawing (texture rows below 320 of 440), a grown-up's in proportion (its own
  // sheet's rows for the crop, the drawn height for the bend).
  const knee = 320 * art, shin = 120 * art;
  image.setCrop(0, 0, 280, knee).setData('hitCrop', { x: 0, y: 0, width: 280, height: knee });
  let knees = pose.getByName<Phaser.GameObjects.Container>('knees');
  if (!knees) { knees = scene.add.container(0, -60 * tall).setName('knees').setData('shin', 60 * tall); pose.add(knees); }
  for (const side of [0, 1]) {
    const lower = scene.add.image(0, 60 * tall, key).setDisplaySize(width, height).setOrigin(.5, 1).setCrop(side * 140, knee, 140, shin);
    lower.setData('hitCrop', { x: side * 140, y: knee, width: 140, height: shin });
    lower.setData('side', side); knees.add(lower);
  }
  if (part === actor.look && !isAdult(actor.id)) addRaisedSleeves(scene, pose, image, knee);
}

function seatLayers(pose: Phaser.GameObjects.Container, actor: Actor, reduced: boolean) {
  const seated = sitting(actor);
  const amount = settlePose(pose.getData('seatAmount') ?? Number(seated), Number(seated), reduced);
  const knees = pose.getByName<Phaser.GameObjects.Container>('knees'), shin = knees.getData('shin') as number;
  pose.setData('seatAmount', amount); pose.y = seatDrop(actor) * amount * pose.scaleY;
  const fold = kneeFold(amount); knees.setScale(1, fold.scaleY).setRotation(fold.rotation);
  const cape = pose.getByName<Phaser.GameObjects.Image>('cape-superman');
  cape?.setScale(cape.scaleX, (cape.getData('hang') as number) * (1 - .42 * amount));
  knees.list.forEach(part => (part as Phaser.GameObjects.Image).setPosition(0, shin));
}

/** The row of a child's drawing where the cape hangs from: seated, it shortens from there to the seat. */
const capeTop = 102;
function heroLayer(scene: Phaser.Scene, pose: Phaser.GameObjects.Container, actor: Actor, side: 'back' | 'front') {
  if (actor.kind !== 'human') return;
  if (side === 'back' && actor.look === 'superman') addPart(scene, pose, actor, 'cape-superman');
  if (side === 'front' && actor.look === 'spiderman') addPart(scene, pose, actor, 'mask-spiderman');
}
/** How far the face looks where she walks (pose units); farther, the features leave the nose and cheeks, drawn with the head. */
const walkTurn = 4;
/** One frame of walking: the cycle comes from `gait` (cadence and step scaled by the context); a cat trots with its tail up. */
export function walkPose(figure: Phaser.GameObjects.Container, actor: Actor, scale: number, reduced: boolean) {
  const pose = figure.getByName<Phaser.GameObjects.Container>('pose'), distance = figure.getData('distance') ?? 0, direction = figure.getData('direction') ?? 0;
  if (actor.kind === 'cat') {
    const trot = catTrot(distance, scale, reduced);
    pose.y -= trot.bob; poseTail(pose, { base: trot.tail, tip: trot.tip }, trot.raise); return;
  }
  const gait = gaitFrame(distance, scale, direction, figure.getData('gait')?.acceleration ?? 0, reduced);
  if (reduced) return;
  pose.y -= gait.bob; pose.rotation += gait.lean;
  shiftFace(pose, direction * walkTurn);
  const knees = pose.getByName<Phaser.GameObjects.Container>('knees');
  knees?.list.forEach(part => {
    const leg = part as Phaser.GameObjects.Image, step = gait.legs[Number(leg.getData('side'))]!;
    leg.y = (knees.getData('shin') as number) - step.lift; leg.x = step.x;
  });
}
export function gazePose(figure: Phaser.GameObjects.Container, direction: number) {
  shiftFace(figure.getByName<Phaser.GameObjects.Container>('pose'), direction * 2);
}
/** Eyes, brows and mouth look sideways together. */
function shiftFace(pose: Phaser.GameObjects.Container, x: number) { allFaceParts.forEach(part => pose.getByName<Phaser.GameObjects.Image>(part)?.setX(x)); }
const allFaceParts = [...new Set([...faceParts.human, ...faceParts.cat])];
