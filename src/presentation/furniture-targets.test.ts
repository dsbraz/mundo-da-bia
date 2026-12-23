import { mirrored, visualPiecePoint } from './furniture-scale';
import { fixture } from '../domain/layout';
import type { PieceKind } from '../domain/types';
import { expect, it } from 'vitest';
import { initialWorld, transition } from '../domain/world';
import { furnitureAt, seatAt, surfaceAt } from './furniture-targets';
import { itemPoint, actorAt } from './targets';
import { createPlayGesture } from './play-gesture';
import { equipmentAction } from './equipment-interaction';

const at = (kind: PieceKind, x: number, y: number) => visualPiecePoint(fixture(initialWorld(), kind, kind === 'bed' ? 'quarto' : 'sala')!, { x, y });

it('móveis e destinos respeitam cômodo e portas', () => {
  const state = initialWorld();
  expect(furnitureAt(state, at('lamp', 50, 200))).toBe('lamp');
  expect(furnitureAt(state, at('fridge', 700, 230))).toBe('fridge');
  expect(furnitureAt(state, at('wardrobe', 320, 375))).toBe('drawer');
  expect(surfaceAt(state, at('table', 300, 450))).toBe('table');
  expect(surfaceAt(state, at('wardrobe', 350, 370))).toBeUndefined();
  const open = transition(state, { type: 'interact', target: 'drawer' }).state;
  expect(surfaceAt(open, at('wardrobe', 350, 370))).toBe('drawer');
  expect(surfaceAt(state, at('fridge', 680, 320))).toBe('fridge');
  expect(seatAt(state, { x: 150, y: 400 })).toBe('2.0');
  const away = transition(state, { type: 'room', room: 'quarto' }).state;
  expect(furnitureAt(away, at('lamp', 50, 200))).toBeUndefined();
  expect(surfaceAt(away, at('table', 300, 450))).toBeUndefined();
  expect(seatAt(away, { x: 790, y: 350 })).toBe('8.0');
});

it('objeto guardado some com gaveta fechada e volta no mesmo lugar', () => {
  let state = transition(initialWorld(), { type: 'interact', target: 'drawer' }).state;
  state = transition(state, { type: 'put', item: 'ursinho', spot: 'drawer' }).state;
  expect(itemPoint(state, state.items[3]!)).toEqual(at('wardrobe', 466, 364));
  state = transition(state, { type: 'interact', target: 'drawer' }).state;
  expect(itemPoint(state, state.items[3]!)).toBeNull();
});

it('gestos entregam à mesa e sentam apenas ao concluir, sem sentar no cancelamento', () => {
  let state = initialWorld(); let selected = 'bia' as const;
  const gesture = createPlayGesture(() => state, id => { expect(id).toBe('bia'); selected = 'bia'; }, point => {
    state = transition(state, { type: 'move', actor: selected, point }).state;
  }, { wardrobe: () => false, toggleWardrobe: () => {}, preview: () => {}, dispatch: action => { state = transition(state, action).state; } });
  gesture.start(1, at('fridge', 680, 282)); gesture.end(1, at('table', 260, 450));
  expect(state.items[0]?.spot).toBe('table');
  gesture.start(1, { x: 520, y: 390 }); gesture.update(1, { x: 150, y: 405 }); gesture.cancel();
  expect(state.actors[0]?.seat).toBeNull();
  expect(state.actors[0]).toMatchObject({ x: 520, y: 530 });
  gesture.start(1, { x: 520, y: 390 }); gesture.end(1, { x: 150, y: 405 });
  expect(state.actors[0]?.seat).toBe('2.0');
});

it('personagem deitado pode ser pego pelo corpo na cama', () => {
  let state = transition(initialWorld(), { type: 'room', room: 'quarto' }).state;
  state = transition(state, { type: 'summon' }).state;
  state = transition(state, { type: 'sit', actor: 'bia', seat: '8.0' }).state;
  state.actors = state.actors.filter(a => a.id === 'bia');
  expect(actorAt(state, { x: 650, y: 350 })?.id).toBe('bia');
  expect(actorAt(state, { x: 790, y: 200 })).toBeUndefined();
});

it('objeto na mão acompanha o corpo deitado', () => {
  let state = transition(initialWorld(), { type: 'pick', actor: 'bia', item: 'ursinho' }).state;
  state = transition(state, { type: 'room', room: 'quarto' }).state;
  state = transition(state, { type: 'summon' }).state;
  state = transition(state, { type: 'sit', actor: 'bia', seat: '8.0' }).state;
  expect(itemPoint(state, state.items[3]!)).toEqual({ x: 702.2, y: 297.4 }); // on the chest of the drawn body
});

it('soltar um objeto sobre o sofá não teletransporta quem o estava segurando', () => {
  let state = transition(initialWorld(), { type: 'pick', actor: 'bia', item: 'ursinho' }).state;
  const before = { ...state.actors[0]! };
  const gesture = createPlayGesture(() => state, () => {}, () => {}, {
    wardrobe: () => false, toggleWardrobe: () => {}, preview: () => {},
    dispatch: action => { state = transition(state, action).state; },
  });
  gesture.start(1, { x: 548, y: 475 });
  gesture.end(1, { x: 150, y: 405 });
  expect(state.actors[0]).toEqual(before);
  expect(state.items[3]).toMatchObject({ holder: null, x: 150, y: 433 });
});

it('aceita deitar em toda a área do colchão e ignora a cabeceira', () => {
  const state = transition(initialWorld(), { type: 'room', room: 'quarto' }).state;
  expect(seatAt(state, at('bed', 620, 300))).toBe('8.0');
  expect(seatAt(state, at('bed', 910, 370))).toBe('8.0');
  expect(seatAt(state, at('bed', 620, 190))).toBeUndefined();
});
it('encaixa um brinquedo no centro do colo quando sentado', () => {
  let state = transition(initialWorld(), { type: 'pick', actor: 'bia', item: 'ursinho' }).state;
  state = transition(state, { type: 'sit', actor: 'bia', seat: '2.0' }).state;
  expect(itemPoint(state, state.items[3]!)).toEqual({ x: 152.7, y: 373.3 });
});
it('tapping the stage starts the show from the scene, not from the panel', () => {
  const world = initialWorld(), stage = world.layout.pieces.find(p => p.kind === 'stage')!;
  expect(equipmentAction(world, 'bia', visualPiecePoint(stage, { x: 915, y: 150 }))).toEqual({ type: 'show' });
  expect(equipmentAction(world, 'bia', { x: 500, y: 520 })).toBeNull();
});
it('o neon espelhado continua legível: só ele ignora o espelho no desenho', () => {
  const sofa = fixture(initialWorld(), 'sofa', 'sala')!;
  expect(mirrored({ ...sofa, flipped: true })).toBe(true);
  expect(mirrored({ ...sofa, flipped: false })).toBe(false);
  expect(mirrored({ ...sofa, kind: 'neon', flipped: true })).toBe(false);
});
