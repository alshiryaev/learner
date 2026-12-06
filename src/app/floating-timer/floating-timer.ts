import { Component, computed, inject, signal } from '@angular/core';
import { TimeTrackerService } from '../time-tracker.service';
import { formatElapsed } from '../models';

const POS_KEY = 'learner.timerpos.v1';

@Component({
  selector: 'app-floating-timer',
  templateUrl: './floating-timer.html',
  styleUrl: './floating-timer.css',
  host: {
    '(document:pointermove)': 'onPointerMove($event)',
    '(document:pointerup)': 'onPointerUp()',
  },
})
export class FloatingTimer {
  protected readonly store = inject(TimeTrackerService);
  protected readonly formatElapsed = formatElapsed;

  private readonly pos = signal<{ x: number; y: number }>(this.initialPos());
  private dragOffset: { dx: number; dy: number } | null = null;

  protected readonly left = computed(() => this.pos().x);
  protected readonly top = computed(() => this.pos().y);

  protected startDrag(e: PointerEvent): void {
    e.preventDefault();
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    this.dragOffset = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
  }

  protected onPointerMove(e: PointerEvent): void {
    if (!this.dragOffset) return;
    const width = 280;
    const height = 52;
    const x = Math.min(Math.max(0, e.clientX - this.dragOffset.dx), window.innerWidth - width);
    const y = Math.min(Math.max(0, e.clientY - this.dragOffset.dy), window.innerHeight - height);
    this.pos.set({ x, y });
  }

  protected onPointerUp(): void {
    if (!this.dragOffset) return;
    this.dragOffset = null;
    try {
      localStorage.setItem(POS_KEY, JSON.stringify(this.pos()));
    } catch {
      /* позиция не критична */
    }
  }

  private initialPos(): { x: number; y: number } {
    try {
      const raw = localStorage.getItem(POS_KEY);
      if (raw) return JSON.parse(raw) as { x: number; y: number };
    } catch {
      /* ignore */
    }
    return { x: Math.max(8, window.innerWidth - 300), y: Math.max(8, window.innerHeight - 76) };
  }
}
