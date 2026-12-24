/** Учебный «Claude»: отвечает готовыми текстами, ключ и деньги не нужны. */
import type { Persona, Written } from "../../shared/types.ts";
import type { AccountRow } from "../store.ts";
import type { BatchPost, SlotTask, Writer } from "../writer.ts";
import { ACCOUNTS, COMMENTS, PERSONAS, POSTS, SPARE } from "./data.ts";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class DemoWriter implements Writer {
  readonly #delay: number;
  #n = 0;
  constructor(delay = 900) { this.#delay = delay; }

  #texts(a: AccountRow): string[] {
    const i = ACCOUNTS.findIndex((x) => x.nick === a.username);
    return [...POSTS.filter((p) => p[0] === i).map((p) => p[2]), ...SPARE];
  }
  #fresh(a: AccountRow, recent: string[], taken: string[] = []): string {
    const all = this.#texts(a), used = new Set([...recent, ...taken]);
    return all.find((t) => !used.has(t)) ?? `${all[this.#n++ % all.length]} Дополнение № ${this.#n}.`;
  }

  async batch(a: AccountRow, slots: SlotTask[], recent: string[]): Promise<BatchPost[]> {
    await wait(this.#delay * 2);
    const taken: string[] = [];
    return slots.map((s) => {
      const text = this.#fresh(a, recent, taken);
      taken.push(text);
      return { n: s.n, text, tag: ACCOUNTS.find((x) => x.nick === a.username)?.title.toLowerCase() ?? "", alt: "", invite: s.invite ? "Собрал всё в одном месте" : "" };
    });
  }
  async one(a: AccountRow, topic: string, recent: string[], opts: { previous?: string } = {}): Promise<Written> {
    await wait(this.#delay);
    const known: Record<string, string[]> = {
      "Вопрос читателям": ["Что вы удалили из своего профиля и ни разу не пожалели?", "Какой ваш пост неожиданно выстрелил? И какой вы до сих пор считаете недооценённым?"],
      "Ошибка недели": ["Ошибка недели: поменял сразу и текст, и время. Переходы выросли, а почему, теперь не узнаю.", "На этой неделе я проверял посты в полночь. Утром половину переписал. Больше так не делаю."],
    };
    const own = known[topic]?.find((t) => t !== opts.previous);
    return { text: own ?? this.#fresh(a, recent, opts.previous ? [opts.previous] : []), tag: "", alt: "" };
  }
  async reply(_: AccountRow, __: string, comment: { text: string }, mood = ""): Promise<string> {
    await wait(this.#delay);
    const own = COMMENTS.find((c) => c[2] === comment.text)?.[3];
    return own ? own[this.#n++ % own.length]! : mood === "Короче" ? "Спасибо, учту!" : "Спасибо, что написали. Расскажите чуть подробнее, и разберём вместе.";
  }
  async persona(): Promise<Persona[]> { await wait(this.#delay * 2); return PERSONAS; }
  async ideas(): Promise<string[]> { await wait(this.#delay); return ["Вопрос читателям", "Ошибка недели", "Совет, который можно применить сегодня"]; }
  async check(): Promise<void> {}
}
