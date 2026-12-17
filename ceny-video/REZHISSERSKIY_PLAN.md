# «Я получил 1 000 000 рублей, но каждые 10 секунд всё становится в 10 раз дороже!»

Режиссёрский план · 65 секунд · 9:16 · стилизованное 3D · русская озвучка
Герой — **Миша** из прошлых роликов: платиновый кок, горчичный жилет, лиловое худи, чёрные джоггеры, белые кроссовки. Очков нет.

---

## 0. Проверка логики: что исправлено в исходном брифе

| Проблема в брифе | Почему не сходится | Решение |
|---|---|---|
| Первое подорожание в сцене 3 (15 с), но правило «каждые 10 секунд» | Если таймер стартует с первого кадра, скачки идут на 10, 20, 30 с ролика, а не на 15 | **Игровой таймер 60 с стартует на 5-й секунде ролика**, сразу после хука. Скачки цен — на **15, 25, 35, 45, 55 с** ролика. Все сцены брифа ложатся точно |
| Хук: «100 ₽ → 1 000 ₽» и таймер «60» до старта | Таймер ещё не идёт | Хук — **тизер правил**: табло демонстрирует, как будет работать скачок, затем «ВРЕМЯ ПОШЛО!» и таймер 60 |
| Машина стоит 1 000 000 ₽ перед скачком на ~45 с, шоколадка — 1 000 000 ₽ перед скачком на 55 с | Значит, на старте машина стоила **1 000 ₽**, а шоколадка — 100 ₽ | Делаем это шуткой: у машины ценник **«СУПЕРАКЦИЯ: 1 000 ₽»**, он мелькает на заднем плане в сцене 2, но Миша его не замечает. Внимательный зритель увидит его при пересмотре. Это выгодно для удержания |
| Сцена 2 показывает баланс 1 000 000 ₽, хотя он набирает тележку | Деньги списываются только на кассе | В тележке есть **экран «В ТЕЛЕЖКЕ: …»**. Цены растут и у товаров в тележке. Главный механизм напряжения: **сумма в тележке растёт сама, пока он бежит** |
| Приставку надо успеть купить на миллион | При обычной цене 50 000 ₽ к 25-й секунде она стоила бы 5 000 000 | Стартовая цена приставки **5 000 ₽** («распродажа»): в окне 25–35 с это 500 000 ₽ — по карману. На 35 с становится 5 000 000, «НЕТ! ТОЛЬКО НЕ ЭТО!» |
| «Стоит с пустым кошельком» | Он ничего не купил, значит, деньги на месте | Финал: **кошелёк полный, но на эти деньги нельзя купить ничего**. Финальная карточка: «Миллион — есть. Купить — нечего» |
| Цена машины тоже растёт каждые 10 с | — | Да, у всех товаров растёт одинаково (таблица ниже). Ни одной покупки не происходит, каждая попытка срывается на скачке |
| В брифе фразу хука говорит диктор от первого лица | Звучит странно | Хук говорит **Миша**, финал — диктор |

---

## 1. Механика и цены (без единой ошибки)

Игровое время **g** = время ролика − 5. Множитель цен = 10^⌊g/10⌋.

| Время ролика | 5–15 | 15–25 | 25–35 | 35–45 | 45–55 | 55–65 | 65 |
|---|---|---|---|---|---|---|---|
| Игровое время | 0–10 | 10–20 | 20–30 | 30–40 | 40–50 | 50–60 | 60 |
| Множитель | ×1 | ×10 | ×100 | ×1 000 | ×10 000 | ×100 000 | ×1 000 000 |
| Шоколадка (старт 100 ₽) | 100 ₽ | 1 000 ₽ | 10 000 ₽ | 100 000 ₽ | **1 000 000 ₽** | **10 000 000 ₽** | 100 000 000 ₽ |
| Спорткар (акция 1 000 ₽) | 1 000 ₽ | 10 000 ₽ | 100 000 ₽ | **1 000 000 ₽** | **10 000 000 ₽** | — | — |
| Приставка (распродажа 5 000 ₽) | 5 000 ₽ | 50 000 ₽ | **500 000 ₽** | **5 000 000 ₽** | — | — | — |

**Тележка в сцене 2** (всё по стартовой цене):

| Товар | Цена |
|---|---|
| Кофе в зёрнах | 300 ₽ |
| Пицца | 350 ₽ |
| Чипсы | 150 ₽ |
| Электрочайник | 3 000 ₽ |
| Наушники | 5 000 ₽ |
| Умная колонка | 6 000 ₽ |
| **Итого** | **14 800 ₽** |

На 15 с сумма → **148 000 ₽** (ещё по карману, но шок). На 25 с → **1 480 000 ₽**: больше бюджета, тележка не по карману, он вываливает всё.

Баланс весь ролик **1 000 000 ₽**: оплата ни разу не проходит.

---

## 2. Озвучка (текст для генерации голоса)

Голоса: **Миша** — тот же, что в прошлых роликах (Vladik). **Диктор** — Nikolay. **Голос магазина** — женский, «вокзальный», с эхом. **Кассир** — спокойная женщина.

| Время | Кто | Текст |
|---|---|---|
| 0.3 | Миша | Мне дали миллион рублей, но каждые десять секунд всё здесь становится в десять раз дороже! |
| 4.6 | Магазин | Время пошло! |
| 8.5 | Миша | [laughs] Да я тут весь магазин скуплю! |
| 16.0 | Миша | [shouting] ПОДОЖДИТЕ! Я ЖЕ ТОЛЬКО ЧТО СМОТРЕЛ! |
| 25.8 | Миша | Миллион четыреста?! Всё, выкладываю! |
| 29.0 | Магазин | До следующего подорожания — десять секунд! |
| 31.5 | Миша | Приставка! Пятьсот тысяч! Успеваю! |
| 35.4 | Миша | [screaming] НЕТ! ТОЛЬКО НЕ ЭТО! |
| 38.5 | Миша | Спорткар… ровно миллион… ЭТО МОЙ ШАНС! |
| 42.0 | Магазин | Три… Два… Один… |
| 46.6 | Миша | [quietly] …Ну конечно. |
| 50.2 | Кассир | Миллион рублей. |
| 51.6 | Миша | [nervous] Я, кажется… немного не рассчитал… |
| 57.0 | Диктор | Он пришёл с миллионом рублей… [pause] и даже шоколадку не смог купить! |
| 62.4 | Диктор | А ты бы успел? |

≈ 520 символов, укладывается в один заход генерации.

---

## 3. Раскадровка по секундам (32 плана)

Таймер в правом верхнем углу (красное табло 60 → 0) появляется в 5.0 и идёт без остановок. Баланс «1 000 000 ₽» — тёмная плашка с золотой рамкой сверху по центру. Экран тележки — на ручке тележки.

### СЦЕНА 1 · ХУК (0–5)
| # | Время | План / камера | Что в кадре | Звук |
|---|---|---|---|---|
| 1 | 0.0–1.2 | Общий, кран сверху вниз | Гигантский гипермаркет «МЕГАЦЕНА»: ряды на сотню метров, неоновые табло. В центре крошечный Миша. На огромном экране под потолком вспыхивает **«КАЖДЫЕ 10 СЕКУНД ЦЕНЫ ×10»** | Удар «БУМ», эхо зала |
| 2 | 1.2–2.4 | Рывок к ценнику (crash zoom) | Электронный ценник шоколадки: **100 ₽** → цифры перещёлкиваются, как в аэропорту → **1 000 ₽**, искры | «Трррк» перещёлкивания, «дзынь» |
| 3 | 2.4–4.6 | Средний, Миша резко поворачивается к камере | Миша говорит хук с хитрой ухмылкой, за спиной мигает табло | Голос Миши |
| 4 | 4.6–5.0 | Таймер на весь кадр | Красное табло **60**, сирена старта, «ВРЕМЯ ПОШЛО!» | Сирена, «Время пошло!» |

### СЦЕНА 2 · «ВЕСЬ МАГАЗИН СКУПЛЮ» (5–15)
| # | Время | План / камера | Что в кадре | Звук |
|---|---|---|---|---|
| 5 | 5.0–6.5 | Низкий ракурс от пола | Миша с разбегу запрыгивает на огромную тележку и едет на ней, как на самокате | Грохот колёс, «вжух» |
| 6 | 6.5–8.5 | Камера на тележке (POV-ракурс тележки) | Полки летят мимо. Миша на ходу сгребает: кофе, пиццу, чипсы — броски в тележку | «Тук-тук-тук» падений, каждый с «пик» сканера |
| 7 | 8.5–10.5 | Средний, проезд вдоль | Отдел электроники: наушники, чайник, колонка. Миша смеётся, «Да я тут весь магазин скуплю!». Экран тележки: **14 800 ₽** | Голос, касса «дзынь» |
| 8 | 10.5–12.0 | Общий, мимоходом | На заднем плане в шоуруме оранжевый спорткар с ценником **«СУПЕРАКЦИЯ 1 000 ₽»**. Миша проезжает мимо, не глядя (пасхалка) | Музыка бодрая |
| 9 | 12.0–15.0 | Слежение сбоку, дрифт тележки на повороте | Миша поёт и пританцовывает, тележка с горкой. Таймер **52…50** | Скрип колёс |

### СЦЕНА 3 · ПЕРВЫЙ СКАЧОК (15–25)
| # | Время | План / камера | Что в кадре | Звук |
|---|---|---|---|---|
| 10 | 15.0–16.0 | Сверхобщий | Свет в зале на миг мигает красным. Все ценники разом вспыхивают и перещёлкиваются. Табло: **«ЦЕНЫ ×10»** | Сирена «уи-уу», волна перещёлкиваний |
| 11 | 16.0–18.0 | Быстрый пролёт камеры вдоль полки | Цепочка ценников: **100 → 1 000 ₽**, **1 000 → 10 000 ₽**, **10 000 → 100 000 ₽** | Трели «трррк» по очереди |
| 12 | 18.0–19.5 | Крупный план, Миша смотрит на ценник, затем на другой | Улыбка медленно сползает, глаз дёргается | Тишина, «тук-тук» сердце |
| 13 | 19.5–21.5 | ЭКП лица, наезд | «ПОДОЖДИТЕ! Я ЖЕ ТОЛЬКО ЧТО СМОТРЕЛ!», брови на лоб, волосы встают | Крик, комедийный «боинг» |
| 14 | 21.5–25.0 | Средний | Экран тележки: **14 800 → 148 000 ₽**. Миша нервно смеётся, катит дальше быстрее. Таймер **40…** | Музыка ускоряется |

### СЦЕНА 4 · ПАНИКА (25–38)
| # | Время | План / камера | Что в кадре | Звук |
|---|---|---|---|---|
| 15 | 25.0–26.0 | Крупно экран тележки | **148 000 → 1 480 000 ₽**, экран краснеет «НЕ ХВАТАЕТ» | Сирена, «бу-бу-бууу» |
| 16 | 26.0–28.5 | Средний | «Миллион четыреста?! Всё, выкладываю!» Миша переворачивает тележку, товары лавиной на пол | Грохот, рассыпание |
| 17 | 28.5–31.0 | Камера мчится за ним по проходу | Миша бежит, банки падают с полок, он перепрыгивает лужу от разбитого сока. Табло: **«ДО ПОДОРОЖАНИЯ: 10 СЕК»** | «До следующего подорожания — десять секунд!» |
| 18 | 31.0–32.5 | Резкий стоп, крупно витрина | Игровая приставка на подсвеченном постаменте: **500 000 ₽**. «Приставка! Пятьсот тысяч! Успеваю!» | «Аааа» хора (сияние) |
| 19 | 32.5–34.5 | Погоня к кассам, вид сверху | Миша с коробкой лавирует, врезается в бесконечный «поезд» из тележек, отскакивает, бежит дальше | «Бдыщ», звон тележек |
| 20 | 34.5–35.4 | Касса прямо перед ним | Он почти кладёт приставку на ленту… ценник над кассой: **500 000 → 5 000 000 ₽** | Сирена скачка |
| 21 | 35.4–38.0 | ЭКП, камера трясётся | «НЕТ! ТОЛЬКО НЕ ЭТО!», падает на колени, приставка медленно выпадает из рук | Крик, драматичный аккорд |

### СЦЕНА 5 · ПОСЛЕДНИЙ ШАНС (38–52)
| # | Время | План / камера | Что в кадре | Звук |
|---|---|---|---|---|
| 22 | 38.0–40.0 | Миша поднимает голову, рывок камеры к шоуруму | Оранжевый спорткар под софитами, ценник **1 000 000 ₽**. «…ровно миллион… ЭТО МОЙ ШАНС!» | Ангельский хор, затем бас |
| 23 | 40.0–42.0 | Облёт машины на 180° | Блестящий кузов, фары, колёса, отражения ламп. Миша на бегу скользит на коленях к терминалу | Скольжение «вжжж» |
| 24 | 42.0–45.0 | Сплит: таймер / рука Миши с картой / лицо | **3… 2… 1…**: карта в сантиметре от терминала, рука дрожит | «Три… Два… Один…», тики |
| 25 | 45.0–46.0 | Крупно ценник машины | **1 000 000 → 10 000 000 ₽**, терминал «ОТКАЗ» | Сирена → резкая тишина |
| 26 | 46.0–48.5 | Медленный поворот головы Миши в камеру | 1 секунда полной тишины, сверчок. «…Ну конечно.» | Тишина, сверчок |
| 27 | 48.5–50.0 | Общий, Миша бредёт | Пустой проход, он берёт одну шоколадку с полки (ценник **1 000 000 ₽**) | Грустная одинокая нота |

### СЦЕНА 6 · ФИНАЛ (50–65)
| # | Время | План / камера | Что в кадре | Звук |
|---|---|---|---|---|
| 28 | 50.0–51.5 | Касса, средний | Кассир улыбается: «Миллион рублей». Шоколадка на ленте | «Пик» сканера |
| 29 | 51.5–55.0 | Крупно, Миша медленно достаёт кошелёк | Смотрит на шоколадку, на камеру: «Я, кажется… немного не рассчитал…». Таймер **2… 1…** | Тики |
| 30 | 55.0–57.0 | Ценник над кассой | **1 000 000 → 10 000 000 ₽**. Миша медленно кладёт шоколадку обратно | Сирена, «уа-уа-уааа» |
| 31 | 57.0–62.4 | Резкий наезд на лицо → отъезд на сверхобщий | Глаз дёргается. Отъезд: Миша один посреди гигантского зала с полным кошельком в руке | «Он пришёл с миллионом рублей… и даже шоколадку не смог купить!» |
| 32 | 62.4–65.0 | Финальный кадр | Табло под потолком: **«А ТЫ БЫ УСПЕЛ?»**. Таймер **0**, ценники перещёлкиваются в последний раз | «А ты бы успел?», финальный аккорд |

---

## 4. Звук и музыка

- **Музыка:** энергичный электро-фанк, 125 → 140 BPM. С каждым скачком добавляется слой: бас, хэты, синты. Скачки цен совпадают с сильной долей.
- **Паузы:** 45.0–46.6 полная тишина + сверчок; 55.0–57.0 только «уа-уа-уааа»; финал — аккорд и стоп.
- **Эффекты:** таймер «тик» каждую секунду (громче в последние 3 перед скачком), перещёлкивание ценников «трррк», сирена скачка, «пик» сканера, «дзынь» кассы, грохот тележки, лавина товаров, «бдыщ» столкновения, «боинг» удивления, «ОТКАЗ» терминала (двойной низкий бип), сердцебиение.
- **Громкость:** голос −14 LUFS итог, музыка уходит под голос (sidechain).

---

## 5. ПРОМПТЫ

> Практическое правило для AI-генераторов: **русский текст на ценниках и табло они рисуют с ошибками**. Генерируйте ценники и табло **пустыми светящимися панелями**, а цифры и надписи добавляйте в CapCut. Так цены гарантированно будут без ошибок.

### 5.1 Character Reference Prompt — Миша
```
Stylized 3D cartoon character, high-end animated feature film quality, full-body character turnaround (front, 3/4, side, back) on neutral light-grey background.
Young man around 20, lanky slim body, long legs, slightly oversized head (cartoon proportions ~1:5.5).
Hair: tall platinum-blond swoop quiff curling forward, dark roots visible at the base, dark buzzed sides.
Face: oval face with pointed chin, big expressive amber-brown eyes, thick dark eyebrows, light freckles across nose and cheeks, small gap between front teeth, friendly cocky grin.
Outfit: mustard-yellow quilted puffer vest over a lilac (light purple) hoodie with white drawstrings, thin gold chain, black wristwatch on left wrist, black jogger pants with a single white side stripe, chunky white sneakers with bright orange soles.
No glasses, no hat, no logos, no text on clothes.
Soft subsurface skin shading, fabric texture visible (quilting on vest, cotton hoodie), clean silhouette, appealing exaggerated expressions.
Expression sheet: confident smirk, big laugh, shock (eyes huge, jaw dropped), panic scream, sad deadpan, nervous smile with sweat drop.
```

### 5.2 Environment Prompt — гипермаркет «МЕГАЦЕНА»
```
Gigantic futuristic hypermarket interior, stylized 3D animated film environment, cinematic wide shot.
Ceiling 25 meters high with glowing white light strips and giant hanging digital screens; endless aisles of shelves stretching to the horizon, packed with thousands of colorful products (snacks, coffee bags, bottles, cereal boxes, electronics).
Each shelf has glowing electronic price tags (blank glowing panels, no text).
Wide polished floor reflecting the lights, big refrigerator walls with frosted glass doors glowing cool blue, fresh produce department with fruit pyramids, electronics zone with TV walls showing abstract colorful visuals, a car showroom platform with spotlights, long row of checkout counters with conveyor belts and red-lit lane numbers, rows of shopping carts.
Color palette: warm white light, red and yellow accents from signage, cool blue from fridges, saturated but harmonious.
Volumetric light beams, depth of field, atmospheric haze in the distance, highly detailed, no people except the main character, no readable text.
```

### 5.3 Lighting Prompt (добавлять в каждую генерацию)
```
Cinematic stylized lighting: bright clean key light from overhead LED strips, warm rim light on the character, soft bounce from the glossy floor, volumetric haze catching light beams, glowing price tags casting colored light on products.
During "price jump" moments: entire store flashes red for 0.3 seconds, emergency-red rim lights, strobe from digital screens.
Finale: store lights dim to a single cold spotlight on the character, background falls into blue shadow.
```

### 5.4 Negative Prompt
```
realistic human, photorealistic skin, uncanny face, changing hairstyle, different hair color, glasses, sunglasses, hat, different clothes, missing vest, wrong colors, extra fingers, deformed hands, extra limbs, distorted face, melting objects, flickering textures, morphing products, inconsistent character between shots, random text, gibberish letters, English text, watermark, logo, brand names, low resolution, blurry, noisy, empty store, few products, static camera, frozen character, jitter, duplicate characters, crowd of people
```

### 5.5 Camera Movement Prompts (по типам)
```
[CRASH ZOOM] Very fast push-in from wide to extreme close-up in 0.4 seconds, slight motion blur, ends with a small overshoot bounce.
[CART POV] Camera mounted low on the front of a moving shopping cart, rushing forward down the aisle, shelves streaking past on both sides, slight wobble.
[CHASE] Handheld-style camera running behind the character at waist height, quick whip turns around aisle corners, energetic shake.
[FLY-BY] Camera glides fast and smooth along a shelf at price-tag height, tags passing one by one in focus.
[ORBIT] Smooth 180-degree orbit around the car at low height, reflections sliding across the body.
[CRANE] Camera rises from character level up to the ceiling revealing the enormous store, character becomes tiny.
[SLOW TURN] Static medium close-up, character slowly turns head to camera, 1 second hold, deadpan.
```

### 5.6 Image Prompts — ключевые кадры
Каждый промпт = **[CHARACTER] + [ENVIRONMENT] + [LIGHTING] + текст ниже**. Формат 9:16.
```
IMG-1 (0.0) Extreme wide crane shot from high above: tiny Misha standing alone in the center aisle of the gigantic hypermarket, a huge glowing red digital screen hangs above him, thousands of products around, epic scale.
IMG-2 (1.2) Macro shot of an electronic price tag on a chocolate bar shelf, digits mid-flip like an airport flip board, sparks flying, shallow depth of field.
IMG-3 (2.4) Medium shot, Misha whips around to face the camera with a cocky smirk and raised eyebrow, store aisles blurred behind, red screen glow on his face.
IMG-4 (5.0) Low angle from the floor: Misha jumps onto a big shopping cart and rides it like a scooter down the aisle, hair flowing, huge grin.
IMG-5 (7.0) Cart-level view: Misha throwing a coffee bag and a pizza box into the cart mid-air, products frozen in motion, shelves streaking.
IMG-6 (10.5) Medium tracking shot: Misha in the electronics zone, laughing with headphones around his neck, cart overflowing with kettle, smart speaker, snacks; in the far background an orange sports car on a showroom platform under spotlights.
IMG-7 (15.0) Ultra wide: the whole store flashes red, every price tag glowing brightly at once, Misha tiny in the aisle, emergency atmosphere.
IMG-8 (19.5) Extreme close-up of Misha's face: eyes huge, eyebrows shot up, mouth wide open shouting, hair standing on end, comedic shock.
IMG-9 (26.0) Misha tipping the overflowing cart, avalanche of products spilling onto the glossy floor, cans rolling, dynamic motion.
IMG-10 (31.0) Glowing pedestal with a game console box under a spotlight, Misha skidding to a stop in front of it with sparkling eyes, reflections on the floor.
IMG-11 (33.0) Top-down view: Misha sprinting with the console box, weaving through a long train of empty shopping carts toward checkout lanes.
IMG-12 (35.5) Misha on his knees in front of a checkout, console box slipping from his hands, screaming at the ceiling, camera tilted, dramatic red light.
IMG-13 (40.0) Low-angle hero shot of a glossy orange sports coupe on a rotating showroom platform, spotlights, reflections, Misha sliding on his knees toward the payment terminal.
IMG-14 (44.5) Extreme close-up: Misha's trembling hand holding a bank card one centimeter from a payment terminal, terminal screen glowing.
IMG-15 (46.0) Medium close-up, Misha slowly turning his head to the camera with a dead-inside deadpan expression, everything behind him blurred.
IMG-16 (50.0) Checkout counter: a friendly cashier in a red uniform, a single small chocolate bar on the conveyor belt, Misha opening his wallet, nervous smile, sweat drop.
IMG-17 (57.0) Extreme close-up of Misha's face, one eye twitching, frozen grin.
IMG-18 (62.0) Final ultra wide crane shot: Misha standing alone in the middle of the gigantic dimmed hypermarket holding an open wallet, single cold spotlight, giant screen above glowing.
```

### 5.7 Video Animation Prompts — движение по сценам
```
VID-1 (0–5, hook): Camera cranes down from the ceiling to Misha in the giant store, then crash-zooms into a price tag whose digits flip with sparks, then whip-pans back to Misha who spins to face camera and talks with confident gestures. Ends on a giant red timer flashing to life.
VID-2 (5–15, shopping spree): Misha runs, jumps on a shopping cart and rides it down the aisle; camera follows from cart level; he grabs and throws products into the cart without stopping, laughs, dances, drifts the cart around a corner. Fast cuts every 1.5–2 seconds.
VID-3 (15–25, first jump): Store lights flash red, all price tags blink and flip simultaneously; camera flies fast along the shelf past several tags; Misha stops, looks at one tag, then another, smile slowly melting, then shouts at camera in extreme close-up, hair standing up.
VID-4 (25–38, panic): Misha flips the cart and products avalanche onto the floor; he sprints through aisles, jumps over spilled juice, knocks down cans, spots a glowing game console, grabs it, crashes into a line of carts, bounces off, reaches the checkout — and collapses to his knees screaming as the console slips from his hands.
VID-5 (38–52, last chance): Misha lifts his head toward a sports car under spotlights; camera orbits the shiny car; Misha slides on his knees to the payment terminal with card out; extreme close-ups of trembling hand and timer; red flash; total freeze; Misha slowly turns his head to camera in deadpan silence; then trudges to a shelf and takes one chocolate bar.
VID-6 (52–65, finale): At the checkout the cashier waits; Misha slowly opens his wallet, looks at the chocolate, at the camera, speaks nervously; red flash; he slowly puts the chocolate down; quick push-in on his twitching eye; long crane pull-back revealing him alone in the enormous dim store under one spotlight.
```

---

## 6. Постоянство персонажа и мира
- Один референс Миши (5.1) прикладывать к **каждой** генерации, seed фиксировать.
- Тележка всегда одна: красная с хромом, экран на ручке.
- Спорткар — тот же оранжевый купе без логотипа, что в прошлом ролике (узнаваемость серии).
- Шоколадка: фиолетовая обёртка с жёлтой полосой, без надписей.
- Кассир — единственный второстепенный персонаж; голос магазина звучит без персонажа на экране.

## 7. Сборка в CapCut
1. Дорожка 1 — видео-планы по таблице раздела 3.
2. Дорожка 2 — **оверлеи с цифрами**: ценники, табло, таймер 60→0 (непрерывно с 5.0 до 65.0), плашка баланса, экран тележки. Скачки цен — ровно на 15, 25, 35, 45, 55 с.
3. Переходы: whip-pan между сценами (5.0, 15.0, 25.0, 38.0, 50.0), 2–3 кадра размытия.
4. Субтитры: белые, жирные, с обводкой, по центру на 75 % высоты; цифры — жёлтым; не перекрывать лицо Миши и ценники.
5. Звук: голос → музыка с ducking → эффекты; паузы тишины 45.0–46.6 и 55.0–57.0.

## 8. Публикация
- **Превью без денег и рублей** (как вы просили в прошлый раз): например, Миша в панике с тележкой, табло «×10», таймер.
- Без баннеров казино и ставок: в прошлый раз ролик снесли автоматически.
- Названия: «60 секунд, чтобы потратить миллион. Каждые 10 секунд всё ×10 😱» · «Шоколадка за 10 000 000 — я не успел 🍫».
