'use client';

import { useCallback, useEffect, useState } from 'react';

/** Time each year stays on screen. */
export const YEAR_PLAYBACK_MS = 700;

interface YearPlaybackInput {
  min: number;
  max: number;
  value: number;
  /** Shows a year; keep it stable (a state setter), or every render restarts the step. */
  onChange: (year: number) => void;
}

interface YearPlayback {
  playing: boolean;
  /** Plays (from the first year when at the last one) or pauses. */
  toggle: () => void;
  stop: () => void;
}

/** Plays a year range step by step. Never starts by itself and stops at the last year. */
export function useYearPlayback({ min, max, value, onChange }: YearPlaybackInput): YearPlayback {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) {
      return undefined;
    }
    const timer = setTimeout(() => {
      const next = value + 1;
      onChange(Math.min(next, max));
      if (next >= max) {
        setPlaying(false);
      }
    }, YEAR_PLAYBACK_MS);
    return () => clearTimeout(timer);
  }, [playing, value, max, onChange]);

  const stop = useCallback(() => setPlaying(false), []);

  const toggle = (): void => {
    if (!playing && value >= max) {
      onChange(min);
    }
    setPlaying(!playing);
  };

  return { playing, toggle, stop };
}
