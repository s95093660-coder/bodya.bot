/** Всё, что связано с секретами: шифрование токенов, вход по паролю, подписи. */
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const sha256 = (v: string | Buffer) => createHash("sha256").update(v).digest();
const equal = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);

export const randomId = (bytes = 24) => randomBytes(bytes).toString("base64url");

export class Vault {
  readonly #key: Buffer;
  readonly #password: string;

  constructor(key: Buffer, password: string) {
    this.#key = key;
    this.#password = password;
  }

  /** Ключ берём из SECRET_KEY, а если его нет, создаём один раз и храним рядом с базой. */
  static open(dataDir: string, secretKey: string, password: string): Vault {
    if (secretKey) return new Vault(sha256(secretKey), password);
    mkdirSync(dataDir, { recursive: true });
    const file = join(dataDir, "secret.key");
    if (!existsSync(file)) writeFileSync(file, randomBytes(32).toString("hex"), { mode: 0o600, flag: "wx" });
    const key = Buffer.from(readFileSync(file, "utf8").trim(), "hex");
    if (key.length !== 32) throw new Error(`Файл ${file} повреждён: в нём должен быть ключ из 64 знаков`);
    return new Vault(key, password);
  }

  seal(text: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", this.#key, iv);
    const body = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
    return "v1." + Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
  }

  /** null, если строка чужая, испорчена или зашифрована другим ключом. */
  unseal(sealed: string | null | undefined): string | null {
    if (!sealed?.startsWith("v1.")) return null;
    try {
      const raw = Buffer.from(sealed.slice(3), "base64url");
      const decipher = createDecipheriv("aes-256-gcm", this.#key, raw.subarray(0, 12));
      decipher.setAuthTag(raw.subarray(12, 28));
      return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
    } catch {
      return null;
    }
  }

  isPassword(given: string): boolean {
    return this.#password !== "" && equal(this.#hmac("password:" + given), this.#hmac("password:" + this.#password));
  }

  /** Пропуск для браузера. Перестаёт работать, если сменить пароль. */
  session(expires: number): string {
    return `${expires}.${this.#hmac(`session:${this.#password}:${expires}`).toString("base64url")}`;
  }

  isSession(cookie: string | undefined, now: number): boolean {
    const [expires, sign] = (cookie ?? "").split(".");
    if (!expires || !sign || !/^\d+$/.test(expires) || Number(expires) < now) return false;
    return equal(Buffer.from(sign, "base64url"), this.#hmac(`session:${this.#password}:${expires}`));
  }

  #hmac(text: string): Buffer {
    return createHmac("sha256", this.#key).update(text).digest();
  }
}

/** Запрос от Meta с подписью секретом приложения. null, если подпись не сошлась. */
export function readSignedRequest(signed: string, secret: string): { user_id?: string } | null {
  const [sign, payload] = signed.split(".");
  if (!sign || !payload || !secret) return null;
  if (!equal(Buffer.from(sign, "base64url"), createHmac("sha256", secret).update(payload).digest())) return null;
  try {
    // id длиннее, чем помещается в число JavaScript: берём его строкой
    const json = Buffer.from(payload, "base64url").toString("utf8").replace(/("user_id"\s*:\s*)(\d+)/, '$1"$2"');
    return JSON.parse(json) as { user_id?: string };
  } catch {
    return null;
  }
}
