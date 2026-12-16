import { TagStatus } from './status';

export type TagSize = 'sm' | 'md' | 'lg';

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