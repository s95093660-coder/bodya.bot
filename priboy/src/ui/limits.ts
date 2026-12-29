// Ограничения скорости по видам дорог, км/ч: таблички на HUD и камеры берут их отсюда.
import type { REdge } from '../world/roads';
export const WORLD_LIMIT: Record<REdge['type'], number> = { highway: 110, avenue: 60, street: 60, lane: 40, port: 40, hill: 60 };
