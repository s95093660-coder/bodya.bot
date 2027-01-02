"""Хук: Telegram bot that writes short-video scripts, with a Telegram Stars subscription."""
import asyncio
import hashlib
import logging
import os
import time
from datetime import datetime, timedelta, timezone
from html import escape

from aiogram import Bot, Dispatcher, F, Router
from aiogram.client.default import DefaultBotProperties
from aiogram.exceptions import TelegramAPIError, TelegramBadRequest, TelegramForbiddenError
from aiogram.filters import Command, CommandObject, CommandStart
from aiogram.types import (BufferedInputFile, CallbackQuery, InlineKeyboardButton, InlineKeyboardMarkup,
                           InputMediaDocument, LabeledPrice, Message, PreCheckoutQuery)
from aiogram.utils.chat_action import ChatActionSender
from aiogram.webhook.aiohttp_server import SimpleRequestHandler, setup_application
from aiohttp import web

from store import Store
from texts import TEXTS
from writer import Writer, WriterError

log = logging.getLogger("huk")
MONTH = 30 * 24 * 3600  # the only subscription period Telegram Stars supports
PAYLOAD = "sub"
BACKUP_NAME = "huk-backup.db"


def buttons(*rows):
    return InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text=text, **({"url": to} if to.startswith("https://") else {"callback_data": to}))
         for text, to in row] for row in rows])


def chunks(text, size=4000):
    """Split on line breaks, so HTML tags (which never span lines) stay whole."""
    part = ""
    for line in text.split("\n"):
        if part and len(part) + len(line) + 1 > size:
            yield part
            part = ""
        part += line + "\n"
    yield part


class App:
    def __init__(self, bot, store, writer=None, admin_id=0, price=1000):
        self.bot, self.store, self.writer, self.admin_id, self.price = bot, store, writer, admin_id, price
        self.in_work = set()
        self.backup_id = None
        self.alerted = 0
        self.backup_lock = asyncio.Lock()
        self.router = Router()
        self.register()

    # --- helpers ---
    def lang(self, user):
        saved = self.store.user(user.id)["lang"]
        return saved or ("uk" if user.language_code == "uk" else "ru")

    def t(self, lang, key, **values):
        return TEXTS[lang][key].format(price=self.price, paid=self.store.paid_limit,
                                       free=self.store.free_limit, **values)

    async def say(self, uid, text, markup=None):
        return await self.bot.send_message(uid, text, reply_markup=markup)

    async def alert(self, text):
        """Tell the admin about a failure, at most once an hour."""
        log.error(text)
        if self.admin_id and time.time() - self.alerted > 3600:
            self.alerted = time.time()
            try:
                await self.say(self.admin_id, "⚠️ " + escape(text[:1000]))
            except TelegramAPIError:
                log.warning("the admin has not started the bot")

    async def menu(self, user):
        lang = self.lang(user)
        self.store.set(user.id, waiting=None)
        await self.say(user.id, self.t(lang, "hello"), buttons(
            [(self.t(lang, "b_ideas"), "ask:niche")], [(self.t(lang, "b_topic"), "ask:topic")],
            [(self.t(lang, "b_sub"), "sub"), (self.t(lang, "b_me"), "me")],
            [(self.t(lang, "b_lang"), "lang:" + ("uk" if lang == "ru" else "ru"))]))

    async def offer(self, user):
        lang = self.lang(user)
        if self.store.paid_until(user.id):
            return await self.me(user)
        if not self.writer:  # never sell what the bot cannot deliver yet
            return await self.say(user.id, self.t(lang, "soon"))
        link = await self.bot.create_invoice_link(
            title=self.t(lang, "invoice"), description=self.t(lang, "invoice_text"), payload=PAYLOAD,
            currency="XTR", prices=[LabeledPrice(label=self.t(lang, "invoice"), amount=self.price)],
            subscription_period=MONTH)
        await self.say(user.id, self.t(lang, "offer"),
                       buttons([(self.t(lang, "b_pay"), link)], [(self.t(lang, "b_menu"), "menu")]))

    async def me(self, user):
        lang, until = self.lang(user), self.store.paid_until(user.id)
        left = {kind: self.store.left(user.id, kind) for kind in ("script", "ideas")}
        text = self.t(lang, "active", date=self.date(until), **left) if until else self.t(lang, "free_me", **left)
        await self.say(user.id, text, buttons([(self.t(lang, "b_menu"), "menu")]))

    @staticmethod
    def date(stamp):
        return datetime.fromtimestamp(stamp, timezone.utc).strftime("%d.%m.%Y")

    # --- generation ---
    async def generate(self, user, kind, text):
        uid, lang = user.id, self.lang(user)
        if not self.writer:
            return await self.say(uid, self.t(lang, "soon"))
        if uid in self.in_work:
            return await self.say(uid, self.t(lang, "wait"))
        plan, reason = self.store.take(uid, kind)
        if not plan:
            await self.say(uid, self.t(lang, reason))
            return await self.offer(user) if reason == "free_limit" else None
        self.in_work.add(uid)
        done = False
        try:
            self.store.set(uid, waiting=None)
            await self.say(uid, self.t(lang, "working"))
            async with ChatActionSender.typing(bot=self.bot, chat_id=uid):
                result = await getattr(self.writer, kind)(text, lang)
            await (self.send_ideas if kind == "ideas" else self.send_script)(uid, lang, result)
            done = True
        except WriterError as error:
            await self.say(uid, self.t(lang, "refused" if error.refused else "failed"))
            if not error.refused:
                await self.alert(f"Генерация не работает: {error}")
        finally:
            self.in_work.discard(uid)
            if not done:
                self.store.give_back(uid, kind, plan)

    async def send_ideas(self, uid, lang, ideas):
        self.store.set_ideas(uid, ideas)
        listing = "\n\n".join(f"<b>{n}. {escape(i['title'])}</b>\n{escape(i['hook'])}" for n, i in enumerate(ideas, 1))
        parts = list(chunks(self.t(lang, "ideas", list=listing)))
        numbers = [(str(n + 1), f"pick:{n}") for n in range(len(ideas))]
        for part in parts[:-1]:
            await self.say(uid, part)
        await self.say(uid, parts[-1], buttons(numbers[:5], numbers[5:], [(self.t(lang, "b_menu"), "menu")]))

    async def send_script(self, uid, lang, script):
        lines = [f"🎬 <b>{escape(script.title)}</b>", "", f"🪝 <b>{escape(script.hook)}</b>", "",
                 f"<b>{self.t(lang, 'scenes')}</b>"]
        for n, scene in enumerate(script.scenes, 1):
            lines += ["", f"<b>{n}. {scene.seconds} {self.t(lang, 'sec')}</b>",
                      f"🎙 {escape(scene.voice)}", f"🎥 <i>{escape(scene.visual)}</i>"]
        tags = " ".join("#" + tag.lstrip("#") for tag in script.hashtags)
        lines += ["", f"📣 {escape(script.cta)}", "", f"<b>{self.t(lang, 'caption')}</b>",
                  escape(script.caption), escape(tags), "",
                  self.t(lang, "left", n=self.store.left(uid, "script"))]
        parts = list(chunks("\n".join(lines)))
        for part in parts[:-1]:
            await self.say(uid, part)
        await self.say(uid, parts[-1], buttons([(self.t(lang, "b_ideas"), "ask:niche")],
                                               [(self.t(lang, "b_topic"), "ask:topic")]))

    # --- payments ---
    async def paid(self, message):
        payment, user = message.successful_payment, message.from_user
        until = payment.subscription_expiration_date
        until = until.timestamp() if isinstance(until, datetime) else (until or time.time() + MONTH)
        if self.store.add_payment(payment.telegram_payment_charge_id, user.id, payment.total_amount, until):
            await self.say(user.id, self.t(self.lang(user), "paid_ok", date=self.date(until)))
            if self.admin_id:
                try:
                    await self.say(self.admin_id, f"💰 {payment.total_amount} ⭐ от <code>{user.id}</code>")
                except TelegramAPIError:
                    log.warning("could not notify the admin about a payment")
            await self.backup()

    async def sync_payments(self):
        """Telegram's own ledger is the source of truth, so no payment is lost with the local file."""
        offset, refunds = 0, []
        while True:
            page = (await self.bot.get_star_transactions(offset=offset, limit=100)).transactions
            for item in page:
                source, receiver = item.source, item.receiver
                if getattr(source, "invoice_payload", None) == PAYLOAD:
                    period = source.subscription_period or MONTH
                    period = period.total_seconds() if isinstance(period, timedelta) else period
                    self.store.add_payment(item.id, source.user.id, item.amount, item.date.timestamp() + period)
                elif getattr(receiver, "user", None):
                    refunds.append(item.id)
            offset += len(page)
            if len(page) < 100:
                break
        for charge in refunds:
            self.store.mark_refunded(charge)

    # --- backup: the database lives as a pinned file in the admin chat ---
    async def restore(self):
        if not self.admin_id:
            return
        try:
            pinned = (await self.bot.get_chat(self.admin_id)).pinned_message
        except (TelegramBadRequest, TelegramForbiddenError):
            return log.warning("no backup: the admin has not started the bot")
        # Other errors propagate on purpose: starting empty would overwrite a good backup.
        document = getattr(pinned, "document", None)
        if not document or document.file_name != BACKUP_NAME or pinned.from_user.id != self.bot.id:
            return
        self.backup_id = pinned.message_id
        if not self.store.stats()["users"]:
            self.store.load((await self.bot.download(document)).read())
            log.info("restored the backup")

    async def backup(self):
        if not self.admin_id or not self.store.dirty:
            return
        async with self.backup_lock:
            self.store.dirty = False
            file = BufferedInputFile(self.store.dump(), BACKUP_NAME)
            try:
                if self.backup_id:
                    try:
                        await self.bot.edit_message_media(
                            chat_id=self.admin_id, message_id=self.backup_id,
                            media=InputMediaDocument(media=file, caption="Служебный файл бота. Не открепляй и не удаляй."))
                        return
                    except TelegramBadRequest:
                        self.backup_id = None
                sent = await self.bot.send_document(self.admin_id, file, disable_notification=True,
                                                    caption="Служебный файл бота. Не открепляй и не удаляй.")
                await self.bot.pin_chat_message(self.admin_id, sent.message_id, disable_notification=True)
                self.backup_id = sent.message_id
            except TelegramAPIError as error:
                self.store.dirty = True
                log.warning("backup failed: %s", error)

    async def backup_loop(self):
        while True:
            await asyncio.sleep(30)
            try:
                await self.backup()
            except Exception:
                log.exception("backup failed")

    # --- handlers ---
    def register(self):
        r = self.router
        r.message.filter(F.chat.type == "private", ~F.from_user.is_bot)  # skips our own "pinned" notices
        r.callback_query.filter(F.message.chat.type == "private")
        admin = F.from_user.id == self.admin_id

        @r.pre_checkout_query()
        async def pre_checkout(query: PreCheckoutQuery):
            ok = query.invoice_payload == PAYLOAD and query.currency == "XTR" and self.writer is not None
            await query.answer(ok=ok, error_message=None if ok else self.t(self.lang(query.from_user), "unavailable"))

        @r.message(F.successful_payment)
        async def successful_payment(message: Message):
            await self.paid(message)

        @r.message(CommandStart())
        @r.message(Command("menu"))
        async def start(message: Message):
            await self.menu(message.from_user)

        @r.message(Command("subscribe"))
        async def subscribe(message: Message):
            await self.offer(message.from_user)

        @r.message(Command("terms"))
        async def terms(message: Message):
            await message.answer(self.t(self.lang(message.from_user), "terms"))

        @r.message(Command("paysupport"))
        async def support(message: Message, command: CommandObject):
            user, lang = message.from_user, self.lang(message.from_user)
            if not command.args or not self.admin_id:
                return await message.answer(self.t(lang, "support"))
            name = f"@{user.username}" if user.username else escape(user.full_name)
            await self.say(self.admin_id, f"❓ {name} <code>{user.id}</code>\n{escape(command.args[:3000])}")
            await message.answer(self.t(lang, "support_ok"))

        @r.message(Command("stats"), admin)
        async def stats(message: Message):
            s = self.store.stats()
            await message.answer(f"Пользователи: {s['users']}\nАктивные подписки: {s['active']}\n"
                                 f"Получено: {s['stars']} ⭐\nСценариев: {s['scripts']}\n"
                                 f"Генерация: {'подключена' if self.writer else 'нет ключа ANTHROPIC_API_KEY'}")

        @r.message(Command("grant"), admin)
        async def grant(message: Message, command: CommandObject):
            args = (command.args or "").split()
            if len(args) != 2 or not all(a.isdecimal() for a in args) or int(args[1]) > 3650:
                return await message.answer("Формат: /grant ID дней (0 дней — забрать доступ)")
            self.store.set(int(args[0]), grant_until=time.time() + int(args[1]) * 86400, paid_ideas=0, paid_script=0)
            await message.answer("Готово.")

        @r.message(Command("refund"), admin)
        async def refund(message: Message, command: CommandObject):
            uid = (command.args or "").strip()
            payment = self.store.last_payment(int(uid)) if uid.isdecimal() else None
            if not payment:
                return await message.answer("Формат: /refund ID. Платёж не найден.")
            try:
                await self.bot.refund_star_payment(user_id=int(uid), telegram_payment_charge_id=payment["charge"])
            except TelegramBadRequest as error:
                return await message.answer(f"Telegram отказал: {escape(error.message)}")
            self.store.mark_refunded(payment["charge"])
            try:
                await self.bot.edit_user_star_subscription(
                    user_id=int(uid), telegram_payment_charge_id=payment["charge"], is_canceled=True)
            except TelegramBadRequest as error:
                await message.answer(f"Деньги возвращены, но продление не отключено: {escape(error.message)}")
            await message.answer("Возврат выполнен.")
            await self.say(int(uid), self.t(self.store.user(int(uid))["lang"] or "ru", "refund_ok"))

        @r.message()
        async def text(message: Message):
            user = message.from_user
            waiting = self.store.user(user.id)["waiting"]
            if not waiting or (message.text or "").startswith("/"):
                return await self.menu(user)
            if not (message.text or "").strip():
                return await message.answer(self.t(self.lang(user), "only_text"))
            if len(message.text) > 300:
                return await message.answer(self.t(self.lang(user), "too_long"))
            await self.generate(user, "ideas" if waiting == "niche" else "script", message.text)

        @r.callback_query()
        async def button(query: CallbackQuery):
            try:
                await query.answer()
            except TelegramBadRequest:
                pass  # the tap is too old to acknowledge (the free host was asleep)
            user, lang = query.from_user, self.lang(query.from_user)
            action, _, value = (query.data or "").partition(":")
            if action == "ask" and value in ("niche", "topic"):
                self.store.set(user.id, waiting=value)
                await self.say(user.id, self.t(lang, f"ask_{value}"))
            elif action == "pick" and value.isdecimal():
                idea = self.store.idea(user.id, int(value))
                if not idea:
                    return await self.say(user.id, self.t(lang, "old_ideas"))
                await self.generate(user, "script", f"{idea['title']}\n{idea['hook']}")
            elif action == "sub":
                await self.offer(user)
            elif action == "me":
                await self.me(user)
            else:
                if action == "lang" and value in TEXTS:
                    self.store.set(user.id, lang=value)
                await self.menu(user)

    async def start(self):
        await self.restore()
        await self.sync_payments()
        self.loop_task = asyncio.create_task(self.backup_loop())

    async def stop(self):
        self.loop_task.cancel()
        await self.backup()


def main():
    logging.basicConfig(level=logging.INFO)
    env = os.environ
    token = env.get("BOT_TOKEN", "").strip()
    if not token:
        raise SystemExit("BOT_TOKEN is not set")
    key = env.get("ANTHROPIC_API_KEY", "").strip()
    store = Store(env.get("DB_PATH", "huk.db"), int(env.get("FREE_LIMIT", 3)),
                  int(env.get("PAID_LIMIT", 100)), int(env.get("FREE_DAILY_LIMIT", 100)))
    bot = Bot(token, default=DefaultBotProperties(parse_mode="HTML"))
    app = App(bot, store, Writer(key, env.get("CLAUDE_MODEL", "claude-opus-5-6")) if key else None,
              int(env.get("ADMIN_ID", 0)), int(env.get("PRICE_STARS", 1000)))
    dp = Dispatcher()
    dp.include_router(app.router)
    dp.startup.register(app.start)
    dp.shutdown.register(app.stop)

    url = env.get("RENDER_EXTERNAL_URL", "").rstrip("/")
    if not url:
        async def polling():
            await bot.delete_webhook()
            await dp.start_polling(bot)
        return asyncio.run(polling())

    # On Render, Telegram's webhook calls wake the free service up, so the webhook is never removed.
    secret = hashlib.sha256(token.encode()).hexdigest()

    async def set_webhook():
        await bot.set_webhook(f"{url}/telegram", secret_token=secret, allowed_updates=dp.resolve_used_update_types())

    dp.startup.register(set_webhook)
    server = web.Application()

    async def health(_):
        return web.Response(text="ok")

    server.router.add_get("/", health)
    SimpleRequestHandler(dp, bot, secret_token=secret).register(server, path="/telegram")
    setup_application(server, dp, bot=bot)
    web.run_app(server, port=int(env.get("PORT", 10000)))


if __name__ == "__main__":
    main()
