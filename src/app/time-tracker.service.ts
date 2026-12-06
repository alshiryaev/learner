import { Injectable, computed, effect, signal } from '@angular/core';
import { TASK_COLORS, Task, TimeEntry, todayKey } from './models';

const TASKS_KEY = 'learner.tasks.v1';
const ENTRIES_KEY = 'learner.entries.v1';
const TIMER_KEY = 'learner.timer.v1';

interface TimerState {
  taskId: string;
  startedAt: number;
}

@Injectable({ providedIn: 'root' })
export class TimeTrackerService {
  readonly tasks = signal<Task[]>(this.load<Task[]>(TASKS_KEY, []));
  readonly entries = signal<TimeEntry[]>(this.load<TimeEntry[]>(ENTRIES_KEY, []));

  private readonly timerState = signal<TimerState | null>(
    this.load<TimerState | null>(TIMER_KEY, null),
  );

  /** Обновляется раз в секунду — двигает отображение таймера */
  readonly now = signal(Date.now());

  readonly activeTimer = computed(() => {
    const state = this.timerState();
    if (!state) return null;
    const task = this.tasks().find((t) => t.id === state.taskId);
    if (!task) return null;
    return {
      task,
      startedAt: state.startedAt,
      elapsedMs: Math.max(0, this.now() - state.startedAt),
    };
  });

  /** `${taskId}|${date}` -> суммарные минуты */
  private readonly minutesMap = computed(() => {
    const map = new Map<string, number>();
    for (const e of this.entries()) {
      const key = `${e.taskId}|${e.date}`;
      map.set(key, (map.get(key) ?? 0) + e.minutes);
    }
    return map;
  });

  readonly entriesDesc = computed(() =>
    [...this.entries()].sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id)),
  );

  constructor() {
    setInterval(() => this.now.set(Date.now()), 1000);

    effect(() => localStorage.setItem(TASKS_KEY, JSON.stringify(this.tasks())));
    effect(() => localStorage.setItem(ENTRIES_KEY, JSON.stringify(this.entries())));
    effect(() => localStorage.setItem(TIMER_KEY, JSON.stringify(this.timerState())));
  }

  minutesFor(taskId: string, date: string): number {
    return this.minutesMap().get(`${taskId}|${date}`) ?? 0;
  }

  addTask(name: string, targetMinutes: number): Task {
    const task: Task = {
      id: crypto.randomUUID(),
      name: name.trim(),
      targetMinutes,
      color: TASK_COLORS[this.tasks().length % TASK_COLORS.length],
      createdAtDay: todayKey(),
    };
    this.tasks.update((tasks) => [...tasks, task]);
    return task;
  }

  updateTask(id: string, patch: Partial<Pick<Task, 'name' | 'targetMinutes' | 'color'>>): void {
    this.tasks.update((tasks) => tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  deleteTask(taskId: string): void {
    if (this.timerState()?.taskId === taskId) this.timerState.set(null);
    this.tasks.update((tasks) => tasks.filter((t) => t.id !== taskId));
    this.entries.update((entries) => entries.filter((e) => e.taskId !== taskId));
  }

  addEntry(taskId: string, minutes: number, date: string): void {
    const entry: TimeEntry = {
      id: crypto.randomUUID(),
      taskId,
      minutes: Math.max(1, Math.round(minutes)),
      date,
      createdAt: Date.now(),
    };
    this.entries.update((entries) => [...entries, entry]);
  }

  deleteEntry(entryId: string): void {
    this.entries.update((entries) => entries.filter((e) => e.id !== entryId));
  }

  startTimer(taskId: string): void {
    if (this.timerState()) return;
    this.timerState.set({ taskId, startedAt: Date.now() });
  }

  /** Останавливает таймер и записывает результат за сегодня */
  stopTimer(): void {
    const state = this.timerState();
    if (!state) return;
    this.timerState.set(null);
    const minutes = Math.max(1, Math.round((Date.now() - state.startedAt) / 60000));
    this.addEntry(state.taskId, minutes, todayKey());
  }

  private load<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  }
}
