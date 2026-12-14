import {
  ChangeDetectionStrategy,
  Component,
  signal,
} from '@angular/core';
import {
  DropdownItem,
  IonButtonComponent,
  IonInputComponent,
  IonRadioComponent,
  IonRadioGroupComponent,
  IonSelectComponent,
} from 'ion';

type RadioScenario = 'default' | 'disabled' | 'mixed';

type RadioState = {
  label: string;
  value: string;
  name: string;
  checked: boolean;
  disabled: boolean;
};

type RadioGroupState = {
  label: string;
  name: string;
  disabled: boolean;
  scenario: RadioScenario;
  value: string;
};

type RadioOption = {
  label: string;
  value: string;
  disabled?: boolean;
};

const INITIAL_RADIO_STATE: RadioState = {
  label: 'Entrega padrão',
  value: 'standard',
  name: 'delivery',
  checked: true,
  disabled: false,
};

const INITIAL_RADIO_GROUP_STATE: RadioGroupState = {
  label: 'Forma de pagamento',
  name: 'payment',
  disabled: false,
  scenario: 'default',
  value: 'credit-card',
};

@Component({
  selector: 'app-radio-gallery',
  imports: [
    IonButtonComponent,
    IonInputComponent,
    IonRadioComponent,
    IonRadioGroupComponent,
    IonSelectComponent,
  ],
  templateUrl: './radio-gallery.component.html',
  styleUrl: './radio-gallery.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RadioGalleryComponent {
  readonly radioState = signal<RadioState>(INITIAL_RADIO_STATE);
  readonly radioGroupState = signal<RadioGroupState>(
    INITIAL_RADIO_GROUP_STATE,
  );

  readonly scenarioOptions: DropdownItem[] = [
    { label: 'Padrão', key: 'default' },
    { label: 'Com opção desabilitada', key: 'disabled' },
    { label: 'Opções adicionais', key: 'mixed' },
  ];

  readonly radioOptionsByScenario: Record<RadioScenario, RadioOption[]> = {
    default: [
      { label: 'Cartão de crédito', value: 'credit-card' },
      { label: 'Pix', value: 'pix' },
      { label: 'Boleto', value: 'ticket' },
    ],
    disabled: [
      { label: 'Cartão de crédito', value: 'credit-card' },
      { label: 'Pix', value: 'pix', disabled: true },
      { label: 'Boleto', value: 'ticket' },
    ],
    mixed: [
      { label: 'Cartão de crédito', value: 'credit-card' },
      { label: 'Pix', value: 'pix' },
      { label: 'Boleto', value: 'ticket', disabled: true },
      { label: 'Transferência', value: 'transfer' },
    ],
  };

  updateRadio(patch: Partial<RadioState>): void {
    this.radioState.update((state) => ({ ...state, ...patch }));
  }

  updateRadioGroup(patch: Partial<RadioGroupState>): void {
    this.radioGroupState.update((state) => ({ ...state, ...patch }));
  }

  resetRadio(): void {
    this.radioState.set(INITIAL_RADIO_STATE);
  }

  resetRadioGroup(): void {
    this.radioGroupState.set(INITIAL_RADIO_GROUP_STATE);
  }
}
