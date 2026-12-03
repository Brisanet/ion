import { DropdownItem } from '../../core/types/dropdown';

export function getActiveDescendantId(
  isOpen: boolean,
  loading: boolean,
  activeIndex: number | null,
  options: DropdownItem[],
  listboxId: string
): string | null {
  const option =
    activeIndex === null ? undefined : options[activeIndex];
  return isOpen &&
    !loading &&
    activeIndex !== null &&
    option &&
    !option.disabled
    ? `${listboxId}-option-${activeIndex}`
    : null;
}

export function getAccessibilityAnnouncement(
  isOpen: boolean,
  loading: boolean,
  options: DropdownItem[],
  multiple: boolean,
  selectedLabel: string
): string {
  const count = options.length;
  const optionsMessage = loading
    ? 'Carregando opções.'
    : count
      ? `${count} ${count === 1 ? 'opção disponível' : 'opções disponíveis'}.`
      : 'Nenhuma opção disponível.';
  const selectionMessage = selectedLabel
    ? `${multiple ? 'Selecionados' : 'Selecionado'}: ${selectedLabel}.`
    : 'Nenhuma opção selecionada.';

  return isOpen
    ? `${optionsMessage} ${selectionMessage}`
    : selectionMessage;
}

export function syncDropdownAccessibility(
  isOpen: boolean,
  trigger: HTMLElement | null,
  options: DropdownItem[],
  activeIndex: number | null,
  isMultiple: boolean,
  instanceId: string,
  listboxId: string
): HTMLElement | null {
  const panels = Array.from(
    document.querySelectorAll<HTMLElement>(
      '.cdk-overlay-pane .container-options'
    )
  );
  if (!isOpen || !trigger || !panels.length) {
    return null;
  }

  const panel =
    panels.find(
      (element) => element.getAttribute('data-select-field-id') === instanceId
    ) ?? panels[panels.length - 1];

  panel.setAttribute('data-select-field-id', instanceId);

  const listbox = panel.querySelector<HTMLElement>('.options-list');
  if (listbox) {
    listbox.id = listboxId;
    listbox.setAttribute('role', 'listbox');
    if (isMultiple) {
      listbox.setAttribute('aria-multiselectable', 'true');
    } else {
      listbox.removeAttribute('aria-multiselectable');
    }
  }

  panel
    .querySelectorAll<HTMLElement>('.ion-dropdown-item')
    .forEach((element, index) => {
      const option = options[index];
      if (!option) return;
      element.id = `${listboxId}-option-${index}`;
      element.setAttribute('role', 'option');
      element.setAttribute('aria-selected', String(!!option.selected));
      element.setAttribute('aria-disabled', String(!!option.disabled));
      element.classList.toggle('dropdown-item-active', activeIndex === index);
      element.classList.toggle(
        'dropdown-item-selected',
        !!option.selected && !option.disabled
      );
    });

  return panel;
}

export function syncChipAccessibility(
  trigger: HTMLElement | null,
  items: DropdownItem[],
  isDisabled: boolean,
  canRemove: boolean,
  getOptionLabel: (item: DropdownItem) => string
): void {
  if (!trigger) return;

  trigger
    .querySelectorAll<HTMLElement>('.selected-value ion-chip')
    .forEach((chip, index) => {
      const button = chip.querySelector<HTMLButtonElement>('button.ion-chip');
      const icon = button?.querySelector<HTMLElement>('ion-icon');
      if (!button || !icon || !items[index]) return;

      button.setAttribute('tabindex', '-1');
      button.setAttribute('role', 'none');
      icon.setAttribute('tabindex', isDisabled ? '-1' : '0');
      icon.setAttribute('role', 'button');
      icon.setAttribute('aria-label', `Remover ${getOptionLabel(items[index])}`);
      icon.setAttribute('aria-disabled', String(!canRemove));
    });
}
