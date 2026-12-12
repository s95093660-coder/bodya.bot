# «Мальчик, который победил непобедимого рыцаря» — режиссёрский пакет

Вертикальный мультфильм 9:16, 1080×1920, 30 fps, **63 с**.
Стиль: **premium stylized 3D animation** (уровень полнометражной 3D-анимации, не «пластиковый AI»).
Референс: `4f65bc71-…mp4` (576×1024, 30 fps, 67,8 с).

Содержание:
0. Разбор референса — что берём, что делаем лучше
1. Предложения по усилению истории
2. Визуальный style guide
3. Character sheets (герой, рыцарь, массовка, реквизит, локации)
4. Сценарий озвучки с таймкодами
5. Полная раскадровка: 8 сцен, 29 планов, промпт на каждый план
6. Звук и музыка
7. Единый negative prompt
8. Технический пайплайн и монтаж
9. Чек-лист качества

---

## 0. Разбор референса

**Что в нём есть.** История оруженосца с тупым мечом-эстоком, над которым смеётся лагерь, а ночью он побеждает рыцаря, найдя щель в доспехах. Рассказчик ведёт сюжет короткими фразами, субтитры по одному слову по центру кадра.

| Параметр | Референс | Что берём | Что делаем лучше |
|---|---|---|---|
| Хук | «Его меч не мог разрезать даже яблоко, но рыцари его боялись» — парадокс в первой фразе | Парадокс + обещание развязки в первые 3 с | Хук ещё короче и визуальнее: мальчик ростом с сапог рыцаря |
| Темп | ~70 смен плана за 68 с (план ≈ 1 с), есть «вспышки»-переходы | Быструю нарезку в действии | Разный ритм: быстро в бою, **паузы перед шутками** (в референсе их нет) |
| Персонажи | Большие головы, полосатые туники, лица простые, местами «плывут» между планами | Пропорции, большие головы, красный шарф | Стабильные лица по character sheet, сильная мимика (в референсе эмоции почти не играют) |
| Рыцарь | Серебряные доспехи, красный плюмаж, тёмная щель забрала | Это всё | Глянцевый металл с отражениями арены, макро заклёпок и колец |
| Свет | Закат и ночь, местами тёмная «каша» | Тёплый закат | Один солнечный день → «золотой час», объёмные лучи; ночь не нужна |
| Камера | Много крупных планов, макро кольчуги, нижние ракурсы | Макро металла, нижние ракурсы | Пролёт над ареной, overhead при беге по кругу, POV из шлема |
| Юмор | Почти нет, тон «серьёзный лайфхак» | — | Визуальные гэги, «посадка и выстрел» (шутка заряжена в начале и срабатывает в финале) |
| Флаги | Красные с белыми крестами | Флаги и знамёна | Нейтральные эмблемы (солнце, дубовый лист, полосы) — меньше риска модерации TikTok |
| Брендинг | Водяной знак TikTok, логотип в конце | — | Без водяных знаков и логотипов |

**Главный урок референса:** зритель досматривает, потому что в первой фразе есть противоречие («меч не режет, но его боятся»), а ответ отложен. Наш аналог: «победил непобедимого. Деревянным мечом».

---

## 1. Предложения по усилению истории

Основной сюжет не меняется: вызов → смех → бой → мальчик видит проблему забрала → рыцарь путается в плаще и падает в сено → шлем в подарок → мальчик врезается в бочку. Ниже — что я добавил и зачем. Каждый пункт можно убрать, сюжет от этого не сломается.

| № | Улучшение | Где | Зачем |
|---|---|---|---|
| 1 | **Посадка гэга.** При выходе рыцарь кланяется толпе, но на самом деле — лошади. Затем бьётся шлемом о балку ворот и идёт дальше как ни в чём не бывало | Сцена 2 | Зритель с первых секунд «знает» про забрало, и план мальчика выглядит не случайностью, а наблюдательностью. Финал с бочкой рифмуется с ударом о балку |
| 2 | **POV из шлема** — мир через узкую щель | Сцены 5 и 8 | Сразу объясняет проблему без слов. В финале повторяем POV, но уже из-за глаз мальчика — щель вообще закрыта |
| 3 | **Рыцарь атакует тюк сена**, приняв его за мальчика | Сцена 5 | Комическая проверка гипотезы: «вообще ничего не видит» |
| 4 | **Как именно рыцарь путается в плаще:** мальчик бегает вокруг, рыцарь крутится за ним и наматывает плащ на себя, как рулет | Сцены 6–7 | Понятная механика, хорошо читается с камеры сверху, генераторы справляются с коротким вращением |
| 5 | **«Тык»** — победный удар деревянным мечом в одно касание, с паузой перед падением | Сцена 7 | Пауза перед шуткой + деревянный меч всё-таки «победил» — замыкает хук |
| 6 | **Лицо рыцаря без шлема:** добродушный, усатый, щурится (близорукий) | Сцена 8 | Рыцарь не злодей — финал тёплый, а не унизительный. Плюс ещё одна причина, почему он плохо видит |
| 7 | **Финальная фраза** «Шлем, конечно, был на вырост» | Сцена 8 | Короткий словесный «удар» после визуального |
| 8 | **Имена:** мальчик — Тимка, рыцарь — сэр Громбальд | Везде | Имена легче запоминаются в комментариях, чем «мальчик» и «рыцарь» |
| 9 | **Веснушки** у мальчика | Внешность | Делают лицо узнаваемым на миниатюре; если не нужны — удалите слово *freckles* из промптов |

Насилия и крови нет: меч рыцаря попадает только в столб, песок и тюк сена.

---

## 2. Визуальный style guide

### 2.1 Общий образ
Солнечная средневековая сказка в стиле современного полнометражного 3D-мультфильма: мягкие скульптурные формы, «вкусные» материалы, тёплый закатный свет. Ни одного острого «пластикового» блика на коже, ни одного случайного текста.

### 2.2 Палитра
| Роль | Цвет | HEX |
|---|---|---|
| Шарф Тимки, плюмаж и плащ рыцаря (главный акцент) | Красный | `#C8302A` |
| Туника Тимки | Бежево-льняной | `#CBAA7E` |
| Пояс, сапоги | Тёмно-коричневый | `#5A3A22` |
| Волосы Тимки | Каштаново-рыжий | `#8E4A26` |
| Доспехи | Холодное серебро, отражают тёплое небо | `#C9CED6` + отражения |
| Кайма доспехов | Латунь | `#C79A3E` |
| Песок арены | Тёплый охристый | `#D9B57C` |
| Камень замка | Тёплый серый | `#9C958B` |
| Небо | Персиково-голубое | `#F6C48E` → `#8DB7E0` |
| Флаги | Красный / жёлтый / синий | `#C8302A` / `#F2B632` / `#2F5DA8` |

Правило: **красный есть только у двух героев** (шарф Тимки и плащ/плюмаж рыцаря), чтобы глаз сразу находил их в толпе. У массовки красного нет.

### 2.3 Свет
- Время — «золотой час», солнце низко, сбоку-сзади (контровой свет): золотая обводка по волосам и краю доспехов.
- Объёмные лучи сквозь пыль арены и между башнями.
- Мягкие тени, заполняющий свет от неба холодный голубой.
- Металл отражает небо, флаги и толпу — так доспехи выглядят дорогими.
- Шутки (тюк сена, падение, бочка) — светлые, без драматических теней.

### 2.4 Камера
- Объективы: 18–24 мм для низких ракурсов на рыцаря; 35 мм — диалоги; 85–100 мм макро — доспехи, глаза.
- Рыцарь почти всегда снят **снизу**, Тимка — **на уровне его глаз**. Исключение — финал: Тимка в шлеме снят снизу, как «новый рыцарь».
- Движение: dolly, crane, orbit, drone. Ручную тряску — только на ударах.
- Монтаж: в бою склейка каждые 1,5–2 с; перед каждой шуткой «пустой» кадр на 0,5–1 с.

### 2.5 Материалы
- Кожа: матовая, мягкий подповерхностный свет, румянец, без глянца.
- Ткань: видимое плетение льна, вязка шарфа, швы.
- Кожа (материал): потёртости, строчка.
- Металл: полированное серебро, мелкие царапины, латунные заклёпки.
- Дерево: тёплая сосна, сучки, гвоздь на гарде меча.
- Сено: отдельные соломинки, пыль при падении.

### 2.6 Блоки текста для промптов
Эти блоки уже вставлены во все промпты раздела 5 дословно — **не перефразируйте их**, иначе генератор «поплывёт».

**STYLE**
```
premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

**TIMKA (герой)**
```
Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip
```

**KNIGHT (рыцарь в шлеме)**
```
Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend
```

**KNIGHT_FACE (рыцарь без шлема, только сцена 8)**
```
Sir Grombald without his helmet: a huge knight in polished silver plate armor and a long crimson cape, a round kind face with rosy cheeks, a huge ginger-grey walrus mustache, a bald head with tufts of ginger hair above the ears, small near-sighted eyes that constantly squint
```

**ARENA (окружение)**
```
a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence
```

---

## 3. Character sheets

Порядок работы: сначала генерируем листы персонажей (картинки), выбираем лучший вариант и **используем его как референс** (Kling Elements / Veo Ingredients / image-to-video стартовый кадр) во всех планах.

### 3.1 Тимка — главный герой

| Параметр | Значение |
|---|---|
| Возраст | 9 лет |
| Рост | 1,1 м, ≈ 3 «головы» (голова — треть роста) |
| Голова | Круглая, крупная; лоб широкий, подбородок мягкий |
| Глаза | Большие, орехово-карие, яркие блики; брови густые, очень подвижные |
| Нос | Маленькая «кнопка», веснушки по переносице |
| Волосы | Короткие, растрёпанные, каштаново-рыжие, 3–4 торчащих вихра на макушке |
| Шарф | Красный вязаный, обёрнут дважды, два коротких хвоста слева |
| Одежда | Льняная туника до середины бедра, бежево-коричневая; коричневый кожаный пояс с круглой латунной пряжкой; тёмные штаны; мягкие сапожки по щиколотку |
| Меч | Деревянный, светлая сосна, длина ≈ 60 см, гарда прибита одним гвоздём, рукоять обмотана верёвкой, на клинке маленькая зарубка |
| Характер | Добрый, хитрый, решительный. Не злорадствует. Когда придумывает план, щурит один глаз и улыбается уголком рта |
| Пластика | Лёгкий, быстрый, прыгает, приседает; руки тонкие, но стабильные, 4 пальца + большой |

**Промпт — лист персонажа (turnaround):**
```
Character model sheet, turnaround of one character: front view, three-quarter view, side view and back view on a plain light warm-grey background, full body, neutral A-pose, even soft studio lighting, no text, no labels. Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip. premium stylized 3D animated feature film character design, appealing hand-sculpted cartoon shapes, soft matte skin with subtle subsurface scattering, detailed fabric and leather, physically based polished metal, clean readable silhouette, high detail render
```

**Промпт — лист эмоций:**
```
Character expression sheet, 3 by 3 grid of head-and-shoulders portraits of the same character on a plain light warm-grey background: confident smile, determined frown, sly one-eyed squint with a half smile, wide-eyed surprise, laughing with eyes closed, nervous gulp, proud chin up, dizzy eyes after bumping into something, embarrassed grin. Identical face, hair, scarf and proportions in every portrait. No text, no labels. Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip. premium stylized 3D animated feature film character design, appealing hand-sculpted cartoon shapes, soft matte skin with subtle subsurface scattering, detailed fabric and leather, physically based polished metal, clean readable silhouette, high detail render
```

**Промпт — позы:**
```
Character action pose sheet, the same character in 6 dynamic full-body poses on a plain light warm-grey background: raising a wooden sword high in challenge, jumping sideways, ducking low, running in a circle with scarf tails flying, poking forward with the wooden sword tip, standing proudly wearing a huge oversized helmet that covers his eyes. No text, no labels. Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip. premium stylized 3D animated feature film character design, appealing hand-sculpted cartoon shapes, soft matte skin with subtle subsurface scattering, detailed fabric and leather, physically based polished metal, clean readable silhouette, high detail render
```

### 3.2 Сэр Громбальд — непобедимый рыцарь

| Параметр | Значение |
|---|---|
| Рост | 2,6 м — в 2,4 раза выше Тимки; Тимка достаёт ему до колена-бедра |
| Силуэт | «Бочка» на крепких ногах: широченная грудь, огромные круглые наплечники, относительно короткие ноги |
| Шлем | Большой круглый «купол», забрало с **одной очень узкой горизонтальной щелью**; внутри темно, видны только две крошечные искорки глаз |
| Плюмаж | Высокий, ярко-красный, перья колышутся на каждом шаге |
| Доспехи | Полированное зеркальное серебро, латунные заклёпки, тонкая золотая кайма, мелкие царапины |
| Плащ | Тёмно-красный шерстяной, **длинный, волочится по земле на полметра** — это важно для сюжета |
| Щит | Большой треугольный (heater), тёмно-красный, одна простая серебряная «галочка»-шеврон. Никаких букв и сложной геральдики |
| Меч | Огромный длинный меч, широкий клинок, латунное навершие |
| Лицо без шлема (сцена 8) | Круглое добродушное лицо, румяные щёки, огромные рыже-седые усы-«моржи», лысая макушка с пучками волос над ушами, маленькие близорукие глаза, всё время щурится |
| Характер | Самоуверенный, но не злой; громкий смех гулко звенит в шлеме |
| Пластика | Тяжёлая, медленная, инерционная. Поворачивается всем корпусом (шея в доспехах не гнётся) — поэтому и не видит |

**Промпт — лист персонажа:**
```
Character model sheet, turnaround of one character: front view, three-quarter view, side view and back view on a plain light warm-grey background, full body, neutral standing pose, even soft studio lighting, a small boy silhouette shown next to him for scale reaching only his knee, no text, no labels. Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend. premium stylized 3D animated feature film character design, appealing hand-sculpted cartoon shapes, soft matte skin with subtle subsurface scattering, detailed fabric and leather, physically based polished metal, clean readable silhouette, high detail render
```

**Промпт — без шлема и эмоции:**
```
Character expression sheet, 2 by 3 grid of head-and-shoulders portraits of the same knight without his helmet on a plain light warm-grey background, wearing the same silver armor collar and crimson cape: booming laugh, confident grin, squinting near-sightedly, surprised with mustache flying up, dazed with hay in his mustache, kind respectful smile. Identical face and mustache in every portrait. No text, no labels. Sir Grombald without his helmet: a huge knight in polished silver plate armor and a long crimson cape, a round kind face with rosy cheeks, a huge ginger-grey walrus mustache, a bald head with tufts of ginger hair above the ears, small near-sighted eyes that constantly squint. premium stylized 3D animated feature film character design, appealing hand-sculpted cartoon shapes, soft matte skin with subtle subsurface scattering, detailed fabric and leather, physically based polished metal, clean readable silhouette, high detail render
```

**Промпт — шлем (prop):**
```
Prop design sheet of one medieval knight helmet on a plain light warm-grey background, front, side and three-quarter views: a big round dome helmet of polished mirror-like silver with brass rivets and thin gold trim, a visor with one very narrow horizontal eye slit, a tall bright red feather plume on top, small scratches, studio lighting with soft reflections, no text. premium stylized 3D animated feature film character design, appealing hand-sculpted cartoon shapes, soft matte skin with subtle subsurface scattering, detailed fabric and leather, physically based polished metal, clean readable silhouette, high detail render
```

### 3.3 Массовка и реквизит

| Элемент | Описание | Промпт-фрагмент |
|---|---|---|
| Толпа | 30–60 горожан на трибунах: толстый пекарь в колпаке, бабушка с корзиной, дети, стражники. Те же большие головы, приглушённые цвета (охра, зелёный, синий), **без красного** | `cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue medieval clothes, no red clothing` |
| Глашатай | Тощий, в жёлто-синем, с флажком для старта боя | `a skinny herald in a yellow and blue tabard holding a small yellow starting flag` |
| Телега с сеном | Деревянная, два больших колеса, гора золотого сена | `a wooden two-wheeled hay cart piled high with golden hay` |
| Бочки | Дубовые, железные обручи, у забора арены | `oak barrels with dark iron hoops` |
| Лошадь (гэг) | Белая с серыми пятнами, в попоне, флегматичная | `a calm white horse with grey spots wearing a blue cloth caparison` |
| Тюк сена (гэг) | Квадратный тюк с пучком соломы сверху, похож на «голову с вихрами» | `a square hay bale with a messy tuft of straw on top` |

**Промпт — лист реквизита:**
```
Prop design sheet on a plain light warm-grey background, no text: a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip; a huge steel longsword with a brass pommel; a large heater shield painted deep crimson with one plain silver chevron; a wooden two-wheeled hay cart piled high with golden hay; two oak barrels with dark iron hoops; a square hay bale with a messy tuft of straw on top. premium stylized 3D animated feature film character design, appealing hand-sculpted cartoon shapes, soft matte skin with subtle subsurface scattering, detailed fabric and leather, physically based polished metal, clean readable silhouette, high detail render
```

### 3.4 Локации

**Промпт — арена (establishing / фон-референс):**
```
Environment concept art, vertical 9:16, no characters, no text: a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. Warm golden-hour sunlight from behind the castle, long soft shadows on the sand, volumetric god rays through floating dust, light breeze moving the banners. premium stylized 3D animated feature film character design, appealing hand-sculpted cartoon shapes, soft matte skin with subtle subsurface scattering, detailed fabric and leather, physically based polished metal, clean readable silhouette, high detail render
```

**Промпт — въездные ворота арены:**
```
Environment concept art, vertical 9:16, no characters, no text: a short arched stone gate tunnel leading into a sunny medieval tournament arena, a low thick wooden beam across the top of the arch, bright sand and colorful banners visible through the opening, cool shadow inside the tunnel, warm light outside. premium stylized 3D animated feature film character design, appealing hand-sculpted cartoon shapes, soft matte skin with subtle subsurface scattering, detailed fabric and leather, physically based polished metal, clean readable silhouette, high detail render
```

---

## 4. Сценарий озвучки

Один выразительный мужской рассказчик ведёт всю историю. Две короткие реплики у Тимки и две у рыцаря — их можно озвучить отдельными голосами или оставить только рассказчика (тогда реплики идут субтитрами под звук смеха/«хо-хо»).

| Время | Кто | Текст |
|---|---|---|
| 0:00.2 | Рассказчик | Этот мальчик победил непобедимого рыцаря. |
| 0:02.8 | Рассказчик | Деревянным мечом. |
| 0:05.2 | Рассказчик | Сэр Громбальд не проигрывал никогда. |
| 0:08.2 | Рассказчик | Сто турниров — сто побед. |
| 0:10.6 | Рассказчик | Толпа его обожала. |
| 0:13.1 | Рассказчик | Правда, видел он её не очень. |
| 0:15.2 | Рассказчик | И тут на арену вышел Тимка. Оруженосец. |
| 0:17.6 | Тимка | Сэр Громбальд! Я вызываю вас! |
| 0:19.6 | Рассказчик | Все засмеялись. |
| 0:21.1 | Рыцарь | Деревянным мечом? Хо-хо-хо! |
| 0:23.1 | Рассказчик | Бой начался. |
| 0:25.3 | Рассказчик | Мимо! |
| 0:27.2 | Рассказчик | Ещё раз мимо! |
| 0:29.1 | Рассказчик | А деревянный меч рыцарь даже не заметил. |
| 0:31.2 | Рассказчик | Но Тимка заметил другое. |
| 0:33.6 | Рассказчик | Через такую щёлку рыцарь почти ничего не видит. |
| 0:36.4 | Рассказчик | Вообще ничего. |
| 0:38.2 | Рассказчик | А ещё у него был очень длинный плащ. |
| 0:40.3 | Тимка | Я здесь! |
| 0:41.4 | Рассказчик | Тимка побежал по кругу. |
| 0:43.2 | Рассказчик | Круг. Ещё круг. |
| 0:45.6 | Рассказчик | И непобедимый рыцарь стал рулетом. |
| 0:47.4 | Рассказчик | Тык. |
| 0:50.6 | Рассказчик | Сто первый турнир. Первое поражение. |
| 0:52.3 | Рыцарь | Честная победа, малыш. Держи. |
| 0:55.2 | — | *музыкальная пауза, тишина* |
| 0:57.3 | Тимка | Ой… А где все? |
| 1:00.6 | Рассказчик | Шлем, конечно, был на вырост. |

≈ 95 слов рассказчика — темп спокойный, с местом для пауз и звуковых гэгов.

---

## 5. Полная раскадровка

**Как читать.** Каждый план — отдельный клип для генератора длиной 5 с (Kling) или 4–8 с (Veo). В монтаж берётся указанная длительность, остальное — запас на обрезку. Все промпты самодостаточны: блоки STYLE / TIMKA / KNIGHT / ARENA уже вставлены.

Сводка:

| Сцена | Время | Планы |
|---|---|---|
| 1. Хук | 0:00–0:05 | 1.1–1.2 |
| 2. Непобедимый рыцарь | 0:05–0:15.2 | 2.1–2.4 |
| 3. Вызов | 0:15.2–0:23 | 3.1–3.4 |
| 4. Начало поединка | 0:23–0:31 | 4.1–4.4 |
| 5. Проблема забрала | 0:31–0:38 | 5.1–5.3 |
| 6. Хитрый план | 0:38–0:43 | 6.1–6.2 |
| 7. Падение в сено | 0:43–0:52 | 7.1–7.5 |
| 8. Финал со шлемом | 0:52–1:03 | 8.1–8.5 |

### Сцена 1. Хук: маленький мальчик против огромного рыцаря

Цель: за 5 секунд показать контраст размеров и парадокс «победил деревянным мечом».

#### План 1.1 · 0:00.0–0:02.6 · 2.6 с

| Параметр | Значение |
|---|---|
| Размер плана | Крупный (CU) Тимки, рыцарь — огромный силуэт за ним |
| Угол камеры | Низкий, камера на уровне груди Тимки, слегка снизу |
| Движение камеры | Медленный dolly-in к лицу Тимки 0→15% |
| Положение персонажей | Тимка в центре кадра, нижняя треть. Сзади, не в фокусе, ноги и щит рыцаря занимают весь фон; на Тимку падает огромная тень |
| Действие | Тимка поднимает голову и смотрит вверх, сжимает деревянный меч; тень рыцаря наползает на него |
| Мимика | Тимка: решительный, брови сведены, губы сжаты, лёгкая улыбка уголком рта |
| Освещение | Солнце сзади рыцаря — контровой свет вокруг силуэта; на лице Тимки тёплый отражённый свет от песка |
| Звук | Один удар литавр, гул толпы, тяжёлый скрип доспехов |
| Реплика | Этот мальчик победил непобедимого рыцаря. |
| Субтитры | ЭТОТ МАЛЬЧИК ПОБЕДИЛ НЕПОБЕДИМОГО РЫЦАРЯ |

```
Close-up of Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip, standing in the lower third of the frame on warm sand and slowly raising his head to look up. Behind him, out of focus, the giant legs and crimson shield of Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend fill the whole background, and the knight's huge shadow slowly slides over the boy. The boy tightens his grip on the wooden sword, his eyebrows draw together and a small brave smile appears in the corner of his mouth. Camera: low angle at the boy's chest height, slow dolly-in from medium close-up to close-up. Lighting: low golden sun directly behind the knight creating a bright rim light around his silhouette, warm bounce light from the sand on the boy's face. Background: a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence, softly blurred. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 1.2 · 0:02.6–0:05.0 · 2.4 с

| Параметр | Значение |
|---|---|
| Размер плана | Общий (WS) снизу — рыцарь в полный рост, Тимка у его колена |
| Угол камеры | Экстремально низкий, «червячий» ракурс, 18 мм |
| Движение камеры | Tilt-up от стальных сапог до шлема с плюмажем |
| Положение персонажей | Рыцарь в центре на всю высоту кадра; Тимка у правого колена, по пояс ему |
| Действие | Рыцарь стоит, плюмаж колышется; Тимка поднимает деревянный меч остриём вверх — меч едва достаёт до наколенника |
| Мимика | Рыцарь: шлем, видны только искорки глаз в щели. Тимка: упрямый взгляд снизу вверх |
| Освещение | Солнце за шлемом — лучи веером пробиваются вокруг плюмажа; металл отражает небо |
| Звук | Звон «дзинь» деревянного меча о наколенник, хлопанье флага |
| Реплика | Деревянным мечом. |
| Субтитры | ДЕРЕВЯННЫМ МЕЧОМ |

```
Extreme low-angle wide shot from the sand looking up at Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend, standing still and towering over the frame like a tower, his red plume waving in the wind. Next to his right knee stands Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip, who reaches only to the knight's thigh and lifts his wooden toy sword so its tip barely touches the knight's polished knee plate. Camera: 18mm lens, slow tilt-up from the steel boots past the shield to the helmet with the plume. Lighting: low golden sun right behind the helmet, sun rays fanning out around the plume, the silver armor reflecting the peach-blue sky and fluttering banners. Background: a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

### Сцена 2. Представление непобедимого рыцаря

Цель: показать масштаб мира и славу рыцаря, **и зарядить гэг** — он плохо видит.

#### План 2.1 · 0:05.0–0:08.1 · 3.1 с

| Параметр | Значение |
|---|---|
| Размер плана | Сверхобщий (EWS), пролёт |
| Угол камеры | Высоко над замком → вниз к арене |
| Движение камеры | Дрон-пролёт: над башнями замка, затем снижение над трибунами к арене |
| Положение персонажей | Арена в центре, полные трибуны; рыцарь крошечной точкой выходит на песок |
| Действие | Флаги развеваются, толпа машет руками, голуби взлетают с башни |
| Мимика | — (общий план) |
| Освещение | Золотой час, длинные тени, лучи между башнями |
| Звук | Фанфара, нарастающий гул толпы, ветер, хлопанье флагов |
| Реплика | Сэр Громбальд не проигрывал никогда. |
| Субтитры | СЭР ГРОМБАЛЬД НЕ ПРОИГРЫВАЛ НИКОГДА |

```
Aerial drone shot flying smoothly forward over the conical slate roofs of a large warm-grey stone castle and descending toward a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. The stands are packed and the crowd waves their arms, long banners ripple in the wind, a flock of white pigeons takes off from a tower. Far below, a tiny silver knight with a red plume walks into the middle of the sand. Camera: continuous forward flight, then gentle descent and slight downward tilt revealing the whole arena. Lighting: warm golden-hour sun, long soft shadows, volumetric god rays between the towers. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 2.2 · 0:08.1–0:10.5 · 2.4 с

| Параметр | Значение |
|---|---|
| Размер плана | Макро (ECU) доспехов |
| Угол камеры | Чуть снизу, вплотную к наплечнику |
| Движение камеры | Медленный slide вдоль наплечника + rack focus на плюмаж |
| Положение персонажей | Кадр заполнен металлом: наплечник, заклёпки, кайма; плюмаж входит в кадр сверху |
| Действие | Рыцарь делает шаг — пластины сдвигаются и звенят, в полированном металле скользит отражение ликующей толпы |
| Мимика | — |
| Освещение | Жёсткий солнечный блик пробегает по металлу; отражение тёплого неба |
| Звук | Металлический лязг шага, скрип ремней, отдалённый рёв толпы |
| Реплика | Сто турниров — сто побед. |
| Субтитры | СТО ТУРНИРОВ — СТО ПОБЕД |

```
Extreme close-up macro shot of the polished mirror-like silver pauldron and breastplate of Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend. As he takes a heavy step, the overlapping plates slide and shift, brass rivets catch the light, a bright sun highlight glides across the curved metal and the distorted reflection of a cheering crowd and colorful banners slides over its surface. The bright red feather plume flutters into the top of the frame. Camera: 100mm macro lens, slow lateral slide along the pauldron, then rack focus from the rivets to the plume. Lighting: warm golden sunlight, crisp specular reflections, tiny scratches visible on the metal. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 2.3 · 0:10.5–0:13.0 · 2.5 с

| Параметр | Значение |
|---|---|
| Размер плана | Средний (MS) рыцаря, нижний ракурс |
| Угол камеры | Снизу, 3/4 |
| Движение камеры | Медленный orbit на 20° вокруг рыцаря |
| Положение персонажей | Рыцарь слева в кадре, справа у ограды флегматичная пятнистая лошадь; трибуны на заднем плане |
| Действие | Рыцарь торжественно кланяется и салютует мечом — но не трибунам, а лошади. Лошадь жуёт и моргает |
| Мимика | Лошадь: невозмутимая, жуёт. Рыцарь: гордая поза |
| Освещение | Контровой закатный свет, тёплая подсветка от песка |
| Звук | Фанфара + «фальшивая» нота фагота, лошадь фыркает, в толпе смешок |
| Реплика | Толпа его обожала. |
| Субтитры | ТОЛПА ЕГО ОБОЖАЛА |

```
Medium low-angle shot of Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend standing on the sand of the arena. With great ceremony he raises his enormous sword in salute and bows deeply — but he is bowing not to the cheering stands behind him, but to a calm white horse with grey spots in a blue cloth caparison standing by the wooden fence. The horse keeps chewing hay and slowly blinks at him. Camera: slow 20-degree orbit around the knight at hip height. Lighting: warm golden backlight, soft bounce from the sand. Background: a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 2.4 · 0:13.0–0:15.2 · 2.2 с

| Параметр | Значение |
|---|---|
| Размер плана | Общий (WS) ворот |
| Угол камеры | На уровне глаз, по оси ворот |
| Движение камеры | Статика → лёгкая встряска кадра на ударе |
| Положение персонажей | Рыцарь идёт к камере из каменного тоннеля ворот; низкая деревянная балка над аркой |
| Действие | Рыцарь, не замечая балку, с размаху бьётся о неё шлемом — «БОНГ», плюмаж складывается и выпрямляется; он идёт дальше, как ни в чём не бывало. С балки сыплется пыль |
| Мимика | Рыцарь: невозмутим, только плюмаж «пружинит» |
| Освещение | Внутри тоннеля прохладная тень, снаружи тёплый солнечный свет; пыль в луче |
| Звук | Гулкий «БОНГ» с долгим звоном, стоп музыки, сыплется пыль, один смешок |
| Реплика | Правда, видел он её не очень. |
| Субтитры | ПРАВДА, ВИДЕЛ ОН ЕЁ НЕ ОЧЕНЬ |

```
Eye-level static wide shot looking into a short arched stone gate tunnel. Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend walks confidently out of the cool shadow of the tunnel toward the camera. A low thick wooden beam crosses the top of the arch; the knight does not see it and his round helmet hits the beam with full force: the red plume folds flat and springs back up, dust and straw sprinkle down from the beam, the frame shakes slightly. The knight does not react at all and keeps walking forward into the sunlight. Lighting: cool shade inside the tunnel, bright warm sunlight outside, dust glowing in a beam of light. Through the arch: a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

### Сцена 3. Неожиданный вызов

Цель: противопоставить крошечного героя и всю арену; смех толпы как препятствие.

#### План 3.1 · 0:15.2–0:17.6 · 2.4 с

| Параметр | Значение |
|---|---|
| Размер плана | Общий (WS) арены |
| Угол камеры | Высоко с трибуны, через плечи зрителей |
| Движение камеры | Медленный push-in через толпу |
| Положение персонажей | Пустой песок; в центре одна маленькая фигурка Тимки, напротив — рыцарь; передний план — затылки зрителей |
| Действие | Толпа затихает; Тимка выходит из ряда оруженосцев у ограды и делает несколько твёрдых шагов на песок |
| Мимика | Тимка: собранный, смотрит прямо |
| Освещение | Длинная тень Тимки тянется к рыцарю |
| Звук | Гул толпы стихает, одинокая флейта, шаги по песку |
| Реплика | И тут на арену вышел Тимка. Оруженосец. |
| Субтитры | И ТУТ НА АРЕНУ ВЫШЕЛ ТИМКА. ОРУЖЕНОСЕЦ |

```
High-angle wide shot from the top of the wooden stands, looking over the backs of the heads of cartoon townsfolk down onto the empty sand of a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. The crowd falls quiet. From a row of squires by the fence steps out Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip and walks firmly into the middle of the empty arena toward Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend, who stands far on the other side. The boy's long shadow stretches across the sand toward the knight. Camera: slow push-in over the crowd's heads. Lighting: warm low golden sun from the side, long shadows. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 3.2 · 0:17.6–0:19.6 · 2.0 с

| Параметр | Значение |
|---|---|
| Размер плана | Крупный (CU) Тимки |
| Угол камеры | Чуть снизу — герой |
| Движение камеры | Быстрый короткий push-in на поднятии меча |
| Положение персонажей | Тимка по центру, деревянный меч поднят над головой |
| Действие | Тимка вскидывает деревянный меч вверх и громко бросает вызов; шарф колышется |
| Мимика | Тимка: решительный, рот открыт в крике, брови сведены |
| Освещение | Контровое солнце золотит вихры и край шарфа |
| Звук | Звонкий детский голос, хлопок шарфа на ветру |
| Реплика | Тимка: «Сэр Громбальд! Я вызываю вас!» |
| Субтитры | СЭР ГРОМБАЛЬД! Я ВЫЗЫВАЮ ВАС! |

```
Slightly low-angle close-up of Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip in the center of the frame. He thrusts his wooden toy sword high above his head and shouts a challenge with determination, mouth wide open, eyebrows drawn together, his red scarf tails flapping in the breeze. Camera: quick short push-in as the sword goes up. Lighting: golden backlight making his spiky hair tufts and scarf edges glow, warm fill from the sand. Background: blurred colorful banners and the stone castle of a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 3.3 · 0:19.6–0:21.1 · 1.5 с

| Параметр | Значение |
|---|---|
| Размер плана | Серия из 3 коротких крупных планов толпы (по 0,5 с) |
| Угол камеры | На уровне глаз, разные стороны трибун |
| Движение камеры | Быстрые whip-pan между зрителями |
| Положение персонажей | Толстый пекарь в колпаке; бабушка с корзиной; мальчишка показывает пальцем |
| Действие | Все взрываются смехом: пекарь хватается за живот, бабушка утирает слёзы, мальчишка тычет пальцем |
| Мимика | Толпа: хохот, глаза-щёлочки |
| Освещение | Тёплый солнечный свет на трибунах |
| Звук | Взрыв смеха толпы, пиццикато «хо-хо» |
| Реплика | Все засмеялись. |
| Субтитры | ВСЕ ЗАСМЕЯЛИСЬ |

```
Quick montage of close-ups of cartoon townsfolk with big round heads in muted ochre, olive green and blue medieval clothes sitting on wooden plank stands, no red clothing: a fat baker in a white baker's hat bursts out laughing and holds his belly, a grandmother with a wicker basket laughs until she wipes tears, a small boy laughs and points his finger toward the arena. Camera: eye level, fast whip-pans from one laughing face to the next. Lighting: warm golden sunlight, colorful banners blurred behind them. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 3.4 · 0:21.1–0:23.1 · 2.0 с

| Параметр | Значение |
|---|---|
| Размер плана | Крупный (CU) шлема, POV Тимки |
| Угол камеры | Снизу вверх, 24 мм |
| Движение камеры | Шлем надвигается на камеру (рыцарь наклоняется) |
| Положение персонажей | Шлем заполняет верх кадра, щель забрала прямо на камере |
| Действие | Рыцарь наклоняется к Тимке, его смех гулко звенит внутри шлема, плюмаж трясётся от хохота |
| Мимика | Рыцарь: смеётся — плечи трясутся, в щели прыгают две искорки глаз |
| Освещение | Шлем в тени, ободок металла горит контровым светом |
| Звук | Бас «Хо-хо-хо!» с металлическим эхом, звон пластин |
| Реплика | Рыцарь: «Деревянным мечом? Хо-хо-хо!» |
| Субтитры | ДЕРЕВЯННЫМ МЕЧОМ? ХО-ХО-ХО! |

```
Low-angle point-of-view shot from the boy's height looking up as Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend slowly leans down toward the camera until his round helmet fills the upper half of the frame, the narrow eye slit right in front of the lens. He laughs loudly: his huge shoulders shake, the red plume bounces, his armor plates rattle, two tiny glints of eyes jump inside the dark slit. Camera: 24mm lens, static while the helmet moves closer. Lighting: helmet in soft shadow with a bright golden rim light on the edges of the metal, the sky behind him. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

### Сцена 4. Начало комичного поединка

Цель: динамика, огромный меч против ловкого мальчика; ни одного попадания по людям.

#### План 4.1 · 0:23.1–0:25.2 · 2.1 с

| Параметр | Значение |
|---|---|
| Размер плана | Общий (WS) симметричный |
| Угол камеры | На уровне глаз, по оси поединка |
| Движение камеры | Статика → резкий crash-zoom на взмахе флажка |
| Положение персонажей | Тимка слева, рыцарь справа, между ними глашатай с флажком; трибуны дугой сзади |
| Действие | Глашатай взмахивает жёлтым флажком и отпрыгивает за ограду; рыцарь поднимает меч двумя руками |
| Мимика | Глашатай: испуганный. Тимка: пригнулся, готов |
| Освещение | Ровный тёплый свет, пыль в воздухе |
| Звук | Удар барабана, свист флажка, старт боевой темы |
| Реплика | Бой начался. |
| Субтитры | БОЙ НАЧАЛСЯ |

```
Symmetrical eye-level wide shot of a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip stands on the left in a ready crouch, Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend stands on the right and raises his enormous sword with both hands. Between them a skinny herald in a yellow and blue tabard sweeps down a small yellow starting flag and quickly jumps away over the wooden fence. Camera: static, then a fast crash-zoom toward the two fighters the moment the flag drops. Lighting: warm golden sunlight, dust floating in the air. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 4.2 · 0:25.2–0:27.2 · 2.0 с

| Параметр | Значение |
|---|---|
| Размер плана | Средний (MS), динамика |
| Угол камеры | Низкий, сбоку |
| Движение камеры | Быстрое панорамирование за мечом + встряска на ударе |
| Положение персонажей | Тимка в центре, сверху опускается огромный клинок |
| Действие | Рыцарь рубит сверху вниз; Тимка в последний момент отпрыгивает вбок; клинок вонзается в деревянный столб ограды — летят щепки |
| Мимика | Тимка: глаза круглые, но ловкий. Рыцарь: тянет застрявший меч |
| Освещение | Солнечный блик бежит по клинку |
| Звук | Низкий свист «вууух», удар «ХРЯСЬ» в дерево, щепки |
| Реплика | Мимо! |
| Субтитры | МИМО! |

```
Dynamic low side-angle medium shot. Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend swings his enormous sword from above in a big slow arc. Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip jumps sideways out of the way at the last moment, scarf tails flying. The heavy blade misses him completely and chops deep into a wooden fence post, splinters and dust burst out, and the knight tugs at the stuck sword. Camera: fast pan following the blade, short camera shake on impact. Lighting: a bright sun glint racing along the steel blade, warm golden light. Background: a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 4.3 · 0:27.2–0:29.1 · 1.9 с

| Параметр | Значение |
|---|---|
| Размер плана | Средний (MS) Тимки, клинок проходит над камерой |
| Угол камеры | Очень низкий, с песка |
| Движение камеры | Камера на песке, клинок пролетает над объективом |
| Положение персонажей | Тимка пригнулся к земле прямо перед камерой |
| Действие | Рыцарь делает горизонтальный взмах; Тимка приседает, клинок проносится над головой — ветер треплет вихры и шарф |
| Мимика | Тимка: зажмурил один глаз, ухмыляется |
| Освещение | Тень клинка проносится по лицу Тимки |
| Звук | Свист клинка, ветер, «уф» толпы |
| Реплика | Ещё раз мимо! |
| Субтитры | ЕЩЁ РАЗ МИМО! |

```
Very low-angle medium shot from the sand. Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip squats down quickly right in front of the camera as the enormous steel sword of Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend sweeps horizontally just above his head; the wind of the blade ruffles his spiky hair and whips his red scarf tails, the shadow of the blade passes over his face. The boy squeezes one eye shut and grins. Camera: on the ground, static, the blade passes above the lens from right to left. Lighting: warm golden sun, bright highlights on the blade. Background: blurred a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 4.4 · 0:29.1–0:31.0 · 1.9 с

| Параметр | Значение |
|---|---|
| Размер плана | Крупный (CU) наколенника + деревянного меча |
| Угол камеры | Сбоку, на уровне колена рыцаря |
| Движение камеры | Статика, лёгкий rack focus |
| Положение персонажей | В кадре наколенник рыцаря и кончик деревянного меча; на заднем плане лицо Тимки |
| Действие | Тимка тыкает деревянным мечом в наколенник: «тинь». Рыцарь не реагирует вообще — даже не смотрит вниз |
| Мимика | Тимка: задумчиво приподнимает бровь |
| Освещение | Металл отражает небо |
| Звук | Тонкое «тинь», музыка обрывается |
| Реплика | А деревянный меч рыцарь даже не заметил. |
| Субтитры | А ДЕРЕВЯННЫЙ МЕЧ РЫЦАРЬ ДАЖЕ НЕ ЗАМЕТИЛ |

```
Side close-up at knee height. In the foreground the polished silver knee plate of Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend; the tip of a light pine wooden toy sword pokes it twice with a tiny tap. The knight does not react at all and does not look down. Behind, in soft focus, Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip looks up at the knight and raises one eyebrow thoughtfully. Camera: static, slow rack focus from the wooden sword tip to the boy's face. Lighting: warm golden sunlight, the knee plate reflecting the sky. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

### Сцена 5. Мальчик замечает проблему с забралом

Цель: показать зрителю, **что видит рыцарь** — без объяснений. Место для баннера — перед этой сценой (0:31.0).

#### План 5.1 · 0:31.0–0:33.6 · 2.6 с

| Параметр | Значение |
|---|---|
| Размер плана | Экстремально крупный (ECU) глаз Тимки |
| Угол камеры | Фронтально, на уровне глаз |
| Движение камеры | Очень медленный push-in |
| Положение персонажей | Глаза Тимки на весь кадр, в зрачке отражается шлем со щелью |
| Действие | Тимка медленно щурится; в отражении в его глазу — шлем рыцаря с узкой щелью |
| Мимика | Тимка: прищур, «я понял» |
| Освещение | Тёплый блик в глазах, мягкий свет на лице |
| Звук | Тихое тремоло струнных, звуки боя приглушены |
| Реплика | Но Тимка заметил другое. |
| Субтитры | НО ТИМКА ЗАМЕТИЛ ДРУГОЕ |

```
Extreme close-up of the eyes of Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip, filling the frame. He slowly narrows his large hazel-brown eyes as he realizes something; in the glossy reflection on his eyes we see a tiny image of a round silver knight helmet with one narrow horizontal eye slit. Freckles and the edge of his messy auburn hair visible. Camera: frontal, very slow push-in. Lighting: soft warm light on the face, bright catchlights in the eyes, the background fully dark-blurred warm bokeh. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 5.2 · 0:33.6–0:36.4 · 2.8 с

| Параметр | Значение |
|---|---|
| Размер плана | POV изнутри шлема |
| Угол камеры | Из глаз рыцаря |
| Движение камеры | Медленный поворот «головы» влево-вправо |
| Положение персонажей | Кадр почти чёрный (изнанка шлема с заклёпками), видна только узкая горизонтальная полоса — песок и трибуны; Тимка внизу вне щели |
| Действие | Рыцарь вертит головой, пытаясь найти Тимку; в щели проплывают трибуны, флаги, но мальчика не видно — только иногда мелькает кончик вихра у нижнего края |
| Мимика | — |
| Освещение | Внутри — темно, в щели — ослепительно светлый день |
| Звук | Гулкое дыхание внутри шлема, приглушённый гул толпы |
| Реплика | Через такую щёлку рыцарь почти ничего не видит. |
| Субтитры | ЧЕРЕЗ ТАКУЮ ЩЁЛКУ РЫЦАРЬ ПОЧТИ НИЧЕГО НЕ ВИДИТ |

```
First-person point of view from inside a knight's helmet. The frame is almost completely black: the inner metal surface of the helmet with a few brass rivets is faintly visible, and only one very narrow horizontal slit across the middle shows the bright sunny world outside — a thin strip of the wooden stands, colorful banners and ochre sand. The view turns slowly left and right as if searching; the boy is never visible in the slit, only the tip of a spiky auburn hair tuft flickers once at the very bottom edge of the slit. Lighting: dark interior, very bright daylight through the slit with slight bloom. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 5.3 · 0:36.4–0:38.2 · 1.8 с

| Параметр | Значение |
|---|---|
| Размер плана | Средний (MS) — гэг с тюком сена |
| Угол камеры | На уровне глаз, сбоку |
| Движение камеры | Статика (пауза перед шуткой), затем быстрый whip-pan |
| Положение персонажей | Рыцарь слева, справа квадратный тюк сена с пучком соломы сверху; Тимка на заднем плане за спиной рыцаря |
| Действие | Рыцарь уверенно атакует тюк сена, приняв его за мальчика, и рубит его пополам; солома взлетает. Тимка за его спиной прикрывает рот ладонью |
| Мимика | Тимка: давит смех |
| Освещение | Солома светится в контровом свете |
| Звук | Пауза 0,5 с → «ШУХ» по сену, «пуф», смех толпы |
| Реплика | Вообще ничего. |
| Субтитры | ВООБЩЕ НИЧЕГО |

```
Eye-level side medium shot. Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend stands on the left, facing a square hay bale with a messy tuft of straw on top that sits on the right side of the arena. After a short pause he confidently charges it, thinking it is the boy, and slices it in half with his enormous sword; golden straw explodes into the air. In the background behind the knight's back stands Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip, covering his mouth with his hand, trying not to laugh. Camera: static for one second, then a quick whip-pan following the swing. Lighting: warm golden backlight making the flying straw glow. Background: a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

### Сцена 6. Хитрый план

Цель: зритель видит план раньше, чем он сработает: плащ → телега.

#### План 6.1 · 0:38.2–0:40.3 · 2.1 с

| Параметр | Значение |
|---|---|
| Размер плана | Деталь (INSERT) плаща → телега |
| Угол камеры | Низко над песком |
| Движение камеры | Slide вдоль волочащегося плаща + rack focus на телегу с сеном |
| Положение персонажей | На переднем плане длинный красный плащ лежит на песке; в глубине — телега с сеном; Тимка у края кадра |
| Действие | Взгляд Тимки скользит по плащу; камера ведёт по плащу и переводит фокус на телегу. Тимка хитро улыбается |
| Мимика | Тимка: прищур одного глаза, полуулыбка |
| Освещение | Тёплый боковой свет подчёркивает фактуру шерсти |
| Звук | Хитрая тема: фагот на цыпочках |
| Реплика | А ещё у него был очень длинный плащ. |
| Субтитры | А ЕЩЁ У НЕГО БЫЛ ОЧЕНЬ ДЛИННЫЙ ПЛАЩ |

```
Low insert shot just above the sand. In the foreground the long heavy crimson wool cape of Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend drags on the sand in thick folds, the wool texture clearly visible. The camera slides along the cape and then racks focus to a wooden two-wheeled hay cart piled high with golden hay standing by the arena fence in the background. At the right edge of the frame Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip looks from the cape to the cart, squints one eye and gives a sly half smile. Camera: slow lateral slide plus rack focus. Lighting: warm low side light emphasizing the cape texture. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 6.2 · 0:40.3–0:43.2 · 2.9 с

| Параметр | Значение |
|---|---|
| Размер плана | Средний (MS) со спины рыцаря |
| Угол камеры | Сзади-сбоку, на уровне пояса рыцаря |
| Движение камеры | Камера следует за Тимкой, полукруг |
| Положение персонажей | Тимка за спиной рыцаря; рыцарь спиной к нам |
| Действие | Тимка звонко стучит деревянным мечом по спинной пластине «дзынь!» и отбегает в сторону; рыцарь тяжело разворачивается всем корпусом — плащ начинает закручиваться |
| Мимика | Тимка: озорной. Рыцарь: вертит корпусом |
| Освещение | Тёплый контровой свет |
| Звук | «Дзынь!», «Я здесь!», лязг разворота |
| Реплика | Тимка: «Я здесь!» — Рассказчик: Тимка побежал по кругу. |
| Субтитры | Я ЗДЕСЬ! ТИМКА ПОБЕЖАЛ ПО КРУГУ |

```
Medium shot from behind and slightly to the side of Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend, waist height. Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip sneaks up behind the knight's back, taps the back plate of the armor with his wooden sword, then darts away to the side, running. The knight slowly and heavily turns his whole body to follow the sound, and his long crimson cape begins to twist around his legs. Camera: follows the boy in a half-circle around the knight. Lighting: warm golden backlight. Background: a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

### Сцена 7. Рыцарь комично падает в телегу с сеном

Цель: кульминация. Понятная механика (рулет), пауза «Тык», замедленное падение.

#### План 7.1 · 0:43.2–0:45.6 · 2.4 с

| Параметр | Значение |
|---|---|
| Размер плана | Сверху (overhead / top-down) |
| Угол камеры | Строго сверху, 15 м |
| Движение камеры | Вращение камеры вместе с бегом + медленный спуск |
| Положение персонажей | Рыцарь в центре круга, Тимка бегает вокруг по кругу, оставляя след на песке |
| Действие | Тимка нарезает круги; рыцарь крутится за ним, и красный плащ наматывается на него спиралью |
| Мимика | — |
| Освещение | Длинные тени-стрелки на песке |
| Звук | Галоп ускоряется, топот, звон доспехов на каждом повороте |
| Реплика | Круг. Ещё круг. |
| Субтитры | КРУГ. ЕЩЁ КРУГ |

```
Top-down overhead drone shot looking straight down at the ochre sand of the arena. In the center Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend turns around and around trying to follow Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip, who runs fast in a circle around him leaving a ring of footprints in the sand. With each turn the knight's long crimson cape wraps tighter around his body in a spiral. Camera: straight down from 15 meters, slowly rotating with the running boy and slowly descending. Lighting: low golden sun casting long stretched shadows of both characters across the sand. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 7.2 · 0:45.6–0:47.4 · 1.8 с

| Параметр | Значение |
|---|---|
| Размер плана | Средний (MS) — «рулет» |
| Угол камеры | На уровне глаз |
| Движение камеры | Статика |
| Положение персонажей | Рыцарь в центре, туго обмотан плащом до шлема, руки прижаты; меч и щит упали рядом |
| Действие | Рыцарь, замотанный в красный плащ как рулет, подпрыгивает на месте и качается, пытаясь освободиться; плюмаж болтается |
| Мимика | Рыцарь: беспомощно раскачивается |
| Освещение | Ровный тёплый свет, всё читается |
| Звук | «Пружинка» на каждом подпрыгивании, приглушённое «мм-мм» из шлема |
| Реплика | И непобедимый рыцарь стал рулетом. |
| Субтитры | И НЕПОБЕДИМЫЙ РЫЦАРЬ СТАЛ РУЛЕТОМ |

```
Eye-level static medium shot. Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend is now wrapped tightly from his boots up to his helmet in his own crimson wool cape like a rolled-up carpet, his arms pinned to his body; his enormous sword and crimson shield lie on the sand. He hops in place and wobbles from side to side trying to free himself, his red plume flopping. Behind him the wooden hay cart piled with golden hay stands by the fence. Lighting: warm even golden light. Background: a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 7.3 · 0:47.4–0:48.6 · 1.2 с

| Параметр | Значение |
|---|---|
| Размер плана | Крупный (CU) — «Тык» |
| Угол камеры | Сбоку, на уровне живота рыцаря |
| Движение камеры | Статика, полная пауза |
| Положение персонажей | Кончик деревянного меча у живота рыцаря-рулета; Тимка — справа, на цыпочках |
| Действие | Пауза. Тимка одним пальчиком-мечом легонько тыкает рыцаря в живот. Пауза |
| Мимика | Тимка: невинное лицо, приподнятые брови |
| Освещение | Тёплый свет |
| Звук | **Полный стоп музыки**, крошечное «тык» |
| Реплика | Тык. |
| Субтитры | ТЫК |

```
Side close-up at the height of the knight's belly. Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip stands on tiptoe on the right and, with an innocent face and raised eyebrows, gives the belly of the cape-wrapped Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend one tiny gentle poke with the tip of his wooden toy sword. Everything freezes for a moment. Camera: static. Lighting: warm golden light. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 7.4 · 0:48.6–0:50.6 · 2.0 с

| Параметр | Значение |
|---|---|
| Размер плана | Общий (WS), замедление |
| Угол камеры | Низкий, сбоку |
| Движение камеры | Slow motion 50% + tilt вслед за падением |
| Положение персонажей | Рыцарь-рулет перед телегой с сеном |
| Действие | Рыцарь медленно, как подрубленное дерево, валится назад прямо в телегу с сеном; сено взрывается фонтаном, из телеги вылетает возмущённая курица; торчат только сапоги и плюмаж |
| Мимика | Рыцарь: не видно; курица — возмущена |
| Освещение | Сено и пыль светятся в контровом свете |
| Звук | Скрип «как дерево», слайд-вистл вниз, «БУХ-ПУФ», кудахтанье |
| Реплика | — |
| Субтитры | — |

```
Low side-angle wide shot in slow motion. Sir Grombald, a huge knight 2.4 times taller than the boy: massive barrel-chested body in polished mirror-like silver plate armor with oversized rounded pauldrons, brass rivets and thin gold trim, a big round dome helmet with a visor that has one very narrow horizontal eye slit, dark inside with only two tiny glints of eyes, a tall bright red feather plume on top of the helmet, a long heavy crimson wool cape that drags half a meter on the ground behind him, a large heater shield painted deep crimson with one plain silver chevron, an enormous steel longsword with a brass pommel, heavy slow movements, turns his whole body because his armored neck cannot bend, still tightly wrapped in his crimson cape, slowly tips backward stiff as a falling tree and crashes back-first into a wooden two-wheeled hay cart piled with golden hay. The hay bursts up like a fountain, a startled brown hen flaps out of the cart, and when the hay settles only the knight's steel boots and the red plume stick out of the hay. Camera: 50 percent slow motion, tilt following the fall. Lighting: golden backlight making the flying hay and dust glow. Background: a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 7.5 · 0:50.6–0:52.3 · 1.7 с

| Параметр | Значение |
|---|---|
| Размер плана | Общий (WS) трибун |
| Угол камеры | На уровне трибун |
| Движение камеры | Статика → лёгкий push-in |
| Положение персонажей | Трибуны во весь кадр |
| Действие | Секунда мёртвой тишины, у всех открыты рты — затем трибуны взрываются: шапки летят вверх, люди обнимаются |
| Мимика | Толпа: шок → восторг |
| Освещение | Тёплый свет, летящие шапки в контровом |
| Звук | Тишина → овация, свист, фанфара |
| Реплика | Сто первый турнир. Первое поражение. |
| Субтитры | СТО ПЕРВЫЙ ТУРНИР. ПЕРВОЕ ПОРАЖЕНИЕ |

```
Wide shot of the packed wooden stands of a medieval tournament arena full of cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, no red clothing. For one second everyone is frozen with open mouths in shocked silence, then the whole crowd erupts in joy: hats and caps fly into the air, people jump, hug and cheer, colorful banners with sun and oak-leaf emblems wave. Camera: static, then slight push-in. Lighting: warm golden sunlight, flying hats backlit. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

### Сцена 8. Финал с огромным шлемом

Цель: тёплое примирение → музыкальная пауза → неожиданный визуальный финал, рифмующийся с ударом о балку из сцены 2.

#### План 8.1 · 0:52.3–0:55.2 · 2.9 с

| Параметр | Значение |
|---|---|
| Размер плана | Средний (MS) двухплановый |
| Угол камеры | Чуть снизу на рыцаря, на уровне глаз Тимки |
| Движение камеры | Медленный dolly-in |
| Положение персонажей | Рыцарь сидит в телеге в сене; Тимка стоит перед телегой |
| Действие | Рыцарь снимает шлем — под ним добродушное усатое лицо с соломой в усах; щурится, находит Тимку и с уважением протягивает ему шлем двумя руками |
| Мимика | Рыцарь: щурится, тёплая улыбка. Тимка: удивлён, потом гордо улыбается |
| Освещение | Тёплый закатный свет, сено светится |
| Звук | Тёплая тема на лютне, шорох сена |
| Реплика | Рыцарь: «Честная победа, малыш. Держи.» |
| Субтитры | ЧЕСТНАЯ ПОБЕДА, МАЛЫШ. ДЕРЖИ |

```
Medium two-shot. Sir Grombald without his helmet: a huge knight in polished silver plate armor and a long crimson cape, a round kind face with rosy cheeks, a huge ginger-grey walrus mustache, a bald head with tufts of ginger hair above the ears, small near-sighted eyes that constantly squint sits in a wooden hay cart full of golden hay with straw stuck in his mustache. He takes off his round silver helmet with the red plume, squints near-sightedly, finds the boy and respectfully holds the helmet out with both hands. In front of the cart stands Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip, first surprised, then smiling proudly as he reaches for the helmet. Camera: slow dolly-in. Lighting: warm golden sunset light, glowing hay. Background: a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 8.2 · 0:55.2–0:57.3 · 2.1 с

| Параметр | Значение |
|---|---|
| Размер плана | Средний (MS) Тимки, нижний ракурс «нового рыцаря» |
| Угол камеры | Снизу, торжественно |
| Движение камеры | Медленный crane-up |
| Положение персонажей | Тимка в центре, поднимает шлем над головой |
| Действие | Тимка торжественно надевает огромный шлем — тот проваливается до самых плеч, закрывает глаза и нос; торчат только шарф, руки и красный плюмаж. Тимка гордо выпрямляется |
| Мимика | Лица не видно; поза — гордая |
| Освещение | Контровое солнце, шлем сияет |
| Звук | **Музыкальная пауза — тишина**, скрип и гулкий «бум» шлема |
| Реплика | — |
| Субтитры | — |

```
Low-angle heroic medium shot of Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip, holding a huge round polished silver knight helmet with a tall red feather plume above his head with both hands. With great ceremony he puts it on — the helmet is far too big and slides down all the way to his shoulders, covering his whole head; only his red scarf, his arms and the red plume on top stick out. He straightens up proudly. Camera: slow crane-up. Lighting: bright golden backlight, the helmet shining. Background: blurred stands and banners of a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 8.3 · 0:57.3–0:58.6 · 1.3 с

| Параметр | Значение |
|---|---|
| Размер плана | POV изнутри шлема Тимки |
| Угол камеры | Из глаз Тимки |
| Движение камеры | Лёгкое покачивание |
| Положение персонажей | Почти полная темнота; щель забрала оказалась над головой — в ней виден только кусочек неба |
| Действие | Темнота; щель смотрит в небо, мимо пролетает голубь |
| Мимика | — |
| Освещение | Темно, в щели голубое небо |
| Звук | Гулкое дыхание, эхо |
| Реплика | Тимка: «Ой… А где все?» |
| Субтитры | ОЙ… А ГДЕ ВСЕ? |

```
First-person point of view from inside a helmet that is far too big. The frame is almost completely dark, only the inner metal surface faintly visible; the narrow horizontal eye slit is high above, showing only a thin strip of bright blue sky with one white pigeon flying across. The view sways gently as if the wearer is taking careful steps. Lighting: dark interior, bright sky through the slit. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 8.4 · 0:58.6–1:00.6 · 2.0 с

| Параметр | Значение |
|---|---|
| Размер плана | Общий (WS) — удар о бочку |
| Угол камеры | На уровне глаз, сбоку |
| Движение камеры | Статика (как в 2.4 — рифма) |
| Положение персонажей | Тимка в шлеме идёт слева направо; справа стоят дубовые бочки |
| Действие | Тимка уверенно шагает вперёд и с размаху врезается шлемом в бочку — «БОНГ»; шлем звенит и дрожит, Тимка садится на песок; плюмаж складывается и выпрямляется — точь-в-точь как у рыцаря в сцене 2 |
| Мимика | Лица не видно; поза — ошеломлённая |
| Освещение | Тёплый ровный свет |
| Звук | Громкий «БОНГ» с долгим звоном, бочка гулко качается |
| Реплика | — |
| Субтитры | — |

```
Eye-level static side wide shot, mirroring the earlier gate gag. Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip, wearing a huge silver knight helmet with a red plume that covers his whole head down to the shoulders, marches confidently from left to right and walks straight into a big oak barrel with iron hoops. The helmet hits the barrel with full force, the barrel wobbles, the plume folds flat and springs back up, the helmet visibly vibrates, and the boy plops down sitting on the sand. Lighting: warm even golden light. Background: a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```

#### План 8.5 · 1:00.6–1:03.0 · 2.4 с

| Параметр | Значение |
|---|---|
| Размер плана | Общий → сверхобщий, финальный кран |
| Угол камеры | От уровня глаз → высоко над ареной |
| Движение камеры | Crane-up и отлёт назад над ареной к замку |
| Положение персонажей | Тимка в шлеме сидит у бочки, рядом из телеги машет рыцарь; толпа смеётся |
| Действие | Тимка сидит у бочки в огромном шлеме и машет рукой не в ту сторону; рыцарь в телеге хохочет; камера взлетает над ареной, замок в закатных лучах |
| Мимика | Рыцарь: смеётся по-доброму |
| Освещение | Закат, объёмные лучи, тёплое сияние |
| Звук | Финальный «та-дам» оркестра, смех и аплодисменты толпы |
| Реплика | Шлем, конечно, был на вырост. |
| Субтитры | ШЛЕМ, КОНЕЧНО, БЫЛ НА ВЫРОСТ |

```
Final shot. Timka, a small 9-year-old squire boy: big round head about one third of his body height, large expressive hazel-brown eyes with bright catchlights, thick mobile eyebrows, small button nose with light freckles, short messy chestnut-auburn hair with three or four spiky tufts on top, thin but solid arms and legs, hands with four fingers and a thumb, a red knitted scarf wrapped twice around his neck with two short tails hanging on his left side, a knee-length beige-brown linen tunic with visible weave, a brown leather belt with a round brass buckle, dark brown trousers, soft brown leather ankle boots, holding a light pine wooden toy sword with a nailed crossguard and rope-wrapped grip, wearing a huge silver helmet with a red plume that covers his head down to his shoulders, sits on the sand next to an oak barrel and waves his hand in the wrong direction. Nearby Sir Grombald without his helmet: a huge knight in polished silver plate armor and a long crimson cape, a round kind face with rosy cheeks, a huge ginger-grey walrus mustache, a bald head with tufts of ginger hair above the ears, small near-sighted eyes that constantly squint sits in the hay cart and laughs kindly. The crowd on the stands laughs and applauds. Camera: starts at eye level, then cranes up and flies backward high over the arena revealing the whole tournament and the stone castle in the warm sunset. Lighting: golden sunset, volumetric god rays, warm glow. Environment: a sunny medieval tournament arena with packed warm ochre sand, a low wooden fence around it, tall wooden plank stands full of cheerful cartoon townsfolk with big round heads in muted ochre, olive green and blue clothes, colorful pennants and long banners in red, yellow and blue decorated only with simple sun and oak-leaf emblems, a large warm-grey stone castle with round towers and conical slate roofs in the background, a wooden two-wheeled hay cart piled with golden hay and oak barrels with iron hoops beside the fence. premium stylized 3D animated feature film look, appealing hand-sculpted cartoon shapes, big round heads and large expressive eyes, soft matte skin with subtle subsurface scattering, detailed woven linen and stitched leather, physically based polished metal with crisp environment reflections, warm golden-hour sunlight with volumetric god rays through floating dust, soft ambient occlusion, cinematic shallow depth of field, rich warm color grade, smooth natural animation, stable consistent character design, vertical 9:16 composition, 1080x1920, 30 fps, no text anywhere in frame
```


---

## 6. Звук и музыка

### 6.1 Голос рассказчика
- Мужской, баритон, 35–50 лет, «сказочник с усмешкой»: тёплый, слегка торжественный в начале, иронический в шутках.
- Скорость чуть выше нормальной (×1,05–1,1), паузы перед «Вообще ничего», «Тык», «на вырост» — 0,4–0,6 с.
- Тимка: детский звонкий голос, уверенный. Рыцарь: густой бас с металлическим эхом (реверб «внутри шлема»: короткий, 30–50 мс, + лёгкий фланжер).

### 6.2 Музыка
Приключенческий средневековый мультфильм: лютня, деревянная флейта / рекордер, скрипка-фидель, рамочный барабан, тамбурин, медная фанфара; в комедийных местах — фагот и пиццикато.

| Время | Музыкальный блок |
|---|---|
| 0:00–0:05 | Один удар литавр + фанфарный «аккорд-вопрос» на хуке |
| 0:05–0:15 | Торжественный марш рыцаря (медь, барабаны, 100 bpm); на поклоне лошади — «фальшивая» нота фагота; на ударе о балку — стоп-тайм |
| 0:15–0:23 | Марш обрывается; одинокая флейта на выходе Тимки; на смехе толпы — пиццикато «хо-хо» |
| 0:23–0:31 | Боевая тема: рамочный барабан, скрипка, 132 bpm, акценты на взмахах |
| 0:31–0:38 | Музыка сжимается до тихого тремоло струнных — «наблюдение»; на «Вообще ничего» — пауза |
| 0:38–0:43 | Хитрая тема: пиццикато + фагот на цыпочках |
| 0:43–0:48 | Галоп с ускорением, кружится вместе с камерой; на «Тык» — **полный стоп** |
| 0:48–0:52 | Падение: глиссандо тромбона вниз → удар → фанфара толпы |
| 0:52–0:55 | Тёплая версия главной темы (лютня), торжественно |
| **0:55–0:58.6** | **Музыкальная пауза** — тишина, только скрип шлема и дыхание внутри |
| 0:58.6–1:03 | После «БОНГ» — весёлый финальный «та-дам» всем оркестром, хвост 1,5 с |

### 6.3 Звуковые эффекты
| Категория | Звуки |
|---|---|
| Доспехи | Тяжёлые шаги «кланк-кланк», скрип сочленений, звон пластин при повороте, гулкий «бонг» шлема о балку, эхо смеха в шлеме |
| Мечи | Свист огромного клинка (низкий «вууух»), удар в деревянный столб «тук-хрясь», в песок «шух», деревянный меч о сталь — тонкое «тинь» |
| Толпа | Фоновый гул, общий взрыв смеха, отдельные смешки (пекарь «хо-хо», ребёнок хихикает), «ооох» на падении, тишина, затем овация, свист, летящие шапки |
| Комедия | Слайд-вистл при падении, «пружина» при подпрыгивании рулета, скрип «как дерево» (тимбер) перед падением, «пуф» сена, кудахтанье курицы из телеги, «бонг» шлема о бочку с долгим звоном |
| Атмосфера | Хлопанье флагов на ветру, далёкие птицы, ржание лошади |

### 6.4 Микс
Голос −14 LUFS итог, музыка уходит под голос сайдчейном (−8…−10 дБ), шумы толпы — фоном на −20 дБ, удары и гэги — громко и сухо.

---

## 7. Единый negative prompt

```
text, letters, words, numbers, subtitles, captions, logo, watermark, signature, brand, UI, frame border, crosses on flags, eagles, swastika, political or religious symbols, realistic human, photorealistic skin, uncanny valley, plastic toy look, glossy vinyl skin, waxy skin, doll eyes, dead eyes, low-poly, cheap CGI, 2D flat, anime, sketch, deformed face, asymmetric eyes, face changing between frames, inconsistent character, extra fingers, missing fingers, six fingers, fused fingers, extra limbs, broken limbs, rubber bending arms, long neck, distorted proportions, metal sword in the boy's hand, blue scarf, missing scarf, missing plume, wide visor opening, visible knight face inside helmet, short cape, blood, gore, wounds, injury, violence against people, horror, dark night, gloomy lighting, overexposed, blown highlights, harsh flat lighting, motion jitter, flicker, morphing, warping, melting objects, camera shake, blurry, low resolution, noise, chromatic aberration, duplicated characters, crowd with red clothing, modern objects
```

---

## 8. Технический пайплайн и монтаж

### 8.1 Порядок производства
1. **Character sheets** (раздел 3) → выбрать по 1 лучшему варианту Тимки, рыцаря, рыцаря без шлема, шлема и арены. Только эти картинки дальше служат референсами.
2. **Стартовые кадры.** Для каждого плана сначала сгенерировать неподвижный кадр 1080×1920 по промпту (image model + референсы персонажей), проверить лица и пропорции.
3. **Image-to-video.** Анимировать стартовый кадр промптом плана. Клип 5 с, брать лучший дубль. Сложные действия уже разбиты на короткие планы — не объединяйте их.
4. **Проверка консистентности** (раздел 9) — каждый клип рядом с character sheet.
5. **Монтаж** в 30 fps, 1080×1920. Субтитры, все надписи — только на монтаже.
6. **Звук** по разделу 6, финальная громкость −14 LUFS.

### 8.2 Настройки генераторов
| | Kling (2.x) | Veo (3.x) |
|---|---|---|
| Формат | 9:16, 1080p | 9:16, 1080p |
| Длительность | 5 с | 4–8 с |
| Референсы | Elements: Тимка, рыцарь, арена | Ingredients / стартовый кадр |
| Режим | Professional / High quality | Quality |
| Звук генератора | Отключить | Отключить (свой звук) |
| CFG / relevance | 0,6–0,7 | — |

### 8.3 Монтаж
- Склейки — по движению (взмах меча продолжается в следующем плане).
- Быстрые «whip»-переходы: 4.2→4.3, 7.1→7.2.
- Перед каждой шуткой — пауза 0,5–1 с (3.3, 5.3, 7.3, 8.3).
- Цвет: тёплый грейд, лёгкая виньетка, мелкое зерно; металл не пересвечивать.
- Субтитры: по одному слову, жирный округлый шрифт (Rubik 900 / Montserrat Black), белый с чёрной обводкой, на 0,65–0,7 высоты кадра — не перекрывать лица. Ключевые слова («НЕПОБЕДИМОГО», «ТЫК», «НА ВЫРОСТ») — жёлтым `#F2B632`.
- Безопасная зона TikTok: текст между 260 и 1650 px по вертикали.

### 8.4 Если вставляется баннер RubUP
По прежним правилам: ролик 63 с (короче 1:10) → **один баннер в середине**. Место — **0:31.0**, на стыке сцен 4 и 5, после «А деревянный меч рыцарь даже не заметил» и перед «Но Тимка заметил другое». Ролик встаёт на стоп-кадр, баннер идёт целиком со звуком, затем история продолжается — фраза «Но Тимка заметил другое» работает как крючок после паузы.

---

## 9. Чек-лист качества

**Персонажи (проверять каждый клип):**
- [ ] Шарф Тимки красный, два хвоста **слева**; вихры на месте; пряжка круглая латунная
- [ ] Меч деревянный, светлый, с верёвкой на рукояти (не превратился в металлический)
- [ ] Рыцарь в 2,4 раза выше Тимки; щель забрала одна и узкая; плюмаж красный
- [ ] Плащ рыцаря длинный и волочится по земле
- [ ] Щит: красный + серебряный шеврон, без букв
- [ ] У рук 4 пальца + большой, без лишних пальцев

**Кадр:**
- [ ] Нет текста, логотипов, водяных знаков, случайных букв на флагах
- [ ] Нет крестов, орлов и иных символов на знамёнах — только солнце, дубовый лист, полосы
- [ ] Нет крови, ран, реального насилия
- [ ] Металл отражает окружение, кожа матовая
- [ ] Лица и важное действие — внутри центральных 80% кадра (интерфейс TikTok)

**Монтаж и звук:**
- [ ] Хук и «деревянным мечом» укладываются в первые 3 с
- [ ] Перед каждой шуткой есть пауза
- [ ] Музыкальная тишина 0:55–0:58.6 сохранена
- [ ] Итог 55–65 с, 1080×1920, 30 fps, −14 LUFS
