import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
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
  year = input<string>('');
  controlPickerEvent = output<ControlEvent>();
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

  setVisibleContainerToChooseMonth(visible: boolean): void {
    if (visible) this.showContainerToChooseYear.set(false);
    this.showContainerToChooseMonth.set(visible);
  }

  handleChangeMonth(monthNumber: number): void {
    this.controlPickerEvent.emit({
      event: { type: 'changeMonth', value: String(monthNumber) },
    });
    this.setVisibleContainerToChooseMonth(false);
  }

  setVisibleContainerToChooseYear(visible: boolean): void {
    if (visible) this.showContainerToChooseMonth.set(false);
    this.showContainerToChooseYear.set(visible);
  }

  handleChangeYear(year: number): void {
    this.controlPickerEvent.emit({
      event: { type: 'changeYear', value: String(year) },
    });
    this.setVisibleContainerToChooseYear(false);
  }

  closeActiveSelector(): void {
    if (this.showContainerToChooseMonth()) {
      this.setVisibleContainerToChooseMonth(false);
    } else if (this.showContainerToChooseYear()) {
      this.setVisibleContainerToChooseYear(false);
    }
  }
}