import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ScrollAreaConfig, ScrollAreaEvent } from '../core/types/scroll-area';
import { IonScrollAreaComponent } from './scroll-area.component';

interface ViewportDimensions {
  clientHeight?: number;
  scrollHeight?: number;
  scrollTop?: number;
  clientWidth?: number;
  scrollWidth?: number;
  scrollLeft?: number;
}

function mockViewportGeometry(
  viewport: HTMLElement,
  initial: ViewportDimensions = {}
): void {
  const state = {
    clientHeight: initial.clientHeight ?? 208,
    scrollHeight: initial.scrollHeight ?? 832,
    scrollTop: initial.scrollTop ?? 0,
    clientWidth: initial.clientWidth ?? 308,
    scrollWidth: initial.scrollWidth ?? 908,
    scrollLeft: initial.scrollLeft ?? 0,
  };

  Object.defineProperties(viewport, {
    clientHeight: {
      configurable: true,
      get: () => state.clientHeight,
      set: (v: number) => {
        state.clientHeight = v;
      },
    },
    scrollHeight: {
      configurable: true,
      get: () => state.scrollHeight,
      set: (v: number) => {
        state.scrollHeight = v;
      },
    },
    scrollTop: {
      configurable: true,
      get: () => state.scrollTop,
      set: (v: number) => {
        state.scrollTop = v;
      },
    },
    clientWidth: {
      configurable: true,
      get: () => state.clientWidth,
      set: (v: number) => {
        state.clientWidth = v;
      },
    },
    scrollWidth: {
      configurable: true,
      get: () => state.scrollWidth,
      set: (v: number) => {
        state.scrollWidth = v;
      },
    },
    scrollLeft: {
      configurable: true,
      get: () => state.scrollLeft,
      set: (v: number) => {
        state.scrollLeft = v;
      },
    },
  });
}

function createPointerEvent(
  type: string,
  init: MouseEventInit = {}
): PointerEvent {
  const eventInit: MouseEventInit = {
    bubbles: true,
    cancelable: true,
    button: 0,
    ...init,
  };
  if (typeof PointerEvent === 'function') {
    return new PointerEvent(type, eventInit);
  }
  return new MouseEvent(type, eventInit) as unknown as PointerEvent;
}

@Component({
  standalone: true,
  imports: [IonScrollAreaComponent],
  template: `
    <ion-scroll-area id="projected">
      <p data-testid="projected-item">Conteúdo projetado</p>
    </ion-scroll-area>
  `,
})
class TestHostComponent {}

describe('IonScrollAreaComponent', () => {
  let fixture: ComponentFixture<IonScrollAreaComponent>;
  let component: IonScrollAreaComponent;
  let hostEl: HTMLElement;
  let viewportEl: HTMLDivElement;

  const getBar = (direction: 'vertical' | 'horizontal'): HTMLElement | null =>
    hostEl.querySelector(`[data-testid="ion-scroll-area-bar-${direction}"]`);

  const getThumb = (direction: 'vertical' | 'horizontal'): HTMLElement | null =>
    hostEl.querySelector(`[data-testid="ion-scroll-area-thumb-${direction}"]`);

  const syncGeometry = (dims: ViewportDimensions = {}): void => {
    mockViewportGeometry(viewportEl, dims);
    component.updateMetrics();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IonScrollAreaComponent, TestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IonScrollAreaComponent);
    component = fixture.componentInstance;
    hostEl = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();

    viewportEl = hostEl.querySelector(
      '[data-testid="ion-scroll-area-viewport"]'
    ) as HTMLDivElement;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('projects content and builds custom testid and viewport id when id is provided', () => {
    const hostFixture = TestBed.createComponent(TestHostComponent);
    hostFixture.detectChanges();

    const scrollDebug = hostFixture.debugElement.query(
      By.directive(IonScrollAreaComponent)
    );
    const projectedHost = scrollDebug.nativeElement as HTMLElement;
    const projectedViewport = projectedHost.querySelector(
      '[data-testid="ion-scroll-area-viewport"]'
    );

    expect(projectedHost.getAttribute('data-testid')).toBe(
      'ion-scroll-area-projected'
    );
    expect(projectedViewport?.getAttribute('id')).toBe('projected-viewport');
    expect(
      projectedHost.querySelector('[data-testid="projected-item"]')?.textContent
    ).toContain('Conteúdo projetado');
  });

  it('renders scrollbars according to axes and applies corner class when both overflow', () => {
    syncGeometry();

    const vBar = getBar('vertical');
    const hBar = getBar('horizontal');
    expect(vBar).not.toBeNull();
    expect(hBar).not.toBeNull();
    expect(
      vBar?.classList.contains('ion-scroll-area__scrollbar--corner')
    ).toBe(true);
    expect(
      hBar?.classList.contains('ion-scroll-area__scrollbar--corner')
    ).toBe(true);

    fixture.componentRef.setInput('axes', 'vertical');
    fixture.detectChanges();

    expect(getBar('vertical')).not.toBeNull();
    expect(getBar('horizontal')).toBeNull();
    expect(
      viewportEl.classList.contains('ion-scroll-area__viewport--vertical')
    ).toBe(true);
    expect(
      viewportEl.classList.contains('ion-scroll-area__viewport--horizontal')
    ).toBe(false);

    fixture.componentRef.setInput('axes', 'horizontal');
    fixture.detectChanges();

    expect(getBar('vertical')).toBeNull();
    expect(getBar('horizontal')).not.toBeNull();
  });

  it('hides bars when content fits with overflowBehavior="hide" and shows disabled bars with "disabled"', () => {
    syncGeometry({
      clientHeight: 200,
      scrollHeight: 200,
      clientWidth: 300,
      scrollWidth: 300,
    });

    expect(getBar('vertical')).toBeNull();
    expect(getBar('horizontal')).toBeNull();
    expect(viewportEl.getAttribute('role')).toBeNull();
    expect(viewportEl.getAttribute('tabindex')).toBeNull();

    fixture.componentRef.setInput('overflowBehavior', 'disabled');
    fixture.detectChanges();

    const vBar = getBar('vertical');
    expect(vBar).not.toBeNull();
    expect(vBar?.classList.contains('disabled')).toBe(true);
    expect(vBar?.getAttribute('aria-disabled')).toBe('true');
    expect(vBar?.getAttribute('tabindex')).toBeNull();
    expect(viewportEl.getAttribute('role')).toBeNull();
  });

  it('applies reserveSpace classes to viewport and scrollbar only when enabled', () => {
    syncGeometry();

    expect(
      viewportEl.classList.contains(
        'ion-scroll-area__viewport--reserve-vertical'
      )
    ).toBe(false);
    expect(
      getBar('vertical')?.classList.contains(
        'ion-scroll-area__scrollbar--reserve'
      )
    ).toBe(false);

    fixture.componentRef.setInput('reserveSpace', true);
    fixture.detectChanges();

    expect(
      viewportEl.classList.contains(
        'ion-scroll-area__viewport--reserve-vertical'
      )
    ).toBe(true);
    expect(
      viewportEl.classList.contains(
        'ion-scroll-area__viewport--reserve-horizontal'
      )
    ).toBe(true);
    expect(
      getBar('vertical')?.classList.contains(
        'ion-scroll-area__scrollbar--reserve'
      )
    ).toBe(true);
  });

  it('sets region ARIA attributes, custom labels, and debounces aria-valuenow updates on scroll', () => {
    jest.useFakeTimers();
    fixture.componentRef.setInput('axes', 'vertical');
    fixture.componentRef.setInput('aria-label', 'Lista de itens');
    fixture.componentRef.setInput('verticalAriaLabel', 'Barra vertical');
    syncGeometry({ clientHeight: 208, scrollHeight: 832, scrollTop: 0 });

    const vBar = getBar('vertical')!;
    expect(viewportEl.getAttribute('role')).toBe('region');
    expect(viewportEl.getAttribute('aria-label')).toBe('Lista de itens');
    expect(vBar.getAttribute('aria-controls')).toBe(viewportEl.id);
    expect(vBar.getAttribute('aria-label')).toBe('Barra vertical');
    expect(vBar.getAttribute('aria-valuenow')).toBe('0');

    fixture.componentRef.setInput('aria-labelledby', 'titulo-externo');
    fixture.detectChanges();
    expect(viewportEl.getAttribute('aria-labelledby')).toBe('titulo-externo');
    expect(viewportEl.getAttribute('aria-label')).toBeNull();

    const emitted: ScrollAreaEvent[] = [];
    component.ionOnScroll.subscribe((evt) => emitted.push(evt));

    viewportEl.scrollTop = 312;
    viewportEl.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();

    expect(emitted).toEqual([
      {
        scrollTop: 312,
        scrollLeft: 0,
        maxScrollTop: 624,
        maxScrollLeft: 600,
      },
    ]);
    // ARIA value remains debounced until ariaAnnounceDelay elapses
    expect(vBar.getAttribute('aria-valuenow')).toBe('0');

    jest.advanceTimersByTime(ScrollAreaConfig.ariaAnnounceDelay);
    fixture.detectChanges();

    expect(vBar.getAttribute('aria-valuenow')).toBe('50');
    expect(vBar.getAttribute('aria-valuetext')).toBe('50%');
  });

  it('handles keyboard navigation on focused scrollbar and ignores modifier shortcuts', () => {
    fixture.componentRef.setInput('axes', 'horizontal');
    syncGeometry({ clientWidth: 200, scrollWidth: 1000, scrollLeft: 120 });

    const hBar = getBar('horizontal')!;
    hBar.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(hBar.classList.contains('focused')).toBe(true);

    const altLeft = new KeyboardEvent('keydown', {
      key: 'ArrowLeft',
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    hBar.dispatchEvent(altLeft);
    expect(altLeft.defaultPrevented).toBe(false);
    expect(viewportEl.scrollLeft).toBe(120);

    const arrowRight = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      bubbles: true,
      cancelable: true,
    });
    hBar.dispatchEvent(arrowRight);
    expect(arrowRight.defaultPrevented).toBe(true);
    expect(viewportEl.scrollLeft).toBe(120 + ScrollAreaConfig.keyboardStep);

    hBar.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'End',
        bubbles: true,
        cancelable: true,
      })
    );
    expect(viewportEl.scrollLeft).toBe(800);

    hBar.dispatchEvent(new FocusEvent('blur'));
    fixture.detectChanges();
    expect(hBar.classList.contains('focused')).toBe(false);
  });

  it('scrolls by page on track pointerdown and ignores non-primary buttons', () => {
    fixture.componentRef.setInput('axes', 'vertical');
    fixture.componentRef.setInput('pageScrollFactor', 0.9);
    syncGeometry({ clientHeight: 200, scrollHeight: 1000, scrollTop: 0 });

    const vBar = getBar('vertical')!;
    jest
      .spyOn(vBar, 'getBoundingClientRect')
      .mockReturnValue({ top: 4, left: 0 } as DOMRect);

    vBar.dispatchEvent(
      createPointerEvent('pointerdown', { button: 2, clientY: 150 })
    );
    expect(viewportEl.scrollTop).toBe(0);

    const trackClick = createPointerEvent('pointerdown', {
      button: 0,
      clientY: 150,
    });
    vBar.dispatchEvent(trackClick);
    fixture.detectChanges();

    expect(trackClick.defaultPrevented).toBe(true);
    expect(viewportEl.scrollTop).toBe(180);
    // Pointer focus suppresses keyboard focus ring until a key is pressed
    expect(vBar.classList.contains('focused')).toBe(false);
  });

  it('drags the thumb with pointer events and stops active drag if disabled', () => {
    fixture.componentRef.setInput('axes', 'vertical');
    syncGeometry({ clientHeight: 208, scrollHeight: 832, scrollTop: 0 });

    const vBar = getBar('vertical')!;
    const vThumb = getThumb('vertical')!;

    // trackSize = 200, thumbSize = 50 -> maxOffset = 150, maxScroll = 624
    vThumb.dispatchEvent(
      createPointerEvent('pointerdown', { button: 0, clientY: 10 })
    );
    fixture.detectChanges();

    expect(hostEl.classList.contains('dragging')).toBe(true);
    expect(vBar.classList.contains('dragging')).toBe(true);

    document.dispatchEvent(createPointerEvent('pointermove', { clientY: 85 }));
    fixture.detectChanges();

    expect(viewportEl.scrollTop).toBe(312);

    document.dispatchEvent(createPointerEvent('pointerup'));
    fixture.detectChanges();

    expect(hostEl.classList.contains('dragging')).toBe(false);
    expect(vBar.classList.contains('dragging')).toBe(false);
    expect(vBar.getAttribute('aria-valuenow')).toBe('50');

    // Start another drag and disable the component mid-drag
    vThumb.dispatchEvent(
      createPointerEvent('pointerdown', { button: 0, clientY: 85 })
    );
    fixture.detectChanges();
    expect(hostEl.classList.contains('dragging')).toBe(true);

    vBar.focus();
    component.handleBarFocus('vertical');
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    expect(hostEl.classList.contains('disabled')).toBe(true);
    expect(hostEl.classList.contains('dragging')).toBe(false);
    expect(document.activeElement).not.toBe(vBar);
  });

  it('forwards wheel events on the scrollbar to the viewport and respects overscrollBehavior', () => {
    fixture.componentRef.setInput('axes', 'vertical');
    syncGeometry({ clientHeight: 240, scrollHeight: 1200, scrollTop: 900 });

    const vBar = getBar('vertical')!;

    const scrollDown = new WheelEvent('wheel', {
      deltaY: 60,
      bubbles: true,
      cancelable: true,
    });
    vBar.dispatchEvent(scrollDown);
    expect(viewportEl.scrollTop).toBe(960);
    expect(scrollDown.defaultPrevented).toBe(true);

    // At bottom boundary with default overscrollBehavior="contain", preventDefault stays true
    const atLimitContain = new WheelEvent('wheel', {
      deltaY: 60,
      bubbles: true,
      cancelable: true,
    });
    vBar.dispatchEvent(atLimitContain);
    expect(atLimitContain.defaultPrevented).toBe(true);

    // With overscrollBehavior="auto", boundary wheel events are released to the page
    fixture.componentRef.setInput('overscrollBehavior', 'auto');
    fixture.detectChanges();

    const atLimitAuto = new WheelEvent('wheel', {
      deltaY: 60,
      bubbles: true,
      cancelable: true,
    });
    vBar.dispatchEvent(atLimitAuto);
    expect(atLimitAuto.defaultPrevented).toBe(false);
  });
});