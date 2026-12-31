package app.priboysk.game;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;

import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AgeRestrictedTreatment;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.RequestConfiguration;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

/** Реклама Google AdMob: ролики за награду и редкие полноэкранные паузы. Всё вызывается из главного потока. */
final class Ads {
    interface Done {
        void run(boolean ok);
    }

    /** Полноэкранная реклама не чаще раза в три минуты. */
    private static final long PAUSE = 180_000;
    /** Ждём ролик, если он ещё грузится. */
    private static final long WAIT = 6_000;
    /** Загруженный ролик годен час, берём с запасом. */
    private static final long FRESH = 55 * 60_000L;

    private final Activity app;
    private final Handler main = new Handler(Looper.getMainLooper());
    private ConsentInformation consent;
    private RewardedAd reward;
    private long rewardAt;
    private Done rewardWanted;
    private int rewardTry;
    private InterstitialAd pause;
    private long pauseLoaded;
    private int pauseTry;
    private long pauseAt = SystemClock.elapsedRealtime();
    private boolean started;
    private boolean ready;
    private boolean closed;

    Ads(Activity app) {
        this.app = app;
    }

    boolean on() {
        return !BuildConfig.ADMOB_REWARDED.isEmpty();
    }

    private static boolean minor() {
        return !"none".equals(BuildConfig.ADMOB_AGE);
    }

    /** Сначала согласие на рекламу там, где его требует закон, потом сама реклама. */
    void start() {
        if (started || closed || (BuildConfig.ADMOB_REWARDED.isEmpty() && BuildConfig.ADMOB_INTERSTITIAL.isEmpty())) return;
        started = true;
        consent = UserMessagingPlatform.getConsentInformation(app.getApplicationContext());
        consent.requestConsentInfoUpdate(app, new ConsentRequestParameters.Builder().setTagForUnderAgeOfConsent(minor()).build(),
                () -> {
                    if (!closed) UserMessagingPlatform.loadAndShowConsentFormIfRequired(app, e -> init());
                },
                e -> init());
        // ответ с прошлого запуска уже есть: не ждём
        init();
    }

    private void init() {
        if (closed || ready || !consent.canRequestAds()) return;
        ready = true;
        AgeRestrictedTreatment age = "child".equals(BuildConfig.ADMOB_AGE) ? AgeRestrictedTreatment.CHILD : minor() ? AgeRestrictedTreatment.TEEN : AgeRestrictedTreatment.UNSPECIFIED;
        MobileAds.setRequestConfiguration(new RequestConfiguration.Builder()
                .setAgeRestrictedTreatment(age)
                // подросткам рекламу по интересам не подбирают: так обещано в политике конфиденциальности
                .setPublisherPrivacyPersonalizationState(minor() ? RequestConfiguration.PublisherPrivacyPersonalizationState.DISABLED : RequestConfiguration.PublisherPrivacyPersonalizationState.DEFAULT)
                .setMaxAdContentRating("child".equals(BuildConfig.ADMOB_AGE) ? RequestConfiguration.MAX_AD_CONTENT_RATING_G : RequestConfiguration.MAX_AD_CONTENT_RATING_T)
                .build());
        new Thread(() -> MobileAds.initialize(app.getApplicationContext(), s -> main.post(() -> {
            loadReward();
            loadPause();
        }))).start();
    }

    /** Нужна ли в настройках кнопка «Настройки рекламы»: её требуют правила там, где спрашивали согласие. */
    boolean privacy() {
        return consent != null && consent.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
    }

    void showPrivacy() {
        if (!closed) UserMessagingPlatform.showPrivacyOptionsForm(app, e -> init());
    }

    void close() {
        closed = true;
        main.removeCallbacksAndMessages(null);
        if (reward != null) reward.setFullScreenContentCallback(null);
        if (pause != null) pause.setFullScreenContentCallback(null);
        reward = null;
        pause = null;
    }

    /** Повтор после неудачи: 15 с, 30 с, минута и дальше раз в две минуты. */
    private long delay(int n) {
        return Math.min(120_000L, 15_000L << Math.min(3, n));
    }

    private static boolean old(long at) {
        return SystemClock.elapsedRealtime() - at > FRESH;
    }

    // ── Ролик за награду ─────────────────────────────────────────────────────
    private void loadReward() {
        if (closed || !ready || BuildConfig.ADMOB_REWARDED.isEmpty()) return;
        RewardedAd.load(app, BuildConfig.ADMOB_REWARDED, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
            @Override
            public void onAdLoaded(RewardedAd ad) {
                rewardTry = 0;
                reward = ad;
                rewardAt = SystemClock.elapsedRealtime();
                if (rewardWanted != null) {
                    Done d = rewardWanted;
                    rewardWanted = null;
                    rewarded(d);
                }
            }

            @Override
            public void onAdFailedToLoad(LoadAdError e) {
                if (rewardWanted != null) {
                    rewardWanted.run(false);
                    rewardWanted = null;
                }
                main.postDelayed(Ads.this::loadReward, delay(rewardTry++));
            }
        });
    }

    void rewarded(Done done) {
        if (closed || !ready) {
            done.run(false);
            return;
        }
        RewardedAd ad = reward;
        if (ad != null && old(rewardAt)) {
            ad = reward = null;
            loadReward();
        }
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
        boolean[] earned = {false};
        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override
            public void onAdDismissedFullScreenContent() {
                done.run(earned[0]);
                loadReward();
            }

            @Override
            public void onAdFailedToShowFullScreenContent(AdError e) {
                done.run(false);
                loadReward();
            }
        });
        ad.show(app, item -> earned[0] = true);
    }

    // ── Реклама в паузе ──────────────────────────────────────────────────────
    private void loadPause() {
        if (closed || !ready || BuildConfig.ADMOB_INTERSTITIAL.isEmpty()) return;
        InterstitialAd.load(app, BuildConfig.ADMOB_INTERSTITIAL, new AdRequest.Builder().build(), new InterstitialAdLoadCallback() {
            @Override
            public void onAdLoaded(InterstitialAd ad) {
                pauseTry = 0;
                pause = ad;
                pauseLoaded = SystemClock.elapsedRealtime();
            }

            @Override
            public void onAdFailedToLoad(LoadAdError e) {
                main.postDelayed(Ads.this::loadPause, delay(pauseTry++));
            }
        });
    }

    void interstitial(Done done) {
        long now = SystemClock.elapsedRealtime();
        if (pause != null && old(pauseLoaded)) {
            pause = null;
            loadPause();
        }
        InterstitialAd ad = pause;
        if (closed || ad == null || now - pauseAt < PAUSE) {
            done.run(false);
            return;
        }
        pauseAt = now;
        pause = null;
        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override
            public void onAdDismissedFullScreenContent() {
                done.run(true);
                loadPause();
            }

            @Override
            public void onAdFailedToShowFullScreenContent(AdError e) {
                done.run(false);
                loadPause();
            }
        });
        ad.show(app);
    }
}
