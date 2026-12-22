import { upgradeNeighborhood } from './neighborhood-upgrade';
import { decodeNeighborhood, encodeNeighborhood } from './neighborhood';
import { migrateNeighborhood } from '../domain/neighborhood';
import { furnishedStreet } from '../domain/new-game';
import { clearStairwells } from '../domain/modules';
import { initialAlbum, activeHouse } from '../domain/houses';
import { decodeAlbum, encodeAlbum } from './album';
import type { Album, World } from '../domain/types';
import { initialWorld } from '../domain/world';
import { decode, encode } from './save';

export interface StoragePort { getItem(key: string): string | null; setItem(key: string, value: string): void }
const key = 'mundo-da-bia:v1', albumKey = 'mundo-da-bia:houses:v1';
export function load(storage?: StoragePort): World {
  try {
    return decode((storage ?? globalThis.localStorage).getItem(key));
  } catch {
    return initialWorld();
  }
}
export function save(state: World, storage?: StoragePort): boolean {
  try {
    (storage ?? globalThis.localStorage).setItem(key, encode(state));
    return true;
  } catch {
    return false;
  }
}

export function loadAlbum(storage?: StoragePort): Album {
  try {
    const port = storage ?? globalThis.localStorage;
    return decodeAlbum(port.getItem(albumKey)) ?? initialAlbum(load(port));
  } catch { return initialAlbum(initialWorld()); }
}
export function saveAlbum(album: Album, storage?: StoragePort): boolean {
  try {
    const port = storage ?? globalThis.localStorage;
    port.setItem(albumKey, encodeAlbum(album));
    return save(activeHouse(album).state, port);
  } catch { return false; }
}

const neighborhoodKey = 'mundo-da-bia:neighborhood:v3';
const recoveryKey = `${neighborhoodKey}:recovery`;
/** Earlier envelopes, read in this order and never written again: they stay as the rollback copy for an older build. */
const olderKeys = ['mundo-da-bia:neighborhood:v2', 'mundo-da-bia:neighborhood:v1'];
/** A show is a moment: one saved while it played does not come back when the game opens. */
export function loadNeighborhood(storage?: StoragePort): import('../domain/neighborhood-types').Neighborhood {
  const town = loadSaved(storage);
  return { ...town, buildings: town.buildings.map(b => ({ ...b, show: false })) };
}
function loadSaved(storage?: StoragePort): import('../domain/neighborhood-types').Neighborhood {
  try {
    const port = storage ?? globalThis.localStorage;
    const saved = decodeNeighborhood(port.getItem(neighborhoodKey));
    if (saved) return saved;
    const town = olderKeys.reduce<ReturnType<typeof decodeNeighborhood>>((found, key) => found ?? decodeNeighborhood(port.getItem(key)), null)
      ?? (neverPlayed(port) ? furnishedStreet(firstTown(port)) : firstTown(port));
    saveNeighborhood(town, port); return town;
  } catch { return firstTown(storage); }
}
/** The town of an older save's houses, or of the house as it always started. */
const firstTown = (storage?: StoragePort) => clearStairwells(upgradeNeighborhood(migrateNeighborhood(loadAlbum(storage))));
/** No save of any version, not even one that cannot be read: only then a game is new. */
const neverPlayed = (port: StoragePort) => [neighborhoodKey, ...olderKeys, albumKey, key].every(name => port.getItem(name) === null);
export function saveNeighborhood(town: import('../domain/neighborhood-types').Neighborhood, storage?: StoragePort): boolean {
  try {
    const port = storage ?? globalThis.localStorage;
    protectInvalid(port);
    port.setItem(neighborhoodKey, encodeNeighborhood(town)); return true;
  } catch { return false; }
}
function protectInvalid(port: StoragePort) {
  const previous = port.getItem(neighborhoodKey);
  if (previous === null || previous === port.getItem(recoveryKey) || decodeNeighborhood(previous)) return;
  port.setItem(recoveryKey, previous);
}

const soundKey = 'mundo-da-bia:sound';
export function loadSoundOn(storage?: StoragePort): boolean {
  try { return (storage ?? globalThis.localStorage).getItem(soundKey) !== 'off'; } catch { return true; }
}
export function saveSoundOn(on: boolean, storage?: StoragePort): boolean {
  try { (storage ?? globalThis.localStorage).setItem(soundKey, on ? 'on' : 'off'); return true; } catch { return false; }
}

const firstTouchKey = 'mundo-da-bia:first-touch';
export function loadFirstTouchSeen(storage?: StoragePort): boolean {
  try { return (storage ?? globalThis.localStorage).getItem(firstTouchKey) === 'seen'; } catch { return false; }
}
export function saveFirstTouchSeen(storage?: StoragePort): boolean {
  try { (storage ?? globalThis.localStorage).setItem(firstTouchKey, 'seen'); return true; } catch { return false; }
}
const checkoutHintKey = 'mundo-da-bia:checkout-hint';
/** The ghost hand on the checkout (lot 6F): the first time she holds goods not paid for, and never again. */
export function loadCheckoutHintSeen(storage?: StoragePort): boolean {
  try { return (storage ?? globalThis.localStorage).getItem(checkoutHintKey) === 'seen'; } catch { return false; }
}
export function saveCheckoutHintSeen(storage?: StoragePort): boolean {
  try { (storage ?? globalThis.localStorage).setItem(checkoutHintKey, 'seen'); return true; } catch { return false; }
}
const drawerKey = 'mundo-da-bia:drawer';
/** The Turma drawer (W3L-03): closed unless the child left it open. */
export function loadDrawerOpen(storage?: StoragePort): boolean {
  try { return (storage ?? globalThis.localStorage).getItem(drawerKey) === 'open'; } catch { return false; }
}
export function saveDrawerOpen(open: boolean, storage?: StoragePort): boolean {
  try { (storage ?? globalThis.localStorage).setItem(drawerKey, open ? 'open' : 'closed'); return true; } catch { return false; }
}
const autonomyKey = 'mundo-da-bia:autonomy';
/** The adult switch of the characters' own acts (W3L-13): on unless an adult turned it off. */
export function loadAutonomy(storage?: StoragePort): boolean {
  try { return (storage ?? globalThis.localStorage).getItem(autonomyKey) !== 'off'; } catch { return true; }
}
export function saveAutonomy(on: boolean, storage?: StoragePort): boolean {
  try { (storage ?? globalThis.localStorage).setItem(autonomyKey, on ? 'on' : 'off'); return true; } catch { return false; }
}
