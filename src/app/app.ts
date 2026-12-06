import { Component, signal } from '@angular/core';
import { Tracker } from './tracker/tracker';
import { Stats } from './stats/stats';
import { FloatingTimer } from './floating-timer/floating-timer';

type Tab = 'tracker' | 'stats';

@Component({
  selector: 'app-root',
  imports: [Tracker, Stats, FloatingTimer],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly tab = signal<Tab>('tracker');
}
