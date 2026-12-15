import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  model,
  viewChild,
  viewChildren,
} from '@angular/core';

import { IonRadioComponent } from '../radio/radio.component';
import { RadioOptions } from '../core/types/radio-group';
import { SafeAny } from '../utils/safe-any';

@Component({
  selector: 'ion-radio-group',
  imports: [IonRadioComponent],
  templateUrl: './radio-group.component.html',
  styleUrl: './radio-group.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IonRadioGroupComponent {
  private static nextId = 0;

  private readonly fallbackName = `radio-group-${++IonRadioGroupComponent.nextId}`;

  name = input<string>();
  label = input<string>();
  options = input<RadioOptions[]>([]);
  disabled = input<boolean>(false);
  value = model<SafeAny>();
  protected readonly groupName = computed(
    () => this.name() || this.fallbackName,
  );

  private groupElement =
    viewChild.required<ElementRef<HTMLFieldSetElement>>('groupElement');
  private radios = viewChildren(IonRadioComponent);

  handleSelection(option: RadioOptions): void {
    if (!this.isOptionDisabled(option)) {
      this.value.set(option.value);
    }
  }

  tabIndex(index: number): number {
    const options = this.options();
    const enabledIndices = options.reduce<number[]>((indices, option, i) => {
      if (!this.isOptionDisabled(option)) {
        indices.push(i);
      }

      return indices;
    }, []);

    const selectedIndex = options.findIndex(
      (option) =>
        !this.isOptionDisabled(option) && option.value === this.value(),
    );
    const tabbableIndex =
      selectedIndex === -1 ? enabledIndices[0] : selectedIndex;

    return index === tabbableIndex ? 0 : -1;
  }

  handleKeydown(event: KeyboardEvent): void {
    const direction = this.getArrowDirection(event.key);
    if (direction === 0 || this.disabled()) {
      return;
    }

    event.preventDefault();

    const options = this.options();
    const enabledIndices = options.reduce<number[]>(
      (indices, option, index) => {
        if (!this.isOptionDisabled(option)) {
          indices.push(index);
        }

        return indices;
      },
      [],
    );

    if (!enabledIndices.length) {
      return;
    }

    const inputs =
      this.groupElement().nativeElement.querySelectorAll<HTMLInputElement>(
        'input[type="radio"]',
      );
    const activeIndex = Array.from(inputs).findIndex(
      (radio) =>
        radio === this.groupElement().nativeElement.ownerDocument.activeElement,
    );
    const selectedIndex = options.findIndex(
      (option) =>
        !this.isOptionDisabled(option) && option.value === this.value(),
    );
    let currentPosition = enabledIndices.indexOf(
      activeIndex === -1 ? selectedIndex : activeIndex,
    );

    if (currentPosition === -1) {
      currentPosition = direction > 0 ? -1 : 0;
    }

    const nextPosition =
      (currentPosition + direction + enabledIndices.length) %
      enabledIndices.length;
    const nextIndex = enabledIndices[nextPosition];
    const nextOption = options[nextIndex];

    this.value.set(nextOption.value);
    this.radios()[nextIndex]?.focus();
  }

  private isOptionDisabled(option: RadioOptions): boolean {
    return this.disabled() || !!option.disabled;
  }

  private getArrowDirection(key: string): -1 | 0 | 1 {
    if (key === 'ArrowDown' || key === 'ArrowRight') {
      return 1;
    }

    if (key === 'ArrowUp' || key === 'ArrowLeft') {
      return -1;
    }

    return 0;
  }
}
