/**
 * Foco e teclado comuns ao cabeçalho e aos seletores de mês/ano.
 * Sem Angular: recebem elementos ou qualquer objeto com `nativeElement`.
 */
export interface NativeElementRef {
  nativeElement: HTMLElement;
}

/** Os seletores de mês e de ano são grids de 3 colunas. */
export const OPTION_GRID_COLUMNS = 3;

const OPTION_KEY_DELTAS: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -OPTION_GRID_COLUMNS,
  ArrowDown: OPTION_GRID_COLUMNS,
};

export function clampIndex(index: number, total: number): number {
  return Math.max(0, Math.min(total - 1, index));
}

/** Para a tecla aqui: sem ação padrão e sem chegar aos pais. */
export function consumeEvent(event: Event): void {
  event.preventDefault();
  event.stopPropagation();
}

/** Destino das setas num grid de opções, preso às bordas; `null` se não é seta. */
export function getOptionTargetIndex(
  key: string,
  index: number,
  total: number,
): number | null {
  const delta = OPTION_KEY_DELTAS[key];
  return delta === undefined ? null : clampIndex(index + delta, total);
}

/** ArrowLeft/ArrowRight numa barra de controles, sem dar a volta; `null` para outras teclas. */
export function getHorizontalTargetIndex(
  key: string,
  current: number,
  total: number,
): number | null {
  if (key !== 'ArrowRight' && key !== 'ArrowLeft') return null;
  return clampIndex(current + (key === 'ArrowRight' ? 1 : -1), total);
}

/** Deixa só a opção ativa com tabIndex=0 (roving tabindex) e, se pedido, foca nela. */
export function setRovingTabIndex(
  options: readonly NativeElementRef[],
  activeIndex: number,
  focus = false,
): void {
  options.forEach((option, i) => {
    const button = option.nativeElement?.querySelector('button');
    if (!button) return;
    button.tabIndex = i === activeIndex ? 0 : -1;
    if (focus && i === activeIndex) button.focus();
  });
}

/** `true` se `active` é o próprio elemento ou está dentro dele. */
export function isFocusWithin(
  element: Element | null | undefined,
  active: Element | null,
): boolean {
  return Boolean(
    element &&
    (element === active || (active !== null && element.contains(active))),
  );
}

export function findFocusedIndex(
  elements: readonly HTMLElement[],
  active: Element | null,
): number {
  return elements.findIndex((el) => isFocusWithin(el, active));
}

export function queryElements(
  root: ParentNode,
  selector: string,
): HTMLElement[] {
  return Array.from(root.querySelectorAll(selector)) as HTMLElement[];
}

/**
 * Teclado de um painel de seleção (mês ou ano): Tab/Shift+Tab ficam presos
 * dentro do painel e Escape chama `onClose` sem chegar ao date-picker.
 */
export function handlePanelKeydown(
  event: KeyboardEvent,
  panel: HTMLElement,
  onClose: () => void,
): void {
  if (event.key === 'Escape') {
    consumeEvent(event);
    onClose();
    return;
  }
  if (event.key !== 'Tab') return;

  const focusables = queryElements(panel, 'button:not(:disabled)').filter(
    (button) => button.tabIndex >= 0,
  );
  if (!focusables.length) {
    event.preventDefault();
    return;
  }

  consumeEvent(event);
  const current = findFocusedIndex(focusables, document.activeElement);
  const step = event.shiftKey ? -1 : 1;
  const next =
    current === -1
      ? 0
      : (current + step + focusables.length) % focusables.length;
  focusables[next]?.focus();
}