import { DropdownItem } from '../../core/types/dropdown';
import { calculateVisibleChipCount } from './calculate-visible-chip-count';

export const CHIP_GAP = 8;

export function syncDropdownWidth(
  trigger: HTMLElement | null,
  panel: HTMLElement | null
): void {
  if (!trigger || !panel) return;

  const triggerWidth = trigger.getBoundingClientRect().width;
  if (triggerWidth > 0) {
    panel.style.width = `${triggerWidth}px`;
  }
}

export function updateVisibleCount(
  multiple: boolean,
  items: DropdownItem[],
  trigger: HTMLElement | null,
  measurement: HTMLElement | null,
  setVisibleCount: (count: number | null) => void
): void {
  if (!multiple || items.length === 0) {
    setVisibleCount(null);
    return;
  }

  const selectedValue = trigger?.querySelector<HTMLElement>('.selected-value');
  if (!trigger || !measurement || !selectedValue) {
    setVisibleCount(null);
    return;
  }

  const availableWidth = selectedValue.getBoundingClientRect().width;
  const chipElements = measurement.querySelectorAll('ion-chip');
  const chipWidths = Array.from(chipElements).map(
    (element) => element.getBoundingClientRect().width
  );

  if (
    availableWidth <= 0 ||
    chipWidths.length === 0 ||
    chipWidths.every((width) => width === 0)
  ) {
    setVisibleCount(null);
    return;
  }

  const counterMeasure = measurement.querySelector<HTMLElement>(
    '.overflow-counter-measure'
  );
  const getCounterWidth = (hiddenCount: number): number => {
    if (!counterMeasure) {
      return 30;
    }

    counterMeasure.textContent = `+${hiddenCount}`;
    return counterMeasure.getBoundingClientRect().width;
  };

  setVisibleCount(
    calculateVisibleChipCount(
      chipWidths,
      availableWidth,
      CHIP_GAP,
      getCounterWidth
    )
  );
}

export function disconnectResizeObserver(
  observer: ResizeObserver | null
): void {
  observer?.disconnect();
}

export function setupResizeObserver(
  trigger: HTMLElement | null,
  onResize: () => void,
  registerOnDestroy: (callback: () => void) => void
): ResizeObserver | null {
  if (!trigger || typeof ResizeObserver === 'undefined') {
    return null;
  }

  const observer = new ResizeObserver(onResize);
  observer.observe(trigger);
  registerOnDestroy(() => disconnectResizeObserver(observer));
  return observer;
}
