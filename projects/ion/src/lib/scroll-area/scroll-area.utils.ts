import { DirectionType } from '../core/types/direction';
import {
  ScrollAreaAxes,
  ScrollAreaConfig,
  ScrollAreaEvent,
  ScrollAreaOverflow,
} from '../core/types/scroll-area';

export interface ScrollbarItem {
  direction: DirectionType;
  ariaLabel: string;
  trackSize: number;
  maxScroll: number;
  valueNow: number;
  thumbSize: number;
  thumbOffset: number;
  disabled: boolean;
}

const DIRECTIONS: readonly DirectionType[] = ['vertical', 'horizontal'];

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const getPointerCoord = (event: PointerEvent, dir: DirectionType): number =>
  dir === 'vertical' ? event.clientY : event.clientX;

export function canScrollAxis(
  axes: ScrollAreaAxes,
  direction: DirectionType
): boolean {
  return axes === 'both' || axes === direction;
}

export function getAxisMetrics(
  viewport: HTMLElement | undefined,
  direction: DirectionType
) {
  if (!viewport) {
    return { clientSize: 0, scrollSize: 0, scrollPos: 0 };
  }

  return direction === 'vertical'
    ? {
        clientSize: viewport.clientHeight,
        scrollSize: viewport.scrollHeight,
        scrollPos: viewport.scrollTop,
      }
    : {
        clientSize: viewport.clientWidth,
        scrollSize: viewport.scrollWidth,
        scrollPos: viewport.scrollLeft,
      };
}

export function calculateTrackSize(
  clientSize: number,
  hasCorner: boolean
): number {
  const edgeDeduction = ScrollAreaConfig.inset * 2;
  const cornerDeduction = hasCorner
    ? ScrollAreaConfig.thickness + ScrollAreaConfig.inset
    : 0;
  return Math.max(0, clientSize - edgeDeduction - cornerDeduction);
}

export function getViewportScrollEvent(viewport: HTMLElement): ScrollAreaEvent {
  return {
    scrollTop: viewport.scrollTop,
    scrollLeft: viewport.scrollLeft,
    maxScrollTop: Math.max(0, viewport.scrollHeight - viewport.clientHeight),
    maxScrollLeft: Math.max(0, viewport.scrollWidth - viewport.clientWidth),
  };
}

export function setViewportAxisScroll(
  viewport: HTMLElement | undefined,
  direction: DirectionType,
  value: number
): void {
  if (!viewport) return;

  const { clientSize, scrollSize } = getAxisMetrics(viewport, direction);
  const clamped = clamp(value, 0, Math.max(0, scrollSize - clientSize));

  if (direction === 'vertical') {
    viewport.scrollTop = clamped;
  } else {
    viewport.scrollLeft = clamped;
  }
}

export function buildScrollbars(
  viewport: HTMLElement | undefined,
  axes: ScrollAreaAxes,
  disabled: boolean,
  overflowBehavior: ScrollAreaOverflow,
  minThumbSize: number,
  labels: Record<DirectionType, string>
): ScrollbarItem[] {
  // Single DOM read per enabled axis
  const visibleAxes = DIRECTIONS.filter((direction) =>
    canScrollAxis(axes, direction)
  )
    .map((direction) => {
      const metrics = getAxisMetrics(viewport, direction);
      const hasOverflow =
        metrics.clientSize > 0 &&
        metrics.scrollSize - metrics.clientSize >
          ScrollAreaConfig.overflowTolerance;
      return { direction, metrics, hasOverflow };
    })
    .filter(
      ({ hasOverflow }) => hasOverflow || overflowBehavior === 'disabled'
    );

  const hasCorner = visibleAxes.length === 2;

  return visibleAxes.map(({ direction, metrics, hasOverflow }) => {
    const { clientSize, scrollSize, scrollPos } = metrics;
    const trackSize = calculateTrackSize(clientSize, hasCorner);
    const maxScroll = hasOverflow ? Math.max(0, scrollSize - clientSize) : 0;
    const rawThumb =
      hasOverflow && scrollSize > 0
        ? (clientSize / scrollSize) * trackSize
        : trackSize;
    const minThumb = Math.min(Math.max(0, minThumbSize), trackSize);
    const thumbSize =
      trackSize > 0 ? Math.min(trackSize, Math.max(minThumb, rawThumb)) : 0;
    const maxOffset = Math.max(0, trackSize - thumbSize);
    const clampedPos = clamp(scrollPos, 0, maxScroll);
    const thumbOffset =
      maxScroll > 0 && maxOffset > 0 ? (clampedPos / maxScroll) * maxOffset : 0;

    return {
      direction,
      ariaLabel: labels[direction],
      trackSize,
      maxScroll: Math.round(maxScroll),
      valueNow: Math.round(clampedPos),
      thumbSize,
      thumbOffset,
      disabled: disabled || !hasOverflow,
    };
  });
}

export function getKeyboardScrollTarget(
  key: string,
  direction: DirectionType,
  viewport: HTMLElement | undefined,
  pageScrollFactor: number
): number | undefined {
  const { clientSize, scrollSize, scrollPos } = getAxisMetrics(
    viewport,
    direction
  );
  const maxScroll = Math.max(0, scrollSize - clientSize);
  const pageStep = clientSize * pageScrollFactor;
  const forwardKey = direction === 'vertical' ? 'ArrowDown' : 'ArrowRight';
  const backwardKey = direction === 'vertical' ? 'ArrowUp' : 'ArrowLeft';

  const targets: Partial<Record<string, number>> = {
    [forwardKey]: scrollPos + ScrollAreaConfig.keyboardStep,
    [backwardKey]: scrollPos - ScrollAreaConfig.keyboardStep,
    PageDown: scrollPos + pageStep,
    PageUp: scrollPos - pageStep,
    Home: 0,
    End: maxScroll,
  };

  return Object.hasOwn(targets, key) ? targets[key] : undefined;
}

export function getTrackPageClickTarget(
  event: PointerEvent,
  barElement: HTMLElement,
  bar: ScrollbarItem,
  viewport: HTMLElement | undefined,
  pageScrollFactor: number
): number | undefined {
  const rect = barElement.getBoundingClientRect();
  const trackStart = bar.direction === 'vertical' ? rect.top : rect.left;
  const clickOffset = getPointerCoord(event, bar.direction) - trackStart;

  if (
    clickOffset >= bar.thumbOffset &&
    clickOffset <= bar.thumbOffset + bar.thumbSize
  ) {
    return undefined;
  }

  const stepDirection = clickOffset < bar.thumbOffset ? -1 : 1;
  const { clientSize, scrollPos } = getAxisMetrics(viewport, bar.direction);
  return scrollPos + stepDirection * clientSize * pageScrollFactor;
}

export function startThumbDrag(
  doc: Document,
  startEvent: PointerEvent,
  direction: DirectionType,
  getViewport: () => HTMLElement | undefined,
  getBar: () => ScrollbarItem | undefined,
  onScroll: (nextScroll: number) => void,
  onEnd: () => void
): () => void {
  let active = true;
  const startPointer = getPointerCoord(startEvent, direction);
  const startScroll = getAxisMetrics(getViewport(), direction).scrollPos;

  const handleMove = (moveEvent: PointerEvent): void => {
    const currentBar = getBar();
    if (!active || !currentBar || currentBar.disabled) return;

    const maxOffset = currentBar.trackSize - currentBar.thumbSize;
    const { clientSize, scrollSize } = getAxisMetrics(getViewport(), direction);
    const maxScroll = Math.max(0, scrollSize - clientSize);
    if (maxScroll <= 0 || maxOffset <= 0) return;

    const delta = getPointerCoord(moveEvent, direction) - startPointer;
    onScroll(startScroll + (delta / maxOffset) * maxScroll);
  };

  const handleEnd = (): void => {
    if (!active) return;
    active = false;
    doc.removeEventListener('pointermove', handleMove);
    doc.removeEventListener('pointerup', handleEnd);
    doc.removeEventListener('pointercancel', handleEnd);
    onEnd();
  };

  doc.addEventListener('pointermove', handleMove);
  doc.addEventListener('pointerup', handleEnd);
  doc.addEventListener('pointercancel', handleEnd);

  return handleEnd;
}

export function findBarElement(
  refs: readonly { nativeElement: HTMLDivElement }[],
  direction: DirectionType
): HTMLDivElement | undefined {
  return refs.find((ref) => ref.nativeElement.dataset['direction'] === direction)
    ?.nativeElement;
}

export function blurFocusedBar(
  doc: Document,
  refs: readonly { nativeElement: HTMLDivElement }[]
): void {
  const active = doc.activeElement as HTMLElement | null;
  if (refs.some((ref) => ref.nativeElement === active)) {
    active?.blur();
  }
}

export function observeScrollLayout(
  viewport: HTMLElement | undefined,
  content: HTMLElement | undefined,
  win: Window | null,
  onLayoutChange: () => void,
  registerOnDestroy: (cleanup: () => void) => void
): void {
  let rafId: number | null = null;

  const scheduleSync = (): void => {
    if (rafId !== null) return;

    if (win && typeof win.requestAnimationFrame === 'function') {
      rafId = win.requestAnimationFrame(() => {
        rafId = null;
        onLayoutChange();
      });
    } else {
      onLayoutChange();
    }
  };

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(scheduleSync)
      : null;
  if (viewport) resizeObserver?.observe(viewport);
  if (content) resizeObserver?.observe(content);

  const mutationObserver =
    typeof MutationObserver !== 'undefined'
      ? new MutationObserver(scheduleSync)
      : null;
  if (content) {
    mutationObserver?.observe(content, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  win?.addEventListener('resize', scheduleSync, { passive: true });

  registerOnDestroy(() => {
    if (rafId !== null && win && typeof win.cancelAnimationFrame === 'function') {
      win.cancelAnimationFrame(rafId);
      rafId = null;
    }
    resizeObserver?.disconnect();
    mutationObserver?.disconnect();
    win?.removeEventListener('resize', scheduleSync);
  });
}