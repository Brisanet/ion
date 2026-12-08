import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { IonButtonComponent } from '../../../button/button.component';
import { IonDividerComponent } from '../../../divider/divider.component';
import { IonTooltipDirective } from '../../../tooltip/tooltip.directive';
import { TooltipPosition } from '../../../core/types/tooltip';
import {
  YEAR_RANGE_SIZE,
  buildYearRange,
  canShowNextYears,
  canShowPreviousYears,
  getYearRangeAriaLabel,
  resolveReferenceYear,
} from '../utils/control-picker-dates.utils';
import {
  clampIndex,
  consumeEvent,
  findFocusedIndex,
  getHorizontalTargetIndex,
  getOptionTargetIndex,
  handlePanelKeydown,
  isFocusWithin,
  queryElements,
  setRovingTabIndex,
} from '../utils/control-picker-focus.utils';
import { resolveYearOptionKey } from './year-option-keys';

const HEADER_CONTROLS = '#year-options .header button:not(:disabled)';
const PAGER = {
  [-1]: '[data-testid="btn-show-previous-years"] button',
  [1]: '[data-testid="btn-show-next-years"] button',
};

/**
 * Painel de anos: páginas de 15 anos, cabeçalho com paginação e grid 3x5
 * com roving tabindex. Ao abrir, foca o ano exibido.
 */
@Component({
  selector: 'ion-year-selector',
  imports: [IonButtonComponent, IonDividerComponent, IonTooltipDirective],
  templateUrl: './year-selector.component.html',
  styleUrls: ['./year-selector.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IonYearSelectorComponent implements AfterViewInit {
  year = input<string>('');
  yearSelected = output<number>();
  closed = output<void>();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly TooltipPosition = TooltipPosition;
  /** Página atual; começa na que contém o ano exibido. */
  readonly rangeYear = linkedSignal(() =>
    buildYearRange(resolveReferenceYear(this.year())),
  );
  readonly canShowPrevious = computed(() =>
    canShowPreviousYears(this.rangeYear()),
  );
  readonly canShowNext = computed(() => canShowNextYears(this.rangeYear()));
  /** Texto do aria-live do control-picker (anunciado quando muda a página). */
  readonly ariaLabel = computed(() =>
    getYearRangeAriaLabel(this.rangeYear()),
  );

  private readonly announcedIndex = signal(0);
  private activeIndex = 0;
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly options = viewChildren('yearOption', { read: ElementRef });

  ngAfterViewInit(): void {
    const index = Math.max(0, this.rangeYear().indexOf(Number(this.year())));
    requestAnimationFrame(() => this.focusOption(index));
  }

  showPage(direction: -1 | 1): void {
    if (direction === -1 ? !this.canShowPrevious() : !this.canShowNext())
      return;

    const pager = this.host.nativeElement.querySelector(PAGER[direction]);
    const pagerWasFocused = isFocusWithin(pager, document.activeElement);

    this.rangeYear.set(
      buildYearRange(this.rangeYear()[0] + direction * YEAR_RANGE_SIZE),
    );
    this.cdr.detectChanges();
    this.syncTabIndex();

    // O botão de paginação focado ficou desabilitado no limite: foco vai para a borda.
    const reachedLimit =
      direction === -1 ? !this.canShowPrevious() : !this.canShowNext();
    if (!pagerWasFocused || !reachedLimit) return;
    const controls = this.headerControls();
    const fallback =
      direction === -1 ? controls[0] : controls[controls.length - 1];
    if (fallback) fallback.focus();
    else this.focusOption(direction === -1 ? 0 : this.rangeYear().length - 1);
  }

  onHeaderKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp') return consumeEvent(event);

    const controls = this.headerControls();
    const current = findFocusedIndex(controls, document.activeElement);
    if (current === -1) return;

    if (event.key === 'PageUp' || event.key === 'PageDown') {
      consumeEvent(event);
      return this.showPage(event.key === 'PageUp' ? -1 : 1);
    }

    const target =
      getHorizontalTargetIndex(event.key, current, controls.length) ??
      (event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? controls.length - 1
          : null);
    if (target !== null) {
      consumeEvent(event);
      controls[target]?.focus();
    } else if (event.key === 'ArrowDown') {
      consumeEvent(event);
      this.focusOption(this.activeIndex);
    }
  }

  onOptionKeydown(event: KeyboardEvent, index: number): void {
    const total = this.rangeYear().length;
    const action = resolveYearOptionKey(
      event.key,
      index,
      total,
      this.canShowPrevious(),
      this.canShowNext(),
    );

    if (action.type === 'move') {
      const target = getOptionTargetIndex(event.key, index, total);
      if (target === null) return;
      event.preventDefault();
      setRovingTabIndex(this.options(), target, true);
      return;
    }

    consumeEvent(event);
    if (action.type === 'focusOption') {
      this.focusOption(action.index);
    } else if (action.type === 'focusHeader') {
      this.activeIndex = index;
      const controls = this.headerControls();
      (action.edge === 'end'
        ? controls[controls.length - 1]
        : controls[0]
      )?.focus();
    } else if (action.type === 'page') {
      this.showPage(action.direction);
      this.cdr.detectChanges();
      this.focusOption(
        action.focusIndex === 'last'
          ? this.rangeYear().length - 1
          : action.focusIndex,
      );
    }
  }

  private focusOption(index: number): void {
    this.activeIndex = clampIndex(index, this.options().length);
    this.announcedIndex.set(this.activeIndex);
    setRovingTabIndex(this.options(), this.activeIndex, true);
  }

  private syncTabIndex(): void {
    const options = this.options();
    if (!options.length) return;
    this.activeIndex = clampIndex(this.activeIndex, options.length);
    setRovingTabIndex(options, this.activeIndex);
  }

  private headerControls(): HTMLElement[] {
    return queryElements(this.host.nativeElement, HEADER_CONTROLS);
  }

  onPanelKeydown(event: KeyboardEvent): void {
    handlePanelKeydown(event, this.host.nativeElement, () =>
      this.closed.emit(),
    );
  }
}