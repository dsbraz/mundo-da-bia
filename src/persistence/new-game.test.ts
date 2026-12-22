import { createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import { decodeNeighborhood, encodeNeighborhood } from './neighborhood';
import { encodeAlbum } from './album';
import { encode } from './save';
import { loadNeighborhood } from './storage';
import { initialAlbum } from '../domain/houses';
import { initialWorld } from '../domain/world';
import { migrateNeighborhood } from '../domain/neighborhood';

const v3 = 'mundo-da-bia:neighborhood:v3', v2 = 'mundo-da-bia:neighborhood:v2', v1 = 'mundo-da-bia:neighborhood:v1', album = 'mundo-da-bia:houses:v1', world = 'mundo-da-bia:v1';
function storage(entries: [string, string][] = []) {
  const map = new Map(entries);
  return { map, getItem: (key: string) => map.get(key) ?? null, setItem: (key: string, value: string) => { map.set(key, value); } };
}
const town = () => migrateNeighborhood(initialAlbum(initialWorld()));
const older = (version: number) => encodeNeighborhood(town()).replace('"version":3', `"version":${version}`);
const digest = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16);
/** What every kind of save loaded as before new games had a furnished street (recorded on 19c8acac): it must never change. */
const saves: [string, [string, string][], string][] = [
  ['bairro v3', [[v3, older(3)]], '815bd3923acb0ac6'],
  ['bairro v2', [[v2, older(2)]], '3754d729ab7b6edd'],
  ['bairro v1', [[v1, older(1)]], '0785946dcd4b1a5a'],
  ['álbum de casas', [[album, encodeAlbum(initialAlbum(initialWorld()))]], '0785946dcd4b1a5a'],
  ['mundo v1', [[world, encode(initialWorld())]], '0785946dcd4b1a5a'],
  ['bairro v3 ilegível', [[v3, '{"version":3,']], '0785946dcd4b1a5a'],
  ['bairro v2 ilegível', [[v2, 'x']], '0785946dcd4b1a5a'],
  ['mundo v1 ilegível', [[world, '{bad']], '0785946dcd4b1a5a'],
  ['álbum ilegível', [[album, '']], '0785946dcd4b1a5a'],
];
it.each(saves)('%s: carrega exatamente como antes, sem ganhar escola, mercado nem fogão', (_name, entries, expected) => {
  const port = storage(entries), loaded = loadNeighborhood(port);
  expect(digest(loaded)).toBe(expected);
  expect(loaded.buildings).toHaveLength(1);
  expect(loadNeighborhood(port)).toEqual(loaded);
});
it('sem nenhum save, o jogo novo já tem fogão em casa, escola e mercado na rua, e fica gravado', () => {
  const port = storage(), loaded = loadNeighborhood(port);
  expect(loaded.buildings.map(b => b.model)).toEqual(['house', 'school', 'shop']);
  expect(loaded.buildings[0]!.layout.pieces.some(p => p.kind === 'stove' && p.room === 'sala')).toBe(true);
  expect(decodeNeighborhood(port.map.get(v3)!)).toEqual(loaded);
  expect(loadNeighborhood(port)).toEqual(loaded);
});
it('com o armazenamento bloqueado não dá para saber se há um save: abre a casa de sempre', () => {
  const blocked = { getItem: () => { throw Error(); }, setItem: () => { throw Error(); } };
  expect(loadNeighborhood(blocked).buildings).toHaveLength(1);
});
