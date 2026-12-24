/** Выбор картинки: с телефона или компьютера, с уменьшением перед отправкой. */
import { Image, Trash2 } from "lucide-react";
import { useRef } from "react";
import { upload, useAction } from "../api.ts";
import { Spin } from "../ui.tsx";

export function PicturePicker({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [send, busy] = useAction(async (file: File) => onChange(await upload(file)));
  return (
    <div role="group" aria-label="Картинка">
      <div className="lab">Картинка <span className="mut">(по желанию)</span></div>
      <input ref={input} type="file" accept="image/jpeg,image/png" className="vh" tabIndex={-1} aria-hidden="true" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void send(f); }} />
      {value ? (
        <div style={{ position: "relative" }}>
          <img className="ph" src={`/media/${value}`} alt="Выбранная картинка" style={{ maxHeight: 260, objectFit: "cover", borderRadius: 16 }} />
          <span className="row over"><button type="button" className="btn solid" onClick={() => input.current?.click()}>{busy ? <Spin /> : <Image className="ic" aria-hidden="true" />}Заменить</button><button type="button" className="btn sq solid" aria-label="Убрать картинку" onClick={() => onChange("")}><Trash2 className="ic" aria-hidden="true" /></button></span>
        </div>
      ) : (
        <button type="button" className="drop" disabled={busy} onClick={() => input.current?.click()}>{busy ? <Spin /> : <Image className="ic" aria-hidden="true" />}{busy ? "Загружаю" : "Добавить картинку"}</button>
      )}
    </div>
  );
}
