import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DirectionType } from '../core/types/direction';
import { ScrollAreaAxes } from '../core/types/scroll-area';
import { MOUSE_BUTTONS } from '../utils/mouse-buttons';
import { IonScrollAreaComponent } from './scroll-area.component';

interface MockViewportDimensions {
  clientHeight?: number;
  scrollHeight?: number;
  scrollTop?: number;
  clientWidth?: number;
  scrollWidth?: number;
  scrollLeft?: number;
}

const BASE_DIMS: MockViewportDimensions = {
  clientHeight: 208,
  scrollHeight: 208,
  scrollTop: 0,
  clientWidth: 308,
  scrollWidth: 308,
  scrollLeft: 0,
};

function setViewportMetrics(
  viewport: HTMLElement,
  dims: MockViewportDimensions
): void {
  (
    ['clientHeight', 'scrollHeight', 'clientWidth', 'scrollWidth'] as const
  ).forEach((key) => {
    if (dims[key] !== undefined) {
      Object.defineProperty(viewport, key, {
        value: dims[key],
        configurable: true,
        writable: true,
      });
    }
  });
  if (dims.scrollTop !== undefined) viewport.scrollTop = dims.scrollTop;
  if (dims.scrollLeft !== undefined) viewport.scrollLeft = dims.scrollLeft;
}

function firePointer(
  target: EventTarget,
  type: string,
  init: MouseEventInit = {}
): void {
  target.dispatchEvent(
    new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      button: MOUSE_BUTTONS.LEFT,
      ...init,
    })
  );
}

@Component({
  imports: [IonScrollAreaComponent],
  template: `
    <ion-scroll-area [axes]="axes()" [disabled]="disabled()">
      <div data-testid="projected-content">{{ contentText() }}</div>
    </ion-scroll-area>
  `,
})
class TestHostComponent {
  axes = signal<ScrollAreaAxes>('both');
  disabled = signal<boolean>(false);
  contentText = signal<string>('Initial projected content');
}

describe('IonScrollAreaComponent', () => {
  let fixture: ComponentFixture<IonScrollAreaComponent>;
  let component: IonScrollAreaComponent;
  let resizeCallbacks: ResizeObserverCallback[];
  let mutationCallbacks: MutationCallback[];
  let rafQueue: FrameRequestCallback[];
  let rafSpy: jest.SpyInstance;
  let cancelRafSpy: jest.SpyInstance;
  const originalResizeObserver = globalThis.ResizeObserver;
  const originalMutationObserver = globalThis.MutationObserver;

  const flushRaf = (): void => {
    const pending = [...rafQueue];
    rafQueue = [];
    pending.forEach((cb) => cb(16));
  };

  const getViewport = (): HTMLDivElement =>
    fixture.nativeElement.querySelector(
      '[data-testid="ion-scroll-area-viewport"]'
    );
  const getContent = (): HTMLDivElement =>
    fixture.nativeElement.querySelector(
      '[data-testid="ion-scroll-area-content"]'
    );
  const getBar = (dir: DirectionType): HTMLDivElement | null =>
    fixture.nativeElement.querySelector(
      `[data-testid="ion-scroll-area-bar-${dir}"]`
    );
  const getThumb = (dir: DirectionType): HTMLDivElement | null =>
    fixture.nativeElement.querySelector(
      `[data-testid="ion-scroll-area-thumb-${dir}"]`
    );

  const setupViewport = (dims: MockViewportDimensions): HTMLDivElement => {
    const viewport = getViewport();
    setViewportMetrics(viewport, { ...BASE_DIMS, ...dims });
    component.updateMetrics();
    fixture.detectChanges();
    return viewport;
  };

  beforeEach(async () => {
    resizeCallbacks = [];
    mutationCallbacks = [];
    rafQueue = [];

    rafSpy = jest
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb) => {
        rafQueue.push(cb);
        return rafQueue.length;
      });
    cancelRafSpy = jest
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation(() => {
        rafQueue = [];
      });

    globalThis.ResizeObserver = jest.fn().mockImplementation((cb) => {
      resizeCallbacks.push(cb);
      return { observe: jest.fn(), unobserve: jest.fn(), disconnect: jest.fn() };
    });
    globalThis.MutationObserver = jest.fn().mockImplementation((cb) => {
      mutationCallbacks.push(cb);
      return { observe: jest.fn(), disconnect: jest.fn(), takeRecords: () => [] };
    });

    await TestBed.configureTestingModule({
      imports: [IonScrollAreaComponent, TestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IonScrollAreaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    rafSpy.mockRestore();
    cancelRafSpy.mockRestore();
    globalThis.ResizeObserver = originalResizeObserver;
    globalThis.MutationObserver = originalMutationObserver;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Rendering and content projection', () => {
    it('renders host and viewport without tabindex when there is no overflow', () => {
      const viewport = getViewport();
      expect(fixture.nativeElement).toHaveAttribute(
        'data-testid',
        'ion-scroll-area'
      );
      expect(viewport).not.toHaveAttribute('tabindex');
      expect(viewport).toHaveClass(
        'ion-scroll-area__viewport',
        'ion-scroll-area__viewport--vertical',
        'ion-scroll-area__viewport--horizontal'
      );
      expect(getContent()).toHaveClass('ion-scroll-area__content--horizontal');
      expect(getBar('vertical')).toBeNull();
      expect(getBar('horizontal')).toBeNull();
    });

    it('projects content inside the scrollable viewport', () => {
      const hostFixture = TestBed.createComponent(TestHostComponent);
      hostFixture.detectChanges();
      expect(
        hostFixture.nativeElement.querySelector(
          '[data-testid="projected-content"]'
        )
      ).toHaveTextContent('Initial projected content');
    });
  });

  describe('Overflow detection, axes, and reserveSpace', () => {
    it('hides scrollbars when content fits within the viewport or 1px tolerance', () => {
      setupViewport({ scrollHeight: 209 });
      expect(getViewport()).not.toHaveAttribute('tabindex');
      expect(getBar('vertical')).toBeNull();
      expect(getBar('horizontal')).toBeNull();
    });

    it('renders a disabled scrollbar when overflowBehavior is "disabled" and content fits', () => {
      fixture.componentRef.setInput('axes', 'vertical');
      fixture.componentRef.setInput('overflowBehavior', 'disabled');
      setupViewport({ scrollHeight: 180 });

      const verticalBar = getBar('vertical')!;
      expect(getViewport()).not.toHaveAttribute('tabindex');
      expect(verticalBar).toHaveClass('disabled');
      expect(verticalBar).toHaveAttribute('aria-disabled', 'true');
      expect(verticalBar).not.toHaveAttribute('tabindex');
      expect(getThumb('vertical')).toHaveStyle({ height: '200px' });
      expect(getContent()).not.toHaveClass(
        'ion-scroll-area__content--horizontal'
      );
    });

    it.each([
      ['vertical', true, false],
      ['horizontal', false, true],
      ['both', true, true],
    ] as const)(
      'renders the expected bars and makes viewport focusable when axes is %s',
      (axes, expectVert, expectHoriz) => {
        fixture.componentRef.setInput('axes', axes);
        setupViewport({
          clientHeight: 220,
          scrollHeight: 600,
          clientWidth: 320,
          scrollWidth: 900,
        });

        expect(getViewport()).toHaveAttribute('tabindex', '0');
        expect(Boolean(getBar('vertical'))).toBe(expectVert);
        expect(Boolean(getBar('horizontal'))).toBe(expectHoriz);
      }
    );

    it('applies corner offset and inset deduction when both scrollbars are visible', () => {
      setupViewport({
        clientHeight: 220,
        scrollHeight: 440,
        clientWidth: 320,
        scrollWidth: 640,
      });

      expect(getBar('vertical')).toHaveClass(
        'ion-scroll-area__scrollbar--corner'
      );
      expect(getBar('horizontal')).toHaveClass(
        'ion-scroll-area__scrollbar--corner'
      );
      expect(getThumb('vertical')).toHaveStyle({ height: '100px' });
      expect(getThumb('horizontal')).toHaveStyle({ width: '150px' });
    });

    it('reserves 24px viewport padding per visible axis only when reserveSpace is true', () => {
      fixture.componentRef.setInput('reserveSpace', true);
      const viewport = setupViewport({ scrollHeight: 600 });

      expect(viewport).toHaveClass(
        'ion-scroll-area__viewport--reserve-vertical'
      );
      expect(viewport).not.toHaveClass(
        'ion-scroll-area__viewport--reserve-horizontal'
      );
    });
  });

  describe('Proportional thumb sizing, rAF observers, and scroll sync', () => {
    it('sizes thumb proportionally and syncs transform and ionOnScroll on native scroll', () => {
      const scrollSpy = jest.fn();
      component.ionOnScroll.subscribe(scrollSpy);

      const viewport = setupViewport({ scrollHeight: 832 });
      const thumb = getThumb('vertical')!;
      expect(thumb).toHaveStyle({
        height: '50px',
        transform: 'translate3d(0, 0px, 0)',
      });

      viewport.scrollTop = 312;
      viewport.dispatchEvent(new Event('scroll'));
      fixture.detectChanges();

      expect(thumb).toHaveStyle({ transform: 'translate3d(0, 75px, 0)' });
      expect(scrollSpy).toHaveBeenCalledWith({
        scrollTop: 312,
        scrollLeft: 0,
        maxScrollTop: 624,
        maxScrollLeft: 0,
      });
    });

    it('respects minThumbSize when scrollable content is very large', () => {
      fixture.componentRef.setInput('minThumbSize', 24);
      setupViewport({ scrollHeight: 25000 });
      expect(getThumb('vertical')).toHaveStyle({ height: '24px' });
    });

    it('coalesces ResizeObserver and MutationObserver triggers into one rAF update', () => {
      const updateSpy = jest.spyOn(component, 'updateMetrics');
      const viewport = getViewport();
      setViewportMetrics(viewport, { ...BASE_DIMS, scrollHeight: 416 });

      resizeCallbacks.forEach((cb) => cb([], {} as ResizeObserver));
      mutationCallbacks.forEach((cb) => cb([], {} as MutationObserver));
      expect(updateSpy).not.toHaveBeenCalled();

      flushRaf();
      fixture.detectChanges();
      expect(updateSpy).toHaveBeenCalledTimes(1);
      expect(getThumb('vertical')).toHaveStyle({ height: '100px' });

      setViewportMetrics(viewport, { scrollHeight: 180 });
      mutationCallbacks.forEach((cb) => cb([], {} as MutationObserver));
      flushRaf();
      fixture.detectChanges();
      expect(getBar('vertical')).toBeNull();
    });
  });

  describe('Pointer interactions (drag, window blur, track page jump, button filter)', () => {
    it('scrolls proportionally while dragging the vertical thumb and clamps to bounds', () => {
      const viewport = setupViewport({ scrollHeight: 832 });
      const bar = getBar('vertical')!;

      firePointer(getThumb('vertical')!, 'pointerdown', { clientY: 10 });
      fixture.detectChanges();
      expect(bar).toHaveClass('dragging');
      expect(bar).not.toHaveClass('focused');

      firePointer(document, 'pointermove', { clientY: 85 });
      expect(viewport.scrollTop).toBe(312);

      firePointer(document, 'pointermove', { clientY: 5000 });
      expect(viewport.scrollTop).toBe(624);

      firePointer(document, 'pointermove', { clientY: -5000 });
      expect(viewport.scrollTop).toBe(0);

      firePointer(document, 'pointerup');
      fixture.detectChanges();
      expect(bar).not.toHaveClass('dragging');
      expect(bar).not.toHaveClass('focused');
    });

    it('cancels active thumb drag when the window loses focus', () => {
      const viewport = setupViewport({ scrollHeight: 832 });
      const bar = getBar('vertical')!;

      firePointer(getThumb('vertical')!, 'pointerdown', { clientY: 10 });
      fixture.detectChanges();
      expect(bar).toHaveClass('dragging');

      window.dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      expect(bar).not.toHaveClass('dragging');

      firePointer(document, 'pointermove', { clientY: 120 });
      expect(viewport.scrollTop).toBe(0);
    });

    it('drags horizontal thumb and jumps by page on vertical and horizontal track clicks', () => {
      const viewport = setupViewport({
        clientHeight: 200,
        scrollHeight: 1000,
        clientWidth: 320,
        scrollWidth: 960,
      });

      const vBar = getBar('vertical')!;
      const hBar = getBar('horizontal')!;

      firePointer(getThumb('horizontal')!, 'pointerdown', { clientX: 20 });
      firePointer(document, 'pointermove', { clientX: 120 });
      expect(viewport.scrollLeft).toBe(320);
      firePointer(document, 'pointerup');

      jest
        .spyOn(hBar, 'getBoundingClientRect')
        .mockReturnValue({ left: 4, top: 188 } as DOMRect);
      firePointer(hBar, 'pointerdown', { clientX: 14 });
      expect(viewport.scrollLeft).toBe(32);

      jest
        .spyOn(vBar, 'getBoundingClientRect')
        .mockReturnValue({ top: 4, left: 288 } as DOMRect);
      firePointer(vBar, 'pointerdown', { clientY: 160 });
      expect(viewport.scrollTop).toBe(180);

      firePointer(vBar, 'pointerdown', { clientY: 6 });
      expect(viewport.scrollTop).toBe(0);
    });

    it('ignores non-primary mouse button clicks on track and thumb', () => {
      const viewport = setupViewport({ scrollHeight: 800, scrollTop: 50 });

      firePointer(getThumb('vertical')!, 'pointerdown', {
        clientY: 10,
        button: MOUSE_BUTTONS.RIGHT,
      });
      firePointer(getBar('vertical')!, 'pointerdown', {
        clientY: 180,
        button: MOUSE_BUTTONS.RIGHT,
      });

      expect(component.draggingDirection()).toBeNull();
      expect(viewport.scrollTop).toBe(50);
    });
  });

  describe('Per-bar focus, keyboard navigation, ARIA, disabled state, and native scroll', () => {
    it('manages keyboard focus independently on each scrollbar track', () => {
      setupViewport({
        clientHeight: 220,
        scrollHeight: 800,
        clientWidth: 320,
        scrollWidth: 900,
      });

      const verticalBar = getBar('vertical')!;
      const horizontalBar = getBar('horizontal')!;

      verticalBar.focus();
      fixture.detectChanges();
      expect(verticalBar).toHaveClass('focused');
      expect(horizontalBar).not.toHaveClass('focused');

      horizontalBar.focus();
      fixture.detectChanges();
      expect(verticalBar).not.toHaveClass('focused');
      expect(horizontalBar).toHaveClass('focused');

      horizontalBar.blur();
      fixture.detectChanges();
      expect(horizontalBar).not.toHaveClass('focused');
    });

    it.each([
      ['vertical', 'ArrowDown', 100, 140],
      ['vertical', 'ArrowUp', 100, 60],
      ['vertical', 'PageDown', 100, 280],
      ['vertical', 'PageUp', 300, 120],
      ['vertical', 'End', 100, 800],
      ['vertical', 'Home', 300, 0],
      ['vertical', 'ArrowRight', 100, 100],
      ['horizontal', 'ArrowRight', 100, 140],
      ['horizontal', 'ArrowLeft', 100, 60],
    ] as const)(
      'handles %s bar keydown %s from %i to %i',
      (axis, key, startPos, expectedPos) => {
        const viewport = setupViewport({
          clientHeight: 200,
          scrollHeight: 1000,
          scrollTop: axis === 'vertical' ? startPos : 0,
          clientWidth: 300,
          scrollWidth: 900,
          scrollLeft: axis === 'horizontal' ? startPos : 0,
        });

        const bar = getBar(axis)!;
        bar.focus();
        bar.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));

        expect(
          axis === 'vertical' ? viewport.scrollTop : viewport.scrollLeft
        ).toBe(expectedPos);
      }
    );

    it('synchronizes host data-testid, role="scrollbar", Portuguese aria-labels, and ARIA values', () => {
      fixture.componentRef.setInput('id', 'orders-table');
      const viewport = setupViewport({
        clientHeight: 200,
        scrollHeight: 1000,
        clientWidth: 300,
        scrollWidth: 900,
      });

      const verticalBar = getBar('vertical')!;
      const horizontalBar = getBar('horizontal')!;

      expect(fixture.nativeElement).toHaveAttribute(
        'data-testid',
        'ion-scroll-area-orders-table'
      );
      expect(verticalBar).toHaveAttribute('role', 'scrollbar');
      expect(verticalBar).toHaveAttribute('aria-orientation', 'vertical');
      expect(verticalBar).toHaveAttribute(
        'aria-label',
        'Barra de rolagem vertical'
      );
      expect(verticalBar).toHaveAttribute(
        'aria-controls',
        'orders-table-viewport'
      );
      expect(verticalBar).toHaveAttribute('aria-valuemin', '0');
      expect(verticalBar).toHaveAttribute('aria-valuemax', '800');
      expect(verticalBar).toHaveAttribute('aria-valuenow', '0');
      expect(verticalBar).not.toHaveAttribute('aria-disabled');
      expect(horizontalBar).toHaveAttribute(
        'aria-label',
        'Barra de rolagem horizontal'
      );

      viewport.scrollTop = 320;
      viewport.scrollLeft = 150;
      viewport.dispatchEvent(new Event('scroll'));
      fixture.detectChanges();

      expect(verticalBar).toHaveAttribute('aria-valuenow', '320');
      expect(horizontalBar).toHaveAttribute('aria-valuenow', '150');
    });

    it('locks scrolling, clears focus, and sets aria-disabled when disabled is true', () => {
      const viewport = setupViewport({ scrollHeight: 800, scrollTop: 120 });
      const verticalBar = getBar('vertical')!;

      verticalBar.focus();
      fixture.detectChanges();
      expect(verticalBar).toHaveClass('focused');

      fixture.componentRef.setInput('disabled', true);
      fixture.detectChanges();

      expect(viewport).toHaveClass('disabled');
      expect(viewport).not.toHaveAttribute('tabindex');
      expect(verticalBar).toHaveClass('disabled');
      expect(verticalBar).not.toHaveClass('focused');
      expect(verticalBar).toHaveAttribute('aria-disabled', 'true');
      expect(verticalBar).not.toHaveAttribute('tabindex');

      verticalBar.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      expect(viewport.scrollTop).toBe(120);
    });

    it('preserves native wheel and touch scrolling on the viewport', () => {
      const viewport = getViewport();
      const wheel = new Event('wheel', { bubbles: true, cancelable: true });
      const touch = new Event('touchmove', { bubbles: true, cancelable: true });

      viewport.dispatchEvent(wheel);
      viewport.dispatchEvent(touch);

      expect(wheel.defaultPrevented).toBe(false);
      expect(touch.defaultPrevented).toBe(false);
    });
  });
});