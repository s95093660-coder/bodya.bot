"""Generates ideas and scripts with Claude."""
import anthropic
from pydantic import BaseModel, ValidationError

LANGS = {"ru": "русский", "uk": "українська"}

IDEAS_PROMPT = """Ты — продюсер коротких вертикальных видео для TikTok и YouTube Shorts.
Пользователь пришлёт нишу. Придумай ровно 10 разных идей роликов на 20–45 секунд, которые реально снять на телефон.
title — название идеи до 60 символов. hook — фраза диктора на первые 1–3 секунды.
Не выдумывай факты и статистику, не обещай гарантированный заработок или лечение."""

SCRIPT_PROMPT = """Ты — сценарист коротких вертикальных видео с высоким удержанием.
Пользователь пришлёт тему. Напиши сценарий ролика на 30–40 секунд: примерно 75–100 слов озвучки.
hook — первая фраза на 1–3 секунды: вопрос, неожиданный факт или обещание, без приветствий.
scenes — 5–8 сцен, вместе это весь ролик. voice первой сцены начинается с hook.
voice — точный текст диктора, разговорно, короткими фразами. visual — что в кадре, чтобы снять на телефон.
seconds — длительность сцены. cta — короткий призыв в конце, он не повторяется в сценах.
caption — описание к видео, 1–2 предложения. hashtags — 5 хештегов.
Не выдумывай факты и статистику, не обещай гарантированный заработок или лечение."""


class Idea(BaseModel):
    title: str
    hook: str


class Ideas(BaseModel):
    ideas: list[Idea]


class Scene(BaseModel):
    seconds: int
    voice: str
    visual: str


class Script(BaseModel):
    title: str
    hook: str
    scenes: list[Scene]
    cta: str
    caption: str
    hashtags: list[str]


class WriterError(Exception):
    """Generation failed. `refused` means the topic itself was declined."""

    def __init__(self, message, refused=False):
        super().__init__(message)
        self.refused = refused


class Writer:
    def __init__(self, api_key, model):
        self.client = anthropic.AsyncAnthropic(api_key=api_key, timeout=120)
        self.model = model

    async def _ask(self, system, text, lang, schema):
        try:
            reply = await self.client.beta.messages.parse(
                model=self.model,
                max_tokens=8000,
                system=f"{system}\nЯзык ответа: {LANGS[lang]}.",
                messages=[{"role": "user", "content": text}],
                output_config={"effort": "low"},
                output_format=schema,
                betas=["server-side-fallback-2026-07-01"],
                fallbacks="default",
            )
        except ValidationError as error:
            raise WriterError("the reply did not match the schema") from error
        except anthropic.APIStatusError as error:
            raise WriterError(f"Claude API {error.status_code}: {error.message}") from error
        except anthropic.APIConnectionError as error:
            raise WriterError("no connection to the Claude API") from error
        if reply.stop_reason == "refusal":
            raise WriterError("refused", refused=True)
        if reply.stop_reason != "end_turn" or reply.parsed_output is None:
            raise WriterError(f"no usable output: {reply.stop_reason}")
        return reply.parsed_output

    async def ideas(self, niche, lang):
        result = await self._ask(IDEAS_PROMPT, niche, lang, Ideas)
        if not result.ideas:
            raise WriterError("empty list of ideas")
        return [idea.model_dump() for idea in result.ideas[:10]]

    async def script(self, topic, lang):
        return await self._ask(SCRIPT_PROMPT, topic, lang, Script)
