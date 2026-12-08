import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Signal,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { IonButtonComponent } from '../../button/button.component';
import { IonTooltipDirective } from '../../tooltip/tooltip.directive';
import { TooltipPosition } from '../../core/types/tooltip';
import { IonMonthSelectorComponent } from './month-selector/month-selector.component';
import { IonYearSelectorComponent } from './year-selector/year-selector.component';
import {
  canGoToNextMonth,
  canGoToNextYear,
  canGoToPreviousMonth,
  canGoToPreviousYear,
} from './utils/control-picker-dates.utils';
import {
  consumeEvent,
  findFocusedIndex,
  getHorizontalTargetIndex,
  queryElements,
} from './utils/control-picker-focus.utils';

export type TypeEvents =
  | 'previousYear'
  | 'previousMonth'
  | 'nextMonth'
  | 'nextYear'
  | 'changeMonth'
  | 'changeYear';

type Events = {
  type: TypeEvents;
  value?: string;
};

export interface ControlEvent {
  event?: Events;
}

export interface IonControlPickerComponentProps {
  month: string;
  year: string;
}

const HEADER_CONTROLS =
  '.container-controls button:not(:disabled), .container-controls [tabindex="0"]';

/**
 * Cabeçalho do date-picker: ano/mês anterior e próximo, e os rótulos que
 * abrem os seletores de mês (`ion-month-selector`) e ano (`ion-year-selector`).
 */
@Component({
  selector: 'ion-control-picker',
  imports: [
    IonButtonComponent,
    IonTooltipDirective,
    IonMonthSelectorComponent,
    IonYearSelectorComponent,
  ],
  templateUrl: './control-picker.component.html',
  styleUrls: ['./control-picker.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'group',
    'aria-label': 'Datepicker navigation',
  },
})
export class IonControlPickerComponent {
  month = input<string>('');
  monthLabelId = input<string>('calendar-month-label');
  year = input<string>('');
  yearLabelId = input<string>('calendar-year-label');
  controlPickerEvent = output<ControlEvent>();
  focusCalendar = output<void>();
  TooltipPosition = TooltipPosition;

  showContainerToChooseMonth = signal(false);
  showContainerToChooseYear = signal(false);
  isSelectingMonthOrYear = computed(
    () => this.showContainerToChooseMonth() || this.showContainerToChooseYear(),
  );
  canGoPreviousYear = computed(() => canGoToPreviousYear(this.year()));
  canGoNextYear = computed(() => canGoToNextYear(this.year()));
  canGoPreviousMonth = computed(() =>
    canGoToPreviousMonth(this.year(), this.month()),
  );
  canGoNextMonth = computed(() => canGoToNextMonth(this.year(), this.month()));

  readonly yearSelector = viewChild(IonYearSelectorComponent);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly monthLabel =
    viewChild<ElementRef<HTMLElement>>('monthLabel');
  private readonly yearLabel = viewChild<ElementRef<HTMLElement>>('yearLabel');
  private lastFocusedControlIndex = 0;

  // ---------------------------------------------------------------- navegação

  handlePreviousYear(): void {
    this.navigate('previousYear', this.canGoPreviousYear(), 'start');
  }

  handlePreviousMonth(): void {
    this.navigate('previousMonth', this.canGoPreviousMonth(), 'start');
  }

  handleNextMonth(): void {
    this.navigate('nextMonth', this.canGoNextMonth(), 'end');
  }

  handleNextYear(): void {
    this.navigate('nextYear', this.canGoNextYear(), 'end');
  }

  onHeaderKeydown(event: KeyboardEvent): void {
    if (this.isSelectingMonthOrYear()) return;
    if (event.key === 'ArrowUp') return consumeEvent(event);

    const controls = this.headerControls();
    const current = findFocusedIndex(controls, document.activeElement);
    if (current === -1) return;

    const next = getHorizontalTargetIndex(event.key, current, controls.length);
    if (next !== null) {
      consumeEvent(event);
      this.lastFocusedControlIndex = next;
      controls[next]?.focus();
    } else if (event.key === 'ArrowDown') {
      consumeEvent(event);
      this.lastFocusedControlIndex = current;
      this.focusCalendar.emit();
    }
  }

  /** Usado pelo date-picker ao sair do calendário para cima (Shift+Tab/ArrowUp). */
  focusLastControl(): void {
    const controls = this.headerControls();
    (controls[this.lastFocusedControlIndex] ?? controls[0])?.focus();
  }

  // ---------------------------------------------------------------- seletores

  setVisibleContainerToChooseMonth(visible: boolean): void {
    if (visible) this.showContainerToChooseYear.set(false);
    this.showContainerToChooseMonth.set(visible);
    if (!visible) this.focusLabel(this.monthLabel);
  }

  setVisibleContainerToChooseYear(visible: boolean): void {
    if (visible) this.showContainerToChooseMonth.set(false);
    this.showContainerToChooseYear.set(visible);
    if (!visible) this.focusLabel(this.yearLabel);
  }

  handleChangeMonth(monthNumber: number): void {
    this.controlPickerEvent.emit({
      event: { type: 'changeMonth', value: String(monthNumber) },
    });
    this.setVisibleContainerToChooseMonth(false);
  }

  handleChangeYear(year: number): void {
    this.controlPickerEvent.emit({
      event: { type: 'changeYear', value: String(year) },
    });
    this.setVisibleContainerToChooseYear(false);
  }

  /** Usado pelo date-picker no Escape: fecha o seletor aberto, se houver. */
  closeActiveSelector(): void {
    if (this.showContainerToChooseMonth())
      this.setVisibleContainerToChooseMonth(false);
    else if (this.showContainerToChooseYear())
      this.setVisibleContainerToChooseYear(false);
  }

  // ---------------------------------------------------------------- privados

  /**
   * Emite a navegação. Se o botão clicado ficar desabilitado (chegou ao
   * limite de anos), o foco vai para o controle da borda.
   */
  private navigate(
    type: TypeEvents,
    allowed: boolean,
    edge: 'start' | 'end',
  ): void {
    if (!allowed) return;
    const trigger = document.activeElement as HTMLElement | null;
    this.controlPickerEvent.emit({ event: { type } });

    if (!trigger || !this.elementRef.nativeElement.contains(trigger)) return;
    const button =
      trigger.tagName === 'BUTTON'
        ? (trigger as HTMLButtonElement)
        : trigger.querySelector('button');

    requestAnimationFrame(() => {
      if (!button?.disabled) return;
      const controls = this.headerControls();
      const target = edge === 'start' ? controls[0] : controls[controls.length - 1];
      if (!target) return;
      this.lastFocusedControlIndex = controls.indexOf(target);
      target.focus();
    });
  }

  private focusLabel(label: Signal<ElementRef<HTMLElement> | undefined>): void {
    requestAnimationFrame(() => label()?.nativeElement.focus());
  }

  private headerControls(): HTMLElement[] {
    return queryElements(this.elementRef.nativeElement, HEADER_CONTROLS);
  }
}