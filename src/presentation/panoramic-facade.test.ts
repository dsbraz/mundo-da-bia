import { expect, it } from 'vitest';
import { buildingModels } from '../domain/neighborhood-types';
import { doorway } from '../domain/doorway';
import { palettes } from '../content/furnishings';
import { buildingFacadeKey, facadeSvg } from './architecture-art';
import { glassRects, type Rect } from './glass-rects';
import { facadeLabel, lamp, mailbox, plate } from './facade-parts';
import { roofTop } from './panoramic-facade';
import { streetFrame } from './viewport';

const every = (check: (svg: string, name: string, floors: number) => void) => {
  for (const model of buildingModels) for (const floors of [1, 2, 3]) for (const market of [false, true]) check(facadeSvg(model, floors, market), `${model}, ${floors}${market ? ', mercado' : ''}`, floors);
};
const apart = (a: Rect, b: Rect, gap: number) => a.x + a.width + gap <= b.x || b.x + b.width + gap <= a.x || a.y + a.height + gap <= b.y || b.y + b.height + gap <= a.y;
const door = { ...doorway.facade };
const windows = (svg: string) => glassRects(svg).filter(r => apart(r, door, 0));

it('todas as famílias de um a três andares têm painéis com dimensões válidas', () => {
  every((svg, name) => {
    expect(svg, name).not.toMatch(/undefined|NaN/);
    for (const match of svg.matchAll(/<rect\b[^>]*\s(height|width)="([^"]+)"/g)) expect(Number(match[2]), `${name}, ${match[0]}`).toBeGreaterThanOrEqual(0);
  });
});
it('o prédio de três andares cabe inteiro na altura que a rua mostra no tablet, e o de dois na do celular', () => {
  const roof = 54;
  expect(roofTop(3) - roof).toBeGreaterThanOrEqual(600 - streetFrame);
  // 844×390 shows y 179-541 of the street.
  expect(roofTop(2) - roof).toBeGreaterThanOrEqual(179);
});
it('nenhuma janela (nem o brilho dela à noite) encosta na placa, na luminária ou na caixa de correio', () => {
  every((svg, name) => {
    expect(windows(svg).length, name).toBeGreaterThanOrEqual(1);
    for (const r of windows(svg)) for (const [what, box] of Object.entries({ plate, lamp, mailbox })) expect(apart(r, box, 7), `${name}: janela ${JSON.stringify(r)} e ${what}`).toBe(true);
  });
});
it('a placa fica acima da porta em qualquer altura, e nada da parede é desenhado por cima dela', () => {
  every((svg, name) => {
    const board = svg.indexOf(`<rect x="${plate.x}" y="${plate.y}" width="${plate.width}" height="${plate.height}"`);
    expect(board, name).toBeGreaterThan(0);
    expect(board, name).toBeGreaterThan(svg.lastIndexOf('stroke="#fff8e6"'));
  });
  expect(facadeLabel).toEqual({ x: plate.x + plate.width / 2, y: plate.y + plate.height / 2, width: 160 });
});
it('a cor escolhida pinta a parede (e só ela) e tem a sua própria textura', () => {
  const layout = { rooms: {}, pieces: [] } as never;
  for (const model of buildingModels) {
    const plain = facadeSvg(model, 2), rose = facadeSvg(model, 2, false, 'rose');
    expect(facadeSvg(model, 2, false, 'original'), model).toBe(plain);
    expect(plain, model).not.toContain(palettes.rose.light); expect(rose, model).toContain(palettes.rose.light);
    // Only the wall's own color changes.
    expect(rose.length, model).toBe(plain.length);
  }
  expect(buildingFacadeKey({ model: 'house', layout, color: 'rose' })).not.toBe(buildingFacadeKey({ model: 'house', layout, color: 'original' }));
});
