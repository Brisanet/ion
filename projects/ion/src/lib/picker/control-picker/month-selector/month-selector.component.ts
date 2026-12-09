import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  output,
  viewChildren,
} from '@angular/core';
import { IonButtonComponent } from '../../../button/button.component';
import {
  MONTH_ABBREVIATIONS,
  getMonthIndex,
} from '../utils/control-picker-dates.utils';
import {
  getOptionTargetIndex,
  handlePanelKeydown,
  setRovingTabIndex,
} from '../utils/control-picker-focus.utils';

/** Painel com os 12 meses (grid 3x4). Ao abrir, foca o mês exibido. */
@Component({
  selector: 'ion-month-selector',
  imports: [IonButtonComponent],
  templateUrl: './month-selector.component.html',
  styleUrls: ['./month-selector.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IonMonthSelectorComponent implements AfterViewInit {
  month = input<string>('');
  monthSelected = output<number>();
  closed = output<void>();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly months = MONTH_ABBREVIATIONS;
  private readonly options = viewChildren('monthOption', { read: ElementRef });

  ngAfterViewInit(): void {
    const index = getMonthIndex(this.month());
    requestAnimationFrame(() => setRovingTabIndex(this.options(), index, true));
  }

  onOptionKeydown(event: KeyboardEvent, index: number): void {
    const target = getOptionTargetIndex(event.key, index, this.months.length);
    if (target === null) return;
    event.preventDefault();
    setRovingTabIndex(this.options(), target, true);
  }

  onPanelKeydown(event: KeyboardEvent): void {
    handlePanelKeydown(event, this.host.nativeElement, () =>
      this.closed.emit(),
    );
  }
}