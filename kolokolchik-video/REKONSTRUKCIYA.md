# «Колокольчик на могиле» — реконструкция видео по референсу

Документ собран по полному просмотру оригинала: кадры через каждые 0,5 с, крупные стоп-кадры персонажей, замеры цветов и распознанная речь.

Формат: 9:16, 576×1024, 30 к/с, 57,2 с. Сюжет: 0:00–0:53. Отрезок 0:53–0:57,2 — концевая заставка TikTok, её не воспроизводим.


## 1. Подробный анализ оригинального видео

**Сюжет (текст диктора, распознан из аудио):**

- 0:00 Мужчину похоронили заживо с колокольчиком на пальце.
- 0:02,7 Люди так боялись проснуться в гробу, что на могилах ставили маленький колокольчик, привязанный верёвкой к пальцу покойника.
- 0:08,7 Но когда его колокольчик зазвонил в два часа ночи, сосед решил, что это ветер.
- 0:12,4 Потом звон стал быстрее, и вся улица вышла на крыльцо.
- 0:15,5 «Иди проверь!» — «Нет, ты иди!»
- 0:17,0 Кто-то вытащил доктора из постели, а тот сказал: «Тело дёргается, он мёртв! Я сам подписал бумагу».
- 0:21,0 Но жены на крыльце не было. Она сидела в темноте с лопатой у двери, потому что знала этот звон. Три коротких и один длинный — их условный сигнал.
- 0:29,8 «Подождите, условный?» — «Да, он никогда не умирал».
- 0:32,9 Он задолжал половине города и подстроил свою смерть. Как только зазвонит колокольчик, она должна была взять лопату, откопать его и уехать с ним из города.
- 0:40,9 Но вместо этого она просто сидела всю ночь и слушала, как звон то быстрый, то медленный, то раз в несколько минут, пока на рассвете он не затих.
- 0:48,5 Ведь с ним в земле все долги были похоронены вместе с ним, и дом достался только ей.

**Главное о визуальном языке**
- **Персонажи.** Плоские 2D-фигурки с толстой тёмной обводкой. Голова — идеальный белый круг размером с плечи. Руки и ноги — одна тонкая чёрная линия. Лица только рисованные: веки, точки зрачков, штрихи бровей, линия рта. Узнаются по причёске, головному убору, одежде и цвету.
- **Окружение.** Рисованные «живописные» 2.5D-декорации с глубиной и перспективой, зернистой фактурой бумаги и кисти. Встречаются приёмы диорамы: разрез земли со слоями.
- **Палитра по актам.** Пролог — закат (розово-фиолетовое небо, жёлтая трава). Ночь — глубокий синий и холодный снег против тёплых жёлтых окон и фонарей. Комната жены — фиолетовый полумрак с лунными лучами. Флэшбэк — яркий дневной зелёный и голубой. Финал — пастельный розовый рассвет на снегу.
- **Свет.** Кинематографичный: мягкий bloom на источниках, лучи и блики, скользящие по кадру, лёгкая виньетка и зерно.
- **Камера.** Почти всегда медленные наезды и проезды. Ракурсы сверху в могилу, низкие ракурсы на колокольчик, фронтальная «схема» в разрезе.
- **Монтаж.** Склейка на каждую фразу, 0,5–4 с на план. Субтитры по одному слову по центру, жирные, разноцветные (голубой, жёлтый, зелёный, белый) с чёрной обводкой. Их накладывают на монтаже, в генерацию не включаем.
- **Звук.** Мужской голос диктора, тихая напряжённая музыка, звон колокольчика как лейтмотив, хруст снега, скрип кресла.
- **Тон.** Мрачноватая ирония и сюжетный поворот: «похороненный заживо» оказывается мошенником, а вдова молча его не спасает.


## 2. Полный список персонажей

| # | Персонаж | Код | Где появляется |
|---|---|---|---|
| 1 | С. Холт (похороненный) | `HOLT` | 0–4 с, 4–8,6 с, 32–41 с |
| 2 | Миссис Холт (жена) | `WIFE` | 24–30 с, 38–47 с, 49–53 с |
| 3 | Сосед в ночном колпаке | `NEIGH` | 4–8,6 с (в окне), 11,6–14 с |
| 4 | Усатый сосед в красном трико | `MUST` | 14,5–17 с, 18,6–21 с |
| 5 | Женщина с крыльца | `PORCH` | 14,5–18,6 с |
| 6 | Ребёнок на крыльце (фон) | `KID` | 14,5–17 с |
| 7 | Доктор (коронер А. Хейл) | `DOC` | 17–21 с |
| 8 | Мужчина в коричневой шляпе | `HAT` | 0–0,6 с |
| 9 | Сосед в жёлтом пальто (фон) | `YEL` | 18,6–21 с |
| 10 | Кредиторы (толпа) | `CRED` | 34–35 с |

## 3. Character Sheets

Общее для всех: плоская 2D-отрисовка с тёмной обводкой `#1A1418` толщиной около 3–4 px на 1080 px ширины. Голова — белый круг `#FFFFFF`. Конечности — одна чёрная линия. Кисти — маленькие кружки. Высота фигуры около 3 голов: голова 1, корпус 1, ноги 1. Корпус — вытянутый «столбик» или «груша» со скруглённым низом, на крупных планах корпус обрезан кадром.

### С. Холт (похороненный) — `HOLT`

- **Форма головы:** Идеальный белый круг; рыжие волосы густой чёлкой лежат на верхней левой части головы, как шапка.
- **Глаза:** Полуприкрытые, с толстой линией века и маленькими зрачками; часто подмигивает одним глазом или блаженно зажмуривается (дуги).
- **Брови:** Тонкие чёрные, изогнутые, хитрые.
- **Рот:** Широкая ухмылка с рядом белых зубов под пышными рыжими закрученными усами.
- **Кожа и лицо:** Белый, розовый румянец (#F2A3A3) в моменты самодовольства.
- **Головной убор / причёска:** Без шляпы. Отличительная черта — рыжая чёлка (#E0782E, тени #B5541C).
- **Одежда:** Чёрный похоронный костюм-тройка (#1F1923), белый воротник, узкий чёрный галстук; на пальце красно-белая витая верёвка.
- **Палитра HEX:** #FFFFFF, #1A1418, #E0782E, #B5541C, #D9692A, #1F1923, #F2A3A3, #D8333A, #F4EDE8
- **Пропорции:** Стандартные; корпус узкий, костюм прямой.
- **Эмоции:** Хитрое подмигивание, зубастый оскал, блаженство с закрытыми глазами, довольство с каплей пота (в земле).
- **Движения:** Пожимает руку, лежит со сложенными руками, сидит в гробу и звонит колокольчиком, держит рамку.

### Миссис Холт (жена) — `WIFE`

- **Форма головы:** Белый круг; сверху высокий круглый пучок.
- **Глаза:** Полуприкрытые, с толстым верхним веком — скучающий, всезнающий взгляд.
- **Брови:** Короткие прямые.
- **Рот:** Маленькая плоская линия → лёгкая ухмылка уголком.
- **Кожа и лицо:** Белый, без румянца.
- **Головной убор / причёска:** Без головного убора; тёмно-серо-фиолетовые волосы (#3E3446) с тонкими светлыми прядями, гладко зачёсаны в пучок.
- **Одежда:** Длинное викторианское платье с высоким воротником, рукава-фонарики, ряд мелких пуговиц: ночью сливово-бордовое (#5A2340, тени #3A1528), днём сиреневато-фиолетовое (#6E2C5E). Лопата: черенок #C89A4A, полотно #A9ADB8.
- **Палитра HEX:** #FFFFFF, #1A1418, #3E3446, #5A2340, #3A1528, #6E2C5E, #C89A4A, #A9ADB8
- **Пропорции:** Выше среднего: платье до земли, вытянутый силуэт.
- **Эмоции:** Невозмутимость, самодовольная полуулыбка; ни разу не пугается.
- **Движения:** Медленно качается в кресле, пьёт чай, копает, хлопает лопатой по снегу.

### Сосед в ночном колпаке — `NEIGH`

- **Форма головы:** Белый круг; седые вихры у висков.
- **Глаза:** Сонные полуприкрытые → открытые с маленькими зрачками.
- **Брови:** Тонкие, приподнятые.
- **Рот:** Маленький кружок «о».
- **Кожа и лицо:** Белый.
- **Головной убор / причёска:** Длинный мягкий ночной колпак в красно-кремовую полоску (#D2473A / #F2E6D8) с красным помпоном.
- **Одежда:** Кремовая ночная рубашка в тонкую голубую полоску (#F1E7DA / #7C8FC0); лоскутное одеяло: оранжевый, красный, зелёный, синий, фиолетовый.
- **Палитра HEX:** #FFFFFF, #1A1418, #D2473A, #F2E6D8, #F1E7DA, #7C8FC0
- **Пропорции:** Виден по пояс в кровати.
- **Эмоции:** Сонливость, удивление.
- **Движения:** Просыпается и приподнимается на локтях; выглядывает в окно.

### Усатый сосед в красном трико — `MUST`

- **Форма головы:** Белый круг; тёмные прилизанные волосы с пробором (#3A2A26).
- **Глаза:** Круглые, испуганные, маленькие зрачки.
- **Брови:** Приподняты «домиком».
- **Рот:** Скрыт густыми чёрными моржовыми усами.
- **Кожа и лицо:** Белый, голубая капля пота (#8FD0F5).
- **Головной убор / причёска:** Нет.
- **Одежда:** Красное трико-комбинезон (#D63A33, швы #9E2421) с рядом кремовых пуговиц.
- **Палитра HEX:** #FFFFFF, #1A1418, #3A2A26, #D63A33, #9E2421, #8FD0F5
- **Пропорции:** Корпус «бочонком», чуть полнее остальных.
- **Эмоции:** Страх, растерянность.
- **Движения:** Держит лопату, пятится, отнекивается жестами.

### Женщина с крыльца — `PORCH`

- **Форма головы:** Белый круг; каштановые волосы (#7A4A30) под тёмной вязаной шапочкой с кремовыми точками.
- **Глаза:** Прищуренные, сердитые.
- **Брови:** Наклонены к переносице.
- **Рот:** Открытый командный рот.
- **Кожа и лицо:** Белый.
- **Головной убор / причёска:** Тёмная вязаная шапочка (#3A2A2E) в кремовый горошек (#E8D9C0).
- **Одежда:** Бирюзовая вязаная шаль-кофта (#2F9C98), длинная кораллово-розовая юбка (#E07A68); красно-латунный фонарь (#B33A2A, свечение #FFCC7A).
- **Палитра HEX:** #FFFFFF, #1A1418, #7A4A30, #3A2A2E, #2F9C98, #E07A68, #B33A2A, #FFCC7A
- **Пропорции:** Ниже мужа, юбка до земли.
- **Эмоции:** Раздражение, напор.
- **Движения:** Толкает мужа, тащит сани с доктором.

### Ребёнок на крыльце (фон) — `KID`

- **Форма головы:** Маленький белый круг.
- **Глаза:** Точки.
- **Брови:** Прямые.
- **Рот:** Короткая линия.
- **Кожа и лицо:** Белый.
- **Головной убор / причёска:** Вязаная шапка в зелёно-кремовую полоску (#6A9A4A / #EFE6CC).
- **Одежда:** Голубая длинная ночная рубашка (#9EC3D8).
- **Палитра HEX:** #FFFFFF, #1A1418, #6A9A4A, #EFE6CC, #9EC3D8
- **Пропорции:** Примерно 2/3 роста взрослого.
- **Эмоции:** Встревоженный.
- **Движения:** Стоит в глубине кадра.

### Доктор (коронер А. Хейл) — `DOC`

- **Форма головы:** Белый круг, редкие седые волосы.
- **Глаза:** Закрытые (дуги) за маленькими круглыми проволочными очками (#C9A64A).
- **Брови:** Плоские.
- **Рот:** Маленький открытый рот — говорит.
- **Кожа и лицо:** Белый.
- **Головной убор / причёска:** Нет.
- **Одежда:** Сине-серая полосатая пижама (#8A92C8 / #D8DCF0) с пуговицами; свидетельство о смерти в деревянной рамке (бумага #F3E6C8, рамка #B58A55).
- **Палитра HEX:** #FFFFFF, #1A1418, #C9A64A, #8A92C8, #D8DCF0, #F3E6C8, #B58A55
- **Пропорции:** Сидит на снегу, ноги-палочки вытянуты.
- **Эмоции:** Сонная самоуверенность.
- **Движения:** Поднимает рамку, делает жест рукой.

### Мужчина в коричневой шляпе — `HAT`

- **Форма головы:** Белый круг, тёмные волосы у висков.
- **Глаза:** Скучающие полуприкрытые.
- **Брови:** Прямые.
- **Рот:** Короткая линия со спичкой в уголке.
- **Кожа и лицо:** Белый.
- **Головной убор / причёска:** Коричневая шляпа-котелок с широкими полями (#8A5A2A, лента #5A3A1A).
- **Одежда:** Сине-серый вязаный жилет в полоску (#5E7A9A / #3D5370) поверх тёмной рубашки.
- **Палитра HEX:** #FFFFFF, #1A1418, #8A5A2A, #5A3A1A, #5E7A9A, #3D5370
- **Пропорции:** Стандартные.
- **Эмоции:** Скука, заговорщицкое спокойствие.
- **Движения:** Пожимает руку Холту.

### Сосед в жёлтом пальто (фон) — `YEL`

- **Форма головы:** Белый круг, чёрные волосы с пробором.
- **Глаза:** Круглые встревоженные.
- **Брови:** Приподнятые.
- **Рот:** Короткая линия.
- **Кожа и лицо:** Белый.
- **Головной убор / причёска:** Нет.
- **Одежда:** Длинное горчично-жёлтое ночное пальто (#D9B23A); маленький фонарь.
- **Палитра HEX:** #FFFFFF, #1A1418, #D9B23A
- **Пропорции:** Стандартные.
- **Эмоции:** Тревога.
- **Движения:** Стоит на заднем плане.

### Кредиторы (толпа) — `CRED`

- **Форма головы:** Белые круги.
- **Глаза:** Точки и прищуры.
- **Брови:** Сердито наклонены.
- **Рот:** Недовольные линии.
- **Кожа и лицо:** Белый.
- **Головной убор / причёска:** Цилиндры, котелки, кепки, чепцы.
- **Одежда:** Пальто, фартуки, розовые и сиреневые платья, серые сюртуки; в руках бумаги.
- **Палитра HEX:** #FFFFFF, #1A1418, #2B2B30, #8A5A2A, #E8A0B8, #B9A6D8, #8A8A90
- **Пропорции:** Стандартные, разного роста.
- **Эмоции:** Нетерпение.
- **Движения:** Стоят в очереди, переминаются.


## 4. Промпты для референсов персонажей

### С. Холт (похороненный)
```
Character reference sheet, 2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Front view, 3/4 view, side view and back view on a plain light grey background, plus 6 expression heads. S. HOLT (the 'buried' man, trickster): flat 2D cartoon man; big perfectly round pure-white head (#FFFFFF) with thick dark outline; swept ginger-orange hair (#E0782E, darker strands #B5541C) combed in a thick fringe over the top-left of the head like a cap; mischievous half-closed eyes (thick black lids, small pupils), one eye often winking; thin black arched brows; big curled ginger handlebar mustache (#D9692A) with a sly wide grin showing a row of white teeth; small pink blush on the cheeks when smug (#F2A3A3); black three-piece funeral suit (#1F1923) with narrow lapels, white shirt collar and thin black tie; very thin black stick arms and legs, tiny round hands; a red-and-white twisted string (#D8333A / #F4EDE8) tied around one finger. Same proportions in every view, flat colors only, thick dark outline, no gradients on the character, no realistic anatomy, no nose, no ears.
```

### Миссис Холт (жена)
```
Character reference sheet, 2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Front view, 3/4 view, side view and back view on a plain light grey background, plus 6 expression heads. MRS. HOLT (the widow): flat 2D cartoon woman; big round white head with thick dark outline; dark grey-violet hair (#3E3446) parted and pulled back with fine light stripes into a high round bun on top; calm half-lidded eyes with thick upper lids (bored, knowing, smug), straight short brows, tiny flat mouth that turns into a slight smirk; long high-collared Victorian dress, deep plum-maroon (#5A2340, shadows #3A1528, in daylight #6E2C5E) with a vertical row of small buttons and puffed sleeves; holds a long wooden-handled shovel (handle #C89A4A, steel blade #A9ADB8); very thin black stick arms. Same proportions in every view, flat colors only, thick dark outline, no gradients on the character, no realistic anatomy, no nose, no ears.
```

### Сосед в ночном колпаке
```
Character reference sheet, 2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Front view, 3/4 view, side view and back view on a plain light grey background, plus 6 expression heads. THE NEIGHBOR (old man in nightcap): flat 2D cartoon man; big round white head; long floppy nightcap with red and cream horizontal stripes (#D2473A / #F2E6D8) ending in a small red pompom; grey hair tufts at the temples; sleepy eyes (half-closed lids, small pupils), small 'o' mouth when surprised; cream nightshirt with thin blue vertical stripes (#F1E7DA / #7C8FC0); lies under a patchwork quilt of orange, red, green, blue and purple squares; very thin black stick arms. Same proportions in every view, flat colors only, thick dark outline, no gradients on the character, no realistic anatomy, no nose, no ears.
```

### Усатый сосед в красном трико
```
Character reference sheet, 2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Front view, 3/4 view, side view and back view on a plain light grey background, plus 6 expression heads. THE MUSTACHED NEIGHBOR (man in long-johns): flat 2D cartoon man; big round white head, slicked dark-brown hair with a side part (#3A2A26); wide round worried eyes with small pupils, raised brows, a light-blue sweat drop (#8FD0F5) on the head; thick black walrus mustache; red one-piece union suit / long-johns (#D63A33, seams #9E2421) with a row of small cream buttons down the front; holds a shovel; very thin black stick limbs. Same proportions in every view, flat colors only, thick dark outline, no gradients on the character, no realistic anatomy, no nose, no ears.
```

### Женщина с крыльца
```
Character reference sheet, 2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Front view, 3/4 view, side view and back view on a plain light grey background, plus 6 expression heads. THE PORCH WOMAN (neighbor's wife): flat 2D cartoon woman; big round white head; brown hair (#7A4A30) under a dark knitted cap with cream dots (#3A2A2E / #E8D9C0); annoyed frowning face with slanted brows and an open bossy mouth; teal knitted shawl/top (#2F9C98) over a coral-pink long skirt (#E07A68); holds a glowing red-brass oil lantern (#B33A2A, glow #FFCC7A); very thin black stick arms. Same proportions in every view, flat colors only, thick dark outline, no gradients on the character, no realistic anatomy, no nose, no ears.
```

### Ребёнок на крыльце (фон)
```
Character reference sheet, 2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Front view, 3/4 view, side view and back view on a plain light grey background, plus 6 expression heads. THE CHILD (background on the porch): small flat 2D cartoon child; round white head; green-and-cream striped knitted cap (#6A9A4A / #EFE6CC); light blue long nightdress (#9EC3D8); worried neutral face; very thin black stick limbs. Same proportions in every view, flat colors only, thick dark outline, no gradients on the character, no realistic anatomy, no nose, no ears.
```

### Доктор (коронер А. Хейл)
```
Character reference sheet, 2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Front view, 3/4 view, side view and back view on a plain light grey background, plus 6 expression heads. THE DOCTOR / CORONER (A. Hale, M.D.): flat 2D cartoon man; big round white head, thin grey hair; small round wire spectacles (#C9A64A rims); sleepy closed eyes, flat brows, small open mouth while talking; blue-grey striped pajamas (#8A92C8 / #D8DCF0) with small buttons; sits on the snow; holds up a framed 'CERTIFICATE OF DEATH' (cream paper #F3E6C8, wooden frame #B58A55) reading 'S. HOLT, Oct. 21, 1894'; very thin black stick limbs. Same proportions in every view, flat colors only, thick dark outline, no gradients on the character, no realistic anatomy, no nose, no ears.
```

### Мужчина в коричневой шляпе
```
Character reference sheet, 2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Front view, 3/4 view, side view and back view on a plain light grey background, plus 6 expression heads. THE MAN IN THE BROWN HAT (Holt's accomplice at the grave): flat 2D cartoon man; big round white head; dark hair at the temples; round brown wide-brim derby hat (#8A5A2A, band #5A3A1A); bored half-closed eyes; a lit matchstick/cigarette in the corner of the mouth; blue-grey striped knitted vest (#5E7A9A / #3D5370) over a dark shirt; very thin black stick limbs. Same proportions in every view, flat colors only, thick dark outline, no gradients on the character, no realistic anatomy, no nose, no ears.
```

### Сосед в жёлтом пальто (фон)
```
Character reference sheet, 2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Front view, 3/4 view, side view and back view on a plain light grey background, plus 6 expression heads. THE NEIGHBOR IN THE YELLOW COAT (background, doctor scene): flat 2D cartoon man; round white head, black hair with a side part; worried round eyes; long mustard-yellow nightcoat (#D9B23A); holds a small lantern; very thin black stick limbs. Same proportions in every view, flat colors only, thick dark outline, no gradients on the character, no realistic anatomy, no nose, no ears.
```

### Кредиторы (толпа)
```
Character reference sheet, 2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Front view, 3/4 view, side view and back view on a plain light grey background, plus 6 expression heads. THE CREDITORS (crowd): a long queue of 15-20 flat 2D cartoon townspeople with big round white heads and thin black stick limbs, each a simple variation: black top hats, brown bowlers, flat caps, bonnets, white aprons, pink and lilac dresses, grey coats; impatient annoyed faces with slanted brows; they hold papers (IOUs) in their hands. Same proportions in every view, flat colors only, thick dark outline, no gradients on the character, no realistic anatomy, no nose, no ears.
```


## 5. Style Guide

- **Техника персонажей:** плоская 2D-отрисовка, похожая на рисованную вручную: однородная заливка, обводка тёмная `#1A1418` одинаковой толщины. Допустима очень мягкая тень-полутон на одежде. Объёмного 3D-шейдинга нет.
- **Техника окружения:** рисованные живописные декорации 2.5D с глубиной: фактура бумаги и кисти, мягкие градиенты неба, тонкие тёмные контуры у предметов, зерно.
- **Палитры по актам:**
  - Закат: `#A07AF4` → `#FDB7BD`, трава `#C8A23A`.
  - Ночь: `#05165E` → `#1C3A9A`, снег `#5A7AE0`/`#D8E4FF`, окна `#FFCC7A`.
  - Комната жены: `#54346F`, лунный свет `#BFD0FF`.
  - День: небо `#5AA8F0`, трава `#4FB83A`, почва `#8A4412`, дом `#7A3E8A`.
  - Рассвет: `#DF94D6` → `#F6C9A8`, снег `#F2D8D0`.
- **Свет:** выраженный источник в каждом кадре (закатное солнце, свеча, фонарь, луна). Bloom на источниках, лучи и полосы света скользят по кадру (особенно на крупных планах жены). Лёгкая виньетка.
- **Камера:** объектив 28–35 мм на общих, 50 мм на средних и крупных. Почти всегда медленный наезд или проезд. Ракурс сверху в могилу, низкий на колокольчик, фронтальная «схема» для разреза земли.
- **Ритм:** смена плана каждые 0,5–4 с, в такт фразам.
- **Эффекты:** падающий снег, капля пота, облачка снега с крыши, разлетающиеся комья земли, частицы пыли в лунном луче.
- **Субтитры (на монтаже):** одно слово по центру, жирный шрифт с толстой чёрной обводкой, цвета чередуются: `#3FE6FF`, `#FFE14A`, `#5BFF4A`, `#FFFFFF`.


## 6. Environment Guide

Описания даны на английском, чтобы их можно было вставлять в промпты без изменений.

- **Закатная ферма (пролог).** 1890s farmstead at sunset: autumn-yellow grass field (#C8A23A, shadows #7D5A1A), low weathered wooden fence, small sage-green wooden house with a steep gable roof (#7FA89A), wooden well, pink-violet gradient sky (#A07AF4 at top to #FDB7BD at horizon), dark blue forest line on the horizon
- **Колокольный столбик на могиле.** grave bell post: a tall square wooden post (#8A5A3A, darker grain #5A3626) with a small shingled roof (#7A4E3A), a horizontal arm holding a polished brass bell (#D9A53A, highlights #F7D57A, shadows #8C5A18), a red-and-white twisted string running from the bell down into the ground, a small wooden name plaque 'S. HOLT 1849 - 1894'
- **Разрез земли (диорама).** cut-away cross-section of the cemetery ground like a diorama: thin green grass layer on top, dark brown topsoil with a pink worm, bright orange clay layer with pebbles (#D9702A), grey-blue bedrock with cracks at the bottom (#5A6A9A); a narrow brass pipe runs from the bell post down to a plain pine coffin (#E8C88A) buried below; above the ground a row of identical bell posts with small roofs against a violet-pink dusk sky; behind, a dark teal house window frame
- **Снежная ночь у могилы.** snowy small-town night: deep navy-blue sky (#05165E to #1C3A9A) with falling snowflakes, blue-white snow ground (#5A7AE0 shadows, #D8E4FF highlights), white picket fence, light-blue clapboard houses (#4C93D6) with white trim and warmly lit windows (#FFCC7A), small grey gravestones
- **Главная улица ночью.** snow-covered main street of a 19th-century western town at night: two rows of clapboard houses in blue, yellow, green and red with porches and warm lit windows, snowy pine trees and hills behind, a church at the end of the street, wheel tracks in the snow
- **Мансарда соседа.** cozy attic bedroom at night: slanted wooden plank ceiling (#3A2228), plank walls, small framed portrait on the wall, old wooden bed with a patchwork quilt, wooden nightstand with a lit candle in a brass holder and a glass of water, a bowler hat on the bedpost, warm candlelight against deep shadows
- **Крыльцо соседей.** wooden front porch at night: teal-green clapboard wall (#2E7A7A), white posts and railing, wooden floorboards (#8A5A3A), a hanging wall lantern, snowy street with houses and falling snow visible behind the railing
- **Дом Холтов снаружи.** the Holt house at night: a two-story dark violet clapboard house (#3A2E6A) with white trim, a bay window with a small roof, dark unlit windows, a notice pinned to the front door, wooden steps covered in snow, falling snow
- **Гостиная ночью (жена).** dark night interior of the Holt house: violet floral wallpaper (#54346F with small pink roses), tall window with lace curtains and snowy night outside, wooden door with a small window, coat rack with a black coat and hat, an oval rag rug with concentric colored rings, a small round side table with a teapot and cups, a wooden rocking chair, cold blue moonlight beams with dust and a warm faint glow
- **Гостиная днём (флэшбэк).** daytime parlor of the Holt house: pale mint wallpaper with tiny pattern, window with grey drapes showing a green garden, wooden floor, a big round multicolored braided rag rug (rainbow rings), a wall calendar, a wooden coffin on two sawhorses
- **Сад и огород днём.** bright sunny day: vivid green lawn, a wooden raised vegetable bed with rows of cabbages and brown soil (#8A4412), a winding stone path, white picket fence, a lilac-purple two-story clapboard house (#7A3E8A) with a white porch and a wooden 'WEST' signpost, tall sunflowers, pine trees, fluffy white clouds on a blue sky (#5AA8F0)
- **Рассвет на кладбище.** snowy cemetery at dawn: pastel pink-violet sky (#DF94D6 to #F6C9A8), rolling snowy hills with tiny pines, a long wooden fence, the sage-green house with a snowy roof, the bell post with the brass bell, a fresh snow-covered grave mound (#F2D8D0 with pink-lilac shadows)

## 7. Полная раскадровка с таймкодами

### Сцена 01

- **Таймкод:** 00:00.0–00:00.6
- **Что происходит:** Закатная ферма. Холт в чёрном костюме и мужчина в коричневой шляпе стоят у края свежевырытой могилы и пожимают руки, как заговорщики.
- **Персонажи:** Холт, мужчина в коричневой шляпе
- **Положение:** Холт слева от центра, мужчина в шляпе справа; на переднем плане слева угол разрытой земли.
- **Лица:** Холт ехидно ухмыляется, глаза полуприкрыты; у мужчины в шляпе скучающий прищур, во рту спичка.
- **Движения тела:** Рукопожатие, лёгкое покачивание.
- **Камера:** Быстрый наезд вперёд.
- **Крупность:** Общий.
- **Направление:** Камера чуть ниже уровня глаз, смотрит прямо.
- **Свет:** Закат: розово-фиолетовое небо, тёплый контровой свет.
- **Фон:** Ферма, зелёный дом, колодец, деревянный забор.
- **Детали:** Крестик-указатель из досок у могилы.

### Сцена 02

- **Таймкод:** 00:00.6–00:02.0
- **Что происходит:** Вид сверху вниз в открытую могилу: Холт лежит в гробу с сиреневой обивкой, ухмыляется и подмигивает. От пальца вверх уходит красно-белая верёвка.
- **Персонажи:** Холт
- **Положение:** Гроб по диагонали, крышка прислонена слева; Холт по центру.
- **Лица:** Подмигивание, зубастая ухмылка, румянец.
- **Движения тела:** Лежит неподвижно, руки сложены на груди.
- **Камера:** Медленный отъезд вверх.
- **Крупность:** Средний.
- **Направление:** Сверху вниз под углом 60°.
- **Свет:** Тёплый закатный свет сверху, мягкие тени от стен могилы.
- **Фон:** Оранжевые стены могилы с камушками.
- **Детали:** Сиреневая стёганая обивка (#B9A6D8), сосновый гроб.

### Сцена 03

- **Таймкод:** 00:02.0–00:04.0
- **Что происходит:** Крупно колокольный столбик на могиле: латунный колокольчик на кронштейне под крышей, верёвка уходит в землю. Табличка «S. HOLT 1849–1894».
- **Персонажи:** —
- **Положение:** Столбик слева, колокольчик правее центра.
- **Лица:** —
- **Движения тела:** —
- **Камера:** Медленный наезд и лёгкий подъём.
- **Крупность:** Крупный.
- **Направление:** Низкий ракурс, чуть снизу.
- **Свет:** Закат, тёплые блики на латуни.
- **Фон:** Жёлтая трава, кусок фиолетового неба.
- **Детали:** Табличка, красно-белая верёвка, гравий.

### Сцена 04

- **Таймкод:** 00:04.0–00:08.6
- **Что происходит:** Разрез земли: ряд колокольных столбиков на поверхности, под землёй — гроб с Холтом, к пальцу идёт верёвка через трубку. В окне дома на заднем плане выглядывает сосед в полосатом колпаке.
- **Персонажи:** Холт (под землёй), сосед (в окне)
- **Положение:** Столбик по центру; гроб внизу кадра; окно с соседом в верхней части кадра.
- **Лица:** Холт спокойно лежит; сосед в окне таращит глаза.
- **Движения тела:** Холт неподвижен; верёвка натянута, колокольчик слегка покачивается.
- **Камера:** Медленный проезд вниз от колокольчика к гробу.
- **Крупность:** Средний → крупный.
- **Направление:** Фронтально, как схема-диорама.
- **Свет:** Сумерки, ровный мягкий свет.
- **Фон:** Ряд столбиков, сиреневое небо.
- **Детали:** Розовый червяк в почве, камушки, трещины в скальном слое.

### Сцена 05

- **Таймкод:** 00:08.6–00:11.6
- **Что происходит:** Ночь, снег. Колокольчик на могиле Холта раскачивается и звенит. Голубые дома, забор, надгробие.
- **Персонажи:** —
- **Положение:** Столбик слева, колокольчик в центре; дом справа.
- **Лица:** —
- **Движения тела:** Колокольчик раскачивается, от столбика слетает снег.
- **Камера:** Наезд на колокольчик, лёгкая тряска на ударах.
- **Крупность:** Средний.
- **Направление:** Низкий ракурс.
- **Свет:** Ночная синева, лунный свет, тёплые окна.
- **Фон:** Снежная ночь, голубой дом.
- **Детали:** Табличка «S. HOLT 1849–1894», надгробие, указатель.

### Сцена 06

- **Таймкод:** 00:11.6–00:14.0
- **Что происходит:** Мансарда. Сосед в полосатом колпаке лежит в кровати под лоскутным одеялом; от звона открывает глаза и приподнимается.
- **Персонажи:** Сосед
- **Положение:** В кровати справа от центра; свеча на тумбочке слева.
- **Лица:** Сонные глаза → открытые, ротик «о».
- **Движения тела:** Приподнимается на локтях.
- **Камера:** Статика, затем лёгкий наезд.
- **Крупность:** Средний.
- **Направление:** Чуть выше уровня глаз.
- **Свет:** Тёплый свет свечи, глубокие тени.
- **Фон:** Деревянная мансарда.
- **Детали:** Котелок на спинке кровати, портрет на стене, стакан воды.

### Сцена 07

- **Таймкод:** 00:14.0–00:14.5
- **Что происходит:** Улица ночью: снег, ряды домов, на крыльцах загораются огни.
- **Персонажи:** —
- **Положение:** Улица уходит к центру кадра.
- **Лица:** —
- **Движения тела:** —
- **Камера:** Медленный наезд вдоль улицы.
- **Крупность:** Общий.
- **Направление:** Уровень глаз, центральная перспектива.
- **Свет:** Ночь, тёплые окна.
- **Фон:** Заснеженная улица.
- **Детали:** Следы колёс, падающий снег.

### Сцена 08

- **Таймкод:** 00:14.5–00:17.0
- **Что происходит:** Крыльцо: усатый сосед в красном трико потеет, рядом жена в бирюзовой кофте с фонарём, сзади ребёнок. Перебранка «Иди проверь! — Нет, ты иди!», оба держат лопату.
- **Персонажи:** Усатый сосед, женщина с крыльца, ребёнок
- **Положение:** Мужчина слева, женщина справа, ребёнок в глубине по центру; лопата между ними.
- **Лица:** Мужчина испуган, капля пота; женщина хмурится, рот открыт.
- **Движения тела:** Тычут друг в друга, передают лопату, женщина толкает мужа локтем.
- **Камера:** Два плана: средний на двоих, затем ближе на мужа.
- **Крупность:** Средний.
- **Направление:** Чуть снизу.
- **Свет:** Тёплый фонарь снизу и холодная ночь сзади.
- **Фон:** Крыльцо, снежная улица.
- **Детали:** Красный фонарь со свечой, настенный фонарь.

### Сцена 09

- **Таймкод:** 00:17.0–00:18.6
- **Что происходит:** Улица: женщина в бирюзовой кофте тащит за собой по снегу доктора на санях, как мешок.
- **Персонажи:** Женщина с крыльца, доктор
- **Положение:** Женщина слева, сани справа сзади.
- **Лица:** Женщина решительна, брови сдвинуты.
- **Движения тела:** Тянет верёвку, наклоняется вперёд.
- **Камера:** Боковой проезд вслед.
- **Крупность:** Общий.
- **Направление:** Сбоку, на уровне глаз.
- **Свет:** Ночь, тёплые окна, голубой снег.
- **Фон:** Улица с домами и крыльцами.
- **Детали:** Следы саней на снегу, на заднем плане сосед в жёлтом.

### Сцена 10

- **Таймкод:** 00:18.6–00:21.0
- **Что происходит:** Доктор в пижаме сидит на снегу среди фонарей и поднимает рамку «Certificate of Death — S. HOLT». Сзади сосед в жёлтом и усатый в красном.
- **Персонажи:** Доктор, сосед в жёлтом, усатый сосед
- **Положение:** Доктор по центру на переднем плане, соседи по бокам сзади.
- **Лица:** Доктор с закрытыми глазами, говорит уверенно; соседи растеряны.
- **Движения тела:** Поднимает рамку свидетельства, разводит рукой.
- **Камера:** Медленный наезд на доктора.
- **Крупность:** Средний.
- **Направление:** Чуть сверху.
- **Свет:** Фонари на снегу дают тёплые круги.
- **Фон:** Фасад дома с освещёнными окнами.
- **Детали:** Свидетельство: «CERTIFICATE OF DEATH / S. HOLT / Oct. 21, 1894», купюра «20» под рамкой.

### Сцена 11

- **Таймкод:** 00:21.0–00:23.6
- **Что происходит:** Дом жены снаружи ночью: окна тёмные, наезд на дверь.
- **Персонажи:** —
- **Положение:** Дом по центру.
- **Лица:** —
- **Движения тела:** —
- **Камера:** Медленный наезд на дверь.
- **Крупность:** Общий → средний.
- **Направление:** Фронтально.
- **Свет:** Ночь без огня в окнах.
- **Фон:** Снежный двор.
- **Детали:** Записка на двери, ступени в снегу.

### Сцена 12

- **Таймкод:** 00:23.6–00:26.0
- **Что происходит:** Внутри темно: у двери прислонена лопата, сквозь окно падает лунный луч.
- **Персонажи:** —
- **Положение:** Дверь по центру, лопата у двери.
- **Лица:** —
- **Движения тела:** —
- **Камера:** Проезд через комнату к двери.
- **Крупность:** Средний.
- **Направление:** Чуть сверху.
- **Свет:** Холодный лунный луч, глубокие тени.
- **Фон:** Тёмная гостиная.
- **Детали:** Вешалка с чёрным пальто, коврик, колокольчик на стене.

### Сцена 13

- **Таймкод:** 00:26.0–00:29.6
- **Что происходит:** Жена сидит в кресле-качалке в темноте, крупно: спокойное лицо с ухмылкой, по кадру скользят лучи света.
- **Персонажи:** Жена
- **Положение:** Лицо в центре кадра, чуть снизу.
- **Лица:** Полуприкрытые глаза, лёгкая самодовольная ухмылка.
- **Движения тела:** Медленно покачивается в кресле.
- **Камера:** Наезд до крупного плана.
- **Крупность:** Крупный.
- **Направление:** Чуть снизу.
- **Свет:** Лунные полосы поперёк лица, тёплый блик от чашки.
- **Фон:** Окно с кружевной шторой, обои.
- **Детали:** Чайник и чашки на столике.

### Сцена 14

- **Таймкод:** 00:29.6–00:32.0
- **Что происходит:** Стена: маленький колокольчик на гвоздике с полосатой верёвкой и бумажка с кодом «• • • —». Рядом на косяке столбики точек.
- **Персонажи:** —
- **Положение:** Колокольчик и записка по центру.
- **Лица:** —
- **Движения тела:** —
- **Камера:** Медленный наезд на записку.
- **Крупность:** Крупный.
- **Направление:** Фронтально.
- **Свет:** Холодный лунный свет с бликом из окна.
- **Фон:** Обои с розочками, дверной косяк.
- **Детали:** Записка «• • • —» с сердечком.

### Сцена 15

- **Таймкод:** 00:32.0–00:34.0
- **Что происходит:** День, флэшбэк: Холт сидит в гробу на козлах посреди гостиной и скалится, звеня колокольчиком.
- **Персонажи:** Холт
- **Положение:** Гроб по центру, Холт сидит.
- **Лица:** Довольная зубастая ухмылка.
- **Движения тела:** Сидит, звонит колокольчиком в руке.
- **Камера:** Статика с лёгким наездом.
- **Крупность:** Средний.
- **Направление:** Чуть сверху.
- **Свет:** Дневной мягкий свет из окна.
- **Фон:** Гостиная днём.
- **Детали:** Радужный круглый коврик.

### Сцена 16

- **Таймкод:** 00:34.0–00:35.0
- **Что происходит:** Длинная очередь кредиторов тянется по дорожке к дому Холта.
- **Персонажи:** Кредиторы
- **Положение:** Очередь по диагонали от заднего плана к переднему справа.
- **Лица:** Недовольные лица.
- **Движения тела:** Нетерпеливо переминаются.
- **Камера:** Боковой проезд вдоль очереди.
- **Крупность:** Общий.
- **Направление:** Сверху под углом.
- **Свет:** Яркий день.
- **Фон:** Сад, дома, сосны, подсолнухи.
- **Детали:** Бумажки-расписки в руках.

### Сцена 17

- **Таймкод:** 00:35.0–00:36.0
- **Что происходит:** Крупно Холт с закрытыми глазами и румянцем держит в рамке свидетельство о своей смерти, подписанное доктором; внизу торчит купюра.
- **Персонажи:** Холт
- **Положение:** Холт на весь кадр, рамка по центру.
- **Лица:** Блаженно закрытые глаза, ухмылка, румянец.
- **Движения тела:** Держит рамку.
- **Камера:** Статика.
- **Крупность:** Крупный.
- **Направление:** Фронтально, снизу.
- **Свет:** Мягкий дневной свет.
- **Фон:** Нейтральный фон.
- **Детали:** Свидетельство: «CERTIFICATE OF DEATH / S. Holt / Oct. 21, 1894 / A. Hale, M.D. Coroner», печать.

### Сцена 18

- **Таймкод:** 00:36.0–00:38.0
- **Что происходит:** Огород: Холт закопан в грядку, торчит только голова, хитро улыбается. Из земли тянется красно-белая верёвка.
- **Персонажи:** Холт
- **Положение:** Голова в центре нижней половины.
- **Лица:** Прищур, ухмылка.
- **Движения тела:** Неподвижен.
- **Камера:** Наезд сверху.
- **Крупность:** Крупный.
- **Направление:** Сверху под углом 45°.
- **Свет:** Яркое солнце.
- **Фон:** Грядка с капустой.
- **Детали:** Комья земли, верёвка.

### Сцена 19

- **Таймкод:** 00:38.0–00:41.0
- **Что происходит:** Жена в сиреневом платье стоит у грядки с лопатой и откапывает Холта; потом лопата остаётся воткнутой в пустую грядку.
- **Персонажи:** Жена, Холт
- **Положение:** Жена слева, грядка по диагонали вправо; Холт в земле.
- **Лица:** Жена невозмутима; Холт довольный, с каплей пота.
- **Движения тела:** Копает, отбрасывает землю.
- **Камера:** Медленный проезд вдоль грядки.
- **Крупность:** Средний.
- **Направление:** Чуть сверху.
- **Свет:** Солнечный день.
- **Фон:** Сиреневый дом, указатель «WEST», забор.
- **Детали:** Лопата воткнута в землю в конце.

### Сцена 20

- **Таймкод:** 00:41.0–00:44.0
- **Что происходит:** Снова ночь: комната, у двери лопата, жена не двигается.
- **Персонажи:** Жена
- **Положение:** Жена в кресле на среднем плане, дверь слева.
- **Лица:** Спокойная.
- **Движения тела:** Неподвижна.
- **Камера:** Медленный отъезд.
- **Крупность:** Общий.
- **Направление:** Чуть сверху.
- **Свет:** Лунный свет.
- **Фон:** Тёмная гостиная.
- **Детали:** Колокольчик на стене.

### Сцена 21

- **Таймкод:** 00:44.0–00:47.0
- **Что происходит:** Жена в кресле-качалке пьёт чай и слушает звон: то быстрый, то медленный.
- **Персонажи:** Жена
- **Положение:** Кресло по центру, столик слева.
- **Лица:** Полуприкрытые глаза, лёгкая ухмылка.
- **Движения тела:** Медленно качается, подносит чашку.
- **Камера:** Медленный наезд.
- **Крупность:** Средний.
- **Направление:** Фронтально.
- **Свет:** Холодный лунный свет от окна сзади.
- **Фон:** Окно со шторой и снегом.
- **Детали:** Чайник, чашка.

### Сцена 22

- **Таймкод:** 00:47.0–00:49.0
- **Что происходит:** Рассвет: колокольчик на столбике замолк, на нём снег.
- **Персонажи:** —
- **Положение:** Столбик слева, колокольчик в центре.
- **Лица:** —
- **Движения тела:** Колокольчик неподвижен.
- **Камера:** Статика.
- **Крупность:** Крупный.
- **Направление:** Низкий ракурс.
- **Свет:** Розовый рассвет.
- **Фон:** Снежное кладбище.
- **Детали:** Табличка с датами.

### Сцена 23

- **Таймкод:** 00:49.0–00:53.0
- **Что происходит:** Жена стоит у заснеженного холмика могилы, похлопывает лопатой по снегу и спокойно ухмыляется.
- **Персонажи:** Жена
- **Положение:** Жена справа, холмик слева, столбик сзади.
- **Лица:** Самодовольная полуулыбка.
- **Движения тела:** Хлопает лопатой по холмику.
- **Камера:** Статика, затем медленный наезд.
- **Крупность:** Средний.
- **Направление:** На уровне глаз.
- **Свет:** Розово-золотой рассвет.
- **Фон:** Снежное кладбище, дом, забор.
- **Детали:** Холмик из снега.


## 8. Английские промпты для каждой сцены

Каждый промпт самостоятельный: стиль и полное описание каждого персонажа в кадре повторяются целиком.

### Сцена 01 (00:00.0–00:00.6)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Wide shot, quick push-in. At the edge of a freshly dug grave in 1890s farmstead at sunset: autumn-yellow grass field (#C8A23A, shadows #7D5A1A), low weathered wooden fence, small sage-green wooden house with a steep gable roof (#7FA89A), wooden well, pink-violet gradient sky (#A07AF4 at top to #FDB7BD at horizon), dark blue forest line on the horizon, Holt (left of center) shakes hands with the man in the brown hat (right) like conspirators; Holt grins slyly, the hat man looks bored with a match in his mouth. A dug-up earth pile in the left foreground, a small wooden grave marker. Character: S. HOLT (the 'buried' man, trickster): flat 2D cartoon man; big perfectly round pure-white head (#FFFFFF) with thick dark outline; swept ginger-orange hair (#E0782E, darker strands #B5541C) combed in a thick fringe over the top-left of the head like a cap; mischievous half-closed eyes (thick black lids, small pupils), one eye often winking; thin black arched brows; big curled ginger handlebar mustache (#D9692A) with a sly wide grin showing a row of white teeth; small pink blush on the cheeks when smug (#F2A3A3); black three-piece funeral suit (#1F1923) with narrow lapels, white shirt collar and thin black tie; very thin black stick arms and legs, tiny round hands; a red-and-white twisted string (#D8333A / #F4EDE8) tied around one finger. Character: THE MAN IN THE BROWN HAT (Holt's accomplice at the grave): flat 2D cartoon man; big round white head; dark hair at the temples; round brown wide-brim derby hat (#8A5A2A, band #5A3A1A); bored half-closed eyes; a lit matchstick/cigarette in the corner of the mouth; blue-grey striped knitted vest (#5E7A9A / #3D5370) over a dark shirt; very thin black stick limbs. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 02 (00:00.6–00:02.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Top-down 60-degree shot looking into an open grave with orange clay walls dotted with pebbles. Holt lies in an open pine coffin (#E8C88A) lined with quilted lilac satin (#B9A6D8), hands folded on his chest, winking and grinning with blush on the cheeks; the coffin lid leans against the grave wall on the left; a red-and-white twisted string goes from his finger straight up out of the frame. Warm sunset light from above, slow pull-up. Character: S. HOLT (the 'buried' man, trickster): flat 2D cartoon man; big perfectly round pure-white head (#FFFFFF) with thick dark outline; swept ginger-orange hair (#E0782E, darker strands #B5541C) combed in a thick fringe over the top-left of the head like a cap; mischievous half-closed eyes (thick black lids, small pupils), one eye often winking; thin black arched brows; big curled ginger handlebar mustache (#D9692A) with a sly wide grin showing a row of white teeth; small pink blush on the cheeks when smug (#F2A3A3); black three-piece funeral suit (#1F1923) with narrow lapels, white shirt collar and thin black tie; very thin black stick arms and legs, tiny round hands; a red-and-white twisted string (#D8333A / #F4EDE8) tied around one finger. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 03 (00:02.0–00:04.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Low-angle close-up of grave bell post: a tall square wooden post (#8A5A3A, darker grain #5A3626) with a small shingled roof (#7A4E3A), a horizontal arm holding a polished brass bell (#D9A53A, highlights #F7D57A, shadows #8C5A18), a red-and-white twisted string running from the bell down into the ground, a small wooden name plaque 'S. HOLT 1849 - 1894' standing in autumn-yellow grass at sunset; the brass bell gleams with warm highlights; the red-and-white string runs down into the ground; slow push-in with a slight rise. Pink-violet sky in the top right corner.  Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 04 (00:04.0–00:08.6)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Frontal diorama shot of cut-away cross-section of the cemetery ground like a diorama: thin green grass layer on top, dark brown topsoil with a pink worm, bright orange clay layer with pebbles (#D9702A), grey-blue bedrock with cracks at the bottom (#5A6A9A); a narrow brass pipe runs from the bell post down to a plain pine coffin (#E8C88A) buried below; above the ground a row of identical bell posts with small roofs against a violet-pink dusk sky; behind, a dark teal house window frame; Holt lies peacefully inside the buried coffin with the red-and-white string tied to his finger, running up through the brass pipe to the bell above; a big window frame in the background shows the neighbor in the striped nightcap peeking in with wide eyes. Slow vertical tilt down from the bell to the coffin. Character: S. HOLT (the 'buried' man, trickster): flat 2D cartoon man; big perfectly round pure-white head (#FFFFFF) with thick dark outline; swept ginger-orange hair (#E0782E, darker strands #B5541C) combed in a thick fringe over the top-left of the head like a cap; mischievous half-closed eyes (thick black lids, small pupils), one eye often winking; thin black arched brows; big curled ginger handlebar mustache (#D9692A) with a sly wide grin showing a row of white teeth; small pink blush on the cheeks when smug (#F2A3A3); black three-piece funeral suit (#1F1923) with narrow lapels, white shirt collar and thin black tie; very thin black stick arms and legs, tiny round hands; a red-and-white twisted string (#D8333A / #F4EDE8) tied around one finger. Character: THE NEIGHBOR (old man in nightcap): flat 2D cartoon man; big round white head; long floppy nightcap with red and cream horizontal stripes (#D2473A / #F2E6D8) ending in a small red pompom; grey hair tufts at the temples; sleepy eyes (half-closed lids, small pupils), small 'o' mouth when surprised; cream nightshirt with thin blue vertical stripes (#F1E7DA / #7C8FC0); lies under a patchwork quilt of orange, red, green, blue and purple squares; very thin black stick arms. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 05 (00:08.6–00:11.6)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Night, low-angle medium shot: grave bell post: a tall square wooden post (#8A5A3A, darker grain #5A3626) with a small shingled roof (#7A4E3A), a horizontal arm holding a polished brass bell (#D9A53A, highlights #F7D57A, shadows #8C5A18), a red-and-white twisted string running from the bell down into the ground, a small wooden name plaque 'S. HOLT 1849 - 1894' covered with snow on its roof stands in snowy small-town night: deep navy-blue sky (#05165E to #1C3A9A) with falling snowflakes, blue-white snow ground (#5A7AE0 shadows, #D8E4FF highlights), white picket fence, light-blue clapboard houses (#4C93D6) with white trim and warmly lit windows (#FFCC7A), small grey gravestones; the brass bell swings and rings, snow puffs fall off the roof, a small 'S. HOLT 1849 - 1894' plaque on the post; push-in on the bell with tiny camera shakes on each ring.  Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 06 (00:11.6–00:14.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Medium shot in cozy attic bedroom at night: slanted wooden plank ceiling (#3A2228), plank walls, small framed portrait on the wall, old wooden bed with a patchwork quilt, wooden nightstand with a lit candle in a brass holder and a glass of water, a bowler hat on the bedpost, warm candlelight against deep shadows: the neighbor in the long red-cream striped nightcap lies in bed under a patchwork quilt, eyes slowly opening from sleep to alert, small 'o' mouth; he props himself up on his elbows; a candle flickers on the nightstand on the left. Static camera then a gentle push-in. Character: THE NEIGHBOR (old man in nightcap): flat 2D cartoon man; big round white head; long floppy nightcap with red and cream horizontal stripes (#D2473A / #F2E6D8) ending in a small red pompom; grey hair tufts at the temples; sleepy eyes (half-closed lids, small pupils), small 'o' mouth when surprised; cream nightshirt with thin blue vertical stripes (#F1E7DA / #7C8FC0); lies under a patchwork quilt of orange, red, green, blue and purple squares; very thin black stick arms. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 07 (00:14.0–00:14.5)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Wide establishing shot with one-point perspective down snow-covered main street of a 19th-century western town at night: two rows of clapboard houses in blue, yellow, green and red with porches and warm lit windows, snowy pine trees and hills behind, a church at the end of the street, wheel tracks in the snow; porches light up one by one, snow falls; slow push-in along the street.  Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 08 (00:14.5–00:17.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Medium two-shot on wooden front porch at night: teal-green clapboard wall (#2E7A7A), white posts and railing, wooden floorboards (#8A5A3A), a hanging wall lantern, snowy street with houses and falling snow visible behind the railing: the mustached neighbor in red long-johns (left) sweats nervously holding a shovel; the porch woman in a teal shawl and coral skirt (right) frowns and pushes the shovel toward him, holding a glowing red lantern; the child in a striped cap stands behind them in the middle. They argue: 'You go! No, YOU go!'. Second beat: closer on the husband, sweat drop flying. Character: THE MUSTACHED NEIGHBOR (man in long-johns): flat 2D cartoon man; big round white head, slicked dark-brown hair with a side part (#3A2A26); wide round worried eyes with small pupils, raised brows, a light-blue sweat drop (#8FD0F5) on the head; thick black walrus mustache; red one-piece union suit / long-johns (#D63A33, seams #9E2421) with a row of small cream buttons down the front; holds a shovel; very thin black stick limbs. Character: THE PORCH WOMAN (neighbor's wife): flat 2D cartoon woman; big round white head; brown hair (#7A4A30) under a dark knitted cap with cream dots (#3A2A2E / #E8D9C0); annoyed frowning face with slanted brows and an open bossy mouth; teal knitted shawl/top (#2F9C98) over a coral-pink long skirt (#E07A68); holds a glowing red-brass oil lantern (#B33A2A, glow #FFCC7A); very thin black stick arms. Character: THE CHILD (background on the porch): small flat 2D cartoon child; round white head; green-and-cream striped knitted cap (#6A9A4A / #EFE6CC); light blue long nightdress (#9EC3D8); worried neutral face; very thin black stick limbs. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 09 (00:17.0–00:18.6)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Wide side tracking shot on snow-covered main street of a 19th-century western town at night: two rows of clapboard houses in blue, yellow, green and red with porches and warm lit windows, snowy pine trees and hills behind, a church at the end of the street, wheel tracks in the snow: the porch woman in the teal shawl and coral skirt drags a wooden sled through the snow with a rope; on the sled lies the sleepy doctor in striped pajamas, like a sack. Snow trail behind them, warm porch lights. Character: THE PORCH WOMAN (neighbor's wife): flat 2D cartoon woman; big round white head; brown hair (#7A4A30) under a dark knitted cap with cream dots (#3A2A2E / #E8D9C0); annoyed frowning face with slanted brows and an open bossy mouth; teal knitted shawl/top (#2F9C98) over a coral-pink long skirt (#E07A68); holds a glowing red-brass oil lantern (#B33A2A, glow #FFCC7A); very thin black stick arms. Character: THE DOCTOR / CORONER (A. Hale, M.D.): flat 2D cartoon man; big round white head, thin grey hair; small round wire spectacles (#C9A64A rims); sleepy closed eyes, flat brows, small open mouth while talking; blue-grey striped pajamas (#8A92C8 / #D8DCF0) with small buttons; sits on the snow; holds up a framed 'CERTIFICATE OF DEATH' (cream paper #F3E6C8, wooden frame #B58A55) reading 'S. HOLT, Oct. 21, 1894'; very thin black stick limbs. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 10 (00:18.6–00:21.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Medium shot at night: the doctor in blue-grey striped pajamas and round wire spectacles sits on the snow in front of a lit house, eyes closed, calmly raising a framed CERTIFICATE OF DEATH reading 'S. HOLT, Oct. 21, 1894'; small paper lanterns glow on the snow around him; behind him the neighbor in a mustard nightcoat (left) and the mustached neighbor in red long-johns (right) look worried. Slow push-in. Character: THE DOCTOR / CORONER (A. Hale, M.D.): flat 2D cartoon man; big round white head, thin grey hair; small round wire spectacles (#C9A64A rims); sleepy closed eyes, flat brows, small open mouth while talking; blue-grey striped pajamas (#8A92C8 / #D8DCF0) with small buttons; sits on the snow; holds up a framed 'CERTIFICATE OF DEATH' (cream paper #F3E6C8, wooden frame #B58A55) reading 'S. HOLT, Oct. 21, 1894'; very thin black stick limbs. Character: THE NEIGHBOR IN THE YELLOW COAT (background, doctor scene): flat 2D cartoon man; round white head, black hair with a side part; worried round eyes; long mustard-yellow nightcoat (#D9B23A); holds a small lantern; very thin black stick limbs. Character: THE MUSTACHED NEIGHBOR (man in long-johns): flat 2D cartoon man; big round white head, slicked dark-brown hair with a side part (#3A2A26); wide round worried eyes with small pupils, raised brows, a light-blue sweat drop (#8FD0F5) on the head; thick black walrus mustache; red one-piece union suit / long-johns (#D63A33, seams #9E2421) with a row of small cream buttons down the front; holds a shovel; very thin black stick limbs. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 11 (00:21.0–00:23.6)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Frontal establishing shot of the Holt house at night: a two-story dark violet clapboard house (#3A2E6A) with white trim, a bay window with a small roof, dark unlit windows, a notice pinned to the front door, wooden steps covered in snow, falling snow; all windows are dark; slow push-in toward the front door with a pinned notice; snow falling.  Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 12 (00:23.6–00:26.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Medium shot inside dark night interior of the Holt house: violet floral wallpaper (#54346F with small pink roses), tall window with lace curtains and snowy night outside, wooden door with a small window, coat rack with a black coat and hat, an oval rag rug with concentric colored rings, a small round side table with a teapot and cups, a wooden rocking chair, cold blue moonlight beams with dust and a warm faint glow: a long shovel leans against the closed front door; a cold moonlight beam crosses the room; slow dolly toward the door.  Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 13 (00:26.0–00:29.6)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Close-up in dark night interior of the Holt house: violet floral wallpaper (#54346F with small pink roses), tall window with lace curtains and snowy night outside, wooden door with a small window, coat rack with a black coat and hat, an oval rag rug with concentric colored rings, a small round side table with a teapot and cups, a wooden rocking chair, cold blue moonlight beams with dust and a warm faint glow: Mrs. Holt sits in a wooden rocking chair, calm half-lidded eyes and a faint smug smirk; soft diagonal moonlight streaks and bloom pass across her face; she rocks slowly; teapot and cups on a small table behind. Slow push-in. Character: MRS. HOLT (the widow): flat 2D cartoon woman; big round white head with thick dark outline; dark grey-violet hair (#3E3446) parted and pulled back with fine light stripes into a high round bun on top; calm half-lidded eyes with thick upper lids (bored, knowing, smug), straight short brows, tiny flat mouth that turns into a slight smirk; long high-collared Victorian dress, deep plum-maroon (#5A2340, shadows #3A1528, in daylight #6E2C5E) with a vertical row of small buttons and puffed sleeves; holds a long wooden-handled shovel (handle #C89A4A, steel blade #A9ADB8); very thin black stick arms. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 14 (00:29.6–00:32.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Frontal close-up of a wall in dark night interior of the Holt house: violet floral wallpaper (#54346F with small pink roses), tall window with lace curtains and snowy night outside, wooden door with a small window, coat rack with a black coat and hat, an oval rag rug with concentric colored rings, a small round side table with a teapot and cups, a wooden rocking chair, cold blue moonlight beams with dust and a warm faint glow: a small iron bell hangs on a nail with a red-and-white string, below it a paper note with the code '• • • —' and a tiny heart; dark door frame on the right marked with columns of white tally dots; moonlight glare from the window on the left. Slow push-in on the note.  Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 15 (00:32.0–00:34.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Daytime flashback, medium shot in daytime parlor of the Holt house: pale mint wallpaper with tiny pattern, window with grey drapes showing a green garden, wooden floor, a big round multicolored braided rag rug (rainbow rings), a wall calendar, a wooden coffin on two sawhorses: Holt sits upright inside a wooden coffin on two sawhorses, grinning with all his teeth and ringing a small brass hand bell; bright soft daylight from the window. Gentle push-in. Character: S. HOLT (the 'buried' man, trickster): flat 2D cartoon man; big perfectly round pure-white head (#FFFFFF) with thick dark outline; swept ginger-orange hair (#E0782E, darker strands #B5541C) combed in a thick fringe over the top-left of the head like a cap; mischievous half-closed eyes (thick black lids, small pupils), one eye often winking; thin black arched brows; big curled ginger handlebar mustache (#D9692A) with a sly wide grin showing a row of white teeth; small pink blush on the cheeks when smug (#F2A3A3); black three-piece funeral suit (#1F1923) with narrow lapels, white shirt collar and thin black tie; very thin black stick arms and legs, tiny round hands; a red-and-white twisted string (#D8333A / #F4EDE8) tied around one finger. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 16 (00:34.0–00:35.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. High-angle wide shot in bright sunny day: vivid green lawn, a wooden raised vegetable bed with rows of cabbages and brown soil (#8A4412), a winding stone path, white picket fence, a lilac-purple two-story clapboard house (#7A3E8A) with a white porch and a wooden 'WEST' signpost, tall sunflowers, pine trees, fluffy white clouds on a blue sky (#5AA8F0): a long queue of creditors winds along the stone path from the far background to the right foreground, holding papers, impatient; tracking shot along the queue. Character: THE CREDITORS (crowd): a long queue of 15-20 flat 2D cartoon townspeople with big round white heads and thin black stick limbs, each a simple variation: black top hats, brown bowlers, flat caps, bonnets, white aprons, pink and lilac dresses, grey coats; impatient annoyed faces with slanted brows; they hold papers (IOUs) in their hands. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 17 (00:35.0–00:36.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Low frontal close-up: Holt with eyes blissfully closed, blush and a sly grin holds a wooden framed CERTIFICATE OF DEATH 'S. Holt, Oct. 21, 1894, signed A. Hale, M.D. Coroner' with a red seal; a banknote peeks out from under the frame. Soft daylight, static camera. Character: S. HOLT (the 'buried' man, trickster): flat 2D cartoon man; big perfectly round pure-white head (#FFFFFF) with thick dark outline; swept ginger-orange hair (#E0782E, darker strands #B5541C) combed in a thick fringe over the top-left of the head like a cap; mischievous half-closed eyes (thick black lids, small pupils), one eye often winking; thin black arched brows; big curled ginger handlebar mustache (#D9692A) with a sly wide grin showing a row of white teeth; small pink blush on the cheeks when smug (#F2A3A3); black three-piece funeral suit (#1F1923) with narrow lapels, white shirt collar and thin black tie; very thin black stick arms and legs, tiny round hands; a red-and-white twisted string (#D8333A / #F4EDE8) tied around one finger. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 18 (00:36.0–00:38.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. High-angle 45-degree close-up: in a brown vegetable bed with cabbages from bright sunny day: vivid green lawn, a wooden raised vegetable bed with rows of cabbages and brown soil (#8A4412), a winding stone path, white picket fence, a lilac-purple two-story clapboard house (#7A3E8A) with a white porch and a wooden 'WEST' signpost, tall sunflowers, pine trees, fluffy white clouds on a blue sky (#5AA8F0), only Holt's round head with ginger hair sticks out of the soil, squinting with a sly grin; the red-and-white string sticks out of the soil in the foreground. Bright sun, push-in. Character: S. HOLT (the 'buried' man, trickster): flat 2D cartoon man; big perfectly round pure-white head (#FFFFFF) with thick dark outline; swept ginger-orange hair (#E0782E, darker strands #B5541C) combed in a thick fringe over the top-left of the head like a cap; mischievous half-closed eyes (thick black lids, small pupils), one eye often winking; thin black arched brows; big curled ginger handlebar mustache (#D9692A) with a sly wide grin showing a row of white teeth; small pink blush on the cheeks when smug (#F2A3A3); black three-piece funeral suit (#1F1923) with narrow lapels, white shirt collar and thin black tie; very thin black stick arms and legs, tiny round hands; a red-and-white twisted string (#D8333A / #F4EDE8) tied around one finger. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 19 (00:38.0–00:41.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Medium shot in bright sunny day: vivid green lawn, a wooden raised vegetable bed with rows of cabbages and brown soil (#8A4412), a winding stone path, white picket fence, a lilac-purple two-story clapboard house (#7A3E8A) with a white porch and a wooden 'WEST' signpost, tall sunflowers, pine trees, fluffy white clouds on a blue sky (#5AA8F0): Mrs. Holt in her long plum dress stands at the left of the raised vegetable bed and digs with the long shovel; Holt's head pokes out of the soil, happy; dirt clods fly. Second beat: the shovel stands stuck in the now empty bed, the 'WEST' signpost behind. Slow lateral tracking. Character: MRS. HOLT (the widow): flat 2D cartoon woman; big round white head with thick dark outline; dark grey-violet hair (#3E3446) parted and pulled back with fine light stripes into a high round bun on top; calm half-lidded eyes with thick upper lids (bored, knowing, smug), straight short brows, tiny flat mouth that turns into a slight smirk; long high-collared Victorian dress, deep plum-maroon (#5A2340, shadows #3A1528, in daylight #6E2C5E) with a vertical row of small buttons and puffed sleeves; holds a long wooden-handled shovel (handle #C89A4A, steel blade #A9ADB8); very thin black stick arms. Character: S. HOLT (the 'buried' man, trickster): flat 2D cartoon man; big perfectly round pure-white head (#FFFFFF) with thick dark outline; swept ginger-orange hair (#E0782E, darker strands #B5541C) combed in a thick fringe over the top-left of the head like a cap; mischievous half-closed eyes (thick black lids, small pupils), one eye often winking; thin black arched brows; big curled ginger handlebar mustache (#D9692A) with a sly wide grin showing a row of white teeth; small pink blush on the cheeks when smug (#F2A3A3); black three-piece funeral suit (#1F1923) with narrow lapels, white shirt collar and thin black tie; very thin black stick arms and legs, tiny round hands; a red-and-white twisted string (#D8333A / #F4EDE8) tied around one finger. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 20 (00:41.0–00:44.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Wide night shot of dark night interior of the Holt house: violet floral wallpaper (#54346F with small pink roses), tall window with lace curtains and snowy night outside, wooden door with a small window, coat rack with a black coat and hat, an oval rag rug with concentric colored rings, a small round side table with a teapot and cups, a wooden rocking chair, cold blue moonlight beams with dust and a warm faint glow: the shovel still leans by the door; Mrs. Holt sits motionless in the rocking chair in the shadows; slow pull-back. Character: MRS. HOLT (the widow): flat 2D cartoon woman; big round white head with thick dark outline; dark grey-violet hair (#3E3446) parted and pulled back with fine light stripes into a high round bun on top; calm half-lidded eyes with thick upper lids (bored, knowing, smug), straight short brows, tiny flat mouth that turns into a slight smirk; long high-collared Victorian dress, deep plum-maroon (#5A2340, shadows #3A1528, in daylight #6E2C5E) with a vertical row of small buttons and puffed sleeves; holds a long wooden-handled shovel (handle #C89A4A, steel blade #A9ADB8); very thin black stick arms. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 21 (00:44.0–00:47.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Medium shot in dark night interior of the Holt house: violet floral wallpaper (#54346F with small pink roses), tall window with lace curtains and snowy night outside, wooden door with a small window, coat rack with a black coat and hat, an oval rag rug with concentric colored rings, a small round side table with a teapot and cups, a wooden rocking chair, cold blue moonlight beams with dust and a warm faint glow: Mrs. Holt sits in the wooden rocking chair beside a small round table with a teapot, sipping tea, eyes half-lidded, listening calmly; the snowy window glows blue behind her. She rocks slowly. Slow push-in. Character: MRS. HOLT (the widow): flat 2D cartoon woman; big round white head with thick dark outline; dark grey-violet hair (#3E3446) parted and pulled back with fine light stripes into a high round bun on top; calm half-lidded eyes with thick upper lids (bored, knowing, smug), straight short brows, tiny flat mouth that turns into a slight smirk; long high-collared Victorian dress, deep plum-maroon (#5A2340, shadows #3A1528, in daylight #6E2C5E) with a vertical row of small buttons and puffed sleeves; holds a long wooden-handled shovel (handle #C89A4A, steel blade #A9ADB8); very thin black stick arms. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 22 (00:47.0–00:49.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Low-angle close-up of the snow-covered grave bell post: a tall square wooden post (#8A5A3A, darker grain #5A3626) with a small shingled roof (#7A4E3A), a horizontal arm holding a polished brass bell (#D9A53A, highlights #F7D57A, shadows #8C5A18), a red-and-white twisted string running from the bell down into the ground, a small wooden name plaque 'S. HOLT 1849 - 1894' at dawn; the bell hangs perfectly still; pink-violet morning sky; static camera.  Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```

### Сцена 23 (00:49.0–00:53.0)
```
2D hand-drawn cartoon animation in a stylized storybook look: flat-colored cartoon characters with big perfectly round white heads, minimal drawn faces and very thin black stick limbs, all outlined with thick uniform dark outlines (#1A1418); characters are set into painterly, softly textured 2.5D environments with real perspective depth, visible brush/paper grain, gentle grain noise and slight vignette; rich saturated colors, cinematic lighting (warm golden lamps against deep blue night, or pink-violet sunset), soft bloom on light sources, subtle light streaks, vertical 9:16 frame, 1890s American small-town setting. Medium shot at snowy cemetery at dawn: pastel pink-violet sky (#DF94D6 to #F6C9A8), rolling snowy hills with tiny pines, a long wooden fence, the sage-green house with a snowy roof, the bell post with the brass bell, a fresh snow-covered grave mound (#F2D8D0 with pink-lilac shadows): Mrs. Holt in her long plum dress stands to the right of the snow-covered grave mound, calmly patting the mound with the back of her shovel, smug half-lidded smile; the bell post stands behind her. Static camera, then a slow push-in. Character: MRS. HOLT (the widow): flat 2D cartoon woman; big round white head with thick dark outline; dark grey-violet hair (#3E3446) parted and pulled back with fine light stripes into a high round bun on top; calm half-lidded eyes with thick upper lids (bored, knowing, smug), straight short brows, tiny flat mouth that turns into a slight smirk; long high-collared Victorian dress, deep plum-maroon (#5A2340, shadows #3A1528, in daylight #6E2C5E) with a vertical row of small buttons and puffed sleeves; holds a long wooden-handled shovel (handle #C89A4A, steel blade #A9ADB8); very thin black stick arms. Smooth animation, consistent character design, no text overlays, no subtitles, no logos, no watermark.
```


## 9. Negative Prompts

```
realistic humans, photorealistic faces, skin texture, noses, ears, fingers, detailed hands, thick limbs, muscular bodies, 3D-rendered characters, plastic toy look, clay look, anime style, chibi, missing outline, inconsistent outfits, changing hairstyle, wrong hair color, wrong dress color, extra characters, extra limbs, deformed heads, oval heads, colored skin, horror gore, corpses, blood, skeletons, crosses, religious symbols, flags, text artifacts, random letters, subtitles, captions, watermark, TikTok logo, logos, UI, blurry, low resolution, flicker, jitter, morphing, style shift, modern clothing, cars, electric lights, desaturated colors
```


## 10. Как сгенерировать видео без потери визуальной идентичности

1. **Сначала референсы.** Сгенерируйте по промптам из раздела 4 листы для всех 10 персонажей. Выберите по одному удачному варианту и дальше подавайте его во все генерации как image reference или character reference. Особенно важны рыжая чёлка и усы Холта и пучок и платье жены: на них держится узнаваемость.
2. **Стартовый кадр для каждой сцены.** Сначала генерируйте ключевой кадр (image) по промпту сцены с референсами персонажей, проверьте его, затем анимируйте через image-to-video. Тот же промпт плюс одно действие.
3. **Одна сцена — одно действие.** Сцены 08 и 19 содержат по два бита: генерируйте их двумя клипами.
4. **Повторяйте описание персонажа целиком в каждом промпте** (они уже вставлены в раздел 8) и добавляйте negative prompt из раздела 9.
5. **Фоны отдельно.** Сцены без персонажей (03, 05, 07, 11, 12, 14, 22) генерируются как чистые фоны и потом служат референсами локаций для сцен с персонажами. Колокольный столбик (03, 05, 22) должен быть одной и той же моделью: сначала сделайте его референс.
6. **Палитра по актам.** Для каждого акта держите одинаковые HEX неба, снега и света; цветокоррекцию сверяйте со Style Guide.
7. **Тексты в кадре** («S. HOLT», «CERTIFICATE OF DEATH», «WEST», «• • • —») генераторы искажают. Надёжнее оставить пустые таблички и наложить надписи на монтаже.
8. **Монтаж.** Длительности по таймкодам раскадровки; переходы — прямые склейки и лёгкие наезды. Субтитры по одному слову. Звон колокольчика: в сцене 05 ритм «три коротких, один длинный», в 21 он то быстрый, то медленный, в 22 тишина. Концевую заставку TikTok не воспроизводите. Итоговая длительность около 53 с, при желании до 62 с с удержанием финального кадра.
9. **Качество.** Генерируйте в 1080×1920; апскейл и интерполяцию до 30 к/с делайте отдельно. Зерно и виньетку добавляйте на монтаже одинаково на все сцены, чтобы склейки не прыгали.
10. **Проверка постоянства.** Перед сборкой положите рядом стоп-кадры одного персонажа из всех сцен и сверьте причёску, цвет одежды, форму головы и толщину линий. Несовпадающие сцены перегенерируйте.


## 11. Улучшения качества без изменения идентичности

- Разрешение 1080×1920 вместо 576×1024 оригинала, чистые линии обводки без артефактов сжатия.
- Плавная анимация с 24–30 к/с: покачивание колокольчика, кресла и снега с инерцией.
- Чуть больше глубины резкости: лёгкое размытие дальнего плана на крупных планах.
- Единый грейдинг по актам, мягкий bloom на всех источниках света.
- Звон колокольчика — реальный записанный латунный колокольчик, синхронный с качанием.


## 12. Consistency Rules

- Один персонаж — один неизменный дизайн во всех сценах. Меняется только оттенок платья жены: ночью оно бордово-сливовое, днём сиреневое. Это свет, а не другое платье.
- Цвета одежды строго по HEX из Character Sheets.
- Голова всегда идеальный белый круг, у всех одинакового стиля.
- Пропорции: голова около 1/3 роста, конечности — одна тонкая чёрная линия одинаковой толщины у всех.
- Причёски и головные уборы не меняются и не исчезают: чёлка и усы Холта, пучок жены, полосатый колпак соседа, очки доктора, шляпа мужчины у могилы.
- Лица только рисованные: веки, зрачки, штрихи бровей, линия рта. Без носов и ушей. Румянец только у Холта.
- Красно-белая верёвка и латунный колокольчик одинаковы во всех сценах.
- Никаких новых персонажей, кроме перечисленных в разделе 2.
- Никаких крестов, религиозных символов и флагов. Могила обозначается столбиком с колокольчиком и табличкой.
- Стиль не меняется: персонажи всегда плоские 2D, окружение всегда рисованное 2.5D.

