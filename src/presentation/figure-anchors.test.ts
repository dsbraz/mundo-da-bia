import { expect, it } from 'vitest';
import { initialWorld, transition } from '../domain/world';
import { pieceBounds } from '../domain/layout';
import type { Actor, ActorId, Piece, PieceKind, World } from '../domain/types';
import { actorDepth, carriedDepth, objectDepth, pieceDepth } from './piece-art';
import { supportedActor, visualPiecePoint } from './furniture-scale';
import { bodySpan, sleepMark } from './pose';
import { handPoint } from './targets';

const world = initialWorld(), who = (id: ActorId) => world.actors.find(a => a.id === id)!;
const lie = (id: ActorId): Actor => ({ ...who(id), seat: '8.0', x: 790, y: 350, resting: true, lying: true } as Actor);
/** `id` on the first seat of a `kind` standing at (300, 300). */
function seated(id: ActorId, kind: PieceKind, slot = 0, flipped = false): { state: World; actor: Actor; piece: Piece } {
  const base = initialWorld(), piece: Piece = { id: 40, kind, room: 'sala', x: 300, y: 300, color: 'original', flipped };
  base.layout.pieces = [...base.layout.pieces.filter(p => p.room !== 'sala'), piece];
  base.actors = base.actors.map(a => ({ ...a, room: 'sala', seat: null }));
  const state = transition(base, { type: 'sit', actor: id, seat: `40.${slot}` }).state, actor = state.actors.find(a => a.id === id)!;
  expect(actor.seat).toBe(`40.${slot}`);
  return { state, actor, piece };
}

it('quem dorme deitado tem o zZ junto da cabeça e a sombra sob o corpo: criança, adulto ou gato', () => {
  for (const id of ['bia', 'daniel', 'mimi'] as const) {
    const body = bodySpan(lie(id)), mark = sleepMark(lie(id));
    expect(body.width, id).toBeGreaterThan(80);
    // The text (about 60 wide) starts over the head's end of the body, right above it.
    expect(mark.x, id).toBeGreaterThanOrEqual(body.x - body.width / 2 - 10); expect(mark.x, id).toBeLessThan(body.x);
  }
});
it('o zZ do gato enrolado fica logo acima dele, não na altura da cabeça de uma criança', () => {
  expect(sleepMark({ ...who('mimi'), resting: true, seat: null }).y).toBeGreaterThan(-100);
  expect(sleepMark({ ...who('bia'), resting: true, seat: null }).y).toBeLessThan(-150);
  // On the street everyone is drawn at .6, and so is the height of the sign.
  expect(sleepMark({ ...who('bia'), resting: true, seat: null }, 'street').y).toBeCloseTo(sleepMark({ ...who('bia'), resting: true, seat: null }).y * .6);
});
it('o que quem está deitado segura fica sobre o peito, dentro do cobertor', () => {
  for (const id of ['bia', 'daniel', 'mimi'] as const) {
    const actor = lie(id), hand = handPoint(actor), body = bodySpan(actor);
    expect(Math.abs(hand.y - actor.y), id).toBeLessThan(30);
    expect(hand.x - actor.x, id).toBeGreaterThan(body.x - body.width / 2 + 40); expect(hand.x - actor.x, id).toBeLessThan(body.x + body.width / 2);
  }
});
it('o gato segura junto das patas, sem cobrir o rosto, em pé ou sentado', () => {
  for (const actor of [{ ...who('mimi'), seat: null }, seated('mimi', 'sofa').actor]) expect(actor.y - handPoint(actor).y).toBeLessThan(30);
});
it('na escrivaninha e na carteira, quem senta fica atrás do tampo e o que segura fica em cima dele', () => {
  for (const kind of ['desk', 'school-desk'] as const) {
    const { state, actor, piece } = seated('bia', kind), held = { ...state.items[0]!, holder: actor.id };
    expect(actorDepth(state, actor), kind).toBeLessThan(pieceDepth(piece));
    expect(objectDepth({ ...state, items: [held] }, held), kind).toBeGreaterThan(pieceDepth(piece));
    const top = visualPiecePoint(piece, { x: piece.x, y: piece.y + 56 }).y;
    expect(Math.abs(handPoint(supportedActor(state, actor)).y - top), kind).toBeLessThan(35);
  }
  for (const kind of ['sofa', 'armchair', 'chair', 'toilet', 'picnic-table'] as const) { const { state, actor, piece } = seated('bia', kind); expect(actorDepth(state, actor), kind).toBeGreaterThan(pieceDepth(piece)); }
});
it('quatro na mesa de piquenique: ninguém cobre o rosto de quem está ao lado', () => {
  const xs = [0, 1, 2, 3].map(slot => { const { state, actor } = seated('bia', 'picnic-table', slot); return supportedActor(state, actor).x; });
  // A head is about 66 wide.
  for (let i = 1; i < 4; i++) expect(xs[i]! - xs[i - 1]!).toBeGreaterThanOrEqual(66);
  expect(xs[0]).toBeGreaterThan(300); expect(xs[3]).toBeLessThan(300 + pieceBounds['picnic-table'].width);
});
it('deitar e espelhar só mudam o desenho: o lugar guardado no save continua o do assento', () => {
  const { state, actor } = seated('bia', 'bed'), drawn = supportedActor(state, actor);
  expect(drawn.y).toBeLessThan(visualPiecePoint(state.layout.pieces.find(p => p.id === 40)!, actor).y);
  const [plain, mirrored] = [seated('bia', 'desk'), seated('bia', 'desk', 0, true)], middle = 300 + pieceBounds.desk.width / 2;
  expect(supportedActor(plain.state, plain.actor).x - middle).toBeCloseTo(middle - supportedActor(mirrored.state, mirrored.actor).x);
});
it('quem está na mão passa na frente de qualquer móvel e de qualquer pessoa', () => {
  expect(carriedDepth).toBeGreaterThan(700); expect(carriedDepth + 2).toBeLessThan(900);
});
it('nas pontas do piquenique, o corpo fica sobre o banco desenhado (de 11 a 229 na peça)', () => {
  for (const flipped of [false, true]) for (const slot of [0, 3]) {
    const { state, actor, piece } = seated('bia', 'picnic-table', slot, flipped), x = supportedActor(state, actor).x;
    expect(x, `${slot} ${flipped}`).toBeGreaterThan(visualPiecePoint(piece, { x: 311, y: 404 }).x + 4);
    expect(x, `${slot} ${flipped}`).toBeLessThan(visualPiecePoint(piece, { x: 529, y: 404 }).x - 4);
  }
});
