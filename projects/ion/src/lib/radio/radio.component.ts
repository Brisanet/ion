import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  input,
  model,
  viewChild,
} from '@angular/core';

@Component({
  selector: 'ion-radio',
  imports: [],
  templateUrl: './radio.component.html',
  styleUrl: './radio.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IonRadioComponent {
  label = input<string>();
  checked = model<boolean>(false);
  disabled = input<boolean>(false);
  value = input<string>();
  id = input<string>();
  name = input<string>();
  tabIndex = input<number | undefined>();

  private radioInput =
    viewChild.required<ElementRef<HTMLInputElement>>('radioInput');

  check(): void {
    if (!this.disabled()) {
      this.checked.set(true);
    }
  }

  focus(): void {
    this.radioInput().nativeElement.focus();
  }
}
