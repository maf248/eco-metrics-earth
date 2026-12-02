import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';

import { NavigationLink } from '@/components/NavigationLink';
import { PendingNavigationProvider, usePendingNavigation } from '@/components/PendingNavigation';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({ useRouter: () => ({ push: mockPush }) }));
// `onNavigate` only fires under the real app router; the stand-in fires it on any click.
jest.mock('next/link', () => ({
  __esModule: true,
  default: ({
    children,
    href,
    onNavigate,
    ...props
  }: ComponentProps<'a'> & { href: string; onNavigate: NavigateHandler }) => (
    <a
      {...props}
      href={href}
      onClick={(event) => onNavigate({ preventDefault: () => event.preventDefault() })}
    >
      {children}
    </a>
  ),
}));

type NavigateHandler = (event: { preventDefault: () => void }) => void;

function Pending() {
  const { pendingHref } = usePendingNavigation();
  return <output>{pendingHref ?? 'none'}</output>;
}

function renderLink(href: string) {
  render(
    <PendingNavigationProvider>
      <NavigationLink href={href}>Destination</NavigationLink>
      <Pending />
    </PendingNavigationProvider>,
  );
  return screen.getByRole('link', { name: 'Destination' });
}

beforeEach(() => {
  mockPush.mockClear();
});

describe('usePendingNavigation', () => {
  it('should have no pending destination outside a provider', () => {
    render(<Pending />);
    expect(screen.getByRole('status')).toHaveTextContent('none');
  });

  it('should go back to no destination when the navigation finishes', async () => {
    render(
      <PendingNavigationProvider>
        <NavigationLink href="/co2-emissions/">Destination</NavigationLink>
        <Pending />
      </PendingNavigationProvider>,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('link', { name: 'Destination' }));
    });
    expect(mockPush).toHaveBeenCalledWith('/co2-emissions/');
    expect(screen.getByRole('status')).toHaveTextContent('none');
  });
});

describe('PendingNavigationProvider scroll', () => {
  beforeEach(() => {
    window.history.replaceState(null, '');
    jest.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 600 });
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    jest.restoreAllMocks();
  });

  function popState() {
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
    });
  }

  it('should put the scroll of a page back the first time the browser returns to it', () => {
    fireEvent.click(renderLink('/co2-emissions/'));

    popState();

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 600, behavior: 'instant' });
  });

  it('should leave later returns to the browser', () => {
    fireEvent.click(renderLink('/co2-emissions/'));

    popState();
    popState();

    expect(window.scrollTo).toHaveBeenCalledTimes(1);
  });

  it('should leave a page reached without a click to the browser', () => {
    renderLink('/co2-emissions/');

    popState();

    expect(window.scrollTo).not.toHaveBeenCalled();
  });
});

describe('PendingNavigationProvider scroll on a page that is still growing', () => {
  /** The furthest the browser can scroll: the page grows when a test raises it. */
  let maxScroll: number;
  let scrollY: number;
  let observers: { callback: () => void; observed: boolean; disconnected: boolean }[];
  const originalResizeObserver = global.ResizeObserver;

  beforeEach(() => {
    jest.useFakeTimers();
    window.history.replaceState(null, '');
    maxScroll = 174;
    scrollY = 0;
    observers = [];
    Object.defineProperty(window, 'scrollY', { configurable: true, get: () => scrollY });
    jest.spyOn(window, 'scrollTo').mockImplementation(((options: ScrollToOptions) => {
      scrollY = Math.min(options.top ?? 0, maxScroll);
    }) as typeof window.scrollTo);
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0);
      return 0;
    });
    global.ResizeObserver = class {
      private readonly entry: (typeof observers)[number];
      constructor(callback: () => void) {
        this.entry = { callback, observed: false, disconnected: false };
        observers.push(this.entry);
      }
      observe() {
        this.entry.observed = true;
      }
      unobserve() {}
      disconnect() {
        this.entry.disconnected = true;
      }
    } as unknown as typeof ResizeObserver;
  });

  afterEach(() => {
    global.ResizeObserver = originalResizeObserver;
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  /** Leaves the page at 600 px with a click, then returns to it while it is 174 px tall. */
  function leaveAt600AndReturn() {
    scrollY = 600;
    fireEvent.click(renderLink('/co2-emissions/'));
    scrollY = 0;
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
    });
  }

  function growPage(to: number) {
    maxScroll = to;
    act(() => {
      for (const observer of observers) observer.callback();
    });
  }

  it('should apply the position again as the page grows until it is reached', () => {
    leaveAt600AndReturn();
    expect(window.scrollY).toBe(174);
    expect(observers[0]?.observed).toBe(true);

    growPage(400);
    expect(window.scrollY).toBe(400);

    growPage(2000);
    expect(window.scrollY).toBe(600);
    expect(observers[0]?.disconnected).toBe(true);
  });

  it('should not observe the page when the position is reached at once', () => {
    maxScroll = 2000;
    leaveAt600AndReturn();

    expect(window.scrollY).toBe(600);
    expect(observers[0]?.observed).toBe(false);
    expect(observers[0]?.disconnected).toBe(true);
  });

  it.each(['wheel', 'pointerdown', 'keydown'])(
    'should stop when the visitor moves the page (%s)',
    (type) => {
      leaveAt600AndReturn();

      act(() => {
        window.dispatchEvent(new Event(type));
      });
      growPage(2000);

      expect(window.scrollY).toBe(174);
      expect(observers[0]?.disconnected).toBe(true);
    },
  );

  it('should stop waiting after 5 s', () => {
    leaveAt600AndReturn();

    act(() => {
      jest.advanceTimersByTime(5_000);
    });
    growPage(2000);

    expect(window.scrollY).toBe(174);
    expect(observers[0]?.disconnected).toBe(true);
  });

  it('should stop waiting when the browser moves to another history entry', () => {
    leaveAt600AndReturn();

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
    growPage(2000);

    expect(window.scrollY).toBe(174);
    expect(observers[0]?.disconnected).toBe(true);
  });

  it('should stop waiting when the provider unmounts', () => {
    scrollY = 600;
    const link = renderLink('/co2-emissions/');
    fireEvent.click(link);
    scrollY = 0;
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: window.history.state }));
    });

    cleanup();

    expect(observers[0]?.disconnected).toBe(true);
  });

  it('should remove its input listeners when it stops', () => {
    const removeEventListener = jest.spyOn(window, 'removeEventListener');
    maxScroll = 2000;
    leaveAt600AndReturn();

    const removed = removeEventListener.mock.calls.map(([type]) => type);
    expect(removed).toEqual(expect.arrayContaining(['wheel', 'pointerdown', 'keydown']));
  });
});
