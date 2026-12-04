import { EventEmitter } from '@angular/core';
import { SafeAny } from '../../utils/safe-any';
import { IconDirection, IconType } from './icon';
import { IonButtonProps } from './button';

export type InputSize = 'base' | 'large';
export type InputType = 'text' | 'password' | 'number' | 'email';

export interface IonInputProps {
  size?: InputSize;
  label?: string;
  prefix?: string;
  placeholder?: string;
  button?: string;
  iconInput?: IconType;
  leftIcon?: IconType;
  disabled?: boolean;
  iconDirection?: IconDirection;
  valid?: boolean;
  invalid?: boolean;
  errorMsg?: string;
  validMsg?: string;
  helperText?: string;
  inputButton?: boolean;
  clickButton?: EventEmitter<SafeAny>;
  inputButtonConfig?: IonButtonProps;
  value?: string;
  clearButton?: boolean;
  readonly?: boolean;
  inputType?: InputType;
  valueChange?: EventEmitter<string>;
  maxLength?: string | number | null;
}
