import { DirectionType } from '../core/types/direction';
import {
  ScrollAreaAxes,
  ScrollAreaConfig,
  ScrollAreaOverflow,
} from '../core/types/scroll-area';

export interface ScrollbarItem {
  direction: DirectionType;
  ariaLabel: string;
  clientSize: number;
  scrollPos: number;
  trackSize: number;
  maxScroll: number;
  valueNow: number;
  valueText: string;
  thumbSize: number;
  thumbOffset: number;
  transform: string;
  disabled: boolean;
}

export interface DebouncedSync {
  schedule: () => void;
  flush: () => void;
  cancel: () => void;
}

const DIRECTIONS: readonly DirectionType[] = ['vertical', 'horizontal'];
const DRAG_END_EVENTS = ['pointerup', 'pointercancel'] as const;

const AXIS = {
  vertical: {
    client: 'clientHeight',
    scroll: 'scrollHeight',
    pos: 'scrollTop',
    coord: 'clientY',
    edge: 'top',
    fwd: 'ArrowDown',
    bwd: 'ArrowUp',
  },
  horizontal: {
    client: 'clientWidth',
    scroll: 'scrollWidth',
    pos: 'scrollLeft',
    coord: 'clientX',
    edge: 'left',
    fwd: 'ArrowRight',
    bwd: 'ArrowLeft',
  },
} as const;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export function calculateTrackSize(
  clientSize: number,
  hasCorner: boolean
): number {
  const corner = hasCorner
    ? ScrollAreaConfig.thickness + ScrollAreaConfig.inset
    : 0;
  return Math.max(0, clientSize - ScrollAreaConfig.inset * 2 - corner);
}

export function setAxisScroll(
  viewport: HTMLElement | undefined,
  direction: DirectionType,
  value: number
): void {
  if (!viewport) return;
  const { client, scroll, pos } = AXIS[direction];
  viewport[pos] = clamp(
    value,
    0,
    Math.max(0, viewport[scroll] - viewport[client])
  );
}

export function buildScrollbars(
  viewport: HTMLElement | undefined,
  axes: ScrollAreaAxes,
  disabled: boolean,
  overflowBehavior: ScrollAreaOverflow,
  minThumbSize: number,
  labels: Record<DirectionType, string>,
  announcedPos?: Record<DirectionType, number>
): ScrollbarItem[] {
  // Single DOM geometry read per enabled axis
  const visible = DIRECTIONS.flatMap((direction) => {
    if (axes !== 'both' && axes !== direction) return [];
    const { client, scroll, pos } = AXIS[direction];
    const clientSize = viewport ? viewport[client] : 0;
    const scrollSize = viewport ? viewport[scroll] : 0;
    const scrollPos = viewport ? viewport[pos] : 0;
    const hasOverflow =
      clientSize > 0 &&
      scrollSize - clientSize > ScrollAreaConfig.overflowTolerance;

    return hasOverflow || overflowBehavior === 'disabled'
      ? [{ direction, clientSize, scrollSize, scrollPos, hasOverflow }]
      : [];
  });

  const hasCorner = visible.length === 2;

  return visible.map(
    ({ direction, clientSize, scrollSize, scrollPos, hasOverflow }) => {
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
        maxScroll > 0 && maxOffset > 0
          ? (clampedPos / maxScroll) * maxOffset
          : 0;
      const transform =
        direction === 'vertical'
          ? `translate3d(0, ${thumbOffset}px, 0)`
          : `translate3d(${thumbOffset}px, 0, 0)`;

      const settledPos = clamp(
        announcedPos ? announcedPos[direction] : scrollPos,
        0,
        maxScroll
      );
      const valueNow =
        maxScroll > 0 ? Math.round((settledPos / maxScroll) * 100) : 0;

      return {
        direction,
        ariaLabel: labels[direction],
        clientSize,
        scrollPos,
        trackSize,
        maxScroll: Math.round(maxScroll),
        valueNow,
        valueText: `${valueNow}%`,
        thumbSize,
        thumbOffset,
        transform,
        disabled: disabled || !hasOverflow,
      };
    }
  );
}

export function getKeyboardScrollTarget(
  key: string,
  bar: ScrollbarItem,
  pageFactor: number,
  shiftKey = false
): number | undefined {
  const { fwd, bwd } = AXIS[bar.direction];
  const pageStep = bar.clientSize * pageFactor;
  if (key === ' ') {
    return bar.scrollPos + (shiftKey ? -pageStep : pageStep);
  }
  const targets: Record<string, number> = {
    [fwd]: bar.scrollPos + ScrollAreaConfig.keyboardStep,
    [bwd]: bar.scrollPos - ScrollAreaConfig.keyboardStep,
    PageDown: bar.scrollPos + pageStep,
    PageUp: bar.scrollPos - pageStep,
    Home: 0,
    End: bar.maxScroll,
  };
  return Object.hasOwn(targets, key) ? targets[key] : undefined;
}

export function getTrackPageClickTarget(
  event: PointerEvent,
  barElement: HTMLElement,
  bar: ScrollbarItem,
  pageFactor: number
): number | undefined {
  const { coord, edge } = AXIS[bar.direction];
  const offset = event[coord] - barElement.getBoundingClientRect()[edge];
  if (offset >= bar.thumbOffset && offset <= bar.thumbOffset + bar.thumbSize) {
    return undefined;
  }
  return (
    bar.scrollPos +
    (offset < bar.thumbOffset ? -1 : 1) * bar.clientSize * pageFactor
  );
}

export function startThumbDrag(
  doc: Document,
  startEvent: PointerEvent,
  initialBar: ScrollbarItem,
  getBar: () => ScrollbarItem | undefined,
  onScroll: (nextScroll: number) => void,
  onEnd: () => void
): () => void {
  let active = true;
  const win = doc.defaultView;
  const { coord } = AXIS[initialBar.direction];
  const startPointer = startEvent[coord];
  const startScroll = initialBar.scrollPos;

  const handleMove = (moveEvent: PointerEvent): void => {
    const bar = getBar();
    const maxOffset = bar ? bar.trackSize - bar.thumbSize : 0;
    if (!active || !bar || bar.disabled || bar.maxScroll <= 0 || maxOffset <= 0) {
      return;
    }
    onScroll(
      startScroll + ((moveEvent[coord] - startPointer) / maxOffset) * bar.maxScroll
    );
  };

  const handleEnd = (): void => {
    if (!active) return;
    active = false;
    doc.removeEventListener('pointermove', handleMove);
    DRAG_END_EVENTS.forEach((evt) => doc.removeEventListener(evt, handleEnd));
    win?.removeEventListener('blur', handleEnd);
    onEnd();
  };

  doc.addEventListener('pointermove', handleMove);
  DRAG_END_EVENTS.forEach((evt) => doc.addEventListener(evt, handleEnd));
  win?.addEventListener('blur', handleEnd);
  return handleEnd;
}

export function blurScrollbarInHost(doc: Document, host: HTMLElement): void {
  const active = doc.activeElement as HTMLElement | null;
  if (
    active &&
    host.contains(active) &&
    active.getAttribute('role') === 'scrollbar'
  ) {
    active.blur();
  }
}

export function createDebouncedSync(
  delayMs: number,
  commit: () => void
): DebouncedSync {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const cancel = (): void => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const flush = (): void => {
    cancel();
    commit();
  };

  const schedule = (): void => {
    cancel();
    timer = setTimeout(() => {
      timer = null;
      commit();
    }, delayMs);
  };

  return { schedule, flush, cancel };
}

export function observeScrollLayout(
  viewport: HTMLElement | undefined,
  content: HTMLElement | undefined,
  win: Window | null,
  onLayoutChange: () => void
): () => void {
  let rafId: number | null = null;
  const schedule = (): void => {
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

  const ro =
    typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
  if (viewport) ro?.observe(viewport);
  if (content) ro?.observe(content);

  const mo =
    typeof MutationObserver !== 'undefined'
      ? new MutationObserver(schedule)
      : null;
  if (content) {
    mo?.observe(content, { childList: true, subtree: true, characterData: true });
  }
  win?.addEventListener('resize', schedule, { passive: true });

  return () => {
    if (rafId !== null && win && typeof win.cancelAnimationFrame === 'function') {
      win.cancelAnimationFrame(rafId);
    }
    ro?.disconnect();
    mo?.disconnect();
    win?.removeEventListener('resize', schedule);
  };
}