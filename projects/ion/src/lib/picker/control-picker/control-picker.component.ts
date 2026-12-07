
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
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
  isSelectingMonthOrYear = computed(
    () => this.showContainerToChooseMonth() || this.showContainerToChooseYear(),
  );
  rangeYear = signal<number[]>([]);

  canShowPreviousYears = computed(
    () => (this.rangeYear()[0] ?? MIN_YEAR) > MIN_YEAR,
  );
  canShowNextYears = computed(() => {
    const range = this.rangeYear();
    return (range[range.length - 1] ?? MAX_YEAR) < MAX_YEAR;
  });

  canGoPreviousYear = computed(() => Number(this.year() || MIN_YEAR) > MIN_YEAR);
  canGoNextYear = computed(() => Number(this.year() || MIN_YEAR) < MAX_YEAR);
  canGoPreviousMonth = computed(
    () => this.canGoPreviousYear() || !this.isBoundaryMonth('jan'),
  );
  canGoNextMonth = computed(
    () => this.canGoNextYear() || !this.isBoundaryMonth('dez'),
  );

  handlePreviousYear(): void {
    if (!this.canGoPreviousYear()) return;
    this.controlPickerEvent.emit({ event: { type: 'previousYear' } });
  }

  handlePreviousMonth(): void {
    if (!this.canGoPreviousMonth()) return;
    this.controlPickerEvent.emit({ event: { type: 'previousMonth' } });
  }

  handleNextMonth(): void {
    if (!this.canGoNextMonth()) return;
    this.controlPickerEvent.emit({ event: { type: 'nextMonth' } });
  }

  handleNextYear(): void {
    if (!this.canGoNextYear()) return;
    this.controlPickerEvent.emit({ event: { type: 'nextYear' } });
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
      return;
    }

    this.showContainerToChooseYear.set(false);
    this.showContainerToChooseMonth.set(visible);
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
      return;
    }

    this.setRangeYear();
    this.showContainerToChooseMonth.set(false);
    this.showContainerToChooseYear.set(visible);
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
    const firstYear = this.rangeYear()[0];
    this.setRangeYear(firstYear - YEAR_RANGE_SIZE);
  }

  handleShowNextYears(): void {
    if (!this.canShowNextYears()) return;
    const firstYear = this.rangeYear()[0];
    this.setRangeYear(firstYear + YEAR_RANGE_SIZE);
  }

   closeActiveSelector(): void {
    if (this.showContainerToChooseMonth()) {
      this.setVisibleContainerToChooseMonth(false);
    } else if (this.showContainerToChooseYear()) {
      this.setVisibleContainerToChooseYear(false);
    }
  }
}
