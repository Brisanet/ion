import { Day } from '../../../core';
import {
  FINAL_RANGE,
  INITIAL_RANGE,
  arrangeDates,
  getFormattedDate,
  getInitialDate,
  isBetweenRange,
  isSameDay,
} from '../../../utils/date-picker';

const SUNDAY_DAY_NUMBER = 1;
const SATURDAY_DAY_NUMBER = 7;

export interface NextSelectionResult {
  selection: Day[];
  /** `true` quando o clique iniciou um novo intervalo (apenas o 1º dia). */
  rangeStarted: boolean;
}

export function isSelectedDay(
  date: Day,
  selected: Day[],
  isFinalOfRange?: boolean,
): boolean {
  return isSameDay(
    date,
    isFinalOfRange ? selected[FINAL_RANGE] : selected[INITIAL_RANGE],
  );
}

export function isRangeLimit(
  date: Day,
  selected: Day[],
  isFinalOfRange?: boolean,
): boolean {
  const [WEEK_EDGE_NUMBER, RANGE_TO_AVOID, RANGE_TO_CONFIRM] = isFinalOfRange
    ? [SATURDAY_DAY_NUMBER, INITIAL_RANGE, FINAL_RANGE]
    : [SUNDAY_DAY_NUMBER, FINAL_RANGE, INITIAL_RANGE];
  return (
    (date.dayNumber === WEEK_EDGE_NUMBER &&
      !isSameDay(date, selected[RANGE_TO_AVOID])) ||
    isSameDay(date, selected[RANGE_TO_CONFIRM])
  );
}

/** Atualiza (mutando) as flags de intervalo de cada dia do grid. */
export function applyRangeMetadata(days: Day[], selected: Day[]): Day[] {
  days.forEach((d) => {
    d.isBetweenRange = isBetweenRange(d, selected);
    d.isRangeInitialLimit = isRangeLimit(d, selected);
    d.isRangeFinalLimit = isRangeLimit(d, selected, true);
  });
  return days;
}

/**
 * Monta a seleção a partir do input `currentDate` (strings), sem ordenar.
 * O dia final só é incluído quando é range picker e existe a 2ª data.
 */
export function buildSelectionFromCurrentDate(
  currentDate: string[],
  lang: string | undefined,
  isRange: boolean,
): Day[] {
  const selection: Day[] = [];
  selection[INITIAL_RANGE] = new Day(
    getFormattedDate(currentDate, false),
    lang,
  );
  if (isRange && currentDate[FINAL_RANGE]) {
    selection[FINAL_RANGE] = new Day(getFormattedDate(currentDate, true), lang);
  }
  return selection;
}

/**
 * Resolve o estado de seleção a partir dos inputs, na ordem de prioridade:
 * `selectedDaysInput` > `currentDate` > vazio. Retorna sempre um novo array
 * já ordenado.
 */
export function resolveSelectedDays(
  inputDays: Day[],
  currentDate: string[] | undefined,
  isRange: boolean,
  lang: string | undefined,
): Day[] {
  if (inputDays.length) {
    const arranged = [...inputDays];
    arrangeDates(arranged);
    return arranged;
  }

  if (currentDate?.length) {
    const fallback = buildSelectionFromCurrentDate(currentDate, lang, isRange);
    arrangeDates(fallback);
    return fallback;
  }

  return [];
}

/** Calcula a próxima seleção após o clique em `day`. */
export function getNextSelection(
  current: Day[],
  day: Day,
  isRange: boolean,
): NextSelectionResult {
  if (!isRange) {
    return { selection: [day], rangeStarted: false };
  }

  if (!current.length || current[FINAL_RANGE]) {
    return { selection: [day], rangeStarted: true };
  }

  const range = [...current];
  range[FINAL_RANGE] = day;
  arrangeDates(range);
  return { selection: range, rangeStarted: false };
}

/** Dia usado para posicionar o calendário na primeira renderização. */
export function getInitialRenderDay(
  selected: Day[],
  currentDate: string[] | undefined,
  lang: string | undefined,
): Day {
  const initialDate = selected.length
    ? selected[INITIAL_RANGE].Date
    : getInitialDate(currentDate);
  return new Day(initialDate, lang);
}