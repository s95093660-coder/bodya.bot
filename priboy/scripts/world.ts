// Готовит данные города для сервера: точки, ракушки, места ловли, длины трасс. Запуск: npm run world
import { writeFileSync } from 'node:fs';
import { serverWorld } from '../tests/world-data';
const file = new URL('../server/world.ts', import.meta.url);
writeFileSync(file, serverWorld()); console.log('server/world.ts обновлён');
