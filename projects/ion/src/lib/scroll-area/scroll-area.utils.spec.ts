import { ScrollAreaConfig } from '../core/types/scroll-area';
import {
  applyWheelScroll,
  buildScrollbars,
  calculateTrackSize,
  createDebouncedSync,
  getKeyboardScrollTarget,
  getTrackPageClickTarget,
  listenScrollbarWheel,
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

  it('forwards wheel deltas to the viewport and keeps scroll contained at boundaries', () => {
    const viewport = {
      clientHeight: 240,
      scrollHeight: 1200,
      scrollTop: 100,
      clientWidth: 420,
      scrollWidth: 420,
      scrollLeft: 0,
    } as HTMLElement;

    expect(
      applyWheelScroll(
        viewport,
        { deltaX: 0, deltaY: 60, deltaMode: 0 } as WheelEvent,
        'vertical'
      )
    ).toEqual({ handled: true, scrolled: true });
    expect(viewport.scrollTop).toBe(160);

    viewport.scrollTop = 960;
    expect(
      applyWheelScroll(
        viewport,
        { deltaX: 0, deltaY: 60, deltaMode: 0 } as WheelEvent,
        'vertical'
      )
    ).toEqual({ handled: true, scrolled: false });
    expect(viewport.scrollTop).toBe(960);

    viewport.scrollTop = 0;
    expect(
      applyWheelScroll(
        viewport,
        { deltaX: 0, deltaY: -60, deltaMode: 0 } as WheelEvent,
        'vertical'
      )
    ).toEqual({ handled: true, scrolled: false });
    expect(viewport.scrollTop).toBe(0);

    viewport.scrollTop = 960;
    expect(
      applyWheelScroll(
        viewport,
        { deltaX: 0, deltaY: -60, deltaMode: 0 } as WheelEvent,
        'vertical'
      )
    ).toEqual({ handled: true, scrolled: true });
    expect(viewport.scrollTop).toBe(900);

    expect(
      applyWheelScroll(
        viewport,
        { deltaX: 0, deltaY: 60, deltaMode: 0, ctrlKey: true } as WheelEvent,
        'vertical'
      )
    ).toEqual({ handled: false, scrolled: false });
    expect(
      applyWheelScroll(
        viewport,
        { deltaX: 0, deltaY: 60, deltaMode: 0 } as WheelEvent,
        'horizontal'
      )
    ).toEqual({ handled: false, scrolled: false });

    viewport.scrollHeight = 240;
    expect(
      applyWheelScroll(
        viewport,
        { deltaX: 0, deltaY: 60, deltaMode: 0 } as WheelEvent,
        'vertical'
      )
    ).toEqual({ handled: false, scrolled: false });
  });

  it('normalizes wheel deltaMode and supports Shift+wheel horizontal scrolling', () => {
    const viewport = {
      clientHeight: 200,
      scrollHeight: 1000,
      scrollTop: 0,
      clientWidth: 300,
      scrollWidth: 900,
      scrollLeft: 0,
    } as HTMLElement;

    const expectedLineScroll = 3 * ScrollAreaConfig.keyboardStep;

    expect(
      applyWheelScroll(
        viewport,
        { deltaX: 0, deltaY: 3, deltaMode: 1 } as WheelEvent,
        'both'
      )
    ).toEqual({ handled: true, scrolled: true });
    expect(viewport.scrollTop).toBe(expectedLineScroll);

    expect(
      applyWheelScroll(
        viewport,
        { deltaX: 0, deltaY: 1, deltaMode: 2 } as WheelEvent,
        'both'
      )
    ).toEqual({ handled: true, scrolled: true });
    expect(viewport.scrollTop).toBe(expectedLineScroll + 200);

    expect(
      applyWheelScroll(
        viewport,
        { deltaX: 0, deltaY: 50, deltaMode: 0, shiftKey: true } as WheelEvent,
        'both'
      )
    ).toEqual({ handled: true, scrolled: true });
    expect(viewport.scrollLeft).toBe(50);
    expect(viewport.scrollTop).toBe(expectedLineScroll + 200);
  });

  it('registers a non-passive wheel listener and only handles own scrollbar targets', () => {
    const host = document.createElement('div');
    const ownBar = document.createElement('div');
    ownBar.className = 'ion-scroll-area__scrollbar';
    const thumb = document.createElement('div');
    ownBar.appendChild(thumb);
    host.appendChild(ownBar);

    const nestedHost = document.createElement('div');
    const nestedBar = document.createElement('div');
    nestedBar.className = 'ion-scroll-area__scrollbar';
    nestedHost.appendChild(nestedBar);
    host.appendChild(nestedHost);

    const addSpy = jest.spyOn(host, 'addEventListener');
    const onWheel = jest.fn();
    const cleanup = listenScrollbarWheel(host, onWheel);

    expect(addSpy).toHaveBeenCalledWith('wheel', expect.any(Function), {
      passive: false,
    });

    thumb.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true }));
    expect(onWheel).toHaveBeenCalledTimes(1);

    nestedBar.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true }));
    expect(onWheel).toHaveBeenCalledTimes(1);

    cleanup();
    thumb.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true }));
    expect(onWheel).toHaveBeenCalledTimes(1);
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
    expect(getKeyboardScrollTarget(' ', bar, 0.9, true)).toBe(-80);
    expect(getKeyboardScrollTarget('ArrowDown', bar, 0.9, true)).toBeUndefined();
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