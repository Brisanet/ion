
import { Component, computed, input } from '@angular/core';
import { BadgeType, BadgeVariant } from '../core/types/badge';

@Component({
  selector: 'ion-badge',
  standalone: true,
  imports: [],
  templateUrl: './badge.component.html',
  styleUrls: ['./badge.component.scss'],
})
export class IonBadgeComponent {
  label = input<string>();
  value = input<number>();
  type = input.required<BadgeType>();
  variant = input<BadgeVariant>();
  ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  public valueInBadge = computed(() => {
    const currentValue = this.value();
    return this.exists(currentValue)
      ? this.limitValue(currentValue!)
      : this.label() || '';
  });

  public countValue = computed(() => {
    const currentValue = this.value();
    if (!this.exists(currentValue)) {
      return '';
    }

    return this.limitValue(currentValue);
  });

  public countIsPill = computed(() => {
    return this.variant() === 'count' && this.countValue().length > 1;
  });

  public accessibleLabel = computed(() => {
    if (this.ariaLabel()) {
      return this.ariaLabel();
    }

    const currentValue = this.value();
    if (this.variant() === 'count' && this.exists(currentValue)) {
      const notificationLabel =
        currentValue === 1 ? 'notificação' : 'notificações';
      return `${currentValue} ${notificationLabel}`;
    }
    
    if (this.variant() === 'dot') {
      return 'Novidade';
    }

    return undefined;
  });

  private exists(value: number | undefined): value is number {
    return value !== null && value !== undefined && !isNaN(value);
  }

  private limitValue(value: number): string {
    const maxValue = 99;
    if (value > maxValue) {
      return `${maxValue}+`;
    }
    return value.toString();
  }
}
