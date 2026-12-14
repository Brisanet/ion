import {
  buildScrollbars,
  calculateTrackSize,
  createDebouncedSync,
  getKeyboardScrollTarget,
  getTrackPageClickTarget,
  observeScrollLayout,
} from './scroll-area.utils';

describe('scroll-area.utils', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('deducts 4px edge insets and 12px corner space without negative values', () => {
    expect(calculateTrackSize(208, false)).toBe(200);
    expect(calculateTrackSize(220, true)).toBe(200);
    expect(calculateTrackSize(10, true)).toBe(0);
  });

  it('reads DOM geometry once per enabled axis and computes percentage ARIA values', () => {
    let heightReads = 0;
    let widthReads = 0;

    const mockViewport = {} as HTMLElement;
    Object.defineProperties(mockViewport, {
      clientHeight: {
        get: () => {
          heightReads++;
          return 208;
        },
      },
      scrollHeight: { get: () => 832 },
      scrollTop: { get: () => 312 },
      clientWidth: {
        get: () => {
          widthReads++;
          return 300;
        },
      },
      scrollWidth: { get: () => 900 },
      scrollLeft: { get: () => 0 },
    });

    const [bar] = buildScrollbars(mockViewport, 'vertical', false, 'hide', 24, {
      vertical: 'Vertical',
      horizontal: 'Horizontal',
    });

    expect(heightReads).toBe(1);
    expect(widthReads).toBe(0);
    expect(bar).toMatchObject({
      direction: 'vertical',
      ariaLabel: 'Vertical',
      trackSize: 200,
      maxScroll: 624,
      valueNow: 50,
      valueText: '50%',
      thumbSize: 50,
      thumbOffset: 75,
      transform: 'translate3d(0, 75px, 0)',
      disabled: false,
    });
  });

  it('ignores prototype keys in keyboard lookup and direct clicks on the thumb', () => {
    const bar = {
      direction: 'vertical' as const,
      ariaLabel: 'Vertical',
      clientSize: 200,
      scrollPos: 100,
      trackSize: 192,
      maxScroll: 800,
      valueNow: 13,
      valueText: '13%',
      thumbSize: 40,
      thumbOffset: 20,
      transform: 'translate3d(0, 20px, 0)',
      disabled: false,
    };
    const barEl = {
      getBoundingClientRect: () => ({ top: 4, left: 0 }),
    } as HTMLElement;

    expect(getKeyboardScrollTarget('toString', bar, 0.9)).toBeUndefined();
    expect(
      getTrackPageClickTarget({ clientY: 34 } as PointerEvent, barEl, bar, 0.9)
    ).toBeUndefined();
    expect(
      getTrackPageClickTarget({ clientY: 120 } as PointerEvent, barEl, bar, 0.9)
    ).toBe(280);
  });

  it('coalesces rapid schedule calls in createDebouncedSync and supports flush/cancel', () => {
    jest.useFakeTimers();
    const commit = jest.fn();
    const sync = createDebouncedSync(180, commit);

    sync.schedule();
    sync.schedule();
    jest.advanceTimersByTime(179);
    expect(commit).not.toHaveBeenCalled();

    jest.advanceTimersByTime(1);
    expect(commit).toHaveBeenCalledTimes(1);

    sync.schedule();
    sync.flush();
    expect(commit).toHaveBeenCalledTimes(2);

    sync.schedule();
    sync.cancel();
    jest.advanceTimersByTime(200);
    expect(commit).toHaveBeenCalledTimes(2);
  });

  it('cancels pending animation frame and removes listeners on cleanup', () => {
    const cancelSpy = jest.fn();
    const mockWin = {
      requestAnimationFrame: jest.fn(() => 42),
      cancelAnimationFrame: cancelSpy,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    } as unknown as Window;

    const cleanup = observeScrollLayout(
      undefined,
      undefined,
      mockWin,
      jest.fn()
    );
    const resizeHandler = (mockWin.addEventListener as jest.Mock).mock
      .calls[0][1] as () => void;

    resizeHandler();
    resizeHandler();
    expect(mockWin.requestAnimationFrame).toHaveBeenCalledTimes(1);

    cleanup();
    expect(cancelSpy).toHaveBeenCalledWith(42);
    expect(mockWin.removeEventListener).toHaveBeenCalledWith(
      'resize',
      resizeHandler
    );
  });
});