import {
  Calendar,
  CalendarControlActions,
  Day,
  MAX_YEAR,
  MIN_YEAR,
} from '../../../core';
import {
  TOTAL_DAYS,
  isBetweenRange,
  isToday,
} from '../../../utils/date-picker';
import { isRangeLimit } from './calendar-section.utils';

export const DAYS_PER_WEEK = 7;

export interface CalendarGridCell {
  day: Day;
  index: number;
}

export interface DecorateCalendarDaysParams {
  calendar: Calendar;
  selected: Day[];
  disabledDate?: (date: Date) => boolean;
  lang?: string;
}

export function buildCalendarWeeks(days: Day[]): CalendarGridCell[][] {
  const rows: CalendarGridCell[][] = [];
  for (let i = 0; i < days.length; i += DAYS_PER_WEEK) {
    rows.push(
      days.slice(i, i + DAYS_PER_WEEK).map((day, offset) => ({
        day,
        index: i + offset,
      })),
    );
  }
  return rows;
}

export function getTotalDaysForCalendar(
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

export function getMonthDaysGrid(calendar: Calendar): Day[] {
  const prevMonth = calendar.getPreviousMonth();
  const totalLastMonthFinalDays = calendar.getLastMonthFinalDays();
  const totalDays = getTotalDaysForCalendar(calendar, totalLastMonthFinalDays);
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

export function isDayInCalendarMonth(calendar: Calendar, day: Day): boolean {
  return (
    day.monthNumber === calendar.month.number && day.year === calendar.year
  );
}

export function isYearOutOfBounds(year: number): boolean {
  return year < MIN_YEAR || year > MAX_YEAR;
}

/**
 * Preenche os metadados de renderização (mês corrente, hoje, intervalo,
 * desabilitado) de cada dia do grid. Muta os objetos `Day` recebidos.
 */
export function decorateCalendarDays(
  days: Day[],
  { calendar, selected, disabledDate, lang }: DecorateCalendarDaysParams,
): Day[] {
  days.forEach((day) => {
    day.isDayCurrentMonth = isDayInCalendarMonth(calendar, day);
    day.isToday = isToday(day, lang);
    day.isBetweenRange = isBetweenRange(day, selected);
    day.isRangeInitialLimit = isRangeLimit(day, selected);
    day.isRangeFinalLimit = isRangeLimit(day, selected, true);
    day.disabled =
      isYearOutOfBounds(day.year) ||
      (typeof disabledDate === 'function' && disabledDate(day.Date));
  });
  return days;
}

// ---------------------------------------------------------------- navegação mês/ano

/**
 * Aplica uma ação de navegação (mês/ano anterior/próximo) no `Calendar`.
 * Muta a instância recebida; não faz nada quando `calendar` é nulo.
 * Ao trocar de ano, mantém o mês atual.
 */
export function applyCalendarNavigation(
  calendar: Calendar | null,
  action: CalendarControlActions,
): void {
  if (!calendar) return;

  switch (action) {
    case 'previousYear':
      calendar.goToPreviousYear(calendar.month.number - 1);
      break;
    case 'previousMonth':
      calendar.goToPreviousMonth();
      break;
    case 'nextMonth':
      calendar.goToNextMonth();
      break;
    case 'nextYear':
      calendar.goToNextYear(calendar.month.number - 1);
      break;
  }
}

/** PageUp/PageDown navegam por mês; com Shift, por ano. */
export function getPageNavigationAction(
  isPrevious: boolean,
  byYear: boolean,
): CalendarControlActions {
  if (byYear) {
    return isPrevious ? 'previousYear' : 'nextYear';
  }
  return isPrevious ? 'previousMonth' : 'nextMonth';
}

// ---------------------------------------------------------------- acessibilidade

/** Rótulo acessível do grid, ex.: "Março de 2026". */
export function getCalendarGridAriaLabel(
  monthName: string,
  year: number,
): string {
  const formattedMonth =
    monthName[0].toLocaleUpperCase() + monthName.substring(1);
  return `${formattedMonth} de ${year}`;
}