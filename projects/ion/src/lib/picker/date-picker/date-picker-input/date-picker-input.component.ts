
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  model,
  signal,
} from '@angular/core';
import { IonInputComponent } from '../../../input/input.component';
import {
  DatePickerLayout,
  DatePickerPlaceholder,
  DatePickerSize,
  IonButtonProps,
} from '../../../core/types';

export interface IonDatePickerInputComponentProps {
  date?: string | string[];
  layout?: DatePickerLayout;
  activeSplitInput?: 'start' | 'end';
  rangePicker?: boolean;
  size?: DatePickerSize;
  isOpen?: boolean;
  icon?: boolean;
  placeholder?: DatePickerPlaceholder;
  disabled?: boolean;
  valid?: boolean | [boolean, boolean];
  invalid?: boolean | [boolean, boolean];
}

@Component({
  selector: 'date-picker-input',
  standalone: true,
  imports: [IonInputComponent],
  templateUrl: './date-picker-input.component.html',
  styleUrls: ['./date-picker-input.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.pointer-focus]': 'pointerFocus()',
    '(pointerdown)': 'onPointerDown()',
    '(keydown)': 'onKeyDown($event)',
    '(focusout)': 'onFocusOut($event)',
  }
})
export class IonDatePickerInputComponent {
  date = input<string | string[]>([]);
  layout = input<DatePickerLayout>('default');
  rangePicker = input<boolean>(false);
  size = input<DatePickerSize>('base');
  isOpen = input<boolean>(false);
  icon = input<boolean>(true);
  placeholder = input<DatePickerPlaceholder>('Selecione a data');
  clearDate = output<void>();
  disabled = input<boolean>(false);
  invalid = input<boolean | [boolean, boolean]>(false);
  valid = input<boolean | [boolean, boolean]>(false);

  pointerFocus = signal<boolean>(false);
  activeSplitInput = model<'start' | 'end'>('start');

  dateParts = computed(() => {
    const date = this.date();
    return Array.isArray(date) ? date : date ? [date] : [];
  });
  startDate = computed(() => this.dateParts()[0] ?? '');
  endDate = computed(() => this.dateParts()[1] ?? '');
  hasDate = computed(() => this.dateParts().length > 0);
  activeLayout = computed<DatePickerLayout>(() => {
    if (this.layout() === 'split' && !this.rangePicker()) {
      return 'default';
    }
    return this.layout();
  });

  singleInputValue = computed(() => {
    const dates = this.dateParts();
    return dates.length > 1 ? `${dates[0]} - ${dates[1]}` : (dates[0] ?? '');
  });

  startPlaceholder = computed(() => {
    const p = this.placeholder();
    if (Array.isArray(p)) {
      return p[0] ?? 'Data inicial';
    }
    return this.rangePicker() && p === 'Selecione a data'
      ? 'Data inicial'
      : p;
  });

  endPlaceholder = computed(() => {
    const p = this.placeholder();
    if (Array.isArray(p)) {
      return p[1] ?? 'Data final';
    }
    return this.rangePicker() && p === 'Selecione a data'
      ? 'Data final'
      : p;
  });

  singleInvalid = computed(() => this.rangeStartInvalid() || this.rangeEndInvalid());
  singleValid = computed(() => !this.singleInvalid() && (this.rangeStartValid() || this.rangeEndValid()));

  rangeStartInvalid = computed(() => {
    const val = this.invalid();
    return Array.isArray(val) ? Boolean(val[0]) : Boolean(val);
  });

  rangeStartValid = computed(() => {
    if (this.rangeStartInvalid()) return false;
    const val = this.valid();
    return Array.isArray(val) ? Boolean(val[0]) : Boolean(val);
  });

  rangeEndInvalid = computed(() => {
    const val = this.invalid();
    return Array.isArray(val) ? Boolean(val[1]) : Boolean(val);
  });

  rangeEndValid = computed(() => {
    if (this.rangeEndInvalid()) return false;
    const val = this.valid();
    return Array.isArray(val) ? Boolean(val[1]) : Boolean(val);
  });
  
  onPointerDown(): void {
    this.pointerFocus.set(true);
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Tab') {
      this.pointerFocus.set(false);
    }
  }

  onFocusOut(event: FocusEvent): void {
    if (this.isOpen()) {
      return;
    }

    const currentTarget = event.currentTarget as HTMLElement | null;
    const relatedTarget = event.relatedTarget as Node | null;
    if (!currentTarget?.contains(relatedTarget)) {
      this.pointerFocus.set(false);
    }
  }
  
  clearButtonConfig = computed<IonButtonProps>(() => ({
    iconType: 'x-close',
    type: 'ghost',
    size: this.size() === 'large' ? 'lg' : 'md',
    ariaLabel: this.rangePicker() ? 'Limpar período' : 'Limpar data',
  }));

  private readonly elementRef = inject(ElementRef);

  clearDateValue(): void {
    const wasFocusedInsideButton = Boolean(
      document.activeElement?.closest('button'),
    );

    this.clearDate.emit();

    if (wasFocusedInsideButton) {
      requestAnimationFrame(() => {
        const inputs = Array.from(
          this.elementRef.nativeElement.querySelectorAll('input:not(:disabled)'),
        ) as HTMLElement[];

        const targetInput =
          this.activeLayout() === 'split' && this.activeSplitInput() === 'end'
            ? (inputs[1] ?? inputs[0])
            : inputs[0];

        targetInput?.focus();
      });
    }
  }
}
