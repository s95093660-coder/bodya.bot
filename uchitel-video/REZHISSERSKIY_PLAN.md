# «Девять из десяти» — режиссёрский пакет, версия 2

Вертикальный ролик 9:16, 1080×1920, 60 с, 30 fps.
Стиль: **плоские графичные персонажи с жирным чёрным контуром внутри объёмной 3D-аудитории**, как в референсе.
Референс: `e511c497-…mp4` (576×1024, 30 fps, 60,7 с).

---

## 0. Что изменено по сравнению с версией 1 и почему

### 0.1 Противоречия, найденные в версии 1
| № | Где | Что было | Чем мешало | Исправление |
|---|---|---|---|---|
| 1 | Стиль (во всех 19 промптах) | «premium stylized 3D cartoon», «Pixar-meets-paper-cutout», «toon-shaded 3D figures» | Генератор делает объёмных пластиковых 3D-человечков, а не графику референса | Гибридный стиль: персонажи — плоская 2D-cel-графика, окружение — 3D |
| 2 | Материал головы | «subsurface scattering», «soft global illumination» на персонажах | Даёт блики, объём, «фарфоровую» кожу | Плоская матово-белая заливка + одна плоская серая тень-полумесяц |
| 3 | Персонажи (29 раз) | «toon 3D man / toon 3D boy» | Прямой приказ строить 3D-модель | «flat 2D cartoon figure with bold black outline» |
| 4 | Контур | «thin crisp black ink outline» | Тонкая линия теряется — графичность пропадает | Жирный ровный контур ≈7 px на всём персонаже, и только на персонажах |
| 5 | Конечности | «rubber-hose arms», «four-finger mitten» | Резиновые руки со сгибами и детальные кисти | Ровные чёрные палки без локтей и коленей, простая варежка (3 пальца + большой) |
| 6 | Негатив | «no flat 2D look» | **Запрещал именно то, что нужно** — главное противоречие | Удалено. В негатив добавлены 3D-персонажи, носы, уши, блики, тонкий контур, контур на окружении |
| 7 | Сцена 10 | Камера облетает Гошу по дуге | Плоская фигура при облёте ломается или вытягивается | Боковая проводка с параллаксом парт |
| 8 | Сцена 13 | Профессор «поворачивается на 180°» | Генератор крутит его как 3D-модель | Мультяшный разворот сменой рисунков: спина → профиль → анфас за 4 кадра |
| 9 | Сцена 19 | «47 учеников + Тоша + Гоша», «49 тук» | Не сходилось с рассадкой 48 + 3 | 48 массовки + Тоша + Гоша = 50 ныряют, 50 «тук»; Савва остаётся |
| 10 | Все сцены | Не было списка, кто в кадре | Генератор дорисовывал лишних людей и вторых профессоров | В каждом промпте строка «IN FRAME ONLY … NOT in frame … No other characters» |
| 11 | Все сцены | Не было ссылки на референсы | Внешность «плавала» между сценами | Строка «REFERENCES: use the attached character reference sheets…» + раздел с промптами референс-листов |

### 0.2 Что сохранено без изменений
- Сюжет «Девять из десяти», 19 сцен, все тайминги (60,0 с) и реплики.
- Ошибка 9 × 10 = 91, насмешки Тоши и Гоши, молчание профессора, мораль, финальный гэг с нырком под парты.
- Ракурсы и движения камеры (кроме сцены 10), звуковые эффекты, музыка, субтитры.
- Объёмная аудитория-амфитеатр, свет, меловая пыль, глубина резкости.

---

## 1. Анализ оригинала (без изменений)

### 1.1 Сюжет и текст (расшифровка с таймкодами)

| Время | Речь (один мужской голос-рассказчик) | Что на экране |
|---|---|---|
| 0.0–4.0 | «Однажды Альберт Эйнштейн специально ошибся на доске перед целым классом.» | 0–2.5: Эйнштейн у доски пишет «9 × 10 = 91» (кадр-хук из будущего). 2.5: наплыв. 2.5–4.3: общий план аудитории-амфитеатра. |
| 4.2–7.0 | «Он подошёл и начал записывать таблицу умножения на 9.» | 4.5: общий план со спины, герой мелкий у доски. 5.0: наплыв. 5.5–7: средний план, черта-заголовок. |
| 7.3–10.2 | «9 умножить на 1 — 9. На 2 — 18.» | Средний план сбоку, строки появляются по одной, между ними полупрозрачные наплывы. |
| 10.5–13.1 | «Так он продолжал, пока не дошёл до последнего примера.» | 11–13: колонка 9×1…9×9 целиком, камера отъезжает. |
| 13.2–15.0 | «9 умножить на 10 — 91.» | 13.5–16: сверхкрупно, панорама по цифрам вниз, рука пишет «10 = 91». |
| 15.6–17.3 | «Весь класс разразился смехом.» | 16–17.5: общий план класса, начинается смех. |
| 17.4–22.5 | «И это тот самый гений, о котором все говорят? Он даже таблицу умножения не знает, — сказал ученик.» | 18–22: ученик с рыжим хохолком и в очках, жёлтая куртка. На 20.5 наплыв. |
| 22.6–25.1 | «Другой добавил: почему его до сих пор держат на работе?» | 22.5–25.5: ученик в оливковой кепке, веснушки, бирюзовая куртка. |
| 25.3–29.5 | «Эйнштейн не…» + рекламная вставка VPN | 26–29.5: чужая рекламная плашка поверх кадра. **Не воспроизводим.** |
| 29.5–30.0 | (тишина, цифровой ноль) | Стык после рекламы. |
| 30.0–35.9 | «Он не произнёс ни слова. Он не исправил ответ и даже не обернулся. Просто стоял с мелом в руке и позволял им смеяться.» | 30–31: крупный план, полуприкрытые глаза. 31–32: наезд на «91». 32–34.5: общий план со спины, герой неподвижен. 35–36: поворот к классу. |
| 36.1–38.2 | «Когда шутки закончились, он указал на доску.» | 36–38: смеющиеся ученики, крупные лица. 38.5: наплыв на доску. |
| 38.4–41.2 | «9 примеров я решил правильно. Никто не похлопал.» | 39–41: средний план, строки таблицы светятся жёлтым. |
| 41.3–45.2 | «Но стоило мне ошибиться один раз — и вам всем сразу нашлось что сказать.» | 41.5–42: притихший класс. 42.5–45: крупно, гневные брови. |
| 45.4–47.8 | «В классе стало тихо. В этом и был весь урок.» | 45.5–47.5: класс с серьёзными лицами. 47.5: общий план доски. |
| 48.0–52.3 | «Можно 9 раз подряд оказаться правым, но люди всё равно запомнят одну ошибку.» | 48–52: доска, строки вспыхивают золотом, «91» остаётся. |
| 52.4–56.5 | «А единственный, кто никогда не ошибается, — тот, кто никогда не выходит к доске.» | 52.5–54: сверхкрупно светящееся «= 91». 54–56.5: серьёзный ученик в очках и сером костюме. |
| 56.5–60.7 | — | Чёрная заставка площадки с громким звуком. **Не воспроизводим.** |

Сюжетная структура:
1. Хук — ошибка.
2. Подготовка — таблица.
3. Ошибка.
4. Насмешка двух учеников.
5. Молчание героя.
6. Разворот и мораль.
7. Тишина.
8. Финальная мысль.
9. Финальный «взгляд» серьёзного ученика.

### 1.2 Персонажи оригинала

Персонажи сделаны как плоская 2D-графика, вклеенная в 3D-окружение. Общий стиль:
- белые идеально круглые головы с толстым чёрным контуром;
- лицо из 3–5 штрихов;
- руки и ноги — тонкие чёрные палки без кистей (кончик рук закруглён).

**Учитель (Эйнштейн).**
- Пропорции: голова около 40 % роста, тело узкое.
- Волосы: белые шипастые лучами во все стороны, со спины похожи на одуванчик.
- Лицо: две пушистые брови-облака, маленькие точечные глаза, густые белые усы-щётка закрывают рот, серые морщины на лбу.
- Одежда: коричневое твидовое пальто до колен с крапом, накладные карманы с тёмной окантовкой, пуговицы, узкий красный галстук.
- Ноги: две чёрные палки.
- Мимика: сосредоточенная (брови сведены), спокойно-усталая (веки полуприкрыты), гневная (брови резко вниз).
- Движения: рука-палка рисует мелом большими дугами, корпус почти не двигается.

**Ученик 1.**
- Рыжий «колпак-хохолок» волос.
- Круглые чёрные очки.
- Горчично-жёлтая куртка.
- Смеётся, зажмурив глаза «><».

**Ученик 2.**
- Оливковая кепка-восьмиклинка.
- Веснушки.
- Бирюзовая куртка.
- Машет руками, широко смеётся.

**Ученик 3.**
- Чёрная стрижка «горшок».
- Тонкие круглые очки, полуприкрытые глаза.
- Серый костюм с галстуком.
- Не смеётся, появляется в финале.

**Массовка.**
- Около 60 одинаковых белых голов.
- 5–6 вариантов «шапок» волос: русые, каштановые, чёрные, рыжие.
- Эмоции: смех «><» со слезами → серьёзные лица-полоски.

### 1.3 Окружение
- **Место:** старинная аудитория-амфитеатр с крутыми рядами.
  - Парты из медового дерева с филёнками.
  - Центральная лестница с тёмно-зелёной дорожкой и жёлтыми кантами.
  - Стены бирюзово-зелёные с ромбическим узором.
  - На задней стене рамки с чертежами геометрии.
  - Деревянный кессонный потолок, латунные лампы.
- **Доска:** длинная, матовая тёмно-зелёная, с бледными следами стёртых формул и деревянной рамой. Под доской деревянная кафедра и паркет.
- **Палитра:** янтарь / мёд / зелёный / бирюзовый, акцент — белый мел.
- **Свет:**
  - тёплый, «вечерний»;
  - контровые солнечные лучи с пылью;
  - лампы с ореолом (bloom);
  - мягкие тени;
  - на доске лёгкая виньетка.

### 1.4 Камера и монтаж
- Около 35 смен плана за 56 с полезного хронометража, то есть смена каждые 1,5–2 с.
- Основная склейка — **мягкий наплыв (cross-dissolve, ~6–10 кадров)**, иногда с «призраком» предыдущего кадра. Жёстких склеек мало, поэтому детектор сцен их не находит.
- Постоянное медленное движение камеры в каждом плане: наезды, отъезды, боковые проводки. Статичных кадров нет.
- Приёмы:
  - сверхкрупные проводки по цифрам на доске;
  - «вспышка» верных строк золотым свечением;
  - чередование «учитель ↔ класс» по принципу «действие ↔ реакция».

### 1.5 Текст на экране
- Субтитры **по одному слову**, синхронно с речью.
- Белый жирный шрифт с округлыми формами и чёрной обводкой, по центру на высоте ~70 % кадра.
- В оригинале есть водяной знак площадки, рекламная плашка и конечная заставка. **В нашем ролике ничего из этого нет.**

### 1.6 Звук
- Один мужской голос: спокойный, чуть драматичный тембр рассказчика. Реплики учеников читает он же.
- Тихая фоновая музыка под голосом (паузы между фразами около −22 дБ): мягкое пиано или эмбиент.
- Смех толпы на 15–25 с.
- Финальная заставка громкая (−15 дБ).

---

---

## 2. Визуальный стиль (обновлённый)

**Формула: «рисованные человечки в настоящей комнате».** Так устроен и референс: плоские фигурки с толстой обводкой стоят в отрендеренной 3D-аудитории.

### 2.1 Персонажи — плоская 2D-графика
- **Голова:** огромная, идеально круглая, матово-белая (#F4F1EA). Только одна плоская серая тень-полумесяц сбоку. Ни бликов, ни объёма.
- **Контур:** жирный, ровный, чёрный, ≈7 px при ширине 1080, вокруг головы, причёски, одежды, рук и ног.
- **Лицо:** 3–5 штрихов — глаза-точки или черточки, простой рот. Нет носа (у профессора — крошечная дуга), ушей и губ.
- **Конечности:** руки и ноги — тонкие сплошные чёрные палки одной толщины, без локтей и коленей. Кисти — простые белые варежки с контуром.
- **Одежда:** плоские цветные формы с мелким крапом-фактурой и одним плоским тоном тени.
- **Анимация:** как 2D-cel — резкие позы, squash-and-stretch головы, нарисованные формы рта.
  - Ракурсы — это **смена рисунков** (анфас / 3/4 / профиль / спина), а не вращение модели.
  - Фигуры всегда «смотрят» в плоскость камеры.
- **Связь с комнатой:** под каждой фигурой мягкая контактная тень на 3D-полу или парте.

### 2.2 Окружение — объёмное 3D
- **Аудитория:** настоящая перспектива, фактура дуба, ворс дорожки, меловая пыль, лучи солнца с пылью, глубина резкости, тени.
- **Важно:** у окружения **нет** чёрных контуров — контур только у персонажей. Так фигурки читаются как графика.
- **Цвет:** янтарь, мёд, тёмный бирюзовый, лесной зелёный; bloom ламп, лёгкое зерно.

### 2.3 Камера
- Камера свободно двигается в 3D: наезды, отъезды, проводки, подъёмы, перевод фокуса.
- Перспективу и параллакс даёт комната, а персонажи остаются плоскими.
- Облёт персонажа по дуге не используем.

### 2.4 Единый стилевой блок (EN, уже входит в каждый промпт)

```
STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.
```

---

## 3. Character Reference — карточки и промпты референс-листов

### 3.1 Карточки (что должно быть одинаковым в каждом кадре)

| | Профессор Вихрев | Тоша | Гоша | Савва |
|---|---|---|---|---|
| Роль | Учитель, единственный взрослый | Первый насмешник | Второй насмешник | Тихий отличник, герой финала |
| Голова | Белый круг, 40 % роста, 3 серые морщины | Белый круг | Белый круг | Белый круг |
| Причёска | Корона из 14 белых треугольных шипов, «звезда» | Рыжий хохолок-завиток в 3 яруса #F08A24 | Оливковая кепка #6B7340, чёрные пряди у висков | Чёрный глянцевый «горшок» #15171C, ровная чёлка |
| Лицо | Брови-облака с серым фестончатым контуром, глаза-точки, белые усы-«морж» скрывают рот | Чёрные круглые очки с толстой оправой, глаза-точки, широкий рот | 6 веснушек на каждой щеке, глаза-щёлочки | Тонкие серебряные круглые очки, полуприкрытые глаза-черточки, рот-черта |
| Одежда | Пальто до колен #8A5A2E с твидовым крапом, карманы с окантовкой #4A2E18, 4 пуговицы, кирпичный галстук #B33A2A | Горчичная куртка #E2B43A, тёмный воротник, белая рубашка | Бирюзовая куртка #1F8C8C, лаймовая полоса молнии | Угольный костюм-тройка #4A4E55, тёмно-синий галстук |
| Атрибут | Мел в правой руке всегда | — | — | Зелёная тетрадь и карандаш на парте |
| Место | У доски | 3-й ряд, справа у прохода | 2-й ряд, слева от прохода | 1-й ряд, центр, один |
| Мимика | Сосредоточенность, спокойствие, строгость, бодрая улыбка, усталый вздох | «о» → хохот «><» со слезами → вина | Ухмылка → хохот → кепку на глаза | Всегда невозмутим, никогда не смеётся |
| Голос | Низкий тёплый хрипловатый баритон, медленно | Ломающийся тенор, ехидно | Гнусаво, громко | Молчит |

**Массовка:**
- Ровно 48 учеников: 6 рядов по 8, по 4 с каждой стороны прохода. Видны только голова и плечи над партой.
- 6 форм волос и 6 цветов курток.
- Все места заняты. Никто не встаёт, не уходит и не пересаживается.

### 3.2 Промпты референс-листов (EN)
Генерировать **до сцен**. Выбрать по одному лучшему листу на персонажа и прикладывать как image-reference к каждой сцене, где он есть.

### Профессор Вихрев

```
Character reference sheet, flat 2D cartoon style exactly like cel animation: huge perfectly round matte-white head, bold uniform black outline about 7 px, extremely simple ink-stroke face, thin solid black stick limbs, simple white mitten hands, flat colors with one flat grey shadow tone, no 3D shading. Plain warm light-grey background (#D9D4CC), no environment. Layout in one 9:16 image: top row — full-body turnaround FRONT, THREE-QUARTER, PROFILE, BACK, all the same height and scale; bottom row — 5 head close-ups with expressions: neutral calm, concentrated (cloud eyebrows pulled together), half-closed calm eyes, stern (eyebrows down, mustache up), tired sigh (eyebrows raised in a little roof shape). Same drawing, same outline, same colors in every view. No text labels, no watermark.

PROFESSOR VIKHREV (the only adult in the film, the teacher), flat 2D cartoon figure with bold black outline: head is a huge perfect white circle, 40% of his total height, with three thin grey wrinkle lines on the forehead; hair: a white spiky crown of 14 sharp triangular spikes radiating up and out around the top and sides of the head circle, outlined in black, like a white starburst; eyebrows: two fluffy white cloud shapes with grey scalloped outline; eyes: two small black dots (short black lines when calm or half-closed); mustache: a big white bushy scalloped walrus mustache shape with black outline, covering the mouth; when he speaks only a small black oval opens under it; no nose except a tiny curved line. Body: a flat knee-length caramel-brown (#8A5A2E) coat shape with fine dark tweed flecks, two square patch pockets with dark-brown (#4A2E18) trim, four small round buttons, a white collar triangle and a narrow brick-red (#B33A2A) tie; arms are thin solid black sticks with white mitten hands; legs are two thin solid black sticks with small dark-brown oval shoes. Always holds one white chalk stick in his right hand. Calm, upright, writes with whole-arm arcs.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Тоша

```
Character reference sheet, flat 2D cartoon style exactly like cel animation: huge perfectly round matte-white head, bold uniform black outline about 7 px, extremely simple ink-stroke face, thin solid black stick limbs, simple white mitten hands, flat colors with one flat grey shadow tone, no 3D shading. Plain warm light-grey background (#D9D4CC), no environment. Layout in one 9:16 image: top row — full-body turnaround FRONT, THREE-QUARTER, PROFILE, BACK, all the same height and scale; bottom row — 5 head close-ups with expressions: mock surprise with 'o' mouth, laughing hard with '><' squeezed eyes and tear drops and wide D-shaped mouth, sarcastic grin, talking, guilty flat-line mouth with averted eyes. Same drawing, same outline, same colors in every view. No text labels, no watermark.

TOSHA (student, first mocker), flat 2D cartoon figure with bold black outline: huge round flat white head; on top a tall carrot-orange (#F08A24) hair tuft shaped like a three-layer swirl cap, outlined in black; round black thick-rimmed glasses drawn as two black rings with dot eyes inside; simple wide mouth; flat mustard-yellow (#E2B43A) zip jacket with darker mustard collar and a white shirt triangle; thin black stick arms, white mitten hands. Sits in row 3, right seat next to the central aisle.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Гоша

```
Character reference sheet, flat 2D cartoon style exactly like cel animation: huge perfectly round matte-white head, bold uniform black outline about 7 px, extremely simple ink-stroke face, thin solid black stick limbs, simple white mitten hands, flat colors with one flat grey shadow tone, no 3D shading. Plain warm light-grey background (#D9D4CC), no environment. Layout in one 9:16 image: top row — full-body turnaround FRONT, THREE-QUARTER, PROFILE, BACK, all the same height and scale; bottom row — 5 head close-ups with expressions: sly squinting grin, laughing hard with '><' eyes and wide mouth, shouting with open mouth, embarrassed pulling the cap down over his eyes, neutral. Same drawing, same outline, same colors in every view. No text labels, no watermark.

GOSHA (student, second mocker), flat 2D cartoon figure with bold black outline: huge round flat white head; flat olive-green (#6B7340) newsboy cap with a short brim, worn straight, small black hair tufts at the temples; six orange-brown freckle dots on each cheek; small squinting line eyes; simple mouth; flat teal (#1F8C8C) jacket with a lime zipper stripe and white collar; thin black stick arms, white mitten hands. Sits in row 2, left of the central aisle.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Савва

```
Character reference sheet, flat 2D cartoon style exactly like cel animation: huge perfectly round matte-white head, bold uniform black outline about 7 px, extremely simple ink-stroke face, thin solid black stick limbs, simple white mitten hands, flat colors with one flat grey shadow tone, no 3D shading. Plain warm light-grey background (#D9D4CC), no environment. Layout in one 9:16 image: top row — full-body turnaround FRONT, THREE-QUARTER, PROFILE, BACK, all the same height and scale; bottom row — 5 head close-ups with expressions: neutral calm half-lidded, adjusting glasses with one mitten hand, one slow serious nod, slightly raised eyebrow, only glasses and hair peeking over a desk edge. Same drawing, same outline, same colors in every view. No text labels, no watermark.

SAVVA (quiet straight-A student), flat 2D cartoon figure with bold black outline: huge round flat white head; glossy black (#15171C) bowl-cut hair shape with a perfectly straight fringe; thin round silver-wire glasses drawn as two thin grey rings; calm half-lidded line eyes; small straight line mouth; flat charcoal-grey (#4A4E55) suit with vest, white shirt triangle, dark navy tie; a closed green notebook and a pencil on his desk. Sits alone at the front-row center desk. Never laughs.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Массовка (лист 12 типажей)

```
Crowd reference sheet, flat 2D cartoon style: 12 seated student busts (head and shoulders) in a 4x3 grid on a plain warm light-grey background, each a huge perfectly round flat white head with bold uniform black outline, dot eyes, simple mouth, thin black stick arms. Exactly these hair shapes, two of each: honey-blond bowl, chestnut bowl, black bowl, ginger bun, light-brown side part, ash-grey knit cap. Jackets: mustard, rust, navy, moss green, plum, grey. Top row neutral faces, middle row laughing with '><' eyes and tears, bottom row serious flat-line mouths. No text, no watermark.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

---

## 4. Референс аудитории (EN)
Три изображения без людей. Используются как image-reference для фона и как стартовые кадры image-to-video.

### Вид A — от доски на ряды

```
Environment reference, no characters at all, empty room. Fully 3D physically based cinematic render, vertical 9:16, 1080x1920. SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections. VIEW A: camera at the chalkboard looking up the six tiered rows, central green carpet aisle leading to a door at the back, every desk empty. Golden late-afternoon sunbeams from the left with dust motes, four glowing brass pendant lamps, warm amber and teal grade, depth of field. No people, no text, no watermark, no logo.
```

### Вид B — с последнего ряда на доску

```
Environment reference, no characters, empty room. Fully 3D physically based cinematic render, vertical 9:16, 1080x1920. SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections. VIEW B: camera from the top of the last row looking down the central aisle toward the long forest-green chalkboard, teacher's oak desk and polished parquet in front of it; the chalkboard is EMPTY except faint erased smudges. Golden sunbeams with dust motes, glowing brass pendant lamps. No people, no text, no watermark, no logo.
```

### Доска крупно (пустая, для наложения мела)

```
Prop reference, no characters: frontal view of the long matte forest-green chalkboard in the same classroom, wooden frame, chalk tray with a felt eraser and three chalk pieces, faint erased smudges and ghost formulas, warm side light from the left, chalk dust in the air, fully 3D physically based render, vertical 9:16. Completely empty board: no digits, no letters, no text, no watermark.
```

---

## 5. Покадровый сценарий и промпты 19 сцен

Каждый промпт самостоятельный, в нём всё:
- стиль;
- аудитория;
- полные описания нужных персонажей;
- точный список, кто в кадре;
- действие, камера, свет, содержимое доски, тайминг;
- негатив.

### Сцена 01 · 0.0–2.6 с (2.6 с) · Хук: 9×10=91

| | |
|---|---|
| Что происходит | Профессор быстро и уверенно пишет на чистой доске «9 × 10 = 91», рука идёт большой дугой, после «91» ставит жирную точку мелом — летят крошки. |
| В кадре | Профессор Вихрев |
| Камера | MCU сбоку-справа, на уровне плеча, профессор в правой трети кадра, доска заполняет фон |
| Движение камеры | Медленный наезд (push-in) 100→112 %, лёгкий дрейф влево вслед за мелом |
| Мимика | Брови-облака сдвинуты, глаза сосредоточенно прищурены, усы чуть подрагивают от усилия. |
| Свет | Тёплый контровой луч из окна слева, мягкий заполняющий от ламп, на доске лёгкий блик. |
| Фон | Зелёная доска крупно, низ — край деревянного желоба для мела. |
| Текст на экране | Пословные субтитры: ОДНАЖДЫ / ПРОФЕССОР / ВИХРЕВ / НАРОЧНО / ОШИБСЯ |
| Реплика | Рассказчик: «Однажды профессор Вихрев нарочно ошибся у доски…» |
| Звуки | Скрип и стук мела (4 удара), шорох крошек; музыка — тихий пиано-ostinato стартует с первого кадра. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 01 of 19, duration 2.6 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

PROFESSOR VIKHREV (the only adult in the film, the teacher), flat 2D cartoon figure with bold black outline: head is a huge perfect white circle, 40% of his total height, with three thin grey wrinkle lines on the forehead; hair: a white spiky crown of 14 sharp triangular spikes radiating up and out around the top and sides of the head circle, outlined in black, like a white starburst; eyebrows: two fluffy white cloud shapes with grey scalloped outline; eyes: two small black dots (short black lines when calm or half-closed); mustache: a big white bushy scalloped walrus mustache shape with black outline, covering the mouth; when he speaks only a small black oval opens under it; no nose except a tiny curved line. Body: a flat knee-length caramel-brown (#8A5A2E) coat shape with fine dark tweed flecks, two square patch pockets with dark-brown (#4A2E18) trim, four small round buttons, a white collar triangle and a narrow brick-red (#B33A2A) tie; arms are thin solid black sticks with white mitten hands; legs are two thin solid black sticks with small dark-brown oval shoes. Always holds one white chalk stick in his right hand. Calm, upright, writes with whole-arm arcs.

IN FRAME ONLY: Professor Vikhrev. NOT in frame: Tosha, Gosha, Savva. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: Professor Vikhrev, drawn in his right-facing three-quarter view, quickly writes on an empty chalkboard with big confident full-arm arcs of his black stick arm, finishing with a firm chalk dot that sends small chalk crumbs flying in 3D. His cloud eyebrows pull together, dot eyes narrowed into short lines, the mustache shape twitches with effort.

CAMERA: Medium close-up from his right side at shoulder height, professor in the right third of frame, chalkboard filling the background; slow push-in from 100% to 112% with a slight drift following the chalk. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: Warm golden rim light from the window on the left, soft fill from brass pendant lamps, subtle sheen on the chalkboard. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): '9 x 10 = 91' being written stroke by stroke during the shot, nothing else on the board.

TIMING: the action fills the full 2.6 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 02 · 2.6–4.3 с (1.7 с) · Перед всем классом

| | |
|---|---|
| Что происходит | Ученики заинтересованно поднимают головы, кто-то перестаёт писать, двое поворачиваются друг к другу. Савва в первом ряду аккуратно кладёт карандаш. |
| В кадре | Профессор (спина, мягкий передний план), весь класс 48 + Тоша, Гоша, Савва |
| Камера | Общий план из-за плеча профессора у доски на класс-амфитеатр, камера на уровне глаз первого ряда |
| Движение камеры | Плавный отъезд назад и вверх (crane-up) — раскрывается весь амфитеатр |
| Мимика | Нейтральное любопытство, глаза-точки следят за доской. |
| Свет | Солнечные лучи из окна идут диагонально через ряды, пыль в лучах, лампы светятся. |
| Фон | Шесть рядов парт, зелёная ковровая дорожка в проходе, постеры геометрии на задней стене. |
| Текст на экране | ПРЯМО / ПЕРЕД / ВСЕМ / КЛАССОМ |
| Реплика | «…прямо перед всем классом.» |
| Звуки | Лёгкий гул класса, скрип парты, шелест тетрадей. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 02 of 19, duration 1.7 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

PROFESSOR VIKHREV (the only adult in the film, the teacher), flat 2D cartoon figure with bold black outline: head is a huge perfect white circle, 40% of his total height, with three thin grey wrinkle lines on the forehead; hair: a white spiky crown of 14 sharp triangular spikes radiating up and out around the top and sides of the head circle, outlined in black, like a white starburst; eyebrows: two fluffy white cloud shapes with grey scalloped outline; eyes: two small black dots (short black lines when calm or half-closed); mustache: a big white bushy scalloped walrus mustache shape with black outline, covering the mouth; when he speaks only a small black oval opens under it; no nose except a tiny curved line. Body: a flat knee-length caramel-brown (#8A5A2E) coat shape with fine dark tweed flecks, two square patch pockets with dark-brown (#4A2E18) trim, four small round buttons, a white collar triangle and a narrow brick-red (#B33A2A) tie; arms are thin solid black sticks with white mitten hands; legs are two thin solid black sticks with small dark-brown oval shoes. Always holds one white chalk stick in his right hand. Calm, upright, writes with whole-arm arcs.

TOSHA (student, first mocker), flat 2D cartoon figure with bold black outline: huge round flat white head; on top a tall carrot-orange (#F08A24) hair tuft shaped like a three-layer swirl cap, outlined in black; round black thick-rimmed glasses drawn as two black rings with dot eyes inside; simple wide mouth; flat mustard-yellow (#E2B43A) zip jacket with darker mustard collar and a white shirt triangle; thin black stick arms, white mitten hands. Sits in row 3, right seat next to the central aisle.

GOSHA (student, second mocker), flat 2D cartoon figure with bold black outline: huge round flat white head; flat olive-green (#6B7340) newsboy cap with a short brim, worn straight, small black hair tufts at the temples; six orange-brown freckle dots on each cheek; small squinting line eyes; simple mouth; flat teal (#1F8C8C) jacket with a lime zipper stripe and white collar; thin black stick arms, white mitten hands. Sits in row 2, left of the central aisle.

SAVVA (quiet straight-A student), flat 2D cartoon figure with bold black outline: huge round flat white head; glossy black (#15171C) bowl-cut hair shape with a perfectly straight fringe; thin round silver-wire glasses drawn as two thin grey rings; calm half-lidded line eyes; small straight line mouth; flat charcoal-grey (#4A4E55) suit with vest, white shirt triangle, dark navy tie; a closed green notebook and a pencil on his desk. Sits alone at the front-row center desk. Never laughs.

CLASS: exactly 48 background students in the same flat 2D cartoon style (round flat white heads, bold black outlines, dot eyes, stick arms), seated in fixed places in 6 tiered rows of 8 (4 on each side of the aisle), only head and shoulders visible above the desks. Hair uses only 6 flat shapes: honey-blond bowl, chestnut bowl, black bowl, ginger bun, light-brown side part, ash-grey knit cap. Jackets only in muted mustard, rust, navy, moss green, plum and grey. Every seat is filled; nobody enters, leaves, stands up or changes seat; no teacher-like adults among them.

IN FRAME ONLY: Professor Vikhrev, Tosha, Gosha, Savva, plus the 48 fixed background students. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: All students look up with mild curiosity, a few stop writing, two students turn to each other; Savva in the front row neatly puts his pencil down. The professor's back is a soft out-of-focus silhouette in the foreground.

CAMERA: Wide establishing shot over the professor's shoulder from the chalkboard toward the tiered classroom, eye level of the front row; smooth dolly-back combined with a gentle crane-up revealing the whole amphitheater. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: Diagonal golden sunbeams cutting across the rows with dust motes, glowing brass pendant lamps, warm bounce from the oak desks. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): not visible in this shot.

TIMING: the action fills the full 1.7 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 03 · 4.3–5.6 с (1.3 с) · Он подошёл к доске

| | |
|---|---|
| Что происходит | Профессор неторопливо проходит 4 шага к доске, стирает старые формулы одним движением тряпки, кладёт тряпку в желоб. |
| В кадре | Профессор (со спины, мелкий в кадре) |
| Камера | Общий план со спины из прохода между партами, профессор по центру нижней трети, доска сверху |
| Движение камеры | Камера медленно идёт вперёд за профессором (follow dolly) |
| Мимика | Не видно (спина); волосы-вихрь чуть пружинят на каждом шаге. |
| Свет | Пол паркета блестит, луч солнца ложится полосой на доску. |
| Фон | Пустая доска с бледными разводами старых формул. |
| Текст на экране | ОН / ПОДОШЁЛ / К ДОСКЕ |
| Реплика | «Он подошёл к доске…» |
| Звуки | Шаги по паркету (4), шорох тряпки по доске. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 03 of 19, duration 1.3 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

PROFESSOR VIKHREV (the only adult in the film, the teacher), flat 2D cartoon figure with bold black outline: head is a huge perfect white circle, 40% of his total height, with three thin grey wrinkle lines on the forehead; hair: a white spiky crown of 14 sharp triangular spikes radiating up and out around the top and sides of the head circle, outlined in black, like a white starburst; eyebrows: two fluffy white cloud shapes with grey scalloped outline; eyes: two small black dots (short black lines when calm or half-closed); mustache: a big white bushy scalloped walrus mustache shape with black outline, covering the mouth; when he speaks only a small black oval opens under it; no nose except a tiny curved line. Body: a flat knee-length caramel-brown (#8A5A2E) coat shape with fine dark tweed flecks, two square patch pockets with dark-brown (#4A2E18) trim, four small round buttons, a white collar triangle and a narrow brick-red (#B33A2A) tie; arms are thin solid black sticks with white mitten hands; legs are two thin solid black sticks with small dark-brown oval shoes. Always holds one white chalk stick in his right hand. Calm, upright, writes with whole-arm arcs.

IN FRAME ONLY: Professor Vikhrev. NOT in frame: Tosha, Gosha, Savva. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: The professor walks four slow steps toward the chalkboard, his whirlwind hair bouncing slightly with each step; he wipes away faint old formulas with one sweep of the felt eraser and puts it back in the chalk tray.

CAMERA: Wide shot from behind, from the central aisle between the front desks; professor small in the lower-center third, chalkboard filling the upper frame; slow follow dolly forward. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: Polished parquet reflects warm light, a stripe of sunlight falls across the board. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): only faint erased smudges, which disappear under the eraser.

TIMING: the action fills the full 1.3 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 04 · 5.6–7.2 с (1.6 с) · Начал писать таблицу на 9

| | |
|---|---|
| Что происходит | Профессор поднимает руку и проводит короткую горизонтальную черту-заголовок в левом верхнем углу доски, затем отводит мел и на долю секунды задумывается. |
| В кадре | Профессор |
| Камера | MCU слева-снизу (лёгкий низкий ракурс), профессор справа, рука с мелом тянется в левый верхний угол |
| Движение камеры | Небольшой подъём камеры (pedestal up) вслед за рукой |
| Мимика | Спокойный, чуть приподнятая бровь, «учительская» уверенность. |
| Свет | Тёплый ключевой свет справа сверху, лёгкая тень руки на доске. |
| Фон | Пустая доска. |
| Текст на экране | И НАЧАЛ / ПИСАТЬ / ТАБЛИЦУ / НА ДЕВЯТЬ |
| Реплика | «…и начал писать таблицу умножения на девять.» |
| Звуки | Длинный скрип мела по черте. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 04 of 19, duration 1.6 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

PROFESSOR VIKHREV (the only adult in the film, the teacher), flat 2D cartoon figure with bold black outline: head is a huge perfect white circle, 40% of his total height, with three thin grey wrinkle lines on the forehead; hair: a white spiky crown of 14 sharp triangular spikes radiating up and out around the top and sides of the head circle, outlined in black, like a white starburst; eyebrows: two fluffy white cloud shapes with grey scalloped outline; eyes: two small black dots (short black lines when calm or half-closed); mustache: a big white bushy scalloped walrus mustache shape with black outline, covering the mouth; when he speaks only a small black oval opens under it; no nose except a tiny curved line. Body: a flat knee-length caramel-brown (#8A5A2E) coat shape with fine dark tweed flecks, two square patch pockets with dark-brown (#4A2E18) trim, four small round buttons, a white collar triangle and a narrow brick-red (#B33A2A) tie; arms are thin solid black sticks with white mitten hands; legs are two thin solid black sticks with small dark-brown oval shoes. Always holds one white chalk stick in his right hand. Calm, upright, writes with whole-arm arcs.

IN FRAME ONLY: Professor Vikhrev. NOT in frame: Tosha, Gosha, Savva. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: The professor raises his long stick arm and draws a short horizontal header line in the upper-left corner of the board, then lifts the chalk away and pauses for a split second with one eyebrow raised in calm teacher confidence.

CAMERA: Medium close-up from his left at nearly eye level (very slightly low), professor drawn in left-facing three-quarter view on the right side of frame, his arm reaching to the upper-left; gentle pedestal-up following the hand. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: Warm key light from upper right, soft shadow of his arm on the chalkboard. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): a single short horizontal chalk line in the upper-left corner, nothing else.

TIMING: the action fills the full 1.6 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 05 · 7.2–10.4 с (3.2 с) · 9×1=9, 9×2=18

| | |
|---|---|
| Что происходит | Профессор пишет «9 × 1 = 9», проговаривая губами под усами, кивает себе; затем «9 × 2 = 18». Между строками — мягкий растворяющийся переход (ghost dissolve 6 кадров). |
| В кадре | Профессор |
| Камера | MS сбоку, доска слева 2/3 кадра, профессор справа по пояс |
| Движение камеры | Статичная позиция с лёгким «дыханием» камеры; две коротких наплывных склейки-таймлапса внутри шота |
| Мимика | Довольная полуулыбка (усы приподнимаются), глаза полуприкрыты. |
| Свет | Ровный тёплый свет, в воздухе медленная меловая пыль. |
| Фон | Доска с заголовочной чертой. |
| Текст на экране | ДЕВЯТЬЮ / ОДИН — / ДЕВЯТЬ / ДЕВЯТЬЮ / ДВА — / ВОСЕМНАДЦАТЬ |
| Реплика | «Девятью один — девять. Девятью два — восемнадцать.» |
| Звуки | Скрип мела на каждую цифру, мягкий «тук» на знаке «=». |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 05 of 19, duration 3.2 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

PROFESSOR VIKHREV (the only adult in the film, the teacher), flat 2D cartoon figure with bold black outline: head is a huge perfect white circle, 40% of his total height, with three thin grey wrinkle lines on the forehead; hair: a white spiky crown of 14 sharp triangular spikes radiating up and out around the top and sides of the head circle, outlined in black, like a white starburst; eyebrows: two fluffy white cloud shapes with grey scalloped outline; eyes: two small black dots (short black lines when calm or half-closed); mustache: a big white bushy scalloped walrus mustache shape with black outline, covering the mouth; when he speaks only a small black oval opens under it; no nose except a tiny curved line. Body: a flat knee-length caramel-brown (#8A5A2E) coat shape with fine dark tweed flecks, two square patch pockets with dark-brown (#4A2E18) trim, four small round buttons, a white collar triangle and a narrow brick-red (#B33A2A) tie; arms are thin solid black sticks with white mitten hands; legs are two thin solid black sticks with small dark-brown oval shoes. Always holds one white chalk stick in his right hand. Calm, upright, writes with whole-arm arcs.

IN FRAME ONLY: Professor Vikhrev. NOT in frame: Tosha, Gosha, Savva. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: The professor writes the first two lines of the multiplication table, silently mouthing the numbers under his mustache and giving himself a small satisfied nod after each line; between the lines a soft 6-frame ghost dissolve acts as a time-lapse.

CAMERA: Medium shot from the side: chalkboard occupies the left two thirds, professor waist-up on the right; locked-off with subtle handheld breathing. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: Even warm light, slow floating chalk dust in the air. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): header line, then '9 x 1 = 9', then '9 x 2 = 18' appearing in that order.

TIMING: the action fills the full 3.2 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 06 · 10.4–13.0 с (2.6 с) · Строчка за строчкой

| | |
|---|---|
| Что происходит | Колонка растёт: 9×3=27 … 9×9=81. Профессор между наплывами слегка перемещается вниз по доске, мел становится короче. |
| В кадре | Профессор |
| Камера | Общий план доски фронтально, профессор маленький справа у края |
| Движение камеры | Таймлапс: 7 быстрых наплывов (по ~0,35 с), камера медленно отъезжает, чтобы вошла вся колонка |
| Мимика | Ровная сосредоточенность. |
| Свет | Луч солнца медленно смещается по доске (передаёт течение времени). |
| Фон | Доска с растущей колонкой. |
| Текст на экране | И ТАК / СТРОЧКА / ЗА СТРОЧКОЙ / ДО ПОСЛЕДНЕГО / ПРИМЕРА |
| Реплика | «И так строчка за строчкой — до самого последнего примера.» |
| Звуки | Ускоренный ритмичный стук мела (в такт музыке), лёгкие «вжух» на наплывах. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 06 of 19, duration 2.6 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

PROFESSOR VIKHREV (the only adult in the film, the teacher), flat 2D cartoon figure with bold black outline: head is a huge perfect white circle, 40% of his total height, with three thin grey wrinkle lines on the forehead; hair: a white spiky crown of 14 sharp triangular spikes radiating up and out around the top and sides of the head circle, outlined in black, like a white starburst; eyebrows: two fluffy white cloud shapes with grey scalloped outline; eyes: two small black dots (short black lines when calm or half-closed); mustache: a big white bushy scalloped walrus mustache shape with black outline, covering the mouth; when he speaks only a small black oval opens under it; no nose except a tiny curved line. Body: a flat knee-length caramel-brown (#8A5A2E) coat shape with fine dark tweed flecks, two square patch pockets with dark-brown (#4A2E18) trim, four small round buttons, a white collar triangle and a narrow brick-red (#B33A2A) tie; arms are thin solid black sticks with white mitten hands; legs are two thin solid black sticks with small dark-brown oval shoes. Always holds one white chalk stick in his right hand. Calm, upright, writes with whole-arm arcs.

IN FRAME ONLY: Professor Vikhrev. NOT in frame: Tosha, Gosha, Savva. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: Time-lapse of the professor filling the column line by line from '9 x 3 = 27' to '9 x 9 = 81'; between quick dissolves he shifts lower along the board and his chalk becomes visibly shorter.

CAMERA: Wide frontal shot of the chalkboard, professor small at the right edge; slow dolly-out so the full column fits; seven quick dissolves about 0.35 s each. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: A sunbeam slowly slides across the board to show time passing. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): the column grows: '9 x 1 = 9', '9 x 2 = 18', '9 x 3 = 27', '9 x 4 = 36', '9 x 5 = 45', '9 x 6 = 54', '9 x 7 = 63', '9 x 8 = 72', '9 x 9 = 81'.

TIMING: the action fills the full 2.6 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 07 · 13.0–15.4 с (2.4 с) · 9×10 = 91 (крупно)

| | |
|---|---|
| Что происходит | Рука выводит «9 × 10 =», микропауза 10 кадров, затем решительно «91». Мел крошится, крошки сыплются в желоб. |
| В кадре | Только рука профессора с мелом |
| Камера | ECU цифр, камера почти параллельна доске |
| Движение камеры | Боковой трекинг вниз по колонке (72 → 81 → новая строка) и стоп-наезд на «91» |
| Мимика | — |
| Свет | Контрастный тёплый боковой свет подчёркивает фактуру мела. |
| Фон | Фактура доски, цифры заполняют кадр. |
| Текст на экране | ДЕВЯТЬЮ / ДЕСЯТЬ… / ДЕВЯНОСТО / ОДИН |
| Реплика | «Девятью десять… девяносто один.» |
| Звуки | Музыка обрывается на «91» (стоп-тишина 0,4 с), громкий сухой «тук» мела. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 07 of 19, duration 2.4 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

PROFESSOR VIKHREV (the only adult in the film, the teacher), flat 2D cartoon figure with bold black outline: head is a huge perfect white circle, 40% of his total height, with three thin grey wrinkle lines on the forehead; hair: a white spiky crown of 14 sharp triangular spikes radiating up and out around the top and sides of the head circle, outlined in black, like a white starburst; eyebrows: two fluffy white cloud shapes with grey scalloped outline; eyes: two small black dots (short black lines when calm or half-closed); mustache: a big white bushy scalloped walrus mustache shape with black outline, covering the mouth; when he speaks only a small black oval opens under it; no nose except a tiny curved line. Body: a flat knee-length caramel-brown (#8A5A2E) coat shape with fine dark tweed flecks, two square patch pockets with dark-brown (#4A2E18) trim, four small round buttons, a white collar triangle and a narrow brick-red (#B33A2A) tie; arms are thin solid black sticks with white mitten hands; legs are two thin solid black sticks with small dark-brown oval shoes. Always holds one white chalk stick in his right hand. Calm, upright, writes with whole-arm arcs.

IN FRAME ONLY: Professor Vikhrev. NOT in frame: Tosha, Gosha, Savva. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: Extreme close-up of the professor's simple white mitten hand holding chalk: it writes '9 x 10 =' then pauses for a beat, then decisively writes '91'; the chalk crumbles and crumbs fall into the tray.

CAMERA: Extreme close-up nearly parallel to the board; lateral tracking down the column past '72' and '81' to the new line, ending in a quick push-in that stops on '91'. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: Contrasty warm side light revealing chalk texture and powder. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): large in frame: '9 x 8 = 72', '9 x 9 = 81', and the new line '9 x 10 = 91' being written.

TIMING: the action fills the full 2.4 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 08 · 15.4–17.4 с (2.0 с) · Класс взорвался смехом

| | |
|---|---|
| Что происходит | 0,4 с тишины: все замерли с открытыми ртами. Затем смех прокатывается волной с первых рядов к последним: ученики откидываются, стучат кулаками по партам, двое падают лбом на парту. Савва не смеётся — только поправляет очки. |
| В кадре | Весь класс, Тоша, Гоша, Савва |
| Камера | Общий план из-за доски на амфитеатр (как сцена 2), чуть ниже |
| Движение камеры | Резкий микро-наезд (snap zoom 100→108 %) на старте смеха, затем лёгкая тряска |
| Мимика | Глаза-«><» зажмурены, рты огромные D-образные, слёзы-капли. |
| Свет | Как в сцене 2, тёплый. |
| Фон | Амфитеатр. |
| Текст на экране | КЛАСС / ВЗОРВАЛСЯ / ОТ ХОХОТА |
| Реплика | «Класс взорвался от хохота.» |
| Звуки | Пауза → взрыв смеха толпы (нарастание 0,3 с), стук кулаков по партам. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 08 of 19, duration 2.0 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

TOSHA (student, first mocker), flat 2D cartoon figure with bold black outline: huge round flat white head; on top a tall carrot-orange (#F08A24) hair tuft shaped like a three-layer swirl cap, outlined in black; round black thick-rimmed glasses drawn as two black rings with dot eyes inside; simple wide mouth; flat mustard-yellow (#E2B43A) zip jacket with darker mustard collar and a white shirt triangle; thin black stick arms, white mitten hands. Sits in row 3, right seat next to the central aisle.

GOSHA (student, second mocker), flat 2D cartoon figure with bold black outline: huge round flat white head; flat olive-green (#6B7340) newsboy cap with a short brim, worn straight, small black hair tufts at the temples; six orange-brown freckle dots on each cheek; small squinting line eyes; simple mouth; flat teal (#1F8C8C) jacket with a lime zipper stripe and white collar; thin black stick arms, white mitten hands. Sits in row 2, left of the central aisle.

SAVVA (quiet straight-A student), flat 2D cartoon figure with bold black outline: huge round flat white head; glossy black (#15171C) bowl-cut hair shape with a perfectly straight fringe; thin round silver-wire glasses drawn as two thin grey rings; calm half-lidded line eyes; small straight line mouth; flat charcoal-grey (#4A4E55) suit with vest, white shirt triangle, dark navy tie; a closed green notebook and a pencil on his desk. Sits alone at the front-row center desk. Never laughs.

CLASS: exactly 48 background students in the same flat 2D cartoon style (round flat white heads, bold black outlines, dot eyes, stick arms), seated in fixed places in 6 tiered rows of 8 (4 on each side of the aisle), only head and shoulders visible above the desks. Hair uses only 6 flat shapes: honey-blond bowl, chestnut bowl, black bowl, ginger bun, light-brown side part, ash-grey knit cap. Jackets only in muted mustard, rust, navy, moss green, plum and grey. Every seat is filled; nobody enters, leaves, stands up or changes seat; no teacher-like adults among them.

IN FRAME ONLY: Tosha, Gosha, Savva, plus the 48 fixed background students. NOT in frame: Professor Vikhrev. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: For 0.4 s everyone freezes with open mouths, then laughter rolls like a wave from the front rows to the back: students throw their heads back with squeezed '><' eyes, huge D-shaped mouths and tear drops, pound fists on desks, two students bump their foreheads on their desks. Savva in the front row does not laugh; he only adjusts his glasses.

CAMERA: Wide shot from the chalkboard toward the tiered class, slightly lower than eye level; a snap zoom from 100% to 108% at the laughter onset, then subtle camera shake. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: Warm amber pendant light and golden sunbeams with dust motes. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): not visible.

TIMING: the action fills the full 2.0 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 09 · 17.4–22.4 с (5.0 с) · Тоша: «Это и есть тот гений?»

| | |
|---|---|
| Что происходит | Тоша привстаёт, тычет пальцем в сторону доски, на «гений» делает широкий жест руками, на «не знает!» хлопает ладонью по парте и складывается от смеха. |
| В кадре | Тоша крупно, на фоне смеющиеся ученики |
| Камера | MCU Тоши спереди-снизу, Тоша по центру, фон — 2 ряда смеющихся |
| Движение камеры | Медленный наезд; на «не знает!» — быстрый whip-pan-акцент на 4 кадра |
| Мимика | Сначала удивлённые круглые глаза за очками и открытый рот «о», затем зажмуренный хохот, слёзы. |
| Свет | Тёплый ключевой спереди, фон в мягком боке. |
| Фон | Смеющиеся ученики за ним, размыты. |
| Текст на экране | ЭТО / И ЕСТЬ / ТОТ САМЫЙ / ГЕНИЙ?! / ОН ТАБЛИЦУ / НЕ ЗНАЕТ! |
| Реплика | Тоша (ломающийся подростковый тенор, ехидно): «Это и есть тот самый гений, про которого все говорят? Он таблицу умножения не знает!» |
| Звуки | Фоновый смех ниже на −8 дБ, шлепок ладонью по парте. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 09 of 19, duration 5.0 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

TOSHA (student, first mocker), flat 2D cartoon figure with bold black outline: huge round flat white head; on top a tall carrot-orange (#F08A24) hair tuft shaped like a three-layer swirl cap, outlined in black; round black thick-rimmed glasses drawn as two black rings with dot eyes inside; simple wide mouth; flat mustard-yellow (#E2B43A) zip jacket with darker mustard collar and a white shirt triangle; thin black stick arms, white mitten hands. Sits in row 3, right seat next to the central aisle.

CLASS: exactly 48 background students in the same flat 2D cartoon style (round flat white heads, bold black outlines, dot eyes, stick arms), seated in fixed places in 6 tiered rows of 8 (4 on each side of the aisle), only head and shoulders visible above the desks. Hair uses only 6 flat shapes: honey-blond bowl, chestnut bowl, black bowl, ginger bun, light-brown side part, ash-grey knit cap. Jackets only in muted mustard, rust, navy, moss green, plum and grey. Every seat is filled; nobody enters, leaves, stands up or changes seat; no teacher-like adults among them.

IN FRAME ONLY: Tosha, plus the 48 fixed background students. NOT in frame: Professor Vikhrev, Gosha, Savva. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: Tosha half-rises from his seat and points toward the chalkboard; at first his eyes are wide behind his thick glasses with an 'o' mouth of mock surprise, then he throws his arms wide sarcastically, slaps his desk and folds over laughing with squeezed eyes and tears. He is talking, mouth moving clearly.

CAMERA: Medium close-up of Tosha from slightly below, centered, two rows of laughing classmates softly blurred behind; slow push-in with one quick 4-frame whip accent at the end. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: Warm frontal key light, background in creamy bokeh. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): not visible.

TIMING: the action fills the full 5.0 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 10 · 22.4–26.0 с (3.6 с) · Гоша: «Почему его держат?»

| | |
|---|---|
| Что происходит | Гоша, откинувшись, машет рукой в сторону доски, на «держат» стучит кулаком по парте, кепка подпрыгивает. |
| В кадре | Гоша крупно, на фоне смеющиеся |
| Камера | MCU Гоши, лёгкий голландский угол 5° |
| Движение камеры | Медленная боковая проводка слева направо с параллаксом парт (не облёт: плоский персонаж не должен поворачиваться) |
| Мимика | Хитро прищуренные глаза, веснушки, широкая ухмылка → взрыв смеха. |
| Свет | Тёплый, контровой луч по кепке. |
| Фон | Смеющиеся ученики выше по рядам. |
| Текст на экране | ДРУГОЙ / ДОБАВИЛ: / ПОЧЕМУ / ЕГО ДО СИХ ПОР / ДЕРЖАТ / В ШКОЛЕ? |
| Реплика | Рассказчик: «Другой добавил:» — Гоша (гнусаво, громко): «Почему его вообще до сих пор держат в школе?» |
| Звуки | Стук кулака, новая волна смеха. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 10 of 19, duration 3.6 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

GOSHA (student, second mocker), flat 2D cartoon figure with bold black outline: huge round flat white head; flat olive-green (#6B7340) newsboy cap with a short brim, worn straight, small black hair tufts at the temples; six orange-brown freckle dots on each cheek; small squinting line eyes; simple mouth; flat teal (#1F8C8C) jacket with a lime zipper stripe and white collar; thin black stick arms, white mitten hands. Sits in row 2, left of the central aisle.

CLASS: exactly 48 background students in the same flat 2D cartoon style (round flat white heads, bold black outlines, dot eyes, stick arms), seated in fixed places in 6 tiered rows of 8 (4 on each side of the aisle), only head and shoulders visible above the desks. Hair uses only 6 flat shapes: honey-blond bowl, chestnut bowl, black bowl, ginger bun, light-brown side part, ash-grey knit cap. Jackets only in muted mustard, rust, navy, moss green, plum and grey. Every seat is filled; nobody enters, leaves, stands up or changes seat; no teacher-like adults among them.

IN FRAME ONLY: Gosha, plus the 48 fixed background students. NOT in frame: Professor Vikhrev, Tosha, Savva. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: Gosha leans back, waves a hand dismissively toward the board, then bangs his fist on the desk so his olive cap jumps; squinting sly eyes, freckled cheeks, wide grin turning into a burst of laughter. He is talking, mouth moving clearly.

CAMERA: Medium close-up of Gosha with a slight 5-degree dutch angle; slow lateral slide from left to right with parallax of the 3D desks in the foreground and background (do not orbit the character). The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: Warm light with a golden rim on his cap. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): not visible.

TIMING: the action fills the full 3.6 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 11 · 26.0–30.0 с (4.0 с) · Он не сказал ни слова

| | |
|---|---|
| Что происходит | Профессор стоит спиной к классу, мел в руке. Не оборачивается. Лишь один раз медленно моргает и чуть выдыхает через усы (усы шевелятся). |
| В кадре | Профессор |
| Камера | CU лица профессора в профиль 3/4 со стороны доски, класс расфокусирован за ним |
| Движение камеры | Очень медленный наезд; камера неподвижна по горизонтали — контраст со смехом |
| Мимика | Спокойные полуприкрытые веки, брови опущены ровно, лёгкая тень улыбки под усами. |
| Свет | Холоднее и тише, чем в классе: мягкий свет от доски, тёплый ободок сзади. |
| Фон | Размытые смеющиеся ученики в боке. |
| Текст на экране | ПРОФЕССОР / НЕ СКАЗАЛ / НИ СЛОВА / НЕ ИСПРАВИЛ / ДАЖЕ / НЕ ОБЕРНУЛСЯ |
| Реплика | «Профессор не сказал ни слова. Не исправил ответ. Даже не обернулся.» |
| Звуки | Смех уходит в фон и под фильтр (lowpass), музыка — одна низкая нота пиано. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 11 of 19, duration 4.0 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

PROFESSOR VIKHREV (the only adult in the film, the teacher), flat 2D cartoon figure with bold black outline: head is a huge perfect white circle, 40% of his total height, with three thin grey wrinkle lines on the forehead; hair: a white spiky crown of 14 sharp triangular spikes radiating up and out around the top and sides of the head circle, outlined in black, like a white starburst; eyebrows: two fluffy white cloud shapes with grey scalloped outline; eyes: two small black dots (short black lines when calm or half-closed); mustache: a big white bushy scalloped walrus mustache shape with black outline, covering the mouth; when he speaks only a small black oval opens under it; no nose except a tiny curved line. Body: a flat knee-length caramel-brown (#8A5A2E) coat shape with fine dark tweed flecks, two square patch pockets with dark-brown (#4A2E18) trim, four small round buttons, a white collar triangle and a narrow brick-red (#B33A2A) tie; arms are thin solid black sticks with white mitten hands; legs are two thin solid black sticks with small dark-brown oval shoes. Always holds one white chalk stick in his right hand. Calm, upright, writes with whole-arm arcs.

CLASS: exactly 48 background students in the same flat 2D cartoon style (round flat white heads, bold black outlines, dot eyes, stick arms), seated in fixed places in 6 tiered rows of 8 (4 on each side of the aisle), only head and shoulders visible above the desks. Hair uses only 6 flat shapes: honey-blond bowl, chestnut bowl, black bowl, ginger bun, light-brown side part, ash-grey knit cap. Jackets only in muted mustard, rust, navy, moss green, plum and grey. Every seat is filled; nobody enters, leaves, stands up or changes seat; no teacher-like adults among them.

IN FRAME ONLY: Professor Vikhrev, plus the 48 fixed background students. NOT in frame: Tosha, Gosha, Savva. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: The professor stands with his back to the class holding the chalk and does not turn around; he blinks once, very slowly, and exhales through his mustache so it gently flutters; calm half-closed eyelids, level eyebrows, the faintest hint of a smile under the mustache.

CAMERA: Close-up of his face in three-quarter profile from the chalkboard side, laughing class behind him deep out of focus; very slow push-in, no lateral movement. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: Quieter, slightly cooler light reflected from the green board with a warm golden rim from behind. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): visible at the edge: the full column '9 x 1 = 9' ... '9 x 9 = 81', '9 x 10 = 91'.

TIMING: the action fills the full 4.0 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 12 · 30.0–33.5 с (3.5 с) · Стоял с мелом в руке

| | |
|---|---|
| Что происходит | На переднем плане ученики смеются, показывают пальцами; вдали маленький профессор неподвижно стоит у доски, мел в опущенной руке. |
| В кадре | Профессор, весь класс |
| Камера | Общий план с последнего ряда через головы учеников на доску |
| Движение камеры | Медленный наезд по проходу (dolly-in) между смеющимися |
| Мимика | Смех у учеников; профессор неподвижен. |
| Свет | Профессор в пятне света у доски, ряды чуть темнее. |
| Фон | Доска с таблицей. |
| Текст на экране | ПРОСТО / СТОЯЛ / С МЕЛОМ / В РУКЕ / И ДАВАЛ ИМ / СМЕЯТЬСЯ |
| Реплика | «Просто стоял с мелом в руке и давал им смеяться.» |
| Звуки | Смех чуть громче, отдельные выкрики «ха!». |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 12 of 19, duration 3.5 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

PROFESSOR VIKHREV (the only adult in the film, the teacher), flat 2D cartoon figure with bold black outline: head is a huge perfect white circle, 40% of his total height, with three thin grey wrinkle lines on the forehead; hair: a white spiky crown of 14 sharp triangular spikes radiating up and out around the top and sides of the head circle, outlined in black, like a white starburst; eyebrows: two fluffy white cloud shapes with grey scalloped outline; eyes: two small black dots (short black lines when calm or half-closed); mustache: a big white bushy scalloped walrus mustache shape with black outline, covering the mouth; when he speaks only a small black oval opens under it; no nose except a tiny curved line. Body: a flat knee-length caramel-brown (#8A5A2E) coat shape with fine dark tweed flecks, two square patch pockets with dark-brown (#4A2E18) trim, four small round buttons, a white collar triangle and a narrow brick-red (#B33A2A) tie; arms are thin solid black sticks with white mitten hands; legs are two thin solid black sticks with small dark-brown oval shoes. Always holds one white chalk stick in his right hand. Calm, upright, writes with whole-arm arcs.

CLASS: exactly 48 background students in the same flat 2D cartoon style (round flat white heads, bold black outlines, dot eyes, stick arms), seated in fixed places in 6 tiered rows of 8 (4 on each side of the aisle), only head and shoulders visible above the desks. Hair uses only 6 flat shapes: honey-blond bowl, chestnut bowl, black bowl, ginger bun, light-brown side part, ash-grey knit cap. Jackets only in muted mustard, rust, navy, moss green, plum and grey. Every seat is filled; nobody enters, leaves, stands up or changes seat; no teacher-like adults among them.

IN FRAME ONLY: Professor Vikhrev, plus the 48 fixed background students. NOT in frame: Tosha, Gosha, Savva. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: In the foreground the backs of laughing students rock and point fingers at the board; far away the small figure of the professor stands perfectly still at the chalkboard, chalk in his lowered hand.

CAMERA: Wide shot from the last row over the students' heads toward the board; slow dolly-in down the central aisle between laughing students. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: The professor stands in a pool of warm light by the board, the rows slightly darker. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): the full column '9 x 1 = 9' ... '9 x 9 = 81', '9 x 10 = 91', small in the distance.

TIMING: the action fills the full 3.5 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 13 · 33.5–36.0 с (2.5 с) · Он указал на доску

| | |
|---|---|
| Что происходит | Смех стихает. Профессор поворачивается к классу мультяшным «разворотом»: 3–4 кадра смены рисунков спина → профиль → анфас, волосы-шипы пружинят. Затем поднимает руку с мелом и указывает на колонку. |
| В кадре | Профессор |
| Камера | MS фронтально, профессор по центру, доска за ним |
| Движение камеры | Статично → лёгкий отъезд, чтобы вошла указывающая рука |
| Мимика | Спокойный прямой взгляд, брови чуть приподняты. |
| Свет | Тёплый ключевой спереди. |
| Фон | Доска со всей таблицей. |
| Текст на экране | КОГДА / СМЕХ / СТИХ / ОН УКАЗАЛ / НА ДОСКУ |
| Реплика | «Когда смех стих, он указал на доску.» |
| Звуки | Последние смешки, скрип ботинка при повороте, тишина. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 13 of 19, duration 2.5 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

PROFESSOR VIKHREV (the only adult in the film, the teacher), flat 2D cartoon figure with bold black outline: head is a huge perfect white circle, 40% of his total height, with three thin grey wrinkle lines on the forehead; hair: a white spiky crown of 14 sharp triangular spikes radiating up and out around the top and sides of the head circle, outlined in black, like a white starburst; eyebrows: two fluffy white cloud shapes with grey scalloped outline; eyes: two small black dots (short black lines when calm or half-closed); mustache: a big white bushy scalloped walrus mustache shape with black outline, covering the mouth; when he speaks only a small black oval opens under it; no nose except a tiny curved line. Body: a flat knee-length caramel-brown (#8A5A2E) coat shape with fine dark tweed flecks, two square patch pockets with dark-brown (#4A2E18) trim, four small round buttons, a white collar triangle and a narrow brick-red (#B33A2A) tie; arms are thin solid black sticks with white mitten hands; legs are two thin solid black sticks with small dark-brown oval shoes. Always holds one white chalk stick in his right hand. Calm, upright, writes with whole-arm arcs.

IN FRAME ONLY: Professor Vikhrev. NOT in frame: Tosha, Gosha, Savva. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: Laughter fades; the professor turns to face the class with a snappy 2D cel-animation turnaround — a 4-frame swap of drawings from back view to profile to front view, his spiky hair crown bouncing — then raises his chalk hand to point at the column on the board; calm direct gaze, cloud eyebrows slightly raised.

CAMERA: Frontal medium shot, professor centered with the chalkboard behind; starts locked-off, then eases back slightly so the pointing arm fits in frame. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: Warm frontal key light. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): the full column '9 x 1 = 9' ... '9 x 9 = 81', '9 x 10 = 91'.

TIMING: the action fills the full 2.5 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 14 · 36.0–39.8 с (3.8 с) · «Девять примеров я решил правильно»

| | |
|---|---|
| Что происходит | Профессор проводит мелом вдоль колонки: каждая верная строка 9×1…9×9 по очереди загорается тёплым золотым свечением. «91» остаётся обычной белой. На «никто не похлопал» он один раз медленно хлопает в ладоши сам себе — сухо и иронично. |
| В кадре | Профессор |
| Камера | MS сбоку от доски, колонка слева, профессор справа |
| Движение камеры | Камера медленно поднимается вдоль колонки (tilt down→up не нужен: pedestal) синхронно с подсветкой |
| Мимика | Серьёзный, говорит спокойно, взгляд в класс. |
| Свет | Золотое свечение строк подсвечивает его лицо снизу-слева. |
| Фон | Доска. |
| Текст на экране | ДЕВЯТЬ / ПРИМЕРОВ / Я РЕШИЛ / ПРАВИЛЬНО / НИКТО / НЕ ПОХЛОПАЛ |
| Реплика | Профессор (низкий тёплый баритон, медленно): «Девять примеров я решил правильно. Никто не похлопал.» |
| Звуки | Мягкий «дзынь» на каждую загоревшуюся строку (9 тонов по нарастающей), один одинокий хлопок. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 14 of 19, duration 3.8 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

PROFESSOR VIKHREV (the only adult in the film, the teacher), flat 2D cartoon figure with bold black outline: head is a huge perfect white circle, 40% of his total height, with three thin grey wrinkle lines on the forehead; hair: a white spiky crown of 14 sharp triangular spikes radiating up and out around the top and sides of the head circle, outlined in black, like a white starburst; eyebrows: two fluffy white cloud shapes with grey scalloped outline; eyes: two small black dots (short black lines when calm or half-closed); mustache: a big white bushy scalloped walrus mustache shape with black outline, covering the mouth; when he speaks only a small black oval opens under it; no nose except a tiny curved line. Body: a flat knee-length caramel-brown (#8A5A2E) coat shape with fine dark tweed flecks, two square patch pockets with dark-brown (#4A2E18) trim, four small round buttons, a white collar triangle and a narrow brick-red (#B33A2A) tie; arms are thin solid black sticks with white mitten hands; legs are two thin solid black sticks with small dark-brown oval shoes. Always holds one white chalk stick in his right hand. Calm, upright, writes with whole-arm arcs.

IN FRAME ONLY: Professor Vikhrev. NOT in frame: Tosha, Gosha, Savva. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: The professor slides his chalk down the column; each correct line from '9 x 1 = 9' to '9 x 9 = 81' lights up one after another with a warm golden glow, while '9 x 10 = 91' stays plain white. Then he gives a single slow, dry, ironic clap of his own hands. He speaks calmly while looking at the class, mustache moving as he talks.

CAMERA: Medium shot from the side of the board: column on the left, professor on the right; slow pedestal movement synced with the lines lighting up. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: The golden glow of the chalk lines lights his face from lower left, warm ambient fill. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): the full column, lines 1 to 9 glowing gold in sequence, '9 x 10 = 91' plain white.

TIMING: the action fills the full 3.8 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 15 · 39.8–43.6 с (3.8 с) · «Но стоило ошибиться один раз…»

| | |
|---|---|
| Что происходит | Профессор чуть наклоняется вперёд к классу, поднимает один палец («один раз»), затем разводит руками в сторону класса на «всем». |
| В кадре | Профессор |
| Камера | CU лица, лёгкий низкий ракурс; в конце перебивка 0,6 с на зажмуренного от стыда Тошу |
| Движение камеры | Медленный наезд; на «сразу» — стоп |
| Мимика | Брови-облака опускаются строже, взгляд прямо в класс (не в камеру — чуть мимо объектива), усы приподнимаются в горькой усмешке. |
| Свет | Контрастнее: тёплый ключ сбоку, тени глубже. |
| Фон | Размытая доска со светящимися строками. |
| Текст на экране | НО СТОИЛО / МНЕ / ОШИБИТЬСЯ / ОДИН РАЗ / И ВСЕМ / СРАЗУ / НАШЛОСЬ / ЧТО СКАЗАТЬ |
| Реплика | Профессор: «Но стоило мне ошибиться один раз — и всем сразу нашлось что сказать.» |
| Звуки | Музыка почти исчезает, остаётся низкий пэд. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 15 of 19, duration 3.8 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

PROFESSOR VIKHREV (the only adult in the film, the teacher), flat 2D cartoon figure with bold black outline: head is a huge perfect white circle, 40% of his total height, with three thin grey wrinkle lines on the forehead; hair: a white spiky crown of 14 sharp triangular spikes radiating up and out around the top and sides of the head circle, outlined in black, like a white starburst; eyebrows: two fluffy white cloud shapes with grey scalloped outline; eyes: two small black dots (short black lines when calm or half-closed); mustache: a big white bushy scalloped walrus mustache shape with black outline, covering the mouth; when he speaks only a small black oval opens under it; no nose except a tiny curved line. Body: a flat knee-length caramel-brown (#8A5A2E) coat shape with fine dark tweed flecks, two square patch pockets with dark-brown (#4A2E18) trim, four small round buttons, a white collar triangle and a narrow brick-red (#B33A2A) tie; arms are thin solid black sticks with white mitten hands; legs are two thin solid black sticks with small dark-brown oval shoes. Always holds one white chalk stick in his right hand. Calm, upright, writes with whole-arm arcs.

IN FRAME ONLY: Professor Vikhrev. NOT in frame: Tosha, Gosha, Savva. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: The professor leans slightly toward the class and raises one finger, then opens both hands toward the students; his cloud eyebrows lower sternly, eyes looking at the class just past the lens, mustache lifting in a bitter half-smile. He is speaking, mustache and mouth moving.

CAMERA: Close-up of his face from a slightly low angle; slow push-in that stops on the last word. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: More contrast: warm side key, deeper shadows. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): blurred behind him, the nine correct lines still softly glowing gold.

TIMING: the action fills the full 3.8 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 16 · 43.6–46.0 с (2.4 с) · В классе стало тихо

| | |
|---|---|
| Что происходит | Все сидят неподвижно и виновато. Тоша медленно опускает указательный палец и сползает ниже. Гоша натягивает кепку на глаза. Савва открывает тетрадь и записывает одну строку. |
| В кадре | Класс, Тоша, Гоша, Савва |
| Камера | Общий план класса с уровня доски |
| Движение камеры | Очень медленный отъезд |
| Мимика | Глаза-полоски, рты прямой линией, смущённые взгляды в стороны. |
| Свет | Солнечный луч стал мягче, теплее; пыль медленно оседает. |
| Фон | Амфитеатр. |
| Текст на экране | В КЛАССЕ / СТАЛО / ТИХО / В ЭТОМ / И БЫЛ / ВЕСЬ УРОК |
| Реплика | «В классе стало тихо. В этом и был весь урок.» |
| Звуки | Тишина: тиканье настенных часов, один скрип парты. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 16 of 19, duration 2.4 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

TOSHA (student, first mocker), flat 2D cartoon figure with bold black outline: huge round flat white head; on top a tall carrot-orange (#F08A24) hair tuft shaped like a three-layer swirl cap, outlined in black; round black thick-rimmed glasses drawn as two black rings with dot eyes inside; simple wide mouth; flat mustard-yellow (#E2B43A) zip jacket with darker mustard collar and a white shirt triangle; thin black stick arms, white mitten hands. Sits in row 3, right seat next to the central aisle.

GOSHA (student, second mocker), flat 2D cartoon figure with bold black outline: huge round flat white head; flat olive-green (#6B7340) newsboy cap with a short brim, worn straight, small black hair tufts at the temples; six orange-brown freckle dots on each cheek; small squinting line eyes; simple mouth; flat teal (#1F8C8C) jacket with a lime zipper stripe and white collar; thin black stick arms, white mitten hands. Sits in row 2, left of the central aisle.

SAVVA (quiet straight-A student), flat 2D cartoon figure with bold black outline: huge round flat white head; glossy black (#15171C) bowl-cut hair shape with a perfectly straight fringe; thin round silver-wire glasses drawn as two thin grey rings; calm half-lidded line eyes; small straight line mouth; flat charcoal-grey (#4A4E55) suit with vest, white shirt triangle, dark navy tie; a closed green notebook and a pencil on his desk. Sits alone at the front-row center desk. Never laughs.

CLASS: exactly 48 background students in the same flat 2D cartoon style (round flat white heads, bold black outlines, dot eyes, stick arms), seated in fixed places in 6 tiered rows of 8 (4 on each side of the aisle), only head and shoulders visible above the desks. Hair uses only 6 flat shapes: honey-blond bowl, chestnut bowl, black bowl, ginger bun, light-brown side part, ash-grey knit cap. Jackets only in muted mustard, rust, navy, moss green, plum and grey. Every seat is filled; nobody enters, leaves, stands up or changes seat; no teacher-like adults among them.

IN FRAME ONLY: Tosha, Gosha, Savva, plus the 48 fixed background students. NOT in frame: Professor Vikhrev. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: Everyone sits completely still and sheepish with flat-line mouths and averted eyes; Tosha slowly lowers his pointing finger and slides down in his seat; Gosha pulls his olive cap down over his eyes; Savva opens his green notebook and writes one line.

CAMERA: Wide shot of the class from the chalkboard level; very slow dolly-out. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: Softer, warmer sunbeam, dust slowly settling. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): not visible.

TIMING: the action fills the full 2.4 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 17 · 46.0–50.4 с (4.4 с) · Девять раз подряд правым

| | |
|---|---|
| Что происходит | Профессор кладёт мел в желоб. Девять верных строк снова мягко вспыхивают золотом, а «91» — наоборот, становится ярко-белой и выпуклой, будто «перетягивает» внимание. |
| В кадре | Профессор (со спины), доска |
| Камера | Общий план доски сзади-сбоку, профессор маленький справа |
| Движение камеры | Медленный отъезд и подъём; строки светятся |
| Мимика | Не видно / спокойствие. |
| Свет | Свечение доски — главный источник. |
| Фон | Доска. |
| Текст на экране | МОЖНО / ДЕВЯТЬ РАЗ / ПОДРЯД / ОКАЗАТЬСЯ / ПРАВЫМ / НО ЛЮДИ / ЗАПОМНЯТ / ОДНУ / ОШИБКУ |
| Реплика | «Можно девять раз подряд оказаться правым — но люди всё равно запомнят одну ошибку.» |
| Звуки | Музыка возвращается мягко, пиано-тема в мажоре. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 17 of 19, duration 4.4 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

PROFESSOR VIKHREV (the only adult in the film, the teacher), flat 2D cartoon figure with bold black outline: head is a huge perfect white circle, 40% of his total height, with three thin grey wrinkle lines on the forehead; hair: a white spiky crown of 14 sharp triangular spikes radiating up and out around the top and sides of the head circle, outlined in black, like a white starburst; eyebrows: two fluffy white cloud shapes with grey scalloped outline; eyes: two small black dots (short black lines when calm or half-closed); mustache: a big white bushy scalloped walrus mustache shape with black outline, covering the mouth; when he speaks only a small black oval opens under it; no nose except a tiny curved line. Body: a flat knee-length caramel-brown (#8A5A2E) coat shape with fine dark tweed flecks, two square patch pockets with dark-brown (#4A2E18) trim, four small round buttons, a white collar triangle and a narrow brick-red (#B33A2A) tie; arms are thin solid black sticks with white mitten hands; legs are two thin solid black sticks with small dark-brown oval shoes. Always holds one white chalk stick in his right hand. Calm, upright, writes with whole-arm arcs.

IN FRAME ONLY: Professor Vikhrev. NOT in frame: Tosha, Gosha, Savva. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: The professor places his chalk in the tray. The nine correct lines softly glow gold again, while '9 x 10 = 91' becomes bright white and slightly embossed as if stealing all attention.

CAMERA: Wide shot of the board from behind and to the side, professor small on the right; slow pull-back with a gentle rise. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: The glowing board is the main light source, warm ambient room light. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): full column; lines 1-9 glowing gold, '9 x 10 = 91' bright white and emphasized.

TIMING: the action fills the full 4.4 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 18 · 50.4–54.6 с (4.2 с) · Не ошибается тот, кто не выходит к доске

| | |
|---|---|
| Что происходит | Крупно светящаяся «91». Камера уходит от доски, в кадр входит Савва, который смотрит на доску и медленно, серьёзно кивает. |
| В кадре | Доска → Савва |
| Камера | ECU «= 91» → перевод фокуса (rack focus) на Савву в первом ряду |
| Движение камеры | Боковой трекинг от доски к классу, затем фокус на Савве |
| Мимика | Савва — спокойный, внимательный, полуприкрытые глаза. |
| Свет | Отсвет доски на очках Саввы. |
| Фон | Ряды за Саввой в мягком боке. |
| Текст на экране | А НЕ ОШИБАЕТСЯ / ТОЛЬКО ТОТ / КТО НИКОГДА / НЕ ВЫХОДИТ / К ДОСКЕ |
| Реплика | «А не ошибается только тот, кто никогда не выходит к доске.» |
| Звуки | Финальный аккорд пиано, затем пауза 0,3 с. |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 18 of 19, duration 4.2 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

SAVVA (quiet straight-A student), flat 2D cartoon figure with bold black outline: huge round flat white head; glossy black (#15171C) bowl-cut hair shape with a perfectly straight fringe; thin round silver-wire glasses drawn as two thin grey rings; calm half-lidded line eyes; small straight line mouth; flat charcoal-grey (#4A4E55) suit with vest, white shirt triangle, dark navy tie; a closed green notebook and a pencil on his desk. Sits alone at the front-row center desk. Never laughs.

CLASS: exactly 48 background students in the same flat 2D cartoon style (round flat white heads, bold black outlines, dot eyes, stick arms), seated in fixed places in 6 tiered rows of 8 (4 on each side of the aisle), only head and shoulders visible above the desks. Hair uses only 6 flat shapes: honey-blond bowl, chestnut bowl, black bowl, ginger bun, light-brown side part, ash-grey knit cap. Jackets only in muted mustard, rust, navy, moss green, plum and grey. Every seat is filled; nobody enters, leaves, stands up or changes seat; no teacher-like adults among them.

IN FRAME ONLY: Savva, plus the 48 fixed background students. NOT in frame: Professor Vikhrev, Tosha, Gosha. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: Extreme close-up of the glowing '= 91' on the board; the camera tracks sideways away from the board toward the class and racks focus to Savva at the front-row desk, who looks at the board and gives one slow, serious nod; the board's glow reflects in his silver glasses.

CAMERA: Extreme close-up on the chalk numbers, lateral tracking toward the class, then rack focus onto Savva in medium close-up. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: Reflection of the glowing board on Savva's glasses, warm background bokeh. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): '= 91' large and glowing at the start of the shot.

TIMING: the action fills the full 4.2 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

### Сцена 19 · 54.6–60.0 с (5.4 с) · Финальный гэг: «Ну, кто к доске?»

| | |
|---|---|
| Что происходит | Профессор бодро протягивает мел классу. Склейка: все 48 учеников массовки + Тоша + Гоша (50 человек) одновременно ныряют под парты за 6 кадров — в зале остаются только макушки. Савва один сидит прямо… секунда… и он медленно, с достоинством сползает вниз, пока над партой не остаются одни очки. Профессор на заднем плане вздыхает, мел в руке ломается пополам. |
| В кадре | Профессор, весь класс, Тоша, Гоша, Савва |
| Камера | 54.6–56.4: MS профессора с мелом; 56.4–58.2: общий план класса (как сцена 2); 58.2–60.0: MCU Саввы |
| Движение камеры | Склейки встык (hard cut), на нырке — микротряска, в конце медленный наезд на очки |
| Мимика | Профессор — бодрая улыбка под усами → устало опущенные брови; Савва — невозмутим до конца. |
| Свет | Тот же тёплый свет, яркий солнечный луч по пустым партам. |
| Фон | Амфитеатр. |
| Текст на экране | (без субтитров слов) — короткая плашка у профессора: «НУ, КТО К ДОСКЕ?» |
| Реплика | Профессор (бодро, громко): «Итак! Кто к доске?» |
| Звуки | Хор «ВЖУХ» + 50 глухих «тук» о парты, одна прокатившаяся ручка, пауза, тихий скрип Саввы, хруст ломающегося мела; музыка — короткий комичный тромбон «вау-вау». |

**Промпт сцены (EN, копировать целиком):**

```
SCENE 19 of 19, duration 5.4 seconds, vertical 9:16, 1080x1920, 30 fps.

REFERENCES: use the attached character reference sheets and the classroom reference image; match them exactly.

STYLE (identical in every scene): hybrid cartoon look — FLAT 2D graphic cartoon characters placed inside a fully 3D rendered environment. CHARACTERS: flat, simple, cut-out-like cel-animation figures with no 3D shading: huge perfectly round heads filled with flat matte white (#F4F1EA) and only one soft flat grey shadow crescent on one side; a bold, uniform, clearly visible black outline (about 7 px at 1080 width) around every head, hairstyle, body, garment and limb; extremely simple faces drawn with a few black ink strokes: dot or short-line eyes, small simple mouth shape, no nose, no ears, no lips; thin solid black stick arms and stick legs of uniform thickness with no elbows or knees; small simple white mitten hands (rounded, 3 fingers + thumb) with black outline; clothes are flat color shapes with fine ink speckle texture and one flat shadow tone. Characters are animated like 2D cel animation: snappy poses, squash-and-stretch on the head, hand-drawn mouth shapes, drawn front / three-quarter / profile / back views; they always stay facing the camera plane like drawings and never rotate as 3D models. Each character casts a soft contact shadow on the 3D floor or desk so it sits naturally in the room. ENVIRONMENT: the opposite — rich physically based 3D with real perspective, wood grain, carpet fibre, chalk dust, sunbeams with dust motes, real shadows, depth of field; the environment has NO ink outlines. Warm cinematic grade: amber, honey oak, deep teal, forest green; soft bloom on lamps; light film grain. Vertical 9:16, 1080x1920, 30 fps. No on-screen text, no watermark, no logo.

SETTING (fully 3D, physically based, no outlines): an atmospheric old school math classroom built as a small steep amphitheater. Six tiered rows of honey-oak desks with carved panel fronts; a central stair aisle with a dark-green carpet runner edged by two thin yellow stripes; walls painted deep teal with a faint diamond pattern; framed hand-drawn geometry posters (triangle, circle, grid, cube) on the back wall; wooden coffered ceiling with dark beams; four warm brass pendant lamps; tall arched window off-screen left throwing golden late-afternoon sunbeams with floating dust motes. Front of the room: a long matte forest-green chalkboard with faint erased smudges and ghost formulas, wooden frame, chalk tray with a felt eraser and three chalk pieces; honey-oak teacher's desk; polished parquet floor with warm reflections.

PROFESSOR VIKHREV (the only adult in the film, the teacher), flat 2D cartoon figure with bold black outline: head is a huge perfect white circle, 40% of his total height, with three thin grey wrinkle lines on the forehead; hair: a white spiky crown of 14 sharp triangular spikes radiating up and out around the top and sides of the head circle, outlined in black, like a white starburst; eyebrows: two fluffy white cloud shapes with grey scalloped outline; eyes: two small black dots (short black lines when calm or half-closed); mustache: a big white bushy scalloped walrus mustache shape with black outline, covering the mouth; when he speaks only a small black oval opens under it; no nose except a tiny curved line. Body: a flat knee-length caramel-brown (#8A5A2E) coat shape with fine dark tweed flecks, two square patch pockets with dark-brown (#4A2E18) trim, four small round buttons, a white collar triangle and a narrow brick-red (#B33A2A) tie; arms are thin solid black sticks with white mitten hands; legs are two thin solid black sticks with small dark-brown oval shoes. Always holds one white chalk stick in his right hand. Calm, upright, writes with whole-arm arcs.

TOSHA (student, first mocker), flat 2D cartoon figure with bold black outline: huge round flat white head; on top a tall carrot-orange (#F08A24) hair tuft shaped like a three-layer swirl cap, outlined in black; round black thick-rimmed glasses drawn as two black rings with dot eyes inside; simple wide mouth; flat mustard-yellow (#E2B43A) zip jacket with darker mustard collar and a white shirt triangle; thin black stick arms, white mitten hands. Sits in row 3, right seat next to the central aisle.

GOSHA (student, second mocker), flat 2D cartoon figure with bold black outline: huge round flat white head; flat olive-green (#6B7340) newsboy cap with a short brim, worn straight, small black hair tufts at the temples; six orange-brown freckle dots on each cheek; small squinting line eyes; simple mouth; flat teal (#1F8C8C) jacket with a lime zipper stripe and white collar; thin black stick arms, white mitten hands. Sits in row 2, left of the central aisle.

SAVVA (quiet straight-A student), flat 2D cartoon figure with bold black outline: huge round flat white head; glossy black (#15171C) bowl-cut hair shape with a perfectly straight fringe; thin round silver-wire glasses drawn as two thin grey rings; calm half-lidded line eyes; small straight line mouth; flat charcoal-grey (#4A4E55) suit with vest, white shirt triangle, dark navy tie; a closed green notebook and a pencil on his desk. Sits alone at the front-row center desk. Never laughs.

CLASS: exactly 48 background students in the same flat 2D cartoon style (round flat white heads, bold black outlines, dot eyes, stick arms), seated in fixed places in 6 tiered rows of 8 (4 on each side of the aisle), only head and shoulders visible above the desks. Hair uses only 6 flat shapes: honey-blond bowl, chestnut bowl, black bowl, ginger bun, light-brown side part, ash-grey knit cap. Jackets only in muted mustard, rust, navy, moss green, plum and grey. Every seat is filled; nobody enters, leaves, stands up or changes seat; no teacher-like adults among them.

IN FRAME ONLY: Professor Vikhrev, Tosha, Gosha, Savva, plus the 48 fixed background students. No other characters.

CONSISTENCY: every character keeps exactly the same flat drawing in every frame — same head circle size, same outline thickness, same hairstyle shape, same clothes and colors, same proportions; faces stay simple ink strokes.

ACTION: The professor cheerfully holds out a chalk stick toward the class and asks who wants to come to the board, then hard cut: all 48 background students plus Tosha and Gosha (50 characters) dive under their desks simultaneously within six frames, leaving only the tops of their hair visible. Savva alone stays seated upright in the front row; after a one-second beat he slowly and with dignity slides down until only his glasses peek over the desk edge. In the background the professor sighs, his eyebrows droop, and the chalk in his hand snaps in half.

CAMERA: Three hard-cut shots: medium shot of the professor holding out chalk; wide shot of the tiered class from the board as everyone dives (small camera shake on impact); medium close-up of Savva with a slow push-in on his glasses peeking over the desk. The 3D room carries the perspective and parallax; the flat characters stay facing the camera plane.

LIGHTING: Same warm light, a bright golden sunbeam crossing the suddenly empty-looking desks. Light falls on the 3D room; characters stay flat-shaded with their single grey shadow crescent and a soft contact shadow.

CHALKBOARD CONTENT (exact, white chalk, handwritten, left-aligned column at upper-left of the board): partly visible behind the professor: the full column with '9 x 10 = 91'.

TIMING: the action fills the full 5.4 seconds with continuous motion; start already in motion, never a frozen pose.

QUALITY: clean crisp cartoon outlines, stable simple faces, smooth 2D cel character animation, detailed cinematic 3D environment.

NEGATIVE: 3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

---

## 6. Единый negative prompt

```
3D-rendered characters, volumetric or sculpted character shading, Pixar-style or clay characters, realistic skin, glossy heads, specular highlights on heads, noses, ears, lips, teeth, realistic eyes, realistic hands, five fingers, extra fingers, elbows and knees, thick limbs, muscles, realistic human proportions, thin, broken or missing outlines, varying outline thickness, characters rotating like 3D models, ink outlines on the environment, flat 2D background, paper texture background, extra characters, duplicate or cloned characters, a second adult, new students appearing, empty seats, character swapping, changed hairstyle, changed clothes or colors, melted or deformed face, asymmetric glasses, warped clothing, morphing, flicker, jitter, frozen static pose, characters idly staring into the camera, text, subtitles, captions, letters, watermark, logo, TikTok UI, wrong digits on the chalkboard, scrambled chalk writing, photorealism, anime style, low resolution, compression artifacts.
```

---

## 7. Монтаж и звук

### 7.1 Ритм
- 19 сцен, внутри них ещё около 14 микросмен (таймлапс-наплывы в сценах 5–6, тройная склейка гэга). Итого около 33 смен плана, в среднем 1,8 с.
- Основная склейка — **наплыв 6–8 кадров** с лёгким «призраком» (opacity 35 %).
- **Жёсткие склейки** только в трёх точках:
  - 15,4 — начало смеха;
  - 26,0 — переход в тишину;
  - 54,6 / 56,4 / 58,2 — гэг.
- **Каждый кадр в движении:** наезд или отъезд 3–8 % за план (keyframe scale в монтажке, если генерация вышла статичной).
- **Принцип «действие → реакция»:** после каждого действия учителя — реакция класса:
  - 7 → 8;
  - 14 → перебивка-вставка 0,6 с на Тошу внутри 15;
  - 15 → 16.

### 7.2 Комические паузы
| Время | Пауза |
|---|---|
| 13,9 | 10 кадров тишины перед «91». |
| 15,4–15,8 | Всеобщая заморозка с открытыми ртами перед взрывом смеха. |
| 26,0 | Обрыв смеха в «под воду» (lowpass 800 Гц) на молчании профессора. |
| 57,2–58,2 | Савва один сидит прямо — держать паузу полную секунду, без музыки, только тиканье часов. |

### 7.3 Текст на экране
- Субтитры по одному слову: шрифт Montserrat Black или Rubik Bold, белый, обводка 8 px чёрная, тень 30 %.
- Размер ~95 px при 1080 ширины, центр по горизонтали, высота 68–72 %.
- Каждое слово — pop-in: масштаб 115 → 100 % за 4 кадра.
- Длинные слова («УМНОЖЕНИЯ», «ВОСЕМНАДЦАТЬ») держать минимум 8 кадров.
- Числа писать словами, кроме «91», которое дать цифрами жёлтым #FFD23F.
- В сцене 19 вместо пословных субтитров — одна плашка «НУ, КТО К ДОСКЕ?».

### 7.4 Голос
Все реплики и тайминги — в таблице сцен.

| Роль | Тембр и подача | Темп |
|---|---|---|
| Рассказчик | Спокойный мужской, 35–45 лет, «сказочник с драмой» | ~2,6 слова/с; на морали замедляется до 2,0 |
| Профессор | Низкий тёплый хрипловатый баритон | Медленно, с паузой после «правильно» и «один раз» |
| Тоша | Ломающийся тенор, ехидство | — |
| Гоша | Гнусавый, громкий | — |

- Обработка: лёгкая комната (reverb 0,6 с, 8 %) на голосах учеников и профессора; рассказчик сухой.

### 7.5 Музыка
- Тихое пиано-ostinato в миноре на 0–15 с.
- Стоп на «91» (14,2).
- Пэд с одной низкой нотой на 26–43 с.
- Мажорная тема пиано на 46–54 с, финальный аккорд на 54,4.
- Комичный тромбон «вау-вау» на 58,6.
- Уровень: под голосом −22…−24 дБ, в паузах −16 дБ (sidechain-ducking).

### 7.6 Звуковые эффекты
- мел: скрип и стук, крошки;
- шаги по паркету;
- смех толпы — нарастающий, с отдельными «ха!», 15,4–26,0;
- стук кулаков по партам;
- тиканье часов в тишине;
- 9 «дзынь» по нарастающей на светящихся строках;
- один сухой хлопок;
- «вжух» и 50 глухих «тук» при нырке под парты;
- хруст ломающегося мела.

### 7.7 Громкость
- Итог −14 LUFS.
- Пик −1 dBTP.

---

---

## 8. Как держать персонажей и окружение стабильными

### 8.1 Порядок производства
1. **Референсы.** 4 листа персонажей (п. 3.2), лист массовки, 3 вида аудитории (п. 4). Отобрать лучшие, остальные удалить, чтобы не перепутать.
2. **Голос.** Записать или сгенерировать озвучку и разложить по таймлайну. Длину сцен подогнать под реальные фразы.
3. **Стартовые кадры.** Для каждой сцены сначала **картинка** (image): референс аудитории + референсы персонажей + промпт сцены. Проверить:
   - контур жирный;
   - лица простые;
   - лишних людей нет;
   - рассадка совпадает.
4. **Анимация** (image-to-video). Только из одобренного стартового кадра, тем же промптом сцены. Клип на 0,5–1 с длиннее тайминга.
5. **Мел на доске** — отдельным слоем в монтаже (п. 8.4).
6. **Сборка, цвет, субтитры, звук** (п. 7).

### 8.2 Против «объёмности» персонажей
- В каждой генерации: стилевой блок + негатив из п. 6. Не сокращать их, даже если генератор просит короче. Если промпт не помещается, сокращать описание комнаты, а не стиль и негатив.
- Если персонаж всё же вышел объёмным, в начало промпта добавить: «flat 2D cel-animation character, bold black outline, no shading on the character».
- Если контур вышел тонким, в монтажке можно усилить его фильтром Stroke / Edge по маске персонажа (если персонаж вырезан ротоскопом).
- Простые позы и короткие действия: каждый клип — одно понятное действие (см. таблицы сцен). Чем сложнее движение, тем выше риск, что фигура «раздуется» в 3D.

### 8.3 Против лишних и дублирующихся персонажей
- В каждом промпте есть строка «IN FRAME ONLY … NOT in frame … No other characters» — не удалять.
- **Профессор — единственный взрослый.** В негативе «a second adult». В сценах с классом профессор либо спиной на переднем плане, либо его нет.
- **Массовка** — фиксированная рассадка из стартового кадра сцены 2. Для сцен 8, 12, 16, 19 брать её как основу (image-to-image), а не генерировать класс заново.
- Если в клипе появился лишний человек — не перегенерировать целиком: обрезать клип по времени или закрыть фигуру соседней партой / размытием фона.

### 8.4 Доска и цифры
- Сцены генерировать с **пустой** доской (референс «Доска крупно»).
- Меловые строки накладывать в монтаже шрифтом «под мел» (например, Cabin Sketch или рукописный, белый 92 %, лёгкий шум):
  - проявление по маске за 8–10 кадров на строку;
  - золотое свечение — Glow, #FFC94A.
- Таблица на доске одинаковая во всех сценах: колонка в левом верхнем углу, 10 строк, «91» в последней.

### 8.5 Финальная склейка стиля
- Один LUT на весь ролик: тёплый, тени в бирюзу. Зерно 8 %, виньетка 15 %.
- Если в разных клипах контур вышел разной толщины, сгруппировать сцены по крупности: крупные планы — 8 px, средние — 7, общие — 5. Это нормально, так в референсе.

### 8.6 Проверка перед экспортом
- [ ] У всех персонажей жирный чёрный контур, плоская белая голова, лицо из штрихов, руки-палки, варежки.
- [ ] Ни у кого нет носа, ушей, бликов на голове, пяти пальцев.
- [ ] Причёски и куртки совпадают с карточками во всех 19 сценах.
- [ ] Один профессор, 48 + 3 ученика, нет пустых мест и лишних людей.
- [ ] Цифры на доске верные, «91» только в последней строке.
- [ ] Субтитры совпадают с голосом, громкость −14 LUFS, нет чужих логотипов и водяных знаков.
- [ ] Экспорт: 1080×1920, 30 fps, H.264 High 12–16 Мбит/с, AAC 320 кбит/с.
- [ ] Баннер (если нужен) — на 26,0 с, до 6 с, кадр до и после заморожен.
