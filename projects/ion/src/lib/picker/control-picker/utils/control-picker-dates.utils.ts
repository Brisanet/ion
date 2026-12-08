import { MAX_YEAR, MIN_YEAR } from '../../core/calendar';

// ---------------------------------------------------------------- meses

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

/** Remove acentos e pontos, normaliza caixa e espaços. */
export function normalizeMonthName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLocaleLowerCase()
    .replace(/\./g, '')
    .trim();
}

function getLocalizedMonthNames(locale?: string): string[] {
  return Array.from({ length: 12 }, (_, index) =>
    new Date(2000, index, 1).toLocaleString(locale, { month: 'long' }),
  );
}

/**
 * Índice (0-11) do mês exibido: tenta o nome por extenso no locale do
 * ambiente e depois as abreviações; 0 quando não reconhece.
 */
export function getMonthIndex(
  monthLabel: string,
  localizedMonths: string[] = getLocalizedMonthNames(),
): number {
  const current = normalizeMonthName(monthLabel);
  const localized = localizedMonths.findIndex(
    (m) => normalizeMonthName(m) === current,
  );
  if (localized !== -1) return localized;

  const abbreviated = MONTH_ABBREVIATIONS.findIndex((m) =>
    current.startsWith(normalizeMonthName(m)),
  );
  return abbreviated === -1 ? 0 : abbreviated;
}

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

// ---------------------------------------------------------------- páginas de anos

export const YEAR_RANGE_SIZE = 15;

/**
 * Página de anos (de 15 em 15, alinhada a MIN_YEAR) que contém o ano de
 * referência. A última página é cortada em MAX_YEAR.
 */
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

/** Texto anunciado (aria-live) com a página de anos e o ano focado. */
export function getYearRangeAriaLabel(
  range: number[],
): string {
  if (!range.length) return 'Selecione um ano';
  return `Anos de ${range[0]} a ${range[range.length - 1]}.`;
}