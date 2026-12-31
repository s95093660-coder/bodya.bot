// Каталог игры: цены, работы, бизнесы, жильё, сезон. Один источник правды для клиента и сервера.
export type JobId = 'loader' | 'courier' | 'fisher' | 'taxi' | 'mech' | 'bus' | 'medic' | 'fire' | 'trucker' | 'police';
export interface JobDef {
  id: JobId; name: string; short: string; about: string; lvl: number; icon: string; poi: string;
  /** Оплата: база + за 100 м + премия за качество (доля), опыт за действие, минимум секунд между выплатами. */
  base: number; per100: number; bonus: number; xp: number; gap: number; maxDist: number; unit: string;
  /** Кто принимает на работу, цвет профессии, форма на смену. */
  boss: string; color: string; uni: Partial<Record<'top' | 'bottom' | 'shoes' | 'hat' | 'acc', string>>;
  /** Пять должностей: новая каждые два разряда. */
  titles: [string, string, string, string, string];
}
export const JOBS: JobDef[] = [
  { id: 'loader', name: 'Грузчик в порту', short: 'Грузчик', about: 'Носи ящики от контейнеров к складу. Без машины и прав — самое то для начала.', lvl: 1, icon: 'box', poi: 'port', base: 175, per100: 95, bonus: 0.35, xp: 7, gap: 8, maxDist: 120, unit: 'ящик', boss: 'semyon', color: '#e07a26', uni: { top: 'vest_port', bottom: 'pants_work', shoes: 'boots', hat: 'hardhat', acc: 'none_acc' }, titles: ['Подсобник', 'Грузчик', 'Стропальщик', 'Бригадир', 'Начальник смены'] },
  { id: 'courier', name: 'Курьер «Стриж»', short: 'Курьер', about: 'Жёлтый мопед, горячие заказы и таймер. Успел раньше — чаевые твои.', lvl: 1, icon: 'bolt', poi: 'courier', base: 240, per100: 66, bonus: 0.5, xp: 14, gap: 12, maxDist: 1600, unit: 'заказ', boss: 'vika', color: '#ffc44d', uni: { top: 'vest_stri', bottom: 'cargo_black', shoes: 'sneak_black', hat: 'helmet', acc: 'none_acc' }, titles: ['Стажёр', 'Курьер', 'Экспресс-курьер', 'Старший курьер', 'Легенда «Стрижа»'] },
  { id: 'fisher', name: 'Рыбак', short: 'Рыбалка', about: 'Удочка, пирс и терпение. Крупную рыбу скупают на складе. Начальников тут нет: пришёл и лови.', lvl: 1, icon: 'fish', poi: 'pier', base: 0, per100: 0, bonus: 0, xp: 8, gap: 5, maxDist: 0, unit: 'улов', boss: 'som', color: '#25c2b7', uni: { hat: 'panama' }, titles: ['Любитель', 'Рыбак', 'Бывалый рыбак', 'Шкипер', 'Морской волк'] },
  { id: 'taxi', name: 'Таксист', short: 'Такси', about: 'Пассажиры любят плавную езду. Рейтинг растёт — заказы дороже.', lvl: 2, icon: 'taxi', poi: 'taxi', base: 390, per100: 108, bonus: 0.45, xp: 18, gap: 15, maxDist: 1900, unit: 'поездку', boss: 'arkady', color: '#ffc21f', uni: { top: 'leather_tan', bottom: 'jeans_black', shoes: 'boots', hat: 'flatcap', acc: 'none_acc' }, titles: ['Новичок', 'Таксист', 'Водитель «Комфорта»', 'Водитель «Бизнеса»', 'Ас извоза'] },
  { id: 'mech', name: 'Автомеханик', short: 'Механик', about: 'Клиент говорит «что-то стучит». Найди причину, принеси деталь и затяни болты на совесть.', lvl: 3, icon: 'wrench', poi: 'tuning', base: 480, per100: 0, bonus: 0.8, xp: 20, gap: 25, maxDist: 0, unit: 'ремонт', boss: 'gosha', color: '#57b0ff', uni: { top: 'overall_blue', bottom: 'overall_pants', shoes: 'boots', hat: 'cap_mech', acc: 'gloves' }, titles: ['Ученик', 'Слесарь', 'Механик', 'Мастер', 'Главный механик'] },
  { id: 'bus', name: 'Водитель автобуса №17', short: 'Автобус', about: 'Двенадцать остановок по кольцу. Тормози плавно и держи график.', lvl: 4, icon: 'bus', poi: 'bus', base: 290, per100: 28, bonus: 0.4, xp: 12, gap: 14, maxDist: 900, unit: 'остановку', boss: 'galina', color: '#25a79c', uni: { top: 'uni_bus', bottom: 'pants_navy', shoes: 'oxford', hat: 'none_hat', acc: 'none_acc' }, titles: ['Стажёр', 'Водитель 3-го класса', 'Водитель 2-го класса', 'Водитель 1-го класса', 'Наставник'] },
  { id: 'medic', name: 'Водитель скорой', short: 'Скорая', about: 'Сирена, вызовы по всему городу и счёт на секунды.', lvl: 5, icon: 'heart', poi: 'hospital', base: 620, per100: 82, bonus: 0.55, xp: 30, gap: 25, maxDist: 1800, unit: 'вызов', boss: 'pulsov', color: '#25c2b7', uni: { top: 'uni_medic', bottom: 'pants_navy', shoes: 'sneak_white', hat: 'none_hat', acc: 'none_acc' }, titles: ['Стажёр', 'Водитель скорой', 'Фельдшер', 'Старший фельдшер', 'Начальник смены'] },
  { id: 'fire', name: 'Пожарный', short: 'Пожарный', about: 'Красная машина, тяжёлая каска и рукав с водой. Доедь быстро и сбей пламя, пока не перекинулось.', lvl: 6, icon: 'flame', poi: 'fire', base: 1200, per100: 102, bonus: 0.55, xp: 36, gap: 30, maxDist: 1800, unit: 'вызов', boss: 'ognev', color: '#ff5a3c', uni: { top: 'uni_fire', bottom: 'pants_fire', shoes: 'boots_black', hat: 'hardhat_red', acc: 'none_acc' }, titles: ['Стажёр', 'Пожарный', 'Старший пожарный', 'Командир отделения', 'Начальник караула'] },
  { id: 'trucker', name: 'Дальнобойщик', short: 'Дальнобой', about: 'Восьмиметровый «Кит» и хрупкий груз. Платят за расстояние и целость.', lvl: 7, icon: 'truck', poi: 'truck', base: 500, per100: 100, bonus: 0.6, xp: 42, gap: 40, maxDist: 2600, unit: 'рейс', boss: 'kardan', color: '#7fa7c9', uni: { top: 'denim', bottom: 'cargo_olive', shoes: 'boots', hat: 'cap_navy', acc: 'none_acc' }, titles: ['Стажёр', 'Водитель', 'Дальнобойщик', 'Экспедитор', 'Король трассы'] },
  { id: 'police', name: 'Патрульный', short: 'Полиция', about: 'Лови лихачей: догони, прижми к обочине, выпиши штраф. С судимостью не берут.', lvl: 8, icon: 'shield', poi: 'police', base: 3100, per100: 0, bonus: 0.6, xp: 40, gap: 20, maxDist: 0, unit: 'задержание', boss: 'stroeva', color: '#6cb8ff', uni: { top: 'uni_police', bottom: 'pants_navy', shoes: 'boots_black', hat: 'cap_police', acc: 'none_acc' }, titles: ['Сержант', 'Старшина', 'Лейтенант', 'Капитан', 'Майор'] },
];
export const JOB: Record<JobId, JobDef> = Object.fromEntries(JOBS.map((j) => [j.id, j])) as Record<JobId, JobDef>;
export const rankOf = (xp: number) => Math.min(10, 1 + Math.floor(Math.sqrt(Math.max(0, xp) / 60)));
/** Номер должности 0…4 по разряду 1…10. */
export const postOf = (rank: number) => Math.min(4, (rank - 1) >> 1);
export const titleOf = (id: JobId, rank: number) => JOB[id].titles[postOf(rank)];
/** Подъёмные при первом приёме и премия за новую должность. */
export const hireBonus = (j: JobDef) => 600 + j.lvl * 400;
export const promoBonus = (j: JobDef, post: number) => (2000 + j.lvl * 1000) * [0, 1, 3, 8, 20][post];
/** С этой должности форма остаётся работнику навсегда. */
export const UNIFORM_POST = 2;

export interface FishDef { id: string; name: string; min: number; max: number; price: number; rare: number; lvl: number; fight: number }
/** price — рублей за килограмм; rare — относительная частота. */
export const FISH: FishDef[] = [
  { id: 'bychok', name: 'Бычок', min: 0.1, max: 0.4, price: 520, rare: 34, lvl: 1, fight: 0.25 },
  { id: 'stavrida', name: 'Ставрида', min: 0.2, max: 0.6, price: 560, rare: 28, lvl: 1, fight: 0.35 },
  { id: 'kefal', name: 'Кефаль', min: 0.5, max: 2.2, price: 390, rare: 17, lvl: 1, fight: 0.5 },
  { id: 'kambala', name: 'Камбала', min: 0.8, max: 4.5, price: 420, rare: 10, lvl: 2, fight: 0.6 },
  { id: 'lavrak', name: 'Лаврак', min: 1.2, max: 6, price: 520, rare: 6, lvl: 3, fight: 0.75 },
  { id: 'pelamida', name: 'Пеламида', min: 1.5, max: 5, price: 640, rare: 3.5, lvl: 4, fight: 0.85 },
  { id: 'katran', name: 'Катран', min: 5, max: 14, price: 430, rare: 1.4, lvl: 5, fight: 1 },
  { id: 'boot', name: 'Старый ботинок', min: 0.6, max: 0.9, price: 15, rare: 4, lvl: 1, fight: 0.15 },
];

export interface HomeDef { id: string; name: string; about: string; price: number; slots: number; poi: string }
export const HOMES: HomeDef[] = [
  { id: 'room', name: 'Комната в гостинке', about: 'Тонкие стены, зато своя. Место для второй машины.', price: 95000, slots: 2, poi: 'homeRoom' },
  { id: 'flat', name: 'Двушка в «Парусном»', about: 'Вид на двор и турники. Три машины у подъезда.', price: 480000, slots: 3, poi: 'homeFlat' },
  { id: 'house', name: 'Дом в Дачном посёлке', about: 'Сад, забор, мангал. Гараж на четыре машины.', price: 2400000, slots: 4, poi: 'homeHouse' },
  { id: 'loft', name: 'Лофт в Старом городе', about: 'Кирпич, высокие потолки, море в окне. Пять машин.', price: 6800000, slots: 5, poi: 'homeLoft' },
  { id: 'penthouse', name: 'Пентхаус «Девятый вал»', about: 'Весь Прибойск под ногами. Паркинг на восемь машин.', price: 21000000, slots: 8, poi: 'homePent' },
];
export interface BizDef { id: string; name: string; about: string; price: number; hour: number; icon: string; poi: string; lvl: number }
export const BIZ: BizDef[] = [
  { id: 'coffee', name: 'Кофейня «Пенка»', about: 'Капучино на Набережной. Утром очередь, вечером закат.', price: 70000, hour: 2400, icon: 'coffee', poi: 'bizCoffee', lvl: 3 },
  { id: 'shawarma', name: 'Шаурма у Михалыча', about: 'Легенда района. Работает, пока город не уснёт.', price: 320000, hour: 6400, icon: 'fork', poi: 'bizShawarma', lvl: 5 },
  { id: 'marina', name: 'Прокат лодок', about: 'Катера, паруса и туристы с фотоаппаратами.', price: 1100000, hour: 17500, icon: 'boat', poi: 'marina', lvl: 8 },
  { id: 'gas', name: 'АЗС «Штиль»', about: 'Половина города заправляется здесь.', price: 2700000, hour: 41000, icon: 'fuel', poi: 'bizGas', lvl: 11 },
  { id: 'restaurant', name: 'Ресторан «Шторм»', about: 'Белые скатерти и камбала по фирменному рецепту.', price: 6500000, hour: 94000, icon: 'fork', poi: 'restaurant', lvl: 15 },
  { id: 'terminal', name: 'Портовый терминал', about: 'Контейнеры, краны и большие деньги.', price: 16000000, hour: 220000, icon: 'crane', poi: 'bizPort', lvl: 20 },
];
export const bizRate = (b: BizDef, lvl: number) => Math.round(b.hour * (1 + 0.35 * (lvl - 1)));
export const bizUpCost = (b: BizDef, lvl: number) => Math.round((b.price * 0.32 * lvl) / 1000) * 1000;
export const BIZ_MAX = 5;

/** Машины: цена, уровень доступа, бак, заводские диски и спойлер. Технические данные — у клиента. */
export const CAR_PRICE: Record<string, { price: number; lvl: number; tank: number; rim: number; sp?: number }> = {
  strizh: { price: 38000, lvl: 1, tank: 6, rim: 0 }, nerpa: { price: 65000, lvl: 1, tank: 30, rim: 0 }, volna: { price: 120000, lvl: 2, tank: 40, rim: 0 }, nord: { price: 340000, lvl: 4, tank: 50, rim: 1 }, iskra: { price: 460000, lvl: 5, tank: 42, rim: 6 }, krab: { price: 520000, lvl: 6, tank: 45, rim: 3 },
  pelikan: { price: 780000, lvl: 7, tank: 70, rim: 0 }, shtorm: { price: 1250000, lvl: 8, tank: 17, rim: 1 }, val: { price: 1450000, lvl: 9, tank: 80, rim: 2 }, bars: { price: 1650000, lvl: 10, tank: 85, rim: 2 }, laguna: { price: 1900000, lvl: 10, tank: 55, rim: 5 }, utes: { price: 2200000, lvl: 11, tank: 85, rim: 2 },
  baklan: { price: 2900000, lvl: 12, tank: 75, rim: 4 }, burevestnik: { price: 3600000, lvl: 13, tank: 70, rim: 1 }, katran: { price: 6200000, lvl: 16, tank: 65, rim: 3, sp: 1 }, kosatka: { price: 19500000, lvl: 22, tank: 100, rim: 4, sp: 2 },
};
export const PAINTS: { c: string; name: string; price: number; pearl?: number }[] = [
  { c: '#f4f6f6', name: 'Белая пена', price: 4000 }, { c: '#14181c', name: 'Чёрный бархат', price: 4000 }, { c: '#8b9399', name: 'Мокрый асфальт', price: 4000 }, { c: '#d8c79a', name: 'Слоновая кость', price: 4000 }, { c: '#8fc7c2', name: 'Мятный бриз', price: 6000 }, { c: '#1f5fa8', name: 'Глубина', price: 6000 }, { c: '#0f7f86', name: 'Морская волна', price: 6000 }, { c: '#2f6b3a', name: 'Сосновый бор', price: 6000 }, { c: '#c8281c', name: 'Алый парус', price: 8000 }, { c: '#ff4a26', name: 'Коралл', price: 12000 }, { c: '#ffb52e', name: 'Солнце', price: 12000 }, { c: '#7a4fd0', name: 'Аметист', price: 16000 },
  { c: '#ff6fae', name: 'Фламинго', price: 0, pearl: 60 }, { c: '#25e0c8', name: 'Биолюминесценция', price: 0, pearl: 90 }, { c: '#caa24a', name: 'Старое золото', price: 0, pearl: 120 },
];
export const NEONS: { c: string; name: string; price: number; pearl?: number }[] = [{ c: '', name: 'Без подсветки', price: 0 }, { c: '#25c2b7', name: 'Лагуна', price: 32000 }, { c: '#ff5a3c', name: 'Закат', price: 32000 }, { c: '#7a5cff', name: 'Шторм', price: 38000 }, { c: '#ff4fa0', name: 'Маяк', price: 0, pearl: 50 }];
export const RIMS = ['Штамповка', 'Пять лучей', 'Шестерня', 'Двойной луч', 'Турбина', 'Сетка', 'Клинок', 'Классика'];
type Skin = { name: string; price: number; pearl?: number };
/** Отделка краски; порядок совпадает с FINISH у клиента. */
export const FINISHES: Skin[] = [{ name: 'Глянец', price: 3000 }, { name: 'Металлик', price: 16000 }, { name: 'Мат', price: 28000 }, { name: 'Сатин', price: 36000 }, { name: 'Хамелеон', price: 0, pearl: 140 }];
/** Плёнки: рисунок поверх краски; номер совпадает с шейдером. */
export const WRAPS: Skin[] = [{ name: 'Без плёнки', price: 0 }, { name: 'Гоночные полосы', price: 18000 }, { name: 'Боковая линия', price: 15000 }, { name: 'Волна', price: 26000 }, { name: 'Осколки', price: 34000 }, { name: 'Росчерк', price: 26000 }, { name: 'Тигр', price: 0, pearl: 90 }, { name: 'Пиксели', price: 0, pearl: 70 }, { name: 'Градиент', price: 30000 }];
export const WRAP_COLORS = ['#14181c', '#f4f6f6', '#c8281c', '#ff8a2a', '#e3b23c', '#2f6b3a', '#25c2b7', '#1f5fa8', '#7a4fd0', '#ff6fae'];
export const TINTS: Skin[] = [{ name: 'Заводские', price: 0 }, { name: 'Лёгкая тонировка', price: 9000 }, { name: 'Глухая тонировка', price: 18000 }];
export const SPOILERS = ['Без спойлера', 'Губа', 'Крыло', 'Гоночное крыло'];
export type Part = 'engine' | 'gear' | 'grip' | 'brake';
export const PARTS: { id: Part; name: string; about: string; icon: string }[] = [
  { id: 'engine', name: 'Двигатель', about: '+7% к разгону за ступень', icon: 'bolt' }, { id: 'gear', name: 'Коробка', about: '+5% к максимальной скорости', icon: 'gear' }, { id: 'grip', name: 'Подвеска и шины', about: '+5% к сцеплению', icon: 'gauge' }, { id: 'brake', name: 'Тормоза', about: '+9% к торможению', icon: 'target' },
];
export const PART_MAX = 5;
export const partCost = (carPrice: number, lvl: number) => Math.round((Math.max(38000, carPrice) * 0.045 * lvl) / 100) * 100;
export const rimCost = (carPrice: number) => Math.round((6000 + carPrice * 0.03) / 100) * 100;
export const spoilerCost = (carPrice: number, s: number) => (s === 0 ? 0 : Math.round((4000 + carPrice * 0.02 * s) / 100) * 100);
export const repairCost = (carPrice: number, hp: number) => Math.round((100 - hp) * (12 + Math.sqrt(carPrice) * 0.12));
export const FUEL_PRICE = 56;
export const PLATE_PEARL = 120, RENAME_COST = 15000;

export interface FoodDef { id: string; name: string; price: number; hp: number; icon: string }
export const FOOD: FoodDef[] = [{ id: 'coffee', name: 'Капучино', price: 180, hp: 15, icon: 'coffee' }, { id: 'bun', name: 'Булочка с корицей', price: 120, hp: 12, icon: 'heart' }, { id: 'shawarma', name: 'Шаурма', price: 290, hp: 40, icon: 'fork' }, { id: 'lunch', name: 'Бизнес-ланч', price: 560, hp: 80, icon: 'fork' }];

// ── Жемчуг, VIP, сезон ──────────────────────────────────────────────────────
export interface Pack { sku: string; pearls: number; bonus: number; rub: number; name: string; tag?: string }
export const PACKS: Pack[] = [
  { sku: 'pearl_80', pearls: 80, bonus: 0, rub: 79, name: 'Горсть' }, { sku: 'pearl_250', pearls: 250, bonus: 20, rub: 229, name: 'Мешочек' }, { sku: 'pearl_600', pearls: 600, bonus: 80, rub: 499, name: 'Ларец', tag: 'Хватит на пропуск' }, { sku: 'pearl_1300', pearls: 1300, bonus: 250, rub: 990, name: 'Сундук' }, { sku: 'pearl_3000', pearls: 3000, bonus: 800, rub: 1990, name: 'Клад', tag: 'Больше всего бонусов' },
];
export const STARTER = { sku: 'starter', rub: 149, pearls: 150, cash: 60000, name: 'Набор новичка', cloth: 'cap_navy' };
export const VIP_PRICE = 390, VIP_DAYS = 30, SEASON_PRICE = 490, PEARL_RUB = 900;
export const SEASON = { id: 's1', name: 'Сезон 1. Девятый вал', levels: 30, xpPer: 260 };
export type Reward = { rub?: number; pearl?: number; cloth?: string; xp?: number; fuel?: number; neon?: string };
/** Награды сезона: бесплатная и премиальная дорожки. */
export const SEASON_FREE: Reward[] = Array.from({ length: 30 }, (_, i) => { const l = i + 1; return l === 10 ? { cloth: 'panama' } : l === 20 ? { cloth: 'crown_reef' } : l === 30 ? { rub: 250000, pearl: 60 } : l % 5 === 0 ? { pearl: 10 } : { rub: 1500 + l * 650 }; });
export const SEASON_PREM: Reward[] = Array.from({ length: 30 }, (_, i) => { const l = i + 1; return l === 1 ? { cloth: 'season_reef' } : l === 15 ? { pearl: 120 } : l === 30 ? { cloth: 'season_captain', rub: 600000 } : l % 4 === 0 ? { pearl: 25 } : { rub: 4000 + l * 1900 }; });

export const DAILY: Reward[] = [{ rub: 2000 }, { rub: 3500 }, { pearl: 5 }, { rub: 6000 }, { rub: 9000 }, { pearl: 10 }, { rub: 20000, pearl: 15 }];
export interface TaskDef { id: string; text: string; ev: string; n: number; rub: number; pearl: number; sxp: number; /** с какого уровня попадается */ lvl?: number; /** воровское дело: с какого ранга */ rank?: number }
export const TASKS: TaskDef[] = [
  { id: 'orders3', text: 'Доставь 3 заказа курьером', ev: 'courier', n: 3, rub: 2600, pearl: 2, sxp: 90 }, { id: 'boxes5', text: 'Перенеси 5 ящиков в порту', ev: 'loader', n: 5, rub: 1900, pearl: 2, sxp: 80 }, { id: 'taxi3', text: 'Довези 3 пассажиров', ev: 'taxi', n: 3, rub: 3200, pearl: 2, sxp: 100, lvl: 2 },
  { id: 'fish4', text: 'Поймай 4 рыбы', ev: 'fish', n: 4, rub: 2400, pearl: 2, sxp: 80 }, { id: 'race1', text: 'Финишируй в гонке', ev: 'race', n: 1, rub: 3000, pearl: 3, sxp: 100, lvl: 2 }, { id: 'km5', text: 'Проедь 5 километров', ev: 'km', n: 5, rub: 2000, pearl: 1, sxp: 70 },
  { id: 'shell2', text: 'Найди 2 ракушки', ev: 'shell', n: 2, rub: 2500, pearl: 3, sxp: 90 }, { id: 'drift500', text: 'Набери 1500 очков дрифта', ev: 'drift', n: 1500, rub: 2300, pearl: 2, sxp: 80 }, { id: 'eat1', text: 'Поешь в городе', ev: 'eat', n: 1, rub: 900, pearl: 1, sxp: 50 }, { id: 'any6', text: 'Выполни 6 рабочих заданий', ev: 'job', n: 6, rub: 4200, pearl: 3, sxp: 130 },
  { id: 'mech2', text: 'Почини 2 машины', ev: 'mech', n: 2, rub: 3400, pearl: 2, sxp: 100, lvl: 3 }, { id: 'bus5', text: 'Проедь 5 остановок на автобусе', ev: 'bus', n: 5, rub: 3600, pearl: 2, sxp: 100, lvl: 4 }, { id: 'medic2', text: 'Довези 2 пациентов', ev: 'medic', n: 2, rub: 3800, pearl: 2, sxp: 110, lvl: 5 },
  { id: 'fire2', text: 'Потуши 2 пожара', ev: 'fire', n: 2, rub: 4200, pearl: 3, sxp: 120, lvl: 6 }, { id: 'truck1', text: 'Доставь груз на грузовике', ev: 'trucker', n: 1, rub: 4400, pearl: 2, sxp: 110, lvl: 7 }, { id: 'cop2', text: 'Останови 2 нарушителей', ev: 'police', n: 2, rub: 4600, pearl: 3, sxp: 120, lvl: 8 },
  { id: 'steal3', text: 'Обчисти 3 кармана', ev: 'steal', n: 3, rub: 2600, pearl: 2, sxp: 90, rank: 1 }, { id: 'burg1', text: 'Вынеси добычу из дома', ev: 'burg', n: 1, rub: 3600, pearl: 3, sxp: 110, rank: 2 }, { id: 'chop1', text: 'Пригони машину к Толе', ev: 'chop', n: 1, rub: 3400, pearl: 2, sxp: 100, rank: 3 },
];
export const PROMO: Record<string, Reward & { text: string }> = {
  'ПРИБОЙ': { rub: 15000, pearl: 20, text: 'Добро пожаловать в Прибойск' }, 'ГАРАЖ17': { rub: 25000, text: 'Привет от деда Матвея' }, 'ВОЛНА': { pearl: 30, text: 'Держи волну' }, 'ШТИЛЬ': { rub: 10000, fuel: 1, text: 'Полный бак за счёт заведения' },
};
export interface RaceDef { id: string; name: string; about: string; lvl: number; fee: number; prize: [number, number, number]; laps: number; start: string; /** узлы дорог по порядку */ path: string[]; rivals: string[]; kind: 'race' | 'drift' }
export const RACES: RaceDef[] = [
  { id: 'emb', name: 'Набережная ночью', about: 'Короткое кольцо у моря. Узко, быстро, красиво.', lvl: 2, fee: 1000, prize: [6500, 3500, 1500], laps: 2, start: 'e2', path: ['e2', 'e3', 'e4', 'd4', 'd3', 'd2', 'e2'], rivals: ['nerpa', 'volna', 'nord'], kind: 'race' },
  { id: 'ring', name: 'Большое кольцо', about: 'Объездная и проспект: полный газ.', lvl: 6, fee: 4000, prize: [26000, 14000, 6000], laps: 1, start: 'h2', path: ['h2', 'h3', 'h4', 'a6', 'a5', 'a4', 'b4', 'c4', 'd4', 'd3', 'd2', 'c2', 'b2', 'a2', 'h2'], rivals: ['nord', 'val', 'baklan'], kind: 'race' },
  { id: 'hill', name: 'Подъём на Ветровую', about: 'Серпантин до телебашни. Ошибка стоит дорого.', lvl: 10, fee: 12000, prize: [78000, 40000, 17000], laps: 1, start: 'h2', path: ['h2', 'm1', 'm2'], rivals: ['baklan', 'katran', 'krab'], kind: 'race' },
  { id: 'drift', name: 'Дрифт на парковке', about: 'Девяносто секунд, дым и очки. Чем угол больше, тем дороже.', lvl: 3, fee: 500, prize: [9000, 5000, 2000], laps: 1, start: 'mallpark', path: [], rivals: [], kind: 'drift' },
];
export const SHELLS = 40;
export const xpNeed = (lvl: number) => Math.round(70 * Math.pow(lvl, 1.42));
export function levelOf(xp: number): { lvl: number; cur: number; need: number } { let l = 1, x = xp; while (l < 60 && x >= xpNeed(l)) { x -= xpNeed(l); l++; } return { lvl: l, cur: x, need: xpNeed(l) }; }
export const RANKS = ['Приезжий', 'Сосед', 'Свой парень', 'Местный', 'Портовый', 'Бывалый', 'Уважаемый', 'Капитан', 'Легенда', 'Хозяин волн'];
export const rankName = (lvl: number) => RANKS[Math.min(RANKS.length - 1, Math.floor((lvl - 1) / 4))];
