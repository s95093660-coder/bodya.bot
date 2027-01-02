"""SQLite storage: users, quotas, payments."""
import json
import sqlite3
import time

SCHEMA = """
CREATE TABLE IF NOT EXISTS users(
  id INTEGER PRIMARY KEY, lang TEXT, waiting TEXT, ideas TEXT, created REAL,
  free_ideas INTEGER DEFAULT 0, free_script INTEGER DEFAULT 0,
  paid_ideas INTEGER DEFAULT 0, paid_script INTEGER DEFAULT 0,
  grant_until REAL DEFAULT 0);
CREATE TABLE IF NOT EXISTS payments(
  charge TEXT PRIMARY KEY, user_id INTEGER, stars INTEGER, until REAL, refunded INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS days(day TEXT PRIMARY KEY, free INTEGER DEFAULT 0);
"""
KINDS = ("ideas", "script")


class Store:
    def __init__(self, path, free_limit=3, paid_limit=100, free_daily=100):
        self.free_limit, self.paid_limit, self.free_daily = free_limit, paid_limit, free_daily
        self.db = sqlite3.connect(path, isolation_level=None)
        self.db.row_factory = sqlite3.Row
        self.db.executescript(SCHEMA)
        self.dirty = False

    def _write(self, sql, args=()):
        self.dirty = True
        return self.db.execute(sql, args).rowcount

    def user(self, uid):
        if not (row := self.db.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()):
            self._write("INSERT INTO users(id, created) VALUES(?,?)", (uid, time.time()))
            row = self.db.execute("SELECT * FROM users WHERE id=?", (uid,)).fetchone()
        return row

    def set(self, uid, **fields):
        self.user(uid)
        cols = ", ".join(f"{name}=?" for name in fields)
        self._write(f"UPDATE users SET {cols} WHERE id=?", (*fields.values(), uid))

    def set_ideas(self, uid, ideas):
        self.set(uid, ideas=json.dumps(ideas, ensure_ascii=False))

    def idea(self, uid, index):
        ideas = json.loads(self.user(uid)["ideas"] or "[]")
        return ideas[index] if 0 <= index < len(ideas) else None

    def paid_until(self, uid):
        """End of paid (or granted) access as a unix time; 0 when there is none."""
        row = self.db.execute("SELECT MAX(until) m FROM payments WHERE user_id=? AND refunded=0", (uid,)).fetchone()
        until = max(row["m"] or 0, self.user(uid)["grant_until"])
        return until if until > time.time() else 0

    def left(self, uid, kind):
        assert kind in KINDS
        user = self.user(uid)
        if self.paid_until(uid):
            return max(0, self.paid_limit - user[f"paid_{kind}"])
        return max(0, self.free_limit - user[f"free_{kind}"])

    def take(self, uid, kind):
        """Reserve one generation. Returns (plan, None) or (None, reason)."""
        plan = "paid" if self.paid_until(uid) else "free"
        if not self.left(uid, kind):
            return None, f"{plan}_limit"
        if plan == "free":
            day = time.strftime("%Y-%m-%d", time.gmtime())
            self._write("INSERT OR IGNORE INTO days(day) VALUES(?)", (day,))
            if not self._write("UPDATE days SET free=free+1 WHERE day=? AND free<?", (day, self.free_daily)):
                return None, "busy"
        self._write(f"UPDATE users SET {plan}_{kind}={plan}_{kind}+1 WHERE id=?", (uid,))
        return plan, None

    def give_back(self, uid, kind, plan):
        self._write(f"UPDATE users SET {plan}_{kind}=MAX(0, {plan}_{kind}-1) WHERE id=?", (uid,))

    def add_payment(self, charge, uid, stars, until):
        """Idempotent: Telegram may deliver the same payment twice."""
        self.user(uid)
        new = self._write("INSERT OR IGNORE INTO payments(charge,user_id,stars,until) VALUES(?,?,?,?)",
                          (charge, uid, stars, until))
        if new:
            self.set(uid, paid_ideas=0, paid_script=0)
        return bool(new)

    def last_payment(self, uid):
        return self.db.execute("SELECT * FROM payments WHERE user_id=? AND refunded=0 ORDER BY until DESC", (uid,)).fetchone()

    def mark_refunded(self, charge):
        self._write("UPDATE payments SET refunded=1 WHERE charge=? AND refunded=0", (charge,))

    def stats(self):
        def one(sql, *args):
            return self.db.execute(sql, args).fetchone()[0] or 0
        return {
            "users": one("SELECT COUNT(*) FROM users"),
            "active": one("SELECT COUNT(DISTINCT user_id) FROM payments WHERE refunded=0 AND until>?", time.time()),
            "stars": one("SELECT SUM(stars) FROM payments WHERE refunded=0"),
            "scripts": one("SELECT SUM(free_script+paid_script) FROM users"),
        }

    def dump(self):
        return self.db.serialize()

    def load(self, data):
        source = sqlite3.connect(":memory:")
        source.deserialize(data)
        source.execute("SELECT COUNT(*) FROM users")  # fails early on a damaged file
        source.backup(self.db)
        source.close()
        self.db.executescript(SCHEMA)
