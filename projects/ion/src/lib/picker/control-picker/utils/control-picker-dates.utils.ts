import { MAX_YEAR, MIN_YEAR } from '../../core/calendar';

export const MONTH_ABBREVIATIONS = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

function isBoundaryMonth(monthLabel: string, boundary: 'jan' | 'dez'): boolean {
  const normalized = monthLabel.trim().toLocaleLowerCase();
  return boundary === 'jan'
    ? normalized.startsWith('jan')
    : normalized.startsWith('dez') || normalized.startsWith('dec');
}

// ---------------------------------------------------------------- limites do cabeçalho

export function canGoToPreviousYear(year: string): boolean {
  return Number(year || MIN_YEAR) > MIN_YEAR;
}

export function canGoToNextYear(year: string): boolean {
  return Number(year || MIN_YEAR) < MAX_YEAR;
}

export function canGoToPreviousMonth(year: string, month: string): boolean {
  return canGoToPreviousYear(year) || !isBoundaryMonth(month, 'jan');
}

export function canGoToNextMonth(year: string, month: string): boolean {
  return canGoToNextYear(year) || !isBoundaryMonth(month, 'dez');
}

/**
 * Página de anos (de 15 em 15, alinhada a MIN_YEAR) que contém o ano de
 * referência. A última página é cortada em MAX_YEAR.
*/

export const YEAR_RANGE_SIZE = 15;

export function buildYearRange(referenceYear: number): number[] {
  const year = Math.max(MIN_YEAR, Math.min(MAX_YEAR, referenceYear));
  const first =
    Math.floor((year - MIN_YEAR) / YEAR_RANGE_SIZE) * YEAR_RANGE_SIZE +
    MIN_YEAR;
  const last = Math.min(MAX_YEAR, first + YEAR_RANGE_SIZE - 1);
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

/** Ano exibido no cabeçalho, ou o ano atual quando vazio. */
export function resolveReferenceYear(
  displayedYear: string,
  today = new Date(),
): number {
  return Number(displayedYear || today.getFullYear());
}

export function canShowPreviousYears(range: number[]): boolean {
  return (range[0] ?? MIN_YEAR) > MIN_YEAR;
}

export function canShowNextYears(range: number[]): boolean {
  return (range[range.length - 1] ?? MAX_YEAR) < MAX_YEAR;
}