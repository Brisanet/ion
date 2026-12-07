import { TagStatus } from './status';

export type TagSize = 'small' | 'medium' | 'large';

export interface IonTagProps {
  outline?: boolean;
  status?: TagStatus;
  size?: TagSize;
  color?: string;
  label: string;
  icon?: string;
  backgroundColor?: string;
  closable?: boolean;
}
