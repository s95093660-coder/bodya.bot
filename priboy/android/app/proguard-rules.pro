# Методы, которые вызывает игра из JavaScript
-keepclassmembers class app.priboysk.game.** {
    @android.webkit.JavascriptInterface <methods>;
}
-dontwarn org.slf4j.**
-dontwarn kotlinx.serialization.**
