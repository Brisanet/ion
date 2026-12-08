import { Day } from '../../../core';
import { isSameDay } from '../../../utils/date-picker';
import { DAYS_PER_WEEK, isYearOutOfBounds } from './calendar-days.utils';

export const DAY_KEY_DELTAS: Readonly<Record<string, number>> = {
  ArrowRight: 1,
  ArrowLeft: -1,
  ArrowDown: DAYS_PER_WEEK,
  ArrowUp: -DAYS_PER_WEEK,
};

export interface DayKeyboardEventLike {
  key: string;
  shiftKey: boolean;
}

/**
 * Ação resultante de uma tecla pressionada sobre um dia do grid.
 * O componente decide como executar cada ação (preventDefault, foco,
 * re-renderização), mantendo a lógica de decisão testável e pura.
 */
export type DayKeyAction =
  | { type: 'shiftTabToControl' }
  | { type: 'exitUpToControl' }
  | { type: 'focusWeekEdge'; index: number | undefined }
  | { type: 'moveByDays'; delta: number }
  | { type: 'page'; isPrevious: boolean; byYear: boolean }
  | { type: 'none' };

export function isFocusableDay(day: Day | undefined): boolean {
  return Boolean(day?.isDayCurrentMonth && !day.disabled);
}

export function resolveDayKeyAction(
  event: DayKeyboardEventLike,
  index: number,
  days: Day[],
): DayKeyAction {
  const { key, shiftKey } = event;

  if (key === 'Tab' && shiftKey) {
    return { type: 'shiftTabToControl' };
  }

  if (key === 'ArrowUp') {
    const dayAbove = days[index - DAYS_PER_WEEK];
    if (!dayAbove || !dayAbove.isDayCurrentMonth) {
      return { type: 'exitUpToControl' };
    }
  }

  if (key === 'Home' || key === 'End') {
    return {
      type: 'focusWeekEdge',
      index: getWeekEdgeIndex(days, index, key === 'Home' ? 'start' : 'end'),
    };
  }

  if (key in DAY_KEY_DELTAS) {
    return { type: 'moveByDays', delta: DAY_KEY_DELTAS[key] };
  }

  if (key === 'PageUp' || key === 'PageDown') {
    return { type: 'page', isPrevious: key === 'PageUp', byYear: shiftKey };
  }

  return { type: 'none' };
}

/**
 * Primeiro (`start`) ou último (`end`) dia focável da semana que contém
 * `index`. Retorna `undefined` quando a semana não tem dias focáveis.
 */
export function getWeekEdgeIndex(
  days: Day[],
  index: number,
  edge: 'start' | 'end',
): number | undefined {
  const startOfWeekIndex = index - (index % DAYS_PER_WEEK);
  const endOfWeekIndex = Math.min(
    days.length - 1,
    startOfWeekIndex + DAYS_PER_WEEK - 1,
  );
  const validWeekIndices: number[] = [];

  for (let i = startOfWeekIndex; i <= endOfWeekIndex; i++) {
    if (isFocusableDay(days[i])) {
      validWeekIndices.push(i);
    }
  }

  return edge === 'start'
    ? validWeekIndices[0]
    : validWeekIndices[validWeekIndices.length - 1];
}

/**
 * Anda `delta` dias por vez a partir de `start`, pulando datas desabilitadas,
 * por no máximo `maxSteps` passos. Retorna `null` se sair dos limites de ano
 * suportados ou se não encontrar data habilitada.
 */
export function findNextEnabledDate(
  start: Date,
  delta: number,
  maxSteps: number,
  disabledDate?: (date: Date) => boolean,
): Date | null {
  for (let step = 1; step <= maxSteps; step++) {
    const targetDate = new Date(start);
    targetDate.setDate(targetDate.getDate() + delta * step);

    if (isYearOutOfBounds(targetDate.getFullYear())) {
      return null;
    }

    if (disabledDate?.(targetDate)) {
      continue;
    }

    return targetDate;
  }
  return null;
}

export function findEnabledDayIndex(days: Day[], target: Day): number {
  return days.findIndex((day) => !day.disabled && isSameDay(day, target));
}

export function getCurrentMonthIndices(days: Day[]): number[] {
  return days
    .map((d, idx) => (d.isDayCurrentMonth ? idx : -1))
    .filter((idx) => idx !== -1);
}

/**
 * Após PageUp/PageDown: índice do dia habilitado do mês exibido mais próximo
 * do mesmo número de dia (`desiredDay`), limitado ao último dia do mês.
 * Em empate, prefere o sentido da navegação.
 */
export function findClosestEnabledDayIndex(
  days: Day[],
  desiredDay: number,
  direction: -1 | 1,
): number | undefined {
  const monthIndices = getCurrentMonthIndices(days);
  const desiredIndex = Math.min(desiredDay - 1, monthIndices.length - 1);
  const anchor = monthIndices[desiredIndex];
  const availableIndices = monthIndices.filter(
    (index) => !days[index].disabled,
  );
  availableIndices.sort(
    (a, b) =>
      Math.abs(a - anchor) - Math.abs(b - anchor) || direction * (b - a),
  );
  return availableIndices[0];
}

/**
 * Índice do dia que recebe `tabindex=0` (roving tabindex), por prioridade:
 * dia focado > dia selecionado > hoje > primeiro dia focável do mês.
 */
export function getActiveDayIndex(
  days: Day[],
  focusedIndex: number | null,
  isSelected: (day: Day) => boolean,
): number {
  if (focusedIndex !== null && isFocusableDay(days[focusedIndex])) {
    return focusedIndex;
  }

  const selectedIdx = days.findIndex((d) => isFocusableDay(d) && isSelected(d));
  if (selectedIdx !== -1) return selectedIdx;

  const todayIdx = days.findIndex((d) => isFocusableDay(d) && d.isToday);
  if (todayIdx !== -1) return todayIdx;

  return days.findIndex((d) => isFocusableDay(d));
}