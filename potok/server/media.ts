/** Картинки к постам и аватары. Имя файла нельзя угадать: Threads забирает их по открытой ссылке. */
import { mkdirSync } from "node:fs";
import { readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { IMAGE_LIMIT } from "../shared/rules.ts";
import type { Ctx } from "./ctx.ts";
import { randomId } from "./vault.ts";

export const MEDIA_NAME = /^[A-Za-z0-9_-]{16,64}\.(jpg|png|webp)$/;
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
export type ImageType = keyof typeof EXT;

/** Смотрим на сами байты, а не на то, как файл назвали. */
export function imageType(b: Uint8Array): ImageType | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (Buffer.from(b.subarray(0, 4)).toString("latin1") === "RIFF" && Buffer.from(b.subarray(8, 12)).toString("latin1") === "WEBP") return "image/webp";
  return null;
}

const folder = (ctx: Ctx) => join(ctx.cfg.dataDir, "media");

export async function saveImage(ctx: Ctx, bytes: Uint8Array): Promise<{ name: string } | { problem: string }> {
  const type = imageType(bytes);
  if (type !== "image/jpeg" && type !== "image/png") return { problem: "Threads принимает только JPEG и PNG" };
  if (bytes.length > IMAGE_LIMIT) return { problem: "Картинка больше 8 МБ, Threads её не примет" };
  return { name: await write(ctx, bytes, type) };
}

async function write(ctx: Ctx, bytes: Uint8Array, type: ImageType): Promise<string> {
  mkdirSync(folder(ctx), { recursive: true });
  const name = `${randomId(18)}.${EXT[type]}`;
  await writeFile(join(folder(ctx), name), bytes);
  ctx.store.insert("media", { name, type, created: ctx.now() });
  return name;
}

export async function readMedia(ctx: Ctx, name: string): Promise<{ bytes: Buffer; type: string } | null> {
  const row = MEDIA_NAME.test(name) ? ctx.store.get<{ type: string }>("SELECT type FROM media WHERE name = ?", name) : undefined;
  if (!row) return null;
  try {
    return { bytes: await readFile(join(folder(ctx), name)), type: row.type };
  } catch {
    return null;
  }
}

/** Ссылки на аватары у Threads живут недолго, а в части стран не открываются вовсе. Поэтому храним копию у себя. */
export async function saveAvatar(ctx: Ctx, url: string, old: string): Promise<string> {
  try {
    if (!/^https:\/\//.test(url)) return old;
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok || Number(res.headers.get("content-length") ?? 0) > IMAGE_LIMIT) return old;
    const bytes = new Uint8Array(await res.arrayBuffer()), type = imageType(bytes);
    if (!type || bytes.length > IMAGE_LIMIT) return old;
    const before = old ? await readMedia(ctx, old) : null;
    if (before && Buffer.compare(before.bytes, Buffer.from(bytes)) === 0) return old;
    const name = await write(ctx, bytes, type);
    if (old) {
      ctx.store.run("DELETE FROM media WHERE name = ?", old);
      await rm(join(folder(ctx), old), { force: true });
    }
    return name;
  } catch {
    return old;
  }
}
