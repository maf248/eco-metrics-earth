import { act, renderHook } from '@testing-library/react';
import { useState } from 'react';

import { useYearPlayback, YEAR_PLAYBACK_MS } from '@/lib/useYearPlayback';

function renderPlayback(initial: number) {
  return renderHook(() => {
    const [year, setYear] = useState(initial);
    return { year, ...useYearPlayback({ min: 2020, max: 2024, value: year, onChange: setYear }) };
  });
}

const tick = (steps = 1): void => {
  for (let step = 0; step < steps; step += 1) {
    act(() => jest.advanceTimersByTime(YEAR_PLAYBACK_MS));
  }
};

describe('useYearPlayback', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should not start by itself', () => {
    const { result } = renderPlayback(2020);
    tick(3);

    expect(result.current).toMatchObject({ playing: false, year: 2020 });
  });

  it('should play one year at a time and stop at the last one', () => {
    const { result } = renderPlayback(2022);
    act(() => result.current.toggle());
    tick();
    expect(result.current).toMatchObject({ playing: true, year: 2023 });
    tick();
    expect(result.current).toMatchObject({ playing: false, year: 2024 });
    tick(2);
    expect(result.current.year).toBe(2024);
  });

  it('should restart from the first year when pressed at the last', () => {
    const { result } = renderPlayback(2024);
    act(() => result.current.toggle());
    expect(result.current).toMatchObject({ playing: true, year: 2020 });
    tick();
    expect(result.current.year).toBe(2021);
  });

  it('should pause on a second press and when stopped', () => {
    const { result } = renderPlayback(2020);
    act(() => result.current.toggle());
    tick();
    act(() => result.current.toggle());
    tick(2);
    expect(result.current).toMatchObject({ playing: false, year: 2021 });

    act(() => result.current.toggle());
    act(() => result.current.stop());
    tick(2);
    expect(result.current).toMatchObject({ playing: false, year: 2021 });
  });

  it('should leave no timer behind when unmounted', () => {
    const { result, unmount } = renderPlayback(2020);
    act(() => result.current.toggle());
    unmount();

    expect(jest.getTimerCount()).toBe(0);
  });
});
