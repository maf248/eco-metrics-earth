'use client';

import { useRouter } from 'next/navigation';
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useOptimistic,
  useTransition,
} from 'react';
import type { ReactNode } from 'react';

interface PendingNavigationValue {
  /** Destination of the navigation in progress; `null` when there is none. */
  pendingHref: string | null;
  navigate: (href: string) => void;
}

/** How long a restore waits for a page that is still too short for its position. */
const SCROLL_RESTORE_LIMIT_MS = 5_000;

/** Input that means the visitor is moving the page: a restore must not override it. */
const VISITOR_INPUT = ['wheel', 'pointerdown', 'keydown'] as const;

/**
 * Scrolls to `top` on the next frame. A page still mounting its charts can be too short for it,
 * and the browser clamps the position: then it is applied again each time the page grows, until
 * it is reached, the visitor moves the page, or `SCROLL_RESTORE_LIMIT_MS` pass. Returns a function
 * that stops it.
 */
function restoreScroll(top: number): () => void {
  let stopped = false;
  const observer = new ResizeObserver(() => apply());
  const timer = setTimeout(stop, SCROLL_RESTORE_LIMIT_MS);

  function stop(): void {
    stopped = true;
    observer.disconnect();
    clearTimeout(timer);
    for (const type of VISITOR_INPUT) window.removeEventListener(type, stop);
  }

  function apply(): void {
    if (stopped) return;
    window.scrollTo({ top, behavior: 'instant' });
    if (window.scrollY >= top - 1) stop();
  }

  for (const type of VISITOR_INPUT) window.addEventListener(type, stop, { passive: true });
  requestAnimationFrame(() => {
    apply();
    if (!stopped) observer.observe(document.body);
  });
  return stop;
}

const PendingNavigationContext = createContext<PendingNavigationValue>({
  pendingHref: null,
  navigate: () => undefined,
});

/**
 * Tracks the navigation in progress. The destination is optimistic state of the navigation's
 * own transition, so React clears it when the route commits, or fails, with nothing to reset.
 */
export function PendingNavigationProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [pendingHref, setPendingHref] = useOptimistic<string | null>(null);

  // The pending view moves the page to the top before the history entry changes, so the browser
  // remembers the top for the page left behind. That entry keeps the real position, used once:
  // on the next frame because the browser applies its own after this event, and only once
  // because the browser remembers later departures correctly. A restore still waiting for its
  // page stops at the next history move, so it never moves another page.
  useEffect(() => {
    let stopRestore: (() => void) | undefined;
    const onPopState = (event: PopStateEvent) => {
      stopRestore?.();
      stopRestore = undefined;
      const { scrollY: top, ...state } = (event.state ?? {}) as { scrollY?: number };
      if (top === undefined) return;
      window.history.replaceState(state, '');
      stopRestore = restoreScroll(top);
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      stopRestore?.();
    };
  }, []);

  const navigate = useCallback(
    (href: string) => {
      window.history.replaceState({ ...window.history.state, scrollY: window.scrollY }, '');
      startTransition(() => {
        setPendingHref(href);
        router.push(href);
      });
    },
    [router, setPendingHref],
  );

  const value = useMemo(() => ({ pendingHref, navigate }), [pendingHref, navigate]);

  return <PendingNavigationContext value={value}>{children}</PendingNavigationContext>;
}

export function usePendingNavigation(): PendingNavigationValue {
  return use(PendingNavigationContext);
}
