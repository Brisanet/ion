import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { FINAL_RANGE, INITIAL_RANGE } from '../../utils/date-picker';
import {
  Calendar,
  CalendarControlActions,
  Day,
  IonDatePickerCalendarComponentProps,
  UpdateLabelCalendar,
} from '../../core';
import {
  applyCalendarNavigation,
  buildCalendarWeeks,
  buildSelectionFromCurrentDate,
  decorateCalendarDays,
  getInitialRenderDay,
  getMonthDaysGrid,
  getNextSelection,
  isSelectedDay,
  resolveSelectedDays,
} from './utils';

@Component({
  selector: 'date-picker-calendar',
  standalone: true,
  imports: [],
  templateUrl: './date-picker-calendar.component.html',
  styleUrls: ['./date-picker-calendar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IonDatePickerCalendarComponent implements OnInit {
  currentDate = input<IonDatePickerCalendarComponentProps['currentDate']>([]);
  lang = input<IonDatePickerCalendarComponentProps['lang']>('default');
  goToMonthInCalendar = input<string | undefined>();
  goToYearInCalendar = input<string | undefined>();
  calendarControlAction = input<{ action: CalendarControlActions } | undefined>(
    undefined,
  );
  selectedDaysInput = input<Day[]>([]);
  rangePicker = input<boolean>(false);
  disabledDate = input<IonDatePickerCalendarComponentProps['disabledDate']>();

  events = output<Day[]>();
  updateLabelCalendar = output<UpdateLabelCalendar>();

  days = signal<Day[]>([]);
  weeks = computed(() => buildCalendarWeeks(this.days()));
  calendar = signal<Calendar | null>(null);
  selectedDaysState = signal<Day[]>([]);
  finalRange = true;

  constructor() {
    effect(
      () => {
        this.selectedDaysState.set(
          resolveSelectedDays(
            this.selectedDaysInput(),
            this.currentDate(),
            this.rangePicker(),
            this.lang(),
          ),
        );
      },
      { allowSignalWrites: true },
    );

    effect(() => {
      const controlAction = this.calendarControlAction();
      if (controlAction) {
        applyCalendarNavigation(this.calendar(), controlAction.action);
        this.renderDays();
      }
    });

    effect(() => {
      const month = this.goToMonthInCalendar();
      if (month && this.calendar()) {
        this.calendar()?.goToDate(Number(month) + 1, this.calendar()!.year);
        this.renderDays();
      }
    });

    effect(() => {
      const year = this.goToYearInCalendar();
      if (year && this.calendar()) {
        this.calendar()?.goToDate(this.calendar()!.month.number, Number(year));
        this.renderDays();
      }
    });
  }

  ngOnInit(): void {
    this.setCalendarInitialState(this.selectedDaysInput());
    this.renderDays();
  }

  handleClick(dayIndex: number): void {
    const day = this.days()[dayIndex];
    if (!day || day.disabled) {
      return;
    }

    const { selection, rangeStarted } = getNextSelection(
      this.selectedDaysState(),
      day,
      this.rangePicker(),
    );
    this.selectedDaysState.set(selection);
    if (rangeStarted) {
      return;
    }

    this.events.emit(selection);
    this.setDateInCalendar(selection);
  }

  isSelectedDate(date: Day, isFinalOfRange?: boolean): boolean {
    return isSelectedDay(date, this.selectedDaysState(), isFinalOfRange);
  }

  private renderDays(): void {
    const calendar = this.calendar();
    if (!calendar) {
      return;
    }

    this.days.set(
      decorateCalendarDays(getMonthDaysGrid(calendar), {
        calendar,
        selected: this.selectedDaysState(),
        disabledDate: this.disabledDate(),
        lang: this.lang(),
      }),
    );

    this.updateLabelCalendar.emit({
      month: calendar.month.name,
      year: String(calendar.year),
    });
  }

  private setCalendarInitialState(selectedDays: Day[]): void {
    const current = this.currentDate();
    if (current?.length && !selectedDays.length) {
      this.selectedDaysState.set(
        buildSelectionFromCurrentDate(current, this.lang(), this.rangePicker()),
      );
    }

    const initialRenderDay = getInitialRenderDay(
      selectedDays.length ? selectedDays : this.selectedDaysState(),
      current,
      this.lang(),
    );
    this.calendar.set(
      new Calendar(
        initialRenderDay.year,
        initialRenderDay.monthNumber,
        this.lang(),
      ),
    );
  }

  private setDateInCalendar(selected: Day[]): void {
    this.calendar()?.goToDate(
      selected[INITIAL_RANGE].monthNumber,
      selected[INITIAL_RANGE].year,
    );
  }
}