package app.priboysk.game;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.text.InputType;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputConnection;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;

import androidx.webkit.WebViewAssetLoader;

import org.json.JSONObject;

/** Окно игры: WebView на весь экран, реклама, касса магазина, вибрация, кнопка «Назад». */
public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/assets/www/index.html";
    /** Самая старая версия движка, на которой игра проверена на совместимость. */
    private static final int OLDEST = 88;

    private FrameLayout root;
    private GameView web;
    private Ads ads;
    private Shop shop;
    private long backAt;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Window w = getWindow();
        w.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = w.getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(p);
        }
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(11, 38, 48));
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);
            w.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
            // клавиатура сдвигает игру вверх, чтобы было видно поле ввода
            root.setOnApplyWindowInsetsListener((v, in) -> {
                v.setPadding(0, 0, 0, in.getInsets(WindowInsets.Type.ime()).bottom);
                return in;
            });
        } else {
            w.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_PAN);
        }
        fullscreen();
        if (Build.VERSION.SDK_INT >= 33) Back.listen(this, this::back);
        ads = new Ads(this);
        shop = new Shop(this, () -> js("window.__priboyPaid&&__priboyPaid()"));
        shop.start();
        if (engineTooOld()) {
            askToUpdate();
        } else {
            open();
        }
    }

    private void open() {
        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        web = new GameView(this);
        web.setBackgroundColor(Color.rgb(11, 38, 48));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setLongClickable(true);
        web.setOnLongClickListener(v -> true);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (HOST.equals(r.getUrl().getHost())) return false;
                browse(r.getUrl());
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                // системе не хватило памяти: открываем игру заново, прогресс уже сохранён
                close();
                open();
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "PriboyAndroid");
        root.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        web.loadUrl(HOME);
        web.requestFocus();
    }

    private void close() {
        if (web == null) return;
        root.removeView(web);
        web.destroy();
        web = null;
    }

    /** Ссылки наружу (оплата, правила) открывает браузер телефона. */
    private void browse(Uri url) {
        String scheme = url.getScheme();
        if (!"https".equals(scheme) && !"http".equals(scheme)) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, url).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, R.string.no_browser, Toast.LENGTH_LONG).show();
        }
    }

    // ── Старый движок ────────────────────────────────────────────────────────
    private boolean engineTooOld() {
        if (Build.VERSION.SDK_INT < 26) return false;
        PackageInfo p = WebView.getCurrentWebViewPackage();
        if (p == null || p.versionName == null) return false;
        try {
            return Integer.parseInt(p.versionName.split("\\.")[0]) < OLDEST;
        } catch (NumberFormatException e) {
            return false;
        }
    }

    private void askToUpdate() {
        new AlertDialog.Builder(this)
                .setTitle(R.string.old_title)
                .setMessage(R.string.old_text)
                .setCancelable(false)
                .setPositiveButton(R.string.old_yes, (d, i) -> {
                    browse(Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.webview"));
                    finish();
                })
                .setNegativeButton(R.string.old_no, (d, i) -> open())
                .show();
    }

    // ── Экран ────────────────────────────────────────────────────────────────
    private void fullscreen() {
        View d = getWindow().getDecorView();
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = d.getWindowInsetsController();
            if (c == null) return;
            c.hide(WindowInsets.Type.systemBars());
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        } else {
            d.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean has) {
        super.onWindowFocusChanged(has);
        if (has) fullscreen();
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        shop.resume();
        fullscreen();
    }

    @Override
    protected void onDestroy() {
        ads.close();
        shop.close();
        close();
        super.onDestroy();
    }

    /** «Назад» сначала закрывает окна игры, а из города выходит вторым нажатием. */
    private void back() {
        if (web == null) {
            finish();
            return;
        }
        web.evaluateJavascript("!!(window.__priboyBack&&__priboyBack())", v -> {
            if ("true".equals(v)) return;
            long now = SystemClock.elapsedRealtime();
            if (now - backAt < 2500) {
                finish();
            } else {
                backAt = now;
                Toast.makeText(this, R.string.exit_hint, Toast.LENGTH_SHORT).show();
            }
        });
    }

    /** До Android 13. Дальше система сообщает о жесте «Назад» через {@link Back}. */
    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        back();
    }

    /** Отдельный класс, чтобы старые телефоны не искали то, чего в них нет. */
    private static final class Back {
        static void listen(Activity a, Runnable r) {
            a.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, r::run);
        }
    }

    // ── Мост к игре ──────────────────────────────────────────────────────────
    private void js(String code) {
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript(code, null);
        });
    }

    void reply(String id, boolean ok) {
        reply(id, ok, "");
    }

    void reply(String id, boolean ok, String data) {
        js("window.__priboyNative&&__priboyNative(" + JSONObject.quote(id) + "," + ok + "," + JSONObject.quote(data == null ? "" : data) + ")");
    }

    private final class Bridge {
        @JavascriptInterface
        public boolean hasAds() {
            return ads.on();
        }

        /** Чья касса в этой сборке: gplay или пусто, если жемчуг продаёт сервер игры. */
        @JavascriptInterface
        public String store() {
            return shop.store();
        }

        @JavascriptInterface
        public boolean hasBilling() {
            return !shop.store().isEmpty();
        }

        @JavascriptInterface
        public void prices(String id, String skus) {
            runOnUiThread(() -> shop.prices(skus, (ok, data) -> reply(id, ok, data)));
        }

        @JavascriptInterface
        public void purchase(String id, String sku, String account) {
            runOnUiThread(() -> shop.buy(sku, account, (ok, data) -> reply(id, ok, data)));
        }

        @JavascriptInterface
        public void pending(String id) {
            runOnUiThread(() -> shop.pending((ok, data) -> reply(id, ok, data)));
        }

        @JavascriptInterface
        public void consume(String id, String token) {
            runOnUiThread(() -> shop.consume(token, (ok, data) -> reply(id, ok, data)));
        }

        /** Нужна ли в настройках кнопка с выбором рекламы. */
        @JavascriptInterface
        public boolean hasAdPrivacy() {
            return ads.privacy();
        }

        @JavascriptInterface
        public void adPrivacy() {
            runOnUiThread(ads::showPrivacy);
        }

        @JavascriptInterface
        public void ready() {
            runOnUiThread(ads::start);
        }

        @JavascriptInterface
        public void showRewarded(String id) {
            runOnUiThread(() -> ads.rewarded(ok -> reply(id, ok)));
        }

        @JavascriptInterface
        public void showInterstitial(String id) {
            runOnUiThread(() -> ads.interstitial(ok -> reply(id, ok)));
        }

        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public void vibrate(int ms) {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator() || ms <= 0) return;
            int t = Math.min(ms, 400);
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(t, VibrationEffect.DEFAULT_AMPLITUDE));
            else v.vibrate(t);
        }

        /** Системное окно «Поделиться»: приглашение другу в любой мессенджер. */
        @JavascriptInterface
        public void share(String id, String text) {
            String t = text == null ? "" : text.length() > 600 ? text.substring(0, 600) : text;
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t);
                try {
                    startActivity(Intent.createChooser(i, null));
                    reply(id, true);
                } catch (ActivityNotFoundException e) {
                    reply(id, false);
                }
            });
        }
    }

    /** WebView, в котором клавиатура не закрывает альбомный экран своим полем ввода. */
    private static final class GameView extends WebView {
        GameView(Context c) {
            super(c);
        }

        @Override
        public InputConnection onCreateInputConnection(EditorInfo out) {
            InputConnection c = super.onCreateInputConnection(out);
            out.imeOptions |= EditorInfo.IME_FLAG_NO_EXTRACT_UI | EditorInfo.IME_FLAG_NO_FULLSCREEN;
            if ((out.inputType & InputType.TYPE_MASK_CLASS) == InputType.TYPE_NULL) out.imeOptions |= EditorInfo.IME_FLAG_NO_ENTER_ACTION;
            return c;
        }
    }
}
