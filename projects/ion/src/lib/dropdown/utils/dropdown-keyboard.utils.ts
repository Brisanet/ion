import { DropdownItem } from '../../core/types/dropdown';

export interface DropdownKeyboardContext {
  options: () => DropdownItem[];
  activeIndex: () => number | null;
  setActiveIndex: (index: number | null) => void;
  enableSearch: () => boolean;
  isMultiple: () => boolean;
  canClear: () => boolean;
  closeOnClickOutside: () => boolean;
  listboxId: string;
  dropdownPanel: () => HTMLElement | null;
  optionList: () => HTMLElement | null;
  originElement: () => HTMLElement | null;
  selectOption: (option: DropdownItem) => void;
  closeDropdown: () => void;
}

export function getEnabledOptionIndices(options: DropdownItem[]): number[] {
  return options.reduce<number[]>(
    (indices, option, index) =>
      !option.disabled ? [...indices, index] : indices,
    []
  );
}

function scrollOptionIntoView(listboxId: string, index: number): void {
  requestAnimationFrame(() =>
    document
      .getElementById(`${listboxId}-option-${index}`)
      ?.scrollIntoView?.({ block: 'nearest' })
  );
}

export function setInitialDropdownFocus(
  context: DropdownKeyboardContext,
  preferLast = false
): void {
  if (context.enableSearch()) {
    context.setActiveIndex(null);
    requestAnimationFrame(() =>
      context.dropdownPanel()?.querySelector<HTMLElement>('input')?.focus()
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
  const initialIndex =
    selectedIndex ?? enabled[preferLast ? enabled.length - 1 : 0];

  context.setActiveIndex(initialIndex);
  requestAnimationFrame(() => {
    context.optionList()?.focus();
    scrollOptionIntoView(context.listboxId, initialIndex);
  });
}

export function moveActiveOption(
  context: DropdownKeyboardContext,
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
  scrollOptionIntoView(context.listboxId, nextIndex);
}

export function handleDropdownKeydown(
  event: KeyboardEvent,
  context: DropdownKeyboardContext
): void {
  const target = event.target as HTMLElement | null;
  const isInput = target?.tagName === 'INPUT';
  const isClear = target?.classList.contains('clear-button') ?? false;
  const panel = context.dropdownPanel();

  switch (event.key) {
    case 'Escape': {
      event.preventDefault();
      event.stopPropagation();
      context.closeDropdown();
      context.originElement()?.focus();
      break;
    }

    case 'Tab': {
      if (context.closeOnClickOutside()) {
        context.closeDropdown();
      }
      break;
    }

    case 'Home':
    case 'End': {
      if (isInput) return;
      const enabled = getEnabledOptionIndices(context.options());
      if (!enabled.length) return;

      event.preventDefault();
      const targetIndex =
        event.key === 'Home' ? enabled[0] : enabled[enabled.length - 1];
      context.setActiveIndex(targetIndex);
      context.optionList()?.focus();
      scrollOptionIntoView(context.listboxId, targetIndex);
      break;
    }

    case 'ArrowDown':
    case 'ArrowUp': {
      event.preventDefault();
      const isDown = event.key === 'ArrowDown';
      const enabled = getEnabledOptionIndices(context.options());
      const clearButton =
        panel?.querySelector<HTMLElement>('.clear-button') ?? null;
      const searchInput = panel?.querySelector<HTMLElement>('input') ?? null;

      // Saindo do input de busca ou do botão limpar para a lista
      if (isInput || isClear) {
        const nextControl = isClear
          ? searchInput
          : context.canClear()
            ? clearButton
            : null;

        if (nextControl && (!enabled.length || isClear === isDown)) {
          context.setActiveIndex(null);
          nextControl.focus();
          return;
        }

        if (!enabled.length) return;
        const index = enabled[isDown ? 0 : enabled.length - 1];
        context.setActiveIndex(index);
        context.optionList()?.focus();
        scrollOptionIntoView(context.listboxId, index);
        return;
      }

      // Navegando dentro da lista e chegando nas extremidades
      const atBoundary =
        !enabled.length ||
        context.activeIndex() === enabled[isDown ? enabled.length - 1 : 0];

      if (atBoundary) {
        const nextTarget = isDown
          ? context.canClear()
            ? clearButton
            : searchInput
          : searchInput ?? (context.canClear() ? clearButton : null);

        if (nextTarget) {
          context.setActiveIndex(null);
          nextTarget.focus();
          return;
        }
      }

      moveActiveOption(context, isDown ? 1 : -1);
      break;
    }

    case 'Enter':
    case ' ': {
      if (isClear || (isInput && event.key === ' ')) {
        return;
      }

      const index = context.activeIndex();
      const option = index !== null ? context.options()[index] : undefined;
      if (!option) return;

      event.preventDefault();
      context.selectOption(option);

      if (!context.isMultiple()) {
        context.originElement()?.focus();
      }
      break;
    }
  }
}