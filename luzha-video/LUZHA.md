# «ЛУЖА» — 3D-мультверсия мема

Готовое видео лежит в `luzha.mp4`: 1080×1920, 30 к/с, 13,5 с.

Сделано собственным 3D-движком (three.js): `film.js` — сцена и анимация, `sfx.py` — звук, `render.js` — рендер.
Голоса друзей за кадром сгенерированы в ElevenLabs, голос Nikolay.

Ниже — полный пакет для AI-видеогенератора (Kling, Runway, Veo, Sora и т. п.) на случай, если нужно перегенерировать ролик нейросетью.

---

## 1. Анализ оригинального мема

**Исходник:** 720×480, 25 к/с, 12,1 с. Из них 0–8,1 с — сюжет, а 8,1–12,1 с — заставка TikTok, её отбрасываем.

**Место:** пустая парковка зимой.
- Серый растрескавшийся асфальт с жёлтой разметкой.
- Сзади — вал грязно-белого снега, голые деревья и одноэтажные дома.
- Небо пасмурное, свет ровный и холодный.

**Лужа:** большая и круглая, метра 3 в диаметре. Затянута тонким мутным льдом с белыми разводами. Это дорожная яма, полная воды.

**Герой:**
- молодой парень, короткие тёмные волосы;
- тёмно-синяя куртка;
- ярко-синие спортивные штаны;
- белые кроссовки с тёмными деталями.

**Хронометраж оригинала:**

| Время | Что происходит | Звук |
|---|---|---|
| 0,0–1,4 | Парень стоит у края льда и смотрит на лужу. | Друг за кадром: «Давай, прыгай!» |
| 1,4–3,5 | Стоит, переминается, разглядывает лёд. Пауза. | Тишина, ветер |
| 2,7–3,3 | — | «Отходите, ребята, отходите!» |
| 3,5–4,2 | Наклоняется, слегка пружинит и встаёт на лёд. | — |
| 4,2–4,5 | Лёд мгновенно проламывается, парень уходит в воду почти с головой. | Треск, крик |
| 4,6–5,3 | Огромный грязный всплеск, вода вылетает выше роста человека. | Громкий всплеск, крики друзей |
| 5,3–8,1 | Камера дёргается; парень барахтается по грудь в воде среди обломков льда, пытается выбраться. Друг входит в кадр. | Крики и мат друзей, смех |

**В чём шутка:**
- Уверенность героя: стоит спокойно, его подначивают.
- Затишье, будто ничего не будет.
- Мгновенный, несоразмерный провал: лужа оказывается глубокой ямой.
- Огромный всплеск и жалкий финал героя в ледяной воде.

Комедия держится на контрасте «спокойствие → резкий провал → нелепый итог». Поэтому важен тайминг: пауза перед провалом и короткая пауза после.

**Что сохранено в 3D-версии:**
- Та же последовательность событий.
- Те же реплики друзей за кадром; мат смягчён: «Ой-ой-ой!», «Ну всё. Искупался!».
- Та же одежда героя.
- Та же локация: парковка, жёлтая разметка, снежный вал, дома, голые деревья.

**Чтобы усилить мультяшность, добавлены два гэга, которые не меняют сюжет:**
- ледышка, подброшенная всплеском, падает герою на голову;
- он стучит зубами от холода.

---

## 2. Character Sheet — «Парень»

**Тип:** стилизованный 3D-мультперсонаж, «чиби-реалистичные» пропорции. Большая круглая голова — около 1/3 роста. Компактное тело, тонкие руки и ноги в одежде.

**Рост в кадре:** около 1,85 м в масштабе сцены.

| Часть | Описание |
|---|---|
| Кожа | Тёплый тёмно-коричневый #6E4128, мягкий матовый тон |
| Волосы | Очень короткие, тёмные #141012, плотная «шапочка» с лёгкой текстурой прядей |
| Глаза | Большие белые овалы с тёмными зрачками и бликом, толстые короткие брови |
| Куртка | Тёмно-синий стёганый пуховик #1E2B52: горизонтальные стёжки, серебристая молния по центру, небольшой светлый логотип на груди, тёмный воротник и резинка внизу |
| Штаны | Ярко-синие спортивные #1F5FE0, прямые, без рисунка |
| Обувь | Белые кроссовки #F4F4F6 с белой подошвой и тёмными деталями |
| Руки | Рукава куртки, тёмно-коричневые кисти-«кулачки» |

**Выражения лица по сценам:**
1. Спокойная улыбка, затем самодовольная ухмылка (grin).
2. Взгляд вниз на лёд, брови приподняты.
3. Глаза-«блюдца», рот «о». Затем паническая гримаса с зубами — крик.
4. Под водой — не виден. Выныривает с выпученными глазами и дует губы — плевок.
5. Ледышка ударяет: зажмуренные глаза и сердитые брови. Затем полусонный взгляд «ну класс» и стук зубов.

**Правило постоянства:** во всех сценах одна и та же модель, одежда и цвета. Никаких шапок и шарфов. Куртка всегда застёгнута.

---

## 3. Environment Guide — «Зимняя парковка»

**Земля:**
- Серый асфальт #5F6269 с сеткой трещин и тёмными влажными пятнами.
- Диагональная жёлтая разметка #E6BE36.

**Лужа-яма:**
- Овал 3,8 × 2,8 м.
- По краю — бортик из серой слякоти и комков грязного снега.
- Внутри глубокая яма: стенки тёмно-коричневые, глубина около 2 м.

**Лёд:**
- Тонкий, прозрачно-голубоватый, сквозь него видна тёмная вода.
- Ближе к краю лёд белее, внутри — вмёрзшие пузырьки воздуха, белые разводы и 3 бурых листа.
- Лёд блестящий, с бликами неба.
- Трещины — белые с тонкой тёмной сердцевиной.
- Раскол идёт от точки под ногами: 4 кольца, 41 осколок.

**Вода:** тёмная серо-бирюзовая #2C434C, глянцевая. В ней отражаются небо, дома и снег.

**Фон:**
- Вал снега во всю ширину кадра на 6–7 м позади.
- За ним заснеженный двор, 7 одноэтажных домов в пастельных тонах со снегом на крышах.
- Голые ветвистые деревья, несколько ёлок со снегом.
- Слева фонарный столб.

**Свет:**
- Низкое тёплое зимнее солнце: персиковый #FFE2C2, слева-сзади, мягкие длинные тени.
- Холодный небесный заполняющий свет #D2E2FF.
- Лёгкая дымка у горизонта.
- Тонкий снегопад.

**Атмосфера:** морозно, тихо, пар изо рта героя.

---

## 4. Полная раскадровка (13,5 с)

| № | Время | План и камера | Действие | Звук |
|---|---|---|---|---|
| 1 | 0,00–3,00 | Общий план на уровне глаз. Камера плавно наезжает с 9 до 4,6 м. | Парень спокойно стоит в центре ледяной лужи, дышит паром, смотрит на друзей за кадром и ухмыляется. | Ветер. 0,25 с — «Давай, прыгай!». 1,95 с — «Отходите, ребята, отходите!». Лёгкий скрип льда. |
| 2 | 3,00–5,20 | Крупный план сверху-сбоку: ноги и лёд. Медленный наезд. | Прозрачный лёд, пузырьки, тёмная вода. На 4,3 с парень слегка пружинит. На 4,55 с под подошвами появляется звёздочка трещины. Пауза. Он опускает взгляд. | Глухой стук. Сухой «тик» трещины. Тишина. |
| 3 | 5,20–6,55 | Новый ракурс: низкая камера сбоку, «удар» зумом на 5,45 с. | Трещины молниеносно разбегаются по всей луже. Глаза-«блюдца», руки мельницей, крик. На 6,30 с лёд проламывается, и парень вертикально уходит вниз. | Каскад треска, низкий стон льда. Свист падения. Крик «А-а-а!». Громкий хруст. |
| 4 | 6,55–9,15 | Камера на уровне груди перед лужей. **Слоу-мо 0,35×** с 6,4 до 7,4 с, motion blur, тряска. | Корона воды, сотни капель-«стрелок», столб воды в центре, туман брызг. Осколки льда взлетают и шлёпаются обратно. Пена и круги по воде, пузыри. | Удар-всплеск, протяжный гул в замедлении, капель. Бульканье. 8,0 с — «Ой-ой-ой!». Большой «бульк». |
| 5a | 9,15–9,90 | Крупно лицо, камера на уровне воды. | Парень выныривает по грудь, глаза навыкате, и выплёвывает струю воды прямо в камеру. | Всплеск выныривания, «пфф»-плевок. |
| 5b | 9,90–13,50 | Средний план, статика с лёгким дрейфом. | На 10,55 с подброшенная ледышка падает ему на макушку: «бонк» и звёздочки. Он сидит по грудь в ледяной воде среди плавающих льдин с каменным лицом и стучит зубами. На 12,9 с ледышка съезжает с головы в воду. Конец. | «Бонк» и «дзынь». Смех и «Ну всё. Искупался!» (10,75 с). Стук зубов. «Плюх». |

---

## 5. Промпты для AI-видеогенератора (по сценам, на английском)

Во **все** промпты дословно вставляется общий блок персонажа и стиля, чтобы внешность не «плыла»:

> **CHARACTER (keep identical in every shot):** a stylized 3D cartoon young man with warm dark-brown skin, a large round head (about one third of body height), very short dark tightly-cropped hair, big expressive white oval eyes with dark pupils and glossy highlights, thick short eyebrows, small nose. He wears a dark navy-blue quilted puffer jacket with horizontal stitched panels, a silver center zipper, a small light logo patch on the chest, a dark collar and ribbed hem; bright royal-blue athletic track pants; clean white sneakers with white soles and dark details. No hat, no scarf, no gloves. Same outfit, colors and proportions in every frame.
>
> **STYLE:** high-quality stylized 3D animated cartoon, modern feature-animation look (Pixar / Illumination quality), soft global illumination, subsurface skin shading, detailed fabric with stitched quilting, crisp clean silhouettes, cinematic composition, natural saturated colors, soft contact shadows, gentle film grain, 9:16 vertical, 1080×1920, 30 fps.
>
> **ENVIRONMENT:** an empty suburban parking lot in winter; cracked grey asphalt with diagonal faded yellow parking lines; a long bank of white snow behind; snowy yard with pastel one-story houses with snow on the roofs, leafless branchy trees and a few snowy pines; a dark street lamp pole on the left; low warm peach-colored winter sun from back-left with long soft shadows, cold blue sky fill, light haze near the horizon, a few snowflakes drifting. In the middle: a large oval pothole puddle about 3.8 m wide, rimmed with grey slush and lumps of dirty snow, covered by a thin glassy pale-blue sheet of ice with frozen air bubbles, white frosty streaks and a few brown leaves trapped inside, dark deep water visible beneath.

### Сцена 1 — 0:00–0:03, «Спокойный парень на льду»

```
[CHARACTER] [STYLE] [ENVIRONMENT]
SHOT: wide establishing shot at eye level, slow smooth dolly-in from 9 meters to 4.5 meters, camera slightly descending, centered composition, the whole oval ice puddle visible in the lower third, houses and snow bank in the background.
ACTION: the young man stands calmly and confidently exactly in the center of the frozen puddle, feet together on the thin ice, arms relaxed at his sides. He breathes visible puffs of frosty breath, glances off-screen to the right toward his friends, then looks back with a cocky self-satisfied grin, shifting his weight slightly. The ice under him is intact, glossy, reflecting the sky.
MOOD: calm, quiet, sunny cold winter afternoon, nothing bad is about to happen.
EFFECTS: subtle drifting snowflakes, soft sun glints on the ice, gentle breathing animation.
```

### Сцена 2 — 0:03–0:05, «Ноги на тонком льду»

```
[CHARACTER] [STYLE] [ENVIRONMENT]
SHOT: close-up from a three-quarter high angle on his white sneakers and lower blue track pants standing on the ice, slow push-in, shallow depth of field, background softly blurred.
ACTION: the thin transparent ice under his sneakers shows dark cold water underneath, tiny frozen air bubbles and frost streaks. He bounces once lightly on his heels to test the ice. A tiny star-shaped white crack appears right under his soles with a sharp crisp "tick". Then a tense one-second pause: everything is still, he slowly looks down at his feet.
DETAILS: crisp ice micro-detail, white cracks with dark thin core lines, reflections of the sky on the glossy surface, clean white sneaker material with dark accents.
MOOD: suspense, short dramatic pause before the disaster.
```

### Сцена 3 — 0:05–0:07, «Лёд трескается — провал»

```
[CHARACTER] [STYLE] [ENVIRONMENT]
SHOT: sudden cut to a new low side angle at knee height, slight dutch tilt, a quick punch-in zoom at the moment the cracks start, then camera shake.
ACTION: white cracks shoot outward from under his feet across the entire puddle in a fraction of a second, branching like lightning and forming concentric rings. His eyes go huge like saucers, pupils tiny, mouth an "o", then a panicked scream with clenched teeth; arms windmill wildly to keep balance. The ice shatters into dozens of jagged plate shards and he drops straight down vertically into the dark water, arms shooting straight up, like a cartoon elevator falling.
EFFECTS: dynamic ice destruction with tilting shards, flying ice chips, motion blur on the fall, quick shake.
MOOD: sudden, surprising, comedic, no injury.
```

### Сцена 4 — 0:07–0:10, «Мега-всплеск»

```
[CHARACTER] [STYLE] [ENVIRONMENT]
SHOT: front view at chest height in front of the puddle, slow-motion at 35 % speed for the first second, then real-time; motion blur on droplets, gentle shake on impact.
ACTION: a huge cartoon splash erupts where he disappeared: a translucent crown of water rises higher than a person, hundreds of droplets fly outward as stretched streaks, a central water column (Worthington jet) shoots up and collapses, a mist of spray hangs in the sun. Ice shards are tossed into the air, spin and slap back onto the water. Rings of waves and white foam spread across the puddle, bubbles pop on the surface while he is under water. A big final "bloop" bubble.
EFFECTS: realistic-cartoon water simulation, glossy refractive droplets catching the warm sunlight, foam, ripples, slow-motion, motion blur.
MOOD: spectacular, funny, exaggerated but harmless.
```

### Сцена 5 — 0:10–0:13, «Искупался»

```
[CHARACTER] [STYLE] [ENVIRONMENT]
PART A (0.75 s): close-up at water level, he pops up chest-deep out of the icy water with a gasp, bulging eyes, water drops running down his face, and spits a comic stream of water straight toward the camera.
PART B (3.6 s): medium shot, almost static with a slight drift. He sits chest-deep in the dark water in the middle of the broken puddle, floating ice shards around him, arms spread on the water surface. A small ice chunk thrown up by the splash falls from above and lands on top of his head with a "bonk", three cartoon yellow stars circle his head. He closes his eyes in annoyance, then stares at the camera with a deadpan half-lidded "really?" expression, shivering and chattering his teeth, frosty breath puffs. At the very end the ice chunk slowly slides off his head and plops into the water beside him.
EFFECTS: gentle ripples, floating ice pieces bobbing, dripping water, breath vapor, small plop splash.
MOOD: comedic pause, deadpan ending in the spirit of the original meme.
```

---

## 6. Negative Prompt

```
2D, flat shading, anime, cel-shaded sketch, low-poly game graphics, cheap mobile game look, plastic toy look, uncanny realistic human, photorealistic live action, deformed face, extra limbs, extra fingers, missing limbs, melted body, inconsistent character, outfit change, different jacket color, hat, scarf, gloves, different hair, long hair, beard, wrong skin tone, logo text, watermark, TikTok logo, subtitles, text, blurry, low resolution, noisy, jpeg artifacts, flicker, jitter, frozen frames, morphing background, warping houses, floating objects, broken physics, water looking like glass or jelly, dry splash, blood, injury, violence, drowning, dark horror mood, night, rain, summer, green grass, extra characters in frame, crowd, cars, animals
```

---

## 7. Монтаж и переходы

1. **0:00–0:03, общий → крупный (сцена 1 → 2):** прямая склейка по действию. На 3,0 с — в момент паузы, без эффектов.
2. **Сцена 2 → 3 (5,2 с):** жёсткая склейка со сменой ракурса на 90°. Через 0,25 с после неё (5,45 с) — «удар» зумом на 8 % и короткая тряска. Это момент неожиданности.
3. **Сцена 3 → 4 (6,55 с):** склейка в момент, когда голова уходит под воду. Сразу включается слоу-мо 0,35× на 1 секунду реального времени, motion blur (3 подкадра) и вспышка белого 12 %.
4. **Выход из слоу-мо (7,4 с):** плавно возвращаемся к нормальной скорости, капель продолжает падать.
5. **Сцена 4 → 5a (9,15 с):** склейка на выныривании — резкая смена на крупный план лица.
6. **5a → 5b (9,9 с):** склейка на средний план. Дальше камера почти не двигается: зритель должен успеть рассмотреть результат.
7. **Финал:** ролик обрывается сразу после «плюха» ледышки (12,9 с) и 0,6 с паузы. Ни затемнения, ни титров, как в оригинале.

**Цвет:**
- лёгкое тонирование холодный верх / тёплый низ (soft-light 18 %);
- насыщенность +12 %, контраст +5 %;
- мягкое свечение светлых участков, виньетка 34 %.

**Тайминг шутки:** спокойствие 0–4,5 с → «тик» и пауза 4,55–5,45 с → провал за 0,85 с → зрелище 6,3–9,2 с → нелепый итог 9,2–13,5 с.

---

## 8. Звуковой план

**Что звучит в оригинале:**
- живой звук с телефона: ветер в микрофоне;
- крики друзей за кадром: «Давай, прыгай!», «Отходите, ребята, отходите!»;
- треск, громкий всплеск, крики и мат после падения, смех.

Музыки нет. Поэтому и в 3D-версии **музыки нет**: шутку держат голоса и звуковые акценты.

| Время, с | Звук | Как сделано |
|---|---|---|
| 0–13,5 | Морозный ветер, тихая улица | Отфильтрованный шум. В слоу-мо глушится до 35 % («уши заложило») |
| 0,25 | «Давай, прыгай!» (друг за кадром, слева) | ElevenLabs, Nikolay |
| 1,95 | «Отходите, ребята, отходите!» (со смехом) | ElevenLabs |
| 1,1 · 2,55 · 3,4 | Скрип льда под весом | Высокочастотный шум с огибающей |
| 4,47 | Глухой стук: пружинит на льду | Низкочастотный шум |
| 4,55 | Сухой «тик» трещины и звон | Щелчок с тональным призвуком |
| 4,6–5,45 | Тишина — пауза | — |
| 5,45–6,28 | Каскад треска, всё чаще и громче; низкий стон льда | Серия щелчков и нисходящий тон 140 → 70 Гц |
| 5,95 | Крик «А-а-а!» | ElevenLabs |
| 6,02 | Комедийный свист падения (2200 → 500 Гц) | Синтез |
| 6,29 | Громкий хруст слома | Шум и щелчок |
| 6,34 | Удар-всплеск с низким «бум» | Шум и 90 → 40 Гц |
| 6,4–7,8 | Протяжный гул воды в замедлении | Фильтрованный шум |
| 7,35–9,0 | Капель: падающие брызги | 90 коротких «плипов» |
| 7,8–9,1 | Бульканье из-под воды, большой «бульк» на 8,75 | Восходящие тоны |
| 8,0 | «Ой-ой-ой!» (друг справа) | ElevenLabs |
| 9,25 | Выныривание | Всплеск |
| 9,6 | Плевок «пфф» | Полосовой шум |
| 10,55 | «Бонк» ледышки + «дзынь-дзынь» звёздочек | Синтез |
| 10,75 | Смех и «Ну всё. Искупался!» | ElevenLabs |
| 11,15–12,55 | Стук зубов (17 ударов в секунду) | Короткие щелчки |
| 12,9 | «Плюх» ледышки | Тон и шум |

**Сведение:**
- голоса — по центру и чуть слева/справа, как друзья с разных сторон;
- всплеск — самый громкий момент;
- итоговая громкость −14 LUFS (стандарт TikTok/Shorts), пик −1,5 dBTP.
