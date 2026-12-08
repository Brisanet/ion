import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import {
  ChipInGroup,
  ChipSize,
  DropdownItem,
  IconDirection,
  IconType,
  InfoBadgeStatus,
  IonButtonComponent,
  IonChipComponent,
  IonChipGroupComponent,
  IonChipProps,
  IonDividerComponent,
  IonInputComponent,
  IonSelectComponent,
  UserBadge,
} from 'ion';

type ChipMode = 'toggle' | 'single' | 'multiple';
type SelectField =
  | 'size'
  | 'mode'
  | 'icon'
  | 'iconPosition'
  | 'badgePosition'
  | 'infoBadge';
type ToggleField =
  | 'selected'
  | 'disabled'
  | 'required'
  | 'hasIcon'
  | 'hasBadge'
  | 'hasInfoBadge'
  | 'enableSearch';

interface ChipPlaygroundState {
  label: string;
  size: ChipSize;
  mode: ChipMode;
  selected: boolean;
  disabled: boolean;
  required: boolean;
  hasIcon: boolean;
  icon: IconType;
  iconPosition: IconDirection;
  hasBadge: boolean;
  badgePosition: IconDirection;
  badgeValue: number;
  hasInfoBadge: boolean;
  infoBadge: InfoBadgeStatus;
  enableSearch: boolean;
}

interface ToggleControl {
  field: ToggleField;
  active: string;
  inactive: string;
}

const DEFAULT_STATE: ChipPlaygroundState = {
  label: 'Chip interativo',
  size: 'sm',
  mode: 'toggle',
  selected: false,
  disabled: false,
  required: false,
  hasIcon: false,
  icon: 'check',
  iconPosition: 'left',
  hasBadge: true,
  badgePosition: 'right',
  badgeValue: 5,
  hasInfoBadge: false,
  infoBadge: 'primary',
  enableSearch: true,
};

const toOptions = (values: readonly string[]): DropdownItem[] =>
  values.map((value) => ({ label: value, key: value }));

const SIZE_OPTIONS = toOptions(['sm', 'md']);
const MODE_OPTIONS: DropdownItem[] = [
  { label: 'Toggle', key: 'toggle' },
  { label: 'Dropdown simples', key: 'single' },
  { label: 'Dropdown múltiplo', key: 'multiple' },
];
const ICON_OPTIONS: DropdownItem[] = (
  ['check', 'search', 'close', 'user', 'tag', 'alert'] as IconType[]
).map((icon) => ({ label: icon, key: icon, icon }));
const DIRECTION_OPTIONS: DropdownItem[] = [
  { label: 'Esquerda', key: 'left' },
  { label: 'Direita', key: 'right' },
];
const INFO_BADGE_OPTIONS = toOptions([
  'primary',
  'success',
  'info',
  'warning',
  'negative',
]);
const SINGLE_OPTIONS: DropdownItem[] = [
  { label: 'Opção 1', key: 'option-1' },
  { label: 'Opção 2', key: 'option-2' },
  { label: 'Opção 3', key: 'option-3' },
];
const MULTIPLE_OPTIONS: DropdownItem[] = [
  { label: 'Brisanet', key: 'brisanet', selected: true },
  { label: 'ION Design System', key: 'ion', selected: true },
  { label: 'Indisponível', key: 'disabled', disabled: true },
  { label: 'Outra opção', key: 'other' },
];
const TOGGLE_CONTROLS: ToggleControl[] = [
  { field: 'selected', active: 'Selecionado', inactive: 'Não selecionado' },
  { field: 'disabled', active: 'Desabilitado', inactive: 'Habilitado' },
  { field: 'required', active: 'Obrigatório', inactive: 'Opcional' },
  { field: 'hasIcon', active: 'Ícone ativo', inactive: 'Ícone inativo' },
  { field: 'hasBadge', active: 'Badge ativo', inactive: 'Badge inativo' },
  {
    field: 'hasInfoBadge',
    active: 'Info badge ativo',
    inactive: 'Info badge inativo',
  },
  { field: 'enableSearch', active: 'Busca ativa', inactive: 'Busca inativa' },
];

const copyOptions = (options: DropdownItem[]): DropdownItem[] =>
  options.map((option) => ({ ...option }));

@Component({
  selector: 'app-chip-gallery',
  standalone: true,
  imports: [
    IonButtonComponent,
    IonChipComponent,
    IonChipGroupComponent,
    IonDividerComponent,
    IonInputComponent,
    IonSelectComponent,
  ],
  templateUrl: './chip-gallery.component.html',
  styleUrl: './chip-gallery.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChipGalleryComponent {
  readonly state = signal<ChipPlaygroundState>({ ...DEFAULT_STATE });
  readonly sizeOptions = SIZE_OPTIONS;
  readonly modeOptions = MODE_OPTIONS;
  readonly iconOptions = ICON_OPTIONS;
  readonly directionOptions = DIRECTION_OPTIONS;
  readonly infoBadgeOptions = INFO_BADGE_OPTIONS;
  readonly toggleControls = TOGGLE_CONTROLS;

  readonly mode = computed(() => this.state().mode);
  readonly isDropdownMode = computed(() => this.mode() !== 'toggle');
  readonly isMultipleMode = computed(() => this.mode() === 'multiple');
  readonly badgeControlsDisabled = computed(
    () => !this.state().hasBadge || this.isMultipleMode(),
  );
  readonly iconControlsDisabled = computed(
    () => !this.state().hasIcon || this.isDropdownMode(),
  );
  readonly previewIcon = computed(() =>
    this.iconControlsDisabled() ? undefined : this.state().icon,
  );
  readonly previewOptions = computed(() => {
    if (this.mode() === 'single') return copyOptions(SINGLE_OPTIONS);
    if (this.mode() === 'multiple') return copyOptions(MULTIPLE_OPTIONS);
    return [];
  });
  readonly previewBadge = computed<UserBadge | undefined>(() => {
    if (this.badgeControlsDisabled()) return undefined;
    const { badgeValue, badgePosition } = this.state();
    return { type: 'primary', value: badgeValue, position: badgePosition };
  });
  readonly dropdownSearchConfig = computed<
    IonChipProps['dropdownSearchConfig']
  >(() => ({
    enableSearch: this.isDropdownMode() && this.state().enableSearch,
  }));
  readonly singleGroupChips = signal<ChipInGroup[]>([
    { label: 'Todos', selected: true },
    { label: 'Ativos' },
    { label: 'Inativos' },
  ]);

  readonly multipleGroupChips = signal<ChipInGroup[]>([
    { label: 'Fibra', selected: true },
    { label: 'Móvel' },
    { label: 'Indisponível', disabled: true },
    {
      label: 'Categoria',
      options: copyOptions(SINGLE_OPTIONS),
    },
  ]);

  updateField<K extends keyof ChipPlaygroundState>(
    field: K,
    value: ChipPlaygroundState[K],
  ): void {
    this.state.update((current) => ({
      ...current,
      [field]: value,
      ...(field === 'mode' && value !== 'toggle' ? { hasIcon: false } : {}),
      ...(field === 'mode' && value === 'multiple' ? { hasBadge: false } : {}),
    }));
  }

  selectOption<K extends SelectField>(field: K, items: DropdownItem[]): void {
    const key = items[0]?.key as ChipPlaygroundState[K] | undefined;
    if (key !== undefined) {
      this.updateField(field, key);
    }
  }

  toggleField(field: ToggleField): void {
    this.updateField(field, !this.state()[field]);
  }

  isToggleDisabled(field: ToggleField): boolean {
    if (field === 'enableSearch') return !this.isDropdownMode();
    if (field === 'hasIcon') return this.isDropdownMode();
    if (field === 'hasBadge') return this.isMultipleMode();
    return false;
  }

  setBadgeValue(value: string): void {
    const parsedValue = Number(value);
    if (Number.isFinite(parsedValue) && parsedValue >= 0) {
      this.updateField('badgeValue', parsedValue);
    }
  }

  handlePreviewEvent(): void {
    if (!this.isDropdownMode()) {
      this.toggleField('selected');
    }
  }

  resetControls(): void {
    this.state.set({ ...DEFAULT_STATE });
  }
}