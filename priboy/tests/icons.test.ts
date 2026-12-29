import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ICONS } from '../src/ui/icons';

const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : p.endsWith('.ts') ? [p] : []; });
describe('иконки', () => {
  it('все имена, упомянутые в коде, нарисованы', () => {
    const bad = new Set<string>(), R = [/\bicon: '([\w-]+)'/g, /\bic\('([\w-]+)'/g, /\bicon\('([\w-]+)'/g, /toast\([^;]*?, '(?:good|bad|info)', '([\w-]+)'\)/g, /banner\([^;]*?, '([a-z]+)'\)/g];
    for (const f of [...files('src'), ...files('shared')]) { const s = readFileSync(f, 'utf8'); for (const r of R) for (const m of s.matchAll(r)) if (m[1] !== 'eye' && !(m[1] in ICONS)) bad.add(`${m[1]} — ${f}`); }
    expect([...bad]).toEqual([]);
  });
});
