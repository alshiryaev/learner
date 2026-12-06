import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TimeTrackerService } from '../time-tracker.service';
import {
  StreakInfo,
  TASK_COLORS,
  Task,
  computeStreaks,
  formatElapsed,
  formatMinutes,
  pluralDays,
  todayKey,
} from '../models';

@Component({
  selector: 'app-tracker',
  imports: [FormsModule, DatePipe],
  templateUrl: './tracker.html',
  styleUrl: './tracker.css',
})
export class Tracker {
  protected readonly store = inject(TimeTrackerService);

  protected readonly newName = signal('');
  protected readonly newTarget = signal(10);
  protected readonly today = todayKey();
  protected readonly formatMinutes = formatMinutes;
  protected readonly formatElapsed = formatElapsed;
  protected readonly pluralDays = pluralDays;
  protected readonly colors = TASK_COLORS;

  /** Для какой задачи открыта форма ручного ввода */
  protected readonly manualTaskId = signal<string | null>(null);
  protected readonly manualMinutes = signal(10);
  protected readonly manualDate = signal(todayKey());

  /** Для какой задачи открыт режим редактирования */
  protected readonly editTaskId = signal<string | null>(null);
  protected readonly editName = signal('');
  protected readonly editTarget = signal(10);
  protected readonly editColor = signal(TASK_COLORS[0]);

  protected readonly hasTasks = computed(() => this.store.tasks().length > 0);

  protected addTask(): void {
    const name = this.newName().trim();
    const target = Math.round(this.newTarget());
    if (!name || !(target > 0)) return;
    this.store.addTask(name, target);
    this.newName.set('');
    this.newTarget.set(10);
  }

  protected toggleTimer(taskId: string): void {
    if (this.store.activeTimer()?.task.id === taskId) {
      this.store.stopTimer();
    } else {
      this.store.startTimer(taskId);
    }
  }

  protected openManual(taskId: string): void {
    this.manualTaskId.set(this.manualTaskId() === taskId ? null : taskId);
    this.manualMinutes.set(this.store.tasks().find((t) => t.id === taskId)?.targetMinutes ?? 10);
    this.manualDate.set(todayKey());
  }

  protected addManual(taskId: string): void {
    const minutes = Math.round(this.manualMinutes());
    const date = this.manualDate();
    if (!(minutes > 0) || !date) return;
    this.store.addEntry(taskId, minutes, date);
    this.manualTaskId.set(null);
  }

  protected startEdit(task: Task): void {
    this.editTaskId.set(task.id);
    this.editName.set(task.name);
    this.editTarget.set(task.targetMinutes);
    this.editColor.set(task.color);
    this.manualTaskId.set(null);
  }

  protected saveEdit(taskId: string): void {
    const name = this.editName().trim();
    const target = Math.round(this.editTarget());
    if (!name || !(target > 0)) return;
    this.store.updateTask(taskId, {
      name,
      targetMinutes: target,
      color: this.editColor(),
    });
    this.editTaskId.set(null);
  }

  protected recentFor(taskId: string) {
    return this.store
      .entriesDesc()
      .filter((e) => e.taskId === taskId)
      .slice(0, 5);
  }

  protected streakOf(task: Task): StreakInfo {
    return computeStreaks(
      (day) => this.store.minutesFor(task.id, day) >= task.targetMinutes,
      task.createdAtDay,
      todayKey(),
    );
  }

  protected progressPercent(done: number, target: number): number {
    return Math.min(100, Math.round((done / Math.max(1, target)) * 100));
  }

  protected confirmDeleteTask(name: string): boolean {
    return confirm(`Удалить задачу «${name}» вместе со всеми записями?`);
  }
}
