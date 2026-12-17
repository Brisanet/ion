import { CdkScrollable } from '@angular/cdk/scrolling';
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
  NgZone,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { DirectionType } from '../core/types/direction';
import {
  ScrollAreaAxes,
  ScrollAreaConfig,
  ScrollAreaEvent,
  ScrollAreaOverflow,
} from '../core/types/scroll-area';
import { MOUSE_BUTTONS } from '../utils/mouse-buttons';
import {
  applyWheelScroll,
  blurScrollbarInHost,
  buildScrollbars,
  createDebouncedSync,
  getKeyboardScrollTarget,
  getTrackPageClickTarget,
  listenScrollbarWheel,
  observeScrollLayout,
  ScrollAreaOverscroll,
  ScrollbarItem,
  setAxisScroll,
  startThumbDrag,
} from './scroll-area.utils';

@Component({
  selector: 'ion-scroll-area',
  imports: [CdkScrollable],
  templateUrl: './scroll-area.component.html',
  styleUrls: ['./scroll-area.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-testid]':
      "id() ? 'ion-scroll-area-' + id() : 'ion-scroll-area'",
    '[class.disabled]': 'disabled()',
    '[class.dragging]': 'draggingDirection() !== null',
    '[attr.disabled]': 'disabled() ? true : null',
  },
})
export class IonScrollAreaComponent {
  private static nextInstanceId = 0;

  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly ngZone = inject(NgZone);
  private readonly instanceId = ++IonScrollAreaComponent.nextInstanceId;

  private viewportRef = viewChild<ElementRef<HTMLDivElement>>('viewport');
  private contentRef = viewChild<ElementRef<HTMLDivElement>>('content');

  id = input<string>();
  axes = input<ScrollAreaAxes>('both');
  disabled = input<boolean>(false);
  reserveSpace = input<boolean>(false);
  overflowBehavior = input<ScrollAreaOverflow>('hide');
  overscrollBehavior = input<ScrollAreaOverscroll>('contain');
  minThumbSize = input<number>(ScrollAreaConfig.minHitArea);
  pageScrollFactor = input<number>(ScrollAreaConfig.pageScrollFactor);
  viewportTabIndex = input<number | null>(0);
  barTabIndex = input<number | null>(0);
  ariaLabel = input<string>('Área de rolagem', { alias: 'aria-label' });
  ariaLabelledBy = input<string | undefined>(undefined, {
    alias: 'aria-labelledby',
  });
  verticalAriaLabel = input<string>('Vertical');
  horizontalAriaLabel = input<string>('Horizontal');

  ionOnScroll = output<ScrollAreaEvent>();

  private readonly layoutVersion = signal<number>(0);
  private readonly announcedScroll = signal<Record<DirectionType, number>>({
    vertical: 0,
    horizontal: 0,
  });
  readonly focusedDirection = signal<DirectionType | null>(null);
  readonly draggingDirection = signal<DirectionType | null>(null);

  readonly viewportId = computed(() =>
    this.id()
      ? `${this.id()}-viewport`
      : `ion-scroll-area-viewport-${this.instanceId}`
  );

  readonly scrollbars = computed<ScrollbarItem[]>(() => {
    this.layoutVersion();
    return buildScrollbars(
      this.viewportElement,
      this.axes(),
      this.disabled(),
      this.overflowBehavior(),
      this.minThumbSize(),
      {
        vertical: this.verticalAriaLabel(),
        horizontal: this.horizontalAriaLabel(),
      },
      this.announcedScroll()
    );
  });

  readonly hasScrollableBar = computed(
    () => !this.disabled() && this.scrollbars().some((bar) => !bar.disabled)
  );

  private isPointerFocus = false;
  private stopDrag: (() => void) | null = null;
  private readonly ariaSync = createDebouncedSync(
    ScrollAreaConfig.ariaAnnounceDelay,
    () => this.commitAriaScroll()
  );

  constructor() {
    afterNextRender(() => {
      const cleanupLayout = observeScrollLayout(
        this.viewportElement,
        this.contentRef()?.nativeElement,
        this.document.defaultView,
        () => this.updateMetrics()
      );
      const cleanupWheel = this.ngZone.runOutsideAngular(() =>
        listenScrollbarWheel(this.hostRef.nativeElement, (event) =>
          this.handleBarWheel(event)
        )
      );

      this.destroyRef.onDestroy(() => {
        cleanupLayout();
        cleanupWheel();
      });
      this.updateMetrics();
    });

    effect(() => {
      if (this.disabled()) this.stopDrag?.();
      const focused = this.focusedDirection();
      if (focused && (this.getBar(focused)?.disabled ?? true)) {
        this.clearBarFocus();
      }
    });

    this.destroyRef.onDestroy(() => {
      this.stopDrag?.();
      this.ariaSync.cancel();
    });
  }

  get viewportElement(): HTMLDivElement | undefined {
    return this.viewportRef()?.nativeElement;
  }

  updateMetrics(syncAria = true): void {
    this.layoutVersion.update((v) => v + 1);
    if (syncAria) this.ariaSync.flush();
  }

  canScroll(direction: DirectionType): boolean {
    return this.axes() === 'both' || this.axes() === direction;
  }

  hasBar(direction: DirectionType): boolean {
    return Boolean(this.getBar(direction));
  }

  handleScroll(): void {
    const el = this.viewportElement;
    if (!el) return;
    this.updateMetrics(false);
    this.ariaSync.schedule();
    this.ionOnScroll.emit({
      scrollTop: el.scrollTop,
      scrollLeft: el.scrollLeft,
      maxScrollTop: Math.max(0, el.scrollHeight - el.clientHeight),
      maxScrollLeft: Math.max(0, el.scrollWidth - el.clientWidth),
    });
  }

  handleBarFocus(direction: DirectionType): void {
    if (!this.isPointerFocus && !this.getBar(direction)?.disabled) {
      this.focusedDirection.set(direction);
    }
  }

  handleBarBlur(direction: DirectionType): void {
    if (this.focusedDirection() === direction) this.focusedDirection.set(null);
  }

  handleBarKeydown(event: KeyboardEvent, direction: DirectionType): void {
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    ) {
      return;
    }

    const bar = this.getBar(direction);
    const next =
      bar && !bar.disabled
        ? getKeyboardScrollTarget(
            event.key,
            bar,
            this.pageScrollFactor(),
            event.shiftKey
          )
        : undefined;
    if (next === undefined) return;

    event.preventDefault();
    this.focusedDirection.set(direction);
    this.scrollAxisTo(direction, next);
    this.ariaSync.schedule();
  }

  handleThumbPointerDown(
    event: PointerEvent,
    direction: DirectionType,
    barEl: HTMLElement
  ): void {
    const bar = this.getInteractiveBar(direction, event);
    if (!bar) return;

    event.preventDefault();
    event.stopPropagation();
    this.stopDrag?.();
    this.focusBarByPointer(barEl);
    this.ariaSync.cancel();
    this.draggingDirection.set(direction);

    this.stopDrag = startThumbDrag(
      this.document,
      event,
      bar,
      () => this.getBar(direction),
      (next) => {
        this.scrollAxisTo(direction, next);
        this.ariaSync.schedule();
      },
      () => {
        this.draggingDirection.set(null);
        this.stopDrag = null;
        this.ariaSync.flush();
      }
    );
  }

  handleTrackPointerDown(
    event: PointerEvent,
    direction: DirectionType,
    barEl: HTMLElement
  ): void {
    const bar = this.getInteractiveBar(direction, event);
    if (!bar) return;

    event.preventDefault();
    this.focusBarByPointer(barEl);
    const next = getTrackPageClickTarget(
      event,
      barEl,
      bar,
      this.pageScrollFactor()
    );
    if (next !== undefined) {
      this.scrollAxisTo(direction, next);
      this.ariaSync.schedule();
    }
  }

  private handleBarWheel(event: WheelEvent): void {
    if (!this.hasScrollableBar()) return;

    const { handled, scrolled } = applyWheelScroll(
      this.viewportElement,
      event,
      this.axes()
    );
    const shouldPrevent =
      scrolled || (handled && this.overscrollBehavior() !== 'auto');

    if (shouldPrevent && event.cancelable) {
      event.preventDefault();
    }
  }

  private getBar(direction: DirectionType): ScrollbarItem | undefined {
    return this.scrollbars().find((bar) => bar.direction === direction);
  }

  private getInteractiveBar(
    direction: DirectionType,
    event: PointerEvent
  ): ScrollbarItem | undefined {
    const bar = this.getBar(direction);
    return bar && !bar.disabled && event.button === MOUSE_BUTTONS.LEFT
      ? bar
      : undefined;
  }

  private scrollAxisTo(direction: DirectionType, value: number): void {
    setAxisScroll(this.viewportElement, direction, value);
    this.updateMetrics(false);
  }

  private focusBarByPointer(barEl: HTMLElement): void {
    this.focusedDirection.set(null);
    if (this.document.activeElement === barEl) return;

    this.isPointerFocus = true;
    barEl.focus({ preventScroll: true });
    this.isPointerFocus = false;
  }

  private clearBarFocus(): void {
    blurScrollbarInHost(this.document, this.hostRef.nativeElement);
    this.focusedDirection.set(null);
  }

  private commitAriaScroll(): void {
    const el = this.viewportElement;
    const next = {
      vertical: el?.scrollTop ?? 0,
      horizontal: el?.scrollLeft ?? 0,
    };
    const prev = this.announcedScroll();
    if (prev.vertical !== next.vertical || prev.horizontal !== next.horizontal) {
      this.announcedScroll.set(next);
    }
  }
}