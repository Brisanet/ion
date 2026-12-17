import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  NgZone,
  signal,
  viewChild,
} from '@angular/core';
import {
  ChipInGroup,
  IonButtonComponent,
  IonCardComponent,
  IonChipGroupComponent,
  IonDividerComponent,
  IonHeadingComponent,
  IonIconComponent,
  IonScrollAreaComponent,
  IonTooltipDirective,
  ScrollAreaAxes,
  ScrollAreaEvent,
  ScrollAreaOverflow,
} from 'ion';

interface GridCell {
  key: string;
  coords: string;
  index: string;
}

const ZERO_SCROLL: ScrollAreaEvent = {
  scrollTop: 0,
  scrollLeft: 0,
  maxScrollTop: 0,
  maxScrollLeft: 0,
};

const isSameScrollState = (a: ScrollAreaEvent, b: ScrollAreaEvent): boolean =>
  a.scrollTop === b.scrollTop &&
  a.scrollLeft === b.scrollLeft &&
  a.maxScrollTop === b.maxScrollTop &&
  a.maxScrollLeft === b.maxScrollLeft;

@Component({
  selector: 'app-scroll-area-gallery',
  imports: [
    IonButtonComponent,
    IonCardComponent,
    IonChipGroupComponent,
    IonDividerComponent,
    IonHeadingComponent,
    IonIconComponent,
    IonScrollAreaComponent,
    IonTooltipDirective,
  ],
  templateUrl: './scroll-area-gallery.component.html',
  styleUrl: './scroll-area-gallery.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScrollAreaGalleryComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngZone = inject(NgZone);
  private readonly previewArea = viewChild<IonScrollAreaComponent>('previewArea');

  constructor() {
    afterNextRender(() => {
      const viewport = this.previewArea()?.viewportElement;
      if (!viewport || typeof ResizeObserver === 'undefined') return;

      const observer = new ResizeObserver(() => this.syncScrollState());
      observer.observe(viewport);
      if (viewport.firstElementChild) {
        observer.observe(viewport.firstElementChild);
      }

      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  axes = signal<ScrollAreaAxes>('both');
  overflowBehavior = signal<ScrollAreaOverflow>('hide');
  rows = signal(5);
  cols = signal(7);
  disabled = signal(false);
  reserveSpace = signal(false);
  scrollState = signal<ScrollAreaEvent>(ZERO_SCROLL, {
    equal: isSameScrollState,
  });

  axesChips = signal<ChipInGroup[]>([
    { label: 'Both', selected: true },
    { label: 'Vertical', selected: false },
    { label: 'Horizontal', selected: false },
  ]);

  overflowChips = signal<ChipInGroup[]>([
    { label: 'Hide', selected: true },
    { label: 'Disabled', selected: false },
  ]);

  flagChips = signal<ChipInGroup[]>([
    { label: 'Disabled', selected: false },
    { label: 'Reserve Space', selected: false },
  ]);

  displayRows = computed(() =>
    this.axes() === 'horizontal' ? 2 : this.rows(),
  );

  displayCols = computed(() =>
    this.axes() === 'vertical' ? 2 : this.cols(),
  );

  cells = computed<GridCell[]>(() => {
    const rowCount = this.displayRows();
    const colCount = this.displayCols();
    const list: GridCell[] = [];

    for (let r = 1; r <= rowCount; r++) {
      for (let c = 1; c <= colCount; c++) {
        const idx = (r - 1) * colCount + c;
        list.push({
          key: `${r}-${c}`,
          coords: `L${r} · C${c}`,
          index: String(idx).padStart(2, '0'),
        });
      }
    }

    return list;
  });

  scrollPositionLabel = computed(() => {
    const { scrollTop, maxScrollTop, scrollLeft, maxScrollLeft } =
      this.scrollState();
    const y = maxScrollTop > 0 ? Math.round((scrollTop / maxScrollTop) * 100) : 0;
    const x =
      maxScrollLeft > 0 ? Math.round((scrollLeft / maxScrollLeft) * 100) : 0;
    return `Y: ${y}% · X: ${x}%`;
  });

  changeRows(delta: number): void {
    this.rows.update((value) => Math.min(20, Math.max(1, value + delta)));
  }

  changeCols(delta: number): void {
    this.cols.update((value) => Math.min(20, Math.max(1, value + delta)));
  }

  onAxesSelect(chip: ChipInGroup): void {
    if (!chip.selected) return;
    const map: Record<string, ScrollAreaAxes> = {
      Both: 'both',
      Vertical: 'vertical',
      Horizontal: 'horizontal',
    };
    this.axes.set(map[chip.label] ?? 'both');
    this.resetViewportScroll();
  }

  onOverflowSelect(chip: ChipInGroup): void {
    if (!chip.selected) return;
    this.overflowBehavior.set(chip.label === 'Disabled' ? 'disabled' : 'hide');
  }

  onFlagToggle(event: ChipInGroup): void {
    const active = !!event.selected;
    this.flagChips.update((chips) =>
      chips.map((chip) =>
        chip.label === event.label
          ? { ...chip, selected: active, icon: active ? 'check' : undefined }
          : chip,
      ),
    );

    if (event.label === 'Disabled') {
      this.disabled.set(active);
      return;
    }

    if (event.label === 'Reserve Space') {
      this.reserveSpace.set(active);
      if (active && !this.disabled() && this.axes() === 'both') {
        this.revealReservedEdge();
      }
    }
  }

  onScroll(event: ScrollAreaEvent): void {
    this.scrollState.set(event);
  }

  private resetViewportScroll(): void {
    const area = this.previewArea();
    const viewport = area?.viewportElement;
    if (!viewport) return;
    viewport.scrollTo({ top: 0, left: 0 });
    area.updateMetrics();
  }

  private syncScrollState(): void {
    const viewport = this.previewArea()?.viewportElement;
    if (!viewport) return;

    const next: ScrollAreaEvent = {
      scrollTop: viewport.scrollTop,
      scrollLeft: viewport.scrollLeft,
      maxScrollTop: Math.max(0, viewport.scrollHeight - viewport.clientHeight),
      maxScrollLeft: Math.max(0, viewport.scrollWidth - viewport.clientWidth),
    };

    const current = this.scrollState();
    if (
      current.scrollTop !== next.scrollTop ||
      current.scrollLeft !== next.scrollLeft ||
      current.maxScrollTop !== next.maxScrollTop ||
      current.maxScrollLeft !== next.maxScrollLeft
    ) {
      this.ngZone.run(() => this.scrollState.set(next));
    }
  }

  private revealReservedEdge(): void {
    requestAnimationFrame(() => {
      const area = this.previewArea();
      const viewport = area?.viewportElement;
      if (!viewport) return;
      viewport.scrollTo({
        top: viewport.scrollHeight,
        left: viewport.scrollWidth,
        behavior: 'smooth',
      });
    });
  }
}