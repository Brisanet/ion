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
import { INITIAL_RANGE } from '../../utils/date-picker';
import {
  Calendar,
  CalendarControlActions,
  Day,
  IonDatePickerCalendarComponentProps,
  UpdateLabelCalendar,
} from '../../core';
import {
  CalendarKeyboardHost,
  CalendarKeyboardNavigation,
} from './date-picker-calendar.keyboard';
import {
  applyCalendarNavigation,
  applyRangeMetadata,
  buildCalendarWeeks,
  buildSelectionFromCurrentDate,
  decorateCalendarDays,
  getActiveDayIndex,
  getCalendarGridAriaLabel,
  getInitialRenderDay,
  getMonthDaysGrid,
  getNextSelection,
  isSelectedDay,
  resolveSelectedDays,
} from './utils';

/**
 * Grid de dias do date-picker: estado do mês exibido e da seleção.
 * A navegação por teclado fica em `CalendarKeyboardNavigation`.
 */
@Component({
  selector: 'date-picker-calendar',
  standalone: true,
  imports: [],
  templateUrl: './date-picker-calendar.component.html',
  styleUrls: ['./date-picker-calendar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IonDatePickerCalendarComponent
  implements OnInit, CalendarKeyboardHost
{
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
  weeks = computed(() => buildCalendarWeeks(this.days()));
  calendar = signal<Calendar | null>(null);
  selectedDaysState = signal<Day[]>([]);
  focusedIndex = signal<number | null>(null);
  gridAriaLabel = signal<string>('');
  finalRange = true;

  readonly keyboard = new CalendarKeyboardNavigation(this);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly dayButtons =
    viewChildren<ElementRef<HTMLButtonElement>>('dayBtn');

  activeDayIndex = computed(() =>
    getActiveDayIndex(this.days(), this.focusedIndex(), (d) =>
      this.isSelectedDate(d),
    ),
  );

  constructor() {
    effect(
      () => {
        const inputDays = this.selectedDaysInput();
        const current = this.currentDate();
        const isRange = this.rangePicker();
        const lang = this.lang();

        untracked(() => {
          this.selectedDaysState.set(
            resolveSelectedDays(inputDays, current, isRange, lang),
          );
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

  applyControlAction(action: CalendarControlActions): void {
    applyCalendarNavigation(this.calendar(), action);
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

  containsFocus(): boolean {
    return this.host.nativeElement.contains(document.activeElement);
  }

  focusedDayLabel(): string {
    const index = this.focusedIndex();
    const day = index === null ? undefined : this.days()[index];
    return day ? `${day.getAriaLabel()}, botão de apertar` : '';
  }

  focusActiveDay(): void {
    this.focusDayAt(this.activeDayIndex());
  }

  handleClick(dayIndex: number): void {
    const day = this.days()[dayIndex];
    if (!day || day.disabled) {
      return;
    }

    this.focusedIndex.set(dayIndex);
    const { selection, rangeStarted } = getNextSelection(
      [...this.selectedDaysState()],
      day,
      this.rangePicker(),
    );
    this.selectedDaysState.set(selection);
    this.updateDaysRangeMetadata();

    if (rangeStarted) {
      this.rangeStartSelected.emit(day);
      return;
    }

    this.events.emit(selection);
    this.setDateInCalendar(selection);
  }

  isSelectedDate(date: Day, isFinalOfRange?: boolean): boolean {
    return isSelectedDay(date, this.selectedDaysState(), isFinalOfRange);
  }

  // ---------------------------------------------------------------- CalendarKeyboardHost

  exitToControl(): void {
    this.focusControl.emit();
  }

  detectChanges(): void {
    this.cdr.detectChanges();
  }

  focusDayAt(index: number): void {
    if (index < 0) return;
    this.focusedIndex.set(index);
    this.cdr.detectChanges();
    this.dayButtons()[index]?.nativeElement.focus();
  }

  // ---------------------------------------------------------------- privados

  private updateDaysRangeMetadata(): void {
    const currentDays = this.days();
    if (!currentDays.length) return;

    applyRangeMetadata(currentDays, this.selectedDaysState());
    this.days.set([...currentDays]);
  }

  renderDays(): void {
    const calendar = this.calendar();
    if (!calendar) {
      return;
    }

    const days = decorateCalendarDays(getMonthDaysGrid(calendar), {
      calendar,
      selected: untracked(() => this.selectedDaysState()),
      disabledDate: untracked(() => this.disabledDate()),
      lang: untracked(() => this.lang()),
    });

    this.days.set(days);
    this.gridAriaLabel.set(
      getCalendarGridAriaLabel(calendar.month.name, calendar.year),
    );

    this.updateLabelCalendar.emit({
      month: calendar.month.name,
      year: String(calendar.year),
    });
  }

  private setCalendarInitialState(selectedDays: Day[]): void {
    let selected = [...selectedDays];
    const currentDate = this.currentDate();
    if (currentDate?.length && !selected.length) {
      selected = buildSelectionFromCurrentDate(
        currentDate,
        this.lang(),
        this.rangePicker(),
      );
      this.selectedDaysState.set(selected);
    }

    const initialRenderDay = getInitialRenderDay(
      selected,
      currentDate,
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
    const calendar = this.calendar();
    if (!calendar) return;

    calendar.goToDate(
      selected[INITIAL_RANGE].monthNumber,
      selected[INITIAL_RANGE].year,
    );
  }
}