import { act, renderHook } from '@testing-library/react';
import { useDebounce } from './useDebounce';

describe('useDebounce', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('отдаёт новое значение только после паузы и сбрасывает таймер на каждом изменении', () => {
    const { result, rerender } = renderHook(({ v }) => useDebounce(v, 400), { initialProps: { v: 'м' } });
    expect(result.current).toBe('м');

    rerender({ v: 'ме' });
    act(() => vi.advanceTimersByTime(300));
    rerender({ v: 'мет' });
    act(() => vi.advanceTimersByTime(300));
    // 600 мс прошло, но с последнего изменения — только 300: значение ещё старое.
    expect(result.current).toBe('м');

    act(() => vi.advanceTimersByTime(100));
    expect(result.current).toBe('мет');
  });
});
