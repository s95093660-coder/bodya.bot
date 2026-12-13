# 🎬 «ГИГАНТСКИЙ ПИТОН» — Production Package (вертикальный ремейк, ровно 60 секунд)

> Полный производственный пакет для пересъёмки оригинального мультфильма (≈129 с, TikTok, 9:16) в виде 60-секундного ролика: те же герои, тот же мир, та же история, но на уровне дорогой студии.
>
> **Файлы рядом с этим документом:**
> - `prompts_en.txt` — все английские промпты подряд, готовые к копированию (референсы персонажей, окружения, 18 клипов, negative prompt);
> - `voiceover_ru.txt` — закадровый текст на 60 с с таймкодами и сплошным блоком для TTS;
> - `subtitles_ru.srt` — черновые субтитры (тайминг по клипам; после записи голоса пересинхронизировать по словам);
> - `shotlist.csv` — таблица клипов для Excel / Google Sheets / монтажки.
>
> Описания персонажей в каждом промпте вставлены **дословно одинаковыми** блоками. Если меняете внешность героя — меняйте её во всех промптах сразу.

**Содержание**
1. [Краткий разбор оригинала](#1-краткий-разбор-оригинала)
2. [Сюжет адаптации на 60 секунд](#2-сюжет-адаптации-на-60-секунд)
3. [Полный список персонажей](#3-полный-список-персонажей)
4. [Character Sheets](#4-character-sheets)
5. [Промпты для референсов персонажей](#5-промпты-для-референсов-персонажей)
6. [Style Guide](#6-style-guide)
7. [Environment Guide](#7-environment-guide)
8. [Полная раскадровка с таймкодами](#8-полная-раскадровка-с-таймкодами)
9. [Английские промпты для всех клипов](#9-английские-промпты-для-всех-клипов)
10. [Negative Prompt](#10-negative-prompt)
11. [Сборка видео и постоянство персонажей](#11-сборка-видео-и-постоянство-персонажей)

---

## 1. Краткий разбор оригинала

**Формат:** вертикальное видео 576×1054, 30 fps, 2:09 (128,9 с). Закадровый рассказчик (мужской голос, русский язык, быстрый ироничный «сторителлинг») + субтитры по одному слову + музыкальная подложка и шумы.

**Жанр:** короткая мультипликационная притча на инженерную тему — **тепловое расширение стали и П-образные компенсаторы трубопровода**. Мораль: «Чем туже струна, тем быстрее рвётся».

**Визуальная техника оригинала:** гибрид. Окружение — стилизованное 3D (пустыня, трубы, техника, интерьер вагончика) с мягким светом; персонажи — «2D-рисованные» фигурки с толстым чёрным контуром, большими круглыми белыми головами и тонкими палочками-конечностями, вставленные в 3D-сцены. Приёмы монтажа: отрывной календарь как переход во времени (MONTH 5 / MONTH 6 / 6 MONTHS / 30 DAYS), красная полупрозрачная стрелка-инфографика, тайм-лапсы день/ночь.

### Хронология оригинала

| Таймкод | Что происходит | В адаптации |
|---|---|---|
| 0:00–0:04 | Крупный план молодого инженера → аэроплан: бирюзовый нефтепровод изогнут «больше чем в тысячу петель» | ✅ C01 |
| 0:04–0:07 | Аэро: две компании наперегонки тянут нефть через 300 км пустыни | ✅ C02 |
| 0:07–0:10 | Манометр, табло DAY/LEAKS, сертификат: приз — 15 лет прибыли, условие — 30 дней без единой утечки | ✅ C03 |
| 0:10–0:15 | Босс соперников, девиз приварен к грузовику: «BETWEEN TWO POINTS A STRAIGHT LINE IS SHORTEST» | ✅ C04 |
| 0:15–0:23 | Прямая оранжевая труба «как по линейке, как клинок до горизонта», меньше стали и сварки, знак NO TURNS | ✅ C05 |
| 0:22–0:28 | Босс замечает вдали извилистую линию, хватает рацию: «Это нефтепровод или гигантский питон?» | ✅ C06 |
| 0:28–0:30 | «А он — самый молодой инженер на объекте…» (у ящиков TRAILBLAZER с чертежом) | ✅ C07 |
| **0:30.5–0:35.9** | **Рекламная вставка RubUP** | ❌ вырезано |
| 0:35–0:41 | «…и не выпрямит ни одной петли». Каждые 300 м труба уходит в сторону петлёй и возвращается | ✅ C07 (визуал петли) |
| 0:41–0:48 | Собственный начальник инженера **багровеет** (лицо становится фиолетовым): смотрит на карту, на петли, на карту. «Ты тратишь мою сталь на каракули!» | ✅ C08 |
| 0:48–0:55 | Вагончик-офис, MONTH 5: соперник впереди на 180 км. Начальник пинает дверь: «Пацан с карандашом угробил мой план!» | ✅ C09 |
| 0:55–1:02 | MONTH 6: газеты рисуют карикатуры (труба узлом, «PIPE DREAM?»), прорабы зажимают инженера в угол: «Мы тут крендельки рисуем?» | ✅ C10 |
| 1:02–1:06 | Инженер зачерпывает горсть песка — «обжигающего в полдень и ледяного ночью» | ✅ C11 |
| **1:06.0–1:11.3** | **Вторая рекламная вставка RubUP** | ❌ вырезано |
| 1:11–1:13 | «Чем туже струна, тем быстрее рвётся» | ✅ C11 |
| 1:13–1:20 | Седьмой месяц: соперник заканчивает первым (перерезает ленточку), качает нефть, табло DAY 02 / LEAKS 0, репетирует победную речь | ✅ C12 (речь — в C16) |
| 1:20–1:25 | Третий день: +50 °C в полдень, мороз к полуночи (термометр) | ✅ C13 |
| 1:25–1:32 | Сталь в жару растёт, в холод сжимается; труба закреплена с обоих концов (опора ANCHOR A-1, красная стрелка), деваться некуда | ✅ C14 |
| 1:32–1:37 | Днём труба выгибается над песком, ночью натягивается, как трос лебёдки; перед рассветом — «бах!» | ✅ C15 |
| 1:37–1:46 | Лопаются десятки швов, нефть бьёт гейзерами; босс под чёрным дождём с открытым ртом, всё ещё держа речь; бригада полгода отмывает пустыню | ✅ C16 (отмывание — вырезано как повтор) |
| 1:46–1:54 | В нескольких километрах петли инженера «дышат, как гармошка»: раскрываются в полдень, сжимаются ночью | ✅ C17 |
| 1:54–2:05 | 30 дней — ни капли (табло 30/0). Прорабы залезают на петлю и кричат от радости, начальник тихо рвёт карикатуру. «Единственный нефтепровод, который ещё качает в этой пустыне, — гигантский питон» | ✅ C18 |
| 2:05–2:09 | Заставка TikTok с ником автора | ❌ вырезано |

**Что вырезано и почему:** 2 рекламные вставки (≈10,6 с), заставка (≈4 с), сцена отмывания нефти бригадой соперника (повтор последствий катастрофы, без нового поворота), часть повторяющихся описательных фраз («меньше стали, меньше сварки», «пустыня делает своё», репетиция речи — показана визуально карточкой речи, без отдельной фразы). Причинно-следственная цепочка сохранена полностью: **спор о форме трубы → насмешки → жара/холод → разрыв прямой трубы → петли выдерживают → победа.**

**Слабые места оригинала, которые исправляем:** низкое разрешение (576×1054) и сильное сжатие, местами блёклый, «пыльный» цвет, размытые текстуры, артефакты интерполяции (двоение кадров), неравномерная плавность, вотермарки TikTok, «зеркалящиеся» детали персонажей (сторона карандаша и чёлки меняется от кадра к кадру), рваный темп из-за рекламы.

---

## 2. Сюжет адаптации на 60 секунд

**Логлайн:** Самый молодой инженер прокладывает нефтепровод «тысячей петель», над ним смеются все — соперник, собственный начальник, газеты и прорабы. Но пустыня днём раскаляет сталь до +50, а ночью морозит — и прямая «как клинок» труба соперника лопается гейзерами нефти, а петли инженера просто «дышат, как гармошка».

**Структура (по требованиям удержания):**

| Отрезок | Задача | Клипы | Содержание |
|---|---|---|---|
| 0–2 с | Мощный хук | C01 | Инженер крупно → взлёт камеры: сотни петель до горизонта |
| 2–10 с | Ситуация | C02–C04 | Гонка двух компаний на 300 км, приз 15 лет прибыли, условие «30 дней без утечки», девиз соперника |
| 10–25 с | Конфликт | C04–C08 | Прямая как клинок, «гигантский питон?», молодой инженер не выпрямит ни одной петли, начальник багровеет |
| 25–40 с | Динамика | C09–C13 | Соперник впереди на 180 км, пинок двери, карикатуры и «крендельки», горсть песка и «чем туже струна…», финиш соперника, жара/мороз |
| 40–52 с | Кульминация | C14–C16 | Сталь растёт, опора трещит, дуга, трос, «БАХ!», гейзеры, чёрный дождь на победную речь |
| 52–60 с | Финал + луп | C17–C18 | Петли дышат, 30 дней — ни капли, ликование, начальник рвёт карикатуру, взлёт в аэроплан = первый кадр ролика (бесшовный повтор) |

**Приём для пересмотра (loop):** последний кадр C18 — тот же аэроплан петель, которым заканчивается взлёт камеры в C01, а последняя фраза «…гигантский питон» стыкуется с первой «Он изогнул новенький нефтепровод…». Ролик зацикливается без шва.

### Сводная таблица клипов

| # | Таймкод | Длит. | Кадров | Сцена | Персонажи | Закадровый текст (VO) | Слов/с |
|---|---|---|---|---|---|---|---|
| C01 | 00:00.0–00:03.0 | 3.0 с | 90 | Тысяча петель (ХУК) | Инженер | Он изогнул новенький нефтепровод больше чем в тысячу петель. | 3.0 |
| C02 | 00:03.0–00:06.0 | 3.0 с | 90 | Гонка | — (мелкая техника) | Две компании наперегонки тянут нефть через триста километров пустыни. | 3.0 |
| C03 | 00:06.0–00:09.0 | 3.0 с | 90 | Приз и условие | Босс соперников | Приз — пятнадцать лет прибыли. Условие — тридцать дней без единой утечки. | 3.3 |
| C04 | 00:09.0–00:12.0 | 3.0 с | 90 | Девиз на грузовике | Босс соперников | Девиз босса соперников приварен к грузовику: прямая — короче всего. | 3.0 |
| C05 | 00:12.0–00:15.0 | 3.0 с | 90 | Как клинок | Рабочий соперников | Его бригады кладут трубу как по линейке. Никаких поворотов. | 3.0 |
| C06 | 00:15.0–00:18.5 | 3.5 с | 105 | Гигантский питон? | Босс соперников | И вдруг босс замечает вдали извилистую линию: «Это нефтепровод или гигантский питон?» | 3.4 |
| C07 | 00:18.5–00:21.5 | 3.0 с | 90 | Самый молодой инженер | Инженер | Самый молодой инженер на объекте не выпрямит ни одной петли. | 3.3 |
| C08 | 00:21.5–00:24.5 | 3.0 с | 90 | Начальник багровеет | Начальник, Инженер | Его собственный начальник багровеет: «Ты тратишь мою сталь на каракули!» | 3.3 |
| C09 | 00:24.5–00:28.0 | 3.5 с | 105 | Пятый месяц | Начальник (фиолетовый) | Пятый месяц: соперник впереди на сто восемьдесят километров. «Пацан угробил мой план!» | 3.4 |
| C10 | 00:28.0–00:31.5 | 3.5 с | 105 | Крендельки | Бородатый прораб, Прораб в жёлтой каске, Инженер | Газеты рисуют его трубу узлами. А прорабы: «Мы тут крендельки рисуем?» | 3.1 |
| C11 | 00:31.5–00:35.0 | 3.5 с | 105 | Горсть песка | Инженер | А он лишь пересыпает песок: «Чем туже струна, тем быстрее рвётся». | 3.1 |
| C12 | 00:35.0–00:38.0 | 3.0 с | 90 | Финиш соперника | Босс соперников | Седьмой месяц. Соперник финиширует первым и начинает качать нефть. | 3.0 |
| C13 | 00:38.0–00:41.5 | 3.5 с | 105 | Жара и мороз | Босс соперников | На третий день — пятьдесят градусов в полдень и мороз к полуночи. | 3.1 |
| C14 | 00:41.5–00:45.0 | 3.5 с | 105 | Сталь растёт | Босс соперников (фон) | Сталь в жару растёт, а в холод сжимается — но трубе деваться некуда. | 3.4 |
| C15 | 00:45.0–00:48.5 | 3.5 с | 105 | Дуга, трос… БАХ | — (труба) | Днём она выгибается дугой, ночью натягивается как трос. И перед рассветом — БАХ! | 3.4 |
| C16 | 00:48.5–00:52.0 | 3.5 с | 105 | Чёрный дождь | Босс соперников | Лопаются десятки швов. Нефть бьёт гейзером — прямо на победную речь босса. | 3.1 |
| C17 | 00:52.0–00:55.5 | 3.5 с | 105 | Гармошка | Инженер (мелко) | А петли инженера просто дышат, как гармошка: днём раскрываются, ночью сжимаются. | 3.1 |
| C18 | 00:55.5–01:00.0 | 4.5 с | 135 | Гигантский питон (ФИНАЛ) | Инженер, Начальник, Бородатый прораб, Прораб в жёлтой каске, Рабочий в красной кепке | Тридцать дней — ни капли. Ведь единственный нефтепровод, что ещё качает в этой пустыне, — гигантский питон. | 3.3 |
| | | **60,0 с** | **1800** | | | **193 слов** | **3.2** |

> Темп речи ≈3,2 слова/с — как в оригинале (≈3 слова/с). Сокращения сделаны только за счёт повторов; ключевые формулировки оригинала сохранены.

---

## 3. Полный список персонажей

Имён в оригинале нет — используем рабочие названия по их роли в рассказе.

| # | Рабочее имя | Сторона | Роль | Где в оригинале | Клипы адаптации |
|---|---|---|---|---|---|
| 1 | **Инженер** (Young Engineer) | TRAILBLAZER (бирюзовая труба) | Главный герой: чёрные волосы, карандаш за ухом, бирюзовая куртка | 0:00, 0:28–0:37, 0:45–0:48, 1:00–1:13, 1:49, 1:55–2:01 | C01, C07, C08, C10, C11, C17, C18 |
| 2 | **Босс соперников** (Rival Boss) | SHARPEDGE (оранжевая труба) | Антагонист: жёлтая каска, тёмные очки, румянец, зубочистка, оранжевый жилет | 0:07–0:14, 0:23–0:27, 1:14–1:25, 1:26–1:29, 1:35–1:46 | C03, C04, C06, C12, C13, C14, C16 |
| 3 | **Начальник** (Old Boss) | TRAILBLAZER | Руководитель инженера: лысина с седыми боками, очки, усы-«морж», серая рубашка с галстуком. **«Фиолетовый персонаж» — это он же в гневе** (лицо багровеет до фиолетового) | 0:42–0:55, 2:00–2:05 | C08, C09 (фиолетовый), C18 (снова белый) |
| 4 | **Бородатый прораб** (Bearded Foreman) | TRAILBLAZER | Скептик с газетой «PIPE DREAM?»: оливковая кепка с очками, длинные волосы, борода | 0:56–0:59, 1:57–1:59 | C10, C18 |
| 5 | **Прораб в жёлтой каске** (Mustached Foreman) | TRAILBLAZER | Скептик: ярко-жёлтая каска, седые усы, хаки-рубашка | 1:00–1:02, 1:57–1:59 | C10, C18 |
| 6 | **Рабочий в красной кепке** (Red-Cap Worker) | TRAILBLAZER | Рабочий бригады инженера: красная кепка, усы, хаки; в финале ликует на трубе | 0:38–0:41, 1:57–1:59 | C18 |
| 7 | **Рабочий соперников** (Rival Crewman) | SHARPEDGE | Массовка соперника: оранжевая каска, чёрные «П»-образные усы, оранжевый комбинезон | 0:20, 1:19–1:20, 1:47 | C05 |

> Второй рабочий соперника (тёмная кепка, ведро) появляется только в вырезанной сцене отмывания нефти — в адаптацию не входит.

---

## 4. Character Sheets

Общие правила для всех героев:
- **Голова:** большая, почти идеальный круг (чуть шире, чем высота), матовая белая (у всех, кроме начальника в гневе). **Нет носа, нет ушей.** Толстый чёрный контур.
- **Лицо:** минимализм — короткие толстые чёрные брови (главный носитель эмоции), маленькие чёрные овальные глаза, рот-линия. Зубы рисуются только в оскале (прямоугольник с вертикальными чёрточками).
- **Конечности:** тонкие чёрные «палочки-лапшинки» без суставов (rubber-hose), кисти — маленькие круглые чёрные «варежки», стопы — маленькие чёрные овалы.
- **Контур:** везде толстая чёрная «чернильная» линия с лёгкой вариацией толщины, как в рисованном 2D.
- **Рендер (апгрейд):** персонажи — чистый toon-shaded 3D с мягким переходом света и тени (2–3 тона), лёгким rim-light и мягкой тенью на земле; текстуры ткани едва заметны (пинстрайп, швы). Никакого фотореализма.

### 4.1. Инженер (Young Engineer) — главный герой

| Параметр | Описание |
|---|---|
| 1. Голова | Большая круглая матово-белая, ≈30 % роста; ширина головы ≈1,1× ширины корпуса. Пропорции фигуры ≈3,3 головы. |
| 2. Лицо | Короткие толстые чёрные брови, слегка скошенные к переносице (уверенность); маленькие чёрные горизонтальные овальные глаза, часто полуприкрыты; рот — короткая линия или лёгкая односторонняя ухмылка. |
| 3. Волосы | Иссиня-чёрное глянцевое каре-«шлем»: закрывает макушку, затылок и бока до уровня щёк, длинная косая чёлка через лоб. Одна тонкая белая дуга-блик и короткая линия пробора на макушке. |
| 4. Головной убор | Нет (белая каска лежит рядом на ящике, но он её не носит). **Жёлтый карандаш** с тёмным заточенным кончиком воткнут в волосы **за правым ухом** (в фас — слева для зрителя), кончиком вверх. |
| 5. Одежда, аксессуары | Бирюзово-зелёная рабочая куртка до бёдер (#1F9C8E), тонкие тёмные вертикальные полоски, молния по центру, отложной воротник, нагрудный карман с клапаном, маленький круглый кремовый значок на левой стороне груди; тонкий коричневый кожаный ремень по диагонали — с правого плеча к левому бедру (ремень тубуса для чертежей). Реквизит: ярко-синий чертёж с белой схемой петли, чёрная рация с антенной, красный термос с деревянной крышкой. |
| 6. Пропорции тела | Голова 30 % / корпус-куртка 32 % / ноги 38 %. Корпус — узкий вытянутый овал. Руки достают до середины бедра. |
| 7. Палитра | Голова #FFFFFF (тени #E3E6EA), волосы #111111 (блик #FFFFFF), куртка #1F9C8E / полоски #157A6F / тень #0F5E56, ремень #8A5A2B, значок #F3E6C4, карандаш #F7C531, контур #111111. |
| 8. Эмоции | Спокойная самоуверенность (полуприкрытые глаза + ухмылка), невозмутимость с закрытыми глазами, одна поднятая бровь, тихая довольная улыбка. **Никогда не паникует и не кричит.** |
| 9. Походка, движения | Мало движений, всё экономно: стоит ровно, слегка наклоняет голову, неторопливо постукивает карандашом, пересыпает песок. Шаг — спокойный, пружинистый, ноги-лапшинки мягко гнутся. |

### 4.2. Босс соперников (Rival Boss) — антагонист

| Параметр | Описание |
|---|---|
| 1. Голова | Большая круглая белая; ≈3 головы рост. Форма чуть приплюснута сверху под каской. |
| 2. Лицо | Чёрные глянцевые округлые очки-авиаторы **всегда на глазах** (глаза никогда не видны); розовые круглые румянцы на обеих щеках (#F59AA6); рот — самодовольная ухмылка, широкий смех с открытым ртом или оскал из стиснутых зубов; **зубочистка** (светлое дерево) в углу рта. Брови не видны (скрыты очками/каской). |
| 3. Волосы | Короткие каштановые (#7A4A2A), видны из-под каски по бокам и сзади. |
| 4. Головной убор | Глянцевая бледно-золотая каска (#EBD48C) с рельефным гребнем по центру и маленьким оранжевым значком спереди, козырёк. |
| 5. Одежда, аксессуары | Ярко-оранжевый сигнальный жилет (#F57C1F): две горизонтальные серебристые светоотражающие полосы, вертикальные светоотражающие лямки, четыре кармана с клапанами внизу, чёрная рация на лямке, маленький круглый значок-«манометр» на правой стороне груди; под жилетом — тёмно-синяя рубашка. Реквизит: рация, огромные золотые ножницы, белая карточка с речью, ящики SHARPEDGE. |
| 6. Пропорции тела | Голова 32 % / корпус 36 % (яйцевидный, шире книзу) / ноги 32 %. Чуть коренастее инженера. |
| 7. Палитра | Голова #FFFFFF, румянец #F59AA6, очки #0D0D0D с бликом неба, каска #EBD48C / значок #F2672A, жилет #F57C1F / тень #C85A12, светоотражатели #E8EEF2, рубашка #1F2A44. |
| 8. Эмоции | Самодовольство, высокомерная ухмылка, насмешливый хохот, «большой палец вверх», гордость; затем оскал от жары, дрожь от холода, ступор и шок с отвисшей челюстью. |
| 9. Походка, движения | Развязная походка вразвалку, грудь колесом, широкие жесты (вытянутая рука с рацией, тычок пальцем), зубочистка постоянно перекатывается. |

### 4.3. Начальник (Old Boss) — два состояния: белый / фиолетовый

| Параметр | Описание |
|---|---|
| 1. Голова | Большая круглая; ≈2,8 головы рост. Лысая макушка, по бокам — два плоских светло-серых пучка волос (как «наушники»). |
| 2. Лицо | Тонкие круглые очки в проволочной оправе; большие пушистые седые усы-«морж», закрывающие рот; густые сердитые брови. **Обычное состояние** — лицо белое. **Гнев** — всё лицо и голова заливаются глубоким фиолетовым (#8E4FC9, тени #6C34A8), усы становятся тёмно-фиолетово-серыми; очки, седые боковые пучки и одежда **не меняются**; над головой — белые облачка пара. |
| 3. Волосы | Только боковые светло-серые пучки (#C9CDD2), макушка лысая. |
| 4. Головной убор | Нет (белая каска лежит на столе в вагончике). |
| 5. Одежда, аксессуары | Светло-серая офисная рубашка с коротким рукавом и тонкими вертикальными полосками (#AEB4BD), белый острый воротник, тёмно-синий галстук (#1E3A6E) с зажимом, ручки в левом нагрудном кармане, два нагрудных кармана, белый бейдж на клипсе на животе, коричневый ремень с квадратной пряжкой. Реквизит: бумажная карта маршрута, газета «PIPE DREAM?». |
| 6. Пропорции тела | Голова 34 % / круглый живот-бочонок 40 % (шире головы в 1,2 раза) / короткие ноги 26 %. |
| 7. Палитра | Лицо #FFFFFF ↔ #8E4FC9; рубашка #AEB4BD / полоски #8F959E; галстук #1E3A6E; ремень #6B3F1F; бейдж #F4F4F4; очки #2B2B2B. |
| 8. Эмоции | Ворчливость, комичный «двойной взгляд» (карта → петля → карта), закипание и ярость, топот, крик; в финале — тихое смирение (молча рвёт газету). |
| 9. Походка, движения | Тяжёлая переваливающаяся походка, топает короткими ногами, пинает дверь, трясёт кулаком; движения резкие, с замахом. |

### 4.4. Бородатый прораб (Bearded Foreman)

| Параметр | Описание |
|---|---|
| 1. Голова | Большая круглая белая, ≈3 головы рост. |
| 2. Лицо | Густые чёрные хмурые брови, маленькие чёрные глаза, короткий рот, едва видный из-под бороды. |
| 3. Волосы | Длинные прямые каштановые волосы до плеч (#6B4024), большая окладистая каштановая борода. |
| 4. Головной убор | Тёмно-оливковая кепка-«патрулька» (#4E5A2E) с маленькой круглой белой эмблемой спереди, на кепке сверху лежат чёрные солнцезащитные очки. |
| 5. Одежда, аксессуары | Оливково-хаки разгрузочный жилет с множеством карманов (#6B6B3A) поверх хаки-рубашки, коричневый ремень, бейдж. Реквизит: газета «THE BASIN HERALD — PIPE DREAM?» с карикатурой трубы, завязанной узлом. |
| 6. Пропорции | Голова 30 % / корпус 37 % / ноги 33 %. |
| 7. Палитра | #FFFFFF, #6B4024, #4E5A2E, #6B6B3A, #C9B98A (рубашка). |
| 8. Эмоции | Скепсис, недовольство, насмешка; в финале — ликование с поднятыми руками. |
| 9. Движения | Хлопает газетой, наступает на инженера, в финале прыгает на трубе. |

### 4.5. Прораб в жёлтой каске (Mustached Foreman)

| Параметр | Описание |
|---|---|
| 1. Голова | Большая круглая белая, ≈3 головы. |
| 2. Лицо | Строгие чёрные брови, маленькие глаза, пушистые седые усы-«руль» (#D9DCE0). |
| 3. Волосы | Не видны (под каской). |
| 4. Головной убор | Ярко-лимонно-жёлтая каска (#FFC51E) — **заметно насыщеннее**, чем бледно-золотая каска босса соперников. |
| 5. Одежда | Хаки-оливковая рубашка на пуговицах с нагрудным карманом (#8C8455), коричневый ремень с пряжкой. |
| 6. Пропорции | Голова 30 % / широкий круглый корпус 38 % / ноги 32 %. |
| 7. Палитра | #FFFFFF, #FFC51E, #D9DCE0, #8C8455. |
| 8. Эмоции | Сердитое неодобрение → радость в финале. |
| 9. Движения | Нависает над инженером, в финале машет руками на трубе. |

### 4.6. Рабочий в красной кепке (Red-Cap Worker)

| Параметр | Описание |
|---|---|
| 1. Голова | Большая круглая белая, ≈3,2 головы. Сзади видны короткие каштановые волосы. |
| 2. Лицо | Маленькие глаза, небольшие седые усы, простая улыбка. |
| 3–4. Волосы / убор | Короткие каштановые волосы; красная бейсболка (#D23B2E). |
| 5. Одежда | Бежево-хаки рабочая рубашка, коричневый ремень; реквизит — белая мерная рейка. |
| 6. Пропорции | Голова 30 % / корпус 35 % / ноги 35 %. |
| 7. Палитра | #FFFFFF, #D23B2E, #C9B98A, #6B3F1F. |
| 8. Эмоции | Ликование (финал). |
| 9. Движения | Прыгает с поднятыми руками. |

### 4.7. Рабочий соперников (Rival Crewman)

| Параметр | Описание |
|---|---|
| 1. Голова | Большая круглая белая. |
| 2. Лицо | Угрюмые брови, толстые чёрные «блочные» усы, обрамляющие опущенный рот (форма буквы «П»). |
| 3–4. Волосы / убор | Оранжевая каска (#F2862A) с подбородочным ремешком. |
| 5. Одежда | Оранжевый рабочий комбинезон (#E26A22) с тёмно-синим воротником. |
| 6. Пропорции | Голова 30 % / корпус-«фасолина» 38 % / ноги 32 %. |
| 7. Палитра | #FFFFFF, #F2862A, #E26A22, #1F2A44. |
| 8. Эмоции | Угрюмость, исполнительность. |
| 9. Движения | Чёткий армейский шаг. |

### Канонические английские блоки описаний (вставлены в каждый промпт без изменений)

#### BLOCK — Инженер

```text
THE YOUNG ENGINEER: a slim cartoon young man about 3.3 heads tall; large perfectly round matte white head; glossy jet-black helmet-shaped bob haircut with a sweeping fringe across the forehead, hair covering the sides down to cheek level, one thin white shine line on the hair; a short yellow pencil with a dark sharpened tip tucked into the hair behind his right ear; short thick slightly angled black eyebrows, small black oval eyes, tiny simple line mouth; teal-green hip-length work jacket with thin darker vertical pinstripes, a center zipper, a flap chest pocket and a small round cream badge on the left chest, a thin brown leather strap worn diagonally across the chest from the right shoulder to the left hip; thin black noodle-like stick arms and legs, small round black hands and small black feet
```

#### BLOCK — Босс соперников

```text
THE RIVAL BOSS: a cocky cartoon foreman about 3 heads tall; large round white head with rosy pink blush circles on both cheeks; glossy black rounded aviator sunglasses that always hide his eyes; a thin light-wood toothpick in the corner of his mouth; short chestnut-brown hair peeking out under a glossy pale-gold hard hat with a raised center ridge and a small orange badge on the front; bright orange hi-vis safety vest with two horizontal silver reflective stripes, vertical reflective shoulder straps, four flap pockets and a black walkie-talkie clipped to the chest strap, navy shirt underneath; egg-shaped torso; thin black stick arms and legs, small round black hands
```

#### BLOCK — Начальник — обычное состояние

```text
THE OLD BOSS (the engineer's own manager): a stout elderly cartoon man about 2.8 heads tall; large round head, bald on top, with two flat light-gray hair tufts on the sides; thin round wire-rimmed glasses; a big bushy gray walrus mustache hiding the mouth; thick grumpy eyebrows; light-gray short-sleeve office shirt with thin vertical pinstripes, white pointed collar, navy-blue necktie with a small tie clip, pens in the left chest pocket, a white ID badge clipped at the belly, brown belt with a square buckle; round barrel-shaped belly; thin black stick arms and short stick legs; his face and head are matte white (calm state)
```

#### BLOCK — Начальник — состояние гнева (фиолетовый)

```text
THE OLD BOSS (the engineer's own manager): a stout elderly cartoon man about 2.8 heads tall; large round head, bald on top, with two flat light-gray hair tufts on the sides; thin round wire-rimmed glasses; a big bushy gray walrus mustache hiding the mouth; thick grumpy eyebrows; light-gray short-sleeve office shirt with thin vertical pinstripes, white pointed collar, navy-blue necktie with a small tie clip, pens in the left chest pocket, a white ID badge clipped at the belly, brown belt with a square buckle; round barrel-shaped belly; thin black stick arms and short stick legs; RAGE STATE: his whole face and head are flushed deep violet-purple, the mustache turns dark purple-gray, while the glasses, the gray side tufts and the outfit stay exactly the same
```

#### BLOCK — Бородатый прораб

```text
THE BEARDED FOREMAN: large round white head, long straight brown hair down to the shoulders and a big full brown beard, thick black frowning eyebrows, small black eyes; dark olive-green patrol cap with a small round white emblem on the front and black sunglasses resting on top of the cap; olive-khaki utility vest with many pockets over a khaki shirt, brown belt; thin black stick arms and legs
```

#### BLOCK — Прораб в жёлтой каске

```text
THE MUSTACHED FOREMAN: large round white head, bright lemon-yellow hard hat (clearly more saturated than the Rival Boss's pale-gold hat), bushy gray handlebar mustache, stern black eyebrows, small black eyes; khaki-olive button-up work shirt with a chest pocket and a brown belt; wide round body; thin black stick arms and legs
```

#### BLOCK — Рабочий в красной кепке

```text
THE RED-CAP WORKER: large round white head, red baseball cap, short brown hair, small gray mustache, khaki work shirt with a brown belt, thin black stick arms and legs
```

#### BLOCK — Рабочий соперников

```text
THE RIVAL CREWMAN: large round white head, orange hard hat with a chin strap, a thick black blocky mustache framing a grim downturned mouth, gloomy eyebrows, orange work coverall with a navy collar, thin black stick arms and legs
```

---

## 5. Промпты для референсов персонажей

Порядок: сначала генерируйте **turnaround** (4 ракурса), выбирайте лучший вариант, затем на его основе — **лист эмоций** (через image-to-image / character reference). Фон — нейтральный светло-серый, чтобы референс чисто «вырезался». Рекомендуемый формат референсов — 16:9 или 3:2 (листы), 2048 px по длинной стороне.

### REF-01 — Инженер: turnaround

```text
Character model sheet (turnaround) for a premium animated short film. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Show the same character four times in a row, full body, neutral standing pose, evenly spaced: front view, three-quarter view, side profile, back view. THE YOUNG ENGINEER: a slim cartoon young man about 3.3 heads tall; large perfectly round matte white head; glossy jet-black helmet-shaped bob haircut with a sweeping fringe across the forehead, hair covering the sides down to cheek level, one thin white shine line on the hair; a short yellow pencil with a dark sharpened tip tucked into the hair behind his right ear; short thick slightly angled black eyebrows, small black oval eyes, tiny simple line mouth; teal-green hip-length work jacket with thin darker vertical pinstripes, a center zipper, a flap chest pocket and a small round cream badge on the left chest, a thin brown leather strap worn diagonally across the chest from the right shoulder to the left hip; thin black noodle-like stick arms and legs, small round black hands and small black feet. Calm confident posture, arms relaxed at his sides. Clean flat light-gray studio background, soft even lighting, soft contact shadow under each pose, identical proportions and colors in every view, no text, no labels, no logos.
```

### REF-02 — Инженер: лист эмоций

```text
Character expression sheet for a premium animated short film. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Six head-and-shoulders portraits of the same character in a 3x2 grid: 1) calm half-lidded confident look with a tiny one-sided smirk, 2) one eyebrow raised, unimpressed, 3) eyes closed, serene, small peaceful smile, 4) focused determined frown, 5) quiet satisfied smile looking at camera, 6) side view tapping a blue blueprint with the yellow pencil. THE YOUNG ENGINEER: a slim cartoon young man about 3.3 heads tall; large perfectly round matte white head; glossy jet-black helmet-shaped bob haircut with a sweeping fringe across the forehead, hair covering the sides down to cheek level, one thin white shine line on the hair; a short yellow pencil with a dark sharpened tip tucked into the hair behind his right ear; short thick slightly angled black eyebrows, small black oval eyes, tiny simple line mouth; teal-green hip-length work jacket with thin darker vertical pinstripes, a center zipper, a flap chest pocket and a small round cream badge on the left chest, a thin brown leather strap worn diagonally across the chest from the right shoulder to the left hip; thin black noodle-like stick arms and legs, small round black hands and small black feet. Only the eyebrows, eyes and mouth change between portraits; hair, pencil, jacket and head shape stay identical. Clean light-gray background, soft even lighting, no text.
```

### REF-03 — Босс соперников: turnaround

```text
Character model sheet (turnaround) for a premium animated short film. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Show the same character four times in a row, full body, evenly spaced: front view, three-quarter view, side profile, back view. THE RIVAL BOSS: a cocky cartoon foreman about 3 heads tall; large round white head with rosy pink blush circles on both cheeks; glossy black rounded aviator sunglasses that always hide his eyes; a thin light-wood toothpick in the corner of his mouth; short chestnut-brown hair peeking out under a glossy pale-gold hard hat with a raised center ridge and a small orange badge on the front; bright orange hi-vis safety vest with two horizontal silver reflective stripes, vertical reflective shoulder straps, four flap pockets and a black walkie-talkie clipped to the chest strap, navy shirt underneath; egg-shaped torso; thin black stick arms and legs, small round black hands. Swaggering confident stance, chest puffed out, one hand holding the black walkie-talkie. Clean flat light-gray studio background, soft even lighting, soft contact shadows, identical proportions and colors in every view, no text, no labels, no logos.
```

### REF-04 — Босс соперников: лист эмоций

```text
Character expression sheet for a premium animated short film. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Six head-and-shoulders portraits of the same character in a 3x2 grid: 1) smug closed-mouth smirk with the toothpick, 2) wide mocking laugh with the mouth wide open while holding a walkie-talkie, 3) proud thumbs-up, 4) gritted-teeth grimace (a wide rectangular mouth showing teeth) with sweat drops, 5) shivering with chattering teeth and tiny frost on the hard hat, 6) shocked frozen face with the jaw dropped and the toothpick falling. THE RIVAL BOSS: a cocky cartoon foreman about 3 heads tall; large round white head with rosy pink blush circles on both cheeks; glossy black rounded aviator sunglasses that always hide his eyes; a thin light-wood toothpick in the corner of his mouth; short chestnut-brown hair peeking out under a glossy pale-gold hard hat with a raised center ridge and a small orange badge on the front; bright orange hi-vis safety vest with two horizontal silver reflective stripes, vertical reflective shoulder straps, four flap pockets and a black walkie-talkie clipped to the chest strap, navy shirt underneath; egg-shaped torso; thin black stick arms and legs, small round black hands. The sunglasses always stay on and always hide his eyes; only the mouth, blush and head tilt change. Clean light-gray background, soft even lighting, no text.
```

### REF-05 — Начальник: turnaround (белое лицо)

```text
Character model sheet (turnaround) for a premium animated short film. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Show the same character four times in a row, full body, evenly spaced: front view, three-quarter view, side profile, back view. THE OLD BOSS (the engineer's own manager): a stout elderly cartoon man about 2.8 heads tall; large round head, bald on top, with two flat light-gray hair tufts on the sides; thin round wire-rimmed glasses; a big bushy gray walrus mustache hiding the mouth; thick grumpy eyebrows; light-gray short-sleeve office shirt with thin vertical pinstripes, white pointed collar, navy-blue necktie with a small tie clip, pens in the left chest pocket, a white ID badge clipped at the belly, brown belt with a square buckle; round barrel-shaped belly; thin black stick arms and short stick legs; his face and head are matte white (calm state). Grumpy stance, hands on his round belly. Clean flat light-gray studio background, soft even lighting, soft contact shadows, identical proportions and colors in every view, no text, no labels, no logos.
```

### REF-06 — Начальник: состояние гнева (фиолетовое лицо) + эмоции

```text
Character expression sheet for a premium animated short film. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Six head-and-shoulders portraits of the same elderly character in a 3x2 grid showing his transformation: 1) calm white face looking down at a paper map, 2) white face doing a comedic double-take, eyebrows shooting up, 3) a violet-purple flush rising from the chin to the middle of the face, 4) the whole head fully deep violet-purple with small white steam puffs above it, shouting with the mustache flapping, 5) full purple face, furious frown, fist raised, 6) calm white face again, quietly resigned, tearing a newspaper. THE OLD BOSS (the engineer's own manager): a stout elderly cartoon man about 2.8 heads tall; large round head, bald on top, with two flat light-gray hair tufts on the sides; thin round wire-rimmed glasses; a big bushy gray walrus mustache hiding the mouth; thick grumpy eyebrows; light-gray short-sleeve office shirt with thin vertical pinstripes, white pointed collar, navy-blue necktie with a small tie clip, pens in the left chest pocket, a white ID badge clipped at the belly, brown belt with a square buckle; round barrel-shaped belly; thin black stick arms and short stick legs. In the purple state only the skin color changes to deep violet-purple and the mustache to dark purple-gray; the glasses, gray side tufts, shirt and tie stay identical. Clean light-gray background, soft even lighting, no text.
```

### REF-07a — Бородатый прораб

```text
Character model sheet (turnaround) for a premium animated short film. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Show the same character four times in a row, full body, evenly spaced: front view, three-quarter view, side profile, back view. THE BEARDED FOREMAN: large round white head, long straight brown hair down to the shoulders and a big full brown beard, thick black frowning eyebrows, small black eyes; dark olive-green patrol cap with a small round white emblem on the front and black sunglasses resting on top of the cap; olive-khaki utility vest with many pockets over a khaki shirt, brown belt; thin black stick arms and legs. Skeptical stance, holding a folded newspaper under one arm. Clean flat light-gray studio background, soft even lighting, soft contact shadows, identical proportions and colors in every view, no text, no labels, no logos.
```

### REF-07b — Прораб в жёлтой каске

```text
Character model sheet (turnaround) for a premium animated short film. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Show the same character four times in a row, full body, evenly spaced: front view, three-quarter view, side profile, back view. THE MUSTACHED FOREMAN: large round white head, bright lemon-yellow hard hat (clearly more saturated than the Rival Boss's pale-gold hat), bushy gray handlebar mustache, stern black eyebrows, small black eyes; khaki-olive button-up work shirt with a chest pocket and a brown belt; wide round body; thin black stick arms and legs. Stern stance, hands on hips. Clean flat light-gray studio background, soft even lighting, soft contact shadows, identical proportions and colors in every view, no text, no labels, no logos.
```

### REF-07c — Рабочий в красной кепке

```text
Character model sheet (turnaround) for a premium animated short film. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Show the same character four times in a row, full body, evenly spaced: front view, three-quarter view, side profile, back view. THE RED-CAP WORKER: large round white head, red baseball cap, short brown hair, small gray mustache, khaki work shirt with a brown belt, thin black stick arms and legs, holding a white measuring rod. Relaxed stance. Clean flat light-gray studio background, soft even lighting, soft contact shadows, identical proportions and colors in every view, no text, no labels, no logos.
```

### REF-07d — Бригада инженера вместе (групповой лист, для проверки единства стиля)

```text
Character lineup sheet for a premium animated short film. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Three different characters standing side by side, full body, front view, then the same three in three-quarter view below. Left: THE BEARDED FOREMAN: large round white head, long straight brown hair down to the shoulders and a big full brown beard, thick black frowning eyebrows, small black eyes; dark olive-green patrol cap with a small round white emblem on the front and black sunglasses resting on top of the cap; olive-khaki utility vest with many pockets over a khaki shirt, brown belt; thin black stick arms and legs, holding a folded newspaper. Center: THE MUSTACHED FOREMAN: large round white head, bright lemon-yellow hard hat (clearly more saturated than the Rival Boss's pale-gold hat), bushy gray handlebar mustache, stern black eyebrows, small black eyes; khaki-olive button-up work shirt with a chest pocket and a brown belt; wide round body; thin black stick arms and legs. Right: THE RED-CAP WORKER: large round white head, red baseball cap, short brown hair, small gray mustache, khaki work shirt with a brown belt, thin black stick arms and legs, holding a white measuring rod. All three share the same simple cartoon construction: large round white heads, thin black stick limbs, bold black outlines. Clean flat light-gray background, soft even lighting, no text, no logos.
```

### REF-08 — Рабочий соперников

```text
Character model sheet for a premium animated short film. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Full body, front view, three-quarter view and side profile of THE RIVAL CREWMAN: large round white head, orange hard hat with a chin strap, a thick black blocky mustache framing a grim downturned mouth, gloomy eyebrows, orange work coverall with a navy collar, thin black stick arms and legs, marching with a stiff military stride in the side view. Clean flat light-gray background, soft even lighting, identical proportions in every view, no text.
```

### REF-09 — Сравнительный лист роста (для контроля масштаба)

```text
Height comparison lineup for a premium animated short film. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Seven cartoon characters standing in one row on a flat ground line, front view, with correct relative heights: THE YOUNG ENGINEER: a slim cartoon young man about 3.3 heads tall; large perfectly round matte white head; glossy jet-black helmet-shaped bob haircut with a sweeping fringe across the forehead, hair covering the sides down to cheek level, one thin white shine line on the hair; a short yellow pencil with a dark sharpened tip tucked into the hair behind his right ear; short thick slightly angled black eyebrows, small black oval eyes, tiny simple line mouth; teal-green hip-length work jacket with thin darker vertical pinstripes, a center zipper, a flap chest pocket and a small round cream badge on the left chest, a thin brown leather strap worn diagonally across the chest from the right shoulder to the left hip; thin black noodle-like stick arms and legs, small round black hands and small black feet; THE RIVAL BOSS: a cocky cartoon foreman about 3 heads tall; large round white head with rosy pink blush circles on both cheeks; glossy black rounded aviator sunglasses that always hide his eyes; a thin light-wood toothpick in the corner of his mouth; short chestnut-brown hair peeking out under a glossy pale-gold hard hat with a raised center ridge and a small orange badge on the front; bright orange hi-vis safety vest with two horizontal silver reflective stripes, vertical reflective shoulder straps, four flap pockets and a black walkie-talkie clipped to the chest strap, navy shirt underneath; egg-shaped torso; thin black stick arms and legs, small round black hands; THE OLD BOSS (the engineer's own manager): a stout elderly cartoon man about 2.8 heads tall; large round head, bald on top, with two flat light-gray hair tufts on the sides; thin round wire-rimmed glasses; a big bushy gray walrus mustache hiding the mouth; thick grumpy eyebrows; light-gray short-sleeve office shirt with thin vertical pinstripes, white pointed collar, navy-blue necktie with a small tie clip, pens in the left chest pocket, a white ID badge clipped at the belly, brown belt with a square buckle; round barrel-shaped belly; thin black stick arms and short stick legs; his face and head are matte white (calm state); THE BEARDED FOREMAN: large round white head, long straight brown hair down to the shoulders and a big full brown beard, thick black frowning eyebrows, small black eyes; dark olive-green patrol cap with a small round white emblem on the front and black sunglasses resting on top of the cap; olive-khaki utility vest with many pockets over a khaki shirt, brown belt; thin black stick arms and legs; THE MUSTACHED FOREMAN: large round white head, bright lemon-yellow hard hat (clearly more saturated than the Rival Boss's pale-gold hat), bushy gray handlebar mustache, stern black eyebrows, small black eyes; khaki-olive button-up work shirt with a chest pocket and a brown belt; wide round body; thin black stick arms and legs; THE RED-CAP WORKER: large round white head, red baseball cap, short brown hair, small gray mustache, khaki work shirt with a brown belt, thin black stick arms and legs; THE RIVAL CREWMAN: large round white head, orange hard hat with a chin strap, a thick black blocky mustache framing a grim downturned mouth, gloomy eyebrows, orange work coverall with a navy collar, thin black stick arms and legs. The Old Boss is the shortest and widest, the Young Engineer is the tallest and slimmest. Clean light-gray background, soft even lighting, no text, no labels.
```

---

## 6. Style Guide

**Формула стиля:** *«тот же мультфильм, но сделанный дорогой студией»* — персонажи остаются простыми 2D-фигурками с толстым контуром, а мир вокруг них становится богатым стилизованным 3D уровня полнометражной анимации.

### 6.1. Что сохраняем из оригинала (идентичность)
- Большие круглые белые головы без носа и ушей, толстый чёрный контур, ноги-палочки.
- Цветовое кодирование сторон: **бирюза/хаки = TRAILBLAZER (инженер)**, **оранжевый = SHARPEDGE (соперник)**.
- Пухлые кремовые «мультяшные» облака, синее небо, тёплая песочная пустыня.
- Отрывной календарь как переход, красная полупрозрачная стрелка-инфографика, тайм-лапсы день/ночь.
- Субтитры по одному слову, белые с чёрной обводкой, по центру в нижней половине кадра.

### 6.2. Что улучшаем
| Было | Стало |
|---|---|
| 576×1054, сжатие, мыло | 1080×1920, чистые детали, чёткий контур персонажей |
| Блёклый, местами «пыльный» цвет | Насыщенная чистая палитра (ниже), без серой вуали |
| Плоские тени, слабые блики | Мягкие реалистичные тени, ambient occlusion, глянцевые отражения неба и солнца на трубах |
| Двоение кадров при интерполяции | Нативные 30 fps без ghosting, motion blur 180° только на быстрых движениях |
| Неровная камера | Плавные кинематографичные движения по заданным траекториям, без случайной тряски |
| «Зеркалящиеся» детали | Жёсткая фиксация сторон: карандаш за **правым** ухом, ремень с **правого** плеча, значок на **левой** стороне груди |

### 6.3. Палитра

| Элемент | Основной | Свет | Тень |
|---|---|---|---|
| Небо (зенит → горизонт) | #2F7DE1 | #9CC9F2 у горизонта, тёплая дымка #F4D9B0 | — |
| Облака | #FFF6E3 | #FFFFFF | тёплая #E8C9A0 / сиреневая #C9B8D8 |
| Бирюзовая труба инженера | #17A398 | #5FE0CF (спекуляр) | #0B6E6A |
| Хомуты / фланцы | хомуты #1F2E6B | — | фланцы #145A4E |
| Оранжевая труба соперника | #F2672A | #FF9A57 | #B6431A |
| Песок (светлый / средний / тень) | #E9B477 | #F2C38E (дальние дюны) | #B9733F |
| Земля, гравийная дорога | #8E4B2C | — | #5A3424, камни #3A3030 |
| Нефть | #1A120D | янтарный блик #7A4A1E | — |
| Рассвет (верх → низ) | #6E5BC7 → #E7A1B5 → #F6B37D | | |
| Ночь | #0E1B3D, звёзды #FFFFFF | лунный свет #8FB4FF | |
| Интерьер вагончика | стены #1C8C86 | пол #C98A4B | потолок #A9D6CF |

### 6.4. Свет
- **День (основной):** высокое солнце сверху-слева/справа, тёплый ключ (≈5600 K с золотым оттенком), холодная заливка от неба, чёткие, но мягкие по краю тени, rim-light на персонажах для отделения от фона, блики «скользят» по трубам при движении камеры.
- **Полдень-жара (C13–C15):** более белый жёсткий свет, марево у горизонта.
- **Ночь:** синий лунный свет, звёзды, тёплые практические огни вагончика/грузовика.
- **Рассвет (C15–C16):** фиолетово-розовое небо, низкий тёплый контровой свет, янтарные блики на нефти.

### 6.5. Анимация
- Мультяшный тайминг: антиципация → действие → лёгкий overshoot; голова чуть «пружинит» на резких движениях (squash & stretch не более 5 %, форма головы остаётся кругом).
- Ноги и руки — гибкие «лапшинки» без суставов, гнутся плавной дугой.
- Эмоцию несут брови и рот; моргание каждые 2–4 с (у инженера и начальника; у босса — не видно за очками).
- Вторичная анимация: зубочистка босса, усы начальника, развевающаяся газета, пыль, марево, облака медленно дрейфуют.

### 6.6. Камера и композиция (9:16)
- Объективы: 18–24 мм — широкие планы и масштаб труб; 35 мм — средние; 50–85 мм — крупные.
- Лицо главного объекта — в **верхней трети** кадра; нижние ≈30 % оставлять «спокойными» под субтитры.
- Безопасные зоны TikTok/Reels/Shorts при 1080×1920: сверху 120 px, снизу 380 px, справа 140 px — без важных деталей.
- Один визуальный центр на кадр; ведущие линии труб — к точке схода в верхней трети.
- Движения: dolly-in, crane/drone pull-out, orbit, whip-pan как переход, tilt-up. **Никакой случайной тряски.**

### 6.7. Субтитры
- По одному слову (как в оригинале), заглавные, жирный округлый шрифт с кириллицей (например, Montserrat Black / Rubik ExtraBold / Gilroy Heavy), белая заливка, чёрная обводка 8–10 px, мягкая тень.
- Центр по горизонтали, вертикаль ≈68–72 % высоты кадра (y ≈ 1320–1380 px).
- Появление: быстрый «pop» (масштаб 90 → 100 % за 3 кадра).

---

## 7. Environment Guide

Мир — нефтяная стройка в бескрайней пустыне. Две трассы идут параллельно на расстоянии нескольких километров, каждая со своей гравийной дорогой обслуживания.

### 7.1. Пустыня (общая)
Бескрайние дюны с рябью от ветра (золотой песок), участки твёрдой оранжевой и красно-коричневой земли, россыпи тёмных камешков и камней (чёрные, серые, ржаво-оранжевые), далёкие пологие дюны в тёплой дымке, иногда крошечные пальмы-оазис на горизонте.

### 7.2. Трасса инженера — бирюзовый нефтепровод (TRAILBLAZER)
- **Труба:** толстая глянцевая бирюзовая (≈1,2 м диаметр по масштабу персонажей — труба выше их плеч), лежит на бежевых бетонных опорах-«шпалах» на высоте ≈0,5–1 м над песком.
- **Детали:** парные тёмно-синие хомуты через равные промежутки, большие тёмно-зелёные фланцы с болтами на стыках, белая маркировка на боку.
- **Геометрия петель:** каждые ~300 м труба поворачивает на 90° в **одну и ту же сторону** (вправо от дороги), уходит в сторону и возвращается огромной округлой U/Ω-образной петлёй — с высоты линия выглядит как длинная цепочка одинаковых колец, уходящих к горизонту («питон», «гармошка»). Слева от трубы — тёмная гравийная дорога.
- **Лагерь инженера:** светлые деревянные ящики с трафаретом «TRAILBLAZER — THIS SIDE UP», красный термос с деревянной крышкой, белая каска, чёрная рация, оливковый внедорожник-джип, бумажные чертежи.
- **Табло:** тёмно-зелёная табличка на столбе «DAY | LEAKS» с белыми цифрами на чёрных перекидных плашках, сверху манометр с латунной оправой.

### 7.3. Трасса соперника — оранжевый нефтепровод (SHARPEDGE)
- **Труба:** идеально прямая глянцевая ярко-оранжевая, на низких опорах почти у земли, «как клинок до горизонта».
- **Стройка:** жёлтые трубоукладчики (sideboom) с высокими стрелами и стропами, красные и оранжевые вешки, знак «NO TURNS» (красная рамка, перечёркнутая стрелка поворота).
- **Лагерь соперника:** ржаво-оранжевый тяжёлый грузовик с платформой, антеннами и катушкой медного кабеля; к двери приварена стальная плита «BETWEEN TWO POINTS A STRAIGHT LINE IS SHORTEST»; ящики «SHARPEDGE — THIS SIDE UP»; высокий термометр на деревянном столбике (°C, −20…+60); лебёдочная машина; ночью — вагончик с тёплыми огнями и мачта с красным огоньком.
- **Опора:** массивный стальной хомут с болтами и пружинами на блоке в деревянной обшивке «ANCHOR A-1» с жёлто-чёрными полосами.
- **Табло:** горчично-жёлтая табличка «DAY | LEAKS» с чёрными перекидными плашками, над ней манометр «CRUDE LINE / BAR 0–100» с красной зоной 80–100; приколот сертификат с золотой печатью.

### 7.4. Вагончик-офис (интерьер)
Тесный вагончик: стены из вертикальных досок, окрашенных в бирюзовый; светло-бирюзовый потолок с балками и вентрешёткой; тёплый дощатый пол. На стенах: круглые белые часы, доска «RACE TO 300 KM» с графиком (красная линия SHARPEDGE далеко впереди зелёной TRAILBLAZER), оранжевый постер с силуэтом станка-качалки на закате, календарь «MONTH 5» с красными крестиками. Стол с лампой, белой каской и бумагами, серый картотечный шкаф, скомканные бумажки на полу, напольный вентилятор, оранжевый жилет и бирюзовая каска на крючке, белая дверь, зелёный коврик у порога.

### 7.5. Переходы-вставки (2D-графика поверх видео)
Отрывной календарь: красная шапка с двумя кольцами, кремовый лист, огромная чёрная цифра, три серые строки-«текст». Надписи: «MONTH 5», «MONTH 6», «MONTH 7». Длительность вставки 10–14 кадров, перелистывание вниз с лёгким motion blur.

### 7.6. Мастер-кадры окружения (style frames)

Генерируйте их **до** клипов — это эталоны света, цвета и геометрии, которые подаются в видеогенератор как первый кадр или референс.

#### ENV-01 — Петли инженера (аэро, день)

```text
Environment style frame, vertical 9:16. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. High aerial view of the engineer's turquoise-teal pipeline: a thick glossy teal steel pipe raised on beige concrete sleeper blocks, navy-blue double band clamps at regular intervals and large dark-green bolted flanges at the joints; every few hundred meters it turns 90 degrees sideways into a huge rounded U-shaped expansion loop and comes back to the main line, so a long chain of identical loops repeats all the way to the horizon; a dark gravel service road runs parallel to it crossing an endless desert of rippled golden sand dunes, patches of orange and red-brown hard ground, scattered dark pebbles and small rocks. The pipeline starts in the lower left corner and runs to a vanishing point in the upper third; all the loops bulge out to the right side of the line, each loop identical, getting smaller with distance, long soft shadows on the sand. An olive-green off-road jeep parked near the nearest loop. Deep blue sky with a few voluminous cream clouds near the horizon, warm haze at the horizon. Bright midday sun. No characters, no text.
```

#### ENV-02 — Прямая трасса соперника (земля, день)

```text
Environment style frame, vertical 9:16. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Ground-level wide-angle view along the rival's pipeline: a perfectly straight glossy bright-orange steel pipe on low concrete supports, running like a sharp blade to the horizon, with a dark gravel service road beside it and thin red and orange survey stakes across an endless desert of rippled golden sand dunes, patches of orange and red-brown hard ground, scattered dark pebbles and small rocks. Yellow sideboom pipelayer tractors with tall booms and hanging slings stand in a neat row along the right side of the pipe; a red-bordered road sign with a crossed-out right-turn arrow stands on two metal posts in the right foreground. Heat shimmer on the horizon, deep blue sky, one puffy cream cloud. Bright sun, sharp long shadows. No characters.
```

#### ENV-03 — Лагерь инженера

```text
Environment style frame, vertical 9:16. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Eye-level medium-wide view of a small work camp beside a giant glossy turquoise-teal pipe with navy-blue band clamps and dark-green bolted flanges, raised on beige concrete blocks. In the foreground: a stack of light wooden shipping crates stenciled 'TRAILBLAZER — THIS SIDE UP', a red insulated thermos jar with a wooden lid, a white hard hat, a black walkie-talkie and a rolled blue blueprint on top. Behind the pipe: an olive-green off-road jeep and a big pipe loop curving away. Sand with scattered dark pebbles, dunes, deep blue sky with big voluminous cream clouds. Warm afternoon sun from the right. No characters.
```

#### ENV-04 — Вагончик-офис (интерьер)

```text
Environment style frame, vertical 9:16. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Interior of a cramped construction site-office trailer: walls of vertical teal-painted wooden planks, pale teal ceiling with beams and an air vent, warm wooden plank floor. On the walls: a round white clock, a whiteboard titled 'RACE TO 300 KM' with a line chart where a red line marked 'SHARPEDGE' is far ahead of a green line marked 'TRAILBLAZER', an orange poster with an oil pumpjack silhouette at sunset, a calendar page 'MONTH 5' covered in red X marks. A desk with a lamp, a white hard hat and papers, a gray filing cabinet, crumpled paper balls on the floor, a standing fan, an orange hi-vis vest and a teal hard hat on wall hooks, a white door with a green doormat. Warm daylight through a small window, teal bounce light. No characters.
```

#### ENV-05 — Лагерь соперника: грузовик и термометр (день и ночь)

```text
Environment style frame, vertical 9:16. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Medium-wide view of a rival construction camp: a huge rust-orange heavy-duty flatbed truck with black tires, radio antennas and a big copper cable spool on the bed; a thick steel plate welded to the side door with white stencil letters 'BETWEEN TWO POINTS A STRAIGHT LINE IS SHORTEST'; a wooden crate stenciled 'SHARPEDGE — THIS SIDE UP'; a tall white thermometer with a Celsius scale from -20 to 60 on a wooden post; dark gravel ground with pebbles, the straight bright-orange pipeline behind, dunes. Deep blue sky, bright midday sun. No characters.
```

#### ENV-06 — Рассвет и гейзеры

```text
Environment style frame, vertical 9:16. Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. Dawn over the desert: violet-pink-orange gradient sky with big lavender-shadowed clouds. Along a straight bright-orange pipeline that runs to the horizon, burst weld seams shoot a row of tall twisting black crude-oil geysers into the sky, shrinking with distance; glossy black-brown oil droplets fall like rain, black puddles spread on the sand, a rust-orange truck at the right edge. Low warm backlight, amber highlights on the oil. No characters.
```

#### ENV-07 — Отрывной календарь (2D-вставка)

```text
Flat 2D graphic, vertical 9:16, clean vector cartoon style with bold black outlines: a tear-off desk calendar page filling the frame, bright red header strip with two silver binder rings, the header reads 'MONTH 5' in bold white letters; cream paper page with a huge bold black number '30' in the center and three short gray text lines below. Plain, centered, no other objects, no extra text.
```

> Для «MONTH 6» и «MONTH 7» поменяйте текст в шапке. Надёжнее собрать календарь в монтажке (CapCut / After Effects) из простых фигур — текст будет идеально ровным.

---

## 8. Полная раскадровка с таймкодами

Общие технические параметры для всех клипов: **9:16, 1080×1920, 30 fps, стиль — stylized premium 3D cartoon.** Готовый английский промпт каждого клипа (пункт 13) — в [разделе 9](#9-английские-промпты-для-всех-клипов) под тем же номером.

Переходы между клипами: по умолчанию — **жёсткая склейка по действию**. Особые переходы указаны в строке «Звук / монтаж».

### C01 — Тысяча петель (ХУК)

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:00.0 – 00:03.0 |
| 2. Длительность | 3.0 с (90 кадров при 30 fps) |
| 3. Персонажи | Инженер |
| 4. Что происходит | Самый первый кадр — сразу лицо героя: инженер крупно на фоне гигантской бирюзовой трубы. Через секунду камера стремительно улетает вверх и назад — и открывается масштаб: сотни одинаковых петель уходят к горизонту, а инженер превращается в крошечную фигурку. |
| 5. Мимика и движения | Невозмутимая самоуверенность: медленно поднимает одну бровь, лёгкая полуулыбка прямо в камеру; стоит неподвижно, руки опущены; на карандаше вспыхивает блик солнца. |
| 6. Окружение | Пустыня с рябью дюн, бирюзовый нефтепровод на бетонных опорах, цепочка петель-компенсаторов, гравийная дорога слева, джип у ближней петли. |
| 7. Положение объектов | Начало: инженер по центру, лицо в верхней трети, труба проходит за ним по диагонали. Конец: линия трубы из нижнего левого угла к точке схода в верхней трети, все петли выпирают вправо; инженер — крошечная точка в нижней трети. |
| 8. План и угол камеры | Начало: средне-крупный (MCU), нижний ракурс, 35 мм. Конец: высокий аэроплан (high aerial wide), 20 мм. |
| 9. Движение камеры | 0–1,0 с — едва заметный наезд; 1,0–3,0 с — плавно ускоряющийся отлёт вверх-назад (crane/drone pull-out), без тряски. |
| 10. Освещение | Полдень, солнце сверху-слева, тёплый ключ, голубая заливка неба, блики бегут по трубе во время отлёта. |
| 11. Звук / монтаж | Ветер, металлический резонанс трубы; мощный «вжух» на отлёте; на первом кадре стартует музыкальная тема (пиццикато + маримба, лёгкая ирония). |
| 12. Реплика / субтитры | VO: «Он изогнул новенький нефтепровод больше чем в тысячу петель.» — субтитры по одному слову. |
| Оригинал | 0:00–0:04 |

### C02 — Гонка

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:03.0 – 00:06.0 |
| 2. Длительность | 3.0 с (90 кадров при 30 fps) |
| 3. Персонажи | — (мелкая техника) |
| 4. Что происходит | Две трассы через пустыню наперегонки: слева — прямая оранжевая (соперник), на её острие пылят трубоукладчики; справа — петляющая бирюзовая (инженер). Камера мчится вперёд над ними. |
| 5. Мимика и движения | Персонажей крупно нет; техника движется вперёд, поднимая шлейфы пыли. |
| 6. Окружение | Дюны, тёмная гравийная дорога пересекает обе трассы на переднем плане, облака у горизонта. |
| 7. Положение объектов | Оранжевая линия — левая треть, бирюзовая — правая треть, обе сходятся к одной точке схода в верхней трети кадра. |
| 8. План и угол камеры | Аэроплан, высокий ракурс (≈35° вниз), 24 мм. |
| 9. Движение камеры | Быстрый плавный пролёт вперёд с лёгким подъёмом. |
| 10. Освещение | Позднее утро, длинные мягкие тени вправо, золотой песок, насыщенное синее небо. |
| 11. Звук / монтаж | Свист пролёта, далёкие дизели, лязг; в музыку добавляется «тикающий» ритм (гонка на время). Склейка из C01 — по движению вперёд. |
| 12. Реплика / субтитры | VO: «Две компании наперегонки тянут нефть через триста километров пустыни.» |
| Оригинал | 0:04–0:07 |

### C03 — Приз и условие

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:06.0 – 00:09.0 |
| 2. Длительность | 3.0 с (90 кадров при 30 fps) |
| 3. Персонажи | Босс соперников |
| 4. Что происходит | Крупно латунный манометр «CRUDE LINE», под ним табло «DAY 00 / LEAKS 0» и приколотый сертификат «15 YEARS / 30 DAYS · 0 LEAKS». Справа в кадр заглядывает босс соперников и ухмыляется. |
| 5. Мимика и движения | Босс: самодовольная ухмылка, зубочистка перекатывается из угла в угол, голова наклоняется; стрелка манометра чуть дрожит. |
| 6. Окружение | Оранжевая труба соперника, серебристый резервуар, дюны, синее небо. |
| 7. Положение объектов | Манометр — верхний левый квадрант; табло с сертификатом — центр; босс — правый край кадра, от плеч и выше. |
| 8. План и угол камеры | Крупный (CU), 50 мм, лёгкий нижний ракурс. |
| 9. Движение камеры | Медленный наезд + перевод фокуса со стрелки на штамп «30 DAYS · 0 LEAKS». |
| 10. Освещение | Яркое солнце, золотые блики на латуни, мягкие тени. |
| 11. Звук / монтаж | Тиканье стрелки, шелест бумаги, звонкий «дзынь» на слове «утечки». |
| 12. Реплика / субтитры | VO: «Приз — пятнадцать лет прибыли. Условие — тридцать дней без единой утечки.» |
| Оригинал | 0:07–0:10 |

### C04 — Девиз на грузовике

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:09.0 – 00:12.0 |
| 2. Длительность | 3.0 с (90 кадров при 30 fps) |
| 3. Персонажи | Босс соперников |
| 4. Что происходит | Босс соперников у огромного ржаво-оранжевого грузовика; на двери приварена стальная плита с девизом «BETWEEN TWO POINTS A STRAIGHT LINE IS SHORTEST». Он тычет в неё большим пальцем и гордо кивает. |
| 5. Мимика и движения | Гордая ухмылка, грудь колесом, зубочистка подпрыгивает при кивке. |
| 6. Окружение | Грузовик с платформой, антеннами и катушкой кабеля; гравий, дюны, одно пухлое облако. |
| 7. Положение объектов | Босс — центр, чуть левее; табличка — справа за плечом на уровне его головы, текст читается целиком. |
| 8. План и угол камеры | Средний → средне-крупный, нижний ракурс (герой «большой»), 35 мм. |
| 9. Движение камеры | Медленный dolly-in. |
| 10. Освещение | Полдень, мягкий блик солнца от верхнего края, жёсткие тени под грузовиком. |
| 11. Звук / монтаж | Металлический «бам» ладонью по борту, короткое шипение сварки, холостой ход дизеля. |
| 12. Реплика / субтитры | VO: «Девиз босса соперников приварен к грузовику: прямая — короче всего.» (английский текст на табличке — в кадре, отдельно не дублируется). |
| Оригинал | 0:10–0:15 |

### C05 — Как клинок

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:12.0 – 00:15.0 |
| 2. Длительность | 3.0 с (90 кадров при 30 fps) |
| 3. Персонажи | Рабочий соперников |
| 4. Что происходит | Идеально прямая оранжевая труба уходит к горизонту, как клинок; трубоукладчики опускают новые секции; рабочий соперника марширует мимо; в конце мимо камеры пролетает знак «NO TURNS». |
| 5. Мимика и движения | Рабочий: угрюмое лицо, чёткий армейский шаг. Стрелы трубоукладчиков синхронно опускают трубы. |
| 6. Окружение | Дюны, гравийная дорога слева, ряд жёлтых трубоукладчиков справа, вешки. |
| 7. Положение объектов | Труба из нижнего правого угла к центру горизонта; рабочий — средний план слева; знак — правый передний план в последние 0,5 с. |
| 8. План и угол камеры | Общий, от уровня земли, 18 мм. |
| 9. Движение камеры | Быстрый плавный проезд вперёд вдоль трубы. |
| 10. Освещение | Яркое солнце, длинные тени стрел, марево у горизонта. |
| 11. Звук / монтаж | Гул моторов, звон строп, топот; «вжух» пролетающего знака — им же склейка в C06. |
| 12. Реплика / субтитры | VO: «Его бригады кладут трубу как по линейке. Никаких поворотов.» |
| Оригинал | 0:15–0:23 |

### C06 — Гигантский питон?

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:15.0 – 00:18.5 |
| 2. Длительность | 3.5 с (105 кадров при 30 fps) |
| 3. Персонажи | Босс соперников |
| 4. Что происходит | Из-за плеча босса — далёкая бирюзовая «змейка» на горизонте. Камера облетает его; он выхватывает рацию и хохочет: «Это нефтепровод или гигантский питон?» |
| 5. Мимика и движения | От удивлённого наклона головы — к насмешке: рот широко открыт, тело трясётся от смеха, рука с рацией вытянута вперёд, зубочистка ходит ходуном. |
| 6. Окружение | Дюны с рябью, тёмные камни, бирюзовая петляющая линия вдали. |
| 7. Положение объектов | Начало: каска и плечо босса — левый нижний передний план, «змейка» — правая треть горизонта. Конец: босс по центру, в 3/4, «змейка» в расфокусе за ним. |
| 8. План и угол камеры | Over-the-shoulder → средний 3/4, 35 мм. |
| 9. Движение камеры | Плавная дуга (orbit) ≈100° вокруг персонажа. |
| 10. Освещение | Дневное солнце, тёплый ключ на лице, голубая заливка. |
| 11. Звук / монтаж | Щелчок и шипение рации, насмешливый хохот (голос босса), ветер. |
| 12. Реплика / субтитры | VO: «И вдруг босс замечает вдали извилистую линию: «Это нефтепровод или гигантский питон?»» (реплика в кавычках — голосом босса через рацию, с лёгким радиофильтром). |
| Оригинал | 0:22–0:28 |

### C07 — Самый молодой инженер

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:18.5 – 00:21.5 |
| 2. Длительность | 3.0 с (90 кадров при 30 fps) |
| 3. Персонажи | Инженер |
| 4. Что происходит | Инженер за ящиками TRAILBLAZER с синим чертежом петли невозмутимо смотрит в камеру, дважды стучит карандашом по чертежу и убирает карандаш за ухо. За ним труба уходит в большую петлю. |
| 5. Мимика и движения | Полуприкрытые глаза, лёгкая уверенная ухмылка; движения медленные, экономные. |
| 6. Окружение | Ящики, красный термос с деревянной крышкой, белая каска, рация; бирюзовая труба с хомутами; большие объёмные облака. |
| 7. Положение объектов | Инженер — центр; ящики — нижний левый угол; труба — горизонтально за ним на уровне плеч и уходит в петлю справа на заднем плане. |
| 8. План и угол камеры | Средний → средне-крупный, уровень глаз, 50 мм. |
| 9. Движение камеры | Медленный наезд. |
| 10. Освещение | Послеполуденное солнце справа, мягкие тени, глянец на трубе. |
| 11. Звук / монтаж | Шорох бумаги, два чётких стука карандашом в ритм музыки, далёкое радио. |
| 12. Реплика / субтитры | VO: «Самый молодой инженер на объекте не выпрямит ни одной петли.» |
| Оригинал | 0:28–0:41 (без рекламы) |

### C08 — Начальник багровеет

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:21.5 – 00:24.5 |
| 2. Длительность | 3.0 с (90 кадров при 30 fps) |
| 3. Персонажи | Начальник, Инженер |
| 4. Что происходит | Начальник смотрит на карту, на петлю, снова на карту — и его лицо снизу вверх заливается фиолетовым, как термометр. Из головы вырываются облачка пара, он кричит, тыча пальцем: «Ты тратишь мою сталь на каракули!» |
| 5. Мимика и движения | Комичный «двойной взгляд», брови сходятся, усы трясутся от крика, палец-палочка тычет вправо. Инженер на краю кадра — спокоен, глаза полуприкрыты. |
| 6. Окружение | Бирюзовая петля на бетонных опорах, оливковый джип позади, песок с камешками. |
| 7. Положение объектов | Начальник — центр-лево, карта на уровне груди; инженер — правый край, по пояс; петля — за ними по диагонали. |
| 8. План и угол камеры | Средний → крупный на крике, 50 мм. |
| 9. Движение камеры | Плавный, но быстрый push-in на слове «багровеет». |
| 10. Освещение | Полдень, чёткие тени, насыщенные цвета. |
| 11. Звук / монтаж | Нарастающий «закипающий» тон, свисток чайника на паре, крик начальника. |
| 12. Реплика / субтитры | VO: «Его собственный начальник багровеет: «Ты тратишь мою сталь на каракули!»» (реплика — голосом начальника). |
| Оригинал | 0:41–0:48 |

### C09 — Пятый месяц

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:24.5 – 00:28.0 |
| 2. Длительность | 3.5 с (105 кадров при 30 fps) |
| 3. Персонажи | Начальник (фиолетовый) |
| 4. Что происходит | Вставка-календарь «MONTH 5» (12 кадров). Вагончик-офис: на доске «RACE TO 300 KM» красная линия соперника далеко впереди. Фиолетовый начальник топчется, смотрит на график и пинком распахивает дверь — внутрь врывается солнце. |
| 5. Мимика и движения | Ярость: тяжёлый топот, резкий разворот, пинок ногой-палочкой с замахом. |
| 6. Окружение | Интерьер вагончика (см. 7.4 и ENV-04). |
| 7. Положение объектов | Доска с графиком — левая стена; дверь — правая часть кадра; начальник проходит слева направо. |
| 8. План и угол камеры | Общий → средний, 24 мм. |
| 9. Движение камеры | Широкий план, затем плавный whip-pan вслед за ним к двери. |
| 10. Освещение | Тёплый дневной свет из окна, бирюзовые рефлексы, вспышка солнца из распахнутой двери. |
| 11. Звук / монтаж | Шелест перелистывания календаря, тиканье часов, топот по доскам, грохот двери, порыв ветра. |
| 12. Реплика / субтитры | VO: «Пятый месяц: соперник впереди на сто восемьдесят километров. «Пацан угробил мой план!»» (реплика — голосом начальника). |
| Оригинал | 0:48–0:55 |

### C10 — Крендельки

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:28.0 – 00:31.5 |
| 2. Длительность | 3.5 с (105 кадров при 30 fps) |
| 3. Персонажи | Бородатый прораб, Прораб в жёлтой каске, Инженер |
| 4. Что происходит | Вставка-календарь «MONTH 6». Бородатый прораб шлёпает на ящик газету «THE BASIN HERALD — PIPE DREAM?» с карикатурой трубы, завязанной узлом; прораб в жёлтой каске наседает справа; оба наступают на инженера: «Мы тут крендельки рисуем?» |
| 5. Мимика и движения | Прорабы хмурятся, сердито подаются вперёд, газета трепещет на ветру. Инженер стоит у трубы с закрытыми глазами — абсолютно спокоен. |
| 6. Окружение | Ящик TRAILBLAZER, красный термос, белая каска; бирюзовая труба с тёмно-зелёными фланцами; дюны. |
| 7. Положение объектов | Газета — передний план слева; бородатый прораб — центр; прораб в жёлтой каске — правая треть; инженер — дальний план справа у трубы. |
| 8. План и угол камеры | Средний двухплановый, лёгкий нижний ракурс, 35 мм. |
| 9. Движение камеры | Медленный наезд + перевод фокуса с заголовка газеты на лица прорабов. |
| 10. Освещение | Послеполуденное солнце, чёткие тени. |
| 11. Звук / монтаж | Шелест календаря, шлепок газеты, недовольное бурчание. |
| 12. Реплика / субтитры | VO: «Газеты рисуют его трубу узлами. А прорабы: «Мы тут крендельки рисуем?»» (реплика — голосом бородатого прораба). |
| Оригинал | 0:55–1:02 |

### C11 — Горсть песка

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:31.5 – 00:35.0 |
| 2. Длительность | 3.5 с (105 кадров при 30 fps) |
| 3. Персонажи | Инженер |
| 4. Что происходит | Инженер зачерпывает горсть песка и пересыпает её из кулака. Струя наполовину раскалённая (оранжевое свечение, марево), наполовину в инее (голубые кристаллики) — намёк на «обжигающий днём и ледяной ночью». Камера поднимается к его лицу. |
| 5. Мимика и движения | Глаза закрыты, безмятежная знающая улыбка; рука медленно разжимается. |
| 6. Окружение | Бирюзовая труба с хомутами в расфокусе, камни и камешки. |
| 7. Положение объектов | Начало: рука и струя песка — центр кадра, макро. Конец: лицо в верхней трети, рука внизу. |
| 8. План и угол камеры | Макро → крупный, 85 мм, малая глубина резкости. |
| 9. Движение камеры | Плавный подъём-наклон вверх (tilt-up). |
| 10. Освещение | Золотой предзакатный свет, контровой на чёрных волосах. |
| 11. Звук / монтаж | Шуршание песка, лёгкое шипение жара и хрустальный звон инея; музыка почти стихает — пауза перед поворотом. |
| 12. Реплика / субтитры | VO: «А он лишь пересыпает песок: «Чем туже струна, тем быстрее рвётся».» (реплика — спокойным голосом инженера). |
| Оригинал | 1:02–1:06, 1:11–1:13 |

### C12 — Финиш соперника

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:35.0 – 00:38.0 |
| 2. Длительность | 3.0 с (90 кадров при 30 fps) |
| 3. Персонажи | Босс соперников |
| 4. Что происходит | Вставка-календарь «MONTH 7». Босс соперников огромными золотыми ножницами перерезает красную ленточку на трубе; камера смещается на манометр — стрелка поднимается, табло перещёлкивается на «DAY 02 / LEAKS 0». Из кармана жилета торчит белая карточка с речью. |
| 5. Мимика и движения | Торжествующая ухмылка, подбородок вверх, театральный щелчок ножницами. |
| 6. Окружение | Прямая оранжевая труба, серебристый столбик с лентой, манометр и жёлтое табло на столбе. |
| 7. Положение объектов | Лента и ножницы — центр; после панорамы — манометр в центре, табло ниже. |
| 8. План и угол камеры | Средний, 35 мм. |
| 9. Движение камеры | Панорама вправо + лёгкий наезд. |
| 10. Освещение | Полдень, искры-блики на золотых ножницах. |
| 11. Звук / монтаж | Шелест календаря, «чик» ножниц, короткие победные фанфары, жужжание стрелки, щелчки табло. |
| 12. Реплика / субтитры | VO: «Седьмой месяц. Соперник финиширует первым и начинает качать нефть.» |
| Оригинал | 1:13–1:20 |

### C13 — Жара и мороз

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:38.0 – 00:41.5 |
| 2. Длительность | 3.5 с (105 кадров при 30 fps) |
| 3. Персонажи | Босс соперников |
| 4. Что происходит | Тайм-лапс: солнце проносится по небу, термометр взлетает до +50, босс скрипит зубами и потеет; небо стремительно темнеет до звёздной ночи, столбик падает ниже нуля, всё покрывается инеем, босс дрожит и стучит зубами. |
| 5. Мимика и движения | Оскал из сжатых зубов, капли пота разлетаются; затем дрожь, обнимает себя руками. |
| 6. Окружение | Грузовик с катушкой кабеля, ящик SHARPEDGE, высокий термометр на столбике. |
| 7. Положение объектов | Термометр — центр-лево, высокий вертикальный (идеально для 9:16); босс — правая половина, сидит на ящике. |
| 8. План и угол камеры | Средний, 50 мм. |
| 9. Движение камеры | Почти статика, очень медленный наезд. |
| 10. Освещение | Жёсткий белый полдень → оранжевые сумерки → синий лунный свет. |
| 11. Звук / монтаж | «Вжух» тайм-лапса, шипение жары, сверчки, стук зубов, хруст инея; вступают низкие барабаны напряжения. |
| 12. Реплика / субтитры | VO: «На третий день — пятьдесят градусов в полдень и мороз к полуночи.» |
| Оригинал | 1:20–1:25 |

### C14 — Сталь растёт

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:41.5 – 00:45.0 |
| 2. Длительность | 3.5 с (105 кадров при 30 fps) |
| 3. Персонажи | Босс соперников (фон) |
| 4. Что происходит | Неподвижная опора «ANCHOR A-1» держит оранжевую трубу; полупрозрачная красная стрелка пульсирует вдоль трубы, показывая давление расширения; болты дрожат, по обшивке опоры бегут трещины, песок вокруг вибрирует. |
| 5. Мимика и движения | Босс на заднем плане — оскал, напряжённо смотрит. |
| 6. Окружение | Тёмный гравий с камнями, вешки, дюны. |
| 7. Положение объектов | Опора — центр-низ; труба — диагональ из правого верхнего угла к центру; стрелка — над трубой; босс — левый верх, мелко. |
| 8. План и угол камеры | Верхний ракурс 3/4, 35 мм. |
| 9. Движение камеры | Медленный стабильный наезд на опору, без тряски (вибрирует объект, а не камера). |
| 10. Освещение | Жёсткий полуденный свет, высокий контраст, тёплые отражения на трубе. |
| 11. Звук / монтаж | Глубокий стон стали, дребезг болтов, треск обшивки, низкий гул; барабаны нарастают. |
| 12. Реплика / субтитры | VO: «Сталь в жару растёт, а в холод сжимается — но трубе деваться некуда.» |
| Оригинал | 1:25–1:32 |

### C15 — Дуга, трос… БАХ

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:45.0 – 00:48.5 |
| 2. Длительность | 3.5 с (105 кадров при 30 fps) |
| 3. Персонажи | — (труба) |
| 4. Что происходит | Тайм-лапс одним планом: днём середина трубы отрывается от опор и выгибается огромной дугой над песком, как спина змеи; ночью труба падает обратно и натягивается, дрожа, как трос лебёдки; перед рассветом шов на переднем плане раскаляется и лопается со вспышкой и брызгами чёрной нефти. |
| 5. Мимика и движения | Персонажей нет — «играет» труба: медленный подъём, рывок, дрожь, разрыв. |
| 6. Окружение | Длинный ряд бетонных опор, красные и оранжевые вешки на переднем плане, трубоукладчики вдали. |
| 7. Положение объектов | Труба — диагональ из левого нижнего угла в правый центр; дуга — центр кадра; лопающийся шов — передний план слева. |
| 8. План и угол камеры | Общий, чуть ниже уровня глаз, 24 мм. |
| 9. Движение камеры | Статика (штатив). |
| 10. Освещение | Белый полдень → синяя звёздная ночь → фиолетово-розовый предрассветный свет. |
| 11. Звук / монтаж | Скрип металла, звон натянутого троса; **0,3 с полной тишины** (музыка и шумы обрываются) → мощный «БАХ» точно на слове «БАХ». |
| 12. Реплика / субтитры | VO: «Днём она выгибается дугой, ночью натягивается как трос. И перед рассветом — БАХ!» — слово «БАХ!» крупнее остальных субтитров, с тряской **текста** (не камеры). |
| Оригинал | 1:32–1:37 |

### C16 — Чёрный дождь

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:48.5 – 00:52.0 |
| 2. Длительность | 3.5 с (105 кадров при 30 fps) |
| 3. Персонажи | Босс соперников |
| 4. Что происходит | Рассвет. Швы лопаются цепочкой до самого горизонта, вверх бьют нефтяные гейзеры. Босс соперников с карточкой победной речи стоит под чёрным дождём — челюсть отвисает, зубочистка падает изо рта. |
| 5. Мимика и движения | Шок и ступор: рот открыт, тело замерло, только карточка в руке дрожит; капли нефти шлёпают по каске и очкам. |
| 6. Окружение | Грузовик, ящик SHARPEDGE, чёрные лужи на песке, сиренево-розовые облака. |
| 7. Положение объектов | Босс — правая треть, по пояс, лицо в верхней трети; гейзеры — левая половина, уходят в перспективу. |
| 8. План и угол камеры | Средний, нижний ракурс, 28 мм. |
| 9. Движение камеры | Медленный tilt-up вдоль ближнего гейзера → плавное возвращение на лицо босса. |
| 10. Освещение | Низкий тёплый контровой свет рассвета, янтарные блики на нефти. |
| 11. Звук / монтаж | Рёв гейзеров, шлепки капель, жалобный всхлип, тихий «тик» упавшей зубочистки. |
| 12. Реплика / субтитры | VO: «Лопаются десятки швов. Нефть бьёт гейзером — прямо на победную речь босса.» |
| Оригинал | 1:37–1:46 |

### C17 — Гармошка

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:52.0 – 00:55.5 |
| 2. Длительность | 3.5 с (105 кадров при 30 fps) |
| 3. Персонажи | Инженер (мелко) |
| 4. Что происходит | Аэро-тайм-лапс бирюзовой трассы: днём петли мягко раскрываются, ночью сжимаются — ритмично, как гармошка. Труба цела, ни одной утечки. |
| 5. Мимика и движения | Инженер — крошечная фигурка у джипа, стоит спокойно. Петли «дышат» синхронно. |
| 6. Окружение | Дюны, гравийная дорога, цепочка петель до горизонта. |
| 7. Положение объектов | Линия петель — из нижнего левого угла к точке схода в верхней трети; инженер и джип — нижний левый угол. |
| 8. План и угол камеры | Высокий аэроплан, 24 мм. |
| 9. Движение камеры | Медленный пролёт вперёд с мягким наклоном вниз. |
| 10. Освещение | Циклы: золотой полдень → синяя лунная ночь → золотой полдень. |
| 11. Звук / монтаж | Мягкий «вздох» аккордеона на каждом цикле (одна нота), ветер; музыка разрешается в тёплый мажор. |
| 12. Реплика / субтитры | VO: «А петли инженера просто дышат, как гармошка: днём раскрываются, ночью сжимаются.» |
| Оригинал | 1:46–1:54 |

### C18 — Гигантский питон (ФИНАЛ)

| Поле | Значение |
|---|---|
| 1. Таймкод | 00:55.5 – 01:00.0 |
| 2. Длительность | 4.5 с (135 кадров при 30 fps) |
| 3. Персонажи | Инженер, Начальник, Бородатый прораб, Прораб в жёлтой каске, Рабочий в красной кепке |
| 4. Что происходит | Табло у трассы инженера: «DAY 30 / LEAKS 0». Инженер ухмыляется в камеру; за ним на трубе прыгают и ликуют три прораба; рядом начальник (лицо снова белое) молча рвёт газету «PIPE DREAM?». Камера взмывает вверх — гигантская цепочка петель до горизонта, как питон. Последний кадр совпадает с концом взлёта в C01. |
| 5. Мимика и движения | Инженер — тихая довольная улыбка; прорабы — руки вверх, прыжки; начальник — смиренно, без слов рвёт газету пополам. |
| 6. Окружение | Тёмно-зелёное табло с манометром, бирюзовая труба, дюны, синее небо с облаками. |
| 7. Положение объектов | Начало: табло — левая треть, инженер — центр, начальник — правая треть, прорабы — на трубе в верхней трети. Конец: аэроплан как в C01. |
| 8. План и угол камеры | Средний → высокий аэроплан, 35 → 20 мм. |
| 9. Движение камеры | 0–2,5 с почти статика; 2,5–4,5 с плавный взлёт вверх-назад (зеркально к C01). |
| 10. Освещение | Яркий тёплый полдень, насыщенное синее небо, объёмные облака. |
| 11. Звук / монтаж | Радостные крики, треск рвущейся бумаги, победный музыкальный «стинг»; последний удар музыки — на слове «питон». Рекомендуется собрать из двух генераций (C18-A + C18-B, см. раздел 9). |
| 12. Реплика / субтитры | VO: «Тридцать дней — ни капли. Ведь единственный нефтепровод, что ещё качает в этой пустыне, — гигантский питон.» |
| Оригинал | 1:54–2:05 |

### Таблица непрерывности (continuity)

| Клип | Время суток | Начальник | Босс соперников | Оранжевая труба | Бирюзовая труба |
|---|---|---|---|---|---|
| C01–C02 | день | — | — | прямая, строится | петли, строится |
| C03–C06 | день | — | чистый, с зубочисткой | прямая, строится | петли |
| C07 | день | — | — | — | петли |
| C08 | полдень | белый → **фиолетовый** | — | — | петля |
| C09 | день (интерьер) | **фиолетовый** | — | — | — |
| C10–C11 | после полудня | — | — | — | петли |
| C12 | полдень | — | чистый, карточка речи в кармане | готова, качает | — |
| C13 | день → ночь | — | пот → иней | — | — |
| C14–C15 | полдень → ночь → предрассвет | — | оскал | давит на опору → дуга → трос → разрыв | — |
| C16 | рассвет | — | **облит нефтью**, карточка в руке | гейзеры | — |
| C17 | цикл день/ночь | — | — | — | петли «дышат», целы |
| C18 | полдень | **белый** | — | — | целы, табло 30/0 |

---

## 9. Английские промпты для всех клипов

Каждый промпт самостоятельный: стиль, полное описание персонажей, окружение, действие, камера и свет повторяются целиком. Рекомендуемая длительность генерации — **5 с** (потом обрезается до тайминга из раздела 8). Для генераторов с ограничением длины промпта (например, ~1000 символов) подайте референсы персонажей (раздел 5) и окружения (раздел 7.6) как изображения, а в тексте оставьте блоки SHOT / ACTION / CAMERA / LIGHT.

### C01 — Thousand Loops (HOOK) — 3.0 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: opening hook, one continuous camera move. It starts as a low-angle medium close-up of THE YOUNG ENGINEER: a slim cartoon young man about 3.3 heads tall; large perfectly round matte white head; glossy jet-black helmet-shaped bob haircut with a sweeping fringe across the forehead, hair covering the sides down to cheek level, one thin white shine line on the hair; a short yellow pencil with a dark sharpened tip tucked into the hair behind his right ear; short thick slightly angled black eyebrows, small black oval eyes, tiny simple line mouth; teal-green hip-length work jacket with thin darker vertical pinstripes, a center zipper, a flap chest pocket and a small round cream badge on the left chest, a thin brown leather strap worn diagonally across the chest from the right shoulder to the left hip; thin black noodle-like stick arms and legs, small round black hands and small black feet. He stands in the desert right in front of a gigantic glossy turquoise-teal pipe with navy-blue band clamps that fills the background; deep blue sky with puffy cream clouds above. He slowly raises one eyebrow and gives a tiny smug half-smile straight to camera; the yellow pencil behind his ear catches a bright sun glint. After one second the camera smoothly accelerates backward and upward in a crane / drone pull-out, rising high above him until he becomes a tiny figure, revealing the engineer's turquoise-teal pipeline: a thick glossy teal steel pipe raised on beige concrete sleeper blocks, navy-blue double band clamps at regular intervals and large dark-green bolted flanges at the joints; every few hundred meters it turns 90 degrees sideways into a huge rounded U-shaped expansion loop and comes back to the main line, so a long chain of identical loops repeats all the way to the horizon; a dark gravel service road runs parallel to it stretching across an endless desert of rippled golden sand dunes, patches of orange and red-brown hard ground, scattered dark pebbles and small rocks all the way to the horizon: dozens of identical giant loops all bulging to the right side of the line, an olive-green jeep near the nearest loop, long soft shadows on the sand. LIGHT: bright midday sun from the upper left, warm golden key light, cool blue sky fill, soft realistic shadows, specular highlights sliding along the pipe as the camera rises. MOOD: confident, epic scale, playful. Steady camera, no shake.
```

### C02 — The Race — 3.0 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: high aerial drone shot, camera tilted about 35 degrees down, flying fast and smoothly forward over two rival pipelines racing across an endless desert of rippled golden sand dunes, patches of orange and red-brown hard ground, scattered dark pebbles and small rocks. In the left third of the frame: the rival's pipeline: a perfectly straight glossy bright-orange steel pipe on low concrete supports, running like a sharp blade to the horizon, with a dark gravel service road beside it and thin red and orange survey stakes; at its leading tip small yellow sideboom pipelayer tractors are working and kicking up dust plumes. In the right third, some distance away: the engineer's turquoise-teal pipeline: a thick glossy teal steel pipe raised on beige concrete sleeper blocks, navy-blue double band clamps at regular intervals and large dark-green bolted flanges at the joints; every few hundred meters it turns 90 degrees sideways into a huge rounded U-shaped expansion loop and comes back to the main line, so a long chain of identical loops repeats all the way to the horizon; a dark gravel service road runs parallel to it, its identical loops repeating like a ribbon. Both lines converge toward one vanishing point in the upper third on a warm hazy horizon; a dark gravel road crosses both lines in the foreground. Small puffy cream clouds near the horizon. LIGHT: bright late-morning sun, long soft shadows to the right, warm golden sand, deep saturated blue sky. Only tiny construction vehicles, no close characters. Smooth forward motion with a slight rise, a sense of a race against time, no camera shake.
```

### C03 — The Prize and the Condition — 3.0 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: close-up, 50mm, slightly low angle, beside the rival's glossy bright-orange pipeline. In the upper left: a large pressure gauge with a polished brass bezel and a white dial (numbers 0 to 100, a red zone from 80 to 100, the word 'BAR' and small teal text 'CRUDE LINE') mounted on a black post; the needle trembles slightly. Below it in the center: a mustard-yellow board with two labels 'DAY' and 'LEAKS' and black flip-number tiles reading '00' and '0'; an official certificate with a gold seal and a red ribbon is pinned to the board, with the words '15 YEARS' and a red stamp '30 DAYS · 0 LEAKS'. On the right edge THE RIVAL BOSS: a cocky cartoon foreman about 3 heads tall; large round white head with rosy pink blush circles on both cheeks; glossy black rounded aviator sunglasses that always hide his eyes; a thin light-wood toothpick in the corner of his mouth; short chestnut-brown hair peeking out under a glossy pale-gold hard hat with a raised center ridge and a small orange badge on the front; bright orange hi-vis safety vest with two horizontal silver reflective stripes, vertical reflective shoulder straps, four flap pockets and a black walkie-talkie clipped to the chest strap, navy shirt underneath; egg-shaped torso; thin black stick arms and legs, small round black hands leans into frame from the shoulders up, smirking, rolling the toothpick from one corner of his mouth to the other, the sunglasses reflecting the sky. Background: the orange pipe, a silver storage tank, dunes, deep blue sky. CAMERA: slow push-in with a rack focus from the gauge needle to the '30 DAYS · 0 LEAKS' stamp. LIGHT: bright sun, golden glints on the brass, soft shadows.
```

### C04 — The Motto on the Truck — 3.0 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: low-angle medium shot, 35mm, slowly dollying in to a medium close-up. THE RIVAL BOSS: a cocky cartoon foreman about 3 heads tall; large round white head with rosy pink blush circles on both cheeks; glossy black rounded aviator sunglasses that always hide his eyes; a thin light-wood toothpick in the corner of his mouth; short chestnut-brown hair peeking out under a glossy pale-gold hard hat with a raised center ridge and a small orange badge on the front; bright orange hi-vis safety vest with two horizontal silver reflective stripes, vertical reflective shoulder straps, four flap pockets and a black walkie-talkie clipped to the chest strap, navy shirt underneath; egg-shaped torso; thin black stick arms and legs, small round black hands stands proudly, slightly left of center, in front of his huge rust-orange heavy-duty flatbed truck with big black tires, radio antennas and a copper cable spool on the bed. A thick steel plate is welded onto the truck's side door behind his right shoulder, with visible weld beads; on it in bold white stencil letters: 'BETWEEN TWO POINTS A STRAIGHT LINE IS SHORTEST', fully readable. He jerks a thumb back at the sign, nods once with smug pride, chest puffed out, the toothpick bouncing. Environment: gravel ground with pebbles, golden dunes, deep blue sky with one puffy cream cloud. LIGHT: strong midday sun, a soft lens flare from the top edge, crisp shadows under the truck, glossy highlights on the hard hat. Steady camera.
```

### C05 — Straight as a Blade — 3.0 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: ground-level wide-angle shot, 18mm, the camera gliding fast and smoothly forward along the rival's pipeline: a perfectly straight glossy bright-orange steel pipe on low concrete supports, running like a sharp blade to the horizon, with a dark gravel service road beside it and thin red and orange survey stakes; the pipe runs from the lower right corner dead straight to the center of the horizon like a sharp blade. A neat row of yellow sideboom pipelayer tractors with tall booms lowers new orange pipe sections on slings into place on the right side of the pipe. In the mid-ground on the left, THE RIVAL CREWMAN: large round white head, orange hard hat with a chin strap, a thick black blocky mustache framing a grim downturned mouth, gloomy eyebrows, orange work coverall with a navy collar, thin black stick arms and legs marches past with a stiff military stride. A dark gravel road runs along the left side, an endless desert of rippled golden sand dunes, patches of orange and red-brown hard ground, scattered dark pebbles and small rocks all around. In the last half-second a red-bordered road sign on two metal posts — a black right-turn arrow crossed out by a red circle and the words 'NO TURNS' — swooshes past the right foreground. LIGHT: bright sun, long sharp shadows of the booms, heat shimmer on the horizon, deep blue sky. No camera shake.
```

### C06 — "A Giant Python?" — 3.5 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: it begins as an over-the-shoulder shot from behind the pale-gold hard hat and orange vest of THE RIVAL BOSS: a cocky cartoon foreman about 3 heads tall; large round white head with rosy pink blush circles on both cheeks; glossy black rounded aviator sunglasses that always hide his eyes; a thin light-wood toothpick in the corner of his mouth; short chestnut-brown hair peeking out under a glossy pale-gold hard hat with a raised center ridge and a small orange badge on the front; bright orange hi-vis safety vest with two horizontal silver reflective stripes, vertical reflective shoulder straps, four flap pockets and a black walkie-talkie clipped to the chest strap, navy shirt underneath; egg-shaped torso; thin black stick arms and legs, small round black hands, his hat and shoulder in the lower left foreground, looking across wide rippled golden dunes; far away on the horizon in the right third a thin turquoise pipeline wiggles back and forth like a giant snake. The camera arcs smoothly about 100 degrees around him to a three-quarter front medium shot (35mm) as he spots it: he tilts his head in surprise, then grins, pulls the black walkie-talkie from his vest, holds it up near his mouth with an outstretched arm and bursts into a mocking laugh, mouth wide open, body shaking with laughter, toothpick wiggling, sunglasses still on. Background: the snaking teal line in soft focus, dark rocks, deep blue sky with small puffy clouds. LIGHT: bright afternoon sun, warm key light on his face, cool sky fill, crisp shadows. Smooth orbit, no shake.
```

### C07 — The Youngest Engineer — 3.0 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: eye-level medium shot, 50mm, slowly pushing in to a medium close-up. THE YOUNG ENGINEER: a slim cartoon young man about 3.3 heads tall; large perfectly round matte white head; glossy jet-black helmet-shaped bob haircut with a sweeping fringe across the forehead, hair covering the sides down to cheek level, one thin white shine line on the hair; a short yellow pencil with a dark sharpened tip tucked into the hair behind his right ear; short thick slightly angled black eyebrows, small black oval eyes, tiny simple line mouth; teal-green hip-length work jacket with thin darker vertical pinstripes, a center zipper, a flap chest pocket and a small round cream badge on the left chest, a thin brown leather strap worn diagonally across the chest from the right shoulder to the left hip; thin black noodle-like stick arms and legs, small round black hands and small black feet stands in the center behind a stack of light wooden shipping crates stenciled 'TRAILBLAZER — THIS SIDE UP' in the lower left; on the crates: a red insulated thermos jar with a wooden lid, a white hard hat and a black walkie-talkie with an antenna. He holds a bright blue blueprint sheet with a white pipe-loop diagram, looks up at the camera with half-lidded unimpressed eyes and a tiny confident smirk, taps the blueprint twice with the yellow pencil and calmly tucks the pencil back behind his right ear. Behind him a giant glossy turquoise-teal pipe with navy-blue band clamps runs across the frame at shoulder height and bends away into a huge loop in the right background. Sand with scattered dark pebbles, dunes, deep blue sky with big voluminous cream clouds. LIGHT: warm afternoon sun from the right, soft shadows, glossy highlights on the pipe.
```

### C08 — The Boss Turns Purple — 3.0 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: medium shot, 50mm, that quickly but smoothly pushes in to a close-up of the boss's face on the shout. In the desert next to a huge glossy turquoise-teal expansion loop raised on beige concrete blocks, an olive-green off-road jeep parked behind. Center-left: THE OLD BOSS (the engineer's own manager): a stout elderly cartoon man about 2.8 heads tall; large round head, bald on top, with two flat light-gray hair tufts on the sides; thin round wire-rimmed glasses; a big bushy gray walrus mustache hiding the mouth; thick grumpy eyebrows; light-gray short-sleeve office shirt with thin vertical pinstripes, white pointed collar, navy-blue necktie with a small tie clip, pens in the left chest pocket, a white ID badge clipped at the belly, brown belt with a square buckle; round barrel-shaped belly; thin black stick arms and short stick legs; his face and head are matte white (calm state). He holds a large paper route map at chest height, looks down at the map, snaps his head up to stare at the loop, then back down at the map, then up again — a comedic double-take. Then, starting from his chin, a deep violet-purple flush fills his whole face and head upward like liquid filling a glass, until his head is entirely violet-purple and his mustache dark purple-gray (glasses, gray side tufts, shirt and tie unchanged); little puffs of white steam pop above his head; he jabs a finger to the right and shouts, mustache flapping. On the right edge of the frame, waist-up: THE YOUNG ENGINEER: a slim cartoon young man about 3.3 heads tall; large perfectly round matte white head; glossy jet-black helmet-shaped bob haircut with a sweeping fringe across the forehead, hair covering the sides down to cheek level, one thin white shine line on the hair; a short yellow pencil with a dark sharpened tip tucked into the hair behind his right ear; short thick slightly angled black eyebrows, small black oval eyes, tiny simple line mouth; teal-green hip-length work jacket with thin darker vertical pinstripes, a center zipper, a flap chest pocket and a small round cream badge on the left chest, a thin brown leather strap worn diagonally across the chest from the right shoulder to the left hip; thin black noodle-like stick arms and legs, small round black hands and small black feet, calm, eyes half-lidded. LIGHT: bright midday sun, crisp shadows, saturated colors.
```

### C09 — Month Five — 3.5 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: interior of a cramped construction site-office trailer, wide establishing shot (24mm) that smoothly whip-pans to follow the character to the door, ending in a medium shot. Walls of vertical teal-painted wooden planks, pale teal ceiling with beams and an air vent, warm wooden plank floor. On the left wall: a round white clock, a whiteboard titled 'RACE TO 300 KM' with a line chart where a red line marked 'SHARPEDGE' is far ahead of a green line marked 'TRAILBLAZER', an orange poster with an oil pumpjack silhouette at sunset, a calendar page 'MONTH 5' covered in red X marks. A desk with a lamp, a white hard hat and papers, a gray filing cabinet, crumpled paper balls on the floor, a standing fan, an orange hi-vis vest on a hook. THE OLD BOSS (the engineer's own manager): a stout elderly cartoon man about 2.8 heads tall; large round head, bald on top, with two flat light-gray hair tufts on the sides; thin round wire-rimmed glasses; a big bushy gray walrus mustache hiding the mouth; thick grumpy eyebrows; light-gray short-sleeve office shirt with thin vertical pinstripes, white pointed collar, navy-blue necktie with a small tie clip, pens in the left chest pocket, a white ID badge clipped at the belly, brown belt with a square buckle; round barrel-shaped belly; thin black stick arms and short stick legs; RAGE STATE: his whole face and head are flushed deep violet-purple, the mustache turns dark purple-gray, while the glasses, the gray side tufts and the outfit stay exactly the same, with white steam puffs above his head. He stomps angrily, glares at the chart, then storms right to the white door and kicks it wide open with one stick leg; the door swings out and hot bright desert sunlight floods in with swirling dust motes. LIGHT: warm daylight from a small window, teal bounce light, a burst of sunlight through the door.
```

### C10 — "Are We Drawing Pretzels?" — 3.5 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: medium two-shot, slight low angle, 35mm, slow push-in with a rack focus from a newspaper headline to the angry faces. At the engineer's camp beside a giant glossy turquoise-teal pipe with dark-green bolted flanges. Center: THE BEARDED FOREMAN: large round white head, long straight brown hair down to the shoulders and a big full brown beard, thick black frowning eyebrows, small black eyes; dark olive-green patrol cap with a small round white emblem on the front and black sunglasses resting on top of the cap; olive-khaki utility vest with many pockets over a khaki shirt, brown belt; thin black stick arms and legs. He stands behind a light wooden crate stenciled 'TRAILBLAZER — THIS SIDE UP' with a red thermos jar and a white hard hat on it, and slaps down and holds up toward the left foreground a newspaper whose front page reads 'THE BASIN HERALD' with the headline 'PIPE DREAM?' above a cartoon of a teal pipe tied in a knot; the paper flutters in the wind. From the right third: THE MUSTACHED FOREMAN: large round white head, bright lemon-yellow hard hat (clearly more saturated than the Rival Boss's pale-gold hat), bushy gray handlebar mustache, stern black eyebrows, small black eyes; khaki-olive button-up work shirt with a chest pocket and a brown belt; wide round body; thin black stick arms and legs, leaning in. Both scowl and step toward THE YOUNG ENGINEER: a slim cartoon young man about 3.3 heads tall; large perfectly round matte white head; glossy jet-black helmet-shaped bob haircut with a sweeping fringe across the forehead, hair covering the sides down to cheek level, one thin white shine line on the hair; a short yellow pencil with a dark sharpened tip tucked into the hair behind his right ear; short thick slightly angled black eyebrows, small black oval eyes, tiny simple line mouth; teal-green hip-length work jacket with thin darker vertical pinstripes, a center zipper, a flap chest pocket and a small round cream badge on the left chest, a thin brown leather strap worn diagonally across the chest from the right shoulder to the left hip; thin black noodle-like stick arms and legs, small round black hands and small black feet, who stands a few steps away in the right background next to the pipe, eyes closed, perfectly calm. Sand with dark pebbles, dunes, deep blue sky with puffy cream clouds. LIGHT: bright afternoon sun, crisp shadows.
```

### C11 — A Handful of Sand — 3.5 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: starts as a macro close-up (85mm, shallow depth of field) of a small round black cartoon hand scooping a handful of golden sand and lifting it; the sand trickles from the fist in a thin stream: the grains on the left side of the stream glow hot orange with heat shimmer, the grains on the right side sparkle with tiny icy-blue frost crystals. The camera then tilts up smoothly to the face of THE YOUNG ENGINEER: a slim cartoon young man about 3.3 heads tall; large perfectly round matte white head; glossy jet-black helmet-shaped bob haircut with a sweeping fringe across the forehead, hair covering the sides down to cheek level, one thin white shine line on the hair; a short yellow pencil with a dark sharpened tip tucked into the hair behind his right ear; short thick slightly angled black eyebrows, small black oval eyes, tiny simple line mouth; teal-green hip-length work jacket with thin darker vertical pinstripes, a center zipper, a flap chest pocket and a small round cream badge on the left chest, a thin brown leather strap worn diagonally across the chest from the right shoulder to the left hip; thin black noodle-like stick arms and legs, small round black hands and small black feet: eyes closed, serene, a small knowing smile, a gentle breeze moving the stream of sand. Background out of focus: a huge turquoise-teal pipe with navy band clamps on concrete supports, warm desert, rocks and pebbles. LIGHT: golden late-afternoon sun, soft rim light on his black hair, creamy bokeh.
```

### C12 — The Rival Finishes First — 3.0 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: medium shot, 35mm, that pans right with a slight push-in. Next to the rival's perfectly straight glossy bright-orange pipeline, a bright red ribbon with a bow is stretched between a silver pole and the pipe. THE RIVAL BOSS: a cocky cartoon foreman about 3 heads tall; large round white head with rosy pink blush circles on both cheeks; glossy black rounded aviator sunglasses that always hide his eyes; a thin light-wood toothpick in the corner of his mouth; short chestnut-brown hair peeking out under a glossy pale-gold hard hat with a raised center ridge and a small orange badge on the front; bright orange hi-vis safety vest with two horizontal silver reflective stripes, vertical reflective shoulder straps, four flap pockets and a black walkie-talkie clipped to the chest strap, navy shirt underneath; egg-shaped torso; thin black stick arms and legs, small round black hands, with a small white speech card sticking out of his vest pocket, grins triumphantly, lifts his chin and snips the ribbon with oversized shiny golden scissors; the ribbon ends flutter away. The camera pans right to a brass pressure gauge with a white dial on a black post: the needle swings up, and the mustard-yellow board below it labeled 'DAY' and 'LEAKS' flips its black number tiles to '02' and '0'. Gravel ground, dunes, deep blue sky with a puffy cream cloud. LIGHT: bright midday sun, crisp shadows, sparkling highlights on the golden scissors and the brass.
```

### C13 — Heat and Frost — 3.5 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: locked-off medium shot, 50mm, with a very slow push-in. Center-left: a tall white thermometer with a red liquid column and a Celsius scale from -20 to 60 on a wooden post. Right half: THE RIVAL BOSS: a cocky cartoon foreman about 3 heads tall; large round white head with rosy pink blush circles on both cheeks; glossy black rounded aviator sunglasses that always hide his eyes; a thin light-wood toothpick in the corner of his mouth; short chestnut-brown hair peeking out under a glossy pale-gold hard hat with a raised center ridge and a small orange badge on the front; bright orange hi-vis safety vest with two horizontal silver reflective stripes, vertical reflective shoulder straps, four flap pockets and a black walkie-talkie clipped to the chest strap, navy shirt underneath; egg-shaped torso; thin black stick arms and legs, small round black hands, sitting on a wooden crate stenciled 'SHARPEDGE — THIS SIDE UP'. Behind them: his rust-orange flatbed truck with a big copper cable spool, dark gravel ground. Smooth seamless time-lapse: the sun races across the sky, the red column shoots up to 50, heat haze ripples, he grits his teeth in a wide rectangular grimace and sweat drops fly off his head; then the sky swiftly shifts through orange dusk into a deep navy night full of stars, the red column plunges below zero, white frost creeps over the crate, the truck and his hard hat, and he shivers with chattering teeth, hugging himself. LIGHT: harsh white noon sun transitioning to cool blue moonlight. No camera shake.
```

### C14 — Steel Grows — 3.5 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: high-angle three-quarter view, 35mm, slow steady push-in toward a massive pipeline anchor in the lower center of the frame: a heavy gray steel clamp with big bolts and coil springs gripping the glossy bright-orange pipe, bolted onto a pale wooden-cased concrete block stenciled 'ANCHOR A-1' with yellow-and-black hazard stripes. The pipe runs diagonally from the upper right corner into the clamp. A glowing semi-transparent red arrow graphic pulses along the top of the pipe, pushing toward the anchor. The pipe strains and creeps against the clamp: bolts vibrate, cracks spread across the anchor's wooden casing with small puffs of dust, the sand around it trembles. Small in the upper left background: THE RIVAL BOSS: a cocky cartoon foreman about 3 heads tall; large round white head with rosy pink blush circles on both cheeks; glossy black rounded aviator sunglasses that always hide his eyes; a thin light-wood toothpick in the corner of his mouth; short chestnut-brown hair peeking out under a glossy pale-gold hard hat with a raised center ridge and a small orange badge on the front; bright orange hi-vis safety vest with two horizontal silver reflective stripes, vertical reflective shoulder straps, four flap pockets and a black walkie-talkie clipped to the chest strap, navy shirt underneath; egg-shaped torso; thin black stick arms and legs, small round black hands, standing on dark gravel with a gritted-teeth grimace. Red and orange survey stakes, golden dunes. LIGHT: harsh midday sun, strong contrast, warm reflections on the orange pipe. The object vibrates, the camera stays perfectly steady.
```

### C15 — Arch, Cable... BANG — 3.5 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: static wide shot on a tripod, 24mm, slightly below eye level, along the rival's straight glossy bright-orange pipeline that runs diagonally from the lower left corner to the right center on a long row of concrete supports across an endless desert of rippled golden sand dunes, patches of orange and red-brown hard ground, scattered dark pebbles and small rocks; thin red and orange survey stakes in the foreground, yellow pipelayers tiny near the horizon. One continuous time-lapse: under a scorching white noon sun the middle of the pipe slowly lifts off its supports and bows upward into a huge arch above the sand, like a snake raising its back; then the light rapidly fades to a deep blue starry night and the pipe drops back down and pulls tight, quivering like a taut winch cable; finally the sky turns pre-dawn violet-pink, and one weld seam in the left foreground glows bright orange-hot and bursts with a flash and a spray of black oil. LIGHT: harsh white noon, then cool blue night, then violet-pink dawn glow. No camera shake.
```

### C16 — Black Rain — 3.5 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: dawn, medium shot, low angle, 28mm. Violet-pink-orange sky with big lavender-shadowed clouds. In the right third, waist-up with his face in the upper third: THE RIVAL BOSS: a cocky cartoon foreman about 3 heads tall; large round white head with rosy pink blush circles on both cheeks; glossy black rounded aviator sunglasses that always hide his eyes; a thin light-wood toothpick in the corner of his mouth; short chestnut-brown hair peeking out under a glossy pale-gold hard hat with a raised center ridge and a small orange badge on the front; bright orange hi-vis safety vest with two horizontal silver reflective stripes, vertical reflective shoulder straps, four flap pockets and a black walkie-talkie clipped to the chest strap, navy shirt underneath; egg-shaped torso; thin black stick arms and legs, small round black hands, standing beside his rust-orange truck and a 'SHARPEDGE' crate, holding a small white speech card; his jaw drops open in shock and the toothpick falls from his mouth. In the left half, all along the straight bright-orange pipeline, weld seams burst one after another in a chain reaction toward the horizon, shooting tall twisting black crude-oil geysers high into the sky; glossy black-brown oil droplets rain down, splattering his pale-gold hard hat, sunglasses and speech card, black puddles spreading on the sand. CAMERA: slow tilt up following the nearest geyser, then smoothly back down to his stunned frozen face. LIGHT: low warm dawn backlight, rim light on the oil, glossy amber highlights on the black droplets.
```

### C17 — The Accordion — 3.5 s

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: high aerial drone shot, 24mm, slow smooth forward glide with a gentle downward tilt over the engineer's turquoise-teal pipeline: a thick glossy teal steel pipe raised on beige concrete sleeper blocks, navy-blue double band clamps at regular intervals and large dark-green bolted flanges at the joints; every few hundred meters it turns 90 degrees sideways into a huge rounded U-shaped expansion loop and comes back to the main line, so a long chain of identical loops repeats all the way to the horizon; a dark gravel service road runs parallel to it crossing an endless desert of rippled golden sand dunes, patches of orange and red-brown hard ground, scattered dark pebbles and small rocks; the line runs from the lower left corner to a vanishing point in the upper third. In the lower left corner: an olive-green jeep parked by the nearest loop and, tiny next to it, THE YOUNG ENGINEER: a slim cartoon young man about 3.3 heads tall; large perfectly round matte white head; glossy jet-black helmet-shaped bob haircut with a sweeping fringe across the forehead, hair covering the sides down to cheek level, one thin white shine line on the hair; a short yellow pencil with a dark sharpened tip tucked into the hair behind his right ear; short thick slightly angled black eyebrows, small black oval eyes, tiny simple line mouth; teal-green hip-length work jacket with thin darker vertical pinstripes, a center zipper, a flap chest pocket and a small round cream badge on the left chest, a thin brown leather strap worn diagonally across the chest from the right shoulder to the left hip; thin black noodle-like stick arms and legs, small round black hands and small black feet, standing calmly. Time-lapse of day and night cycles: the sun arcs over and the shadows swing around; under the hot noon sun the big rounded loops gently open wider, and in the cool blue moonlit night they gently close tighter — rhythmically, like an accordion breathing; the whole pipeline stays perfectly intact, no leaks. LIGHT: warm golden noon, then blue moonlit night, then warm noon again. Peaceful, satisfying, rhythmic motion. No shake.
```

### C18 — The Giant Python (FINALE) — 4.5 s (one-shot version)

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: victory finale, one continuous move. It starts as an almost static medium shot (35mm): in the left third, a dark-green sign on a post labeled 'DAY' and 'LEAKS' with white flip-number tiles showing '30' and '0', a brass pressure gauge with a steady needle on top. In the center: THE YOUNG ENGINEER: a slim cartoon young man about 3.3 heads tall; large perfectly round matte white head; glossy jet-black helmet-shaped bob haircut with a sweeping fringe across the forehead, hair covering the sides down to cheek level, one thin white shine line on the hair; a short yellow pencil with a dark sharpened tip tucked into the hair behind his right ear; short thick slightly angled black eyebrows, small black oval eyes, tiny simple line mouth; teal-green hip-length work jacket with thin darker vertical pinstripes, a center zipper, a flap chest pocket and a small round cream badge on the left chest, a thin brown leather strap worn diagonally across the chest from the right shoulder to the left hip; thin black noodle-like stick arms and legs, small round black hands and small black feet, giving a small satisfied smile to camera. In the right third: THE OLD BOSS (the engineer's own manager): a stout elderly cartoon man about 2.8 heads tall; large round head, bald on top, with two flat light-gray hair tufts on the sides; thin round wire-rimmed glasses; a big bushy gray walrus mustache hiding the mouth; thick grumpy eyebrows; light-gray short-sleeve office shirt with thin vertical pinstripes, white pointed collar, navy-blue necktie with a small tie clip, pens in the left chest pocket, a white ID badge clipped at the belly, brown belt with a square buckle; round barrel-shaped belly; thin black stick arms and short stick legs; his face and head are matte white (calm state), quietly tearing a newspaper with the headline 'PIPE DREAM?' in half. Behind them, standing on top of a huge glossy turquoise-teal pipe in the upper third, three cheering workers jump with arms raised: THE BEARDED FOREMAN: large round white head, long straight brown hair down to the shoulders and a big full brown beard, thick black frowning eyebrows, small black eyes; dark olive-green patrol cap with a small round white emblem on the front and black sunglasses resting on top of the cap; olive-khaki utility vest with many pockets over a khaki shirt, brown belt; thin black stick arms and legs; THE MUSTACHED FOREMAN: large round white head, bright lemon-yellow hard hat (clearly more saturated than the Rival Boss's pale-gold hat), bushy gray handlebar mustache, stern black eyebrows, small black eyes; khaki-olive button-up work shirt with a chest pocket and a brown belt; wide round body; thin black stick arms and legs; THE RED-CAP WORKER: large round white head, red baseball cap, short brown hair, small gray mustache, khaki work shirt with a brown belt, thin black stick arms and legs. After two and a half seconds the camera cranes up and back in one smooth accelerating move, rising high into the sky until the tiny group is surrounded by a giant chain of identical teal loops snaking across golden dunes to the horizon — the pipeline looks like a giant python. The final frame is a high aerial view: the pipeline from the lower left corner to a vanishing point in the upper third, loops bulging to the right. LIGHT: bright warm midday sun, deep blue sky, voluminous cream clouds. No shake.
```

### C18-A — Finale, part 1 (recommended split, generate 4 s → use 2.5 s)

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: medium shot, 35mm, almost static with a very slight push-in. In the left third: a dark-green sign on a post labeled 'DAY' and 'LEAKS' with white flip-number tiles showing '30' and '0', a brass pressure gauge with a steady needle on top. In the center: THE YOUNG ENGINEER: a slim cartoon young man about 3.3 heads tall; large perfectly round matte white head; glossy jet-black helmet-shaped bob haircut with a sweeping fringe across the forehead, hair covering the sides down to cheek level, one thin white shine line on the hair; a short yellow pencil with a dark sharpened tip tucked into the hair behind his right ear; short thick slightly angled black eyebrows, small black oval eyes, tiny simple line mouth; teal-green hip-length work jacket with thin darker vertical pinstripes, a center zipper, a flap chest pocket and a small round cream badge on the left chest, a thin brown leather strap worn diagonally across the chest from the right shoulder to the left hip; thin black noodle-like stick arms and legs, small round black hands and small black feet, giving a small satisfied smile to camera. In the right third: THE OLD BOSS (the engineer's own manager): a stout elderly cartoon man about 2.8 heads tall; large round head, bald on top, with two flat light-gray hair tufts on the sides; thin round wire-rimmed glasses; a big bushy gray walrus mustache hiding the mouth; thick grumpy eyebrows; light-gray short-sleeve office shirt with thin vertical pinstripes, white pointed collar, navy-blue necktie with a small tie clip, pens in the left chest pocket, a white ID badge clipped at the belly, brown belt with a square buckle; round barrel-shaped belly; thin black stick arms and short stick legs; his face and head are matte white (calm state), quietly and resignedly tearing a newspaper with the headline 'PIPE DREAM?' in half. Behind them, on top of a huge glossy turquoise-teal pipe with navy-blue band clamps, three workers jump and cheer with arms raised: THE BEARDED FOREMAN: large round white head, long straight brown hair down to the shoulders and a big full brown beard, thick black frowning eyebrows, small black eyes; dark olive-green patrol cap with a small round white emblem on the front and black sunglasses resting on top of the cap; olive-khaki utility vest with many pockets over a khaki shirt, brown belt; thin black stick arms and legs; THE MUSTACHED FOREMAN: large round white head, bright lemon-yellow hard hat (clearly more saturated than the Rival Boss's pale-gold hat), bushy gray handlebar mustache, stern black eyebrows, small black eyes; khaki-olive button-up work shirt with a chest pocket and a brown belt; wide round body; thin black stick arms and legs; THE RED-CAP WORKER: large round white head, red baseball cap, short brown hair, small gray mustache, khaki work shirt with a brown belt, thin black stick arms and legs. Golden sand with dark pebbles, deep blue sky, voluminous cream clouds. LIGHT: bright warm midday sun, soft shadows.
```

### C18-B — Finale, part 2 (generate 4 s → use 2.0 s)

```text
Premium stylized 3D cartoon animation, high-end animated short film quality. Characters are simple 2D-cartoon-style figures rendered as clean toon-shaded 3D with bold hand-drawn black ink outlines, flat matte colors and soft subtle shading; faces stay minimal (no nose, no ears, simple eyes, simple mouth), never realistic. The environment is a richly detailed stylized 3D world with soft global illumination, soft realistic shadows, ambient occlusion and glossy clear-coat reflections on metal pipes. Vivid saturated clean colors: deep saturated blue sky, voluminous cream-white cumulus clouds with soft warm shadows, warm golden sand, orange and red-brown earth, bright turquoise-teal pipelines. Cinematic composition with one clear focal point, smooth fluid animation with snappy cartoon timing. Vertical 9:16, 1080x1920, 30 fps. SHOT: one smooth accelerating crane / drone move upward and backward, starting from a medium-wide shot of a small group of tiny cartoon characters standing beside a dark-green 'DAY / LEAKS' sign next to a huge glossy turquoise-teal pipe, among them THE YOUNG ENGINEER: a slim cartoon young man about 3.3 heads tall; large perfectly round matte white head; glossy jet-black helmet-shaped bob haircut with a sweeping fringe across the forehead, hair covering the sides down to cheek level, one thin white shine line on the hair; a short yellow pencil with a dark sharpened tip tucked into the hair behind his right ear; short thick slightly angled black eyebrows, small black oval eyes, tiny simple line mouth; teal-green hip-length work jacket with thin darker vertical pinstripes, a center zipper, a flap chest pocket and a small round cream badge on the left chest, a thin brown leather strap worn diagonally across the chest from the right shoulder to the left hip; thin black noodle-like stick arms and legs, small round black hands and small black feet. The camera rises high into the sky until the group is a few tiny dots, revealing the engineer's turquoise-teal pipeline: a thick glossy teal steel pipe raised on beige concrete sleeper blocks, navy-blue double band clamps at regular intervals and large dark-green bolted flanges at the joints; every few hundred meters it turns 90 degrees sideways into a huge rounded U-shaped expansion loop and comes back to the main line, so a long chain of identical loops repeats all the way to the horizon; a dark gravel service road runs parallel to it snaking across an endless desert of rippled golden sand dunes, patches of orange and red-brown hard ground, scattered dark pebbles and small rocks to the horizon like a giant python. The final frame: the pipeline runs from the lower left corner to a vanishing point in the upper third, all loops bulging to the right, an olive-green jeep by the nearest loop. LIGHT: bright warm midday sun, deep blue sky, a few voluminous cream clouds near the horizon. No shake.
```

---

## 10. Negative Prompt

Общий (вставлять во все генерации — и картинки, и видео):

```text
No character redesign, no different face shapes, no changing hairstyles, no changing clothes, no changing body proportions, no realistic human faces, no extra limbs, no distorted anatomy, no inconsistent characters, no random objects, no dull colors, no blurry textures, no low quality rendering, no flickering, no unstable geometry, no camera jitter, no unwanted text, no watermarks. Also: no noses, no ears, no realistic hands with five fingers, no anime style, no photorealism, no realistic skin, no visible eyes behind the Rival Boss's sunglasses, no mirrored pencil side, no extra characters, no duplicated characters, no logos, no TikTok interface, no burned-in subtitles, no sponsor or app UI, no grey haze, no washed-out colors, no oversaturated neon, no morphing between shots, no frame blending, no ghosting, no text artifacts, no gibberish letters.
```

Дополнения к отдельным клипам (добавлять к общему):
- **C08, C09:** `no purple clothes, no purple glasses, no purple hair tufts` (фиолетовым становится только лицо/голова).
- **C13, C15, C17 (тайм-лапсы):** `no strobing, no sudden jump cuts, no flickering sky`.
- **C16:** `no gore, no blood, no red liquid` (нефть — только чёрно-коричневая).
- **C17:** `no oil leaks, no broken pipe`.
- **Все клипы с инженером:** `no hard hat on the engineer, no glasses on the engineer`.
- **Все клипы с боссом соперников:** `no eyes visible, no missing toothpick, no missing blush`.

---

## 11. Сборка видео и постоянство персонажей

### 11.1. Порядок производства

1. **Референсы персонажей (раздел 5).** Сгенерируйте REF-01…REF-09 в image-модели с хорошим контролем стиля (Midjourney v7 с `--oref`/`--sref`, FLUX.1 Kontext, GPT-image, Gemini/Nano Banana, Ideogram). Сделайте 4–8 вариантов, выберите по одному «каноническому» листу на героя и **больше не меняйте его**. Проверьте по чек-листу 11.3.
2. **Identity pack.** Для каждого героя вырежьте из листа 3 картинки: фас, 3/4, профиль (PNG, светло-серый фон). Это то, что подаётся в видеогенератор как reference / element / ingredient.
3. **Мастер-кадры окружения (ENV-01…ENV-06).** Это эталоны цвета, света и геометрии труб.
4. **Ключевые кадры (start frames).** Для каждого клипа соберите стартовый кадр 1080×1920 в image-модели: окружение ENV + референсы героев + описание из раздела 8 (поля 6–8). Для C01 и C18-B также сделайте **конечный кадр** — одинаковый аэроплан петель (на нём держится бесшовный луп).
5. **Генерация видео (image-to-video).** Подходят Kling 2.x (Elements / start+end frame), Google Veo 3.x (ingredients / first frame), Runway Gen-4 / Gen-4.5 (References), Hailuo, Seedance. Подавайте: стартовый кадр + референсы героев + английский промпт клипа + negative prompt. Генерируйте по 5 с, 2–4 дубля на клип, выбирайте лучший.
6. **Закадровый голос.** Сначала запишите/сгенерируйте VO по `voiceover_ru.txt` (например, ElevenLabs, мужской русский голос 30–40 лет, энергичная ироничная подача, Stability ≈40 %, Style ≈30 %). Реплики персонажей — тем же рассказчиком с лёгкой сменой интонации (как в оригинале) или отдельными голосами: босс соперников — развязный, с радиофильтром в C06; начальник — хриплый, сердитый; инженер — спокойный, тихий. Итоговая дорожка VO должна укладываться ровно в 60,0 с; если длиннее — ускорьте до 1,05× или подрежьте паузы, **а не наоборот**.
7. **Монтаж под голос.** Таймлайн 1080×1920, 30 fps CFR. Раскладывайте клипы по таймкодам раздела 8, подгоняя склейки под фразы VO (склейка — за 2–4 кадра до начала новой фразы).
8. **Надписи в кадре.** Видеомодели часто искажают текст. Если в сгенерированном клипе надпись «поплыла», сгенерируйте вариант без текста (пустая табличка) и наложите текст в монтажке с трекингом (CapCut — «Отслеживание», After Effects — Mocha / Track Camera, DaVinci — Planar Tracker). Это касается: C03 (сертификат, табло), C04 (плита на грузовике), C05 (NO TURNS), C09 (доска, календарь), C10 (газета), C12 и C18 (табло DAY/LEAKS), C14 (ANCHOR A-1).
9. **Календарные вставки.** «MONTH 5» (начало C09), «MONTH 6» (начало C10), «MONTH 7» (начало C12) — 10–14 кадров каждая, поверх начала клипа, лист «срывается» вниз с motion blur + звук перелистывания. Делаются в монтажке из простых фигур (см. 7.5) или по промпту ENV-07.
10. **Инфографика C14.** Красная полупрозрачная стрелка вдоль трубы — если генератор не нарисовал её, добавьте в монтажке (фигура-стрелка, режим Screen/Add, пульсация непрозрачности 60–100 %, лёгкое свечение).
11. **Апскейл и плавность.** Если генератор отдаёт 720p — апскейл до 1080×1920 (Topaz Video AI: Proteus/Rhea, без пересвета резкости). Не используйте интерполяцию кадров на быстрых движениях (риск двоения, как в оригинале); при необходимости — только Chronos/Apollo на медленных планах.
12. **Цветокоррекция.** Один общий грейд на весь ролик: лёгкое повышение насыщенности (+10–15 %), контраст по S-кривой, баланс белого по времени суток (день — нейтрально-тёплый, ночь — холодный синий, рассвет — фиолетово-розовый). Сверяйте цвета труб с палитрой 6.3: бирюза #17A398, оранжевый #F2672A — они должны быть одинаковыми во всех клипах.
13. **Звук.** Музыка: лёгкая ироничная тема (пиццикато + маримба + «тикающий» ритм гонки) → напряжение (низкие барабаны, C13–C15) → **0,3 с тишины** → «БАХ» → тёплый победный финал с последним ударом на слове «питон». Используйте лицензированную/роялти-фри музыку или сгенерированную (Suno, ElevenLabs Music, Lyria). Шумы — по строке «Звук» каждого клипа.
14. **Сведение.** Итог −14 LUFS integrated, true peak −1 dBTP. VO — главный, музыка под голосом приглушена на 12–18 дБ (ducking), SFX на 3–6 дБ ниже голоса, «БАХ» — пиковый момент.
15. **Субтитры.** По одному слову, стиль 6.7. После записи VO сделайте автотранскрипцию по словам (CapCut «Автосубтитры», Premiere «Транскрипция», Whisper) и сверьте текст с `voiceover_ru.txt`. Файл `subtitles_ru.srt` — черновой тайминг по фразам для предварительного монтажа.
16. **Экспорт.** H.264 High, 1080×1920, 30 fps CFR, 16–20 Мбит/с, AAC 48 кГц 320 кбит/с, Rec.709, ровно 00:01:00:00 (1800 кадров).

### 11.2. Как удержать постоянство персонажей

- **Один источник правды.** Описания героев в промптах — дословно одинаковые блоки из раздела 4. Не перефразируйте и не сокращайте их выборочно в отдельных клипах.
- **Всегда подавайте референсы.** В каждый клип — identity pack каждого героя в кадре (фас + 3/4). Порядок референсов = порядок упоминания героев в промпте.
- **Фиксированные «якоря» узнаваемости** (проверять в каждом клипе):
  - Инженер: чёрное каре + косая чёлка, **жёлтый карандаш за правым ухом**, бирюзовая куртка в тонкую полоску, **коричневый ремень с правого плеча**, без каски.
  - Босс соперников: **очки всегда на месте**, румянец на обеих щеках, зубочистка, бледно-золотая каска с оранжевым значком, оранжевый жилет с двумя серебристыми полосами и рацией.
  - Начальник: лысина + серые боковые пучки, круглые очки, усы-«морж», серая рубашка в полоску + синий галстук + бейдж. Фиолетовый — **только** в C08 (после трансформации) и C09.
  - Прорабы: оливковая кепка с очками + длинные волосы + борода; лимонно-жёлтая каска + седые усы; красная кепка + усы.
- **Сиды и настройки.** Держите одинаковыми: модель, версию, seed (где доступно), силу стиля, длительность генерации. Не меняйте модель посреди проекта.
- **Связка кадров.** Используйте последний кадр одного клипа как стартовый для следующего, если это один и тот же герой и место (C07 → C08 начало, C12 → C13, C14 → C15).
- **Свет и цвет.** Стартовые кадры делайте на основе ENV-кадров соответствующей локации — это держит небо, песок и трубы одинаковыми.
- **Исправление дрейфа.** Если в дубле «поплыло» лицо или деталь одежды — не исправляйте покадрово: перегенерируйте клип с тем же стартовым кадром и усиленным negative prompt (например, `no hard hat on the engineer`). Мелкие огрехи (сторона карандаша, цвет значка) — точечная ретушь в монтажке маской на 1–2 с.
- **Зеркалить нельзя.** Не отражайте клипы по горизонтали при монтаже — сторона карандаша и ремня поменяется.

### 11.3. Чек-лист контроля качества перед экспортом

- [ ] Длительность ровно 60,0 с (1800 кадров), 1080×1920, 30 fps.
- [ ] В первые 2 с — лицо инженера и масштаб петель.
- [ ] Каждый герой узнаваем и одинаков во всех клипах (якоря из 11.2).
- [ ] Начальник фиолетовый только в C08–C09, в C18 — белый.
- [ ] Босс соперников чистый до C16, в C16 — облит нефтью.
- [ ] Петли всегда выпирают в одну сторону (вправо от линии); оранжевая труба везде идеально прямая до C14.
- [ ] Цвет бирюзовой и оранжевой трубы одинаковый во всех клипах.
- [ ] Нет вотермарок, логотипов, чужого интерфейса, искажённого текста.
- [ ] Нет мерцания, двоения кадров, случайной тряски камеры.
- [ ] VO разборчив, музыка не перекрывает голос, «БАХ» — после 0,3 с тишины.
- [ ] Субтитры по словам совпадают с голосом, не залезают в нижние 380 px.
- [ ] Последний кадр стыкуется с концом взлёта камеры в C01 — ролик зацикливается.
