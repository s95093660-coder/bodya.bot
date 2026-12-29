import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { serverWorld } from './world-data';

it('координаты на сервере совпадают с картой (если нет — npm run world)', () => { expect(readFileSync(new URL('../server/world.ts', import.meta.url), 'utf8')).toBe(serverWorld()); }, 60000);
