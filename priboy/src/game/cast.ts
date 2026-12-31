// Жители с именами: кто где стоит, как выглядит, что говорит и о чём спрашивает на собеседовании.
import type { JobId } from '../../shared/catalog';
import { DEFAULT_LOOK, type Look } from '../../shared/wardrobe';
import type { Mode } from '../entities/rig';

const L = (o: Partial<Look>): Look => ({ ...DEFAULT_LOOK, ...o });
export interface Actor { name: string; role: string; look: Look; poi: string; dx: number; dz: number; yaw: number; mode?: Mode; color: string; /** на какую работу принимает */ job?: JobId }
export const CAST: Record<string, Actor> = {
  zina: { name: 'Тётя Зина', role: 'пекарня', look: L({ sex: 1, hair: 6, hairC: 5, top: 'tee_coral', bottom: 'skirt_black', shoes: 'sneak_white', skin: 0 }), poi: 'bakery', dx: 1.8, dz: 0.2, yaw: 0, color: '#ff8fb3' },
  matvey: { name: 'Дед Матвей', role: 'сосед по гаражу', look: L({ hair: 1, hairC: 6, face: 2, top: 'telnyashka', bottom: 'chino_sand', shoes: 'boots', hat: 'captain' }), poi: 'garage', dx: 3.4, dz: 0.6, yaw: 0, color: '#ffc44d' },
  mihalych: { name: 'Михалыч', role: 'шаурма', look: L({ hair: 0, face: 3, top: 'tee_white', bottom: 'jeans_black', skin: 2 }), poi: 'bizShawarma', dx: 1.6, dz: 0, yaw: 0, color: '#ff9a4d' },
  rudakov: { name: 'Капитан Рудаков', role: 'маяк', look: L({ hair: 1, hairC: 6, face: 2, top: 'suit_navy', bottom: 'pants_navy', shoes: 'oxford', hat: 'captain', skin: 1 }), poi: 'lighthouse', dx: 1.8, dz: 1, yaw: 0, color: '#9fb4c2' },
  lera: { name: 'Лера Штиль', role: 'радио «Прибой FM»', look: L({ sex: 1, hair: 4, hairC: 7, top: 'hoodie_sun', bottom: 'jeans_black', shoes: 'sneak_red', acc: 'phones' }), poi: 'raceStart', dx: 2.4, dz: 0.5, yaw: 0, mode: 'phone', color: '#a98bff' },
  inga: { name: 'Инга Вольская', role: 'мэрия', look: L({ sex: 1, hair: 3, hairC: 3, top: 'suit_black', bottom: 'skirt_black', shoes: 'oxford', skin: 0 }), poi: 'hall', dx: 2, dz: 0.4, yaw: 0, color: '#25c2b7' },
  nadya: { name: 'Надежда Сергеевна', role: 'центр занятости', look: L({ sex: 1, hair: 9, hairC: 2, shape: 2, top: 'suit_sand', bottom: 'pants_sand', shoes: 'oxford_tan', acc: 'glasses', skin: 0 }), poi: 'work', dx: 1.7, dz: 0.3, yaw: 0, color: '#ffd38a' },
  // ── начальники ──
  semyon: { name: 'Семёныч', role: 'бригадир порта', look: L({ hair: 1, hairC: 6, face: 3, shape: 1, top: 'vest_port', bottom: 'pants_work', shoes: 'boots', hat: 'hardhat', skin: 1 }), poi: 'port', dx: 1.9, dz: 0.2, yaw: 0, color: '#ff9a4d', job: 'loader' },
  vika: { name: 'Вика Стриж', role: 'диспетчер курьеров', look: L({ sex: 1, hair: 5, hairC: 4, top: 'vest_stri', bottom: 'jeans_black', shoes: 'sneak_red', acc: 'phones', skin: 1 }), poi: 'courier', dx: 1.7, dz: 0.2, yaw: 0, mode: 'phone', color: '#ffc44d', job: 'courier' },
  som: { name: 'Дед Сом', role: 'старейшина пирса', look: L({ hair: 0, hairC: 6, face: 3, shape: 3, top: 'telnyashka', bottom: 'cargo_olive', shoes: 'boots', hat: 'panama', skin: 2 }), poi: 'pier', dx: 1.8, dz: 0, yaw: 0, color: '#25c2b7', job: 'fisher' },
  arkady: { name: 'Аркадий Львович', role: 'таксопарк «Парус»', look: L({ hair: 2, hairC: 6, face: 1, top: 'leather_tan', bottom: 'chino_sand', shoes: 'oxford_tan', hat: 'flatcap', skin: 0 }), poi: 'taxi', dx: 1.8, dz: 0.2, yaw: 0, color: '#ffc21f', job: 'taxi' },
  gosha: { name: 'Гоша Компрессор', role: 'СТО «Винт»', look: L({ hair: 5, hairC: 0, face: 1, top: 'overall_blue', bottom: 'overall_pants', shoes: 'boots', hat: 'cap_mech', skin: 1 }), poi: 'mechBoss', dx: 0, dz: 0, yaw: 0, mode: 'work', color: '#57b0ff', job: 'mech' },
  galina: { name: 'Галина Петровна', role: 'автобусный парк', look: L({ sex: 1, hair: 6, hairC: 3, shape: 1, top: 'uni_bus', bottom: 'pants_navy', shoes: 'oxford', acc: 'glasses', skin: 0 }), poi: 'bus', dx: 1.8, dz: 0.2, yaw: 0, color: '#25a79c', job: 'bus' },
  pulsov: { name: 'Доктор Пульсов', role: 'станция скорой', look: L({ hair: 7, hairC: 1, face: 1, shape: 2, top: 'uni_medic', bottom: 'pants_navy', shoes: 'sneak_white', acc: 'glasses', skin: 0 }), poi: 'hospital', dx: 1.9, dz: 0.4, yaw: 0, color: '#25c2b7', job: 'medic' },
  ognev: { name: 'Капитан Огнев', role: 'пожарная часть', look: L({ hair: 1, hairC: 1, face: 3, shape: 3, top: 'uni_fire', bottom: 'pants_fire', shoes: 'boots_black', hat: 'hardhat_red', skin: 1 }), poi: 'fireBoss', dx: 0, dz: 0, yaw: 0, color: '#ff5a3c', job: 'fire' },
  kardan: { name: 'Степаныч Кардан', role: 'грузовой двор', look: L({ hair: 8, hairC: 6, face: 2, shape: 1, top: 'denim', bottom: 'cargo_olive', shoes: 'boots', hat: 'cap_navy', skin: 1 }), poi: 'truck', dx: 2, dz: 0.3, yaw: 0, color: '#7fa7c9', job: 'trucker' },
  stroeva: { name: 'Майор Строева', role: 'полиция Прибойска', look: L({ sex: 1, hair: 3, hairC: 1, shape: 3, top: 'uni_police', bottom: 'pants_navy', shoes: 'boots_black', hat: 'cap_police', skin: 0 }), poi: 'police', dx: 2, dz: 0.4, yaw: 0, color: '#6cb8ff', job: 'police' },
  // ── ночная сторона ──
  shmel: { name: 'Шмель', role: 'человек, которого тут нет', look: L({ hair: 8, hairC: 0, face: 1, shape: 4, top: 'hoodie_black', bottom: 'cargo_black', shoes: 'sneak_black', hat: 'beanie_black', acc: 'shades', skin: 1 }), poi: 'shmelNpc', dx: 0, dz: 0, yaw: 0, color: '#b06cff' },
  kuvalda: { name: 'Толя Кувалда', role: 'разборка', look: L({ hair: 0, face: 3, shape: 1, top: 'leather', bottom: 'pants_work', shoes: 'boots_black', hat: 'beanie', acc: 'gloves', skin: 1 }), poi: 'chopBoss', dx: 0, dz: 0, yaw: 0, mode: 'work', color: '#c98bff' },
};
export const LINES: Record<string, string[]> = {
  zina: ['Булочки ещё тёплые. Бери, пока чайки не прознали!', 'Дедушка твой у меня каждое утро с корицей брал.', 'Силы на исходе? Поешь. Голодный курьер — медленный курьер.'],
  matvey: ['Волна — она ж как море: сердитая, но своя.', 'Масло проверь. И вообще всё проверь.', 'Эх, молодёжь… А поехали на пирс?'],
  mihalych: ['Тебе с острым или с очень острым?', 'Мэр у меня тут в очереди стоял. Сам, без охраны!', 'Соус не спрашивай. Семейная тайна.'],
  rudakov: ['Маяк светит всем. Даже тем, кто паркуется на зебре.', 'Шторм обещают. Но у нас его каждый вторник обещают.'],
  lera: ['Эфир через минуту! Скажи что-нибудь городу!', 'На кольце сегодня жарко. Приедешь — расскажу всем.'],
  inga: ['Город растёт. Вопрос — вместе с кем.', 'Приём по личным вопросам — после заката, с видом на море.'],
  shmel: ['Я тебя не видел. Ты меня — тоже.', 'Стены тут тонкие, а чайки болтливые.'],
  kuvalda: ['Чего встал? Тут частный гараж. Очень частный.', 'Машина? Какая машина? Тут только запчасти.'],
};

/** Собеседование: приветствие, вопрос и три ответа с репликами начальника. */
export interface Quiz { hi: string; q: string; a: [string, string][]; ok: number }
export const QUIZ: Partial<Record<JobId, Quiz>> = {
  loader: { hi: 'О, свежие руки! Ящики сами себя не носят, я проверял.', q: 'Уронил ящик. Твои действия?', ok: 1, a: [['Посмотрю, что внутри', 'Любопытный. Любопытным у нас ящики по сто кило.'], ['Подниму и донесу', 'Наш человек! Каску на голову — и вперёд.'], ['Скажу, что так и было', 'Это я так говорю. Тебе по должности рано.']] },
  courier: { hi: 'Привет! Я Вика. У меня четыре телефона и ни одного свободного курьера.', q: 'Клиент не открывает дверь. Что делаешь?', ok: 1, a: [['Ем его пиццу', 'Честно. Но нет: пицца у нас учётная.'], ['Звоню и жду пару минут', 'Вот это сервис! Держи шлем и ключи от мопеда.'], ['Закину заказ в окно', 'Третий этаж, борщ… Было уже. Больше не надо.']] },
  taxi: { hi: 'Такси, молодой талант, — это театр. Пассажир — зритель.', q: 'Пассажир просит ехать побыстрее. Ваш ход?', ok: 0, a: [['Поеду плавно, но в объезд пробок', 'Браво! Кепка ваша, шашечки наши.'], ['Педаль в пол!', 'И зритель уехал на другой спектакль. На скорой.'], ['Включу сирену', 'Откуда у вас сирена?.. Не отвечайте.']] },
  mech: { hi: 'Слышишь, как компрессор поёт? Радуется, что помощник пришёл.', q: 'Клиент говорит: «Что-то стучит». С чего начнёшь?', ok: 2, a: [['Сделаю музыку погромче', 'Ха! Половина города так и ездит.'], ['Предложу купить новую', 'Это в салон. А тут чинят.'], ['Послушаю и найду, где стучит', 'О! Голова. Комбинезон на крючке, ключи на стенде.']] },
  bus: { hi: 'Семнадцатый маршрут — кольцо всей моей жизни. Теперь и твоей.', q: 'Двери закрылись, а к остановке бежит бабушка. Ждёшь?', ok: 0, a: [['Открою и подожду', 'Правильно. Рубашку погладь, автобус я помыла.'], ['График важнее', 'Бабушка важнее. И жалобы она пишет каллиграфически.'], ['Посигналю для бодрости', 'Она ветеран спорта. Она тебе сама посигналит.']] },
  medic: { hi: 'Пульс есть? Отлично. Значит, годен.', q: 'Пациент в салоне, до больницы три квартала. Как едешь?', ok: 1, a: [['Через клумбы, так короче', 'Клумбы тоже живые. Не надо.'], ['С сиреной: быстро, но мягко', 'Вот и славно. Форма чистая, совесть тоже. Поехали!'], ['С песнями', 'Песни — после дежурства. Но за идею спасибо.']] },
  fire: { hi: 'Караул, у нас пополнение! Каска тяжёлая, зато вид серьёзный.', q: 'Горит мусорный бак, рядом дерево. Куда льёшь?', ok: 2, a: [['На дерево, оно красивее', 'Романтик. Дерево спасибо скажет, а бак догорит до забора.'], ['Снимаю на телефон', 'Телефон сдать. Рукав получить.'], ['В основание огня', 'Так точно! Машина красная, ты зелёный. Исправим.']] },
  trucker: { hi: 'Дорога — она длинная. Как мои истории.', q: 'Везёшь стекло, впереди лежачий полицейский. Что делаешь?', ok: 1, a: [['Прыгаю', 'И стекло прыгает. Потом звенит. Потом ты звенишь мелочью.'], ['Заранее притормаживаю', 'Наш человек. Вот ключи от «Кита», термос тоже бери.'], ['Бужу его', 'Ха-ха! Через тысячу километров эта шутка станет ещё смешнее.']] },
  police: { hi: 'Служба — это не мигалки. Это бумаги. Ну и мигалки.', q: 'Остановил лихача, а он протягивает тебе купюру. Твои действия?', ok: 0, a: [['Составлю протокол', 'Верно. Фуражку держи ровно, совесть — ещё ровнее.'], ['Возьму и отпущу', 'Неправильно. Дверь вон там, подумай ещё раз.'], ['Попрошу сдачу', 'Смешно. В рапорте тоже так напишешь?']] },
};
