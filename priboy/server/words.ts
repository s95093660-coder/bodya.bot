// Чат и имена: мат, ссылки, выдача себя за администрацию.
const LOOK: Record<string, string> = { a: 'а', b: 'в', c: 'с', e: 'е', h: 'н', k: 'к', m: 'м', o: 'о', p: 'р', t: 'т', x: 'х', y: 'у', ё: 'е', '0': 'о', '3': 'з', '4': 'ч', '6': 'б', '@': 'а', '*': '*' };
/** Приводит похожие символы к русским буквам. Длина строки не меняется, поэтому найденное можно закрасить на месте. */
const flat = (s: string) => [...s.toLowerCase()].map((c) => LOOK[c] ?? c).join('');

const S = '(?<![а-я])';
const E = '(?![а-я])';
const BAD = new RegExp(
  [
    `${S}(?:на|по|о|ни|за|до|от|при|не|а)?ху[йеяию][а-я]*`,
    `${S}(?:за|вы|у|на|про|пере|об[ъь]?|от[ъь]?|с[ъь]|до|долбо|раз[ъь]?|под[ъь]?|при|по|недо)?еб(?:а|у|л|н|и|о|е|ы|ш)[а-я]*`,
    `[а-я]*пизд[а-я]*`,
    `${S}бля(?:т|д)[а-я]*`,
    `${S}бля${E}`,
    `${S}муд(?:ак|ил|озвон)[а-я]*`,
    `${S}г[ао]ндон[а-я]*`,
    `${S}п[ие]д(?:ор|ар|ераст|рил)[а-я]*`,
    `${S}(?:шлюх|залуп|дроч|манд[аеу]${E})[а-я]*`,
    `${S}су(?:ка|ки|ку|кой|чка|чки|чара)${E}`,
    `${S}нигер(?!и)[а-я]*`,
    `${S}(?:чурк[аиу]|чурок|жид(?:ы|а|ов|ам|овка)?|хох(?:ол|лы|лов|лам|ла)|кацап[ыа]?)${E}`,
  ].join('|'),
  'g',
);
const LINK = /https?:|www\.|t\.me|(?:^|[\s(])@[a-z][a-z0-9_]{4,}|discord|(?:[a-zа-я0-9-]+\.)+(?:ru|com|net|org|рф|io|me|gg|xyz|online|site|shop|su|info|biz|top|club|link|pro|tv|store|fun)(?![a-zа-я])|(?:\+?\d[\s()-]*){10,}/i;
const RESERVED = /админ|модер|поддержк|разработчик|систем[аы]|прибой\s*(?:бот|офиц)|admin|moder|support|owner|developer/i;

const has = (s: string) => {
  BAD.lastIndex = 0;
  return BAD.test(s);
};
/** Прячет ли строка мат за пробелами, точками или растянутыми буквами. */
function hidden(s: string): boolean {
  const f = flat(s).replace(/[*_.\-·,'"`~|]/g, '');
  const squeezed = f.replace(/([а-я])\1+/g, '$1');
  const spaced = f.replace(/(?<![а-я])([а-я])\s+(?=[а-я](?![а-я]))/g, '$1');
  return has(f) || has(squeezed) || has(spaced);
}

export function cleanChat(raw: unknown): { text: string; err?: string } {
  let t = String(raw ?? '')
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
  if (!t) return { text: '', err: 'Пустое сообщение' };
  if (LINK.test(t)) return { text: '', err: 'Ссылки, контакты и реклама в чате запрещены' };
  const letters = t.replace(/[^A-Za-zА-Яа-яЁё]/g, '');
  if (letters.length > 8 && letters.replace(/[^A-ZА-ЯЁ]/g, '').length > letters.length * 0.7) t = t[0] + t.slice(1).toLowerCase();
  const f = flat(t);
  if (has(f)) {
    BAD.lastIndex = 0;
    let out = '';
    let i = 0;
    for (const m of f.matchAll(BAD)) {
      out += t.slice(i, m.index) + '***';
      i = m.index + m[0].length;
    }
    return { text: out + t.slice(i) };
  }
  if (hidden(t)) return { text: '', err: 'Давай без ругательств' };
  return { text: t };
}
/** Можно ли носить такое имя. */
export const badName = (n: string) => RESERVED.test(n) || has(flat(n)) || hidden(n) || LINK.test(n);
/** Надписи на табло и прочий короткий текст, который видят другие. */
export const cleanBoard = (s: unknown) => {
  const t = String(s ?? '').replace(/[^А-Яа-яЁё0-9№«»" .\-–—]/g, '').slice(0, 24);
  return t && !has(flat(t)) && !hidden(t) ? t : '';
};
