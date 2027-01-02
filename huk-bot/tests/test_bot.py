import asyncio
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

from aiogram import Bot, Dispatcher
from aiogram.client.default import DefaultBotProperties
from aiogram.client.session.base import BaseSession
from aiogram.types import Chat, Message, StarTransactions, Update, User

sys.path.insert(0, str(Path(__file__).parents[1]))
from bot import App, chunks  # noqa: E402
from store import Store  # noqa: E402
from writer import Scene, Script, WriterError  # noqa: E402

ADMIN, UID = 1, 7


class FakeSession(BaseSession):
    def __init__(self):
        super().__init__()
        self.calls, self.chat, self.ledger = [], None, []

    async def make_request(self, bot, method, timeout=None):
        self.calls.append(method)
        name = type(method).__name__
        if name == "CreateInvoiceLink":
            return "https://t.me/$x"
        if name == "GetStarTransactions":
            return StarTransactions.model_validate({"transactions": self.ledger})
        if name in ("SendMessage", "SendDocument"):
            return Message(message_id=len(self.calls), date=datetime.now(timezone.utc), chat=Chat(id=method.chat_id, type="private"))
        return True

    async def stream_content(self, *args, **kwargs):
        yield b""

    async def close(self):
        pass

    def named(self, name):
        return [c for c in self.calls if type(c).__name__ == name]

    def said(self):
        return "\n".join(c.text for c in self.named("SendMessage"))


class FakeWriter:
    error = None

    async def ideas(self, niche, lang):
        if self.error:
            raise self.error
        return [{"title": f"<Идея {n}>", "hook": "a & b"} for n in range(10)]

    async def script(self, topic, lang):
        if self.error:
            raise self.error
        self.topic = topic
        return Script(title="T<", hook="H", scenes=[Scene(seconds=3, voice="v", visual="w")], cta="c", caption="d", hashtags=["#x", "y"])


def make(writer=None, **limits):
    session = FakeSession()
    bot = Bot("1:A", session=session, default=DefaultBotProperties(parse_mode="HTML"))
    app = App(bot, Store(":memory:", **limits), writer, ADMIN, 1000)
    dp = Dispatcher()
    dp.include_router(app.router)

    def send(uid=UID, **fields):
        user = {"id": uid, "is_bot": False, "first_name": "U", "language_code": "ru"}
        message = {"message_id": 1, "date": 1, "chat": {"id": uid, "type": "private"}, "from": user}
        if "data" in fields:
            body = {"callback_query": {"id": "1", "from": user, "chat_instance": "1", "data": fields["data"], "message": message}}
        elif "checkout" in fields:
            body = {"pre_checkout_query": {"id": "1", "from": user, "currency": "XTR", "total_amount": 1000, "invoice_payload": fields["checkout"]}}
        else:
            text = fields.get("text", "")
            if text.startswith("/"):
                fields["entities"] = [{"type": "bot_command", "offset": 0, "length": len(text.split()[0])}]
            body = {"message": {**message, **fields}}
        asyncio.run(dp.feed_update(bot, Update.model_validate({"update_id": 1, **body}, context={"bot": bot})))
    return app, session, send


def payment(charge="c1"):
    return {"currency": "XTR", "total_amount": 1000, "invoice_payload": "sub", "telegram_payment_charge_id": charge,
            "provider_payment_charge_id": "", "subscription_expiration_date": int(time.time()) + 2592000, "is_recurring": True}


def test_ideas_then_script():
    writer = FakeWriter()
    app, session, send = make(writer)
    send(text="/start")
    send(data="ask:niche")
    send(text="фитнес")
    assert "&lt;Идея 0&gt;" in session.said()
    send(data="pick:2")
    assert "Идея 2" in writer.topic and "T&lt;" in session.said() and "#x #y" in session.said()
    assert app.store.left(UID, "ideas") == 2 and app.store.left(UID, "script") == 2


def test_free_limit_leads_to_invoice_and_payment_unlocks():
    app, session, send = make(FakeWriter(), free_limit=1)
    for _ in range(2):
        send(data="ask:topic")
        send(text="тема")
    invoice, = session.named("CreateInvoiceLink")
    assert (invoice.currency, invoice.prices[0].amount, invoice.subscription_period) == ("XTR", 1000, 2592000)
    send(checkout="sub")
    assert session.named("AnswerPreCheckoutQuery")[-1].ok
    send(successful_payment=payment())
    send(data="ask:topic")
    send(text="тема")
    assert app.store.left(UID, "script") == 99
    send(successful_payment=payment())  # a repeated delivery must not reset the quota
    assert app.store.left(UID, "script") == 99
    send(successful_payment=payment("c2"))  # a renewal does
    assert app.store.left(UID, "script") == 100


def test_failure_returns_the_attempt():
    writer = FakeWriter()
    app, session, send = make(writer)
    writer.error = WriterError("x")
    send(data="ask:topic")
    send(text="тема")
    assert app.store.left(UID, "script") == 3 and not app.in_work
    assert any(c.chat_id == ADMIN for c in session.named("SendMessage"))


def test_nothing_is_sold_without_a_key():
    app, session, send = make(None)
    send(data="sub")
    send(checkout="sub")
    assert not session.named("CreateInvoiceLink") and not session.named("AnswerPreCheckoutQuery")[-1].ok


def test_admin_commands_are_private():
    app, session, send = make(FakeWriter())
    send(text=f"/grant {UID} 30")
    assert not app.store.paid_until(UID)
    send(ADMIN, text=f"/grant {UID} 30")
    assert app.store.paid_until(UID)


def test_refund_closes_access():
    app, session, send = make(FakeWriter())
    send(successful_payment=payment())
    send(ADMIN, text=f"/refund {UID}")
    assert session.named("RefundStarPayment") and session.named("EditUserStarSubscription")[0].is_canceled
    assert not app.store.paid_until(UID)


def test_payments_are_recovered_from_telegram():
    app, session, send = make(FakeWriter())
    user = {"id": UID, "is_bot": False, "first_name": "U"}
    party = {"type": "user", "transaction_type": "invoice_payment", "user": user, "invoice_payload": "sub", "subscription_period": 2592000}
    session.ledger = [{"id": "a", "amount": 1000, "date": int(time.time()), "source": party},
                      {"id": "b", "amount": 1000, "date": int(time.time()), "source": {**party, "user": {**user, "id": 8}}},
                      {"id": "b", "amount": 1000, "date": int(time.time()), "receiver": {**party, "user": {**user, "id": 8}}}]
    asyncio.run(app.sync_payments())
    assert app.store.paid_until(UID) and not app.store.paid_until(8)


def test_backup_round_trip():
    app, session, send = make(FakeWriter())
    send(text="/start")
    asyncio.run(app.backup())
    assert session.named("PinChatMessage")
    other = Store(":memory:")
    other.load(app.store.dump())
    assert other.stats()["users"] == 1


def test_daily_free_cap_and_chunks():
    store = Store(":memory:", free_daily=1)
    assert store.take(1, "ideas") == ("free", None)
    assert store.take(2, "ideas") == (None, "busy")
    parts = list(chunks("\n".join(["x" * 100] * 100)))
    assert len(parts) > 1 and all(len(p) <= 4096 for p in parts)


def test_own_service_messages_are_ignored():
    app, session, send = make(FakeWriter())
    bot_user = {"id": 99, "is_bot": True, "first_name": "B"}
    send(text="x", **{"from": bot_user})
    assert not session.calls and not app.store.stats()["users"]
