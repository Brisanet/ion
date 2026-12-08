import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { IonButtonComponent } from '../../../button/button.component';
import { IonDividerComponent } from '../../../divider/divider.component';
import { IonTooltipDirective } from '../../../tooltip/tooltip.directive';
import { TooltipPosition } from '../../../core/types/tooltip';
import {
  YEAR_RANGE_SIZE,
  buildYearRange,
  canShowNextYears,
  canShowPreviousYears,
  resolveReferenceYear,
} from '../utils/control-picker-dates.utils';

@Component({
  selector: 'ion-year-selector',
  imports: [IonButtonComponent, IonDividerComponent, IonTooltipDirective],
  templateUrl: './year-selector.component.html',
  styleUrls: ['./year-selector.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IonYearSelectorComponent {
  year = input<string>('');
  yearSelected = output<number>();

  readonly TooltipPosition = TooltipPosition;
  /** Página atual; começa na que contém o ano exibido. */
  readonly rangeYear = linkedSignal(() =>
    buildYearRange(resolveReferenceYear(this.year())),
  );
  readonly canShowPrevious = computed(() =>
    canShowPreviousYears(this.rangeYear()),
  );
  readonly canShowNext = computed(() => canShowNextYears(this.rangeYear()));

  showPage(direction: -1 | 1): void {
    if (direction === -1 ? !this.canShowPrevious() : !this.canShowNext())
      return;
    this.rangeYear.set(
      buildYearRange(this.rangeYear()[0] + direction * YEAR_RANGE_SIZE),
    );
  }
}