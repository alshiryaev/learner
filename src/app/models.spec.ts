import { computeStreaks, pluralDays } from './models';

describe('computeStreaks', () => {
  const met = new Set(['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-24', '2026-11-25']);

  it('считает текущую серию от вчера, если сегодня ещё не закрыто', () => {
    const result = computeStreaks((d) => met.has(d), '2026-11-20', '2026-11-26');
    expect(result.current).toBe(2); // 24, 25; 26-й не закрыт и серию не ломает
    expect(result.best).toBe(3); // 20–22
  });

  it('включает сегодня, если цель достигнута', () => {
    const result = computeStreaks((d) => met.has(d), '2026-11-20', '2026-11-25');
    expect(result.current).toBe(2);
  });

  it('возвращает нули, когда цель не выполнялась', () => {
    const result = computeStreaks(() => false, '2026-11-20', '2026-11-25');
    expect(result.current).toBe(0);
    expect(result.best).toBe(0);
  });

  it('считает всю длину одной непрерывной серией', () => {
    const result = computeStreaks(() => true, '2026-11-20', '2026-11-25');
    expect(result.current).toBe(6);
    expect(result.best).toBe(6);
  });
});

describe('pluralDays', () => {
  it('склоняет дни правильно', () => {
    expect(pluralDays(1)).toBe('день');
    expect(pluralDays(2)).toBe('дня');
    expect(pluralDays(5)).toBe('дней');
    expect(pluralDays(11)).toBe('дней');
    expect(pluralDays(21)).toBe('день');
    expect(pluralDays(22)).toBe('дня');
  });
});
