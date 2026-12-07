
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Signal,
  input,
  output,
  signal,
  viewChild,
  viewChildren,
  inject,
  computed,
  ChangeDetectorRef,
} from '@angular/core';
import { IonButtonComponent } from '../../button/button.component';
import { IonDividerComponent } from '../../divider/divider.component';
import { IonTooltipDirective } from '../../tooltip/tooltip.directive';
import { TooltipPosition } from '../../core/types/tooltip';
import { MAX_YEAR, MIN_YEAR } from '../core/calendar';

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

const YEAR_RANGE_SIZE = 15;

@Component({
  selector: 'ion-control-picker',
  standalone: true,
  imports: [
    IonButtonComponent,
    IonTooltipDirective,
    IonDividerComponent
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
  TooltipPosition = TooltipPosition;

  months = [
    'Jan',
    'Fev',
    'Mar',
    'Abr',
    'Mai',
    'Jun',
    'Jul',
    'Ago',
    'Set',
    'Out',
    'Nov',
    'Dez',
  ];
  showContainerToChooseMonth = signal(false);
  showContainerToChooseYear = signal(false);
  isSelectingMonthOrYear = computed(
    () => this.showContainerToChooseMonth() || this.showContainerToChooseYear(),
  );
  rangeYear = signal<number[]>([]);
  private readonly activeYearIndexSignal = signal(0);
  yearRangeAriaLabel = computed(() => {
    const range = this.rangeYear();
    if (!range.length) return 'Selecione um ano';
    const focusedYear = range[this.activeYearIndexSignal()] ?? range[0];
    return `Anos de ${range[0]} a ${range[range.length - 1]}. ${focusedYear}`;
  });

  canShowPreviousYears = computed(
    () => (this.rangeYear()[0] ?? MIN_YEAR) > MIN_YEAR,
  );
  canShowNextYears = computed(() => {
    const range = this.rangeYear();
    return (range[range.length - 1] ?? MAX_YEAR) < MAX_YEAR;
  });
  canGoPreviousYear = computed(() => Number(this.year() || MIN_YEAR) > MIN_YEAR);
  canGoNextYear = computed(() => Number(this.year() || MIN_YEAR) < MAX_YEAR);
  canGoPreviousMonth = computed(() => this.canGoPreviousYear() || !this.isBoundaryMonth('jan'));
  canGoNextMonth = computed(() => this.canGoNextYear() || !this.isBoundaryMonth('dez'));

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly monthLabel = viewChild<ElementRef<HTMLElement>>('monthLabel');
  private readonly yearLabel = viewChild<ElementRef<HTMLElement>>('yearLabel');
  private readonly monthOptions = viewChildren('monthOption', { read: ElementRef });
  private readonly yearOptions = viewChildren('yearOption', { read: ElementRef });
  private activeYearOptionIndex = 0;

  handlePreviousYear(): void {
    if (!this.canGoPreviousYear()) return;
    const activeEl = document.activeElement as HTMLElement | null;
    this.controlPickerEvent.emit({ event: { type: 'previousYear' } });
    this.redirectFocusIfDisabled(activeEl, 'start');
  }

  handlePreviousMonth(): void {
    if (!this.canGoPreviousMonth()) return;
    const activeEl = document.activeElement as HTMLElement | null;
    this.controlPickerEvent.emit({ event: { type: 'previousMonth' } });
    this.redirectFocusIfDisabled(activeEl, 'start');
  }

  handleNextMonth(): void {
    if (!this.canGoNextMonth()) return;
    const activeEl = document.activeElement as HTMLElement | null;
    this.controlPickerEvent.emit({ event: { type: 'nextMonth' } });
    this.redirectFocusIfDisabled(activeEl, 'end');
  }

  handleNextYear(): void {
    if (!this.canGoNextYear()) return;
    const activeEl = document.activeElement as HTMLElement | null;
    this.controlPickerEvent.emit({ event: { type: 'nextYear' } });
    this.redirectFocusIfDisabled(activeEl, 'end');
  }

 private redirectFocusIfDisabled(
    triggerElement: HTMLElement | null,
    edge: 'start' | 'end',
  ): void {
    if (
      !triggerElement ||
      !this.elementRef.nativeElement.contains(triggerElement)
    ) {
      return;
    }

    const buttonEl =
      triggerElement.tagName === 'BUTTON'
        ? (triggerElement as HTMLButtonElement)
        : triggerElement.querySelector('button');

    requestAnimationFrame(() => {
      if (!buttonEl?.disabled) {
        return;
      }

      const controls = this.getHeaderControls();
      const target =
        edge === 'start' ? controls[0] : controls[controls.length - 1];

      if (target) {
        this.lastFocusedControlIndex = controls.indexOf(target);
        target.focus();
      }
    });
  }

  private isBoundaryMonth(prefix: 'jan' | 'dez'): boolean {
    const normalized = this.month().trim().toLocaleLowerCase();
    return prefix === 'jan'
      ? normalized.startsWith('jan')
      : normalized.startsWith('dez') || normalized.startsWith('dec');
  }

  setVisibleContainerToChooseMonth(visible: boolean): void {
    if (!visible) {
      this.showContainerToChooseMonth.set(false);
      this.focusLabel(this.monthLabel);
      return;
    }

    this.showContainerToChooseYear.set(false);
    const monthIndex = this.getCurrentMonthIndex();
    this.showContainerToChooseMonth.set(visible);
    requestAnimationFrame(() => this.focusMonthOption(monthIndex));
  }

  handleChangeMonth(monthNumber: number): void {
    this.controlPickerEvent.emit({
      event: { type: 'changeMonth', value: String(monthNumber) },
    });
    this.setVisibleContainerToChooseMonth(false);
  }

  setVisibleContainerToChooseYear(visible: boolean): void {
    if (!visible) {
      this.showContainerToChooseYear.set(false);
      this.focusLabel(this.yearLabel);
      return;
    }

    this.setRangeYear();
    
    this.showContainerToChooseMonth.set(false);
    const yearIndex = this.rangeYear().indexOf(Number(this.year()));
    const activeIndex = yearIndex >= 0 ? yearIndex : 0;
    this.showContainerToChooseYear.set(visible);
    requestAnimationFrame(() => this.focusYearOption(activeIndex));
  }

  handleChangeYear(year: number): void {
    this.controlPickerEvent.emit({
      event: { type: 'changeYear', value: String(year) },
    });
    this.setVisibleContainerToChooseYear(false);
  }

  setRangeYear(referenceYear?: number): void {
    const year = referenceYear ?? Number(this.year() || new Date().getFullYear());
    const clampedYear = Math.max(MIN_YEAR, Math.min(MAX_YEAR, year));
    const initialYear =
      Math.floor((clampedYear - MIN_YEAR) / YEAR_RANGE_SIZE) * YEAR_RANGE_SIZE +
      MIN_YEAR;
    const finalYear = Math.min(MAX_YEAR, initialYear + YEAR_RANGE_SIZE - 1);
    const range: number[] = [];

    for (let newYear = initialYear; newYear <= finalYear; newYear++) {
      range.push(newYear);
    }

    this.rangeYear.set(range);
  }

  handleShowPreviousYears(): void {
    if (!this.canShowPreviousYears()) return;
    const prevBtn = this.elementRef.nativeElement.querySelector(
      '[data-testid="btn-show-previous-years"] button',
    ) as HTMLButtonElement | null;
    const wasFocused =
      document.activeElement === prevBtn ||
      prevBtn?.contains(document.activeElement);

    const firstYear = this.rangeYear()[0];
    this.setRangeYear(firstYear - YEAR_RANGE_SIZE);
    this.cdr.detectChanges();
    this.syncYearOptionsTabIndex();

    if (wasFocused && !this.canShowPreviousYears()) {
      const fallback = this.getYearHeaderControls()[0];
      if (fallback) {
        fallback.focus();
      } else {
        this.focusYearOption(0);
      }
    }
  }

  handleShowNextYears(): void {
    if (!this.canShowNextYears()) return;
    const nextBtn = this.elementRef.nativeElement.querySelector(
      '[data-testid="btn-show-next-years"] button',
    ) as HTMLButtonElement | null;
    const wasFocused =
      document.activeElement === nextBtn ||
      nextBtn?.contains(document.activeElement);

    const firstYear = this.rangeYear()[0];
    this.setRangeYear(firstYear + YEAR_RANGE_SIZE);
    this.cdr.detectChanges();
    this.syncYearOptionsTabIndex();

    if (wasFocused && !this.canShowNextYears()) {
      const controls = this.getYearHeaderControls();
      const fallback = controls[controls.length - 1];
      if (fallback) {
        fallback.focus();
      } else {
        this.focusYearOption(this.rangeYear().length - 1);
      }
    }
  }

  private syncYearOptionsTabIndex(): void {
    const options = this.yearOptions();
    if (!options.length) return;
    const clampedIndex = Math.max(
      0,
      Math.min(options.length - 1, this.activeYearOptionIndex),
    );
    this.activeYearOptionIndex = clampedIndex;
    options.forEach((option, optionIndex) => {
      const button = option?.nativeElement?.querySelector('button');
      if (button) {
        button.tabIndex = optionIndex === clampedIndex ? 0 : -1;
      }
    });
  }

  onMonthOptionKeydown(event: KeyboardEvent, index: number): void {
    this.moveOptionFocus(event, index, 12, this.monthOptions());
  }

  onSelectorTabTrap(event: KeyboardEvent, container: HTMLElement): void {
    if (event.key !== 'Tab') {
      return;
    }

    const focusables = Array.from(
      container.querySelectorAll('button:not(:disabled)'),
    ).filter(
      (btn) => (btn as HTMLButtonElement).tabIndex >= 0,
    ) as HTMLElement[];

    if (!focusables.length) {
      event.preventDefault();
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const active = document.activeElement as HTMLElement | null;
    const currentIndex = focusables.findIndex(
      (el) => el === active || (active !== null && el.contains(active)),
    );
    const delta = event.shiftKey ? -1 : 1;
    const nextIndex =
      currentIndex === -1
        ? 0
        : (currentIndex + delta + focusables.length) % focusables.length;

    focusables[nextIndex]?.focus();
  }

  closeActiveSelector(): void {
    if (this.showContainerToChooseMonth()) {
      this.setVisibleContainerToChooseMonth(false);
    } else if (this.showContainerToChooseYear()) {
      this.setVisibleContainerToChooseYear(false);
    }
  }

  onYearHeaderKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    const controls = this.getYearHeaderControls();
    if (!controls.length) return;

    const currentIndex = controls.findIndex(
      (el) =>
        el === document.activeElement || el.contains(document.activeElement),
    );
    if (currentIndex === -1) return;

    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      event.stopPropagation();
      event.key === 'PageUp'
        ? this.handleShowPreviousYears()
        : this.handleShowNextYears();
      return;
    }

    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      const nextIndex = Math.max(
        0,
        Math.min(controls.length - 1, currentIndex + delta),
      );
      controls[nextIndex]?.focus();
      return;
    }

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      event.stopPropagation();
      const targetIndex = event.key === 'Home' ? 0 : controls.length - 1;
      controls[targetIndex]?.focus();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      event.stopPropagation();
      this.focusYearOption(this.activeYearOptionIndex);
    }
  }

  onYearOptionKeydown(event: KeyboardEvent, index: number): void {
    const total = this.rangeYear().length;

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      event.stopPropagation();
      this.focusYearOption(event.key === 'Home' ? 0 : total - 1);
      return;
    }

    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'PageUp' && !this.canShowPreviousYears()) return;
      if (event.key === 'PageDown' && !this.canShowNextYears()) return;

      event.key === 'PageUp'
        ? this.handleShowPreviousYears()
        : this.handleShowNextYears();
      this.cdr.detectChanges();
      this.focusYearOption(index);
      return;
    }

    if (event.key === 'ArrowUp' && index < 3) {
      event.preventDefault();
      event.stopPropagation();
      this.activeYearOptionIndex = index;
      const controls = this.getYearHeaderControls();
      const target = index >= 2 ? controls[controls.length - 1] : controls[0];
      target?.focus();
      return;
    }

    if (event.key === 'ArrowLeft' && index === 0) {
      event.preventDefault();
      event.stopPropagation();
      if (!this.canShowPreviousYears()) return;
      this.handleShowPreviousYears();
      this.cdr.detectChanges();
      this.focusYearOption(this.rangeYear().length - 1);
      return;
    }

    if (
      (event.key === 'ArrowRight' && index === total - 1) ||
      (event.key === 'ArrowDown' && index + 3 >= total)
    ) {
      event.preventDefault();
      event.stopPropagation();
      if (!this.canShowNextYears()) return;
      const targetIndex = event.key === 'ArrowRight' ? 0 : index % 3;
      this.handleShowNextYears();
      this.cdr.detectChanges();
      this.focusYearOption(targetIndex);
      return;
    }

    this.moveOptionFocus(event, index, total, this.yearOptions());
  }

  private getYearHeaderControls(): HTMLElement[] {
    return Array.from(
      this.elementRef.nativeElement.querySelectorAll(
        '#year-options .header button:not(:disabled)',
      ),
    ) as HTMLElement[];
  }

  handleSelectorEscape(event: Event, selector: 'month' | 'year'): void {
    event.preventDefault();
    event.stopPropagation();
    selector === 'month'
      ? this.setVisibleContainerToChooseMonth(false)
      : this.setVisibleContainerToChooseYear(false);
  }

  private moveOptionFocus(
    event: KeyboardEvent,
    index: number,
    totalOptions: number,
    options: readonly ElementRef<HTMLElement>[],
  ): void {
    const keyDeltas: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -3,
      ArrowDown: 3,
    };
    const delta = keyDeltas[event.key];
    if (delta === undefined) {
      return;
    }

    event.preventDefault();
    const targetIndex = Math.max(
      0,
      Math.min(totalOptions - 1, index + delta),
    );
    this.focusOptionAt(options, targetIndex);
  }

  private focusMonthOption(index: number): void {
    this.focusOptionAt(this.monthOptions(), index);
  }

  private focusYearOption(index: number): void {
    const clampedIndex = Math.max(
      0,
      Math.min(this.yearOptions().length - 1, index),
    );
    this.activeYearOptionIndex = clampedIndex;
    this.activeYearIndexSignal.set(clampedIndex);
    this.focusOptionAt(this.yearOptions(), clampedIndex);
  }

  private focusOptionAt(
    options: readonly ElementRef<HTMLElement>[],
    index: number,
  ): void {
    options.forEach((option, optionIndex) => {
      const button = option?.nativeElement?.querySelector('button');
      if (button) {
        button.tabIndex = optionIndex === index ? 0 : -1;
      }
    });
    options[index]?.nativeElement?.querySelector('button')?.focus();
  }

  private focusLabel(
    label: Signal<ElementRef<HTMLElement> | undefined>,
  ): void {
    requestAnimationFrame(() => label()?.nativeElement.focus());
  }

  private getCurrentMonthIndex(): number {
    const normalize = (value: string) =>
      value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase()
        .replace(/\./g, '')
        .trim();
    const currentMonth = normalize(this.month());
    const localizedMonths = Array.from({ length: 12 }, (_, index) =>
      new Date(2000, index, 1).toLocaleString(undefined, { month: 'long' }),
    );

    const localizedIndex = localizedMonths.findIndex(
      (month) => normalize(month) === currentMonth,
    );
    if (localizedIndex !== -1) {
      return localizedIndex;
    }

    const abbreviatedIndex = this.months.findIndex((month) =>
      currentMonth.startsWith(normalize(month)),
    );
    return abbreviatedIndex === -1 ? 0 : abbreviatedIndex;
  }
  private readonly elementRef = inject(ElementRef);

  focusCalendar = output<void>();
  private lastFocusedControlIndex = 0;

  onHeaderKeydown(event: KeyboardEvent): void {
    if (this.showContainerToChooseMonth() || this.showContainerToChooseYear()) {
      return;
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    const controls = this.getHeaderControls();
    if (!controls.length) return;

    const currentIndex = controls.findIndex(
      (el) =>
        el === document.activeElement || el.contains(document.activeElement),
    );
    if (currentIndex === -1) return;

    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      const nextIndex = Math.max(
        0,
        Math.min(controls.length - 1, currentIndex + delta),
      );
      this.lastFocusedControlIndex = nextIndex;
      controls[nextIndex]?.focus();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      event.stopPropagation();
      this.lastFocusedControlIndex = currentIndex;
      this.focusCalendar.emit();
    }
  }

  focusLastControl(): void {
    const controls = this.getHeaderControls();
    const target = controls[this.lastFocusedControlIndex] ?? controls[0];
    target?.focus();
  }

  private getHeaderControls(): HTMLElement[] {
    return Array.from(
      this.elementRef.nativeElement.querySelectorAll(
        '.container-controls button:not(:disabled), .container-controls [tabindex="0"]',
      ),
    ) as HTMLElement[];
  }
}
