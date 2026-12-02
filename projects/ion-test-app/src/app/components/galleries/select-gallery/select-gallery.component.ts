import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import {
  DropdownItem,
  IonButtonComponent,
  IonIconComponent,
  IonInputComponent,
  IonSelectComponent,
  IonSelectSize,
  IonSelectStatus,
} from 'ion';

type OptionsScenario =
  | 'default'
  | 'with-disabled'
  | 'with-icons'
  | 'custom-props'
  | 'empty';
type ToggleKey =
  | 'enableSearch'
  | 'required'
  | 'disabled'
  | 'invalid'
  | 'loading'
  | 'returnFullObject'
  | 'leadingSlot'
  | 'actionSlot';
type SelectOption = DropdownItem & { nome?: string; codigo?: number };

type SandboxState = {
  multiple: boolean;
  size: IonSelectSize;
  status: IonSelectStatus;
  scenario: OptionsScenario;
  label: string;
  placeholder: string;
  supportingText: string;
  enableSearch: boolean;
  required: boolean;
  disabled: boolean;
  invalid: boolean;
  loading: boolean;
  returnFullObject: boolean;
  leadingSlot: boolean;
  actionSlot: boolean;
  searchTerm: string;
  value: unknown;
};

const SUPPORTING_MESSAGES: Record<IonSelectStatus, string> = {
  default: 'Texto de apoio configurado no sandbox.',
  error: 'Selecione uma opção válida para continuar.',
  success: 'Seleção validada com sucesso.',
};

const INITIAL_STATE: SandboxState = {
  multiple: false,
  size: 'base',
  status: 'default',
  scenario: 'default',
  label: 'Frutas selecionadas',
  placeholder: 'Selecione uma opção',
  supportingText: SUPPORTING_MESSAGES.default,
  enableSearch: true,
  required: false,
  disabled: false,
  invalid: false,
  loading: false,
  returnFullObject: false,
  leadingSlot: false,
  actionSlot: false,
  searchTerm: '',
  value: null,
};

@Component({
  selector: 'app-select-gallery',
  imports: [
    IonSelectComponent,
    IonButtonComponent,
    IonInputComponent,
    IonIconComponent,
  ],
  templateUrl: './select-gallery.component.html',
  styleUrl: './select-gallery.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectGalleryComponent {
  readonly state = signal<SandboxState>(INITIAL_STATE);

  readonly modeOptions: DropdownItem[] = [
    { label: 'Single', key: 'single' },
    { label: 'Multiple (chips)', key: 'multi' },
  ];
  readonly sizeOptions: DropdownItem[] = [
    { label: 'Base (48px)', key: 'base' },
    { label: 'Large (56px)', key: 'large' },
  ];
  readonly statusOptions: DropdownItem[] = [
    { label: 'Default', key: 'default' },
    { label: 'Erro (error)', key: 'error' },
    { label: 'Sucesso (success)', key: 'success' },
  ];
  readonly scenarioOptions: DropdownItem[] = [
    { label: 'Padrão (8 frutas)', key: 'default' },
    { label: 'Com item desabilitado', key: 'with-disabled' },
    { label: 'Com ícones', key: 'with-icons' },
    { label: 'Props customizadas (nome/codigo)', key: 'custom-props' },
    { label: 'Lista vazia (no-data)', key: 'empty' },
  ];
  readonly toggleControls: ReadonlyArray<{
    key: ToggleKey;
    fieldLabel: string;
    activeLabel: string;
    inactiveLabel: string;
  }> = [
    {
      key: 'enableSearch',
      fieldLabel: 'Busca (enableSearch)',
      activeLabel: 'Search: Ativo',
      inactiveLabel: 'Search: Inativo',
    },
    {
      key: 'required',
      fieldLabel: 'Obrigatório (required)',
      activeLabel: 'Required: Sim',
      inactiveLabel: 'Required: Não',
    },
    {
      key: 'disabled',
      fieldLabel: 'Desabilitado (disabled)',
      activeLabel: 'Disabled: Sim',
      inactiveLabel: 'Disabled: Não',
    },
    {
      key: 'invalid',
      fieldLabel: 'Inválido (invalid) - Antigo select',
      activeLabel: 'Invalid: Sim',
      inactiveLabel: 'Invalid: Não',
    },
    {
      key: 'loading',
      fieldLabel: 'Carregando (loading)',
      activeLabel: 'Loading: Sim',
      inactiveLabel: 'Loading: Não',
    },
    {
      key: 'returnFullObject',
      fieldLabel: 'Retorno (returnFullObject)',
      activeLabel: 'Objeto completo',
      inactiveLabel: 'Apenas chave',
    },
    {
      key: 'leadingSlot',
      fieldLabel: 'Slot inicial (ionSelectLeading)',
      activeLabel: 'Leading: Visível',
      inactiveLabel: 'Leading: Oculto',
    },
    {
      key: 'actionSlot',
      fieldLabel: 'Slot de ação (ionSelectAction)',
      activeLabel: 'Action: Visível',
      inactiveLabel: 'Action: Oculto',
    },
  ];

  private readonly baseOptions: SelectOption[] = [
    { label: 'Maçã', key: 'apple' },
    { label: 'Banana', key: 'banana' },
    { label: 'Laranja', key: 'orange' },
    { label: 'Uva', key: 'grape' },
    { label: 'Morango', key: 'strawberry' },
    { label: 'Manga', key: 'mango' },
    { label: 'Abacaxi', key: 'pineapple' },
    { label: 'Melancia', key: 'watermelon' },
  ];
  private readonly optionsByScenario: Record<OptionsScenario, SelectOption[]> = {
    default: this.baseOptions,
    'with-disabled': this.baseOptions.map((option) => ({
      ...option,
      disabled: option.key === 'mango',
    })),
    'with-icons': [
      { label: 'Relatório Geral', key: 'report', icon: 'file' },
      { label: 'Configurações', key: 'settings', icon: 'config' },
      { label: 'Usuários Ativos', key: 'users', icon: 'user' },
      { label: 'Alertas Críticos', key: 'alerts', icon: 'exclamation-rounded' },
      { label: 'Arquivados (indisponível)', key: 'archived', icon: 'trash', disabled: true },
    ],
    'custom-props': [
      { label: 'Fibra 500 Mega', nome: 'Fibra 500 Mega', codigo: 101 },
      { label: 'Fibra 1 Giga', nome: 'Fibra 1 Giga', codigo: 102 },
      { label: 'Link Dedicado Pro', nome: 'Link Dedicado Pro', codigo: 103 },
    ],
    empty: [],
  };

  readonly options = computed(
    () => this.optionsByScenario[this.state().scenario]
  );
  readonly propLabel = computed(() =>
    this.state().scenario === 'custom-props' ? 'nome' : 'label'
  );
  readonly propValue = computed(() =>
    this.state().scenario === 'custom-props' ? 'codigo' : 'key'
  );
  readonly formattedValue = computed(
    () => JSON.stringify(this.state().value) ?? 'undefined'
  );

  updateState(patch: Partial<SandboxState>): void {
    const current = this.state();
    const statusChanged =
      patch.status !== undefined && patch.status !== current.status;
    const supportingText =
      statusChanged && patch.status !== undefined
        ? SUPPORTING_MESSAGES[patch.status]
        : undefined;
    const scenarioChanged =
      patch.scenario !== undefined && patch.scenario !== current.scenario;
    const multipleChanged =
      patch.multiple !== undefined && patch.multiple !== current.multiple;
    const resetValue = scenarioChanged || multipleChanged;

    this.state.update((state) => ({
      ...state,
      ...patch,
      ...(supportingText !== undefined ? { supportingText } : {}),
      ...(scenarioChanged ? { searchTerm: '' } : {}),
      ...(resetValue
        ? { value: (patch.multiple ?? current.multiple) ? [] : null }
        : {}),
    }));
  }

  toggle(key: ToggleKey): void {
    this.state.update((state) => {
      const enabled = !state[key];
      return {
        ...state,
        [key]: enabled,
        ...(key === 'enableSearch' && !enabled ? { searchTerm: '' } : {}),
      };
    });
  }

  reset(): void { this.state.set(INITIAL_STATE); }
}
