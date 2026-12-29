// Автопарк горожан: какие машины встречаются, на каких улицах ездят и в какие цвета покрашены.
import { SPEC, type Livery } from '../entities/carspec';
import { randomPlate, type CarStyle } from '../entities/carvisual';
import { DEFAULT_LOOK, type Look } from '../../shared/wardrobe';
import type { REdge } from '../world/roads';

type R = () => number;
const one = <T>(l: readonly T[], r: R): T => l[(r() * l.length) | 0];
/** Обычные краски: белых и серых больше, чем ярких, как на настоящей улице. */
const CITY = ['#f1f3f2', '#f1f3f2', '#e9e4d6', '#b8bfc2', '#8b9399', '#5d666b', '#20262b', '#20262b', '#2f5f8f', '#33424c', '#a62f24', '#3f6b46', '#1f7f86', '#5a3a56', '#c98a3a', '#7f8a90'];
const OWN: Record<string, string[]> = {
  nerpa: ['#8fcab4', '#efe3c4', '#9cc3da', '#b8372c', '#e0ae3e', '#f1f3f2', '#c98f8a', '#5f7f8f'], volna: ['#d8c79a', '#8fb3a0', '#b7483a', '#e9e4d6', '#4b6f8f', '#2f3b33', '#c98a3a', '#6d2f2a'],
  iskra: ['#e2402c', '#1f86c4', '#f1f3f2', '#9aa1a5', '#20262b', '#e3b23c', '#4aa58f', '#6b4fa0'], laguna: ['#1fb3a6', '#f4efe2', '#d8452f', '#f2c14e', '#20262b', '#3f79b8'],
  katran: ['#ff4a26', '#ffb52e', '#1f5fa8', '#f1f3f2', '#20262b'], burevestnik: ['#20262b', '#a62f24', '#e08a1e', '#2a5d8a', '#f1f3f2', '#3f6b46'], kosatka: ['#f1f3f2', '#14a9b4', '#20262b', '#e2402c'],
  utes: ['#5f7f3a', '#e5dcc3', '#3d5a73', '#c98a3a', '#20262b', '#a62f24'], bars: ['#b03a2b', '#33424c', '#e9e4d6', '#3f6b46', '#20262b', '#8b9399'], pelikan: ['#f1f3f2', '#f1f3f2', '#2f7fb8', '#d8c79a', '#c9ced0', '#e0ae3e'],
  baklan: ['#20262b', '#20262b', '#f1f3f2', '#33424c', '#5d666b', '#4a2f2c', '#1f3f5f'], kit: ['#2f7fb8', '#a62f24', '#e9e4d6', '#3f6b46', '#e08a1e'], morzh: ['#25a79c', '#ef6a2a', '#3f79b8'], krab: ['#ff8a1e', '#4aa58f', '#e2402c', '#e3b23c'], shtorm: ['#1f4fd0', '#c4342a', '#20262b', '#3faa4a', '#f1f3f2'],
};
/** Модель, частота, окраска. */
const TYPES: [string, number, Livery][] = [['nerpa', 14, 'none'], ['volna', 14, 'none'], ['nord', 19, 'none'], ['nord', 9, 'taxi'], ['iskra', 16, 'none'], ['val', 8, 'none'], ['utes', 5, 'none'], ['bars', 5, 'none'], ['baklan', 6, 'none'], ['pelikan', 7, 'none'], ['laguna', 3, 'none'], ['burevestnik', 2.4, 'none'], ['katran', 2.2, 'none'], ['kosatka', 0.4, 'none'], ['krab', 0.7, 'none'], ['shtorm', 2.6, 'none'], ['morzh', 4, 'none'], ['kit', 5, 'none'], ['strizh', 5, 'courier'], ['nord', 2, 'police']];
const ROUTES = ['17 ПОРТ — ВОКЗАЛ', '5 ПОРТ — МАЯК', '12 ПЛЯЖ — РЫНОК', '3 ВЕТРОВАЯ'];
const fits = (id: string, e: REdge) => (id === 'kit' ? e.type === 'port' || e.type === 'highway' : id === 'morzh' ? e.type === 'avenue' || e.type === 'street' : id === 'strizh' ? e.type !== 'highway' : id === 'laguna' || id === 'baklan' || id === 'kosatka' ? e.type !== 'port' : true);

/** Какая машина уместна на этой улице. */
export function pickCar(e: REdge, r: R = Math.random): [string, Livery] {
  const ok = TYPES.filter((t) => fits(t[0], e)); let q = r() * ok.reduce((a, t) => a + t[1], 0); for (const t of ok) if ((q -= t[1]) <= 0) return [t[0], t[2]]; return ['nord', 'none'];
}
/** Вид чужой машины: краска, крыша, диски, изредка полосы или винил. */
export function citizen(id: string, lv: Livery = 'none', r: R = Math.random): CarStyle {
  const s = SPEC[id], look = { livery: lv, rim: s.rim, spoiler: id === 'katran' ? 1 : id === 'kosatka' ? 2 : 0 }, plate = randomPlate(r);
  if (lv === 'taxi') return { paint: '#ffc21f', plate, look }; if (lv === 'police') return { paint: '#f4f6f6', plate, look: { ...look, rim: 1 } }; if (lv === 'courier') return { paint: '#ffc44d', plate, look }; if (lv === 'ambulance') return { paint: '#f4f6f6', plate, look, wrap: 2, wrapCol: '#d2342a' }; if (lv === 'fire') return { paint: '#c4261c', plate, look, wrap: 2, wrapCol: '#f3f3ee' };
  const paint = one(OWN[id] ?? CITY, r), st: CarStyle = { paint, plate, look, finish: r() < 0.45 ? 1 : 0 };
  if (id === 'morzh') st.board = one(ROUTES, r); if ((id === 'nerpa' || id === 'utes') && r() < 0.4) st.paint2 = paint;
  if ((id === 'nord' || id === 'baklan' || id === 'val') && r() < 0.3) look.rim = one([1, 3, 4, 6], r); if (['katran', 'burevestnik', 'iskra', 'kosatka'].includes(id) && r() < 0.3) { st.wrap = one([1, 1, 2, 5], r); st.wrapCol = paint === '#20262b' ? '#e2402c' : one(['#20262b', '#f1f3f2'], r); }
  return st;
}
/** Модели для стоянок у тротуара. */
export const PARKED = ['nerpa', 'volna', 'nord', 'iskra', 'val', 'baklan', 'pelikan', 'nord', 'utes', 'bars', 'iskra', 'laguna', 'volna', 'burevestnik', 'nerpa', 'katran', 'shtorm'];
/** Образ мотоциклиста: у курьеров форма, у остальных своя одежда и шлем. */
export function rider(id: string, r: R = Math.random): Look {
  const base = { ...DEFAULT_LOOK, sex: r() < 0.4 ? 1 : 0, hat: 'helmet' } as Look; if (id === 'strizh') return { ...base, top: 'vest_stri', bottom: 'jeans_black' };
  return { ...base, top: one(['bomber_navy', 'bomber_olive', 'hoodie_black', 'leather'], r), bottom: one(['jeans_black', 'jeans_blue'], r), shoes: 'boots_black' };
}
