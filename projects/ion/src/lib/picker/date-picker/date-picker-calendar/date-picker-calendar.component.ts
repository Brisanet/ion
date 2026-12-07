
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnInit,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';
import { MAX_YEAR, MIN_YEAR } from '../../core/calendar';
import {
  FINAL_RANGE,
  INITIAL_RANGE,
  TOTAL_DAYS,
  arrangeDates,
  getFormattedDate,
  getInitialDate,
  isBetweenRange,
  isSameDay,
  isToday,
} from '../../utils/date-picker';
import {
  Calendar,
  CalendarControlActions,
  Day,
  IonDatePickerCalendarComponentProps,
  UpdateLabelCalendar,
} from '../../core';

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
  labelledBy = input<string | null>(null);
  selectedDaysInput = input<Day[]>([]);
  rangePicker = input<boolean>(false);
  disabledDate = input<IonDatePickerCalendarComponentProps['disabledDate']>();

  events = output<Day[]>();
  rangeStartSelected = output<Day>();
  updateLabelCalendar = output<UpdateLabelCalendar>();
  focusControl = output<void>();

  days = signal<Day[]>([]);
  weeks = computed(() => {
    const list = this.days();
    const rows: { day: Day; index: number }[][] = [];
    for (let i = 0; i < list.length; i += 7) {
      rows.push(
        list.slice(i, i + 7).map((day, offset) => ({
          day,
          index: i + offset,
        })),
      );
    }
    return rows;
  });
  calendar = signal<Calendar | null>(null);
  selectedDaysState = signal<Day[]>([]);
  focusedIndex = signal<number | null>(null);
  gridAriaLabel = signal<string>('');
  finalRange = true;

  applyControlAction(action: CalendarControlActions): void {
    switch (action) {
      case 'previousYear':
        this.previousYear();
        break;
      case 'previousMonth':
        this.previousMonth();
        break;
      case 'nextMonth':
        this.nextMonth();
        break;
      case 'nextYear':
        this.nextYear();
        break;
    }
    this.renderDays();
  }

  goToMonth(monthNumber: number): void {
    const calendar = this.calendar();
    if (!calendar) return;
    calendar.goToDate(monthNumber, calendar.year);
    this.renderDays();
  }

  goToYear(year: number): void {
    const calendar = this.calendar();
    if (!calendar) return;
    calendar.goToDate(calendar.month.number, year);
    this.renderDays();
  }

  constructor() {
    effect(
      () => {
        const inputDays = this.selectedDaysInput();
        const current = this.currentDate();
        const isRange = this.rangePicker();
        const lang = this.lang();

        untracked(() => {
          if (inputDays.length) {
            const arranged = [...inputDays];
            arrangeDates(arranged);
            this.selectedDaysState.set(arranged);
            this.updateDaysRangeMetadata();
            return;
          }

          if (current?.length) {
            const fallback: Day[] = [
              new Day(getFormattedDate(current, false), lang),
            ];
            if (isRange && current[FINAL_RANGE]) {
              fallback[FINAL_RANGE] = new Day(
                getFormattedDate(current, this.finalRange),
                lang,
              );
            }
            arrangeDates(fallback);
            this.selectedDaysState.set(fallback);
            this.updateDaysRangeMetadata();
            return;
          }

          this.selectedDaysState.set([]);
          this.updateDaysRangeMetadata();
        });
      },
      { allowSignalWrites: true },
    );

    effect(() => {
      const controlAction = this.calendarControlAction();
      if (controlAction) {
        untracked(() => this.applyControlAction(controlAction.action));
      }
    });

    effect(() => {
      const month = this.goToMonthInCalendar();
      if (month !== undefined && month !== '') {
        untracked(() => this.goToMonth(Number(month) + 1));
      }
    });

    effect(() => {
      const year = this.goToYearInCalendar();
      if (year !== undefined && year !== '') {
        untracked(() => this.goToYear(Number(year)));
      }
    });
  }

  ngOnInit(): void {
    this.setCalendarInitialState(this.selectedDaysInput());
    this.renderDays();
  }

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly dayButtons =
    viewChildren<ElementRef<HTMLButtonElement>>('dayBtn');

  activeDayIndex = computed(() => {
    const list = this.days();
    const currentFocus = this.focusedIndex();

    if (
      currentFocus !== null &&
      list[currentFocus]?.isDayCurrentMonth &&
      !list[currentFocus]?.disabled
    ) {
      return currentFocus;
    }

    const selectedIdx = list.findIndex(
      (d) => d.isDayCurrentMonth && !d.disabled && this.isSelectedDate(d),
    );
    if (selectedIdx !== -1) return selectedIdx;

    const todayIdx = list.findIndex(
      (d) => d.isDayCurrentMonth && !d.disabled && d.isToday,
    );
    if (todayIdx !== -1) return todayIdx;

    return list.findIndex((d) => d.isDayCurrentMonth && !d.disabled);
  });

  focusActiveDay(): void {
    const idx = this.activeDayIndex();
    this.focusButtonAt(idx);
  }

  onDayKeydown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Tab' && event.shiftKey) {
      event.preventDefault();
      this.focusControl.emit();
      return;
    }

    if (event.key === 'ArrowUp') {
      const dayAbove = this.days()[index - 7];

      if (!dayAbove || !dayAbove.isDayCurrentMonth) {
        event.preventDefault();
        event.stopPropagation();
        this.focusControl.emit();
        return;
      }
    }

    const keyMap: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: 7,
      ArrowUp: -7,
    };

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const startOfWeekIndex = index - (index % 7);
      const endOfWeekIndex = Math.min(
        this.days().length - 1,
        startOfWeekIndex + 6,
      );
      const validWeekIndices: number[] = [];

      for (let i = startOfWeekIndex; i <= endOfWeekIndex; i++) {
        const day = this.days()[i];
        if (day?.isDayCurrentMonth && !day.disabled) {
          validWeekIndices.push(i);
        }
      }

      const targetIndex =
        event.key === 'Home'
          ? validWeekIndices[0]
          : validWeekIndices[validWeekIndices.length - 1];

      if (targetIndex !== undefined) {
        this.focusButtonAt(targetIndex);
      }
      return;
    }
    if (event.key in keyMap) {
      event.preventDefault();
      this.moveFocusByDays(index, keyMap[event.key]);
      return;
    }

    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      const currentDayNumber = Number(this.days()[index]?.date) || 1;
      const isPrev = event.key === 'PageUp';
      const currentCalendar = this.calendar();
      const previousMonth = currentCalendar?.month.number;
      const previousYear = currentCalendar?.year;

      if (event.shiftKey) {
        isPrev ? this.navigateYear(-1) : this.navigateYear(1);
      } else {
        isPrev ? this.navigateMonth(-1) : this.navigateMonth(1);
      }

      this.cdr.detectChanges();
      if (!this.focusSameDayInNewMonth(currentDayNumber, isPrev ? -1 : 1)) {
        if (
          currentCalendar &&
          previousMonth !== undefined &&
          previousYear !== undefined
        ) {
          currentCalendar.goToDate(previousMonth, previousYear);
          this.renderDays();
          this.focusButtonAt(index);
        }
      }
    }
  }

  private moveFocusByDays(currentIndex: number, delta: number): void {
    const list = this.days();
    const currentDay = list[currentIndex];
    if (!currentDay) {
      return;
    }

    for (let step = 1; step <= list.length; step++) {
      const targetDate = new Date(currentDay.Date);
      targetDate.setDate(targetDate.getDate() + delta * step);
      const targetYear = targetDate.getFullYear();

      if (targetYear < MIN_YEAR || targetYear > MAX_YEAR) {
        return;
      }

      if (this.disabledDate()?.(targetDate)) {
        continue;
      }

      const targetDay = new Day(targetDate, this.lang());
      const calendar = this.calendar();
      if (
        calendar &&
        (targetDay.monthNumber !== calendar.month.number ||
          targetDay.year !== calendar.year)
      ) {
        calendar.goToDate(targetDay.monthNumber, targetDay.year);
        this.renderDays();
      }

      const targetIndex = this.days().findIndex(
        (day) => !day.disabled && isSameDay(day, targetDay),
      );
      if (targetIndex !== -1) {
        this.focusButtonAt(targetIndex);
      }
      return;
    }
  }

  private focusSameDayInNewMonth(
    desiredDay: number,
    direction: -1 | 1,
  ): boolean {
    const monthIndices = this.getCurrentMonthIndices();
    const desiredIndex = Math.min(desiredDay - 1, monthIndices.length - 1);
    const availableIndices = monthIndices.filter(
      (index) => !this.days()[index].disabled,
    );
    availableIndices.sort(
      (a, b) =>
        Math.abs(a - monthIndices[desiredIndex]) -
          Math.abs(b - monthIndices[desiredIndex]) ||
        direction * (b - a),
    );
    const targetIndex = availableIndices[0];
    if (targetIndex === undefined) {
      return false;
    }

    this.focusButtonAt(targetIndex);
    return true;
  }

  private getCurrentMonthIndices(): number[] {
    return this.days()
      .map((d, idx) => (d.isDayCurrentMonth ? idx : -1))
      .filter((idx) => idx !== -1);
  }

  private focusButtonAt(index: number): void {
    if (index < 0) return;
    this.focusedIndex.set(index);
    this.cdr.detectChanges();
    this.dayButtons()[index]?.nativeElement.focus();
  }

  private navigateMonth(direction: -1 | 1): void {
    if (direction === -1) {
      this.previousMonth();
    } else {
      this.nextMonth();
    }
    this.renderDays();
  }

  private navigateYear(direction: -1 | 1): void {
    if (direction === -1) {
      this.previousYear();
    } else {
      this.nextYear();
    }
    this.renderDays();
  }
  
  handleClick(dayIndex: number): void {
    const day = this.days()[dayIndex];
    if (!day || day.disabled) {
      return;
    }

    this.focusedIndex.set(dayIndex);
    const selectedDays = [...this.selectedDaysState()];

    if (this.rangePicker()) {
      if (!selectedDays.length || selectedDays[FINAL_RANGE]) {
        this.selectedDaysState.set([day]);
        this.updateDaysRangeMetadata();
        this.rangeStartSelected.emit(day);
        return;
      }

      const range = [...selectedDays];
      range[FINAL_RANGE] = day;
      arrangeDates(range);
      this.selectedDaysState.set(range);
      this.updateDaysRangeMetadata();
      this.emitEvent(range);
      this.setDateInCalendar(range);
      return;
    }

    this.selectedDaysState.set([day]);
    this.updateDaysRangeMetadata();
    this.emitEvent(this.selectedDaysState());
    this.setDateInCalendar(this.selectedDaysState());
  }

  isSelectedDate(date: Day, isFinalOfRange?: boolean): boolean {
    return isSameDay(
      date,
      isFinalOfRange
        ? this.selectedDaysState()[FINAL_RANGE]
        : this.selectedDaysState()[INITIAL_RANGE],
    );
  }

  private updateDaysRangeMetadata(): void {
    const currentDays = this.days();
    if (!currentDays.length) return;

    const selected = this.selectedDaysState();
    currentDays.forEach((d) => {
      d.isBetweenRange = isBetweenRange(d, selected);
      d.isRangeInitialLimit = this.isRangeLimit(d);
      d.isRangeFinalLimit = this.isRangeLimit(d, this.finalRange);
    });
    this.days.set([...currentDays]);
  }

  private renderDays(): void {
    const calendar = this.calendar();
    if (!calendar) {
      return;
    }

    const selected = untracked(() => this.selectedDaysState());
    const disabledDateFn = untracked(() => this.disabledDate());
    const lang = untracked(() => this.lang());

    const days = this.getMonthDaysGrid(calendar);
    days.forEach((day) => {
      day.isDayCurrentMonth = this.isDayMonthCurrent(calendar, day);
      day.isToday = isToday(day, lang);
      day.isBetweenRange = isBetweenRange(day, selected);
      day.isRangeInitialLimit = this.isRangeLimit(day);
      day.isRangeFinalLimit = this.isRangeLimit(day, this.finalRange);
      const isOutOfYearBounds = day.year < MIN_YEAR || day.year > MAX_YEAR;
      day.disabled =
        isOutOfYearBounds ||
        (typeof disabledDateFn === 'function' && disabledDateFn(day.Date));
    });

    this.days.set(days);

    const formattedMonth =
      calendar.month.name[0].toLocaleUpperCase() +
      calendar.month.name.substring(1);
    this.gridAriaLabel.set(`${formattedMonth} de ${calendar.year}`);

    this.updateLabelCalendar.emit({
      month: calendar.month.name,
      year: String(calendar.year),
    });
  }

  private setCalendarInitialState(selectedDays: Day[]): void {
    const selected = [...selectedDays];
    if (this.currentDate()?.length && !selected.length) {
      selected[INITIAL_RANGE] = new Day(
        getFormattedDate(this.currentDate()!, false),
        this.lang(),
      );
      if (this.rangePicker() && this.currentDate()?.[FINAL_RANGE]) {
        selected[FINAL_RANGE] = new Day(
          getFormattedDate(this.currentDate()!, this.finalRange),
          this.lang(),
        );
      }
      this.selectedDaysState.set(selected);
    }

    const initialDate = selected.length
      ? selected[INITIAL_RANGE].Date
      : getInitialDate(this.currentDate());
    const initialRenderDay = new Day(initialDate, this.lang());
    this.calendar.set(
      new Calendar(
        initialRenderDay.year,
        initialRenderDay.monthNumber,
        this.lang(),
      ),
    );
  }

  private setDateInCalendar(selected: Day[]): void {
    const calendar = this.calendar();
    if (!calendar) return;

    calendar.goToDate(
      selected[INITIAL_RANGE].monthNumber,
      selected[INITIAL_RANGE].year,
    );
  }

  private getMonthDaysGrid(calendar: Calendar): Day[] {
    const prevMonth = calendar.getPreviousMonth();
    const totalLastMonthFinalDays = calendar.getLastMonthFinalDays();
    const totalDays = this.getTotalDaysForCalendar(
      calendar,
      totalLastMonthFinalDays,
    );
    const monthList = Array.from<Day>({ length: totalDays });

    for (let i = totalLastMonthFinalDays; i < totalDays; i++) {
      monthList[i] = calendar.getDay(i + 1 - totalLastMonthFinalDays);
    }

    for (let i = 0; i < totalLastMonthFinalDays; i++) {
      const inverted = totalLastMonthFinalDays - (i + 1);
      monthList[i] = prevMonth.getDay(prevMonth.numberOfDays - inverted);
    }

    return monthList;
  }

  private getTotalDaysForCalendar(
    calendar: Calendar,
    totalLastMonthFinalDays: number,
  ): number {
    const totalDays = calendar.month.numberOfDays + totalLastMonthFinalDays;

    if (totalDays > TOTAL_DAYS.WITH_FIVE_WEEKS) {
      return TOTAL_DAYS.WITH_SIX_WEEKS;
    }

    if (totalDays > TOTAL_DAYS.WITH_FOUR_WEEKS) {
      return TOTAL_DAYS.WITH_FIVE_WEEKS;
    }

    return TOTAL_DAYS.WITH_FOUR_WEEKS;
  }

  private isDayMonthCurrent(calendar: Calendar, day: Day): boolean {
    return (
      day.monthNumber === calendar.month.number && day.year === calendar.year
    );
  }

  private isRangeLimit(date: Day, isFinalOfRange?: boolean): boolean {
    const [WEEK_EDGE_NUMBER, RANGE_TO_AVOID, RANGE_TO_CONFIRM] = isFinalOfRange
      ? [7, INITIAL_RANGE, FINAL_RANGE]
      : [1, FINAL_RANGE, INITIAL_RANGE];
    return (
      (date.dayNumber === WEEK_EDGE_NUMBER &&
        !isSameDay(date, this.selectedDaysState()[RANGE_TO_AVOID])) ||
      isSameDay(date, this.selectedDaysState()[RANGE_TO_CONFIRM])
    );
  }

  private previousYear(): void {
    const calendar = this.calendar();
    if (calendar) {
      calendar.goToPreviousYear(calendar.month.number - 1);
    }
  }

  private previousMonth(): void {
    this.calendar()?.goToPreviousMonth();
  }

  private nextMonth(): void {
    this.calendar()?.goToNextMonth();
  }

  private nextYear(): void {
    const calendar = this.calendar();
    if (calendar) {
      calendar.goToNextYear(calendar.month.number - 1);
    }
  }

  private emitEvent(selected: Day[]): void {
    this.events.emit(selected);
  }
}
