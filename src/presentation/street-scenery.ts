import type Phaser from 'phaser';
import { plotStart, streetWidth } from '../domain/neighborhood-geometry';
import { svgUrl } from './architecture-art';
import { loadSvg } from './rendering';

/** The street's still backdrop: one seamless tile of sky, hills, grass, pavement and road, and the pieces standing on it. Everything
 *  is a texture, so the canvas copies pictures instead of redrawing paths every frame. */
export const streetTile = 880;
interface Hill { color: string; at: (x: number) => number }
const turn = 2 * Math.PI / streetTile;
/** From the far range to the near one; whole waves per tile, so the tiles join. */
export const hills: readonly Hill[] = [
  { color: '#c4dbd6', at: x => 284 - 17 * Math.sin(turn * x) - 9 * Math.sin(turn * 3 * x + 1) },
  { color: '#b7d3bd', at: x => 312 - 13 * Math.sin(turn * 2 * x + 2) - 5 * Math.sin(turn * 5 * x) },
  { color: '#a9ca9f', at: x => 336 - 7 * Math.sin(turn * 2 * x + 4) - 4 * Math.sin(turn * 3 * x) },
];
const hillPath = ({ color, at }: Hill) => {
  let path = `M0 460V${at(0).toFixed(1)}`;
  for (let x = 20; x <= streetTile; x += 20) path += `L${x} ${at(x).toFixed(1)}`;
  return `<path d="${path}V460Z" fill="${color}"/>`;
};
const repeat = (count: number, draw: (n: number) => string) => Array.from({ length: count }, (_, n) => draw(n)).join('');
function groundTile() {
  const slab = streetTile / 8, near = hills[2]!;
  const copses = repeat(6, n => { const x = 60 + n * 147, y = near.at(x) + 3; return `<g fill="${n % 2 ? '#93b98d' : '#9dc095'}"><circle cx="${x}" cy="${y - 8}" r="13"/><circle cx="${x + 15}" cy="${y - 4}" r="10"/><circle cx="${x - 14}" cy="${y - 3}" r="9"/></g>`; });
  const tufts = repeat(14, n => `<path d="M${26 + n * 63} ${378 + n * 29 % 64}q-1-7-5-10m5 10q0-8 1-13m-1 13q2-6 6-9" fill="none" stroke="#a5c187" stroke-width="2" stroke-linecap="round"/>`);
  const slabs = repeat(8, n => `<path d="M${n * slab} 458V562M${n * slab + slab / 2} 508V562" stroke="#d8c7ac" stroke-width="1.5"/>${n % 3 === 1 ? `<path d="M${n * slab} 458h${slab}v50h-${slab}Z" fill="#e9d8bb" opacity=".6"/>` : ''}`)
    // The joint on the seam: each tile draws its half.
    + `<path d="M${streetTile} 458V562" stroke="#d8c7ac" stroke-width="1.5"/>`;
  return `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#c9e5f0"/><stop offset="1" stop-color="#f6f6e8"/></linearGradient><linearGradient id="grass" x2="0" y2="1"><stop stop-color="#d3e6b6"/><stop offset="1" stop-color="#bfd99f"/></linearGradient></defs>`
    + `<rect y="0" width="${streetTile}" height="350" fill="url(#sky)"/>${hills.map(hillPath).join('')}${copses}<rect y="345" width="${streetTile}" height="115" fill="url(#grass)"/>${tufts}`
    + `<rect y="456" width="${streetTile}" height="108" fill="#f1e3cb"/>${slabs}<path d="M0 508H${streetTile}" stroke="#d8c7ac" stroke-width="1.5"/><path d="M0 457H${streetTile}" stroke="#bfae92" stroke-width="2.5"/>`
    + `<rect y="561" width="${streetTile}" height="11" fill="#ddd0ba"/>${repeat(17, n => `<path d="M${n * 55} 562v10" stroke="#c2b49b" stroke-width="1.5"/>`)}<path d="M0 561H${streetTile}M0 572H${streetTile}" stroke="#a99b84" stroke-width="2"/>`
    + `<rect y="573" width="${streetTile}" height="27" fill="#93a5aa"/>${repeat(8, n => `<rect x="${n * slab + 26}" y="586" width="58" height="5" rx="2" fill="#f3ecd6"/>`)}`;
}
const leaf = { line: '#6f9270', dark: '#8db585', mid: '#a5c994', light: '#c0dcab' };
/** Round foliage: one outline around all the clumps, then their body and the lit side. */
const foliage = (clumps: readonly (readonly [number, number, number])[]) => clumps.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 1.5}" fill="${leaf.line}"/>`).join('')
  + clumps.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${leaf.dark}"/>`).join('') + clumps.map(([x, y, r]) => `<circle cx="${x - r * .12}" cy="${y - r * .14}" r="${r * .82}" fill="${leaf.mid}"/>`).join('')
  + clumps.map(([x, y, r]) => `<circle cx="${x - r * .28}" cy="${y - r * .34}" r="${r * .42}" fill="${leaf.light}"/>`).join('');
const sign = `<path d="M24 30v180M170 30v180" stroke="#8c7357" stroke-width="10" stroke-linecap="round"/><path d="M22 32v176M168 32v176" stroke="#b7977150" stroke-width="3"/>`
  + `<rect x="3" y="4" width="188" height="40" rx="9" fill="#fff6dc" stroke="#8c7357" stroke-width="3"/><path d="M12 11h170" stroke="#fff" stroke-width="2"/><path d="M10 212q2-9 8-10m4 10q0-10 5-13m3 13q2-7 8-9M156 212q2-9 8-10m4 10q0-10 5-13m3 13q2-7 8-9" fill="none" stroke="#8fb374" stroke-width="3" stroke-linecap="round"/>`;
const lampPost = `<ellipse cx="30" cy="134" rx="20" ry="4" fill="#5d6b4e" opacity=".2"/><path d="M30 132V26" stroke="#5f7472" stroke-width="5"/><path d="M23 134h14l-3-14h-8Z" fill="#5f7472"/><path d="M21 28h18l-3-19H24Z" fill="#fff0bd" stroke="#5f7472" stroke-width="2"/><path d="M19 10h22L30 1Z" fill="#5f7472"/>`
  + `<path d="M46 134v-15q0-7 6-7t6 7v15Zm-3-12h18" fill="#e07a62" stroke="#a4503f" stroke-width="2" stroke-linejoin="round"/><path d="M44 134h16" stroke="#a4503f" stroke-width="3"/>`;
const lot = `<ellipse cx="180" cy="60" rx="176" ry="13" fill="#cdb88f" opacity=".6"/>`
  + `<path d="M4 26h352M4 44h352" stroke="#c3aa82" stroke-width="6"/>${repeat(16, n => `<path d="M${6 + n * 22.6} 60V18l6-9 6 9v42Z" fill="#ecdcb9" stroke="#a9916c" stroke-width="1.5" stroke-linejoin="round"/>`)}`;
const cloud = `<g fill="#fff"><ellipse cx="90" cy="44" rx="84" ry="14" opacity=".75"/><circle cx="66" cy="32" r="20" opacity=".9"/><circle cx="98" cy="25" r="24" opacity=".95"/><circle cx="126" cy="36" r="15" opacity=".85"/></g>`;
/** Every picture with its size and, for the ones that stand in one place, where its top left corner goes. */
export const sceneryArt = {
  ground: { width: streetTile, height: 600, x: 0, y: 0, art: groundTile() },
  cloud: { width: 180, height: 62, x: 0, y: 112, art: cloud },
  crown: { width: 58, height: 100, x: 0, y: 0, art: foliage([[29, 72, 26], [21, 47, 19], [37, 45, 19], [29, 24, 20]]) },
  trunk: { width: 24, height: 90, x: 0, y: 0, art: `<ellipse cx="12" cy="86" rx="12" ry="4" fill="#5d6b4e" opacity=".2"/><path d="M8 86q2-20 1-84h6q-1 64 1 84Z" fill="#a88a68" stroke="#7d6750" stroke-width="1.5"/>` },
  bigCrown: { width: 270, height: 200, x: 0, y: 0, art: foliage([[70, 128, 58], [198, 126, 60], [134, 146, 50], [96, 70, 54], [172, 68, 56], [134, 44, 40]]) },
  bigTrunk: { width: 90, height: 230, x: 24, y: 214, art: `<ellipse cx="45" cy="222" rx="44" ry="8" fill="#5d6b4e" opacity=".22"/><path d="M22 224q14-60 6-222h30q-6 160 12 222Z" fill="#a88a68" stroke="#7d6750" stroke-width="2.5"/><path d="M38 210q8-70 4-190M54 200q-4-40-2-90" fill="none" stroke="#8f7456" stroke-width="2.5" stroke-linecap="round"/>` },
  sign: { width: 194, height: 214, x: 186, y: 192, art: sign },
  lamp: { width: 64, height: 140, x: -30, y: 322, art: lampPost },
  lot: { width: 360, height: 74, x: 40, y: 380, art: lot },
} as const;
export type Scenery = keyof typeof sceneryArt;
export const sceneryKey = (name: Scenery) => `street-${name}`;
export function loadScenery(scene: Phaser.Scene) {
  for (const [name, { width, height, art }] of Object.entries(sceneryArt)) {
    const key = sceneryKey(name as Scenery); if (scene.textures.exists(key)) continue;
    loadSvg(scene, key, svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${art}</svg>`));
  }
}
/** Draws `name` with its top left corner at its own place, moved by `x`. */
export function scenery(scene: Phaser.Scene, name: Scenery, x = 0) {
  const art = sceneryArt[name];
  return scene.add.image(art.x + x, art.y, sceneryKey(name)).setOrigin(0).setDisplaySize(art.width, art.height);
}
/** Trees and street lamps take turns in the gaps between plots; the plaza has a tree behind its garden. */
const gaps = (plots: number, odd: number) => Array.from({ length: plots - 1 }, (_, n) => n + 1).filter(p => p % 2 === odd).map(plotStart);
export const streetTrees = (plots: number) => [560, ...gaps(plots, 1)];
/** The lamp itself; its hydrant stands to the right, still inside the gap. */
export const lampPosts = (plots: number) => [plotStart(0), ...gaps(plots, 0)].map(x => x - 12);
export function drawGround(scene: Phaser.Scene, plots: number) {
  const width = streetWidth(plots), g = scene.add.graphics();
  g.fillStyle(0xc9e5f0).fillRect(-10000, -10000, width + 20000, 10002).fillStyle(0x93a5aa).fillRect(-10000, 598, width + 20000, 10000);
  for (let x = -streetTile; x < width + streetTile; x += streetTile) scenery(scene, 'ground', x);
}
