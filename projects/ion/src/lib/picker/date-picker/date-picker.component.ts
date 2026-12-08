import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  CdkConnectedOverlay,
  ConnectedPosition,
  OverlayModule,
} from '@angular/cdk/overlay';
import {
  CalendarDirection,
  DatePickerLayout,
  DatePickerSize,
  DatePickerSplitInput,
  IonDatePickerComponentProps,
} from '../../core/types/datepicker';
import {
  ControlEvent,
  IonControlPickerComponent,
} from '../control-picker/control-picker.component';
import { CalendarControlActions, Day, UpdateLabelCalendar } from '../core';
import {
  IonPredefinedRangePickerComponent,
  PreDefinedRangeConfig,
} from '../predefined-range-picker/predefined-range-picker.component';
import {
  FINAL_RANGE,
  INITIAL_RANGE,
  arrangeDates,
  calculateDuration,
  parseDate,
} from '../utils/date-picker';
import { IonDatePickerCalendarComponent } from './date-picker-calendar/date-picker-calendar.component';
import { IonDatePickerInputComponent } from './date-picker-input/date-picker-input.component';

export const DEFAULT_FINAL_FORMAT = 'DD/MM/YYYY';
export const DEFAULT_INPUT_FORMAT = 'DD/MM/YYYY';

@Component({
  selector: 'ion-date-picker',
  standalone: true,
  imports: [
    OverlayModule,
    IonDatePickerInputComponent,
    IonControlPickerComponent,
    IonDatePickerCalendarComponent,
    IonPredefinedRangePickerComponent,
  ],
  templateUrl: './date-picker.component.html',
  styleUrls: ['./date-picker.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.layout]': 'layout()',
    '[attr.size]': 'size()',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class IonDatepickerComponent {
  format = input<string>(DEFAULT_FINAL_FORMAT);
  formatInDateInput =
    input<IonDatePickerComponentProps['formatInDateInput']>(
      DEFAULT_INPUT_FORMAT,
    );
  layout = input<DatePickerLayout>('default');
  size = input<DatePickerSize>('base');
  invalid = input<boolean | [boolean, boolean]>(false);
  valid = input<boolean | [boolean, boolean]>(false);
  icon = input<boolean>(true);
  rangePicker = input<boolean>(false);
  predefinedRanges = input<PreDefinedRangeConfig[]>([]);
  direction = input<IonDatePickerComponentProps['direction']>(
    CalendarDirection.bottomLeft,
  );
  disabledDate = input<IonDatePickerComponentProps['disabledDate']>();
  placeholder = input<
    NonNullable<IonDatePickerComponentProps['placeholder']>
  >('Selecione a data');
  value = input<string | string[]>([]);
  disabled = input<boolean>(false);
  event = output<string[]>();

  currentDate = signal<string[]>([]);
  selectedDay = signal<Day[]>([]);
  showDatepicker = signal(false);
  calendarMonth = signal<string>('');
  calendarYear = signal<string>('');
  calendarControlAction = signal<
    { action: CalendarControlActions } | undefined
  >(undefined);
  goToMonth = signal<string | undefined>(undefined);
  goToYear = signal<string | undefined>(undefined);
  activeSplitInput = signal<DatePickerSplitInput>('start');

  private lastActiveSplitInput: DatePickerSplitInput = 'start';
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly overlay = viewChild(CdkConnectedOverlay);

  rangePickerEnabled = computed(
    () => this.rangePicker() && this.layout() !== 'joined',
  );

  overlayPositions = computed<ConnectedPosition[]>(() => {
    const direction = String(
      this.direction(),
    ).toUpperCase() as CalendarDirection;

    const bottomLeft: ConnectedPosition = {
      originX: 'start',
      originY: 'bottom',
      overlayX: 'start',
      overlayY: 'top',
      offsetY: 5,
    };
    const topLeft: ConnectedPosition = {
      originX: 'start',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'bottom',
      offsetY: -5,
    };
    const bottomRight: ConnectedPosition = {
      originX: 'end',
      originY: 'bottom',
      overlayX: 'end',
      overlayY: 'top',
      offsetY: 5,
    };
    const topRight: ConnectedPosition = {
      originX: 'end',
      originY: 'top',
      overlayX: 'end',
      overlayY: 'bottom',
      offsetY: -5,
    };

    switch (direction) {
      case CalendarDirection.topRight:
        return [topRight, topLeft, bottomRight, bottomLeft];
      case CalendarDirection.topLeft:
        return [topLeft, topRight, bottomLeft, bottomRight];
      case CalendarDirection.bottomRight:
        return [bottomRight, bottomLeft, topRight, topLeft];
      case CalendarDirection.bottomLeft:
      default:
        return [bottomLeft, bottomRight, topLeft, topRight];
    }
  });

  inputDate = computed<string[]>(() => {
    const selected = this.selectedDay();
    if (!selected.length) {
      return [];
    }

    const format = this.formatInDateInput() || DEFAULT_INPUT_FORMAT;
    if (this.rangePickerEnabled() && selected[FINAL_RANGE]) {
      return [
        selected[INITIAL_RANGE].format(format),
        selected[FINAL_RANGE].format(format),
      ];
    }

    return [selected[INITIAL_RANGE].format(format)];
  });

  constructor() {
    effect(
      () => {
        const rawValue = this.value();
        const value = Array.isArray(rawValue)
          ? rawValue
          : rawValue
            ? [rawValue]
            : [];

        if (value.length > 0) {
          const dates = this.rangePickerEnabled() ? value : value.slice(0, 1);
          const days = dates.map((v) => new Day(parseDate(v)));
          this.selectedDay.set(days);
        } else {
          this.selectedDay.set([]);
        }
      },
      { allowSignalWrites: true },
    );
  }

  onFocusOut(event: FocusEvent): void {
    if (!this.showDatepicker()) return;

    const nextTarget = event.relatedTarget as Node | null;
    if (!nextTarget) return;

    const hostEl = this.elementRef.nativeElement;
    const overlayEl = this.overlay()?.overlayRef?.overlayElement;

    if (hostEl.contains(nextTarget) || overlayEl?.contains(nextTarget)) {
      return;
    }

    this.setVisibleCalendar(false);
  }

  onTriggerClick(event?: Event): void {
    if (this.disabled()) return;

    const target = event?.target as HTMLElement | null;
    if (target?.closest('button, .input-icon-btn')) {
      return;
    }

    if (this.showDatepicker()) {
      const currentSplitInput = this.activeSplitInput();
      if (
        this.layout() === 'split' &&
        currentSplitInput !== this.lastActiveSplitInput
      ) {
        this.lastActiveSplitInput = currentSplitInput;
        return;
      }

      this.setVisibleCalendar(false);
      return;
    }

    this.lastActiveSplitInput = this.activeSplitInput();
    this.setVisibleCalendar(true);
  }

  setVisibleCalendar(visible: boolean): void {
    if (visible && this.disabled()) {
      return;
    }
    this.showDatepicker.set(visible);
  }

  events({ event }: ControlEvent): void {
    if (!event) return;

    if (event.type === 'changeMonth') {
      this.goToMonth.set(event.value);
    }

    if (event.type === 'changeYear') {
      this.goToYear.set(event.value);
    }

    if (event.type !== 'changeYear' && event.type !== 'changeMonth') {
      this.calendarControlAction.set({ action: event.type });
    }
  }

  updateLabelCalendar({ month, year }: UpdateLabelCalendar): void {
    this.calendarMonth.set(month[0].toLocaleUpperCase() + month.substring(1));
    this.calendarYear.set(year);
  }

  onSelectPredefinedRange(predefinedRange: PreDefinedRangeConfig): void {
    if (!this.rangePickerEnabled()) {
      return;
    }
    const { duration, isFuture } = predefinedRange;
    const firstDate = new Day();
    const directionMultiplier = isFuture ? 1 : -1;
    const secondDate = new Day(
      new Date(
        firstDate.Date.getTime() +
          calculateDuration(duration) * directionMultiplier,
      ),
    );
    this.dateSelected([firstDate, secondDate]);
  }

  dateSelected(data: Day[]): void {
    const selected = this.rangePickerEnabled() ? [...data] : data.slice(0, 1);
    arrangeDates(selected);
    this.selectedDay.set(selected);
    const formatted = this.getFinalFormatDate(selected);
    this.event.emit(formatted);
    this.currentDate.set(formatted);
    this.setVisibleCalendar(false);
  }

  clearDate(): void {
    this.dateSelected([]);
  }

  private getFinalFormatDate(data: Day[]): string[] {
    if (!data.length) {
      return [];
    }
    return this.rangePickerEnabled()
      ? [
          data[INITIAL_RANGE].format(this.format()),
          data[FINAL_RANGE].format(this.format()),
        ]
      : [data[INITIAL_RANGE].format(this.format())];
  }
}