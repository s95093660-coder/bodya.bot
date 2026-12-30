// Сюжет: четырнадцать шагов от вокзала до собственного дела. Каждый шаг учит одной механике.
import type { Game, Goal } from './game';
import { CAST } from './cast';
import { BIZ } from '../../shared/catalog';

type Ev = 'enter' | 'leave' | 'job' | 'paid' | 'race' | 'win' | 'buy' | 'tune' | 'eat' | 'collect' | 'open';
interface Step { title: string; hint: string | ((g: Game) => string); goal?: (g: Game) => Goal | null; at?: number; begin?: (s: Story) => Promise<void> | void; ev?: [Ev, string?]; n?: number; end?: (s: Story) => Promise<void>; ready?: (g: Game) => boolean }
const poi = (g: Game, id: string, label?: string, r = 2.2): Goal => { const p = g.city.poi[id]; return { x: p.x, z: p.z, label: label ?? p.name, icon: p.icon || 'pin', r }; };
const npc = (g: Game, id: string): Goal => { const n = g.places.npc(id); return { x: n.x, z: n.z, label: n.name, icon: 'chat', r: 1.8 }; };

export class Story {
  g: Game; n = 0; private busy = false; private begun = -1; private wait = 0; private steps: Step[];
  constructor(g: Game) {
    this.g = g; const S = (id: string, ...t: string[]) => this.talk(id, t);
    this.steps = [
      { title: 'Запах моря', hint: 'Дойди до пекарни тёти Зины', goal: (q) => npc(q, 'zina'), at: 3.2, begin: () => g.ui.sms('Дед Матвей', 'Приехал? Молодец. Дуй к Зине в пекарню, она ключи от гаража держит. Твой дед велел отдать лично в руки.'), end: () => S('zina', `Ой, да это же внук Андреича! ${g.save.name}, верно? Вылитый дед, только без усов.`, 'Он тебе гараж оставил. Семнадцатый. И то, что в гараже. Держи ключи — и булочку, с дороги.') },
      { title: 'Хлеб насущный', hint: 'Поешь: здоровье важнее', goal: (q) => poi(q, 'bakery'), ev: ['eat'], begin: () => g.ui.toast('Зайди в пекарню и купи что-нибудь', 'info', 'coffee'), end: async () => { g.ui.toast('Еда восстанавливает здоровье', 'good', 'heart'); } },
      { title: 'Первая копейка', hint: (q) => (q.save.work === 'courier' ? 'Доставь два заказа' : 'Устройся курьером у Вики'), goal: (q) => npc(q, 'vika'), ev: ['paid', 'courier'], n: 2, begin: () => S('zina', 'Денег-то с собой немного? На углу «Стриж» курьеров набирает. Спроси Вику: мопед дают, смелость — своя.'), end: async () => g.ui.sms('Дед Матвей', 'Видел тебя на мопеде. Не упал — уже хорошо. Приходи к гаражам, буду у семнадцатого.') },
      { title: 'Гараж №17', hint: 'Найди деда Матвея у гаражей', goal: (q) => npc(q, 'matvey'), at: 3.4, end: () => S('matvey', 'Ну здравствуй. Вот он, семнадцатый. Дед твой в нём полжизни провёл.', 'А это «Волна-5». Краска облезла, мотор кашляет, но сердце — железное. Теперь она твоя.', 'Садись. Не бойся, она чувствует, когда боятся.') },
      { title: 'Сердце железное', hint: 'Садись в «Волну» и прокатись до СТО «Винт»', goal: (q) => (q.player.car === q.own && q.own ? poi(q, 'tuning', 'СТО «Винт»', 5) : q.own ? { x: q.own.x, z: q.own.z, label: 'Твоя «Волна»', icon: 'car', r: 2.4 } : poi(q, 'garageCar', 'Гараж')), at: 8, begin: () => { if (!g.own) { const p = g.city.poi.garageCar; g.spawnOwn(p.x, p.z, p.yaw); } }, ready: (q) => q.player.car === q.own && !!q.own, end: () => S('gosha', 'Опа! Это ж Андреича машина! Я под ней вырос. Буквально: она мне в детстве на ногу наехала.', 'Загоняй. Компрессор мой сейчас споёт — и поедет твоя «Волна» как новая. Ну… почти.') },
      { title: 'Второе дыхание', hint: 'Улучши или перекрась машину на СТО', goal: (q) => poi(q, 'tuning', 'СТО «Винт»', 5), ev: ['tune'], begin: () => g.ui.toast('Заедь в зону мастерской и открой тюнинг', 'info', 'wrench'), end: () => S('gosha', 'Красота! Слушай, тут Лера с радио гонку собирает. Тебе с такой машиной сам шторм велел.') },
      { title: 'Прибой FM', hint: 'Познакомься с Лерой у старта гонок', goal: (q) => npc(q, 'lera'), at: 9, end: () => S('lera', 'Стоп! Это та самая «Волна»? Я про неё эфир делала, когда ещё в школе училась!', 'Я Лера Штиль, «Прибой FM». По ночам город гоняет, а я веду репортаж. Приезжай на Набережную — покажи, что дедова машина ещё дышит.') },
      { title: 'Ночная Набережная', hint: 'Финишируй в гонке', goal: (q) => poi(q, 'raceStart', 'Старт гонок', 6), ev: ['race'], end: async () => { await S('lera', 'Ты слышал?! Мне весь эфир звонили: «Кто это на бежевой „Волне“?» Поздравляю, ты теперь местный.'); g.ui.sms('Капитан Рудаков', 'Рудаков говорит. Смотритель маяка. Твой дед мне был должен разговор. Приезжай к маяку, верну долг тебе.'); } },
      { title: 'Свет маяка', hint: 'Доберись до маяка', goal: (q) => npc(q, 'rudakov'), at: 4, end: () => S('rudakov', 'Дед твой причал спас в шторм девяносто девятого. А бумагу, что причал — городской, спрятали.', 'Теперь Вольская хочет поставить там забор и берег продать. Бумагу я сохранил. Но прежде узнай, чем город живёт: поработай в порту, послушай людей.') },
      { title: 'Портовая правда', hint: (q) => (q.save.work === 'loader' ? 'Перенеси 3 ящика в порту' : 'Устройся грузчиком у Семёныча'), goal: (q) => npc(q, 'semyon'), ev: ['paid', 'loader'], n: 3, end: async () => g.ui.sms('Михалыч', 'Слышал, ты в порту был. Мужики говорят — толковый. Заходи на шаурму, есть разговор без лишних ушей.') },
      { title: 'Соус и тайны', hint: 'Поговори с Михалычем', goal: (q) => npc(q, 'mihalych'), at: 3, end: () => S('mihalych', 'Вольская скупает точки вдоль моря. Ко мне приходила. Я ей — двойную с острым, она мне — договор.', 'Одному не выстоять. Но если свои люди возьмут дело в свои руки, берег останется городу. Начни с малого — «Пенка» как раз продаётся.') },
      { title: 'Своё дело', hint: 'Купи первый бизнес', goal: (q) => { const b = BIZ.find((x) => !q.save.biz[x.id]); return b ? poi(q, b.poi, b.name) : null; }, ev: ['buy', 'biz'], begin: () => { if (Object.keys(g.save.biz).length) void this.finish(); }, end: async () => { g.ui.toast('Бизнес приносит деньги, даже когда ты офлайн', 'good', 'coins'); await S('mihalych', 'Вот это по-нашему! Теперь ты не приезжий, ты — хозяин. С таким и Вольская поговорит всерьёз.'); } },
      { title: 'Большой разговор', hint: 'Встреться с Ингой Вольской у мэрии', goal: (q) => npc(q, 'inga'), at: 3.2, end: () => S('inga', 'Значит, это вы. Бежевая «Волна», ночные гонки, кофейня. Быстро растёте.', 'Бумага смотрителя? Настоящая… Знаете, я ведь тоже здесь выросла. Просто об этом все забыли. И я сама — тоже.', 'Берег остаётся городу. Но за вами — фестиваль на Летней сцене. Не подведите.') },
      { title: 'Девятый вал', hint: 'Приходи на Летнюю сцену', goal: (q) => poi(q, 'stage', 'Летняя сцена'), at: 5, end: async () => { g.fx.confetti(g.px, g.py, g.pz, 90); g.audio.sfx('win'); await S('lera', 'Прибойск, вы это слышите?! Берег — наш! И сделал это человек, который месяц назад вышел из поезда с одним рюкзаком!'); await S('matvey', 'Андреич бы гордился. Ну что, поехали дальше? Город большой.'); g.ui.banner('Конец первой главы', 'Город открыт полностью. Продолжение — в следующих сезонах', 'crown', true); } },
    ];
  }
  get step(): Step | null { return this.steps[this.g.save.story] ?? null; }
  get total() { return this.steps.length; }
  private async talk(id: string, lines: string[]) { const c = CAST[id], n = this.g.places.npc(id); n.said = 1e9; await this.g.ui.dialog(c.name, c.role, lines, c.color, c.look); n.said = 0; }
  goalNow(): Goal | null { return this.g.save.made ? this.step?.goal?.(this.g) ?? null : null; }

  on(e: Ev, id?: string) { const s = this.step; if (!s?.ev || this.busy || s.ev[0] !== e || (s.ev[1] && s.ev[1] !== id)) return; this.n++; if (this.n >= (s.n ?? 1)) { this.wait = 1.3; } }
  update(dt: number) {
    const g = this.g, s = this.step; if (!g.save.made || !g.started) return; if (!s) { if (!g.jobs.active && !g.races.active) g.goal = null; return; }
    if (this.begun !== g.save.story && !this.busy && !g.ui.modal && !g.fading && !g.races.active) { this.begun = g.save.story; this.n = 0; const r = s.begin?.(this); if (r) { this.busy = true; void r.finally(() => { this.busy = false; }); } }
    if (!g.jobs.active && !g.races.active && !g.places.trial) { g.goal = s.goal?.(g) ?? null; if (!this.busy) { const h = typeof s.hint === 'string' ? s.hint : s.hint(g); g.ui.objective({ icon: 'star', title: s.title, sub: s.n ? `${h}: ${this.n} из ${s.n}` : h, story: true }); } }
    if (this.wait > 0 && (this.wait -= dt) <= 0) { if (g.races.active || g.ui.modal || g.player.busy) this.wait = 0.5; else void this.finish(); return; }
    if (s.at && !this.busy && g.goal && !g.jobs.active && !g.places.trial && !g.ui.modal && !g.player.busy && (!s.ready || s.ready(g)) && Math.hypot(g.goal.x - g.px, g.goal.z - g.pz) < s.at && (g.player.car ? g.player.car.body.speed < 1.2 : true)) void this.finish();
  }
  private async finish() {
    if (this.busy) return; const g = this.g, s = this.step!; this.busy = true; g.ui.objective(null); try { await s.end?.(this); } finally { this.busy = false; }
    const i = g.save.story, r = g.act({ t: 'story', step: i }, true); if (r.ok) { g.ui.reward(`Глава ${i + 1}: ${s.title}`, r); g.audio.sfx('story'); if (i === 3) { const p = g.city.poi.garageCar; g.spawnOwn(p.x, p.z, p.yaw); } }
  }
}
