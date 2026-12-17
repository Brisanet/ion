import { EventEmitter, OutputEmitterRef } from '@angular/core';
import { DirectionType } from './direction';

export type ScrollAreaAxes = DirectionType | 'both';

export type ScrollAreaOverflow = 'hide' | 'disabled';

export const ScrollAreaConfig = {
  thickness: 8,
  inset: 4,
  minHitArea: 24,
  overflowTolerance: 1,
  keyboardStep: 40,
  pageScrollFactor: 0.9,
  ariaAnnounceDelay: 180,
} as const;

export interface ScrollAreaEvent {
  scrollTop: number;
  scrollLeft: number;
  maxScrollTop: number;
  maxScrollLeft: number;
}

export interface IonScrollAreaProps {
  id?: string;
  axes?: ScrollAreaAxes;
  disabled?: boolean;
  reserveSpace?: boolean;
  overflowBehavior?: ScrollAreaOverflow;
  minThumbSize?: number;
  pageScrollFactor?: number;
  viewportTabIndex?: number | null;
  barTabIndex?: number | null;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  verticalAriaLabel?: string;
  horizontalAriaLabel?: string;
  ionOnScroll?: OutputEmitterRef<ScrollAreaEvent> | EventEmitter<ScrollAreaEvent>;
}