import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
} from '@angular/core';

import { IonCheckboxComponent } from '../checkbox/checkbox.component';
import { CheckboxGroupOption } from '../core/types/checkbox-group';

@Component({
  selector: 'ion-checkbox-group',
  imports: [IonCheckboxComponent],
  templateUrl: './checkbox-group.component.html',
  styleUrls: ['./checkbox-group.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IonCheckboxGroupComponent {
  id = input<string>();
  label = input<string>();
  options = input<CheckboxGroupOption[]>([]);
  disabled = input<boolean>(false);
  value = model<string[]>([]);

  toggleOption(option: CheckboxGroupOption): void {
    if (this.disabled() || option.disabled) {
      return;
    }

    this.value.update((selected) =>
      selected.includes(option.value)
        ? selected.filter((value) => value !== option.value)
        : [...selected, option.value],
    );
  }
}
