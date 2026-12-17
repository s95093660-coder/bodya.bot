# «САМАЯ КОВАРНАЯ ЛУЖА В МИРЕ» — производственный пакет

**Готовое видео:** `kovarnaya_luzha_banner.mp4`.
- 1080×1920, 30 к/с, ровно **60,0 с**: 54,1 с мультфильма + 5,9 с баннера «НейроСейл» на стоп-кадре.
- Звук: голос рассказчика (ElevenLabs, Nikolay), оригинальный звук мема (мат закрыт «пи-и»), песня на фоне, шумовые эффекты.

**Исходники в папке:**
- `film.js` — 3D-сцена;
- `timeline.py` — тайминг и субтитры;
- `sfx60.py` — звук;
- `mix.sh` — сведение;
- `banner.sh` — вставка баннера.

Пакет ниже нужен для перегенерации в AI-видеогенераторе (Kling, Runway, Veo, Sora и др.). Тайм-коды в нём даны по **итоговому 60-секундному ролику с баннером**.

---

## 1. Сценарий

**Логлайн.** Мужчина хотел просто перейти зимнюю улицу, но встал посреди огромной замёрзшей лужи. Лёд проваливается, он выбирается и думает, что всё позади. Но у лужи есть ещё один сюрприз.

**Акт 1. Хук (0:00–0:08).**
- Камера стремительно летит над заснеженной парковкой к огромной ледяной луже.
- Мужчина в тёмно-синей куртке бодро шагает через дорогу, заходит прямо на лёд и останавливается в центре.
- Он спокойно оглядывается по сторонам, изо рта идёт пар.
- Крупно: белые кроссовки на прозрачном льду, под которым темнеет вода.

**Акт 2. Завязка (0:08–0:17).**
- Он деловито поправляет куртку, переминается с ноги на ногу.
- Камера облетает его, показывая, насколько огромна лужа.
- Он закладывает руки за спину и самодовольно улыбается.

**Акт 3. Напряжение (0:17–0:24).**
- Сухой треск. Мужчина замирает, глаза-«блюдца».
- Крупно: от подошв тонкими лучами ползут трещины.
- Низкий ракурс: он медленно опускает голову и смотрит вниз.
- Второй, громкий «тик».
- **Стоп-кадр и баннер** (0:24,6–0:30,5).

**Акт 4. Мем (0:30,5–0:38,8).** Звучит оригинальный звук мема.
- «Давай, прыгай!» — мужчина оборачивается на голос, пожимает плечами, ухмыляется.
- «Отходите, ребята!» — он пружинит на льду.
- Трещины молнией разбегаются по всей луже, руки мельницей, крик.
- Лёд лопается на 41 осколок, и он вертикально уходит в воду.
- Огромный мультяшный всплеск в замедленной съёмке: корона воды, сотни капель, взлетающие льдины.

**Акт 5. «И вот… всё» (0:38,8–0:48,5).**
- Камера взмывает вверх и показывает место происшествия: круги на воде, плавающие льдины, пузыри.
- Пауза: музыка замолкает.
- Мужчина медленно, по сантиметру, всплывает по грудь. Мокрый, растерянный, молча смотрит в камеру и моргает.
- С неба падает подброшенная всплеском ледышка: «бонк» по макушке, звёздочки.
- Ледышка съезжает с головы в воду.

**Акт 6. Второй поворот (0:48,5–0:56,3).**
- Он бредёт к краю и выкарабкивается на асфальт.
- Облегчённо выдыхает «фу-ух» большим облаком пара, зажмуривается от счастья и отряхивает куртку.
- Новый треск: он стоит на маленьком островке тонкого льда.
- Медленно поворачивает голову и смотрит на ногу: трещины расползаются.
- Резкий прыжок назад на заснеженную обочину. Островок с хрустом проваливается.

**Акт 7. Финал (0:56,3–1:00).**
- Мокрый, злой, разочарованный, он смотрит на огромную лужу, потом на свои мокрые кроссовки.
- Решительно разворачивается и уходит в другую сторону, хлюпая.
- А лужа за его спиной с тихим звоном снова затягивается льдом от краёв к центру. Конец.

---

## 2. Character Sheet — «Мужчина в синей куртке»

**Модель одна на весь ролик.** Стилизованный 3D-мультперсонаж с «мягкими чиби» пропорциями:
- большая круглая голова — около 1/3 роста;
- компактное туловище;
- тонкие руки и ноги в одежде.

**Рост в сцене:** 1,85 м.

| Элемент | Описание (неизменно) |
|---|---|
| Возраст и характер | Мужчина около 35–40 лет. Спокойный, слегка самоуверенный, потом растерянный, в конце раздражённый |
| Кожа | Тёплая тёмно-коричневая #6E4128, матовая, мягкое подповерхностное рассеивание |
| Волосы | Очень короткие тёмные #141012, плотная «шапочка» с лёгкой фактурой прядей. После воды — темнее и прилипшие |
| Глаза | Крупные белые овалы, тёмные зрачки с бликом. Выразительные толстые короткие брови |
| Куртка | Тёмно-синий стёганый пуховик #1E2B52: горизонтальные стёжки, серебристая молния по центру, светлая нашивка на груди слева, тёмный воротник-стойка, тёмная резинка снизу. Всегда застёгнута. После воды темнее на 28 % |
| Брюки | Ярко-синие спортивные #1F5FE0, прямые |
| Обувь | Белые кроссовки #F4F4F6 с белой подошвой и тёмными деталями |
| Аксессуары | Нет: ни шапки, ни шарфа, ни перчаток, ни сумки |

**Виды:**
- **Спереди:** симметричный силуэт, молния по центру, руки вдоль тела, носки кроссовок чуть врозь.
- **Сбоку:** округлая спина пуховика, голова чуть впереди плеч, прямые штанины, вытянутые кроссовки.
- **Сзади:** стёганая спина без надписей, короткий затылок, тёмный воротник.

**Выражения лица:**
1. Спокойная улыбка.
2. Самодовольная ухмылка.
3. Испуг: глаза-блюдца, брови вверх, рот «о».
4. Паника: крик с зубами.
5. Растерянность: полуприкрытые глаза, грустные брови.
6. Блаженство: глаза-дуги, улыбка.
7. Раздражение: прищур, сердитые брови, рот уголками вниз.

---

## 3. Environment Guide — «Зимняя улица-парковка»

**Планировка неизменна во всех сценах:**
- Лужа в центре (0;0), овал 3,8 × 2,8 м.
- Мужчина приходит слева (−x) и уходит вправо (+x).
- Справа от лужи, на 1,05 м от её края, — маленький замёрзший островок ⌀ 0,9 × 0,7 м.
- Ещё правее — заснеженная обочина с валиком снега.
- Сзади вал снега во всю ширину, за ним двор с 7 пастельными одноэтажными домами.

**Детали:**

| Элемент | Описание |
|---|---|
| Асфальт | Серый #5F6269, сеть трещин, тёмные влажные пятна, диагональная жёлтая разметка #E6BE36 |
| Лужа | Яма-провал глубиной около 2 м. Бортик из серой слякоти и комков грязного снега |
| Лёд | Тонкий, прозрачно-голубой. Сквозь него видна тёмная вода. Вмёрзшие пузырьки, белые морозные разводы, 3 бурых листа. По краю белее и толще. Блестит, отражает небо |
| Трещины | Белые с тонкой тёмной сердцевиной. Идут лучами от точки под ногами, потом кольцами |
| Вода | Тёмная серо-бирюзовая #2C434C, глянцевая, с отражениями неба, домов и снега |
| Дома | Сайдинг бежевый, белый, серо-голубой, песочный. Тёмные двускатные крыши со снежными шапками |
| Деревья | Голые ветвистые с тонким снегом на ветках, несколько заснеженных ёлок. Слева тёмный фонарный столб |
| Свет | Низкое тёплое солнце #FFE2C2 слева-сзади, длинные мягкие тени. Холодный небесный свет #D2E2FF. Дымка у горизонта, редкий снегопад |
| Цвет кадра | Холодный верх, тёплый низ, насыщенно, но естественно |

---

## 4. Раскадровка (60 с)

| № | Время | План, камера | Действие | Звук и голос |
|---|---|---|---|---|
| 1 | 0:00–0:02,3 | Стремительный пролёт с высоты 7,5 м и 26 м к луже, motion blur | Улица сверху. Мужчина бодро идёт к луже | «Этот мужчина просто…», ветер, шаги |
| 2 | 0:02,3–0:06,1 | Следящий средний план сбоку-спереди | Заходит на лёд, встаёт в центре, разворачивается к камере, смотрит влево и вправо | «…хотел спокойно перейти дорогу. Но он ещё не знал…» |
| 3 | 0:06,1–0:08,6 | Крупно сверху: кроссовки на льду | Пузырьки, тёмная вода подо льдом | «…очень необычная встреча» |
| 4 | 0:08,6–0:11,9 | Средний план | Поправляет куртку, одёргивает её | «Сначала всё выглядело совершенно обычно» |
| 5 | 0:11,9–0:16,8 | Облёт на 135° вокруг героя, радиус 4,6 м | Переминается, руки за спину, ухмыляется; видна вся лужа | «Лёд был гладким, улица тихой…» |
| 6 | 0:16,8–0:18,6 | Крупный план лица, удар зумом на треск | «Тик!» — замирает, глаза-блюдца | «Но вдруг он услышал звук…» |
| 7 | 0:18,6–0:21,5 | Макро: подошвы и лёд | Трещины медленно ползут от подошв | «…который совершенно не хотел слышать» |
| 8 | 0:21,5–0:24,6 | Низкий ракурс снизу | Медленно опускает голову. Второй громкий «тик», тряска | «И, кажется, лёд тоже решил кое-что сказать» |
| — | 0:24,6–0:30,5 | **Стоп-кадр + баннер «НейроСейл»** | — | Звук баннера |
| 9 | 0:30,5–0:33,5 | Средне-общий спереди | Оборачивается на голос, пожимает плечами, ухмыляется | Мем: «Давай, прыгай!» |
| 10 | 0:33,5–0:35,15 | Низкий сбоку, удар зумом, тряска | Пружинит. Трещины молнией, руки мельницей, крик. Лёд лопается, он уходит вниз | Мем: «Отходите, ребята!», треск, свист падения |
| 11 | 0:35,15–0:38,8 | На уровне груди спереди. Слоу-мо 0,35× на 1 с, motion blur, вспышка | Корона воды, капли, столб воды, взлетающие льдины, пена, пузыри | Мем: всплеск и крики (мат закрыт «пи-и»), гул, капель |
| 12 | 0:38,8–0:43,4 | Кран вверх до 5,6 м — общий план сверху | Круги, плавающие льдины, пузыри, большой «бульк» | «И вот… всё. Его прогулка официально закончилась» |
| 13 | 0:43,4–0:46,5 | На уровне воды | Пауза без музыки. Медленно всплывает, молча смотрит в камеру, моргает | Тишина, капли. «Самое интересное…» |
| 14 | 0:46,5–0:48,5 | Средний план | «Бонк» ледышкой, звёздочки, ледышка съезжает в воду | «…что он даже не сразу понял, что произошло» |
| 15 | 0:48,5–0:50,7 | Общий сбоку | Бредёт к краю, выкарабкивается на асфальт | Хлюпанье, плеск |
| 16 | 0:50,7–0:52,85 | Средний план | «Фу-ух» облаком пара, блаженство, отряхивает куртку | «Он подумал, что худшее уже позади» |
| 17 | 0:52,85–0:54,05 | Макро: нога на островке льда | Трещины расползаются, он медленно смотрит вниз | Треск. «Но у этой лужи, похоже…» |
| 18 | 0:54,05–0:56,3 | Средне-общий | Прыжок назад на снег, островок проваливается | Хруст, плеск. «…были другие планы» |
| 19 | 0:56,3–0:57,3 | Крупный план лица | Злой взгляд на лужу | «Кажется…» |
| 20 | 0:57,3–0:58,3 | Крупно: мокрые кроссовки | С кроссовок капает | «…завтра он выберет…» |
| 21 | 0:58,3–1:00 | Общий через лужу | Разворачивается и уходит вдаль; лужа затягивается льдом от краёв | «…другой маршрут». Хлюпающие шаги, звон льда |

---

## 5. Промпты по сценам (английский)

Каждый промпт самостоятельный: внешность героя и окружение описаны в нём полностью.

### Prompt 1 — Hook (0:00–0:08)

```
High-quality stylized 3D animated cartoon, modern feature-animation quality, vertical 9:16, 1080x1920, 30 fps.
CHARACTER: a stylized cartoon man in his late thirties with warm dark-brown skin, a large round head about one third of his height, very short tightly cropped dark hair, big expressive white oval eyes with dark glossy pupils, thick short eyebrows, a small nose; he wears a dark navy-blue quilted puffer jacket with horizontal stitched panels, a silver center zipper, a small light patch on the left chest, a dark stand-up collar and a dark ribbed hem, zipped up; bright royal-blue athletic track pants; clean white sneakers with white soles and dark details; no hat, no scarf, no gloves; soft chibi-like but natural cartoon proportions.
ENVIRONMENT: an empty suburban winter parking lot: cracked grey asphalt with dark damp patches and diagonal faded yellow parking lines; in the center a huge oval frozen puddle 3.8 m wide rimmed with grey slush and lumps of dirty snow, covered with thin glassy pale-blue transparent ice with frozen air bubbles, white frosty streaks and three brown leaves trapped inside, dark water visible beneath; behind it a long bank of white snow, a snowy yard with pastel one-story houses with snow on their roofs, leafless branchy trees with a light dusting of snow, a few snowy pine trees, a dark street-lamp pole on the left; a small frozen ice patch and a snowy roadside to the right of the puddle.
LIGHT: low warm peach winter sun from back-left with long soft shadows, cool blue sky fill, soft global illumination, gentle haze, a few drifting snowflakes, frosty breath vapor.
CAMERA AND ACTION: fast dynamic aerial fly-in from high above the street rushing down toward the frozen puddle with motion blur; the man walks briskly from the left across the street, steps straight onto the ice and stops calmly in the very center, turns to camera and looks left and right, perfectly relaxed, puffing frosty breath. Then cut to a high-angle close-up of his white sneakers standing on the transparent ice with tiny bubbles and dark water underneath.
MOOD: calm, curious, cinematic hook.
```

### Prompt 2 — Setup (0:08–0:17)

```
High-quality stylized 3D animated cartoon, feature-film quality, vertical 9:16, 1080x1920, 30 fps, soft global illumination, volumetric soft shadows.
CHARACTER: a stylized cartoon man in his late thirties, warm dark-brown skin, large round head, very short tightly cropped dark hair, big expressive white oval eyes with dark pupils and highlights, thick short eyebrows; dark navy-blue quilted puffer jacket with horizontal stitching, silver center zipper, light chest patch, dark collar and ribbed hem; bright royal-blue track pants; white sneakers with white soles and dark details; no hat, scarf or gloves.
ENVIRONMENT: winter parking lot with cracked grey asphalt and yellow lines, a huge oval frozen puddle with clear pale-blue ice, frozen bubbles, frost streaks and trapped leaves over dark water, grey slush rim; snow bank, pastel snowy-roof houses, leafless trees with light snow, snowy pines, a lamp post; low warm sun, cool sky fill, light snowfall.
CAMERA AND ACTION: medium shot as he calmly adjusts and tugs his puffer jacket with both hands and shifts his weight from foot to foot on the ice; then a smooth 135-degree orbit around him at chest height, revealing how huge the frozen puddle is; he folds his hands behind his back and smiles smugly, glossy ice reflecting the sky.
MOOD: everything looks perfectly normal, peaceful and quiet.
```

### Prompt 3 — Tension (0:17–0:24)

```
High-quality stylized 3D animated cartoon, cinematic, vertical 9:16, 1080x1920, 30 fps.
CHARACTER: a stylized cartoon man in his late thirties with warm dark-brown skin, a large round head, very short dark cropped hair, big white oval eyes with dark pupils, thick short eyebrows; dark navy-blue quilted puffer jacket with horizontal stitches, silver zipper, light chest patch; bright royal-blue track pants; white sneakers with white soles and dark details.
ENVIRONMENT: the same winter parking lot, the man stands in the center of a huge oval frozen puddle of thin transparent pale-blue ice over dark water, frozen bubbles and leaves inside, grey slush rim, cracked asphalt with yellow lines, snowy houses and bare trees in the background, low warm sun.
CAMERA AND ACTION: close-up of his face: a sharp dry crack sounds, punch-in zoom, he freezes, eyes become huge saucers, eyebrows jump up. Cut to a macro close-up of his white sneakers on the ice: thin white cracks with dark cores slowly creep outward from under his soles like a spider web, the ice surface flexes slightly. Cut to a low angle from below: he slowly lowers his head to look down at his feet; a second louder crack, small camera shake.
MOOD: suspense, slow, ominous, comedic tension.
```

### Prompt 4 — The main comedic moment: ice breaks (0:30,5–0:38,8)

```
High-quality stylized 3D animated cartoon, feature-animation quality, vertical 9:16, 1080x1920, 30 fps, realistic cartoon water and ice physics.
CHARACTER: a stylized cartoon man in his late thirties, warm dark-brown skin, large round head, very short dark cropped hair, big expressive white oval eyes, thick short eyebrows; dark navy-blue quilted puffer jacket with horizontal stitching and silver zipper; bright royal-blue track pants; white sneakers with white soles and dark details.
ENVIRONMENT: winter parking lot, huge oval frozen puddle of thin transparent ice over deep dark water, grey slush rim, cracked grey asphalt, yellow lines, snow bank, pastel houses, bare trees, low warm sun.
CAMERA AND ACTION: medium front shot: he turns toward friends shouting off-screen, shrugs and grins, then bounces on the ice; cut to a low side angle with punch-in zoom: white cracks race across the whole puddle like lightning forming rings, his eyes pop, arms windmill, he screams with clenched teeth; the ice shatters into dozens of jagged tilting shards and he drops straight down into the water with arms shooting up. Cut to a chest-height front shot in 35 % slow motion: a huge cartoon splash — a translucent crown of water higher than a person, hundreds of glossy refractive droplets stretched by motion blur, a central water column rising and collapsing, a mist of spray glowing in the sun, ice shards tossed into the air and slapping back onto the water, rings of waves and white foam, bubbles popping. Spectacular but clean, not overloaded.
MOOD: sudden, explosive, funny, harmless.
```

### Prompt 5 — Comedic pause (0:38,8–0:48,5)

```
High-quality stylized 3D animated cartoon, cinematic, vertical 9:16, 1080x1920, 30 fps.
CHARACTER: a stylized cartoon man in his late thirties with warm dark-brown skin, a large round head, very short dark cropped hair now wet and stuck to the head, big white oval eyes with dark pupils, thick short eyebrows; dark navy-blue quilted puffer jacket with horizontal stitches and silver zipper, soaked and darker; bright royal-blue track pants; white sneakers with dark details.
ENVIRONMENT: winter parking lot, the huge oval puddle now broken: dark rippling water with floating jagged ice shards, white foam fading, grey slush rim, cracked asphalt with yellow lines, snowy houses, bare trees, low warm sun, frosty air.
CAMERA AND ACTION: the camera cranes up high above showing the whole scene — rings on the water, floating ice, bubbles and one big "bloop" bubble. Silence. Cut to water level: the man slowly rises out of the water inch by inch until he is chest-deep, completely wet and confused, arms resting on the water, he silently stares straight into the camera and blinks. A small ice chunk thrown up earlier falls from the sky and bonks him on the top of the head, three little yellow cartoon stars circle his head, he squeezes his eyes shut, then the ice chunk slowly slides off his head and plops into the water.
MOOD: deadpan comedic pause, awkward silence.
```

### Prompt 6 — Second twist (0:48,5–0:56,3)

```
High-quality stylized 3D animated cartoon, feature quality, vertical 9:16, 1080x1920, 30 fps.
CHARACTER: a stylized cartoon man in his late thirties, warm dark-brown skin, large round head, very short wet dark hair, big white oval eyes, thick short eyebrows; soaked darker navy-blue quilted puffer jacket with silver zipper; wet bright royal-blue track pants; wet white sneakers with dark details, dripping water.
ENVIRONMENT: winter parking lot: broken frozen puddle with floating ice on the left, cracked grey asphalt, a small separate frozen ice patch right next to the puddle, and a snowy roadside with a low ridge of snow further right; snowy houses, bare trees with light snow, low warm sun.
CAMERA AND ACTION: side wide shot: he wades to the edge and clumsily climbs out onto the asphalt, water pouring off his clothes. Medium shot: he exhales a big cloud of frosty breath in relief, eyes closed blissfully, and shakes and brushes off his jacket, droplets flying. A new crack sounds: macro shot of his sneaker standing on the small ice patch, white cracks spreading under it; he slowly turns his head and looks down in horror. Medium wide: he jumps backwards onto the safe snowy roadside with arms up, and the small ice patch caves in with a crunch and a little splash.
MOOD: false relief, then surprise, quick comedic reaction.
```

### Prompt 7 — Final joke (0:56,3–1:00)

```
High-quality stylized 3D animated cartoon, cinematic, vertical 9:16, 1080x1920, 30 fps.
CHARACTER: a stylized cartoon man in his late thirties, warm dark-brown skin, large round head, very short wet dark hair, big white oval eyes, thick short eyebrows frowning; soaked dark navy-blue quilted puffer jacket with horizontal stitching and silver zipper; wet bright royal-blue track pants; wet white sneakers with dark details dripping water onto the snow.
ENVIRONMENT: snowy roadside next to the winter parking lot, the big broken frozen puddle with floating ice nearby, cracked grey asphalt, snow bank, pastel houses with snowy roofs, bare trees, low warm golden sun.
CAMERA AND ACTION: close-up of his face: annoyed, he glares at the huge puddle, frosty breath. Close-up of his soaked white sneakers dripping. Final wide shot from behind the puddle: he decisively turns around and walks away in the opposite direction, squelching with every step, getting smaller in the distance, while in the foreground the puddle magically freezes over again with a fresh thin layer of crystal ice spreading from the edges to the center with tiny sparkles.
MOOD: short, funny, memorable punchline.
```

---

## 6. Negative Prompt

```
2D, flat shading, anime, sketch, cel-shaded doodle, low-poly game graphics, cheap mobile game look, plastic toy, photorealistic live action, uncanny human, deformed face, asymmetric eyes, extra limbs, extra fingers, missing limbs, melted body, inconsistent character, face change, outfit change, different jacket color, red jacket, hoodie, hat, beanie, scarf, gloves, backpack, long hair, beard, different skin tone, logo, watermark, TikTok logo, on-screen text, extra subtitles, blurry, low resolution, noise, jpeg artifacts, flicker, jitter, morphing background, warping houses, puddle moving position, floating objects, broken physics, glass-like or jelly water, dry splash, dirty brown sludge, blood, injury, drowning, violence, horror, night, rain, summer, green grass, cars, crowds, extra characters in frame, animals
```

---

## 7. Переходы

| Стык | Переход |
|---|---|
| 1 → 2 (0:02,3) | Пролёт «влетает» в следящий план: склейка по движению, motion blur последних 3 кадров |
| 2 → 3 (0:06,1) | Жёсткая склейка по взгляду вниз: от лица к ногам |
| 3 → 4 (0:08,6) | Склейка на начало фразы «Сначала…» |
| 4 → 5 (0:11,9) | Склейка; облёт начинается сразу с движением |
| 5 → 6 (0:16,8) | Резкая склейка на крупный план. На «тик» (0:18,1) удар зумом 8 % |
| 6 → 7 → 8 | Жёсткие склейки по звуку треска: лицо → подошвы → низкий ракурс |
| 8 → баннер (0:24,6) | Стоп-кадр последнего кадра (затемнён на 6 %, насыщенность 85 %), поверх баннер через хромакей. Звук ролика обрывается за 0,04 с |
| баннер → 9 (0:30,5) | Резкий возврат с первым криком мема «Давай, прыгай!» |
| 9 → 10 (0:33,5) | Склейка со сменой ракурса на 90° |
| 10 → 11 (0:35,15) | Склейка в момент, когда голова уходит под воду. Белая вспышка 12 %, слоу-мо 0,35× на 1 с, motion blur 3 подкадра, тряска |
| 11 → 12 (0:38,8) | Склейка на «И вот…», плавный кран вверх |
| 12 → 13 (0:43,4) | Склейка на уровень воды. Музыка уходит в ноль за 0,1 с (пауза до 0:45,1) |
| 13 → 14 | Склейка на средний; «бонк» с лёгкой тряской |
| 14 → 15 → 16 | Склейки по действию: вылезает → встаёт → выдыхает |
| 16 → 17 (0:52,85) | Жёсткая склейка на звук треска, макро ноги |
| 17 → 18 | Склейка по прыжку |
| 18 → 19 → 20 → 21 | Короткие склейки по словам «Кажется… завтра… другой маршрут» |
| Финал (1:00) | Без затемнения, обрыв на последнем кадре: лужа полностью замёрзла |

---

## 8. Текст озвучки с тайм-кодами (итоговый ролик)

**Голос:** ElevenLabs, Nikolay — энергичный, чёткий, с паузами.

| Время | Текст |
|---|---|
| 0:00,3–0:08,0 | Этот мужчина просто хотел спокойно перейти дорогу. Но он ещё не знал, что сегодня у него будет очень необычная встреча. |
| 0:08,6–0:16,4 | Сначала всё выглядело совершенно обычно. Лёд был гладким, улица тихой, а мужчина — абсолютно спокойным. |
| 0:16,8–0:24,4 | Но вдруг он услышал звук, который совершенно не хотел слышать. И, кажется, лёд тоже решил кое-что сказать. |
| 0:24,6–0:30,5 | *(баннер)* |
| 0:30,6–0:38,7 | **ЗВУК МЕМА:** «Давай, прыгай!» … «Отходите, ребята, отходите!» … треск, всплеск, крики *(мат закрыт «пи-и»)* |
| 0:38,9–0:43,3 | И вот… всё. Его прогулка официально закончилась. |
| 0:43,3–0:45,1 | *(пауза — тишина, без музыки)* |
| 0:45,1–0:48,6 | Самое интересное, что он даже не сразу понял, что произошло. |
| 0:50,1–0:55,6 | Он подумал, что худшее уже позади. Но у этой лужи, похоже, были другие планы. |
| 0:56,3–0:59,2 | Кажется, завтра он выберет другой маршрут. |

**Субтитры:**
- белый жирный шрифт Rubik Black, толстая чёрная обводка;
- внизу кадра, около 78 % высоты, над интерфейсом TikTok;
- по 2–4 слова, синхронно со словами; лёгкое «выскакивание» при появлении;
- реплики из мема — жёлтые.

---

## 9. Звуковой план

| Время (итог) | Звук |
|---|---|
| 0:00–1:00 | Морозный ветер, тихая улица. В слоу-мо глушится до 35 % |
| 0:00–1:00 | **Песня на фоне** (с 13,8 с трека) на −24 LUFS. Приглушается под голос и мем (сайдчейн 7:1). Полная пауза 0:43,2–0:45,1. На баннере пауза |
| 0:00,25–0:03,3 | Шаги: по асфальту, затем со скрипом по льду |
| 0:09,2–0:10,4 | Шуршание нейлоновой куртки |
| 0:11,1 · 0:11,7 | Шарканье подошв по льду |
| 0:18,1 | Сухой «тик» трещины и звон |
| 0:19,0–0:23,0 | Медленное потрескивание и низкий стон льда |
| 0:23,8 | Второй громкий треск и низкий «бум» |
| 0:24,6–0:30,5 | Звук баннера |
| 0:30,6–0:38,7 | **Оригинальный звук мема**: крики друзей, треск, всплеск, крики. Мат закрыт «пи-и» (1 кГц) |
| 0:34,65–0:35,1 | Каскад треска и свист падения поверх мема |
| 0:35,1–0:36,4 | Слом и всплеск, гул в замедлении |
| 0:36,1–0:43,2 | Капель, бульканье из-под воды, большой «бульк» на 0:42,3 |
| 0:43,5–0:45 | Медленный подъём из воды, капли |
| 0:46,9 | «Бонк» и «дзынь-дзынь» звёздочек |
| 0:48,35 | «Плюх» ледышки |
| 0:48,5–0:50,3 | Хлюпанье, вылезает из воды, стекает вода |
| 0:50,9 | «Фу-ух» — облегчённый выдох |
| 0:51,3–0:52,6 | Отряхивается: шуршание и брызги |
| 0:52,85–0:53,9 | Треск под ногой |
| 0:54,05–0:54,5 | Прыжок, хруст и плеск островка, приземление в снег |
| 0:58,75–1:00 | Хлюпающие мокрые шаги; звенящие кристаллики — лужа замерзает |

**Сведение:**
- голос ×1,7 с подъёмом на 3 кГц;
- итог −14 LUFS, пик −1,5 dBTP — норма TikTok и Shorts.

---

## 10. Как сохранить единый внешний вид героя

1. **Один эталон.** Сначала сгенерируйте Character Sheet: вид спереди, сбоку, сзади и 7 выражений лица на нейтральном сером фоне. Каждую сцену генерируйте от него как от reference image (image-to-video, «character reference», «consistent character»).
2. **Один текст описания.** Блок CHARACTER копируйте в каждый промпт дословно, без сокращений: цвета, стёжка, молния, нашивка, «no hat, no scarf, no gloves».
3. **Один seed и одна модель** на весь проект. Не меняйте генератор между сценами.
4. **Стоп-слова** в негативе: outfit change, hat, scarf, different jacket color, face change.
5. **Мокрое состояние** (после 0:38,8) задаётся только словами «soaked, darker, wet hair stuck to the head». Силуэт, цвета и пропорции не меняются.
6. **Привязка к локации.** Лужа всегда в центре; пришёл слева, ушёл вправо; островок и обочина справа; дома сзади. При генерации от последнего кадра предыдущей сцены (first/last frame) берите этот кадр как первый кадр следующей.
7. **Проверка.** После каждой сцены сравните кадр с эталоном: форма головы, причёска, цвет куртки и брюк, кроссовки. При расхождении перегенерируйте сцену, а не всё видео.
8. **Свет.** Во всех сценах одно направление солнца (слева-сзади, низкое, тёплое), чтобы тени и цвета героя не «прыгали».
