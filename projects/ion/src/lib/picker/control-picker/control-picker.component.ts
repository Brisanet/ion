
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  QueryList,
  Signal,
  ViewChildren,
  input,
  output,
  signal,
  effect,
  viewChild,
  inject,
} from '@angular/core';
import { IonButtonComponent } from '../../button/button.component';
import { IonDividerComponent } from '../../divider/divider.component';
import { IonTooltipDirective } from '../../tooltip/tooltip.directive';
import { TooltipPosition } from '../../core/types/tooltip';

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
  host: {
    role: 'group',
    'aria-label': 'Datepicker navigation',
  },
})
export class IonControlPickerComponent {
  month = input<string>('');
  year = input<string>('');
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
  rangeYear = signal<number[]>([]);

  private readonly monthLabel = viewChild<ElementRef<HTMLElement>>('monthLabel');
  private readonly yearLabel = viewChild<ElementRef<HTMLElement>>('yearLabel');
  @ViewChildren('monthOption', { read: ElementRef })
  private monthOptions!: QueryList<ElementRef<HTMLElement>>;
  @ViewChildren('yearOption', { read: ElementRef })
  private yearOptions!: QueryList<ElementRef<HTMLElement>>;

  constructor() {
    effect(() => {
      if (this.showContainerToChooseYear()) {
        this.setRangeYear();
      }
    });
  }

  handlePreviousYear(): void {
    this.controlPickerEvent.emit({ event: { type: 'previousYear' } });
  }

  handlePreviousMonth(): void {
    this.controlPickerEvent.emit({ event: { type: 'previousMonth' } });
  }

  handleNextMonth(): void {
    this.controlPickerEvent.emit({ event: { type: 'nextMonth' } });
  }

  handleNextYear(): void {
    this.controlPickerEvent.emit({ event: { type: 'nextYear' } });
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

  setRangeYear(currentYear?: number): void {
    const maxRangeYear = 7;
    const year = currentYear ?? Number(this.year() || new Date().getFullYear());
    const initialYear = year - maxRangeYear;
    const finalYear = year + maxRangeYear;
    const range: number[] = [];

    for (let newYear = initialYear; newYear <= finalYear; newYear++) {
      range.push(newYear);
    }

    this.rangeYear.set(range);
  }

  handleShowPreviousYears(): void {
    const firstYear = this.rangeYear()[0];
    this.setRangeYear(firstYear);
  }

  handleShowNextYears(): void {
    const lastYear = this.rangeYear()[this.rangeYear().length - 1];
    this.setRangeYear(lastYear);
  }

  onMonthOptionKeydown(event: KeyboardEvent, index: number): void {
    this.moveOptionFocus(event, index, 12, this.monthOptions.toArray());
  }

  onYearOptionKeydown(event: KeyboardEvent, index: number): void {
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      const direction = event.key === 'PageUp' ? -1 : 1;
      direction === -1
        ? this.handleShowPreviousYears()
        : this.handleShowNextYears();
      requestAnimationFrame(() => this.focusYearOption(index));
      return;
    }

    this.moveOptionFocus(
      event,
      index,
      this.rangeYear().length,
      this.yearOptions.toArray(),
    );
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
    this.focusOptionAt(this.monthOptions.toArray(), index);
  }

  private focusYearOption(index: number): void {
    this.focusOptionAt(this.yearOptions.toArray(), index);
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

  focusFirstControl(): void {
    if (this.showContainerToChooseMonth()) {
      this.focusMonthOption(this.getCurrentMonthIndex());
      return;
    }

    if (this.showContainerToChooseYear()) {
      const yearIndex = Math.max(0, this.rangeYear().indexOf(Number(this.year())));
      this.focusYearOption(yearIndex);
      return;
    }

    const firstFocusable = this.elementRef.nativeElement.querySelector(
      'button:not(:disabled), [tabindex="0"]',
    ) as HTMLElement | null;
    firstFocusable?.focus();
  }
  
  focusCalendar = output<void>();
  private lastFocusedControlIndex = 0;

  onHeaderKeydown(event: KeyboardEvent): void {
    if (this.showContainerToChooseMonth() || this.showContainerToChooseYear()) {
      return;
    }

    const controls = this.getHeaderControls();
    if (!controls.length) return;

    const currentIndex = controls.findIndex(
      (el) => el === document.activeElement || el.contains(document.activeElement),
    );
    if (currentIndex === -1) return;

    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const delta = event.key === 'ArrowRight' ? 1 : -1;
      const nextIndex = Math.max(0, Math.min(controls.length - 1, currentIndex + delta));
      this.lastFocusedControlIndex = nextIndex;
      controls[nextIndex]?.focus();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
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
