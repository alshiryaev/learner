export interface Task {
  id: string;
  name: string;
  /** Дневная цель в минутах */
  targetMinutes: number;
  color: string;
  /** День создания задачи, YYYY-MM-DD (влияет на статистику до/после) */
  createdAtDay: string;
}

export interface TimeEntry {
  id: string;
  taskId: string;
  minutes: number;
  /** День, за который записано время, YYYY-MM-DD */
  date: string;
  createdAt: number;
}

export type PeriodKind = '7' | '30' | 'all' | 'custom';

export const TASK_COLORS = [
  '#6366f1',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#a855f7',
  '#ec4899',
];

export interface DayStat {
  day: string;
  label: string;
  total: number;
  target: number;
  perTask: { task: Task; minutes: number }[];
}

/** Локальный календарный день в формате YYYY-MM-DD */
export function dayKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${dd}`;
}

export function todayKey(): string {
  return dayKey(new Date());
}

export function addDays(day: string, delta: number): string {
  const d = new Date(`${day}T00:00:00`);
  d.setDate(d.getDate() + delta);
  return dayKey(d);
}

export function formatLabel(day: string): string {
  const [, m, d] = day.split('-');
  return `${d}.${m}`;
}

export function formatMinutes(min: number): string {
  if (min < 60) return `${min} мин`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} ч ${m} мин` : `${h} ч`;
}

export function formatElapsed(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function pluralDays(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'день';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'дня';
  return 'дней';
}

export interface StreakInfo {
  /** Текущая серия: подряд идущие дни с выполненной целью (сегодня может быть ещё не закрыт) */
  current: number;
  /** Рекордная серия за всё время */
  best: number;
}

/**
 * Считает серии дней, где isMet(day) === true.
 * Текущая серия не ломается незакрытым сегодняшним днём:
 * если сегодня цель ещё не достигнута, серия считается от вчера.
 */
export function computeStreaks(
  isMet: (day: string) => boolean,
  fromDay: string,
  toDay: string,
): StreakInfo {
  let best = 0;
  let run = 0;
  let d = fromDay;
  while (d <= toDay) {
    if (isMet(d)) {
      run += 1;
      best = Math.max(best, run);
    } else {
      run = 0;
    }
    d = addDays(d, 1);
  }

  let current = 0;
  d = isMet(toDay) ? toDay : addDays(toDay, -1);
  while (d >= fromDay && isMet(d)) {
    current += 1;
    d = addDays(d, -1);
  }

  return { current, best };
}
