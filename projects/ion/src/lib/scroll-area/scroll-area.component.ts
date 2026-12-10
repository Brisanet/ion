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
  output,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { DirectionType } from '../core/types/direction';
import {
  ScrollAreaAxes,
  ScrollAreaConfig,
  ScrollAreaEvent,
  ScrollAreaOverflow,
} from '../core/types/scroll-area';
import {
  blurFocusedBar,
  buildScrollbars,
  canScrollAxis,
  findBarElement,
  getKeyboardScrollTarget,
  getTrackPageClickTarget,
  getViewportScrollEvent,
  observeScrollLayout,
  ScrollbarItem,
  setViewportAxisScroll,
  startThumbDrag,
} from './scroll-area.utils';

@Component({
  selector: 'ion-scroll-area',
  imports: [CdkScrollable],
  templateUrl: './scroll-area.component.html',
  styleUrls: ['./scroll-area.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'data-testid': 'ion-scroll-area',
    '[class.disabled]': 'disabled()',
    '[class.dragging]': 'draggingDirection() !== null',
    '[attr.disabled]': 'disabled() ? true : null',
  },
})
export class IonScrollAreaComponent {
  private static nextInstanceId = 0;

  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly instanceId = ++IonScrollAreaComponent.nextInstanceId;

  private viewportRef = viewChild<ElementRef<HTMLDivElement>>('viewport');
  private contentRef = viewChild<ElementRef<HTMLDivElement>>('content');
  private scrollbarRefs =
    viewChildren<ElementRef<HTMLDivElement>>('scrollbarElement');

  id = input<string>();
  axes = input<ScrollAreaAxes>('both');
  disabled = input(false);
  reserveSpace = input(false);
  overflowBehavior = input<ScrollAreaOverflow>('hide');
  minThumbSize = input<number>(ScrollAreaConfig.minHitArea);
  pageScrollFactor = input<number>(ScrollAreaConfig.pageScrollFactor);
  viewportTabIndex = input<number | null>(0);
  barTabIndex = input<number | null>(0);
  verticalAriaLabel = input('Vertical scrollbar');
  horizontalAriaLabel = input('Horizontal scrollbar');

  ionOnScroll = output<ScrollAreaEvent>();

  private readonly layoutVersion = signal(0);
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
      }
    );
  });

  readonly hasCorner = computed(() => this.scrollbars().length === 2);
  readonly hasVerticalBar = computed(() =>
    this.scrollbars().some((bar) => bar.direction === 'vertical')
  );
  readonly hasHorizontalBar = computed(() =>
    this.scrollbars().some((bar) => bar.direction === 'horizontal')
  );

  private isPointerFocusing = false;
  private stopDrag: (() => void) | null = null;

  constructor() {
    afterNextRender(() => {
      observeScrollLayout(
        this.viewportElement,
        this.contentRef()?.nativeElement,
        this.document.defaultView,
        () => this.updateMetrics(),
        (cleanup) => this.destroyRef.onDestroy(cleanup)
      );
      this.updateMetrics();
    });

    effect(() => {
      const focused = this.focusedDirection();
      const activeBar = this.getBar(focused);

      if (this.disabled()) {
        this.stopDrag?.();
      }

      if (this.disabled() || (focused && (!activeBar || activeBar.disabled))) {
        blurFocusedBar(this.document, this.scrollbarRefs());
        this.focusedDirection.set(null);
      }
    });

    this.destroyRef.onDestroy(() => this.stopDrag?.());
  }

  get viewportElement(): HTMLDivElement | undefined {
    return this.viewportRef()?.nativeElement;
  }

  updateMetrics(): void {
    this.layoutVersion.update((version) => version + 1);
  }

  protected canScroll(direction: DirectionType): boolean {
    return canScrollAxis(this.axes(), direction);
  }

  protected handleScroll(): void {
    const viewport = this.viewportElement;
    if (!viewport) return;

    this.updateMetrics();
    this.ionOnScroll.emit(getViewportScrollEvent(viewport));
  }

  protected handleBarFocus(direction: DirectionType): void {
    if (this.isPointerFocusing) return;

    const bar = this.getBar(direction);
    if (bar && !bar.disabled) {
      this.focusedDirection.set(direction);
    }
  }

  protected handleBarBlur(direction: DirectionType): void {
    if (this.focusedDirection() === direction) {
      this.focusedDirection.set(null);
    }
  }

  protected handleBarKeydown(
    event: KeyboardEvent,
    direction: DirectionType
  ): void {
    const bar = this.getBar(direction);
    if (!bar || bar.disabled) return;

    const next = getKeyboardScrollTarget(
      event.key,
      direction,
      this.viewportElement,
      this.pageScrollFactor()
    );
    if (next === undefined) return;

    event.preventDefault();
    this.focusedDirection.set(direction);
    this.scrollAxisTo(direction, next);
  }

  protected handleThumbPointerDown(
    event: PointerEvent,
    direction: DirectionType
  ): void {
    const bar = this.getBar(direction);
    if (!bar || bar.disabled || event.button !== 0) return;

    event.preventDefault();
    event.stopPropagation();
    this.stopDrag?.();
    this.focusBarByPointer(direction);
    this.draggingDirection.set(direction);

    this.stopDrag = startThumbDrag(
      this.document,
      event,
      direction,
      () => this.viewportElement,
      () => this.getBar(direction),
      (next) => this.scrollAxisTo(direction, next),
      () => {
        this.draggingDirection.set(null);
        this.stopDrag = null;
      }
    );
  }

  protected handleTrackPointerDown(
    event: PointerEvent,
    direction: DirectionType
  ): void {
    const bar = this.getBar(direction);
    const barEl = findBarElement(this.scrollbarRefs(), direction);
    if (!bar || bar.disabled || !barEl || event.button !== 0) return;

    event.preventDefault();
    this.focusBarByPointer(direction);

    const next = getTrackPageClickTarget(
      event,
      barEl,
      bar,
      this.viewportElement,
      this.pageScrollFactor()
    );
    if (next !== undefined) {
      this.scrollAxisTo(direction, next);
    }
  }

  private getBar(direction: DirectionType | null): ScrollbarItem | undefined {
    return direction
      ? this.scrollbars().find((bar) => bar.direction === direction)
      : undefined;
  }

  private scrollAxisTo(direction: DirectionType, value: number): void {
    setViewportAxisScroll(this.viewportElement, direction, value);
    this.updateMetrics();
  }

  private focusBarByPointer(direction: DirectionType): void {
    this.isPointerFocusing = true;
    try {
      this.focusedDirection.set(null);
      findBarElement(this.scrollbarRefs(), direction)?.focus({
        preventScroll: true,
      });
    } finally {
      this.isPointerFocusing = false;
    }
  }
}