import { expect, it } from 'vitest';
import { badName, cleanBoard, cleanChat } from '../server/words';
import { nameKey } from '../server/db';

it('обычная речь проходит без изменений', () => {
  for (const t of ['Привет всем!', 'Подстрахуй меня на горе', 'Кто в гонку? Жду у старта', 'Надо меньше употреблять кофе', 'Продаю волну, 60 тысяч', 'Где купить суккулент?', 'Он психует', 'Хлебать уху', 'Команда мечты', 'Жидкий азот', 'Хохлома', 'Небо и учебный год', 'Требования высокие', 'Нигерия далеко', 'Мандарины', 'Оскорблять нельзя', 'Рубль 56.50', 'Стою у гаража №17', 'ок', 'Сукно', 'Скипидар нужен']) expect(cleanChat(t), t).toEqual({ text: t });
});
it('мат закрывается звёздочками, обходные приёмы не проходят', () => {
  for (const t of ['ну ты и мудак', 'пошёл нахуй', 'что за хyйня', 'да ебaть', 'бля опять']) { const r = cleanChat(t); expect(r.text, t).toContain('***'); }
  for (const t of ['х у й', 'сууука', 'п.и.з.д.е.ц', 'б л я д ь']) { const r = cleanChat(t); expect(!!r.err || r.text.includes('***'), t).toBe(true); }
});
it('ссылки и контакты не проходят, крик становится обычным текстом', () => {
  for (const t of ['заходи на site.ru', 'https://a.b', 't.me/kanal', 'пиши @prodavec', 'звони +7 900 123-45-67', 'накрутка на rubli.shop']) expect(cleanChat(t).err, t).toBeTruthy();
  expect(cleanChat('ПРОДАЮ ГАРАЖ НЕДОРОГО').text).toBe('Продаю гараж недорого'); expect(cleanChat('   ').err).toBeTruthy(); expect(cleanChat('a'.repeat(500)).text.length).toBe(120);
});
it('имена: без мата и без «администраторов», похожие считаются одинаковыми', () => {
  for (const n of ['Админ', 'Moderator', 'Поддержка', 'Хуйло', 'Admin 1']) expect(badName(n), n).toBe(true); for (const n of ['Миша Якорь', 'Рома Бриз', 'Лена_2005', 'Капитан Гром']) expect(badName(n), n).toBe(false);
  expect(nameKey('Саша Бриз')).toBe(nameKey('caшa_бриз')); expect(nameKey('Саша')).not.toBe(nameKey('Паша')); expect(cleanBoard('17 Вокзал — Маяк<script>')).toBe('17 Вокзал — Маяк');
});
