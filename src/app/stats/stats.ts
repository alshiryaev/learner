import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TimeTrackerService } from '../time-tracker.service';
import {
  DayStat,
  PeriodKind,
  addDays,
  computeStreaks,
  formatLabel,
  formatMinutes,
  pluralDays,
  todayKey,
} from '../models';

interface Segment {
  color: string;
  from: number;
  to: number;
}

interface ChartDay extends DayStat {
  segments: Segment[];
}

@Component({
  selector: 'app-stats',
  imports: [FormsModule],
  templateUrl: './stats.html',
  styleUrl: './stats.css',
})
export class Stats {
  protected readonly store = inject(TimeTrackerService);

  protected readonly kind = signal<PeriodKind>('7');
  protected readonly customFrom = signal(addDays(todayKey(), -6));
  protected readonly customTo = signal(todayKey());
  protected readonly formatMinutes = formatMinutes;
  protected readonly todayKey = todayKey;
  protected readonly Math = Math;

  protected readonly periods: { kind: PeriodKind; label: string }[] = [
    { kind: '7', label: 'Неделя' },
    { kind: '30', label: 'Месяц' },
    { kind: 'all', label: 'Всё время' },
    { kind: 'custom', label: 'Период' },
  ];

  protected readonly range = computed(() => {
    const today = todayKey();
    switch (this.kind()) {
      case '7':
        return { from: addDays(today, -6), to: today };
      case '30':
        return { from: addDays(today, -29), to: today };
      case 'custom': {
        const from = this.customFrom() || today;
        const to = this.customTo() || today;
        return from <= to ? { from, to } : { from: to, to: from };
      }
      default: {
        let from = today;
        for (const e of this.store.entries()) if (e.date < from) from = e.date;
        for (const t of this.store.tasks()) if (t.createdAtDay < from) from = t.createdAtDay;
        return { from, to: today };
      }
    }
  });

  protected readonly days = computed(() => {
    const { from, to } = this.range();
    const out: string[] = [];
    let d = from;
    while (d <= to && out.length < 92) {
      out.push(d);
      d = addDays(d, 1);
    }
    return out;
  });

  private readonly dayStats = computed<DayStat[]>(() => {
    const tasks = this.store.tasks();
    return this.days().map((day) => {
      const perTask = tasks
        .filter((t) => t.createdAtDay <= day)
        .map((t) => ({ task: t, minutes: this.store.minutesFor(t.id, day) }));
      return {
        day,
        label: formatLabel(day),
        total: perTask.reduce((s, p) => s + p.minutes, 0),
        target: perTask.reduce((s, p) => s + p.task.targetMinutes, 0),
        perTask,
      };
    });
  });

  protected readonly summary = computed(() => {
    const stats = this.dayStats();
    const total = stats.reduce((s, d) => s + d.total, 0);
    const withTarget = stats.filter((d) => d.target > 0);
    const met = withTarget.filter((d) => d.total >= d.target);
    const best = met.reduce<DayStat | null>((b, d) => (d.total > (b?.total ?? 0) ? d : b), null);
    return {
      total,
      avg: stats.length ? total / stats.length : 0,
      metDays: met.length,
      trackedDays: withTarget.length,
      best,
    };
  });

  protected readonly taskTotals = computed(() =>
    this.store
      .tasks()
      .filter((t) => t.createdAtDay <= this.range().to)
      .map((t) => {
        let total = 0;
        let days = 0;
        let met = 0;
        for (const d of this.days()) {
          if (d < t.createdAtDay) continue;
          const m = this.store.minutesFor(t.id, d);
          total += m;
          days++;
          if (m >= t.targetMinutes) met++;
        }
        const streak = computeStreaks(
          (day) => this.store.minutesFor(t.id, day) >= t.targetMinutes,
          t.createdAtDay,
          todayKey(),
        );
        return { task: t, total, days, met, streak: streak.current, bestStreak: streak.best };
      })
      .filter((x) => x.days > 0)
      .sort((a, b) => b.total - a.total),
  );

  protected readonly hasData = computed(
    () => this.store.entries().length > 0 && this.dayStats().length > 0,
  );

  protected readonly chart = computed(() => {
    const ML = 44;
    const MT = 14;
    const MB = 26;
    const H = 200;
    const slot = 34;
    const barW = 22;

    const days: ChartDay[] = this.dayStats().map((d) => {
      const segments: Segment[] = [];
      let acc = 0;
      for (const p of d.perTask) {
        if (p.minutes <= 0) continue;
        segments.push({ color: p.task.color, from: acc, to: acc + p.minutes });
        acc += p.minutes;
      }
      return { ...d, segments };
    });

    const maxVal = Math.max(10, ...days.map((d) => Math.max(d.total, d.target)));
    const W = ML + days.length * slot + 10;
    const y = (v: number) => MT + H - (v / maxVal) * H;

    return { days, ML, MT, H, MB, slot, barW, W, Htotal: MT + H + MB, maxVal, y };
  });

  protected readonly gridLines = computed(() => {
    const max = this.chart().maxVal;
    return [1, 0.5, 0].map((k) => Math.round(max * k));
  });

  protected barX(i: number): number {
    const c = this.chart();
    return c.ML + i * c.slot + (c.slot - c.barW) / 2;
  }

  protected setKind(kind: PeriodKind): void {
    this.kind.set(kind);
  }

  protected streakWord(n: number): string {
    return pluralDays(n);
  }
}
