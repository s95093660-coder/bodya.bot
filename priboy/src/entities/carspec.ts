// Автопарк Прибойска. Марки вымышлены, все пропорции заданы числами.
export type CarClass = 'moto' | 'hatch' | 'sedan' | 'suv' | 'sport' | 'hyper' | 'van' | 'bus' | 'truck' | 'buggy';
export interface CarSpec {
  id: string; name: string; cls: CarClass; about: string;
  L: number; W: number; H: number;
  /** колёсная база и передний свес */
  wb: number; fo: number; R: number; tw: number; gc: number;
  /** линия капота: у носа и у стекла; подоконная линия; багажник */
  nose: number; hood: number; belt: number; deck: number;
  /** точки остекления вдоль кузова от переднего бампера, доли длины: низ лобового, верх лобового, конец крыши, низ заднего */
  g: [number, number, number, number];
  roofK: number; round: number; flare: number;
  lights: 'round' | 'rect' | 'slim' | 'strip'; grille: 'chrome' | 'black' | 'wide' | 'none';
  doors: 2 | 4; rim: 0 | 1 | 2 | 3 | 4;
  /** ускорение м/с², максимальная скорость м/с, сцепление, торможение, масса т */
  acc: number; top: number; grip: number; brake: number; mass: number;
  price: number; tank: number; color: string;
}
const S = (o: CarSpec) => o;

export const CARS: CarSpec[] = [
  S({ id: 'strizh', name: '«Стриж» 125', cls: 'moto', about: 'Мопед курьеров. Юркий, почти не ест бензин.', L: 1.9, W: 0.72, H: 1.15, wb: 1.3, fo: 0.3, R: 0.27, tw: 0.11, gc: 0.16, nose: 0.8, hood: 0.9, belt: 0.8, deck: 0.8, g: [0, 0, 0, 0], roofK: 0.7, round: 1, flare: 0, lights: 'round', grille: 'none', doors: 2, rim: 0, acc: 4.6, top: 23, grip: 1.05, brake: 9, mass: 0.2, price: 38000, tank: 6, color: '#25c2b7' }),
  S({ id: 'nerpa', name: '«Нерпа»', cls: 'hatch', about: 'Маленькая, круглая, заводится с третьего раза. Зато своя.', L: 3.35, W: 1.48, H: 1.42, wb: 2.18, fo: 0.6, R: 0.275, tw: 0.17, gc: 0.17, nose: 0.62, hood: 0.8, belt: 0.86, deck: 0.8, g: [0.27, 0.4, 0.8, 0.96], roofK: 0.8, round: 0.9, flare: 0.02, lights: 'round', grille: 'black', doors: 2, rim: 0, acc: 3.6, top: 32, grip: 0.92, brake: 7.5, mass: 0.75, price: 65000, tank: 30, color: '#8fc7c2' }),
  S({ id: 'volna', name: '«Волна-5»', cls: 'sedan', about: 'Дедовская классика: хром, угловатый кузов и честный железный бампер.', L: 4.12, W: 1.62, H: 1.44, wb: 2.42, fo: 0.68, R: 0.29, tw: 0.18, gc: 0.18, nose: 0.76, hood: 0.88, belt: 0.92, deck: 0.88, g: [0.31, 0.42, 0.7, 0.8], roofK: 0.82, round: 0.42, flare: 0, lights: 'round', grille: 'chrome', doors: 4, rim: 0, acc: 3.9, top: 38, grip: 0.92, brake: 7.6, mass: 1.02, price: 120000, tank: 40, color: '#d8c79a' }),
  S({ id: 'nord', name: '«Норд»', cls: 'sedan', about: 'Народный седан. Такси, полиция и половина города ездят на нём.', L: 4.38, W: 1.75, H: 1.48, wb: 2.6, fo: 0.82, R: 0.32, tw: 0.21, gc: 0.17, nose: 0.7, hood: 0.94, belt: 0.98, deck: 1.0, g: [0.27, 0.43, 0.72, 0.86], roofK: 0.74, round: 0.75, flare: 0.02, lights: 'rect', grille: 'black', doors: 4, rim: 1, acc: 4.7, top: 46, grip: 1.0, brake: 8.6, mass: 1.2, price: 340000, tank: 50, color: '#e9ebea' }),
  S({ id: 'krab', name: '«Краб»', cls: 'buggy', about: 'Багги для пляжа и гор: песок ему нипочём.', L: 3.5, W: 1.86, H: 1.62, wb: 2.35, fo: 0.52, R: 0.42, tw: 0.3, gc: 0.34, nose: 0.78, hood: 0.92, belt: 0.95, deck: 0.98, g: [0.36, 0.46, 0.72, 0.8], roofK: 0.8, round: 0.6, flare: 0.05, lights: 'round', grille: 'none', doors: 2, rim: 3, acc: 6.4, top: 42, grip: 1.12, brake: 8.8, mass: 0.85, price: 520000, tank: 45, color: '#ff7a2e' }),
  S({ id: 'val', name: '«Вал»', cls: 'suv', about: 'Высокий внедорожник. На серпантине чувствует себя как дома.', L: 4.72, W: 1.94, H: 1.8, wb: 2.78, fo: 0.86, R: 0.4, tw: 0.27, gc: 0.25, nose: 0.98, hood: 1.16, belt: 1.2, deck: 1.16, g: [0.27, 0.4, 0.86, 0.985], roofK: 0.8, round: 0.6, flare: 0.045, lights: 'rect', grille: 'wide', doors: 4, rim: 2, acc: 5.4, top: 50, grip: 1.05, brake: 8.8, mass: 2.0, price: 1450000, tank: 80, color: '#24313a' }),
  S({ id: 'baklan', name: '«Баклан» S', cls: 'sedan', about: 'Представительский седан: тихо, мягко, дорого.', L: 5.02, W: 1.9, H: 1.46, wb: 3.0, fo: 0.88, R: 0.355, tw: 0.25, gc: 0.15, nose: 0.74, hood: 0.96, belt: 1.0, deck: 1.02, g: [0.29, 0.45, 0.73, 0.89], roofK: 0.7, round: 0.8, flare: 0.03, lights: 'slim', grille: 'wide', doors: 4, rim: 4, acc: 6.4, top: 62, grip: 1.1, brake: 10, mass: 1.75, price: 2900000, tank: 75, color: '#14181c' }),
  S({ id: 'katran', name: '«Катран» GT', cls: 'sport', about: 'Акула на дороге. Задний привод, злой характер.', L: 4.5, W: 1.94, H: 1.27, wb: 2.66, fo: 0.92, R: 0.35, tw: 0.29, gc: 0.12, nose: 0.62, hood: 0.86, belt: 0.92, deck: 0.96, g: [0.35, 0.5, 0.7, 0.93], roofK: 0.68, round: 0.9, flare: 0.075, lights: 'slim', grille: 'wide', doors: 2, rim: 3, acc: 8.6, top: 74, grip: 1.22, brake: 11.5, mass: 1.35, price: 6200000, tank: 65, color: '#ff4a26' }),
  S({ id: 'kosatka', name: '«Косатка» X', cls: 'hyper', about: 'Электрический гиперкар. Сто километров в час — за один вдох.', L: 4.62, W: 2.04, H: 1.13, wb: 2.72, fo: 0.98, R: 0.36, tw: 0.33, gc: 0.1, nose: 0.52, hood: 0.8, belt: 0.86, deck: 0.93, g: [0.25, 0.45, 0.62, 0.95], roofK: 0.62, round: 1, flare: 0.09, lights: 'strip', grille: 'none', doors: 2, rim: 4, acc: 12.4, top: 92, grip: 1.38, brake: 13, mass: 1.45, price: 19500000, tank: 100, color: '#f4f6f6' }),
  S({ id: 'pelikan', name: '«Пеликан»', cls: 'van', about: 'Рабочий фургон. Возит посылки, рыбу и переезды.', L: 5.3, W: 2.02, H: 2.4, wb: 3.1, fo: 0.95, R: 0.35, tw: 0.22, gc: 0.2, nose: 1.02, hood: 1.24, belt: 1.32, deck: 2.36, g: [0.17, 0.3, 0.99, 1.0], roofK: 0.9, round: 0.5, flare: 0, lights: 'rect', grille: 'black', doors: 2, rim: 0, acc: 3.6, top: 40, grip: 0.92, brake: 7.6, mass: 2.4, price: 780000, tank: 70, color: '#f3f3ee' }),
  S({ id: 'morzh', name: 'Автобус «Морж»', cls: 'bus', about: 'Городской автобус маршрута №17.', L: 9.6, W: 2.46, H: 2.95, wb: 5.2, fo: 2.0, R: 0.46, tw: 0.28, gc: 0.28, nose: 1.1, hood: 1.3, belt: 1.3, deck: 2.9, g: [0, 0, 0, 0], roofK: 0.95, round: 0.5, flare: 0, lights: 'rect', grille: 'black', doors: 2, rim: 0, acc: 2.5, top: 27, grip: 0.88, brake: 6.4, mass: 9, price: 0, tank: 200, color: '#ff6a45' }),
  S({ id: 'kit', name: 'Грузовик «Кит»', cls: 'truck', about: 'Дальнобойный трудяга с фургоном.', L: 8.6, W: 2.46, H: 3.3, wb: 5.0, fo: 1.35, R: 0.5, tw: 0.3, gc: 0.4, nose: 1.4, hood: 1.6, belt: 1.75, deck: 3.2, g: [0, 0, 0, 0], roofK: 0.95, round: 0.45, flare: 0, lights: 'rect', grille: 'wide', doors: 2, rim: 0, acc: 2.6, top: 30, grip: 0.88, brake: 6.4, mass: 11, price: 0, tank: 300, color: '#2f7fae' }),
];
export const SPEC: Record<string, CarSpec> = Object.fromEntries(CARS.map((c) => [c.id, c]));
/** Окраски служебных машин. */
export type Livery = 'none' | 'taxi' | 'police' | 'ambulance' | 'courier';
