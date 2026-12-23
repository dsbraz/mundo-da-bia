import type { BuildingModel } from '../domain/neighborhood-types';
import { doorway } from '../domain/doorway';
/** What every facade keeps clear of windows: the name plate over the door, the door's lamp and the mailbox (`outdoorTargets` rings and fills them). */
export const plate = { x: 137, y: 278, width: 166, height: 30 };
export const lamp = { x: 275, y: 390, width: 11, height: 20 };
export const mailbox = { x: 303, y: 405, width: 34, height: 25 };
/** Where the building's name is written, on its plate. */
export const facadeLabel = { x: plate.x + plate.width / 2, y: plate.y + plate.height / 2, width: 160 };
export const facadeRect = (x: number, y: number, w: number, h: number, fill: string, radius = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="#77817c" stroke-width="1.5"/>`;
export function facadeWindow(x: number, y: number, w: number, h: number) {
  return facadeRect(x - 4, y - 4, w + 8, h + 8, '#f7f1e4') + facadeRect(x, y, w, h, 'url(#glass)') + `<path d="M${x + w / 2} ${y}v${h}m${-w / 2} ${-h / 2}h${w}" fill="none" stroke="#f7f1e4" stroke-width="2"/>`
    + `<path d="M${x + 3} ${y + 3}h${w * .34}l-${w * .34} ${h * .6}Z" fill="#fff" opacity=".3"/>` + facadeRect(x - 7, y + h + 4, w + 14, 4, '#e3d7c0', 1);
}
export function institutionDoor(model: BuildingModel) {
  const d = doorway.facade;
  const glass = ['hospital', 'office', 'sports-club'].includes(model);
  const frame = model === 'fire-station' ? '#a55d50' : model === 'school' ? '#a08259' : '#66817c';
  let panels = '';
  for (const x of [d.x + 8, d.x + d.width / 2 + 3]) panels += facadeRect(x, d.y + 9, d.width / 2 - 11, d.height - 18, glass ? 'url(#glass)' : '#ced6c5');
  return facadeRect(d.x - 7, d.y - 7, d.width + 14, d.height + 7, '#f3eddd', 5) + facadeRect(d.x, d.y, d.width, d.height, frame, 2) + panels + `<path d="M${d.x + d.width / 2 - 8} ${d.y + d.height * .55}v24m16-24v24" stroke="#65716c" stroke-width="4" stroke-linecap="round"/>`;
}
