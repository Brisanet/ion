import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  IonScrollAreaAxes,
  IonScrollAreaAxis,
  IonScrollAreaNoOverflowBehavior,
  IonScrollAreaScrollEvent,
  IonScrollAreaTheme,
} from '../core/types/scroll-area';

const SCROLLBAR_THICKNESS_PX = 8;
const SCROLLBAR_MIN_HIT_AREA_PX = 24;
const OVERFLOW_TOLERANCE_PX = 1;
const KEYBOARD_STEP_PX = 40;

type FocusModality = 'keyboard' | 'pointer' | null;

interface ScrollViewportMetrics {
  clientHeight: number;
  scrollHeight: number;
  scrollTop: number;
  clientWidth: number;
  scrollWidth: number;
  scrollLeft: number;
}

interface ActiveDragState {
  axis: IonScrollAreaAxis;
  startPointer: number;
  startScroll: number;
}

@Component({
  selector: 'ion-scroll-area',
  templateUrl: './scroll-area.component.html',
  styleUrls: ['./scroll-area.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'data-testid': 'ion-scroll-area',
    '[class.ion-scroll-area--blue]': "theme() === 'blue'",
    '[class.ion-scroll-area--orange]': "theme() === 'orange'",
    '[class.ion-scroll-area--disabled]': 'disabled()',
    '[class.ion-scroll-area--dragging]': 'draggingAxis() !== null',
    '[attr.disabled]': 'disabled() ? true : null',
  },
})
export class IonScrollAreaComponent {
  private static nextInstanceId = 0;

  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly instanceId = ++IonScrollAreaComponent.nextInstanceId;

  id = input<string>();
  axes = input<IonScrollAreaAxes>('both');
  theme = input<IonScrollAreaTheme>('blue');
  disabled = input<boolean>(false);
  noOverflowBehavior = input<IonScrollAreaNoOverflowBehavior>('hide');
  minThumbSize = input<number>(SCROLLBAR_MIN_HIT_AREA_PX);
  pageScrollFactor = input<number>(0.9);
  viewportTabIndex = input<number | null>(0);
  barTabIndex = input<number | null>(0);
  verticalBarAriaLabel = input<string>('Barra de rolagem vertical');
  horizontalBarAriaLabel = input<string>('Barra de rolagem horizontal');

  ionOnScroll = output<IonScrollAreaScrollEvent>();

  private readonly viewportRef =
    viewChild<ElementRef<HTMLDivElement>>('viewport');
  private readonly contentRef =
    viewChild<ElementRef<HTMLDivElement>>('content');
  private readonly verticalTrackRef =
    viewChild<ElementRef<HTMLDivElement>>('verticalTrack');
  private readonly horizontalTrackRef =
    viewChild<ElementRef<HTMLDivElement>>('horizontalTrack');

  private readonly metrics = signal<ScrollViewportMetrics>({
    clientHeight: 0,
    scrollHeight: 0,
    scrollTop: 0,
    clientWidth: 0,
    scrollWidth: 0,
    scrollLeft: 0,
  });

  readonly viewportId = computed(() =>
    this.id()
      ? `${this.id()}-viewport`
      : `ion-scroll-area-viewport-${this.instanceId}`
  );

  readonly focusedAxis = signal<IonScrollAreaAxis | null>(null);
  readonly focusModality = signal<FocusModality>(null);
  readonly draggingAxis = signal<IonScrollAreaAxis | null>(null);

  readonly canScrollVertical = computed(
    () => this.axes() === 'vertical' || this.axes() === 'both'
  );
  readonly canScrollHorizontal = computed(
    () => this.axes() === 'horizontal' || this.axes() === 'both'
  );

  readonly hasVerticalOverflow = computed(() => {
    const { scrollHeight, clientHeight } = this.metrics();
    return (
      this.canScrollVertical() &&
      clientHeight > 0 &&
      scrollHeight - clientHeight > OVERFLOW_TOLERANCE_PX
    );
  });

  readonly hasHorizontalOverflow = computed(() => {
    const { scrollWidth, clientWidth } = this.metrics();
    return (
      this.canScrollHorizontal() &&
      clientWidth > 0 &&
      scrollWidth - clientWidth > OVERFLOW_TOLERANCE_PX
    );
  });

  readonly showVerticalBar = computed(
    () =>
      this.canScrollVertical() &&
      (this.hasVerticalOverflow() || this.noOverflowBehavior() === 'disabled')
  );

  readonly showHorizontalBar = computed(
    () =>
      this.canScrollHorizontal() &&
      (this.hasHorizontalOverflow() || this.noOverflowBehavior() === 'disabled')
  );

  readonly hasBothBars = computed(
    () => this.showVerticalBar() && this.showHorizontalBar()
  );

  readonly isVerticalBarDisabled = computed(
    () => this.disabled() || !this.hasVerticalOverflow()
  );

  readonly isHorizontalBarDisabled = computed(
    () => this.disabled() || !this.hasHorizontalOverflow()
  );

  readonly isVerticalKeyboardFocused = computed(
    () =>
      !this.isVerticalBarDisabled() &&
      this.focusedAxis() === 'vertical' &&
      this.focusModality() === 'keyboard'
  );

  readonly isHorizontalKeyboardFocused = computed(
    () =>
      !this.isHorizontalBarDisabled() &&
      this.focusedAxis() === 'horizontal' &&
      this.focusModality() === 'keyboard'
  );

  readonly showVerticalFocusRing = computed(
    () =>
      !this.isVerticalBarDisabled() &&
      (this.isVerticalKeyboardFocused() || this.draggingAxis() === 'vertical')
  );

  readonly showHorizontalFocusRing = computed(
    () =>
      !this.isHorizontalBarDisabled() &&
      (this.isHorizontalKeyboardFocused() ||
        this.draggingAxis() === 'horizontal')
  );

  readonly showVerticalFocusState = computed(() =>
    this.showVerticalFocusRing()
  );
  readonly showHorizontalFocusState = computed(() =>
    this.showHorizontalFocusRing()
  );

  readonly maxScrollTop = computed(() => {
    const { scrollHeight, clientHeight } = this.metrics();
    return this.hasVerticalOverflow()
      ? Math.max(0, Math.round(scrollHeight - clientHeight))
      : 0;
  });

  readonly maxScrollLeft = computed(() => {
    const { scrollWidth, clientWidth } = this.metrics();
    return this.hasHorizontalOverflow()
      ? Math.max(0, Math.round(scrollWidth - clientWidth))
      : 0;
  });

  readonly ariaValueNowVertical = computed(() => {
    const { scrollTop } = this.metrics();
    return this.clamp(Math.round(scrollTop), 0, this.maxScrollTop());
  });

  readonly ariaValueNowHorizontal = computed(() => {
    const { scrollLeft } = this.metrics();
    return this.clamp(Math.round(scrollLeft), 0, this.maxScrollLeft());
  });

  readonly verticalTrackSize = computed(() => {
    const { clientHeight } = this.metrics();
    const cornerDeduction = this.hasBothBars() ? SCROLLBAR_THICKNESS_PX : 0;
    return Math.max(0, clientHeight - cornerDeduction);
  });

  readonly horizontalTrackSize = computed(() => {
    const { clientWidth } = this.metrics();
    const cornerDeduction = this.hasBothBars() ? SCROLLBAR_THICKNESS_PX : 0;
    return Math.max(0, clientWidth - cornerDeduction);
  });

  readonly verticalThumbSize = computed(() => {
    if (!this.showVerticalBar()) {
      return 0;
    }
    const { clientHeight, scrollHeight } = this.metrics();
    return this.calculateThumbSize(
      clientHeight,
      scrollHeight,
      this.verticalTrackSize()
    );
  });

  readonly horizontalThumbSize = computed(() => {
    if (!this.showHorizontalBar()) {
      return 0;
    }
    const { clientWidth, scrollWidth } = this.metrics();
    return this.calculateThumbSize(
      clientWidth,
      scrollWidth,
      this.horizontalTrackSize()
    );
  });

  readonly verticalThumbOffset = computed(() => {
    if (!this.showVerticalBar() || !this.hasVerticalOverflow()) {
      return 0;
    }
    const { clientHeight, scrollHeight, scrollTop } = this.metrics();
    const maxScroll = Math.max(0, scrollHeight - clientHeight);
    const maxOffset = Math.max(
      0,
      this.verticalTrackSize() - this.verticalThumbSize()
    );
    return this.calculateThumbOffset(scrollTop, maxScroll, maxOffset);
  });

  readonly horizontalThumbOffset = computed(() => {
    if (!this.showHorizontalBar() || !this.hasHorizontalOverflow()) {
      return 0;
    }
    const { clientWidth, scrollWidth, scrollLeft } = this.metrics();
    const maxScroll = Math.max(0, scrollWidth - clientWidth);
    const maxOffset = Math.max(
      0,
      this.horizontalTrackSize() - this.horizontalThumbSize()
    );
    return this.calculateThumbOffset(scrollLeft, maxScroll, maxOffset);
  });

  private activeDrag: ActiveDragState | null = null;
  private pendingPointerFocus = false;
  private resizeObserver: ResizeObserver | null = null;
  private mutationObserver: MutationObserver | null = null;

  private readonly boundPointerMove = (event: PointerEvent): void =>
    this.onDocumentPointerMove(event);
  private readonly boundPointerUp = (): void => this.stopDragging();
  private readonly boundWindowResize = (): void => this.updateMetrics();

  constructor() {
    afterNextRender(() => {
      this.setupObservers();
      this.updateMetrics();
    });

    effect(() => {
      if (this.disabled()) {
        this.blurActiveBar();
        this.stopDragging();
        this.focusedAxis.set(null);
        this.focusModality.set(null);
        return;
      }

      const currentFocus = this.focusedAxis();
      if (
        currentFocus === 'vertical' &&
        (!this.showVerticalBar() || this.isVerticalBarDisabled())
      ) {
        this.focusedAxis.set(null);
        this.focusModality.set(null);
      } else if (
        currentFocus === 'horizontal' &&
        (!this.showHorizontalBar() || this.isHorizontalBarDisabled())
      ) {
        this.focusedAxis.set(null);
        this.focusModality.set(null);
      }
    });

    this.destroyRef.onDestroy(() => {
      this.stopDragging();
      this.teardownObservers();
    });
  }

  updateMetrics(): void {
    const viewport = this.viewportRef()?.nativeElement;
    if (!viewport) {
      return;
    }

    this.metrics.set({
      clientHeight: viewport.clientHeight,
      scrollHeight: viewport.scrollHeight,
      scrollTop: viewport.scrollTop,
      clientWidth: viewport.clientWidth,
      scrollWidth: viewport.scrollWidth,
      scrollLeft: viewport.scrollLeft,
    });
  }

  onViewportScroll(): void {
    const viewport = this.viewportRef()?.nativeElement;
    if (!viewport) {
      return;
    }

    this.updateMetrics();

    this.ionOnScroll.emit({
      scrollTop: viewport.scrollTop,
      scrollLeft: viewport.scrollLeft,
      maxScrollTop: Math.max(0, viewport.scrollHeight - viewport.clientHeight),
      maxScrollLeft: Math.max(0, viewport.scrollWidth - viewport.clientWidth),
    });
  }

  onBarFocus(axis: IonScrollAreaAxis): void {
    if (this.isAxisDisabled(axis)) {
      return;
    }
    this.focusedAxis.set(axis);
    this.focusModality.set(this.pendingPointerFocus ? 'pointer' : 'keyboard');
  }

  onBarBlur(event: FocusEvent, axis: IonScrollAreaAxis): void {
    const trackEl = this.getTrackElement(axis);
    const nextTarget = event.relatedTarget as Node | null;
    if (trackEl && nextTarget && trackEl.contains(nextTarget)) {
      return;
    }

    if (this.focusedAxis() === axis) {
      this.focusedAxis.set(null);
      this.focusModality.set(null);
    }
  }

  onBarKeydown(event: KeyboardEvent, axis: IonScrollAreaAxis): void {
    if (this.isAxisDisabled(axis)) {
      return;
    }

    const viewport = this.viewportRef()?.nativeElement;
    if (!viewport) {
      return;
    }

    const clientSize =
      axis === 'vertical' ? viewport.clientHeight : viewport.clientWidth;
    const pageStep = clientSize * this.pageScrollFactor();
    const maxScroll =
      axis === 'vertical'
        ? Math.max(0, viewport.scrollHeight - viewport.clientHeight)
        : Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const current =
      axis === 'vertical' ? viewport.scrollTop : viewport.scrollLeft;

    let next: number | null = null;

    if (axis === 'vertical') {
      switch (event.key) {
        case 'ArrowDown':
          next = current + KEYBOARD_STEP_PX;
          break;
        case 'ArrowUp':
          next = current - KEYBOARD_STEP_PX;
          break;
        case 'PageDown':
          next = current + pageStep;
          break;
        case 'PageUp':
          next = current - pageStep;
          break;
        case 'Home':
          next = 0;
          break;
        case 'End':
          next = maxScroll;
          break;
      }
    } else {
      switch (event.key) {
        case 'ArrowRight':
          next = current + KEYBOARD_STEP_PX;
          break;
        case 'ArrowLeft':
          next = current - KEYBOARD_STEP_PX;
          break;
        case 'PageDown':
          next = current + pageStep;
          break;
        case 'PageUp':
          next = current - pageStep;
          break;
        case 'Home':
          next = 0;
          break;
        case 'End':
          next = maxScroll;
          break;
      }
    }

    if (next === null) {
      return;
    }

    event.preventDefault();
    this.focusedAxis.set(axis);
    this.focusModality.set('keyboard');

    const clamped = this.clamp(next, 0, maxScroll);

    if (axis === 'vertical') {
      viewport.scrollTop = clamped;
    } else {
      viewport.scrollLeft = clamped;
    }

    this.updateMetrics();
  }

  onThumbPointerDown(event: PointerEvent, axis: IonScrollAreaAxis): void {
    if (
      this.isAxisDisabled(axis) ||
      (event.button !== undefined && event.button !== 0)
    ) {
      return;
    }

    const viewport = this.viewportRef()?.nativeElement;
    if (!viewport) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    this.focusBarByPointer(axis);

    this.activeDrag = {
      axis,
      startPointer: axis === 'vertical' ? event.clientY : event.clientX,
      startScroll:
        axis === 'vertical' ? viewport.scrollTop : viewport.scrollLeft,
    };

    this.draggingAxis.set(axis);

    this.document.addEventListener('pointermove', this.boundPointerMove);
    this.document.addEventListener('pointerup', this.boundPointerUp);
    this.document.addEventListener('pointercancel', this.boundPointerUp);
  }

  onTrackPointerDown(event: PointerEvent, axis: IonScrollAreaAxis): void {
    if (
      this.isAxisDisabled(axis) ||
      (event.button !== undefined && event.button !== 0)
    ) {
      return;
    }

    const viewport = this.viewportRef()?.nativeElement;
    const trackEl = this.getTrackElement(axis);

    if (!viewport || !trackEl) {
      return;
    }

    event.preventDefault();
    this.focusBarByPointer(axis);

    const rect = trackEl.getBoundingClientRect();
    const clickOffset =
      axis === 'vertical'
        ? event.clientY - rect.top
        : event.clientX - rect.left;
    const thumbOffset =
      axis === 'vertical'
        ? this.verticalThumbOffset()
        : this.horizontalThumbOffset();
    const thumbSize =
      axis === 'vertical'
        ? this.verticalThumbSize()
        : this.horizontalThumbSize();

    if (clickOffset >= thumbOffset && clickOffset <= thumbOffset + thumbSize) {
      return;
    }

    const direction = clickOffset < thumbOffset ? -1 : 1;
    const clientSize =
      axis === 'vertical' ? viewport.clientHeight : viewport.clientWidth;
    const maxScroll =
      axis === 'vertical'
        ? Math.max(0, viewport.scrollHeight - viewport.clientHeight)
        : Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const currentScroll =
      axis === 'vertical' ? viewport.scrollTop : viewport.scrollLeft;

    const pageStep = clientSize * this.pageScrollFactor();
    const nextScroll = this.clamp(
      currentScroll + direction * pageStep,
      0,
      maxScroll
    );

    if (axis === 'vertical') {
      viewport.scrollTop = nextScroll;
    } else {
      viewport.scrollLeft = nextScroll;
    }

    this.updateMetrics();
  }

  private isAxisDisabled(axis: IonScrollAreaAxis): boolean {
    return axis === 'vertical'
      ? this.isVerticalBarDisabled()
      : this.isHorizontalBarDisabled();
  }

  private focusBarByPointer(axis: IonScrollAreaAxis): void {
    if (this.isAxisDisabled(axis)) {
      return;
    }
    const trackEl = this.getTrackElement(axis);
    this.pendingPointerFocus = true;
    try {
      trackEl?.focus({ preventScroll: true });
      this.focusedAxis.set(axis);
      this.focusModality.set('pointer');
    } finally {
      this.pendingPointerFocus = false;
    }
  }

  private blurActiveBar(): void {
    const active = this.document.activeElement as HTMLElement | null;
    const vTrack = this.verticalTrackRef()?.nativeElement;
    const hTrack = this.horizontalTrackRef()?.nativeElement;
    if (active && (active === vTrack || active === hTrack)) {
      active.blur();
    }
  }

  private getTrackElement(axis: IonScrollAreaAxis): HTMLDivElement | undefined {
    return axis === 'vertical'
      ? this.verticalTrackRef()?.nativeElement
      : this.horizontalTrackRef()?.nativeElement;
  }

  private onDocumentPointerMove(event: PointerEvent): void {
    if (!this.activeDrag || this.isAxisDisabled(this.activeDrag.axis)) {
      return;
    }

    const viewport = this.viewportRef()?.nativeElement;
    if (!viewport) {
      return;
    }

    const { axis, startPointer, startScroll } = this.activeDrag;
    const currentPointer = axis === 'vertical' ? event.clientY : event.clientX;
    const deltaPointer = currentPointer - startPointer;

    const maxScroll =
      axis === 'vertical'
        ? Math.max(0, viewport.scrollHeight - viewport.clientHeight)
        : Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    const trackSize =
      axis === 'vertical'
        ? this.verticalTrackSize()
        : this.horizontalTrackSize();
    const thumbSize =
      axis === 'vertical'
        ? this.verticalThumbSize()
        : this.horizontalThumbSize();
    const maxThumbOffset = Math.max(0, trackSize - thumbSize);

    if (maxScroll <= 0 || maxThumbOffset <= 0) {
      return;
    }

    const scrollDelta = (deltaPointer / maxThumbOffset) * maxScroll;
    const nextScroll = this.clamp(startScroll + scrollDelta, 0, maxScroll);

    if (axis === 'vertical') {
      viewport.scrollTop = nextScroll;
    } else {
      viewport.scrollLeft = nextScroll;
    }

    this.updateMetrics();
  }

  private stopDragging(): void {
    if (!this.activeDrag && this.draggingAxis() === null) {
      return;
    }

    this.activeDrag = null;
    this.draggingAxis.set(null);

    this.document.removeEventListener('pointermove', this.boundPointerMove);
    this.document.removeEventListener('pointerup', this.boundPointerUp);
    this.document.addEventListener('pointercancel', this.boundPointerUp);
  }

  private setupObservers(): void {
    const viewport = this.viewportRef()?.nativeElement;
    const content = this.contentRef()?.nativeElement;
    const win = this.document.defaultView;

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.updateMetrics());
      if (viewport) {
        this.resizeObserver.observe(viewport);
      }
      if (content) {
        this.resizeObserver.observe(content);
      }
    }

    if (typeof MutationObserver !== 'undefined' && content) {
      this.mutationObserver = new MutationObserver(() => this.updateMetrics());
      this.mutationObserver.observe(content, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    win?.addEventListener('resize', this.boundWindowResize, { passive: true });
  }

  private teardownObservers(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    this.mutationObserver?.disconnect();
    this.mutationObserver = null;

    this.document.defaultView?.removeEventListener(
      'resize',
      this.boundWindowResize
    );
  }

  private calculateThumbSize(
    clientSize: number,
    scrollSize: number,
    trackSize: number
  ): number {
    if (trackSize <= 0 || scrollSize <= 0) {
      return 0;
    }
    if (clientSize >= scrollSize) {
      return trackSize;
    }
    const rawSize = (clientSize / scrollSize) * trackSize;
    const minInteractiveSize = Math.max(
      SCROLLBAR_MIN_HIT_AREA_PX,
      this.minThumbSize()
    );
    const effectiveMin = Math.min(minInteractiveSize, trackSize);
    return Math.min(trackSize, Math.max(effectiveMin, rawSize));
  }

  private calculateThumbOffset(
    scrollPos: number,
    maxScroll: number,
    maxOffset: number
  ): number {
    if (maxScroll <= 0 || maxOffset <= 0) {
      return 0;
    }
    const clampedPos = this.clamp(scrollPos, 0, maxScroll);
    return (clampedPos / maxScroll) * maxOffset;
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
  }
}