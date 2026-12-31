# Откуда взяты исходники и на каких условиях

Весь город, машины, интерфейс, сюжет, музыка и звуки сделаны для «Прибоя» и ничьи игры не повторяют.
Готовые чужие исходники — только со свободной лицензией CC0 (общественное достояние): их можно
использовать в платной игре, менять и не указывать автора. Список ведём, чтобы это всегда можно было показать.

| Что | Откуда | Лицензия | Где лежит у нас |
|---|---|---|---|
| Фотофактуры: асфальт, плитка, бетон, штукатурка, кирпич, черепица, доски, трава, песок, камень, кора | [ambientCG](https://ambientcg.com) | CC0 1.0 | `src/assets/mat/` (собирает `art/materials/bake.py`) |
| Листья, хвоя, травинки — из них собраны ветки деревьев, пальмы, трава и цветы | [ambientCG](https://ambientcg.com) | CC0 1.0 | `src/assets/flora/` (собирает `art/flora/bake.py`) |
| Отделка внутри домов: обои, полы, плитка, ткань, ковёр, дерево, кожа | [ambientCG](https://ambientcg.com) | CC0 1.0 | `src/assets/heist/` (собирает `art/rooms/tiles.py`) |
| Базовые фигуры людей | [Blender Studio, Human Base Meshes](https://studio.blender.org) | CC0 1.0 | `src/assets/people/` (переделаны: лица, одежда, волосы) |
| Шрифты Unbounded и Golos Text | пакеты `@fontsource/*` | SIL OFL 1.1 | подключаются из npm |
| three.js, Vite, ws | npm | MIT | `package.json` |

## Фактуры ambientCG

Asphalt031, Asphalt026C, PavingStones111, PavingStones146, PavingStones070, PavingStones128, Concrete034,
Concrete036, Plaster001, PaintedPlaster015, Bricks101, Bricks085, Bricks075A, RoofingTiles012A,
RoofingTiles003, Planks012, WoodSiding009, Grass004, Ground037, Gravel022, Ground080, Ground103, Rock030,
Bark014, Bark012, CorrugatedSteel005, Tiles132A, Grass001.

Для отделки домов: Wallpaper001A, WoodFloor040, WoodFloor070, Wood026, Tiles107, Tiles074, Tiles101, Carpet016,
Fabric030, Fabric048, Marble012, Wicker010A, Leather037, а ещё Bricks101, Grass004, PavingStones128 и Planks012 из списка выше.

Для зелени: LeafSet002, LeafSet004, LeafSet010, LeafSet013, LeafSet014, LeafSet016, LeafSet018, LeafSet019,
LeafSet022, LeafSet024, LeafSet029, PineNeedles001, Foliage001, Foliage002, Foliage003, Foliage006, Foliage007.

Мебель, техника, картины, посуда и вся добыча нарисованы программами из папки `art/rooms`, машины — из `art/cars`.
