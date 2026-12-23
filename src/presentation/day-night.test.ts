import { expect, it } from 'vitest';
import { crescent, lightOf, skyline, starsAt, twinkle } from './day-night';
import { architectureKey, facadeSvg, hallShift, roomArchitecture } from './architecture-art';
import { glassRects } from './glass-rects';
import { windowArt } from './night-windows';
import { roofTop } from './panoramic-facade';
import { plotStart } from '../domain/neighborhood-geometry';
import { initialAlbum } from '../domain/houses';
import { migrateNeighborhood } from '../domain/neighborhood';
import { roomTemplates } from '../domain/types';
import { initialWorld } from '../domain/world';
import { addRoom } from '../domain/rooms';

it('de dia não há véu; o entardecer escurece um pouco, a noite mais, e o amanhecer clareia', () => {
  expect(lightOf('manha', true).veil).toBe(0);
  expect(lightOf('tarde', true).veil).toBe(0);
  const dusk = lightOf('entardecer', true).veil, night = lightOf('noite', true).veil, dawn = lightOf('amanhecer', true).veil;
  expect(dusk).toBeGreaterThan(0); expect(night).toBeGreaterThan(dusk); expect(dawn).toBeGreaterThan(0); expect(dawn).toBeLessThan(night);
  // Never a black screen: the veil stays a tint over the backdrop.
  expect(night).toBeLessThanOrEqual(.55);
});
it('com o abajur aceso o cômodo fica menos escuro que com ele apagado', () => {
  expect(lightOf('noite', true).veil).toBeLessThan(lightOf('noite', false).veil);
  expect(lightOf('manha', false).veil).toBe(0);
});
it('lua e estrelas só à noite; as janelas acendem no entardecer e à noite', () => {
  expect((['manha', 'tarde', 'entardecer', 'noite', 'amanhecer'] as const).map(p => lightOf(p, true).stars)).toEqual([false, false, false, true, false]);
  expect((['manha', 'tarde', 'entardecer', 'noite', 'amanhecer'] as const).map(p => lightOf(p, true).lit)).toEqual([false, false, true, true, false]);
});
it('os vidros da fachada e das janelas do cômodo são lidos da arte (as janelas que acendem)', () => {
  const house = glassRects(facadeSvg('house', 1));
  expect(house.length).toBeGreaterThanOrEqual(2);
  for (const r of house) { expect(r.width).toBeGreaterThan(10); expect(r.height).toBeGreaterThan(10); expect(r.x + r.width).toBeLessThanOrEqual(440); expect(r.y + r.height).toBeLessThanOrEqual(480); }
  expect(glassRects(roomArchitecture('dining'))).toContainEqual({ x: 100, y: 85, width: 220, height: 180 });
  expect(glassRects('<svg><rect x="1" y="2" width="3" height="4" fill="#fff"/></svg>')).toEqual([]);
});
it('lote 8A: num cômodo com escada, a arte da parede fica à direita do vão da escada (x ≥ 250 da arte, 240 da cena num cômodo de 1000)', () => {
  for (const template of roomTemplates.filter(t => !['garden', 'playground'].includes(t))) {
    const svg = roomArchitecture(template, true);
    expect(svg).toContain('<g transform="translate(250 0) scale(.75 1)">');
    for (const r of glassRects(svg)) expect([template, hallShift(r.x) >= 250]).toEqual([template, true]);
  }
  expect(roomArchitecture('empty')).not.toContain('<g transform');
  const world = initialWorld();
  expect(architectureKey(world)).toEqual({ key: 'architecture-empty', stairs: false });
  expect(architectureKey(addRoom(world, { name: 'Sótão', template: 'empty', size: 'medium', cell: 4 }))).toEqual({ key: 'architecture-empty', stairs: false });
  expect(architectureKey({ ...addRoom(world, { name: 'Sótão', template: 'empty', size: 'medium', cell: 4 }), room: 'sala' })).toEqual({ key: 'architecture-empty-stairs', stairs: true });
});
it('estrelas fixas no céu (repintar não as mexe) e, com movimento reduzido, sem piscar', () => {
  const a = starsAt(2000), b = starsAt(2000);
  expect(a).toEqual(b); expect(a.length).toBeGreaterThan(10);
  for (const s of a) { expect(s.y).toBeLessThan(250); expect(s.x).toBeGreaterThanOrEqual(0); expect(s.x).toBeLessThan(2000); }
  const blinking = new Set(Array.from({ length: 40 }, (_, i) => twinkle(i * 150, 3, false).toFixed(2)));
  expect(blinking.size).toBeGreaterThan(3);
  const still = new Set(Array.from({ length: 40 }, (_, i) => twinkle(i * 150, 3, true)));
  expect([...still]).toEqual([1]);
});
it('nenhuma estrela brilha por cima de um prédio nem da copa da praça', () => {
  const town = migrateNeighborhood(initialAlbum(initialWorld())), blocks = skyline(town);
  const house = blocks.find(b => b.x > 600)!;
  expect(house.x).toBeGreaterThanOrEqual(plotStart(0)); expect(house.x + house.width).toBeLessThanOrEqual(plotStart(0) + 440); expect(house.y).toBeLessThanOrEqual(roofTop(1) - 54);
  const stars = starsAt(2420, blocks);
  expect(stars.length).toBeGreaterThan(10);
  expect(stars.filter(s => blocks.some(b => s.x > b.x && s.x < b.x + b.width && s.y > b.y))).toEqual([]);
  // The other stars stay where they were.
  expect(starsAt(2420)).toEqual(expect.arrayContaining(stars)); expect(starsAt(2420).length).toBeGreaterThan(stars.length);
});
it('a lua é um crescente recortado: nada é pintado no lugar da mordida', () => {
  const points = crescent(560, 228, 26);
  for (const p of points) expect(Math.hypot(p.x - 560, p.y - 228)).toBeLessThanOrEqual(26.01);
  // The bite's middle is outside the outline.
  const inside = (x: number, y: number) => points.reduce((odd, p, i) => { const q = points[(i + 1) % points.length]!; return (p.y > y) !== (q.y > y) && x < (q.x - p.x) * (y - p.y) / (q.y - p.y) + p.x ? !odd : odd; }, false);
  expect(inside(572, 220)).toBe(false); expect(inside(560 - 20, 228 + 6)).toBe(true);
});
it('à noite o vidro da janela escurece atrás da cortina e das travessas, que seguem desenhadas por cima', () => {
  const cases = roomTemplates.flatMap(template => [false, true].flatMap(stairs => (['dusk', 'night'] as const).map(light => ({ template, stairs, light }))));
  for (const { template, stairs, light } of cases) {
    const art = windowArt(template, stairs, light), panes = glassRects(roomArchitecture(template, stairs), stairs), name = `${template} ${light}`;
    expect(!art, name).toBe(!panes.length); if (!art) continue;
    expect(art.svg.match(/id="glass"/g), name).toHaveLength(1); expect(art.svg, name).toContain(light === 'night' ? '#44549a' : '#f2a58c');
    // Same drawing, only the glass definition and the visible box change.
    const body = (svg: string) => svg.slice(svg.indexOf('</defs>'));
    expect(body(art.svg), name).toBe(body(roomArchitecture(template, stairs)));
    expect(Math.min(...panes.map(r => r.x)), name).toBeGreaterThanOrEqual(art.box.x); expect(Math.max(...panes.map(r => r.y + r.height)), name).toBeLessThanOrEqual(art.box.y + art.box.height);
  }
  expect(windowArt('bathroom', false, 'night')!.box.x).toBeLessThan(200);
  // The bathroom's mirror is no window: it never shows the night sky.
  expect(glassRects(roomArchitecture('bathroom'))).toHaveLength(1);
});
