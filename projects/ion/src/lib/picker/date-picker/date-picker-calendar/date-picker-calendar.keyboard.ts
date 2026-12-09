import { Calendar, CalendarControlActions, Day } from '../../core';
import {
  findClosestEnabledDayIndex,
  findEnabledDayIndex,
  findNextEnabledDate,
  getPageNavigationAction,
  isDayInCalendarMonth,
  resolveDayKeyAction,
} from './utils';

/** O que a navegação por teclado precisa do calendário. */
export interface CalendarKeyboardHost {
  days(): Day[];
  calendar(): Calendar | null;
  lang(): string | undefined;
  disabledDate(): ((date: Date) => boolean) | undefined;
  renderDays(): void;
  applyControlAction(action: CalendarControlActions): void;
  focusDayAt(index: number): void;
  exitToControl(): void;
  detectChanges(): void;
}

/**
 * Teclado do grid de dias: setas (trocando de mês nas bordas), Home/End na
 * semana, PageUp/PageDown por mês (com Shift, por ano) e saída para o
 * cabeçalho com Shift+Tab ou ArrowUp na primeira linha.
 */
export class CalendarKeyboardNavigation {
  constructor(private readonly host: CalendarKeyboardHost) {}

  onDayKeydown(event: KeyboardEvent, index: number): void {
    const action = resolveDayKeyAction(event, index, this.host.days());
    if (action.type === 'none') return;

    event.preventDefault();
    switch (action.type) {
      case 'exitUpToControl':
        event.stopPropagation();
        return this.host.exitToControl();
      case 'shiftTabToControl':
        return this.host.exitToControl();
      case 'focusWeekEdge':
        if (action.index !== undefined) this.host.focusDayAt(action.index);
        return;
      case 'moveByDays':
        return this.moveByDays(index, action.delta);
      case 'page':
        return this.page(index, action.isPrevious, action.byYear);
    }
  }

  /** Anda `delta` dias pulando os desabilitados; troca de mês se precisar. */
  private moveByDays(index: number, delta: number): void {
    const days = this.host.days();
    const current = days[index];
    if (!current) return;

    const targetDate = findNextEnabledDate(
      current.Date,
      delta,
      days.length,
      this.host.disabledDate(),
    );
    if (!targetDate) return;

    const target = new Day(targetDate, this.host.lang());
    const calendar = this.host.calendar();
    if (calendar && !isDayInCalendarMonth(calendar, target)) {
      calendar.goToDate(target.monthNumber, target.year);
      this.host.renderDays();
    }

    const targetIndex = findEnabledDayIndex(this.host.days(), target);
    if (targetIndex !== -1) this.host.focusDayAt(targetIndex);
  }

  /**
   * Troca de mês/ano mantendo o dia (ou o habilitado mais próximo no sentido
   * da navegação). Se o destino não tiver dia habilitado, volta ao mês de origem.
   */
  private page(index: number, isPrevious: boolean, byYear: boolean): void {
    const dayNumber = Number(this.host.days()[index]?.date) || 1;
    const calendar = this.host.calendar();
    const origin = calendar
      ? { month: calendar.month.number, year: calendar.year }
      : null;

    this.host.applyControlAction(getPageNavigationAction(isPrevious, byYear));
    this.host.detectChanges();

    const targetIndex = findClosestEnabledDayIndex(
      this.host.days(),
      dayNumber,
      isPrevious ? -1 : 1,
    );
    if (targetIndex !== undefined) return this.host.focusDayAt(targetIndex);

    if (calendar && origin) {
      calendar.goToDate(origin.month, origin.year);
      this.host.renderDays();
      this.host.focusDayAt(index);
    }
  }
}