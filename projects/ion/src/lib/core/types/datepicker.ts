import { EventEmitter } from '@angular/core';

type FormatDateInput = 'YYYY-MM-DD' | 'DD/MM/YYYY';
export type DatePickerPlaceholder = string | [string, string];
export type DatePickerSize = 'base' | 'large';
export type DatePickerLayout = 'default' | 'split' | 'joined';
export type DatePickerSplitInput = 'start' | 'end';

export enum CalendarDirection {
  topLeft = 'TOPLEFT',
  topRight = 'TOPRIGHT',
  bottomLeft = 'BOTTOMLEFT',
  bottomRight = 'BOTTOMRIGHT',
}

export interface IonDatePickerComponentProps {
  format?: string;
  formatInDateInput?: FormatDateInput;
  layout?: DatePickerLayout;
  size?: DatePickerSize;
  icon?: boolean;
  rangePicker?: boolean;
  predefinedRanges?: {
    label: string;
    duration: string;
    isFuture?: boolean;
  }[];
  direction?: CalendarDirection;
  disabledDate?: (currentDate: Date) => boolean;
  placeholder?: DatePickerPlaceholder;
  value?: string | string[];
  disabled?: boolean;
  valid?: boolean | [boolean, boolean];
  invalid?: boolean | [boolean, boolean];
  event?: EventEmitter<string[]>;
}
