import { OPTION_GRID_COLUMNS } from '../utils/control-picker-focus.utils';

/**
 * O que uma tecla faz sobre uma opção do seletor de anos:
 * - `focusOption`: foca a opção `index` da página atual (Home/End);
 * - `page`: troca de página e foca `focusIndex` na nova (`'last'` = última);
 * - `focusHeader`: sobe para o botão anterior (`start`) ou próximo (`end`);
 * - `blocked`: consome a tecla sem fazer nada (limite de anos);
 * - `move`: navegação comum no grid.
 */
export type YearOptionKeyAction =
  | { type: 'focusOption'; index: number }
  | { type: 'page'; direction: -1 | 1; focusIndex: number | 'last' }
  | { type: 'focusHeader'; edge: 'start' | 'end' }
  | { type: 'blocked' }
  | { type: 'move' };

export function resolveYearOptionKey(
  key: string,
  index: number,
  total: number,
  canShowPrevious: boolean,
  canShowNext: boolean,
): YearOptionKeyAction {
  if (key === 'Home' || key === 'End') {
    return { type: 'focusOption', index: key === 'Home' ? 0 : total - 1 };
  }

  if (key === 'PageUp' || key === 'PageDown') {
    const previous = key === 'PageUp';
    if (previous ? !canShowPrevious : !canShowNext) return { type: 'blocked' };
    return { type: 'page', direction: previous ? -1 : 1, focusIndex: index };
  }

  if (key === 'ArrowUp' && index < OPTION_GRID_COLUMNS) {
    return {
      type: 'focusHeader',
      edge: index >= OPTION_GRID_COLUMNS - 1 ? 'end' : 'start',
    };
  }

  if (key === 'ArrowLeft' && index === 0) {
    return canShowPrevious
      ? { type: 'page', direction: -1, focusIndex: 'last' }
      : { type: 'blocked' };
  }

  const pastEnd =
    (key === 'ArrowRight' && index === total - 1) ||
    (key === 'ArrowDown' && index + OPTION_GRID_COLUMNS >= total);
  if (pastEnd) {
    if (!canShowNext) return { type: 'blocked' };
    return {
      type: 'page',
      direction: 1,
      focusIndex: key === 'ArrowRight' ? 0 : index % OPTION_GRID_COLUMNS,
    };
  }

  return { type: 'move' };
}
