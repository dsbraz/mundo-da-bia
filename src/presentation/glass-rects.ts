import { hallShift } from './architecture-art';
export interface Rect { x: number; y: number; width: number; height: number }
/** The glass panes of an architecture drawing (its `url(#glass)` rectangles): the windows that light up or show the sky outside.
 *  `stairs`: where they land in a room with stairs. */
export function glassRects(svg: string, stairs = false): Rect[] {
  const shifted = stairs && svg.includes('<g transform="translate(250 0) scale(.75 1)">');
  return [...svg.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)" width="([\d.]+)" height="([\d.]+)"[^>]*fill="url\(#glass\)"/g)]
    .map(([, x, y, width, height]) => ({ x: Number(x), y: Number(y), width: Number(width), height: Number(height) }))
    .map(r => shifted ? { ...r, x: hallShift(r.x), width: r.width * .75 } : r);
}
