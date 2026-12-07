import { IconType } from './icon';

export type BadgeType =
  | 'primary'
  | 'secondary'
  | 'neutral'
  | 'positive'
  | 'negative'
  | 'warning';

export type BadgeVariant = 'label' | 'count' | 'dot';

export interface BadgeProps {
  label?: string;
  value?: number;
  icon?: IconType;
  type: BadgeType;
  variant?: BadgeVariant;
  ariaLabel?: string;
}
