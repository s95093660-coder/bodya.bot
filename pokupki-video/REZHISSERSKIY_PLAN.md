# «Я получил 1 000 000 рублей, но каждая моя покупка увеличивается в 100 раз!»

Режиссёрский пакет для производства 3D-мультфильма с помощью AI-инструментов.
Формат: 9:16 (1080×1920), 65 с, 24–30 fps (для TikTok лучше финальный экспорт в 60 fps), stylized 3D, русская озвучка, рубли.

---

## 0. Проверка логики (сделана до сценария)

### Бюджет — сходится

| № | Покупка | Цена | Остаток после покупки |
|---|---|---|---|
| — | Старт | — | **1 000 000 ₽** |
| 1 | Кофе с собой | 300 ₽ | 999 700 ₽ |
| 2 | Смартфон | 100 000 ₽ | 899 700 ₽ |
| 3 | Диван | 80 000 ₽ | 819 700 ₽ |
| 4 | Спорткар | 800 000 ₽ | 19 700 ₽ |
| 5 | Веник | 100 ₽ | **19 600 ₽** |
| | **Итого** | **980 400 ₽** | |

На экране всё время висит счётчик **«БАЛАНС»**. Он списывает деньги в момент оплаты, поэтому ролик понятен без звука.

### Реальный масштаб ×100 (по каждой оси, объём ×1 000 000)

| Предмет | Обычный размер | После ×100 | С чем сравнить в кадре |
|---|---|---|---|
| Стакан кофе | 15 см высота, Ø 9 см | **15 м** высота, Ø 9 м | Пятиэтажный дом, автобус (12 м) у подножия |
| Смартфон | 16 × 7,5 × 0,8 см | **16 × 7,5 × 0,8 м** | Плита размером с фасад магазина |
| Диван | 2,2 × 0,9 × 0,85 м | **220 × 90 × 85 м** | Больше жилого квартала |
| Спорткар | 4,5 × 1,9 × 1,2 м | **450 × 190 × 120 м** | Выше 40-этажного небоскрёба (≈120 м) |
| Веник | 1,2 м | **120 м** | Как небоскрёб |

### Что в исходном брифе противоречило правилу ×100 и как это исправлено

1. **Кофе в кофейне и кофе на улице.** Если стакан вырастет внутри кофейни, он её разрушит. Тогда хук «чашка посреди улицы» не совпадёт со сценой 2.
   → Герой берёт кофе **с собой** и ставит его **на столик уличной террасы** кофейни. Стакан растёт прямо на улице, и хук становится флешфорвардом этого момента.
2. **«Телефон занимает всю комнату».** При ×100 телефон длиной 16 м. Он не поместится в комнату и выйдет за пределы магазина.
   → Секунду он заполняет зал, потом **пробивает потолок и витрину** и торчит из торгового центра, как стеклянная плита. Комната заполнена, масштаб честный.
3. **«Диван заполняет гостиную».** При ×100 длина 220 м, больше всего дома.
   → Первые 1,5 с камера внутри: подушка закрывает кадр (гэг из брифа). Затем резкий наружный общий план: диван **выдавливает стены**, и жилой дом сидит на нём, как кот на подушке.
4. **«Один взмах веника».** Никто им не машет, а предметы оживать не должны.
   → Веник растёт стоя, **теряет равновесие и падает**. Щётка проходит по земле, как гигантский взмах, и сметает героя за кадр. Это физика, а не магия.
5. **«Премиальный спорткар за 800 000 ₽».** Новый премиальный спорткар столько не стоит, и зритель в комментариях это заметит.
   → На ценнике «**СПОРТКАР С ПРОБЕГОМ — 800 000 ₽**». Это ещё и шутка, а не дыра в логике. Марку не показываем: кузов вымышленный, без логотипов.
6. **«Стоит среди гигантских покупок» в финале.** Покупки находятся в разных местах: улица, ТЦ, жилой дом, парковка.
   → Финал снят **на крыше паркинга**. В панораме города видны все прошлые гиганты: стакан между домами, телефон из крыши ТЦ, диван под домом, машина рядом.
7. **Правило 5 секунд.** Таймер идёт в реальном времени и стартует в момент, когда предмет **касается поверхности** после оплаты. Оплата → касание → 5 с → рост. Внутри этих пяти секунд камера не стоит на месте: макро, реакция, перелёт.
8. **Форма предметов.** При росте меняется только масштаб. Логотип кофейни, трещинка на чехле телефона, шов на подушке, царапина на диске машины, красная резинка на венике остаются теми же, только огромными. Это прописано в каждом промпте.
9. **Финальная фраза.** У героя осталось 19 600 ₽, склад на такие предметы ему не по карману, и это часть иронии. Фраза уточнена: «…а на склад для всего этого у него осталось девятнадцать тысяч шестьсот рублей».

---

## 1. Текст озвучки

Голос **героя** (энергичный молодой, например Vladik в ElevenLabs) — Г.
Голос **рассказчика** (спокойный бархатный, например Nikolay) — Р.
Квадратные скобки — эмоция для eleven_v4.

| Тайм | Кто | Текст |
|---|---|---|
| 0.3 | Г | Я получил миллион рублей. Но каждая моя покупка через пять секунд становится в сто раз больше! |
| 5.4 | Г | Кофе с собой, пожалуйста! |
| 6.4 | Кассир (Р, тише) | Триста рублей. |
| 7.0 | Р | Пять. Четыре. Три. Два. Один. *(отсчёт можно не озвучивать, только звук «тик» и цифры)* |
| 12.0 | Г | [laughs] Так… это даже круче, чем я думал! |
| 14.6 | Г | Самый дорогой телефон, пожалуйста! |
| 22.2 | Г | [excited] Теперь у меня самый большой экран в мире! |
| 25.4 | Г | О-о-о, мягенький… Беру! |
| 32.6 | Г | [shouting] Ладно! Зато теперь мне точно не нужна мебель! |
| 37.6 | Г | Спорткар? Восемьсот тысяч? Беру! |
| 40.6 | Г | [confident] Ну всё. Теперь я точно живу красиво! |
| 47.3 | Г | [quietly] Кажется… я немного переборщил. |
| 50.6 | Г | Ничего! Сейчас всё уберу. Веник, пожалуйста! |
| 57.0 | Г | [screaming] А-а-а-а! |
| 58.6 | Р | Он хотел купить себе всё. А на склад для всего этого у него осталось девятнадцать тысяч шестьсот рублей. |
| 63.8 | Р | А что купил бы ты? |

Объём озвучки около 650 символов, бесплатный тариф ElevenLabs это покрывает. Озвучивать по одной реплике, потом ускорять в 1,1–1,15 раза и резать паузы.

Субтитры: крупно, по 2–5 слов, белые с чёрной обводкой. Цифры и суммы жёлтым. Сумму оплаты дублирует счётчик.

---

## 2. Сценарий с точным таймингом (30 кадров)

Обозначения планов: **ЭКП** — экстремально крупный, **КП** — крупный, **СП** — средний, **ОП** — общий, **СОП** — сверхобщий.

### СЦЕНА 1 — ХУК (0.0–5.0)
| # | Время | План / камера | Что в кадре | Звук |
|---|---|---|---|---|
| 1 | 0.0–1.2 | ЭКП, камера на уровне асфальта | Волна кофе с пенкой переливается через гигантский бумажный край и тяжёлым водопадом падает на асфальт. Брызги в контровом солнце. В капле отражается крошечный герой | Удар-бас «БУМ», плеск, музыка с места в карьер |
| 2 | 1.2–2.6 | Рывок назад (dolly-out + crane up), широкоугол | Стакан 15 м посреди улицы, высотой с пятиэтажку. У подножия автобус как игрушка. Рядом крошечный герой с открытым ртом | Свист отлёта, гудок автобуса |
| 3 | 2.6–5.0 | Быстрый наезд на лицо героя, затем стоп-кадр | Лицо героя (шок → хитрая ухмылка). Текст **«1 000 000 ₽»** и **«КАЖДАЯ ПОКУПКА ×100 ЧЕРЕЗ 5 СЕК»** | Голос героя, «вжух» под титр |

### СЦЕНА 2 — КОФЕ (5.0–14.0)
| # | Время | План / камера | Что в кадре | Звук |
|---|---|---|---|---|
| 4 | 5.0–6.6 | СП, tracking вдоль стойки | Кофейня с мятным фасадом и вывеской «ЗЁРНЫШКО». Бариста отдаёт стакан с логотипом-зерном. Счётчик **1 000 000 → 999 700 ₽** | «Пик» терминала, звон монеты |
| 5 | 6.6–7.6 | КП, камера опускается | Герой ставит стакан на столик уличной террасы. От касания расходится кольцо-волна, появляется таймер **5** | Мягкий «тук», первый «тик» |
| 6 | 7.6–10.0 | Перебивки: макро стакана → лицо героя → голубь на столе | Цифры 4, 3, 2 на весь экран. Пар над кофе | Тики с нарастающим питчем, музыка затихает |
| 7 | 10.0–10.6 | ЭКП стакана | **1** — стакан вздрагивает, пенка дрожит | Тишина 0,3 с, вдох |
| 8 | 10.6–12.0 | Камера стремительно отлетает и взлетает | Стакан растёт рывками: столик ломается, зонтик террасы улетает, стакан перерастает фонари, машины, второй этаж. Кофе тяжело колышется | «ВУУУМ» роста, хруст столика, автосигнализации |
| 9 | 12.0–14.0 | СП снизу вверх, герой на фоне стакана | Герой отпрыгивает от водопада кофе, смеётся | Реплика «Так… это даже круче…» |

### СЦЕНА 3 — ТЕЛЕФОН (14.0–25.0)
| # | Время | План / камера | Что в кадре | Звук |
|---|---|---|---|---|
| 10 | 14.0–15.2 | Переход: wipe через крышку стакана → неоновый магазин электроники | Белый глянцевый салон «ГАДЖЕТ-ПЛАНЕТА» с подсветкой. Герой тычет в витрину | Whoosh, электро-бит |
| 11 | 15.2–17.0 | Макро, медленный облёт (orbit 180°) | Смартфон в графитовом металле, тройная камера, стекло с бликами, экран-радуга. Ценник **100 000 ₽**. Счётчик → **899 700 ₽** | Хрустальный «дзынь», касса |
| 12 | 17.0–18.0 | КП стола | Герой кладёт телефон на стеклянный стол экраном вверх. Таймер **5** | «Тук», тик |
| 13 | 18.0–21.0 | Перебивки: консультант-мем крупно, герой изображает селфи, макро объектива | Цифры 4…1. Герой позирует | Тики, музыка опускается |
| 14 | 21.0–22.2 | ОП зала, камера резко пятится | Телефон растёт: стол лопается пополам (мультяшно, с отскоком ножек), телефон заполняет зал. Стекло витрины вылетает наружу, потолок трескается | Треск стекла, скрежет металла, рост |
| 15 | 22.2–25.0 | СОП снаружи, кран вверх | Телефон пробил крышу ТЦ и торчит, как стеклянный небоскрёб. На экране гигантские уведомления: «Баланс: 899 700 ₽», «Новое сообщение: МАМА». Герой машет на крыше | Звук уведомления на весь город, эхо; реплика героя |

### СЦЕНА 4 — ДИВАН (25.0–37.0)
| # | Время | План / камера | Что в кадре | Звук |
|---|---|---|---|---|
| 16 | 25.0–26.6 | Переход: экран телефона гаснет в чёрное → открывается дверь квартиры | Светлая гостиная в скандинавском стиле, закатный свет. Новый диван цвета терракоты с пятью подушками, на одной вышит жёлтый смайлик | Скрип двери, лоунж-музыка |
| 17 | 26.6–28.6 | Облёт дивана, макро ткани | Букле крупным планом, герой плюхается и подпрыгивает. Счётчик → **819 700 ₽**. Таймер **5** стартует от касания ножек пола | «Плюх», пружины |
| 18 | 28.6–31.0 | Перебивки: кошка на подоконнике, лицо героя, кружка на полу | 4…1. Кошка на «1» в ужасе выпрыгивает в окно (без вреда, на козырёк) | Тики, мяу |
| 19 | 31.0–32.6 | СП изнутри, камера отступает к стене | Диван растёт. Герой зажат между подушками и протискивается. Подушка со смайликом медленно наезжает и закрывает весь экран | Глухое «ВУУУМ», мягкий шорох ткани |
| 20 | 32.6–34.4 | Кадр в темноте подушки | Из темноты приглушённый крик героя | Реплика «Ладно! Зато…», приглушённо |
| 21 | 34.4–37.0 | Резкий СОП снаружи: дрон над кварталом | Девятиэтажка сидит на гигантском диване, как кот на подушке. Из окна 5-го этажа торчит рука героя с большим пальцем вверх. **Пауза 0,7 с** | Тишина, сверчок, затем «пуф» |

### СЦЕНА 5 — СПОРТКАР (37.0–50.0) — главная зрелищная сцена
| # | Время | План / камера | Что в кадре | Звук |
|---|---|---|---|---|
| 22 | 37.0–39.2 | Переход: whip pan → многоуровневая парковка, сумерки, неон | Вымышленный ярко-оранжевый спорткупе без логотипов. Ценник «СПОРТКАР С ПРОБЕГОМ — 800 000 ₽». Счётчик → **19 700 ₽** | Рык мотора, басы |
| 23 | 39.2–42.6 | Облёт: фара (макро) → вдоль колеса (tracking) → герой облокачивается на крышу | Блики, отражения неона в лаке. Герой в солнечных очках | Реплика «Ну всё. Теперь я точно живу красиво!» |
| 24 | 42.6–44.2 | Таймер 5…1 сжат перебивками по 0,3 с: спидометр, ключ, очки, ухмылка, колесо | Финальная **1** на весь экран | Тики, барабанная дробь, тишина перед ростом |
| 25 | 44.2–46.4 | Камера на земле, колесо в кадре, затем стремительный кран вверх | Машина растёт: колесо выше колонн паркинга, перекрытия ломаются, как печенье. Тень машины ползёт по кварталу. Камера взлетает до уровня небоскрёбов: машина длиной 450 м и высотой с 40-этажку | Мощный рост с инфрабасом, сигнализации всего города, птицы |
| 26 | 46.4–50.0 | Нижний ракурс: крошечный герой на краю обломков, над ним гигантский бампер | Герой медленно снимает очки | Реплика «Кажется… я немного переборщил», грустный тромбон «вау-вау» |

### СЦЕНА 6 — ВЕНИК (50.0–65.0)
| # | Время | План / камера | Что в кадре | Звук |
|---|---|---|---|---|
| 27 | 50.0–53.0 | СОП: крыша паркинга, панорама на 360° | Хаос: стакан между домами, телефон из ТЦ, дом на диване, гигантская машина рядом. Герой у ларька «ХОЗТОВАРЫ» покупает веник за **100 ₽** → **19 600 ₽** | Сирены вдали, реплика героя |
| 28 | 53.0–56.4 | Макро веника → герой ставит его щёткой вниз → перебивки | Обычный соломенный веник с красной резинкой. Таймер 5…1 | Тики |
| 29 | 56.4–58.6 | Камера на уровне земли | Веник вырастает до 120 м, качается, падает. Гигантская щётка проходит по крыше и сметает героя за край кадра «звёздочкой» | Огромный «ШШШУХ», «А-а-а!», мультяшный дзынь |
| 30 | 58.6–65.0 | Камера резко отлетает в небо, СОП города | Пять гигантов в одном кадре. Вдалеке на крыше ТЦ, на экране телефона, приземляется герой: жив, весь в соломе, показывает класс. Финальная надпись **«А ЧТО КУПИЛ БЫ ТЫ?»** и маленькое **«ОСТАТОК: 19 600 ₽»** | Реплика рассказчика, музыкальный финал, удар на надпись |

Визуальное событие каждые 2–4 с: тайм-код каждого кадра не длиннее 3,4 с, кроме финального СОП.

---

## 3. Character Reference Prompt (вставлять в каждый кадр без изменений)

**Имя:** Миша, 22 года. Самоуверенный, жадноватый, очень эмоциональный.

```
[CHARACTER: MISHA]
Stylized 3D animated character, premium feature-animation quality (Pixar / Illumination level of polish), a 22-year-old Russian guy named Misha.
Lanky, slightly cartoonish proportions: head about 1/4 of body height, long arms and legs, narrow shoulders, big expressive hands.
Face: oval face with a pointed chin, light warm skin with soft freckles across the nose, huge glossy amber-brown eyes with big catchlights, thick expressive dark brows, a small gap between the two front teeth visible when smiling, a cocky lopsided grin.
Hair (signature silhouette): tall platinum-blond swooping quiff that curls forward like a wave, with dark-brown roots and buzzed dark sides; the quiff always keeps the same shape and volume.
Outfit (never changes): mustard-yellow glossy puffer vest over a lilac hoodie with the hood down and white drawstrings; a thin gold chain; black joggers with a single white side stripe; chunky white sneakers with bright orange soles; a black digital wristwatch on the left wrist.
Materials: soft subsurface-scattering skin, individually stylized hair clumps with sheen, quilted nylon vest with specular highlights, cotton hoodie texture.
Same face, same hairstyle, same outfit, same colors, same proportions, same age in every shot.
```

**Character sheet (сгенерировать первым и использовать как референс):**
```
[CHARACTER: MISHA] full character turnaround sheet: front view, 3/4 view, side view, back view, plus 6 facial expressions (cocky grin, shocked open mouth, laughing, panicked scream, sad deflated, sneaky greedy smile), neutral light-grey studio background, even soft lighting, orthographic, model sheet, 9:16
```

---

## 4. Общие блоки (подставляются во все промпты)

```
[STYLE]
High-end stylized 3D animated film still, cinematic, ultra detailed, physically based materials, volumetric light, soft global illumination, realistic contact shadows and reflections, shallow depth of field, rich but natural colors (not neon-acid), filmic color grade, 35mm anamorphic lens feel, vertical 9:16 composition, 8k render
```

```
[SCALE RULE]
The giant object is exactly 100 times bigger in every dimension than its normal version, keeps exactly the same shape, colors, materials, logos and small details (scratches, seams, labels), just enormous; it is NOT a different object.
```

```
[NEGATIVE]
different character, changed hairstyle, different hair color, changed outfit, different clothing colors, extra fingers, deformed hands, extra limbs, distorted face, asymmetrical eyes, realistic human, photoreal person, uncanny, low poly, flat shading, 2D, anime, sketch, blurry, low resolution, noisy, watermark, text artifacts, misspelled text, random letters, logo of real brands, Apple logo, Samsung logo, Porsche, Ferrari, Lamborghini, brand emblem, object turning into another object, morphing shape, melting object, wrong proportions of the grown object, floating objects without shadows, duplicate hero, crowd of identical heroes, horror, gore, injury, blood, dark gloomy palette, oversaturated neon, static pose, stiff body
```

---

## 5. Image Prompts (стартовые кадры для image-to-video)

Каждый промпт самодостаточен: блоки [CHARACTER: MISHA], [STYLE], [SCALE RULE] и [NEGATIVE] нужно вставить целиком (по разделам 3 и 4).

**IMG-1 · Хук: гигантский стакан на улице**
```
[CHARACTER: MISHA] standing tiny on a sunny modern city street, looking up in total shock with mouth wide open, hands on his head.
In the middle of the street towers a giant paper takeaway coffee cup, 15 meters tall like a five-story building, mint-green cup with a brown coffee-bean logo and the word "ЗЁРНЫШКО", white plastic lid popped off, creamy latte with foam overflowing the rim and pouring down in thick glossy waterfalls onto the asphalt.
A red city bus at the base of the cup looks like a toy, parked cars, traffic lights, plane trees, glass shopfronts reflecting the cup.
Low camera at street level, wide-angle 18mm, strong perspective, late-morning backlight through the coffee waterfall, droplets glowing, warm sunlight.
[STYLE] [SCALE RULE]
Negative: [NEGATIVE]
```

**IMG-2 · Покупка кофе на террасе**
```
[CHARACTER: MISHA] at the outdoor terrace of a cozy modern coffee shop with a mint-green facade and sign "ЗЁРНЫШКО", happily placing a normal-sized mint-green takeaway coffee cup with a brown bean logo on a small round marble street table, cocky grin.
Striped awning, potted plants, a pigeon on the next table, morning sun, steam rising from the cup.
Medium shot, camera at table height, 35mm, shallow depth of field.
UI overlay space at top for a balance counter.
[STYLE]
Negative: [NEGATIVE]
```

**IMG-3 · Кофе вырос**
```
[CHARACTER: MISHA] jumping back laughing as a giant 15-meter mint-green takeaway coffee cup with a brown bean logo stands where a small street table used to be; the broken marble table and a flying striped umbrella at its base; latte sloshing heavily inside and splashing over the rim; cup taller than street lamps and two-story buildings.
Low-angle wide shot, 20mm, crane-up feeling, warm sunlight, wet glossy asphalt reflections.
[STYLE] [SCALE RULE]
Negative: [NEGATIVE]
```

**IMG-4 · Магазин электроники, макро смартфона**
```
Macro product shot of a premium unbranded smartphone in graphite metal with polished chamfered edges, triple camera module with sapphire lenses, a tiny scratch on the frame corner, bright rainbow wallpaper on the screen, lying on a glass display table in a glossy white electronics store with soft LED strip lighting, price tag "100 000 ₽".
[CHARACTER: MISHA] blurred in the background leaning in with greedy delighted eyes.
Macro 100mm lens, orbiting camera feel, crisp reflections, soft bokeh.
[STYLE]
Negative: [NEGATIVE]
```

**IMG-5 · Телефон заполнил магазин**
```
Interior of a white electronics store as a giant unbranded graphite smartphone, 16 meters long, fills the whole hall: the glass table snapped in half in a cartoony way with legs bouncing away, display shelves pushed aside, the ceiling cracking, shop window glass exploding outward in slow motion, same triple camera module now the size of a car, same tiny scratch on the frame corner now huge.
[CHARACTER: MISHA] pinned against the wall, eyes huge, hair quiff blown back.
Wide-angle 16mm, dramatic perspective, shards catching LED light.
[STYLE] [SCALE RULE]
Negative: [NEGATIVE]
```

**IMG-6 · Телефон пробил крышу ТЦ**
```
Aerial view of a modern shopping mall with a giant unbranded smartphone (16 m long) sticking vertically out of its broken roof like a glass skyscraper slab, screen glowing with giant notifications "Баланс: 899 700 ₽" and "МАМА: Ты где?!", city around, people tiny.
[CHARACTER: MISHA] tiny on the roof next to it, waving and grinning.
Drone shot, 24mm, golden late-afternoon light, long shadows.
[STYLE] [SCALE RULE]
Negative: [NEGATIVE]
```

**IMG-7 · Гостиная и диван**
```
Bright Scandinavian-style living room at sunset, large windows, wooden floor, a plush terracotta bouclé three-seater sofa with five cushions, one cushion embroidered with a yellow smiley face.
[CHARACTER: MISHA] flopping onto the sofa mid-air, bouncing, blissful face; a grey cat on the windowsill watching suspiciously.
Orbiting camera feel, 28mm, warm volumetric sunset rays with dust particles, macro detail of the bouclé fabric texture.
[STYLE]
Negative: [NEGATIVE]
```

**IMG-8 · Подушка закрывает экран**
```
Inside the living room as the same terracotta bouclé sofa grows enormous: [CHARACTER: MISHA] squeezed between two gigantic cushions, only his face, quiff and one hand visible, panicked; the cushion with the yellow embroidered smiley slowly pushing toward the camera and covering most of the frame, fabric texture huge and soft.
Camera backing against the wall, 18mm, warm light dimming.
[STYLE] [SCALE RULE]
Negative: [NEGATIVE]
```

**IMG-9 · Дом на диване (сверхобщий)**
```
Drone wide shot of a residential neighborhood: a nine-story apartment building sitting on top of a gigantic terracotta bouclé sofa (220 m long) like a cat on a pillow, walls of the lower floors pushed out, the giant cushion with the yellow smiley visible, trees and cars tiny around it; from a fifth-floor window a small hand gives a thumbs up.
Golden hour, soft haze, long shadows, comedic stillness.
[STYLE] [SCALE RULE]
Negative: [NEGATIVE]
```

**IMG-10 · Спорткар на паркинге**
```
A sleek fictional bright-orange sports coupe with no logos or emblems, low wide body, sharp LED headlights, black multi-spoke wheels with one small scratch on a rim, parked on a modern multi-level parking garage at blue hour with neon accents reflecting in the glossy paint, sign on a stand "СПОРТКАР С ПРОБЕГОМ — 800 000 ₽".
[CHARACTER: MISHA] leaning on the roof in sunglasses, confident cocky grin.
Low hero angle, 24mm, rim light, wet concrete reflections.
[STYLE]
Negative: [NEGATIVE]
```

**IMG-11 · Машина выше небоскрёбов**
```
Epic low-angle shot: the same fictional bright-orange logo-free sports coupe grown to 450 m long and 120 m tall, towering over a city of glass skyscrapers, the multi-level parking garage crushed under its wheels like crackers, its giant shadow covering whole blocks, birds flying past the headlight the size of a building, same small rim scratch now huge.
[CHARACTER: MISHA] tiny in the foreground on broken concrete, slowly taking off his sunglasses, stunned.
Ultra wide 14mm, dramatic sky at dusk, volumetric haze.
[STYLE] [SCALE RULE]
Negative: [NEGATIVE]
```

**IMG-12 · Покупка веника**
```
Rooftop of a parking garage at sunset overlooking a chaotic city with giant objects: a 15 m coffee cup between houses, a giant smartphone sticking out of a mall roof, an apartment building sitting on a giant sofa, a giant orange sports coupe among skyscrapers.
[CHARACTER: MISHA] at a tiny kiosk with sign "ХОЗТОВАРЫ" holding a simple straw broom with a red elastic band, determined face.
Wide panoramic shot, 20mm, warm orange-pink sky.
[STYLE] [SCALE RULE]
Negative: [NEGATIVE]
```

**IMG-13 · Гигантский веник падает**
```
Ground-level shot on a parking-garage roof: a gigantic straw broom with the same red elastic band, 120 m tall, tipping over, its huge bristle head sweeping across the roof in a cloud of straw and dust; [CHARACTER: MISHA] flying out of frame like a cartoon star, arms and legs spread, screaming, safe and comedic.
Extreme wide 14mm, motion blur on straw, sunset backlight.
[STYLE] [SCALE RULE]
Negative: [NEGATIVE]
```

**IMG-14 · Финальный общий план**
```
Aerial wide shot of the whole city at sunset with five giant objects in one frame: the mint-green coffee cup, the smartphone sticking out of the mall roof (its screen glowing), the apartment building on the terracotta sofa, the orange sports coupe among skyscrapers, the fallen straw broom with a red band lying across rooftops.
[CHARACTER: MISHA] tiny, landed on the giant phone screen, covered in straw, giving a thumbs up.
Top area of the frame left clean for the title.
[STYLE] [SCALE RULE]
Negative: [NEGATIVE]
```

---

## 6. Video Animation Prompts (image-to-video, по 3–6 с)

Подходят для Kling / Veo / Runway / Hailuo. В каждый промпт добавлять: «Keep [CHARACTER: MISHA] identical to the reference image.»

**VID-1 (кадры 1–3, 5 с, от IMG-1)**
```
Start with an extreme close-up at asphalt level of thick latte foam overflowing the rim of a giant mint-green paper coffee cup and pouring down like a waterfall, glowing droplets in backlight; then a fast dolly-out and crane-up revealing the 15-meter cup in the middle of a city street with a tiny red bus at its base and the tiny hero Misha staring up in shock; end with a fast push-in to his face as shock turns into a sneaky grin. Cinematic motion blur, smooth camera, realistic liquid simulation, heavy viscous coffee. Keep Misha identical to the reference image. Keep the cup the same shape and logo.
```

**VID-2 (кадры 4–7, 5 с, от IMG-2)**
```
Misha takes a small mint-green takeaway coffee cup from a barista and places it on a round marble table on a street terrace; on contact a soft ring ripple of light spreads across the table; camera cuts between macro of steam rising, Misha's eager face, and a pigeon tilting its head; the cup trembles slightly at the end. Natural hand motion, realistic steam, morning sun. Keep Misha identical to the reference image.
```

**VID-3 (кадры 8–9, 4 с, от IMG-3)**
```
The small coffee cup on the street table suddenly grows 100 times in rapid elastic pulses, keeping exactly the same shape, colors and bean logo: the marble table snaps, the striped umbrella flies away, the cup becomes taller than street lamps, cars and two-story buildings; latte sloshes heavily inside and splashes over the rim; the camera flies backward and up to reveal the scale. Misha jumps back laughing. Realistic scale physics, debris, cinematic motion blur.
```

**VID-4 (кадры 10–13, 6 с, от IMG-4)**
```
Slow 180-degree macro orbit around a premium unbranded graphite smartphone on a glass table, light sliding over polished metal edges and sapphire camera lenses, rainbow screen glowing; Misha's hand places it screen-up on the table, then he poses for a fake selfie with a cocky grin; quick rhythmic cuts of camera lens macro and Misha's face. Glossy reflections, crisp product-commercial lighting. Keep Misha identical to the reference image.
```

**VID-5 (кадры 14–15, 5 с, от IMG-5 → IMG-6)**
```
The smartphone grows 100 times in rapid pulses keeping exactly the same design and the tiny scratch on its frame: the glass table snaps in half with cartoony bouncing legs, shelves slide away, the phone fills the store hall, window glass bursts outward in slow motion, the ceiling cracks; cut outside: the camera cranes up as the phone breaks through the mall roof and stands like a glass skyscraper, its screen lighting up with giant notifications. Misha waves from the roof. Dramatic yet comedic destruction, no injuries.
```

**VID-6 (кадры 16–18, 6 с, от IMG-7)**
```
A door opens into a sunlit Scandinavian living room; the camera orbits a plush terracotta bouclé sofa with macro detail of the fabric; Misha flops onto it and bounces happily; a grey cat on the windowsill looks alarmed and hops out onto the balcony ledge. Warm volumetric sunset rays and floating dust. Keep Misha identical to the reference image.
```

**VID-7 (кадры 19–21, 5 с, от IMG-8 → IMG-9)**
```
The sofa grows 100 times keeping the same terracotta bouclé fabric and the yellow smiley cushion: Misha gets squeezed between growing cushions, the smiley cushion slowly pushes toward the camera and fills the entire frame with soft fabric texture; hard cut to an aerial drone shot: a nine-story apartment building sitting on top of the gigantic sofa like a cat on a pillow, a small hand giving a thumbs up from a fifth-floor window; the camera holds still for a comedic pause.
```

**VID-8 (кадры 22–24, 6 с, от IMG-10)**
```
Whip pan into a neon-lit multi-level parking garage at blue hour; camera glides from a macro of the LED headlight along the glossy orange body and past the black wheel (tracking shot), ending on Misha leaning on the roof in sunglasses with a cocky grin; quick cuts: speedometer, car key, sunglasses reflection. Reflections of neon in the paint, wet concrete, rim lighting. Logo-free fictional car. Keep Misha identical to the reference image.
```

**VID-9 (кадры 25–26, 6 с, от IMG-11)**
```
Ground-level camera next to the wheel as the orange sports coupe grows 100 times keeping exactly the same shape, color and the small rim scratch: the wheel rises past the garage pillars, concrete floors crumble like crackers, the car's shadow sweeps over city blocks; the camera rockets straight up until the car is longer than the skyline and taller than glass skyscrapers, birds flying past a building-sized headlight; final low angle: tiny Misha slowly takes off his sunglasses. Epic scale, volumetric haze, deep bass feeling.
```

**VID-10 (кадры 27–28, 6 с, от IMG-12)**
```
Slow 360-degree panorama from a parking-garage rooftop over a chaotic city with giant objects (coffee cup, phone in mall roof, apartment block on sofa, orange car among skyscrapers); Misha buys a simple straw broom with a red elastic band at a small kiosk and stands it bristles-down on the roof, determined; macro of the straw. Sunset light, distant sirens feeling. Keep Misha identical to the reference image.
```

**VID-11 (кадры 29–30, 6 с, от IMG-13 → IMG-14)**
```
The broom grows 100 times keeping the same straw and red band, wobbles, tips over and its gigantic bristle head sweeps across the roof in a cloud of straw; Misha is swept out of the frame like a cartoon star, comedic and safe; the camera flies back into the sky to reveal the whole city at sunset with five giant objects in one frame; tiny Misha lands on the glowing screen of the giant phone covered in straw and gives a thumbs up. Leave top of frame clean for title.
```

---

## 7. Камера, свет, окружение — по сценам

| Сцена | Камера | Свет и окружение | Палитра |
|---|---|---|---|
| 1. Хук | Земля → dolly-out + crane → push-in | Утро, контровое солнце сквозь кофе, мокрый асфальт | Мятный, кофейный, солнечный |
| 2. Кофе | Tracking вдоль стойки, макро, кран вверх | Тёплое утро, полосатая маркиза, пар | Мятный + тёплый крем |
| 3. Телефон | Орбита-макро, резкий откат, дрон вверх | Белые LED-ленты, затем золотой день снаружи | Белый, графит, радужный экран |
| 4. Диван | Облёт, «камера прижата к стене», статичный дрон | Закатные лучи с пылью, затем мягкая дымка | Терракота, дерево, золото |
| 5. Спорткар | Whip pan, tracking вдоль кузова, ракетный кран | Синий час, неон в лаке, дымка над городом | Оранжевый против сине-фиолетового |
| 6. Веник | Панорама 360°, уровень земли, отлёт в небо | Закат, розово-оранжевое небо | Все цвета предметов на тёплом закате |

**Как показывать масштаб.** В каждом росте должны быть три ориентира: что-то ломается у основания (стол, витрина, колонны), предмет перерастает знакомый объект (фонарь, автобус, этаж, небоскрёб), и финальный СОП, где герой — точка.

---

## 8. Как сохранить внешность героя

1. Сначала сгенерировать **character sheet** (раздел 3), выбрать лучший вариант и больше его не менять.
2. Во всех image-генерациях использовать референс персонажа: Character Reference / Omni Reference / «референс лица и одежды», с весом 80–100.
3. Видео делать только **image-to-video** из одобренных стартовых кадров. Text-to-video для кадров с героем не использовать.
4. Блок [CHARACTER: MISHA] вставлять **дословно**. В тексте сцены называть только позу и эмоцию, одежду не описывать заново.
5. В кадре одновременно максимум один герой, чтобы модель не плодила двойников.
6. Проверять по чек-листу: платиновый кок с тёмными корнями, горчичный жилет, лиловое худи, золотая цепочка, белые кроссовки с оранжевой подошвой, часы на левой руке, щербинка в зубах. Если хоть что-то не так, перегенерировать.
7. Для предметов: в промпте роста всегда держать [SCALE RULE] и одну **узнаваемую деталь**: логотип-зерно, царапина на рамке, смайлик на подушке, царапина на диске, красная резинка. По ней зритель видит, что это тот же предмет.

---

## 9. Звук и музыка

| Сцена | Музыка | Ключевые звуки |
|---|---|---|
| 1 | Резкий старт: трэп-оркестр, удар | Бас-удар, плеск, гудок автобуса, whoosh |
| 2 | Лёгкий фанк, на отсчёте затихает | «Пик» оплаты, тики с нарастающим тоном, пауза 0,3 с, «ВУУУМ» роста, хруст, сигнализации |
| 3 | Электро-бит | Хрустальный «дзынь» продукта, треск стекла, скрежет, уведомление-эхо на весь город |
| 4 | Лоунж, на подушке обрывается | «Плюх», пружины, мяу, мягкий рост, приглушённый крик, сверчок в паузе |
| 5 | Эпичный гибрид оркестра и баса | Рык мотора, барабанная дробь, инфрабас роста, город-сигнализация, тромбон «вау-вау-ваа» |
| 6 | Возвращается тема, затем финальный хит | Тики, «ШШШУХ» щётки, крик, мультяшный «дзынь-звёздочка», удар на финальную надпись |

Правила:
- Перед каждым ростом **0,3–0,5 с тишины**. Пауза делает рост громче любого эффекта.
- Звук роста всегда одинаковый, но длиннее и ниже с каждым предметом: зритель узнаёт его и ждёт.
- Под речь музыка приглушается на 8–10 дБ.

---

## 10. Монтаж в CapCut

1. **Проект:** 9:16, 1080×1920, 60 fps. Клипы раскладываются по таймингу из раздела 2.
2. **Склейки:** whip pan, match cut (крышка стакана → магазин; экран → дверь), «вспышка» на росте (1–2 кадра белого). Стандартные «растворения» не использовать.
3. **Скорость:** на росте использовать Speed → Curve «Montage» или «Bullet»: рывок, медленно, рывок.
4. **Тряска:** эффект Shake на 0,2–0,4 с в момент роста, слабо.
5. **Отсчёт:** текст 5…1 жирным шрифтом на всю ширину. Анимация In «Pop»/«Zoom in», цифры по центру кадра (не под интерфейсом справа), на каждой цифре звук «тик».
6. **Счётчик баланса:** текстовая плашка сверху по центру «БАЛАНС: 1 000 000 ₽». Меняется в момент оплаты, анимация «Typewriter» или «Count».
7. **Субтитры:** Auto captions → разбить по 2–5 слов, стиль белый + чёрная обводка, суммы перекрасить в жёлтый. Держать в зоне y 900–1300 и не заходить в правые 120 пикселей.
8. **Громкость:** голос 0 дБ, музыка −18…−20 дБ (с ducking под голос), эффекты −6…−10 дБ. Итоговая громкость около −14 LUFS.
9. **Финал:** надпись «А ЧТО КУПИЛ БЫ ТЫ?» держать 1,5 с, затем короткий удар. Последний кадр без чёрного экрана, чтобы ролик зацикливался.
10. **Обложка:** гигантский стакан над улицей, крошечный Миша, текст «МИЛЛИОН, НО ВСЁ ×100». Ключевое держать в центральной зоне 3:4.

---

## 11. Публикация

- **Название:** «Каждая моя покупка вырастает в 100 раз 😱». Запасной вариант: «Я купил веник за 100 ₽, и это была ошибка».
- **Описание:** «А что купил бы ты? 👇 #мультик #анимация #чтобылобыесли #миллион #юмор».
- **Закреплённый комментарий:** «Какая покупка станет следующей? Самый смешной вариант — в следующей серии».
- Без рекламы азартных игр и кейсов внутри ролика: это главный риск блокировки, который мы уже видели.
