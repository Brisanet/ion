
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  CalendarDirection,
  DatePickerLayout,
  DatePickerSize,
  IonDatePickerComponentProps,
} from '../../core/types/datepicker';
import { SafeAny } from '../../utils/safe-any';
import { ControlEvent } from '../control-picker/control-picker.component';
import { CalendarControlActions, Day, UpdateLabelCalendar } from '../core';
import { PreDefinedRangeConfig } from '../predefined-range-picker/predefined-range-picker.component';
import {
  FINAL_RANGE,
  INITIAL_RANGE,
  arrangeDates,
  calculateDuration,
  parseDate,
} from '../utils/date-picker';
import { IonControlPickerComponent } from '../control-picker/control-picker.component';
import { IonDatePickerCalendarComponent } from './date-picker-calendar/date-picker-calendar.component';
import { IonDatePickerInputComponent } from './date-picker-input/date-picker-input.component';
import { IonPredefinedRangePickerComponent } from '../predefined-range-picker/predefined-range-picker.component';

export const DEFAULT_FINAL_FORMAT = 'DD/MM/YYYY';
export const DEFAULT_INPUT_FORMAT = 'DD/MM/YYYY';

import { OverlayModule, ConnectedPosition, CdkConnectedOverlay } from '@angular/cdk/overlay';

@Component({
  selector: 'ion-date-picker',
  standalone: true,
  imports: [
    OverlayModule,
    IonDatePickerInputComponent,
    IonControlPickerComponent,
    IonDatePickerCalendarComponent,
    IonPredefinedRangePickerComponent
],
  templateUrl: './date-picker.component.html',
  styleUrls: ['./date-picker.component.scss'],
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
  value = input<string[]>([]);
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
  disabled = input<boolean>(false);

  private ignoreNextFocusIn = false;
  private returnFocusWithPointer = false;
  private elementRef!: ElementRef<HTMLElement>;
  private readonly overlay = viewChild(CdkConnectedOverlay);
  private isPointerInteraction = false;
  private readonly controlPicker = viewChild<IonControlPickerComponent>('controlPicker');
  private readonly calendarGrid = viewChild<IonDatePickerCalendarComponent>('calendarGrid');

  rangePickerEnabled = computed(
    () => this.rangePicker() && this.layout() !== 'joined',
  );

  overlayPositions = computed<ConnectedPosition[]>(() => {
    const direction = String(
      this.direction(),
    ).toUpperCase() as CalendarDirection;

    // Position definitions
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

  onFocusOut(event: FocusEvent): void {
    if (!this.showDatepicker()) return;

    const nextTarget = event.relatedTarget as Node | null;
    const hostEl = this.elementRef.nativeElement;
    const overlayEl = this.overlay()?.overlayRef?.overlayElement;

    if (nextTarget && (hostEl.contains(nextTarget) || overlayEl?.contains(nextTarget))) {
      return;
    }

    this.setVisibleCalendar(false);
  }

  inputDate = computed<string[]>(() => {
    const selected = this.selectedDay();
    if (!selected.length) {
      return [];
    }

    const format = this.formatInDateInput() || DEFAULT_INPUT_FORMAT;
    if (this.rangePickerEnabled() && selected[FINAL_RANGE]) {
      return [
        selected[INITIAL_RANGE].format(format),
        selected[FINAL_RANGE].format(format)
      ];
    }

    return [selected[INITIAL_RANGE].format(format)];
  });

  constructor(private host: ElementRef<HTMLElement>) {
    this.elementRef = host;

    effect(
      () => {
        const value = this.value();
        if (value && value.length > 0) {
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

  onTriggerPointerDown(): void {
    this.isPointerInteraction = true;
    this.returnFocusWithPointer = false;
  }

  onCalendarPointerDown(): void {
    this.returnFocusWithPointer = true;
  }

  onCalendarKeydown(): void {
    this.returnFocusWithPointer = false;
  }

  onTriggerFocusIn(): void {
    if (this.ignoreNextFocusIn) {
      this.ignoreNextFocusIn = false;
      return;
    }

    if (!this.isPointerInteraction && !this.disabled()) {
      this.setVisibleCalendar(true);
    }
  }

  onTriggerClick(): void {
    this.isPointerInteraction = false;
    this.returnFocusWithPointer = false;
    if (!this.disabled()) {
      this.setVisibleCalendar(!this.showDatepicker());
    }
  }

  enterCalendarFromKeyboard(event: Event): void {
    if (this.disabled()) return;    
    const target = event.target as HTMLElement | null;
    if (target?.closest('button')) {
      return;
    }

    event.preventDefault();

    if (!this.showDatepicker()) {
      this.setVisibleCalendar(true);
    }

    setTimeout(() => {
      this.controlPicker()?.focusFirstControl();
    });
  }

  focusCalendarGrid(): void {
    this.calendarGrid()?.focusActiveDay();
  }

  focusControlPicker(): void {
    this.controlPicker()?.focusLastControl();
  }

  closeAndReturnFocus(event?: Event): void {
    event?.stopPropagation();
    if (event?.type === 'keydown') {
      this.returnFocusWithPointer = false;
    }
    const returnFocusWithPointer = this.returnFocusWithPointer;
    this.returnFocusWithPointer = false;
    this.setVisibleCalendar(false);
    this.returnFocusToInput(returnFocusWithPointer);
  }

  private returnFocusToInput(returnWithPointerFocus: boolean): void {
    requestAnimationFrame(() => {
      const inputs = Array.from(
        this.elementRef.nativeElement.querySelectorAll('input:not(:disabled)'),
      ) as HTMLElement[];

      const targetInput =
        this.layout() === 'split' && inputs.length > 1
          ? inputs[1]
          : inputs[0];

      if (targetInput) {
        if (returnWithPointerFocus) {
          targetInput.dispatchEvent(
            new Event('pointerdown', { bubbles: true }),
          );
        }
        this.ignoreNextFocusIn = true;
        targetInput.focus();
      }
    });
  }

  setVisibleCalendar(visible: boolean): void {
    if (this.disabled()) {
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
    this.closeAndReturnFocus();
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
