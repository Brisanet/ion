import {
  ChangeDetectionStrategy,
  Component,
  signal,
} from '@angular/core';
import {
  CheckBoxStates,
  CheckboxGroupOption,
  CheckboxReturn,
  DropdownItem,
  IonButtonComponent,
  IonCheckboxComponent,
  IonCheckboxGroupComponent,
  IonInputComponent,
  IonSelectComponent,
} from 'ion';

type CheckboxScenario = 'default' | 'disabled' | 'mixed';

type CheckboxState = {
  label: string;
  value: string;
  state: CheckBoxStates;
  disabled: boolean;
};

type CheckboxGroupState = {
  label: string;
  disabled: boolean;
  scenario: CheckboxScenario;
  value: string[];
};

const INITIAL_CHECKBOX_STATE: CheckboxState = {
  label: 'Aceito os termos',
  value: 'terms',
  state: 'enabled',
  disabled: false,
};

const INITIAL_CHECKBOX_GROUP_STATE: CheckboxGroupState = {
  label: 'Preferências',
  disabled: false,
  scenario: 'default',
  value: ['email'],
};

@Component({
  selector: 'app-checkbox-gallery',
  imports: [
    IonButtonComponent,
    IonCheckboxComponent,
    IonCheckboxGroupComponent,
    IonInputComponent,
    IonSelectComponent,
  ],
  templateUrl: './checkbox-gallery.component.html',
  styleUrl: './checkbox-gallery.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxGalleryComponent {
  readonly checkboxState = signal<CheckboxState>(INITIAL_CHECKBOX_STATE);
  readonly checkboxGroupState = signal<CheckboxGroupState>(
    INITIAL_CHECKBOX_GROUP_STATE,
  );

  readonly checkboxStateOptions: DropdownItem[] = [
    { label: 'Não selecionado', key: 'enabled' },
    { label: 'Selecionado', key: 'checked' },
    { label: 'Indeterminado', key: 'indeterminate' },
  ];
  readonly scenarioOptions: DropdownItem[] = [
    { label: 'Padrão', key: 'default' },
    { label: 'Com opção desabilitada', key: 'disabled' },
    { label: 'Opções adicionais', key: 'mixed' },
  ];

  readonly checkboxOptionsByScenario: Record<
    CheckboxScenario,
    CheckboxGroupOption[]
  > = {
    default: [
      { label: 'E-mail', value: 'email' },
      { label: 'SMS', value: 'sms' },
      { label: 'Push', value: 'push' },
    ],
    disabled: [
      { label: 'E-mail', value: 'email' },
      { label: 'SMS', value: 'sms', disabled: true },
      { label: 'Push', value: 'push' },
    ],
    mixed: [
      { label: 'Novidades', value: 'news' },
      { label: 'Produtos', value: 'products' },
      { label: 'Promoções', value: 'promotions', disabled: true },
      { label: 'Pesquisa', value: 'research' },
    ],
  };

  updateCheckbox(patch: Partial<CheckboxState>): void {
    this.checkboxState.update((state) => ({ ...state, ...patch }));
  }

  updateCheckboxGroup(patch: Partial<CheckboxGroupState>): void {
    this.checkboxGroupState.update((state) => ({ ...state, ...patch }));
  }

  handleCheckboxClick(event: CheckboxReturn): void {
    const state =
      event.state === 'checked'
        ? 'checked'
        : event.state === 'indeterminate'
          ? 'indeterminate'
          : 'enabled';
    this.updateCheckbox({ state });
  }

  resetCheckbox(): void {
    this.checkboxState.set(INITIAL_CHECKBOX_STATE);
  }

  resetCheckboxGroup(): void {
    this.checkboxGroupState.set(INITIAL_CHECKBOX_GROUP_STATE);
  }
}
