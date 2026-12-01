import { EventEmitter, OutputEmitterRef } from '@angular/core';
import { SafeAny } from '../../utils/safe-any';
import { IconDirection, IconType } from './icon';
import { IonButtonProps } from './button';

export type InputSize = 'base' | 'large';
export type InputType = 'text' | 'password' | 'number' | 'email';

export interface IonInputProps {
  size?: InputSize;
  label?: string;
  prefix?: string;
  helperText?: string;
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
  clickButton?: OutputEmitterRef<void> | EventEmitter<void>;
  clickIconTrailing?: OutputEmitterRef<void> | EventEmitter<void>;
  inputButtonConfig?: IonButtonProps;
  value?: string;
  clearButton?: boolean;
  readonly?: boolean;
  inputType?: InputType;
  valueChange?: OutputEmitterRef<string> | EventEmitter<string>;
  maxLength?: string | number | null;
}
