import { expect, it } from 'vitest';
import { plazaWidth, plotStart, streetWidth } from '../domain/neighborhood-geometry';
import { hills, lampPosts, sceneryArt, streetTile, streetTrees } from './street-scenery';
import { streetFrame } from './viewport';

it('o fundo da rua emenda sem degrau: cada morro termina na altura em que começa', () => {
  for (const hill of hills) expect(hill.at(streetTile)).toBeCloseTo(hill.at(0));
});
it('a junta da calçada que cai na emenda é desenhada dos dois lados, inteira', () => {
  for (const edge of [0, streetTile]) for (const joint of [`M${edge} 458V562`, `M${edge} 562v10`]) expect(sceneryArt.ground.art).toContain(joint);
});
it('as árvores e os postes ficam nos vãos entre os terrenos, nunca atrás ou na frente de uma fachada', () => {
  const plots = 4, width = streetWidth(plots), trees = streetTrees(plots), posts = lampPosts(plots);
  expect(trees.length).toBeGreaterThanOrEqual(3); expect(posts.length).toBeGreaterThanOrEqual(2);
  // A facade stands from 30 to 410 of its plot.
  for (const spot of [...trees.map(x => ({ x, half: 29 })), ...posts.map(x => ({ x, half: 12 }))]) {
    expect(spot.x).toBeGreaterThan(0); expect(spot.x).toBeLessThan(width);
    for (let plot = 0; plot < plots; plot++) expect(spot.x + spot.half <= plotStart(plot) + 30 || spot.x - spot.half >= plotStart(plot) + 410, `${spot.x}, terreno ${plot}`).toBe(true);
  }
  // A lamp never stands in front of a tree.
  for (const post of posts) for (const tree of trees) expect(Math.abs(post - tree)).toBeGreaterThan(48);
  expect(trees.filter(x => x < plazaWidth).length).toBeGreaterThan(0);
});
it('a placa da pracinha cabe na altura que a rua mostra no tablet e no celular', () => {
  const sign = sceneryArt.sign;
  expect(sign.y).toBeGreaterThanOrEqual(600 - streetFrame); expect(sign.y).toBeGreaterThanOrEqual(179);
});
