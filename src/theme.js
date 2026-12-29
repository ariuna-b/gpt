export const C = {
  ink: '#20352E',
  muted: '#5D7066',
  faint: '#68796F',
  forest: '#173D32',
  forestLight: '#285847',
  sage: '#9DB29A',
  mint: '#E7EEE4',
  cream: '#F5F2EA',
  paper: '#FFFDF8',
  line: '#E8E5DC',
  camel: '#C89561',
  camelLight: '#F1E6D8',
  rust: '#BD7253',
  rustLight: '#F6E8E1',
  blue: '#7795A0',
  blueLight: '#E8EFF0',
  lilac: '#8B7FA1',
  lilacLight: '#EFECF4',
  white: '#FFFFFF',
  danger: '#AE5148',
  shadow: '#182E2614',
};

export const TASKS = [
  'LayoutChanged',
  'WaterPlants',
  'CleanFloor',
  'Dusting',
  'Labels',
  'LabelStickers',
  'ReceiveGoods',
  'SendGoods',
  'PrepareGoods',
  'OpenStock',
  'TidyStorage',
  'DressMannequin',
  'RearrangeShop',
];

// Keep the company’s existing Firestore values independent of the display language.
const labels = {
  LayoutChanged: 'Байршил өөрчилсөн',
  Shift: 'Ажилласан цаг',
  WaterPlants: 'Цэцэг услах',
  CleanFloor: 'Шал цэвэрлэх',
  Dusting: 'Тоос арчих',
  Labels: 'Шошго зүүх',
  LabelStickers: 'Шошгон дээр наалт наах',
  ReceiveGoods: 'Бараа хүлээн авах',
  SendGoods: 'Бараа илгээх',
  PrepareGoods: 'Бараа бэлтгэх',
  OpenStock: 'Хүлээн авсан бараа дэлгэх',
  TidyStorage: 'Агуулах эмхлэх',
  DressMannequin: 'Манекен хувцаслах',
  RearrangeShop: 'Тавилга, барааны байрлал өөрчлөх',
  Production: 'Үйлдвэрлэл',
  Operations: 'Үйл ажиллагаа',
  employee: 'Ажилтан',
  owner: 'Захирал',
  manager: 'Менежер',
};

export function areaLabel(value) {
  return labels[value] || labels[value?.toLowerCase()] || value || 'Ажилтан';
}

export const TASK_COLORS = {
  WaterPlants: C.sage, CleanFloor: C.blue, Dusting: C.camel,
  Labels: C.lilac, LabelStickers: C.rust, ReceiveGoods: C.forestLight,
  SendGoods: C.blue, PrepareGoods: C.camel, OpenStock: C.sage,
  TidyStorage: C.lilac, DressMannequin: C.rust, RearrangeShop: C.forestLight,
};

export function startOfDay(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function startOfWeek(date = new Date()) {
  const d = startOfDay(date);
  const mondayOffset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - mondayOffset);
  return d;
}

export function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function dateKey(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const weekDays = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба'];
const shortDays = ['Ня', 'Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя'];
const two = n => String(n).padStart(2, '0');

export function formatDate(value, style = 'full') {
  const date = new Date(value);
  const day = weekDays[date.getDay()];
  if (style === 'time') return `${two(date.getHours())}:${two(date.getMinutes())}`;
  if (style === 'short') return shortDays[date.getDay()];
  if (style === 'weekday') return day;
  if (style === 'row') return `${day}, ${date.getMonth() + 1}-р сарын ${date.getDate()}`;
  return `${day} гараг, ${date.getMonth() + 1}-р сарын ${date.getDate()}`;
}

export function formatHours(value, withUnit = true) {
  if (value > 0 && value < 1 / 60) return Math.max(1, Math.floor(value * 3600)) + ' сек';
  const total = Math.round(Math.max(0, value) * 60);
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  if (!withUnit) return `${hours}:${two(minutes)}`;
  if (!minutes) return `${hours} цаг`;
  if (!hours) return `${minutes} мин`;
  return `${hours} ц ${minutes} мин`;
}

export function formatTimer(startedAt, now = Date.now()) {
  if (!startedAt) return '00:00:00';
  const startMs = typeof startedAt === 'number' ? startedAt : new Date(startedAt).getTime();
  const total = Math.max(0, Math.floor((now - startMs) / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

export function weekLabel(weekStart) {
  const end = addDays(weekStart, 6);
  if (weekStart.getMonth() === end.getMonth()) {
    return `${weekStart.getMonth() + 1}-р сарын ${weekStart.getDate()}–${end.getDate()}`;
  }
  return `${two(weekStart.getMonth() + 1)}.${two(weekStart.getDate())} – ${two(end.getMonth() + 1)}.${two(end.getDate())}`;
}
