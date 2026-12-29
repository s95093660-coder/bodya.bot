// Одежда и внешность. Общий модуль: каталог нужен и клиенту, и серверу.
export interface Look {
  sex: 0 | 1; skin: number; hair: number; hairC: number; face: number;
  top: string; bottom: string; shoes: string; hat: string; acc: string;
}
export type Slot = 'top' | 'bottom' | 'shoes' | 'hat' | 'acc';
export interface Cloth { id: string; slot: Slot; name: string; style: string; c1: string; c2: string; price: number; pearl?: number; work?: boolean; season?: boolean }

const c = (id: string, slot: Slot, name: string, style: string, c1: string, c2: string, price: number, x: Partial<Cloth> = {}): Cloth => ({ id, slot, name, style, c1, c2, price, ...x });

export const CLOTHES: Cloth[] = [
  c('tee_white', 'top', 'Белая футболка', 'tee', '#f1f0ea', '#f1f0ea', 0),
  c('tee_coral', 'top', 'Коралловая футболка', 'tee', '#ff6a4d', '#ff6a4d', 1200),
  c('telnyashka', 'top', 'Тельняшка', 'stripe', '#f3f5f4', '#2b5b8f', 2400),
  c('shirt_blue', 'top', 'Голубая рубашка', 'shirt', '#9fc4e0', '#f4f4ef', 3500),
  c('shirt_palm', 'top', 'Рубашка «Курорт»', 'shirt', '#25a99c', '#ffd977', 4800),
  c('hoodie_grey', 'top', 'Серое худи', 'hoodie', '#7d868b', '#5f676b', 5200),
  c('hoodie_sun', 'top', 'Худи «Солнце»', 'hoodie', '#ffb52e', '#e08f14', 7900),
  c('bomber_navy', 'top', 'Бомбер «Гавань»', 'jacket', '#22384d', '#f0eee6', 14500),
  c('denim', 'top', 'Джинсовка', 'jacket', '#5b82a8', '#e9e6da', 12500),
  c('leather', 'top', 'Кожаная куртка', 'jacket', '#1d1c1e', '#cfd2d2', 39000),
  c('suit_black', 'top', 'Чёрный пиджак', 'suit', '#17191d', '#f6f6f3', 68000),
  c('suit_sand', 'top', 'Песочный пиджак', 'suit', '#c9ad7f', '#fbfaf5', 74000),
  c('parka_storm', 'top', 'Штормовка «Шквал»', 'hoodie', '#e8572e', '#17303b', 0, { pearl: 240 }),
  c('jacket_wave', 'top', 'Бомбер «Девятый вал»', 'jacket', '#0f7f86', '#ffd23f', 0, { pearl: 390 }),
  c('vest_port', 'top', 'Жилет грузчика', 'vest', '#ff8a1f', '#eef2a0', 0, { work: true }),
  c('vest_stri', 'top', 'Куртка «Стриж»', 'hoodie', '#ffd23f', '#1c1a12', 0, { work: true }),
  c('uni_police', 'top', 'Форма полиции', 'uniform', '#233a5c', '#dfe7ef', 0, { work: true }),
  c('uni_medic', 'top', 'Форма скорой', 'uniform', '#14857b', '#eef7f5', 0, { work: true }),
  c('uni_bus', 'top', 'Форма водителя', 'shirt', '#e7eef2', '#22384d', 0, { work: true }),
  c('season_reef', 'top', 'Худи «Риф»', 'hoodie', '#7a4fd0', '#25c2b7', 0, { season: true }),
  c('season_captain', 'top', 'Китель капитана', 'suit', '#f4f4ef', '#22384d', 0, { season: true }),

  c('jeans_blue', 'bottom', 'Синие джинсы', 'jeans', '#3f5f86', '#3f5f86', 0),
  c('jeans_black', 'bottom', 'Чёрные джинсы', 'jeans', '#24272b', '#24272b', 2900),
  c('sport_navy', 'bottom', 'Спортивные брюки', 'sport', '#1f2c3d', '#f3f3ee', 2600),
  c('chino_sand', 'bottom', 'Бежевые чинос', 'pants', '#b89a6c', '#b89a6c', 5400),
  c('shorts_aqua', 'bottom', 'Пляжные шорты', 'shorts', '#1fa79f', '#f3f3ee', 1800),
  c('shorts_denim', 'bottom', 'Джинсовые шорты', 'shorts', '#5b7fa6', '#5b7fa6', 2100),
  c('skirt_coral', 'bottom', 'Коралловая юбка', 'skirt', '#f0644b', '#f0644b', 3600),
  c('skirt_black', 'bottom', 'Чёрная юбка', 'skirt', '#1e2024', '#1e2024', 4200),
  c('pants_suit', 'bottom', 'Классические брюки', 'pants', '#1b1d22', '#1b1d22', 21000),
  c('pants_work', 'bottom', 'Рабочие брюки', 'pants', '#3a4149', '#3a4149', 0, { work: true }),

  c('sneak_white', 'shoes', 'Белые кеды', 'sneakers', '#eceae3', '#ff6a4d', 0),
  c('sneak_red', 'shoes', 'Красные кроссовки', 'sneakers', '#d8402b', '#ffffff', 3900),
  c('sneak_black', 'shoes', 'Чёрные кроссовки', 'sneakers', '#1f2225', '#e8e8e4', 4400),
  c('boots', 'shoes', 'Ботинки', 'boots', '#5a3b25', '#2c2019', 8900),
  c('oxford', 'shoes', 'Туфли', 'boots', '#17181b', '#0d0e10', 17000),
  c('sneak_neon', 'shoes', 'Кроссовки «Неон»', 'sneakers', '#25c2b7', '#ff5a3c', 0, { pearl: 150 }),

  c('none_hat', 'hat', 'Без головного убора', '', '#000000', '#000000', 0),
  c('cap_navy', 'hat', 'Кепка «17»', 'cap', '#22384d', '#ff5a3c', 1900),
  c('cap_white', 'hat', 'Белая кепка', 'cap', '#f1f0ea', '#25c2b7', 1900),
  c('beanie', 'hat', 'Шапка-бини', 'beanie', '#c8452f', '#c8452f', 2300),
  c('panama', 'hat', 'Панама', 'panama', '#e6d6b2', '#25a99c', 2700),
  c('captain', 'hat', 'Фуражка капитана', 'captain', '#f4f4ef', '#22384d', 26000),
  c('hardhat', 'hat', 'Каска', 'hardhat', '#ffb52e', '#ffb52e', 0, { work: true }),
  c('cap_police', 'hat', 'Фуражка полиции', 'captain', '#233a5c', '#17263d', 0, { work: true }),
  c('helmet', 'hat', 'Шлем', 'helmet', '#25c2b7', '#14181b', 0, { work: true }),
  c('crown_reef', 'hat', 'Корона «Риф»', 'crown', '#ffc44d', '#ff5a3c', 0, { season: true }),

  c('none_acc', 'acc', 'Без аксессуара', '', '#000000', '#000000', 0),
  c('shades', 'acc', 'Тёмные очки', 'shades', '#14181b', '#14181b', 3300),
  c('glasses', 'acc', 'Очки', 'glasses', '#2a2320', '#bcd4dc', 2800),
  c('backpack', 'acc', 'Рюкзак', 'backpack', '#2f5d57', '#e0a33c', 6400),
  c('chain', 'acc', 'Золотая цепь', 'chain', '#ffcf5a', '#ffcf5a', 95000),
];
export const CLOTH: Record<string, Cloth> = Object.fromEntries(CLOTHES.map((x) => [x.id, x]));
export const SKINS = ['#f3cfb3', '#e6b48f', '#cf9670', '#a56f4b', '#6f4630'];
export const HAIRS = ['Под машинку', 'Короткая', 'Набок', 'Длинные', 'Хвост', 'Кудри', 'Каре', 'Без волос'];
export const HAIR_COLORS = ['#2a1d16', '#5a3820', '#8c5a2e', '#c99a55', '#e8cf97', '#9a2f1c', '#7d8287', '#1f7f8a'];
export const FACES = ['Гладко выбрит', 'Щетина', 'Борода', 'Усы'];
export const DEFAULT_LOOK: Look = { sex: 0, skin: 1, hair: 1, hairC: 1, face: 0, top: 'tee_white', bottom: 'jeans_blue', shoes: 'sneak_white', hat: 'none_hat', acc: 'none_acc' };
const inR = (v: unknown, n: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : 0);
/** Приводит присланную внешность к допустимой. */
export function cleanLook(l: Partial<Look> | null | undefined): Look {
  const o = l ?? {}, slot = (k: Slot) => (typeof o[k] === 'string' && CLOTH[o[k] as string]?.slot === k ? (o[k] as string) : DEFAULT_LOOK[k]);
  return { sex: o.sex === 1 ? 1 : 0, skin: inR(o.skin, SKINS.length), hair: inR(o.hair, HAIRS.length), hairC: inR(o.hairC, HAIR_COLORS.length), face: inR(o.face, FACES.length), top: slot('top'), bottom: slot('bottom'), shoes: slot('shoes'), hat: slot('hat'), acc: slot('acc') };
}
