import { StatusType } from './status';
import { IconType } from './icon';

export type InfoBadgeStatus = StatusType | 'primary';

export type InfoBadgeType =
  | 'secondary'
  | 'primary'
  | 'neutral'
  | 'positive'
  | 'negative'
  | 'warning';

export type InfoBadgeSize = 'sm' | 'md';

export interface InfoBadgeProps {
  variant?: InfoBadgeStatus;
  type?: InfoBadgeType;
  icon?: IconType;
  text?: string;
  size?: InfoBadgeSize;
  ariaLabel?: string;
}
