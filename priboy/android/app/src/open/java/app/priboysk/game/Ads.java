package app.priboysk.game;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;

import com.yandex.mobile.ads.common.AdError;
import com.yandex.mobile.ads.common.AdRequest;
import com.yandex.mobile.ads.common.AdRequestError;
import com.yandex.mobile.ads.common.ImpressionData;
import com.yandex.mobile.ads.common.YandexAds;
import com.yandex.mobile.ads.interstitial.InterstitialAd;
import com.yandex.mobile.ads.interstitial.InterstitialAdEventListener;
import com.yandex.mobile.ads.interstitial.InterstitialAdLoadListener;
import com.yandex.mobile.ads.interstitial.InterstitialAdLoader;
import com.yandex.mobile.ads.rewarded.Reward;
import com.yandex.mobile.ads.rewarded.RewardedAd;
import com.yandex.mobile.ads.rewarded.RewardedAdEventListener;
import com.yandex.mobile.ads.rewarded.RewardedAdLoadListener;
import com.yandex.mobile.ads.rewarded.RewardedAdLoader;

/** Реклама Яндекса: ролики за награду и редкие полноэкранные паузы. Всё вызывается из главного потока. */
final class Ads {
    interface Done {
        void run(boolean ok);
    }

    /** Полноэкранная реклама не чаще раза в три минуты. */
    private static final long PAUSE = 180_000;
    /** Ждём ролик, если он ещё грузится. */
    private static final long WAIT = 6_000;

    private final Activity app;
    private final Handler main = new Handler(Looper.getMainLooper());
    private RewardedAdLoader rewardLoader;
    private RewardedAd reward;
    private Done rewardWanted;
    private int rewardTry;
    private InterstitialAdLoader pauseLoader;
    private InterstitialAd pause;
    private int pauseTry;
    private long pauseAt = SystemClock.elapsedRealtime();
    private boolean started;
    private boolean closed;

    Ads(Activity app) {
        this.app = app;
    }

    boolean on() {
        return !BuildConfig.ADS_REWARDED.isEmpty();
    }

    /** Запускаем, когда игра уже на экране, чтобы не тормозить загрузку. */
    void start() {
        if (started || closed || (BuildConfig.ADS_REWARDED.isEmpty() && BuildConfig.ADS_INTERSTITIAL.isEmpty())) return;
        started = true;
        YandexAds.setAgeRestricted(BuildConfig.ADS_FOR_CHILDREN);
        YandexAds.setUserConsent(!BuildConfig.ADS_FOR_CHILDREN);
        YandexAds.setLocationTracking(false);
        YandexAds.enableDebugErrorIndicator(false);
        YandexAds.initialize(app.getApplicationContext(), () -> main.post(() -> {
            if (closed) return;
            rewardLoader = new RewardedAdLoader(app.getApplicationContext());
            pauseLoader = new InterstitialAdLoader(app.getApplicationContext());
            loadReward();
            loadPause();
        }));
    }

    /** Окно согласия нужно только рекламе Google. */
    boolean privacy() {
        return false;
    }

    void showPrivacy() {
    }

    void close() {
        closed = true;
        main.removeCallbacksAndMessages(null);
        if (reward != null) reward.setAdEventListener(null);
        if (pause != null) pause.setAdEventListener(null);
        reward = null;
        pause = null;
        rewardLoader = null;
        pauseLoader = null;
    }

    /** Повтор после неудачи: 15 с, 30 с, минута и дальше раз в две минуты. */
    private long delay(int n) {
        return Math.min(120_000L, 15_000L << Math.min(3, n));
    }

    // ── Ролик за награду ─────────────────────────────────────────────────────
    private void loadReward() {
        if (closed || rewardLoader == null || BuildConfig.ADS_REWARDED.isEmpty()) return;
        rewardLoader.loadAd(new AdRequest.Builder(BuildConfig.ADS_REWARDED).build(), new RewardedAdLoadListener() {
            @Override
            public void onAdLoaded(RewardedAd ad) {
                rewardTry = 0;
                reward = ad;
                if (rewardWanted != null) {
                    Done d = rewardWanted;
                    rewardWanted = null;
                    rewarded(d);
                }
            }

            @Override
            public void onAdFailedToLoad(AdRequestError e) {
                if (rewardWanted != null) {
                    rewardWanted.run(false);
                    rewardWanted = null;
                }
                main.postDelayed(Ads.this::loadReward, delay(rewardTry++));
            }
        });
    }

    void rewarded(Done done) {
        if (closed || !started) {
            done.run(false);
            return;
        }
        RewardedAd ad = reward;
        if (ad == null) {
            // ещё грузится: подождём немного и ответим честно
            if (rewardWanted != null) rewardWanted.run(false);
            rewardWanted = done;
            main.postDelayed(() -> {
                if (rewardWanted == done) {
                    rewardWanted = null;
                    done.run(false);
                }
            }, WAIT);
            return;
        }
        reward = null;
        ad.setAdEventListener(new RewardedAdEventListener() {
            private boolean earned;

            private void end(boolean ok) {
                ad.setAdEventListener(null);
                done.run(ok);
                loadReward();
            }

            @Override
            public void onAdShown() {
            }

            @Override
            public void onAdFailedToShow(AdError e) {
                end(false);
            }

            @Override
            public void onAdDismissed() {
                end(earned);
            }

            @Override
            public void onAdClicked() {
            }

            @Override
            public void onAdImpression(ImpressionData d) {
            }

            @Override
            public void onRewarded(Reward r) {
                earned = true;
            }
        });
        ad.show(app);
    }

    // ── Реклама в паузе ──────────────────────────────────────────────────────
    private void loadPause() {
        if (closed || pauseLoader == null || BuildConfig.ADS_INTERSTITIAL.isEmpty()) return;
        pauseLoader.loadAd(new AdRequest.Builder(BuildConfig.ADS_INTERSTITIAL).build(), new InterstitialAdLoadListener() {
            @Override
            public void onAdLoaded(InterstitialAd ad) {
                pauseTry = 0;
                pause = ad;
            }

            @Override
            public void onAdFailedToLoad(AdRequestError e) {
                main.postDelayed(Ads.this::loadPause, delay(pauseTry++));
            }
        });
    }

    void interstitial(Done done) {
        long now = SystemClock.elapsedRealtime();
        InterstitialAd ad = pause;
        if (closed || ad == null || now - pauseAt < PAUSE) {
            done.run(false);
            return;
        }
        pauseAt = now;
        pause = null;
        ad.setAdEventListener(new InterstitialAdEventListener() {
            private void end(boolean ok) {
                ad.setAdEventListener(null);
                done.run(ok);
                loadPause();
            }

            @Override
            public void onAdShown() {
            }

            @Override
            public void onAdFailedToShow(AdError e) {
                end(false);
            }

            @Override
            public void onAdDismissed() {
                end(true);
            }

            @Override
            public void onAdClicked() {
            }

            @Override
            public void onAdImpression(ImpressionData d) {
            }
        });
        ad.show(app);
    }
}
