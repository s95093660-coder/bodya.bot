import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Режимы сборки:
//   web (по умолчанию) — сайт / PWA          → dist/web
//   single             — один HTML-файл       → dist/single
//   yandex             — архив для Яндекс Игр → dist/yandex
//   android            — ресурсы для APK      → dist/android
type Target = 'web' | 'single' | 'yandex' | 'android';

function htmlFor(target: Target): Plugin {
  return {
    name: 'priboy-html',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        // SDK Яндекс Игр подключается только в сборке для Яндекса: в остальных он не нужен и не загрузится.
        const sdk = target === 'yandex' ? '<script src="/sdk.js"></script>' : '';
        const pwa =
          target === 'web'
            ? // priboy-server и полный адрес обложки вписывает игровой сервер, когда раздаёт страницу
              '<link rel="manifest" href="./manifest.webmanifest" /><link rel="apple-touch-icon" href="./apple-touch-icon.png" /><link rel="icon" href="./icon-192.png" /><meta name="priboy-server" content="" /><meta property="og:type" content="website" /><meta property="og:title" content="ПРИБОЙ — открытый город" /><meta property="og:description" content="Работай, гоняй, строй своё дело. Играй сразу в браузере, без скачивания." /><meta property="og:image" content="./cover.jpg" /><meta name="twitter:card" content="summary_large_image" />'
            : '';
        // описание для страницы-демо: по нему её находит поиск там, где она выложена одним файлом
        const about =
          target === 'single'
            ? '<meta name="claude:search" content="Прибой — браузерная 3D-игра с открытым городом для телефона и компьютера: ходьба и вождение, работы с начальником и формой, ночные кражи и угоны, полиция, гонки, магазины одежды и машин, сюжет. Яркий южный портовый город у моря. Симулятор жизни в духе ролевых городских игр, песочница. Играет один человек, сохранение остаётся в браузере." />'
            : '';
        return html.replace('<!--platform-head-->', sdk + pwa).replace('</title>', '</title>' + about);
      },
    },
  };
}

export default defineConfig(({ mode, command }) => {
  const target: Target = mode === 'single' || mode === 'yandex' || mode === 'android' ? mode : 'web';
  return {
    base: './',
    publicDir: target === 'web' ? 'public' : false,
    define: {
      __TARGET__: JSON.stringify(target),
      __VERSION__: JSON.stringify(process.env.npm_package_version ?? '1.0.0'),
      __SERVER_URL__: JSON.stringify(process.env.PRIBOY_SERVER_URL ?? ''),
      // демо: покупки начисляются без оплаты, вместо рекламы — короткая пауза
      __DEMO__: JSON.stringify(process.env.PRIBOY_DEMO === '1' || target === 'single' || command === 'serve'),
    },
    plugins: [htmlFor(target), ...(target === 'single' ? [viteSingleFile()] : [])],
    build: {
      outDir: `dist/${target}`,
      emptyOutDir: true,
      target: 'es2020', // старые телефоны: WebView 88 и новее
      assetsInlineLimit: 100_000,
      chunkSizeWarningLimit: 2000,
      sourcemap: false,
    },
    server: { host: true, port: 5173 },
    test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 60_000 },
  } as any;
});
