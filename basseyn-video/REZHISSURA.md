# «Бриллианты на дне бассейна»: режиссёрский план по референсу

Что использовано:
- **Референс:** `8d3386ed…mp4`, 64,8 с, 576×1024, 30 к/с.
- **Новый ролик:** `basseyn_banner.mp4`, 1080×1920, 30 к/с, **ровно 60,0 с**. Это 54,1 с сюжета и 5,9 с баннера «НейроСейл» на стоп-кадре в середине.
- **Озвучка:** ElevenLabs, голос Nikolay, модель eleven_v4.

Все цифры по референсу ниже — измерения:
- раскадровка каждые 2 с и покадрово (по 0,067 с) вокруг переходов;
- детектор склеек ffmpeg scdet;
- покадровая разница кадров и резкость (дисперсия лапласиана) — по ней найдены переходы со смазом;
- whisper (medium) — текст;
- pyin — высота голоса;
- ebur128 — громкость.

Если что-то определить нельзя, так и написано.

---

## ЭТАП 1. Анализ референса

### 1.1 Визуальный стиль
| Элемент | Что видно в референсе |
|---|---|
| Тип графики | 3D с «реалистичным» светом: мягкие тени, объёмная дымка у горизонта, тёплое солнце, глубина резкости на дальних планах. Персонажи при этом мультяшные, с 2D-лицами. Движок по кадрам точно не определить: похоже на Unreal или Blender. |
| Персонажи | Большая белая круглая голова (≈⅓ роста), лицо нарисовано плоско, в стиле мемных «рейдж»-лиц с жирной чёрной линией. Тело — овальный «боб» с тканевой текстурой. Руки и ноги — тонкие чёрные палочки, кисти и стопы — шарики. |
| Мимика | Гипертрофированная, 2D: зажмуренные глаза и оскал при смехе, «покерфейс», хитрая ухмылка, круглые глаза в шоке. Мимика меняется скачком, без анимации переходов. |
| Материалы | Трава — плотная, реалистичная. Вода — бирюзовая, с каустиками на дне. Дерево настила — тёплое. Штукатурка — терракота. Металл хранилища — хром с бликами. |
| Палитра | Насыщенная: зелёный газон, бирюза бассейна, терракотовые и жёлтые дома, голубое небо. Утренние и вечерние сцены — в золотой дымке. |
| Пространство | Глубокая перспектива улицы, дальние дома растворяются в дымке. Широкоугольные общие планы и пролёты сверху. |

### 1.2 Персонажи референса
- **Тихий сосед:** красная клетчатая рубашка с фиолетовым жилетом, лицо «покерфейс» или хитрое.
- **Богатый сосед:** оранжевая рубашка с фиолетовыми цветами, тёмные очки, хохочет.
- **Трое воров:** тельняшки (красная, жёлтая и голубая полоска с белым), береты тех же цветов, жёлтые очки, бандана на лице.

Как они двигаются:
- В основном стоят и жестикулируют, качаются в такт смеху, едят сидя на барбекю.
- Ходьба почти не показана: действие передаётся монтажом и камерой.

### 1.3 Локации референса
- Участок с бассейном, деревянным настилом, шезлонгами и садовым гномом.
- Терракотовый дом с белыми колоннами и голубями на крыше.
- Жёлтые соседние дома, штакетник, газоны, деревья.
- Дорога, грузовик с краном, хранилище с круглой банковской дверью.
- Пролёт над кварталом сверху.

### 1.4 Камера
По кадрам видно:
- **Крупные планы лиц** (≈40% кадров). Камера чуть снизу или на уровне глаз.
- **Общие планы с высоты 3–6 м** на участок или бассейн.
- **Вид строго сверху** на квартал (≈51 с).
- **Пролёт над крышами** (33,4–34,2 с): камера летит над улицей ~0,7 с с сильным смазом.
- **Следование за объектом:** очки падают в бассейн (9,2–9,9 с), камера ныряет к воде и возвращается.
- **Медленные наезды и облёты** внутри планов. Полностью статичных кадров почти нет.

### 1.5 Озвучка референса (для справки)
- Женский голос: средняя высота около 300 Гц (p10 209, p90 355).
- Громкость −20,1 LUFS, LRA 5,8 LU.
- Рекламная вставка RubUP: 27,9–32,8 с.
- Аутро TikTok: с 60,8 с.

## ЭТАП 2. Переходы и монтаж

**Жёсткие склейки** (scdet) — всего 12:
15,97 · 19,73 · 20,30 · 20,50 · 25,00 · 25,63 · 33,00 · 35,33 · 41,10 · 50,00 · 50,50 · 60,80.

**Переходы со смазом.** Резкость падает в 2–8 раз, разница кадров большая. Всего около 25 таких переходов, в среднем **каждые 1,6–2,5 с**. Длина 0,2–0,7 с.

| Время, с | Что происходит (покадрово) |
|---|---|
| 2,23–2,63 | Whip-pan со слитков вбок и одновременный отъезд. Персонаж «въезжает» в кадр смазанным, через 0,1 с кадр резкий. |
| 9,23–9,93 | Камера резко ныряет вниз к воде вслед за очками и возвращается к персонажу. Смаз на обоих концах. |
| 20,10–20,59 | Пан с голубей на крыше вниз и вбок к стене дома. Персонаж появляется в смазе. |
| 33,40–34,13 | Пролёт над кварталом: горизонтальный смаз ~0,6 с, камера «приземляется» на участок с барбекю. |
| 46,00–47,16 | Камера летит над крышей, кирпич влетает в окно, поверх — эффект трещины стекла. |
| 49,93–50,50 | Переход через объект: передний план (ящик хранилища) закрывает кадр целиком, затем открывается новый план. |

**Вывод.** Монтаж держится на смазанных пролётах камеры («смаз ухода» + «смаз прихода»), а не на шаблонных переходах. Ритм: смена плана на каждое смысловое слово фразы.

## ЭТАП 3. Эффекты и графика (референс)
- Сильный motion blur на переходах.
- Насыщенная цветокоррекция, мягкий bloom от солнца и бликов.
- Дымка у горизонта, размытие дальнего плана.
- Блики-«звёздочки» на хроме и золоте (вспышка на хранилище ≈19 с).
- Эффект трещины стекла (47 с).
- Игровой интерфейс встречается только в рекламе.

Что определить нельзя:
- точные параметры размытия;
- используется ли настоящий motion blur рендера или пост-эффект.

## ЭТАП 4. Субтитры
- **По одному слову.**
- Белые заглавные буквы, толстая чёрная обводка, жирный округлый гротеск.
- Центр по горизонтали, **≈69% высоты кадра**.
- Слово появляется точно со звуком, сменяется со следующим словом.

В нашем ролике:
- шрифт Rubik 900, 84 px, обводка 18 px;
- Y = 1330 из 1920 (69%);
- лёгкий «поп» масштаба 118% → 100% за 0,08 с.

---

## ЭТАП 5. Новый сюжет (свой, не копия)

Бабушка высыпала бриллианты на дно бассейна: в голубой воде они выглядят как плитка. Богатый сосед смеётся и покупает:
1. сейф размером с холодильник;
2. потом сейф размером с машину;
3. потом бронированный гараж с лазерами, который сверкает так, что коты не спят.

Ночью приезжают трое воров на эвакуаторе. Они идут «за блеском»: тянут гараж лебёдкой. От жары воры прыгают охладиться прямо в бабушкин бассейн и плавают по бриллиантам, не замечая их. Уезжают с гаражом, сейфами и фонтаном.

Утром сосед стоит на пустом газоне в халате. Бабушка вылавливает воровскую шапку, а на дне всё блестит.

Мораль: *«Настоящим сокровищам не нужен сейф. Им нужно, чтобы о них никто не знал»*.

**Совпадает с референсом:** формат (тихий против хвастливого, воры, ирония), эстетика, монтаж.
**Не совпадает:** сюжет, предметы и реплики — свои.

**Технически:**
- 1080×1920, 30 к/с;
- 54,1 с сюжета + 5,9 с баннера = **60,0 с**.

### Character Sheets (неизменны во всех сценах)

| Персонаж | Внешность (как в коде `char3d.js`) |
|---|---|
| **Бабушка** (BABA) | Белая круглая голова, серые волосы с пучком на затылке, круглые очки в тонкой оправе, кнопочный нос, большие глаза. Лиловое платье в белый горошек со светлым воротником, белая кайма по подолу. Рост 1,4. Палочки-руки и ноги чёрные. |
| **Богатый сосед** (SOSED) | Белая голова, гладкие тёмно-каштановые волосы «шапочкой», чёрные солнечные очки с бликом и золотой перемычкой, широкая ухмылка. Оранжевая гавайская рубашка с зелёными пальмовыми листьями и жёлто-розовыми цветами, толстая золотая цепь с медальоном. Рост 1,6. |
| **Сосед утром** (SOSED_R) | Та же голова и причёска, без очков: глаза круглые от шока, пот. Белый махровый халат с поясом. |
| **Вор 1** (VOR1) | Белая голова, чёрная маска-полоса на глазах, вязаная шапка с помпоном — красная. Тельняшка: красная и белая полоса, чёрные брюки. Лидер: ухмылка, сердитые брови. |
| **Вор 2** (VOR2) | То же, цвет — жёлтый. Серьёзный, плоский рот. |
| **Вор 3** (VOR3) | То же, цвет — синий. Добродушная улыбка. |

### Environment Guide

**Улица:**
- асфальтовая дорога вдоль оси X с жёлтой прерывистой разметкой;
- светлые тротуары;
- ряд разноцветных домов напротив;
- фонари с тёплыми лампами (горят ночью);
- круглые низкополигональные деревья по краям.

**Участок бабушки (слева):**
- жёлтый дом с верандой;
- бассейн 4,2×2,6 м, глубиной 1,25 м: дно — голубая мозаичная плитка с белыми швами, анимированные каустики, полупрозрачная бирюзовая вода с рябью;
- деревянный настил вокруг бассейна, хромированная лестница;
- бирюзовый шезлонг, розовый надувной круг;
- **70 бриллиантов на дне** с мерцающими звёздочками.

**Участок соседа (справа):**
- терракотовый двухэтажный особняк с четырьмя белыми колоннами и балконом;
- белый трёхъярусный фонтан с золотым шаром;
- живая изгородь;
- позже: тёмно-зелёный сейф-«холодильник», синий сейф-«машина» и стальной гараж в заклёпках с круглой банковской дверью, красными лазерами и бликами.

**Общее:**
- между участками — штакетник высотой 1 м;
- освещение: **день** — тёплое солнце слева сверху и голубая дымка; **ночь** — синяя, с луной, фонарями и фарами; **утро** — золотое, низкое солнце.

---

## ЭТАП 6. Раскадровка и промпты

### Общие правила для всех промптов
- **STYLE:** 3D animated short, soft realistic global lighting with cartoon characters, big white round heads with flat hand-drawn 2D meme-style faces and thick black outlines, oval fabric-textured bodies, thin black stick arms and legs, saturated colors, light atmospheric haze, soft shadows, vertical 9:16, 1080×1920, 30 fps.
- **CHARACTER LOCK:** каждый раз дословно вставлять описание персонажа из Character Sheet.

### Negative Prompt (для всех сцен)
```
changing character design, different face style, realistic human faces, extra limbs, extra fingers, hands with fingers,
thick limbs, deformed head, distorted face, melted features, wrong proportions, small heads, inconsistent clothing,
color shift of outfits, random objects, text artifacts, watermarks, logos, blurry frame (outside of transitions),
low resolution, noise, flicker, jittery motion, unnatural jerky movement, morphing, style drift between shots,
anime style, 2D flat background, photorealistic people, crosses, flags, weapons
```

Сокращения в таблицах: **BABA**, **SOSED** и т. п. — персонажи из Character Sheet. **S** — смазанный переход, **Z** — зум-переход. В колонке «Время» указан интервал в секундах на шкале ролика без баннера (0–54,1).

| # | Время | Что происходит | В кадре | Окружение | Камера | Переход → | Эффекты | Текст на экране | Связь с озвучкой |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 0,0–2,0 | Пролёт над кварталом вниз к бассейну | BABA с тазиком | Улица, участок, бассейн, день | Пролёт с 22 м вниз и вперёд с замедлением (ease-out) | Z zoom-in | Лёгкое размытие в начале пролёта | БАБУШКА / ВЫСЫПАЛА… | «Бабушка высыпала…» |
| 2 | 2,0–3,1 | Бриллианты сыплются из тазика в воду | BABA | Настил, бассейн | Наезд с рукой оператора | tilt вниз | Блики, искры | НА / ДНО / БАССЕЙНА | «…на дно бассейна» |
| 3 | 3,1–5,7 | Дно сверху: бриллианты как плитка | — | Дно, каустики | Строго сверху, вращение и опускание, в конце «панч» | S | Каустики, звёздочки | В / ГОЛУБОЙ / ВОДЕ… | «В голубой воде…» |
| 4 | 5,7–7,4 | Сосед хохочет над забором | SOSED | Штакетник, особняк | Средний, чуть снизу, лёгкая тряска | S | — | А / БОГАТЫЙ / СОСЕД… | «А богатый сосед хохочет» |
| 5 | 7,4–9,0 | Общий план двух участков | SOSED, BABA | Оба участка | Облёт по дуге на высоте 5 м | Z | — | ЧЕРЕЗ / ЗАБОР… | «…через забор каждое утро» |
| 6 | 9,0–10,9 | Сосед кричит фразу | SOSED | Особняк | Крупный план, панч-зум | S | Вспышка-панч | БРИЛЛИАНТАМ / НУЖЕН / СЕЙФ… | Реплика соседа |
| 7 | 10,9–13,3 | Сейф-«холодильник» выскакивает | SOSED, сейф 1 | Газон у особняка | Отъезд-раскрытие | S | Тряска при появлении | И / ПОКУПАЕТ… | «…с холодильник» |
| 8 | 13,3–14,9 | Сейф-«машина» падает с неба | SOSED, сейф 2 | Газон | Широкий, снизу | fly вверх | Пыль кольцом, тряска | ПОТОМ / РАЗМЕРОМ… | «…с машину» |
| 9 | 14,9–16,8 | Бронированный гараж с лазерами | SOSED | Гараж, особняк | Подъём камеры вверх и назад | S | Лазеры, блики, bloom | БРОНИРОВАННЫЙ / ГАРАЖ… | «…гараж с лазерами» |
| 10 | 16,8–19,2 | Ночь: коты на заборе не спят | 3 кота | Забор, сияние гаража | Средний, медленный наезд | Z | Мерцание света | ОН / СВЕРКАЕТ… | «…коты по ночам не спят» |
| 11 | 19,2–22,5 | Бабушка дрейфует на круге | BABA | Бассейн, бриллианты | Сверху под углом, медленный облёт | затемнение | Блики | А / БАБУШКА / ПРОСТО… | «…над своими миллионами» |
| 12 | 22,5–24,9 | Ночь: въезжает эвакуатор | Грузовик | Улица, фонари | Сопровождение сбоку | S | Фары, свечение | НОЧЬЮ / НА / УЛИЦУ… | «…въезжает эвакуатор» |
| 13 | 24,9–26,4 | Трое воров на платформе | VOR1–3 | Платформа, дома | Медленный наезд | **СТОП-КАДР + баннер 5,9 с** | — | ТРОЕ / ВОРОВ | Клиффхэнгер |
| 14 | 26,4–27,7 | Воры смотрят на тихий бассейн | VOR1–3 | Тёмный бассейн | Через плечо, сверху | S | — | СМОТРЯТ / НА / ТИХИЙ… | «Смотрят на тихий бассейн» |
| 15 | 27,7–29,5 | Сверкающий гараж: «Нам туда!» | VOR1–3 | Гараж ночью | Средний, чуть снизу | S | Bloom, блики | ПОТОМ… / НАМ / ТУДА | Реплика вора |
| 16 | 29,5–31,6 | Цепляют гараж краном | VOR1–3, эвакуатор | Двор соседа | Снизу, широкий | S | — | ГАРАЖ / ЦЕПЛЯЮТ… | «…тянут лебёдкой» |
| 17 | 31,6–32,9 | Гараж висит, мотор дымит | Эвакуатор | Улица | Общий, тряска | Z | Дым, тряска | ПОКА / МОТОР… | «…не задымился» |
| 18 | 32,9–34,8 | Воры в поту у бассейна | VOR1–3 | Настил, ночь | Со стороны воды, наезд | S | Пот | ВОРЫ / ВЗМОКЛИ… | «Воры взмокли…» |
| 19 | 34,8–36,3 | Прыжок, три всплеска | VOR1–3 | Бассейн | Сопровождение дугой | tilt | Брызги, тряска | ПРЯМО / В / БАБУШКИН / БАССЕЙН | «…прямо в бабушкин бассейн» |
| 20 | 36,3–38,5 | Плавают над бриллиантами, ворчат | VOR1–3 | Бассейн ночью | Облёт под углом | fly | Блики дна | ПЛАВАЮТ / ПРЯМО / ПО… | «…и ругают жару» |
| 21 | 38,5–41,7 | Уезжают с гаражом, сейфами, фонтаном | Все воры, эвакуатор | Улица сверху | Пролёт вверх и назад | S | — | И / УЕЗЖАЮТ… | Перечисление |
| 22 | 41,7–44,3 | Утро: сосед в халате на пустом газоне | SOSED_R | Пустой двор | Отъезд вверх-назад (reveal) | S | Тёплое утро | УТРОМ / СОСЕД… | «…в одном халате» |
| 23 | 44,3–46,8 | Бабушка сачком вылавливает шапку | BABA | Бассейн, утро | Через воду, лицом к ней | Z | Капли | А / БАБУШКА / ВЫЛАВЛИВАЕТ… | «…воровскую шапку» |
| 24 | 46,8–48,2 | Камера ныряет к дну: всё блестит | — | Дно | Нырок с зумом | fly | Подводный тон, bloom, звёзды | ПОД / НЕЙ / ВСЁ / БЛЕСТИТ | «Под ней всё блестит» |
| 25 | 48,2–54,1 | Финал: пролёт вверх, бабушка машет | BABA, SOSED_R | Оба участка | Подъём на 17 м | — | — | НАСТОЯЩИМ / СОКРОВИЩАМ… | Мораль |

### Промпты для AI Video Generator (EN)

Перед каждым промптом нужно добавить три вещи:
- общий **STYLE**;
- описания персонажей из Character Sheet;
- **Negative Prompt**.

1. **Aerial descent.** Drone-like flight from 22 m above a sunny suburban street, descending and pushing forward with ease-out onto a backyard: wooden deck around a turquoise mosaic pool, yellow house with porch, white picket fences, round low-poly trees, light blue haze on the horizon. A grandma (white round head, grey bun, round glasses, lilac polka-dot dress, stick limbs) stands at the pool edge holding a small purple tub. Warm late-morning sun, soft long shadows. Ends with a fast zoom-in with radial motion blur.
2. **Pour.** Medium shot from the deck, slow push-in with subtle handheld sway. The grandma tips the purple tub; dozens of small sparkling diamonds pour out and fall into the pool, each with a bright star glint. The water surface ripples. Ends with a fast downward tilt with vertical motion blur.
3. **Pool floor top-down.** Strict top-down camera above the pool, slowly rotating and descending. Light-blue mosaic tiles with white grout and moving caustic light patterns; many small diamonds lie among the tiles and are hard to tell apart from them, occasionally twinkling. Ends with a punch-in and a fast horizontal whip pan.
4. **Neighbour laughs.** Whip-pan arrival with horizontal motion blur. Slightly low medium shot over a 1 m picket fence: the rich neighbour (white head, slick dark hair, black sunglasses with gold bridge, orange Hawaiian shirt with green palm leaves, gold chain) laughs with his head thrown back, body shaking. A terracotta mansion with white columns is behind him. Subtle camera shake.
5. **Two yards.** Arc orbit at 5 m height revealing both yards separated by the fence: the grandma calm on her deck, the neighbour laughing and pointing at her. A tiered white fountain sparkles. Ends with a zoom-in transition.
6. **Shout close-up.** Close-up of the neighbour shouting, mouth wide open. Punch-in zoom on the first word. Gentle handheld motion. Mansion slightly out of focus behind.
7. **Fridge safe.** A dark-green fridge-sized steel safe pops up from the lawn with a squash-and-stretch bounce. The neighbour pats it proudly. Camera dollies back and up to reveal it. Small shake on landing.
8. **Car safe.** A car-sized dark-blue safe falls from the sky and slams onto the lawn. A ring of dust blows outward, the camera shakes. Wide low angle; the neighbour cheers with both arms up. Ends with a fast upward tilt (fly-out).
9. **Armoured garage.** Fly-up reveal of a steel garage covered in rivets, with a huge round chrome bank-vault door, thin red laser beams sweeping in front and bright star glints on the chrome. The camera rises and pulls back; the neighbour stands with open arms in front. Strong bloom.
10. **Cats at night.** Night, deep blue sky. Three cartoon cats (black, ginger, white) sit on the wooden fence with wide glowing yellow eyes, lit by a cold flickering glow from the vault garage. Slow push-in, subtle flicker of light.
11. **Floating grandma.** High three-quarter angle above the pool, slow orbit. The grandma floats on a pink inflatable ring, relaxed and smiling; diamonds twinkle under her on the pool floor. Ends with a fade to dark.
12. **Tow truck arrives.** Night street with warm street lamps. A yellow tow truck with an orange crane arm drives in from the left with headlights on. Side tracking shot with slight parallax. Ends with a whip pan.
13. **Three thieves.** Night. Three thieves stand on the truck's flatbed: white heads, black eye masks, knit beanies with pompoms (red, yellow, blue), matching striped shirts, stick limbs. They stare forward with suspicious eyes. Slow push-in. The last frame freezes (banner placement).
14. **Looking at the pool.** Over-the-shoulder shot from above: the three thieves look at a dark, quiet pool with faint sparkles. Ends with a whip pan.
15. **"Let's go there!"** The thieves face the glowing vault garage; the red-beanie thief points and shouts, the others' eyes go wide. Low-angle medium shot, strong bloom and glints.
16. **Hooking the garage.** Low wide shot: the crane hook is attached to the garage roof; the thieves cheer with arms up. The garage lifts slightly.
17. **Smoking engine.** Wide shot from behind the truck: the garage hangs swinging on the chain, the engine coughs dark smoke, the truck shudders. Camera shake. Ends with a zoom transition.
18. **Sweating thieves.** Shot from over the pool towards the deck: the three thieves wipe sweat, tongues out, drops of sweat on their heads. Slow push-in.
19. **Jump.** The thieves jump one after another into the pool in arcs; three big white splashes. The camera follows in an arc. Splash-timed camera shake.
20. **Grumbling in the water.** Night, three-quarter orbit: the thieves float in the pool, grumbling and fanning themselves, while diamonds twinkle on the floor right under them unnoticed.
21. **Driving away.** Aerial pull-up: the tow truck drives away along the street, carrying the vault garage, both safes and the fountain stacked on the flatbed; the thieves wave happily.
22. **Empty lawn.** Golden morning light, warm haze. The neighbour in a white terry bathrobe stands alone on an empty lawn in shock (round eyes, sweat). Camera pulls back and up to reveal the empty yard.
23. **Fishing out the beanie.** Shot across the pool facing the grandma: she lifts a pool net out of the water with a red pompom beanie in it, water dripping. Small handheld sway.
24. **Dive.** Camera dives from the deck into the water towards the floor; the image turns underwater blue; diamonds blaze with star glints. Strong bloom.
25. **Final ascent.** Final ascent from the pool up to a 17 m top view of both yards: the grandma waves from her pink ring, the neighbour stands sadly in an empty yard. Golden morning, soft haze.

---

## ЭТАП 7. Финальная проверка

| Критерий | Результат |
|---|---|
| Близость к референсу | Есть всё главное: белые головы с 2D-лицами, палочки-конечности, тканевые тела; пригород с бассейном, штакетником и терракотовым домом; насыщенный цвет и дымка; смазанные переходы каждые ~2 с; пролёты сверху; субтитры по слову. Отличие: рендер в реальном времени (three.js), поэтому нет трассированного глобального освещения и физического motion blur. Смаз сделан пост-эффектом на переходах. |
| Единство персонажей | Персонажи — одни и те же 3D-модели во всех кадрах, внешность не меняется. Утренняя смена одежды соседа (халат) — по сюжету. |
| Переходы | Повторяют манеру референса: смаз ухода плюс смаз прихода (whip, tilt/fly, zoom-through) ≈0,24 + 0,24 с, затемнение один раз (день → ночь) и стоп-кадр под баннер. Стандартных «шторок» нет. |
| Динамика камеры | Статичных планов нет: в каждом есть наезд, облёт, подъём, сопровождение или ручная тряска. План длится 1,3–3,3 с; финал — 5,9 с, это пролёт вверх. |
| Субтитры | Одно слово, белые заглавные, обводка 18 px, на 69% высоты. Видимость проверена на контактных листах. |
| Цельность | Один мир и одна сцена со сменой времени суток. Звук сквозной: песня, эффекты, озвучка. |
| Длительность и баннер | 54,1 + 5,9 = **60,0 с**. Баннер стоит на 26,41 с, на клиффхэнгере «Трое воров…». Под ним стоп-кадр, ролик и музыка на паузе, звук баннера включён. |
