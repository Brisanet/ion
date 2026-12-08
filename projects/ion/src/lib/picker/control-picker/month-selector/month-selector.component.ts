import { ChangeDetectionStrategy, Component, output } from '@angular/core';
import { IonButtonComponent } from '../../../button/button.component';
import { MONTH_ABBREVIATIONS } from '../utils/control-picker-dates.utils';

/** Painel com os 12 meses (grid 3x4). */
@Component({
  selector: 'ion-month-selector',
  imports: [IonButtonComponent],
  templateUrl: './month-selector.component.html',
  styleUrls: ['./month-selector.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IonMonthSelectorComponent {
  monthSelected = output<number>();

  readonly months = MONTH_ABBREVIATIONS;
}