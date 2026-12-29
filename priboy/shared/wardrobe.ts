// Одежда, причёски и готовые скины. Общий модуль: каталог нужен и клиенту, и серверу.
export interface Look {
  sex: 0 | 1; skin: number; hair: number; hairC: number; face: number; /** Черты лица. */ shape: number;
  top: string; bottom: string; shoes: string; hat: string; acc: string;
}
export type Slot = 'top' | 'bottom' | 'shoes' | 'hat' | 'acc';
/** work — форма, season — сезон, set — только в составе скина. */
export interface Cloth { id: string; slot: Slot; name: string; style: string; c1: string; c2: string; price: number; pearl?: number; work?: boolean; season?: boolean; set?: boolean }

const c = (id: string, slot: Slot, name: string, style: string, c1: string, c2: string, price: number, x: Partial<Cloth> = {}): Cloth => ({ id, slot, name, style, c1, c2, price, ...x });
const set = { set: true }, work = { work: true }, season = { season: true };

export const CLOTHES: Cloth[] = [
  c('tee_white', 'top', 'Белая футболка', 'tee', '#ecebe5', '#ecebe5', 0),
  c('tee_black', 'top', 'Чёрная футболка', 'tee', '#26282b', '#26282b', 900),
  c('tee_coral', 'top', 'Коралловая футболка', 'tee', '#e0664c', '#e0664c', 1200),
  c('tee_olive', 'top', 'Оливковая футболка', 'tee', '#6c7355', '#6c7355', 1200),
  c('tee_wave', 'top', 'Футболка «Волна»', 'print', '#e9e6dc', '#1f8f92', 2600),
  c('tee_night', 'top', 'Футболка «Ночной порт»', 'print', '#23272e', '#e8a23c', 2900),
  c('telnyashka', 'top', 'Тельняшка', 'stripe', '#eef0ee', '#2f5580', 2400),
  c('shirt_blue', 'top', 'Голубая рубашка', 'shirt', '#a9c3d8', '#f1f1ec', 3500),
  c('shirt_white', 'top', 'Белая рубашка', 'shirt', '#eeeeea', '#d9dcdc', 3900),
  c('shirt_palm', 'top', 'Рубашка «Курорт»', 'palm', '#2b9188', '#f3d48a', 4800),
  c('shirt_sunset', 'top', 'Рубашка «Закат»', 'palm', '#c9553f', '#f7dcb0', 5200),
  c('hoodie_grey', 'top', 'Серое худи', 'hoodie', '#858b8e', '#6a7073', 5200),
  c('hoodie_black', 'top', 'Чёрное худи', 'hoodie', '#2a2c30', '#3b3e43', 5500),
  c('hoodie_sun', 'top', 'Худи «Солнце»', 'hoodie', '#dda03a', '#b97c1d', 7900),
  c('hoodie_tide', 'top', 'Худи «Прилив»', 'hoodieprint', '#2d4a5c', '#e7e3d6', 8900),
  c('track_red', 'top', 'Красная олимпийка', 'track', '#a92f2b', '#efece4', 6400),
  c('track_navy', 'top', 'Синяя олимпийка', 'track', '#25364e', '#efece4', 6400),
  c('bomber_navy', 'top', 'Бомбер «Гавань»', 'jacket', '#2a3c52', '#ece9df', 14500),
  c('bomber_olive', 'top', 'Бомбер «Док 9»', 'jacket', '#5d6146', '#2b2c25', 14500),
  c('denim', 'top', 'Джинсовка', 'denim', '#66809b', '#e5e1d3', 12500),
  c('denim_black', 'top', 'Чёрная джинсовка', 'denim', '#33363b', '#8d8f92', 13500),
  c('puffer_red', 'top', 'Красный пуховик', 'puffer', '#a93b32', '#2a2c30', 24000),
  c('puffer_black', 'top', 'Чёрный пуховик', 'puffer', '#2b2d31', '#e5a03a', 26000),
  c('leather', 'top', 'Кожаная куртка', 'leather', '#262527', '#c9cbcb', 39000),
  c('leather_tan', 'top', 'Рыжая кожанка', 'leather', '#7d5133', '#e2cfa9', 42000),
  c('suit_black', 'top', 'Чёрный пиджак', 'suit', '#202227', '#f1f1ed', 68000),
  c('suit_sand', 'top', 'Песочный пиджак', 'suit', '#bda37b', '#f5f3ec', 74000),
  c('suit_navy', 'top', 'Синий пиджак', 'suit', '#2b3a55', '#eef1f4', 72000),
  c('parka_storm', 'top', 'Штормовка «Шквал»', 'storm', '#cf5a34', '#1f3440', 0, { pearl: 240 }),
  c('jacket_wave', 'top', 'Бомбер «Девятый вал»', 'jacket', '#17686d', '#efc24a', 0, { pearl: 390 }),

  c('vest_port', 'top', 'Жилет грузчика', 'vest', '#e07a26', '#e3e79c', 0, work),
  c('vest_stri', 'top', 'Куртка «Стриж»', 'storm', '#e3b431', '#24231d', 0, work),
  c('uni_police', 'top', 'Форма полиции', 'police', '#2b3b58', '#dfe5ec', 0, work),
  c('uni_medic', 'top', 'Форма скорой', 'medic', '#1f7c74', '#eef5f3', 0, work),
  c('uni_bus', 'top', 'Форма водителя', 'shirt', '#dfe7ec', '#2a3c52', 0, work),
  c('uni_fire', 'top', 'Боёвка пожарного', 'storm', '#3a3d3c', '#d9e05a', 0, work),
  c('overall_blue', 'top', 'Комбинезон механика', 'overall', '#3c5670', '#d8dee2', 0, work),
  c('season_reef', 'top', 'Худи «Риф»', 'hoodieprint', '#6a4db0', '#35c4b6', 0, season),
  c('season_captain', 'top', 'Китель капитана', 'suit', '#ecebe4', '#2a3c52', 0, season),
  c('santa_coat', 'top', 'Шуба Деда Мороза', 'santa', '#a52a2b', '#f3f1ec', 0, set),
  c('shadow_top', 'top', 'Куртка «Тень»', 'shadow', '#26282c', '#3f444a', 0, set),
  c('leather_red', 'top', 'Гоночная кожанка', 'leather', '#9c2b27', '#efece4', 0, set),
  c('puffer_gold', 'top', 'Золотой пуховик', 'puffer', '#c79a42', '#1f1d1a', 0, set),
  c('jacket_neon', 'top', 'Бомбер «Неон»', 'jacket', '#2a2440', '#4fe0c8', 0, set),
  c('space_top', 'top', 'Скафандр', 'overall', '#e6e7e6', '#d9603f', 0, set),
  c('rally_top', 'top', 'Комбинезон «Ралли»', 'overall', '#a8302b', '#efece4', 0, set),
  c('suit_wine', 'top', 'Бархатный пиджак', 'suit', '#5c2130', '#26262a', 0, set),
  c('track_gold', 'top', 'Олимпийка чемпиона', 'track', '#23252a', '#cfa64c', 0, set),
  c('shirt_pearl', 'top', 'Рубашка «Перламутр»', 'palm', '#8c6fb0', '#f4d7e4', 0, set),

  c('jeans_blue', 'bottom', 'Синие джинсы', 'jeans', '#52667f', '#52667f', 0),
  c('jeans_light', 'bottom', 'Светлые джинсы', 'jeans', '#8397a9', '#8397a9', 2700),
  c('jeans_black', 'bottom', 'Чёрные джинсы', 'jeans', '#2d3034', '#2d3034', 2900),
  c('sport_navy', 'bottom', 'Спортивные брюки', 'sport', '#273449', '#efece4', 2600),
  c('sport_black', 'bottom', 'Чёрные треники', 'sport', '#27292d', '#efece4', 2600),
  c('sport_grey', 'bottom', 'Серые джоггеры', 'sport', '#80868a', '#5f6569', 2900),
  c('chino_sand', 'bottom', 'Бежевые чинос', 'pants', '#ac9470', '#ac9470', 5400),
  c('cargo_olive', 'bottom', 'Карго хаки', 'cargo', '#6a6c50', '#6a6c50', 5900),
  c('cargo_black', 'bottom', 'Чёрные карго', 'cargo', '#2e3034', '#2e3034', 6200),
  c('shorts_aqua', 'bottom', 'Пляжные шорты', 'shorts', '#2f938c', '#efece4', 1800),
  c('shorts_coral', 'bottom', 'Коралловые шорты', 'shorts', '#d0614a', '#efece4', 1800),
  c('shorts_denim', 'bottom', 'Джинсовые шорты', 'shortsj', '#6a8199', '#6a8199', 2100),
  c('skirt_coral', 'bottom', 'Коралловая юбка', 'skirt', '#d8644e', '#d8644e', 3600),
  c('skirt_black', 'bottom', 'Чёрная юбка', 'skirt', '#27292d', '#27292d', 4200),
  c('skirt_denim', 'bottom', 'Юбка «Деним»', 'skirt', '#5f7690', '#5f7690', 4600),
  c('pants_suit', 'bottom', 'Классические брюки', 'pants', '#212328', '#212328', 21000),
  c('pants_navy', 'bottom', 'Синие брюки', 'pants', '#2b3a55', '#2b3a55', 21000),
  c('pants_sand', 'bottom', 'Песочные брюки', 'pants', '#bda37b', '#bda37b', 23000),
  c('pants_work', 'bottom', 'Рабочие брюки', 'cargo', '#454c54', '#454c54', 0, work),
  c('pants_fire', 'bottom', 'Брюки пожарного', 'cargo', '#3a3d3c', '#d9e05a', 0, work),
  c('overall_pants', 'bottom', 'Низ комбинезона', 'pants', '#3c5670', '#3c5670', 0, work),
  c('santa_pants', 'bottom', 'Штаны Деда Мороза', 'pants', '#a52a2b', '#a52a2b', 0, set),
  c('space_pants', 'bottom', 'Низ скафандра', 'cargo', '#e2e3e2', '#e2e3e2', 0, set),
  c('rally_pants', 'bottom', 'Брюки «Ралли»', 'sport', '#a8302b', '#efece4', 0, set),
  c('sport_gold', 'bottom', 'Брюки чемпиона', 'sport', '#23252a', '#cfa64c', 0, set),
  c('sport_neon', 'bottom', 'Брюки «Неон»', 'sport', '#2a2440', '#4fe0c8', 0, set),

  c('sneak_white', 'shoes', 'Белые кеды', 'sneakers', '#e9e7e0', '#d9634c', 0),
  c('sneak_red', 'shoes', 'Красные кроссовки', 'sneakers', '#b93a2e', '#f1efe8', 3900),
  c('sneak_black', 'shoes', 'Чёрные кроссовки', 'sneakers', '#292c30', '#e4e4e0', 4400),
  c('sneak_navy', 'shoes', 'Синие кроссовки', 'sneakers', '#30466a', '#e4e4e0', 4100),
  c('boots', 'shoes', 'Ботинки', 'boots', '#6b4830', '#2f241d', 8900),
  c('boots_black', 'shoes', 'Чёрные ботинки', 'boots', '#2a2a2c', '#1c1c1e', 9400),
  c('oxford', 'shoes', 'Туфли', 'oxford', '#232327', '#141416', 17000),
  c('oxford_tan', 'shoes', 'Рыжие туфли', 'oxford', '#7e4f2e', '#2a1c12', 18000),
  c('sneak_neon', 'shoes', 'Кроссовки «Неон»', 'sneakers', '#25c2b7', '#ff5a3c', 0, { pearl: 150 }),
  c('sneak_gold', 'shoes', 'Золотые кроссовки', 'sneakers', '#c79a42', '#f1efe8', 0, set),
  c('boots_white', 'shoes', 'Белые ботинки', 'boots', '#e4e5e4', '#9da2a4', 0, set),

  c('none_hat', 'hat', 'Без головного убора', '', '#000000', '#000000', 0),
  c('cap_navy', 'hat', 'Кепка «17»', 'cap', '#2a3c52', '#e0664c', 1900),
  c('cap_white', 'hat', 'Белая кепка', 'cap', '#ecebe5', '#2f938c', 1900),
  c('cap_black', 'hat', 'Чёрная кепка', 'cap', '#26282b', '#e5a03a', 2100),
  c('beanie', 'hat', 'Шапка-бини', 'beanie', '#a9432f', '#f1ede2', 2300),
  c('beanie_black', 'hat', 'Чёрная бини', 'beanie', '#292b2f', '#d9634c', 2300),
  c('panama', 'hat', 'Панама', 'panama', '#dccfae', '#2f938c', 2700),
  c('flatcap', 'hat', 'Кепка-восьмиклинка', 'flat', '#5b5750', '#39362f', 3400),
  c('captain', 'hat', 'Фуражка капитана', 'captain', '#ecebe4', '#2a3c52', 26000),
  c('hardhat', 'hat', 'Каска', 'hardhat', '#e2a534', '#e2a534', 0, work),
  c('hardhat_red', 'hat', 'Каска пожарного', 'hardhat', '#b2362c', '#efece4', 0, work),
  c('cap_police', 'hat', 'Фуражка полиции', 'captain', '#2b3b58', '#1c2738', 0, work),
  c('cap_mech', 'hat', 'Кепка механика', 'cap', '#3c5670', '#e2a534', 0, work),
  c('helmet', 'hat', 'Шлем', 'helmet', '#2f9d94', '#1c2024', 0, work),
  c('helmet_red', 'hat', 'Гоночный шлем', 'helmet', '#a8302b', '#efece4', 0, set),
  c('helmet_white', 'hat', 'Шлем скафандра', 'helmet', '#e6e7e6', '#d9603f', 0, set),
  c('mask_black', 'hat', 'Балаклава', 'mask', '#212326', '#212326', 9000),
  c('santa_hat', 'hat', 'Шапка Деда Мороза', 'santahat', '#a52a2b', '#f3f1ec', 0, set),
  c('crown_reef', 'hat', 'Корона «Риф»', 'crown', '#e9b650', '#d9634c', 0, season),

  c('none_acc', 'acc', 'Без аксессуара', '', '#000000', '#000000', 0),
  c('shades', 'acc', 'Тёмные очки', 'shades', '#17191c', '#101418', 3300),
  c('glasses', 'acc', 'Очки', 'glasses', '#2f2723', '#bcd4dc', 2800),
  c('bag', 'acc', 'Сумка через плечо', 'bag', '#2a2c30', '#8d9195', 4900),
  c('backpack', 'acc', 'Рюкзак', 'backpack', '#3a5f58', '#d9a441', 6400),
  c('backpack_black', 'acc', 'Чёрный рюкзак', 'backpack', '#292b2f', '#c94f3a', 6400),
  c('phones', 'acc', 'Наушники', 'phones', '#26282b', '#d9634c', 7900),
  c('gloves', 'acc', 'Чёрные перчатки', 'gloves', '#242528', '#242528', 3800),
  c('chain', 'acc', 'Золотая цепь', 'chain', '#e8bb56', '#e8bb56', 95000),
  c('chain_silver', 'acc', 'Серебряная цепь', 'chain', '#cfd5d8', '#cfd5d8', 38000),
];
export const CLOTH: Record<string, Cloth> = Object.fromEntries(CLOTHES.map((x) => [x.id, x]));

/** Готовый образ одной покупкой. rar: 0 обычный, 1 редкий, 2 эпический, 3 легендарный. */
export interface Skin { id: string; name: string; about: string; rar: 0 | 1 | 2 | 3; top: string; bottom: string; shoes: string; hat: string; acc: string; price: number; pearl?: number }
const s = (id: string, name: string, about: string, rar: 0 | 1 | 2 | 3, parts: string, price: number, pearl?: number): Skin => { const [top, bottom, shoes, hat, acc] = parts.split(' '); return { id, name, about, rar, top, bottom, shoes, hat, acc, price, pearl }; };
export const RARITY = [{ name: 'Обычный', c: '#9fb4c2' }, { name: 'Редкий', c: '#57b0ff' }, { name: 'Эпический', c: '#b98bff' }, { name: 'Легендарный', c: '#ffb52e' }];
export const SKIN_SETS: Skin[] = [
  s('yard', 'Свой во дворе', 'Олимпийка, треники, семечки в кармане', 0, 'track_red sport_black sneak_white cap_black none_acc', 9900),
  s('resort', 'Курортник', 'Отпуск длиной в лето', 0, 'shirt_palm shorts_aqua sneak_white panama shades', 11500),
  s('student', 'Первокурсник', 'Пара в девять, пляж в десять', 0, 'hoodie_tide jeans_light sneak_navy none_hat backpack', 16900),
  s('docker', 'Докер', 'Крепкий чай и крепкие рукавицы', 0, 'bomber_olive cargo_olive boots beanie_black gloves', 28900),
  s('skate', 'Доска и ветер', 'Асфальт на набережной гладкий не везде', 0, 'tee_night shorts_denim sneak_red cap_white bag', 13500),
  s('oldtown', 'Старый город', 'Восьмиклинка и характер', 1, 'denim chino_sand oxford_tan flatcap glasses', 34900),
  s('biker', 'Байкер', 'Дорога пахнет бензином и морем', 1, 'leather jeans_black boots_black none_hat gloves', 49900),
  s('winter', 'Полярник', 'Мёрзнуть отменяется', 1, 'puffer_red cargo_black boots_black beanie backpack_black', 39900),
  s('dj', 'Диджей', 'Держит весь пляж на одном бите', 1, 'hoodie_black sport_black sneak_neon cap_black phones', 0, 220),
  s('office', 'Деловой', 'Встреча в десять, яхта в шесть', 1, 'suit_navy pants_navy oxford none_hat glasses', 84900),
  s('detective', 'Частный сыщик', 'Знает, кто взял ракушку', 1, 'suit_sand pants_sand oxford_tan flatcap none_acc', 92900),
  s('boss', 'Хозяин набережной', 'Ему держат столик у воды', 2, 'suit_black pants_suit oxford none_hat chain', 169000),
  s('rally', 'Гонщик', 'Комбинезон, шлем и ноль сомнений', 2, 'rally_top rally_pants sneak_white helmet_red none_acc', 0, 390),
  s('moto', 'Красная стрела', 'Мотокуртка с белым кантом', 2, 'leather_red jeans_black boots_black helmet_red gloves', 0, 420),
  s('shadow', 'Тень', 'Его видели все и не видел никто', 2, 'shadow_top cargo_black sneak_black mask_black bag', 0, 450),
  s('velvet', 'Бархатный сезон', 'Вечер, оркестр, шампанское', 2, 'suit_wine pants_suit oxford none_hat shades', 0, 460),
  s('pearl', 'Перламутр', 'Рубашка цвета раковины', 2, 'shirt_pearl shorts_denim sneak_white panama shades', 0, 340),
  s('champion', 'Чемпион', 'Чёрное с золотом', 2, 'track_gold sport_gold sneak_gold none_hat chain', 0, 520),
  s('neon', 'Неоновая волна', 'Светится даже в пасмурный день', 2, 'jacket_neon sport_neon sneak_neon none_hat phones', 0, 490),
  s('gold', 'Золотой берег', 'Дороже только яхта', 3, 'puffer_gold sport_black sneak_gold cap_black chain', 0, 790),
  s('cosmo', 'Космонавт', 'До орбиты восемь минут', 3, 'space_top space_pants boots_white helmet_white none_acc', 0, 890),
  s('frost', 'Дед Мороз', 'Прилетел отдохнуть после праздников', 3, 'santa_coat santa_pants boots_black santa_hat none_acc', 0, 690),
];
export const SKIN_SET: Record<string, Skin> = Object.fromEntries(SKIN_SETS.map((x) => [x.id, x]));
export const SLOTS: Slot[] = ['top', 'bottom', 'shoes', 'hat', 'acc'];
/** Надевает готовый образ, оставляя лицо и причёску. */
export const wearSkin = (l: Look, k: Skin): Look => ({ ...l, top: k.top, bottom: k.bottom, shoes: k.shoes, hat: k.hat, acc: k.acc });

export const SKINS = ['#f2cdbb', '#e0b096', '#c98f72', '#a87256', '#875a45'];
export const HAIRS = ['Под машинку', 'Короткая', 'Набок', 'Длинные', 'Хвост', 'Кудри', 'Каре', 'Без волос', 'Зачёс назад', 'Пучок', 'Косички'];
export const HAIR_COLORS = ['#2a1d16', '#5a3820', '#8c5a2e', '#c99a55', '#e8cf97', '#8f4528', '#7d8287', '#1f7f8a'];
export const SHAPES = ['Мягкие', 'Скулы', 'Широкие', 'Острые', 'Курносые', 'Крупные'];
export const FACES = ['Гладко выбрит', 'Щетина', 'Борода', 'Усы'];
export const DEFAULT_LOOK: Look = { sex: 0, skin: 1, hair: 1, hairC: 1, face: 0, shape: 0, top: 'tee_white', bottom: 'jeans_blue', shoes: 'sneak_white', hat: 'none_hat', acc: 'none_acc' };
const inR = (v: unknown, n: number) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < n ? (v as number) : 0);
/** Приводит присланную внешность к допустимой. */
export function cleanLook(l: Partial<Look> | null | undefined): Look {
  const o = l ?? {}, slot = (k: Slot) => (typeof o[k] === 'string' && Object.hasOwn(CLOTH, o[k] as string) && CLOTH[o[k] as string].slot === k ? (o[k] as string) : DEFAULT_LOOK[k]);
  return { sex: o.sex === 1 ? 1 : 0, skin: inR(o.skin, SKINS.length), hair: inR(o.hair, HAIRS.length), hairC: inR(o.hairC, HAIR_COLORS.length), face: inR(o.face, FACES.length), shape: inR(o.shape, SHAPES.length), top: slot('top'), bottom: slot('bottom'), shoes: slot('shoes'), hat: slot('hat'), acc: slot('acc') };
}
