// Карта Прибойска: узлы и рёбра дорог, районы, достопримечательности. Ось X — восток, Z — юг (к морю).

export type RoadType = 'avenue' | 'street' | 'lane' | 'highway' | 'hill' | 'port';
export interface NodeDef { id: string; x: number; z: number; light?: boolean }
export interface EdgeDef { a: string; b: string; type: RoadType; name: string; via?: [number, number][]; swR?: number; swL?: number }

const n = (id: string, x: number, z: number, light = false): NodeDef => ({ id, x, z, light });

export const NODES: NodeDef[] = [
  // объездная
  n('h0', -716, -238), n('h1', -430, -300), n('h2', -285, -318), n('h3', 140, -326), n('h4', 285, -318), n('h5', 452, -292), n('h6', 716, -226),
  // Вокзальная
  n('a1', -430, -150), n('a2', -285, -165), n('a3', -140, -165), n('a4', 0, -160, true), n('a5', 140, -165), n('a6', 288, -165), n('a7', 436, -158),
  // Садовая
  n('b1', -446, -25), n('b2', -291, -42), n('b3', -140, -40), n('b4', 0, -40, true), n('b5', 140, -40), n('b6', 293, -44), n('b7', 444, -38),
  // Маячная
  n('c1', -456, 95), n('c2', -297, 88), n('c3', -140, 90), n('c4', 0, 90, true), n('c5', 140, 90), n('c6', 298, 84), n('c7', 450, 80),
  // Портовая
  n('d1', -452, 215), n('d2', -293, 218), n('d3', -140, 215), n('d4', 0, 215, true), n('d5', 140, 215), n('d6', 302, 208), n('d7', 452, 198),
  // Набережная
  n('e1', -470, 326), n('e2', -302, 348), n('e3', -140, 352), n('e4', 0, 350, true), n('e5', 140, 345), n('e6', 306, 328),
  // мыс с маяком
  n('l1', -596, 436),
  // порт
  n('p1', 560, 200), n('p2', 470, 330), n('p3', 600, 322),
  // горы
  n('m1', -432, -590), n('m2', 20, -588), n('m3', 392, -566),
];

export const EDGES: EdgeDef[] = [
  { a: 'h0', b: 'h1', type: 'highway', name: 'Объездное шоссе', via: [[-600, -262], [-510, -286]] },
  { a: 'h1', b: 'h2', type: 'highway', name: 'Объездное шоссе', via: [[-358, -311]] },
  { a: 'h2', b: 'h3', type: 'highway', name: 'Объездное шоссе', via: [[-140, -328], [0, -331]] },
  { a: 'h3', b: 'h4', type: 'highway', name: 'Объездное шоссе' },
  { a: 'h4', b: 'h5', type: 'highway', name: 'Объездное шоссе', via: [[372, -309]] },
  { a: 'h5', b: 'h6', type: 'highway', name: 'Объездное шоссе', via: [[545, -270], [635, -246]] },

  { a: 'a1', b: 'a2', type: 'street', name: 'ул. Вокзальная' }, { a: 'a2', b: 'a3', type: 'street', name: 'ул. Вокзальная' },
  { a: 'a3', b: 'a4', type: 'street', name: 'ул. Вокзальная' }, { a: 'a4', b: 'a5', type: 'street', name: 'ул. Вокзальная' },
  { a: 'a5', b: 'a6', type: 'street', name: 'ул. Вокзальная' }, { a: 'a6', b: 'a7', type: 'street', name: 'ул. Вокзальная' },

  { a: 'b1', b: 'b2', type: 'lane', name: 'пер. Рыбацкий', via: [[-368, -26]] }, { a: 'b2', b: 'b3', type: 'street', name: 'ул. Садовая' },
  { a: 'b3', b: 'b4', type: 'street', name: 'ул. Садовая' }, { a: 'b4', b: 'b5', type: 'street', name: 'ул. Садовая' },
  { a: 'b5', b: 'b6', type: 'street', name: 'ул. Садовая' }, { a: 'b6', b: 'b7', type: 'street', name: 'ул. Садовая' },

  { a: 'c1', b: 'c2', type: 'lane', name: 'ул. Дачная', via: [[-376, 80]] }, { a: 'c2', b: 'c3', type: 'street', name: 'ул. Маячная' },
  { a: 'c3', b: 'c4', type: 'street', name: 'ул. Маячная' }, { a: 'c4', b: 'c5', type: 'street', name: 'ул. Маячная' },
  { a: 'c5', b: 'c6', type: 'street', name: 'ул. Маячная' }, { a: 'c6', b: 'c7', type: 'street', name: 'ул. Маячная' },

  { a: 'd1', b: 'd2', type: 'street', name: 'ул. Портовая' }, { a: 'd2', b: 'd3', type: 'street', name: 'ул. Портовая' },
  { a: 'd3', b: 'd4', type: 'street', name: 'ул. Портовая' }, { a: 'd4', b: 'd5', type: 'street', name: 'ул. Портовая' },
  { a: 'd5', b: 'd6', type: 'street', name: 'ул. Портовая' }, { a: 'd6', b: 'd7', type: 'street', name: 'ул. Портовая' },

  // у Набережной южный тротуар широкий — это променад
  { a: 'e1', b: 'e2', type: 'street', name: 'Набережная', via: [[-385, 341]], swR: 9 }, { a: 'e2', b: 'e3', type: 'street', name: 'Набережная', swR: 9 },
  { a: 'e3', b: 'e4', type: 'street', name: 'Набережная', swR: 9 }, { a: 'e4', b: 'e5', type: 'street', name: 'Набережная', swR: 9 },
  { a: 'e5', b: 'e6', type: 'street', name: 'Набережная', via: [[225, 339]], swR: 9 },

  { a: 'h1', b: 'a1', type: 'street', name: 'ул. Дачная' }, { a: 'a1', b: 'b1', type: 'lane', name: 'ул. Дачная', via: [[-432, -88]] },
  { a: 'b1', b: 'c1', type: 'lane', name: 'ул. Дачная' }, { a: 'c1', b: 'd1', type: 'lane', name: 'ул. Дачная' }, { a: 'd1', b: 'e1', type: 'street', name: 'ул. Дачная' },

  { a: 'h2', b: 'a2', type: 'street', name: 'ул. Матросская' }, { a: 'a2', b: 'b2', type: 'street', name: 'ул. Матросская' }, { a: 'b2', b: 'c2', type: 'street', name: 'ул. Матросская' },
  { a: 'c2', b: 'd2', type: 'street', name: 'ул. Матросская' }, { a: 'd2', b: 'e2', type: 'street', name: 'ул. Матросская' },

  { a: 'a3', b: 'b3', type: 'street', name: 'ул. Якорная' }, { a: 'b3', b: 'c3', type: 'street', name: 'ул. Якорная' }, { a: 'c3', b: 'd3', type: 'street', name: 'ул. Якорная' }, { a: 'd3', b: 'e3', type: 'street', name: 'ул. Якорная' },

  { a: 'a4', b: 'b4', type: 'avenue', name: 'Проспект Прибоя' }, { a: 'b4', b: 'c4', type: 'avenue', name: 'Проспект Прибоя' }, { a: 'c4', b: 'd4', type: 'avenue', name: 'Проспект Прибоя' }, { a: 'd4', b: 'e4', type: 'avenue', name: 'Проспект Прибоя' },

  { a: 'a5', b: 'b5', type: 'street', name: 'ул. Парусная' }, { a: 'b5', b: 'c5', type: 'street', name: 'ул. Парусная' }, { a: 'c5', b: 'd5', type: 'street', name: 'ул. Парусная' }, { a: 'd5', b: 'e5', type: 'street', name: 'ул. Парусная' },

  { a: 'h4', b: 'a6', type: 'street', name: 'ул. Заводская' }, { a: 'a6', b: 'b6', type: 'street', name: 'ул. Заводская' }, { a: 'b6', b: 'c6', type: 'street', name: 'ул. Заводская' }, { a: 'c6', b: 'd6', type: 'street', name: 'ул. Заводская' }, { a: 'd6', b: 'e6', type: 'street', name: 'ул. Заводская' },

  { a: 'h5', b: 'a7', type: 'port', name: 'Портовый тракт' }, { a: 'a7', b: 'b7', type: 'port', name: 'Портовый тракт' }, { a: 'b7', b: 'c7', type: 'port', name: 'Портовый тракт' }, { a: 'c7', b: 'd7', type: 'port', name: 'Портовый тракт' },
  { a: 'd7', b: 'p1', type: 'port', name: 'Грузовой проезд' }, { a: 'd7', b: 'p2', type: 'port', name: 'Причальная' }, { a: 'p2', b: 'p3', type: 'port', name: 'Причальная' }, { a: 'p1', b: 'p3', type: 'port', name: 'Грузовой проезд', via: [[592, 222]] },
  { a: 'e6', b: 'p2', type: 'port', name: 'Причальная', via: [[390, 326]] },

  { a: 'e1', b: 'l1', type: 'hill', name: 'Дорога к маяку', via: [[-528, 340], [-566, 382]] },
  { a: 'h2', b: 'm1', type: 'hill', name: 'Серпантин', via: [[-296, -368], [-336, -404], [-398, -418], [-420, -446], [-392, -474], [-312, -478], [-262, -496], [-258, -530], [-300, -552], [-368, -566]] },
  { a: 'm1', b: 'm2', type: 'hill', name: 'Горная дорога', via: [[-392, -622], [-300, -628], [-200, -600], [-96, -614]] },
  { a: 'm2', b: 'm3', type: 'hill', name: 'Горная дорога', via: [[120, -622], [214, -606], [300, -626], [364, -604]] },
  { a: 'm3', b: 'h4', type: 'hill', name: 'Серпантин', via: [[424, -528], [408, -486], [330, -478], [292, -452], [312, -418], [376, -404], [388, -376], [330, -352]] },
];

export const ROAD: Record<RoadType, { w: number; lanes: number; sw: number; med: number; speed: number }> = {
  avenue: { w: 18, lanes: 2, sw: 5.5, med: 4, speed: 14 },
  highway: { w: 15, lanes: 2, sw: 0, med: 0, speed: 20 },
  street: { w: 8.6, lanes: 1, sw: 3.2, med: 0, speed: 11 },
  lane: { w: 6.8, lanes: 1, sw: 1.8, med: 0, speed: 8 },
  port: { w: 10, lanes: 1, sw: 2.2, med: 0, speed: 11 },
  hill: { w: 8, lanes: 1, sw: 0, med: 0, speed: 12 },
};

export type District = 'panel5' | 'panel9' | 'stalin' | 'modern' | 'private' | 'industry' | 'park' | 'resort' | 'civic' | 'garages' | 'mall';
/** Кварталы: ключ — «колонка:ряд» сетки между узлами. */
export const BLOCKS: { c: [string, string, string, string]; kind: District; name: string }[] = [
  { c: ['a1', 'a2', 'b2', 'b1'], kind: 'private', name: 'Дачный посёлок' }, { c: ['a2', 'a3', 'b3', 'b2'], kind: 'panel5', name: 'Матросская слобода' },
  { c: ['a3', 'a4', 'b4', 'b3'], kind: 'stalin', name: 'Центр' }, { c: ['a4', 'a5', 'b5', 'b4'], kind: 'stalin', name: 'Центр' },
  { c: ['a5', 'a6', 'b6', 'b5'], kind: 'panel9', name: 'Парусный' }, { c: ['a6', 'a7', 'b7', 'b6'], kind: 'industry', name: 'Промзона' },
  { c: ['b1', 'b2', 'c2', 'c1'], kind: 'private', name: 'Дачный посёлок' }, { c: ['b2', 'b3', 'c3', 'c2'], kind: 'panel9', name: 'Матросская слобода' },
  { c: ['b3', 'b4', 'c4', 'c3'], kind: 'park', name: 'Парк Моряков' }, { c: ['b4', 'b5', 'c5', 'c4'], kind: 'civic', name: 'Площадь Ветров' },
  { c: ['b5', 'b6', 'c6', 'c5'], kind: 'mall', name: 'Парусный' }, { c: ['b6', 'b7', 'c7', 'c6'], kind: 'industry', name: 'Промзона' },
  { c: ['c1', 'c2', 'd2', 'd1'], kind: 'private', name: 'Дачный посёлок' }, { c: ['c2', 'c3', 'd3', 'd2'], kind: 'panel5', name: 'Матросская слобода' },
  { c: ['c3', 'c4', 'd4', 'd3'], kind: 'stalin', name: 'Центр' }, { c: ['c4', 'c5', 'd5', 'd4'], kind: 'stalin', name: 'Центр' },
  { c: ['c5', 'c6', 'd6', 'd5'], kind: 'modern', name: 'Новый берег' }, { c: ['c6', 'c7', 'd7', 'd6'], kind: 'garages', name: 'Гаражи «Волна»' },
  { c: ['d1', 'd2', 'e2', 'e1'], kind: 'resort', name: 'Курортный' }, { c: ['d2', 'd3', 'e3', 'e2'], kind: 'modern', name: 'Курортный' },
  { c: ['d3', 'd4', 'e4', 'e3'], kind: 'stalin', name: 'Старый город' }, { c: ['d4', 'd5', 'e5', 'e4'], kind: 'stalin', name: 'Старый город' },
  { c: ['d5', 'd6', 'e6', 'e5'], kind: 'modern', name: 'Новый берег' }, { c: ['d6', 'd7', 'p2', 'e6'], kind: 'industry', name: 'Портовые склады' },
];

/** Линия Набережной: z дороги в зависимости от x. */
const EMB: [number, number][] = [[-760, 300], [-470, 326], [-385, 341], [-302, 348], [-140, 352], [0, 350], [140, 345], [225, 339], [306, 328], [390, 326], [470, 330], [760, 330]];
export function embZ(x: number): number {
  for (let i = 1; i < EMB.length; i++) if (x <= EMB[i][0]) { const [x0, z0] = EMB[i - 1], [x1, z1] = EMB[i]; return z0 + ((x - x0) / (x1 - x0)) * (z1 - z0); }
  return EMB[EMB.length - 1][1];
}
/** Подпорная стенка променада: край набережной над пляжем. */
export const WALL_OFF = 4.3 + 9 + 0.6;
export const PROM_X: [number, number] = [-446, 318];
/** Причальная стенка порта. */
export const QUAY = { x0: 326, x1: 646, z: 404, y: 3.4 };
export const PIER = { x: 0, z0: 363.6, z1: 520, w: 7, y: 3.7 };
/** Мостки марины: x каждого. */
export const JETTIES = [196, 240, 284];
export const LIGHTHOUSE = { x: -626, z: 498 };
export const WHEEL = { x: -96, z: 386 };
