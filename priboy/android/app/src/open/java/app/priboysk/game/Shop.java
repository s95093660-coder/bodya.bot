package app.priboysk.game;

import android.app.Activity;

/** Вариант для RuStore и своего сайта: кассы в приложении нет, жемчуг в онлайне продаёт сервер через ЮKassa. */
final class Shop {
    interface Answer {
        void run(boolean ok, String data);
    }

    Shop(Activity app, Runnable changed) {
    }

    /** Имя магазина для игры. Пусто: покупок внутри приложения нет. */
    String store() {
        return "";
    }

    void start() {
    }

    void resume() {
    }

    void close() {
    }

    void prices(String skus, Answer a) {
        a.run(false, "");
    }

    void buy(String sku, String account, Answer a) {
        a.run(false, "");
    }

    void pending(Answer a) {
        a.run(false, "[]");
    }

    void consume(String token, Answer a) {
        a.run(false, "");
    }
}
