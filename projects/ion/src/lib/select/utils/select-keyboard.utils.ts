import { DropdownItem } from '../../core/types/dropdown';

export const CHIP_REMOVE_KEYS = new Set([
  'Backspace',
  'Delete',
  'Enter',
  ' ',
  'Spacebar',
]);

export interface SelectKeyboardContext {
  isDisabled: () => boolean;
  isOpen: () => boolean;
  setOpen: (isOpen: boolean) => void;
  enableSearch: () => boolean;
  options: () => DropdownItem[];
  activeIndex: () => number | null;
  setActiveIndex: (index: number | null) => void;
  isMultiple: () => boolean;
  selectedItems: () => DropdownItem[];
  isRequired: () => boolean;
  dropdownPanel: () => HTMLElement | null;
  selectTrigger: () => HTMLElement | null;
  listboxId: string;
  closeDropdown: () => void;
  selectOption: (option: DropdownItem) => void;
  handleChipEvents: (item: DropdownItem) => void;
  scheduleAfterRender: (callback: () => void) => void;
}

export function getEnabledOptionIndices(options: DropdownItem[]): number[] {
  return options.reduce<number[]>(
    (indices, option, index) =>
      !option.disabled ? [...indices, index] : indices,
    []
  );
}

export function setInitialActiveOption(
  context: SelectKeyboardContext,
  preferLast: boolean
): void {
  if (context.enableSearch()) {
    context.setActiveIndex(null);
    context.scheduleAfterRender(
      () => context.dropdownPanel()?.querySelector<HTMLElement>('input')?.focus()
    );
    return;
  }

  const options = context.options();
  const enabled = getEnabledOptionIndices(options);
  if (!enabled.length) {
    context.setActiveIndex(null);
    return;
  }
  const selectedIndex = enabled.find((index) => options[index].selected);
  context.setActiveIndex(
    selectedIndex ?? enabled[preferLast ? enabled.length - 1 : 0]
  );
}

export function moveActiveOption(
  context: SelectKeyboardContext,
  direction: 1 | -1
): void {
  const enabled = getEnabledOptionIndices(context.options());
  if (!enabled.length) {
    context.setActiveIndex(null);
    return;
  }
  const currentPosition = enabled.indexOf(context.activeIndex() ?? -1);
  const nextPosition =
    currentPosition < 0
      ? direction === 1
        ? 0
        : enabled.length - 1
      : (currentPosition + direction + enabled.length) % enabled.length;
  const nextIndex = enabled[nextPosition];
  context.setActiveIndex(nextIndex);
  requestAnimationFrame(() =>
    document
      .getElementById(`${context.listboxId}-option-${nextIndex}`)
      ?.scrollIntoView?.({ block: 'nearest' })
  );
}

export function handleTriggerKeydown(
  event: KeyboardEvent,
  context: SelectKeyboardContext
): void {
  if (
    context.isDisabled() ||
    (event.target instanceof HTMLElement &&
      (event.target.closest('.action-slot') ||
        event.target.closest('.selected-value ion-chip')))
  ) {
    return;
  }

  switch (event.key) {
    case 'ArrowDown':
    case 'ArrowUp': {
      event.preventDefault();
      if (!context.isOpen()) {
        context.setOpen(true);
        setInitialActiveOption(context, event.key === 'ArrowUp');
        break;
      }
      const enabled = getEnabledOptionIndices(context.options());
      const isDown = event.key === 'ArrowDown';
      const atBoundary =
        !enabled.length ||
        context.activeIndex() === enabled[isDown ? enabled.length - 1 : 0];
      const panel = context.dropdownPanel();
      const clearButton =
        panel?.querySelector<HTMLElement>('.clear-button') ?? null;
      const searchInput =
        panel?.querySelector<HTMLElement>('input') ?? null;
      const canClear =
        context.isMultiple() &&
        context.selectedItems().length > 0 &&
        !context.isRequired() &&
        !!clearButton;

      if (atBoundary) {
        const target = isDown
          ? canClear
            ? clearButton
            : searchInput
          : searchInput ?? (canClear ? clearButton : null);
        if (target) {
          context.setActiveIndex(null);
          target.focus();
          break;
        }
      }
      moveActiveOption(context, isDown ? 1 : -1);
      break;
    }
    case 'Enter':
    case ' ': {
      event.preventDefault();
      if (!context.isOpen()) {
        context.setOpen(true);
        setInitialActiveOption(context, false);
      } else {
        const index = context.activeIndex();
        const option = index === null ? undefined : context.options()[index];
        if (option) context.selectOption(option);
      }
      break;
    }
    case 'Escape':
      if (context.isOpen()) {
        event.preventDefault();
        context.closeDropdown();
        context.selectTrigger()?.focus();
      }
      break;
    case 'Tab':
      if (context.isOpen()) {
        context.closeDropdown();
      }
      break;
  }
}

export function handleOverlayKeydown(
  event: KeyboardEvent,
  context: SelectKeyboardContext
): void {
  const target = event.target;
  const panel = context.dropdownPanel();
  if (
    !context.isOpen() ||
    !(target instanceof HTMLElement) ||
    !panel?.contains(target)
  ) {
    return;
  }

  if (event.key === 'Escape') {
    event.preventDefault();
    context.closeDropdown();
    context.selectTrigger()?.focus();
    return;
  }

  if (event.key === 'Tab') {
    context.closeDropdown();
    context.selectTrigger()?.focus();
    return;
  }

  const isClear = target.classList.contains('clear-button');
  const isInput = target.tagName === 'INPUT';
  if ((!isClear && !isInput) || !['ArrowDown', 'ArrowUp'].includes(event.key)) {
    return;
  }

  event.preventDefault();
  const isDown = event.key === 'ArrowDown';
  const enabled = getEnabledOptionIndices(context.options());
  const nextControl = isClear
    ? panel.querySelector<HTMLElement>('input')
    : context.isMultiple() &&
        context.selectedItems().length > 0 &&
        !context.isRequired()
      ? panel.querySelector<HTMLElement>('.clear-button')
      : null;

  if (nextControl && (!enabled.length || isClear === isDown)) {
    context.setActiveIndex(null);
    nextControl.focus();
    return;
  }

  if (!enabled.length) return;

  context.selectTrigger()?.focus();
  const index = enabled[isDown ? 0 : enabled.length - 1];
  context.setActiveIndex(index);
  requestAnimationFrame(() =>
    document
      .getElementById(`${context.listboxId}-option-${index}`)
      ?.scrollIntoView?.({ block: 'nearest' })
  );
}

export function handleOverlayFocusIn(
  event: FocusEvent,
  context: SelectKeyboardContext
): void {
  const target = event.target;
  const panel = context.dropdownPanel();
  if (
    context.isOpen() &&
    target instanceof HTMLElement &&
    panel?.contains(target) &&
    (target.tagName === 'INPUT' || target.classList.contains('clear-button'))
  ) {
    context.setActiveIndex(null);
  }
}

export function getChipCloseIcon(event: Event): Element | null {
  const icon =
    event.target instanceof Element ? event.target.closest('ion-icon') : null;
  return icon && icon.closest('ion-chip') === event.currentTarget ? icon : null;
}

export function removeChipAndRestoreFocus(
  item: DropdownItem,
  chip: HTMLElement,
  context: SelectKeyboardContext
): void {
  const trigger = context.selectTrigger();
  const chips = Array.from(
    trigger?.querySelectorAll<HTMLElement>('.selected-value ion-chip') ?? []
  );
  const chipIndex = chips.indexOf(chip);
  const previousCount = context.selectedItems().length;

  context.handleChipEvents(item);
  if (context.selectedItems().length === previousCount) return;

  context.scheduleAfterRender(() => {
    const currentTrigger = context.selectTrigger();
    const closeIcons = Array.from(
      currentTrigger?.querySelectorAll<HTMLElement>(
        '.selected-value ion-chip ion-icon'
      ) ?? []
    );
    (closeIcons[Math.min(chipIndex, closeIcons.length - 1)] ?? currentTrigger)
      ?.focus();
  });
}

export function handleChipClick(
  event: MouseEvent,
  item: DropdownItem,
  context: SelectKeyboardContext
): void {
  if (getChipCloseIcon(event)) {
    event.stopPropagation();
    removeChipAndRestoreFocus(item, event.currentTarget as HTMLElement, context);
  }
}

export function handleChipKeydown(
  event: KeyboardEvent,
  item: DropdownItem,
  context: SelectKeyboardContext
): void {
  if (!getChipCloseIcon(event)) {
    return;
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    if (context.isOpen()) {
      context.closeDropdown();
    }
    context.selectTrigger()?.focus();
    return;
  }
  if (!CHIP_REMOVE_KEYS.has(event.key)) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  removeChipAndRestoreFocus(item, event.currentTarget as HTMLElement, context);
}
