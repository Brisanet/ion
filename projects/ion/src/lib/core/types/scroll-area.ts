export type IonScrollAreaAxes = 'vertical' | 'horizontal' | 'both';

export type IonScrollAreaAxis = 'vertical' | 'horizontal';

export type IonScrollAreaTheme = 'blue' | 'orange';

export type IonScrollAreaNoOverflowBehavior = 'hide' | 'disabled';

export interface IonScrollAreaScrollEvent {
  scrollTop: number;
  scrollLeft: number;
  maxScrollTop: number;
  maxScrollLeft: number;
}