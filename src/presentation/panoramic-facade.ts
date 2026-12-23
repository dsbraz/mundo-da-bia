import type { BuildingModel } from '../domain/neighborhood-types';
import type { Palette } from '../domain/types';
import { palettes } from '../content/furnishings';
import { facadeRect as rect, facadeWindow as window, plate } from './facade-parts';
const colors: Record<BuildingModel, [string, string]> = {
  house: ['#ead8bd', '#809b98'], apartment: ['#d1dcca', '#7c968c'], shop: ['#edddbe', '#ce8e85'],
  hospital: ['#e9efe6', '#81afa8'], police: ['#d2d8dd', '#6c7f96'], office: ['#c5d9d2', '#526d6b'],
  'fire-station': ['#c4775f', '#8e4c43'], school: ['#e8ce93', '#a06f57'], stadium: ['#b9c4b5', '#799c9b'], 'sports-club': ['#dfd6b6', '#6b9b91'],
};
/** How far the drawn wall stands from the 440 plot's edges. */
const insets: Partial<Record<BuildingModel, number>> = { office: 70, hospital: 30, school: 31, 'fire-station': 36 };
/** Upper floors are lower than the ground floor, and roofs rise at most 54: three floors fit the street's view on a tablet, two on a phone. */
const upperFloor = 62;
export const roofTop = (floors: number) => 295 - (floors - 1) * upperFloor;
/** Where the school's bell hangs (W3L-27), beside the clock on the roof: in the morning it glows on the street (`day-night.ts`). */
export const schoolBellPoint = (floors: number) => ({ x: 310, y: roofTop(floors) - 30 });
interface Plan { model: BuildingModel; floors: number; top: number; inset: number; wall: string; trim: string }

export function panoramicFacade(model: BuildingModel, floors: number, market = false, color: Palette = 'original') {
  const [own, trim] = colors[model], wall = color === 'original' ? own : palettes[color].light;
  const plan: Plan = { model, floors, top: roofTop(floors), inset: insets[model] ?? 48, wall, trim };
  const { top, inset } = plan, width = 440 - inset * 2;
  const body = rect(inset, top, width, 447 - top, wall)
    + `<path d="M${inset + 3} ${top + 6}h${width - 6}" stroke="#fff8e6" stroke-width="3" opacity=".65"/><path d="M${440 - inset - 16} ${top}h16V447h-16Z" fill="#5d5a50" opacity=".09"/>`;
  return body + roofs[model](plan) + walls(plan) + (market ? marketFront(top) : '') + (model === 'shop' && !market ? awning(trim) : '')
    + rect(inset - 6, 434, width + 12, 13, '#b9b3a3', 2) + rect(plate.x, plate.y, plate.width, plate.height, '#f6edda');
}

/** The windows of each floor with what the building puts around them. */
function walls(plan: Plan) {
  if (plan.model === 'office') return glassWall(plan);
  const { model, floors, inset, trim } = plan, left = inset + 16, right = 440 - inset - 16 - 60;
  let art = model === 'fire-station' ? garage(right) : window(left, 322, 60, 58) + window(right, 322, 60, 58);
  if (model === 'house') art += flowers(left) + flowers(right);
  for (let level = 1; level < floors; level++) {
    const y = 295 - level * upperFloor + 11;
    art += rect(inset - 4, y + 48, 448 - inset * 2, 6, trim, 1) + window(left, y, 60, 36) + window(right, y, 60, 36);
    if (level > 1) art += window(190, y, 60, 36);
    if (model === 'apartment') art += balcony(left, y + 22, trim) + balcony(right, y + 22, trim);
  }
  return art;
}
function flowers(x: number) {
  let art = rect(x - 4, 390, 68, 11, '#c98f74', 2);
  for (let n = 0; n < 6; n++) art += `<circle cx="${x + 4 + n * 10.5}" cy="${388 - n % 2 * 3}" r="5" fill="${['#8fb087', '#e59a8d', '#8fb087', '#f2c866'][n % 4]}"/>`;
  return art;
}
function balcony(x: number, y: number, trim: string) {
  let bars = rect(x - 6, y + 20, 72, 6, trim, 1);
  for (let n = 0; n < 7; n++) bars += `<path d="M${x + n * 10} ${y}v20" stroke="${trim}" stroke-width="2"/>`;
  return bars + `<path d="M${x - 2} ${y}h64" stroke="${trim}" stroke-width="3"/>`;
}
/** The office is glass all over: a grid of panes, the middle ones giving way to the plate and the door. */
function glassWall({ floors, inset }: Plan) {
  const pane = (x: number, y: number, h: number) => rect(x, y, 55, h, 'url(#glass)', 1) + `<path d="M${x + 4} ${y + 4}h22l-22 ${h * .6}Z" fill="#fff" opacity=".3"/>`;
  const columns = [inset + 4, inset + 89, inset + 156, inset + 241];
  let art = '';
  for (const x of [columns[0]!, columns[3]!]) art += pane(x, 318, 62);
  for (let level = 1; level < floors; level++) columns.forEach((x, n) => { art += pane(x, 295 - level * upperFloor + 8, level === 1 ? n % 3 ? 26 : 46 : 48); });
  return art;
}
function garage(right: number) {
  let art = rect(52, 318, 116, 118, '#dcb095', 6);
  for (let y = 332; y < 432; y += 14) art += `<path d="M54 ${y}h112" stroke="#96574b" stroke-width="2"/>`;
  return art + window(right, 322, 60, 58);
}

const gable = ({ top, inset, trim }: Plan) => `<path d="M${inset - 15} ${top + 3}L220 ${top - 54} ${455 - inset} ${top + 3}Z" fill="${trim}" stroke="#6b6e66" stroke-width="2" stroke-linejoin="round"/>`
  + `<path d="M${inset + 14} ${top - 4}L220 ${top - 43} ${426 - inset} ${top - 4}" fill="none" stroke="#fff8e6" stroke-width="2.5" opacity=".45"/>`;
const parapet = ({ top, inset, trim }: Plan) => rect(inset - 8, top - 11, 456 - inset * 2, 16, trim, 2);
/** A round roof over the wall, its inside filled so no sky shows between them. */
const vault = ({ top, inset, wall, trim }: Plan) => `<path d="M${inset} ${top + 4}Q220 ${top - 80} ${440 - inset} ${top + 4}Z" fill="${wall}"/>`
  + `<path d="M${inset - 14} ${top + 5}Q220 ${top - 98} ${454 - inset} ${top + 5}l-8 14Q220 ${top - 70} ${inset - 6} ${top + 19}Z" fill="${trim}" stroke="#627b70" stroke-width="2"/>`;
const roofs: Record<BuildingModel, (plan: Plan) => string> = {
  house: plan => rect(318, plan.top - 50, 24, 40, '#bd9e80') + rect(314, plan.top - 53, 32, 7, '#a98767', 1) + gable(plan)
    + `<circle cx="220" cy="${plan.top - 28}" r="9" fill="#cfe4e0" stroke="#f7f1e4" stroke-width="3"/>`,
  apartment: plan => rect(286, plan.top - 48, 54, 30, '#b9a68e', 6) + `<path d="M294 ${plan.top - 18}v10m38-10v10" stroke="#77817c" stroke-width="4"/><path d="M110 ${plan.top - 10}v-40m-13 9h26m-20 10h14" stroke="#77817c" stroke-width="2.5"/>` + parapet(plan),
  shop: plan => `<path d="M112 ${plan.top - 8}v-22h30q78-44 156 0h30v22Z" fill="${plan.wall}" stroke="#77817c" stroke-width="1.5"/>` + parapet(plan),
  hospital: plan => parapet(plan) + rect(141, plan.top - 54, 158, 501 - plan.top, '#fbfaf2', 5) + rect(190, plan.top - 48, 60, 30, plan.trim, 7)
    + `<path d="M215 ${plan.top - 45}h10v7h7v10h-7v7h-10v-7h-7v-10h7Z" fill="#fdfcf4"/>`,
  police: plan => rect(144, plan.top + 3, 152, 444 - plan.top, '#ebe9dd', 1) + gable(plan)
    + [140, 288].map(x => rect(x, 308, 12, 128, '#9fadb3', 2) + rect(x - 4, 430, 20, 8, '#8c9aa1', 1)).join('')
    + `<path d="M205 ${plan.top - 42}h30v17q0 12-15 18-15-6-15-18Z" fill="#ecc873" stroke="#8c7e61" stroke-width="2"/><path d="m220 ${plan.top - 37} 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="#647b93"/>`,
  office: plan => rect(286, plan.top - 30, 54, 21, '#9caeab', 1) + `<path d="M118 ${plan.top - 8}v-44m-9 12h18" stroke="#66757a" stroke-width="3"/><circle cx="118" cy="${plan.top - 50}" r="3.5" fill="#e07a62"/>` + parapet(plan),
  'fire-station': plan => rect(52, plan.top - 48, 72, 52, plan.wall, 1) + rect(46, plan.top - 54, 84, 9, plan.trim, 1) + parapet(plan)
    + `<circle cx="88" cy="${plan.top - 28}" r="15" fill="#f6edda" stroke="#8e4c43" stroke-width="1.5"/><path d="M88 ${plan.top - 41}q11 9 9 18-3 8-9 8-8 0-9-8 0-6 4-9 1 4 4 4 3-6 1-13Z" fill="#ef8f3a"/>`,
  school: plan => `<path d="M${plan.inset - 14} ${plan.top + 4}l24-24h${392 - plan.inset * 2 + 28}l24 24Z" fill="${plan.trim}" stroke="#795e4b" stroke-width="2"/>`
    + rect(190, plan.top - 43, 60, 47, '#f3e4bb', 1) + `<path d="M182 ${plan.top - 42}L220 ${plan.top - 54} 258 ${plan.top - 42}Z" fill="#8a9d8b" stroke="#6c7e6f" stroke-width="2"/>`
    + `<circle cx="220" cy="${plan.top - 21}" r="15" fill="#fff5d8" stroke="#93846a" stroke-width="2.5"/><path d="M220 ${plan.top - 31}v10l7 5" fill="none" stroke="#6f796b" stroke-width="2.5"/>`
    + `<path d="M124 ${plan.top - 18}v-34h30l-8 9 8 9h-30" fill="#e07a62" stroke="#89745a" stroke-width="2"/>` + schoolBell(plan.top),
  stadium: plan => vault(plan) + [40, 372].map(x => `<path d="M${x + 14} ${plan.top + 4}v-40" stroke="#7d8d8b" stroke-width="5"/>` + rect(x, plan.top - 54, 28, 20, '#8fa3a0') + rect(x + 4, plan.top - 50, 8, 12, '#fbe9a9', 1) + rect(x + 16, plan.top - 50, 8, 12, '#fbe9a9', 1)).join('')
    + rect(176, plan.top - 53, 88, 32, '#526d68') + `<text x="220" y="${plan.top - 30}" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#f6e4a4">0 : 0</text>`,
  'sports-club': plan => vault(plan) + `<circle cx="220" cy="${plan.top - 33}" r="20" fill="#e3a765" stroke="#7a6a50" stroke-width="2"/><path d="M200 ${plan.top - 33}h40m-20-20v40m-14-34q12 14 0 28m28-28q-12 14 0 28" fill="none" stroke="#7a6a50" stroke-width="1.5"/>`,
};
function schoolBell(top: number) {
  return `<path d="M294 ${top - 16}v-22q16-14 32 0v22" fill="none" stroke="#89745a" stroke-width="3"/>`
    + `<path d="M310 ${top - 42}q-10 0-11 12l-1 7q-1 3-4 4h32q-3-1-4-4l-1-7q-1-12-11-12Z" fill="#f2b630" stroke="#8a6d3c" stroke-width="2"/>`
    + `<path d="M304 ${top - 28}q1-7 5-9" fill="none" stroke="#fff1c8" stroke-width="2"/><circle cx="310" cy="${top - 16}" r="3" fill="#d9a05b" stroke="#8a6d3c" stroke-width="1.5"/>`;
}
function awning(trim: string) {
  let art = '';
  for (let n = 0; n < 10; n++) art += `<path d="M${42 + n * 35.6} 296h35.6v15q-17.8 11-35.6 0Z" fill="${n % 2 ? '#fff1d8' : trim}" stroke="#9d7a6c" stroke-width="1"/>`;
  return art + rect(38, 291, 364, 7, trim, 2);
}
/** A market (W3L-21): a deep green-and-cream awning over the shop window and a sign with a full basket, read without words. */
function marketFront(top: number) {
  let art = '';
  for (let n = 0; n < 9; n++) art += `<path d="M${48 + n * 38} 294h38v16q-19 12-38 0Z" fill="${n % 2 ? '#fff1d8' : '#5f9b7a'}" stroke="#56705f" stroke-width="2"/>`;
  art += '<path d="M44 290h352v8H44Z" fill="#4c7d63" stroke="#56705f" stroke-width="2"/>';
  const sign = `<rect x="170" y="${top - 53}" width="100" height="40" rx="10" fill="#fff9dd" stroke="#56705f" stroke-width="2.5"/>`;
  const basket = `<path d="M196 ${top - 31}h48l-6 14h-36Z" fill="#d9a05b" stroke="#7a5a44" stroke-width="2"/><path d="M204 ${top - 31}q16-16 32 0" fill="none" stroke="#7a5a44" stroke-width="2"/>`;
  const fruit = `<circle cx="212" cy="${top - 34}" r="6" fill="#e8735a" stroke="#7a5a44" stroke-width="1.5"/><circle cx="226" cy="${top - 36}" r="6" fill="#f2b630" stroke="#7a5a44" stroke-width="1.5"/><path d="M234 ${top - 41}l10 4-10 4Z" fill="#ef8f3a" stroke="#7a5a44" stroke-width="1.5"/>`;
  return art + sign + fruit + basket;
}
