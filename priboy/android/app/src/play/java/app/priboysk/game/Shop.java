package app.priboysk.game;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;

import com.android.billingclient.api.AccountIdentifiers;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClient.ProductType;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Касса Google Play. Деньги берёт магазин, жемчуг выдаёт игра: в одиночной игре сама, в онлайне после проверки
 * сервером. Купленное «гасится» только после выдачи, поэтому при обрыве связи покупка не пропадает.
 */
final class Shop {
    interface Answer {
        void run(boolean ok, String data);
    }

    private final Activity app;
    /** Появилась оплаченная покупка, которой никто не ждёт: наличные, промокод, прошлый запуск. */
    private final Runnable changed;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final BillingClient client;
    private final Map<String, ProductDetails> goods = new HashMap<>();
    private Answer wanted;
    private String wantedSku = "";
    private boolean started;
    private boolean closed;

    Shop(Activity app, Runnable changed) {
        this.app = app;
        this.changed = changed;
        client = BillingClient.newBuilder(app)
                .setListener((r, list) -> main.post(() -> bought(r, list)))
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection()
                .build();
    }

    String store() {
        return "gplay";
    }

    void start() {
        if (started || closed) return;
        started = true;
        client.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult r) {
                if (r.getResponseCode() == BillingResponseCode.OK) main.post(Shop.this::resume);
            }

            @Override
            public void onBillingServiceDisconnected() {
                // библиотека подключится сама при следующем обращении
            }
        });
    }

    /** Игрок вернулся в приложение: не оплатил ли он что-нибудь за это время. */
    void resume() {
        if (!started || closed || wanted != null) return;
        paid((ok, list) -> {
            if (!list.isEmpty() && wanted == null) changed.run();
        });
    }

    void close() {
        closed = true;
        main.removeCallbacksAndMessages(null);
        client.endConnection();
    }

    // ── Цены ─────────────────────────────────────────────────────────────────
    private void load(String[] skus, Runnable then) {
        List<QueryProductDetailsParams.Product> ask = new ArrayList<>();
        for (String s : skus) {
            String id = s.trim();
            if (!id.isEmpty()) ask.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(ProductType.INAPP).build());
        }
        if (ask.isEmpty() || closed) {
            then.run();
            return;
        }
        client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(ask).build(), (r, found) -> main.post(() -> {
            if (r.getResponseCode() == BillingResponseCode.OK) for (ProductDetails d : found.getProductDetailsList()) goods.put(d.getProductId(), d);
            then.run();
        }));
    }

    private static ProductDetails.OneTimePurchaseOfferDetails offer(ProductDetails d) {
        List<ProductDetails.OneTimePurchaseOfferDetails> all = d.getOneTimePurchaseOfferDetailsList();
        return all != null && !all.isEmpty() ? all.get(0) : d.getOneTimePurchaseOfferDetails();
    }

    /** Цены в валюте игрока: {"pearl_80":"79,00 ₽"}. */
    void prices(String skus, Answer a) {
        load(skus.split(","), () -> {
            JSONObject out = new JSONObject();
            for (ProductDetails d : goods.values()) {
                ProductDetails.OneTimePurchaseOfferDetails o = offer(d);
                try {
                    if (o != null) out.put(d.getProductId(), o.getFormattedPrice());
                } catch (JSONException e) {
                    // строка в JSON всегда записывается
                }
            }
            a.run(out.length() > 0, out.toString());
        });
    }

    // ── Покупка ──────────────────────────────────────────────────────────────
    /** account: чей это профиль. По нему сервер поймёт, что покупку не подменили. */
    void buy(String sku, String account, Answer a) {
        if (closed || wanted != null) {
            a.run(false, app.getString(R.string.shop_busy));
            return;
        }
        ProductDetails d = goods.get(sku);
        if (d == null) {
            load(new String[]{sku}, () -> {
                if (goods.containsKey(sku)) buy(sku, account, a);
                else a.run(false, app.getString(R.string.shop_none));
            });
            return;
        }
        BillingFlowParams.ProductDetailsParams.Builder one = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d);
        ProductDetails.OneTimePurchaseOfferDetails o = offer(d);
        if (o != null && o.getOfferToken() != null && !o.getOfferToken().isEmpty()) one.setOfferToken(o.getOfferToken());
        BillingFlowParams.Builder flow = BillingFlowParams.newBuilder().setProductDetailsParamsList(List.of(one.build()));
        if (account != null && !account.isEmpty()) flow.setObfuscatedAccountId(account.length() > 64 ? account.substring(0, 64) : account);
        wanted = a;
        wantedSku = sku;
        BillingResult r = client.launchBillingFlow(app, flow.build());
        if (r.getResponseCode() != BillingResponseCode.OK) bought(r, null);
    }

    private void answer(boolean ok, String data) {
        Answer a = wanted;
        wanted = null;
        wantedSku = "";
        if (a != null) a.run(ok, data);
    }

    private void bought(BillingResult r, List<Purchase> list) {
        if (closed) return;
        int code = r.getResponseCode();
        if (code == BillingResponseCode.OK && list != null) {
            Purchase mine = null;
            boolean other = false;
            for (Purchase p : list) {
                if (wanted != null && p.getProducts().contains(wantedSku)) mine = p;
                else if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) other = true;
            }
            if (mine != null) {
                boolean ok = mine.getPurchaseState() == Purchase.PurchaseState.PURCHASED;
                answer(ok, ok ? mine.getPurchaseToken() : app.getString(R.string.shop_wait));
            }
            if (other) changed.run();
        } else if (code == BillingResponseCode.USER_CANCELED) {
            answer(false, app.getString(R.string.shop_cancel));
        } else if (code == BillingResponseCode.ITEM_ALREADY_OWNED) {
            // прошлая покупка этого же товара ещё не выдана: выдаём её
            String sku = wantedSku;
            paid((ok, all) -> {
                for (Purchase p : all)
                    if (p.getProducts().contains(sku)) {
                        answer(true, p.getPurchaseToken());
                        return;
                    }
                answer(false, app.getString(R.string.shop_wait));
            });
        } else {
            answer(false, app.getString(R.string.shop_fail));
        }
    }

    // ── Выдача ───────────────────────────────────────────────────────────────
    private interface Found {
        void run(boolean ok, List<Purchase> list);
    }

    private void paid(Found f) {
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(ProductType.INAPP).build(), (r, list) -> main.post(() -> {
            if (closed) return;
            List<Purchase> out = new ArrayList<>();
            for (Purchase p : list) if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) out.add(p);
            f.run(r.getResponseCode() == BillingResponseCode.OK, out);
        }));
    }

    /** Оплаченное, но ещё не выданное: [{"sku":…,"token":…,"acct":…}]. */
    void pending(Answer a) {
        paid((ok, list) -> {
            JSONArray out = new JSONArray();
            for (Purchase p : list) {
                AccountIdentifiers who = p.getAccountIdentifiers();
                String acct = who == null || who.getObfuscatedAccountId() == null ? "" : who.getObfuscatedAccountId();
                try {
                    for (String sku : p.getProducts()) out.put(new JSONObject().put("sku", sku).put("token", p.getPurchaseToken()).put("acct", acct));
                } catch (JSONException e) {
                    // строка в JSON всегда записывается
                }
            }
            a.run(ok, out.toString());
        });
    }

    /** Товар выдан: гасим покупку, чтобы его можно было купить снова. */
    void consume(String token, Answer a) {
        if (closed || token == null || token.isEmpty()) {
            a.run(false, "");
            return;
        }
        client.consumeAsync(ConsumeParams.newBuilder().setPurchaseToken(token).build(), (r, t) -> main.post(() -> {
            int code = r.getResponseCode();
            // уже погашена сервером: для игры это тоже успех
            a.run(code == BillingResponseCode.OK || code == BillingResponseCode.ITEM_NOT_OWNED, "");
        }));
    }
}
