import {
  ChangeDetectionStrategy,
  Component,
  Signal,
  WritableSignal,
  computed,
  signal,
} from '@angular/core';
import {
  BadgeType,
  BadgeVariant,
  ChipInGroup,
  DropdownItem,
  IconType,
  InfoBadgeSize,
  InfoBadgeStatus,
  InfoBadgeType,
  IonBadgeComponent,
  IonChipGroupComponent,
  IonInfoBadgeComponent,
  IonInputComponent,
  IonSelectComponent,
} from 'ion';
import { iconsPaths } from '../../../../../../ion/src/lib/icon/svgs/icons';

interface Choice<T> {
  readonly label: string;
  readonly value: T;
}

interface ChipField<T> {
  readonly chips: WritableSignal<ChipInGroup[]>;
  readonly value: Signal<T>;
  select(chip: ChipInGroup): void;
}

function createChipField<T>(
  options: readonly Choice<T>[],
  initial: T,
): ChipField<T> {
  const selectedValue = signal<T>(initial);
  const chips = signal<ChipInGroup[]>(
    options.map(({ label, value }) => ({
      label,
      selected: value === initial,
    })),
  );

  return {
    chips,
    value: selectedValue.asReadonly(),
    select(chip: ChipInGroup): void {
      if (!chip.selected) return;
      const match = options.find(({ label }) => label === chip.label);
      if (!match) {
        throw new Error(`Opção de chip desconhecida: ${chip.label}`);
      }
      selectedValue.set(match.value);
    },
  };
}

const BADGE_TYPES: readonly Choice<BadgeType>[] = [
  { label: 'Primary', value: 'primary' },
  { label: 'Secondary', value: 'secondary' },
  { label: 'Neutral', value: 'neutral' },
  { label: 'Positive', value: 'positive' },
  { label: 'Negative', value: 'negative' },
  { label: 'Warning', value: 'warning' },
];

const INFO_LEGEND_DEFAULT_TEXT: Record<InfoBadgeType, string> = {
  primary: 'Primário',
  secondary: 'Secundário',
  neutral: 'Neutro',
  positive: 'Concluído',
  negative: 'Falha',
  warning: 'Atenção',
};

const INFO_STATUS_DEFAULT_TEXT: Record<InfoBadgeStatus, string> = {
  primary: 'Primário',
  success: 'Sucesso',
  info: 'Informação',
  warning: 'Atenção',
  negative: 'Negativo',
};

const INFO_ICON_OPTIONS: DropdownItem[] = (
  Object.keys(iconsPaths) as IconType[]
)
  .sort((a, b) => a.localeCompare(b))
  .map((icon) => ({ label: icon, key: icon, icon }));

@Component({
  selector: 'app-badge-gallery',
  imports: [
    IonBadgeComponent,
    IonChipGroupComponent,
    IonInputComponent,
    IonInfoBadgeComponent,
    IonSelectComponent,
  ],
  templateUrl: './badge-gallery.component.html',
  styleUrl: './badge-gallery.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeGalleryComponent {
  // --- Controles: Badge ---
  readonly badgeVariant = createChipField<BadgeVariant>(
    [
      { label: 'Label', value: 'label' },
      { label: 'Count', value: 'count' },
      { label: 'Dot', value: 'dot' },
    ],
    'label',
  );

  readonly badgeType = createChipField<BadgeType>(BADGE_TYPES, 'primary');
  readonly badgeLabel = signal('Ativo');
  readonly badgeCountInput = signal('8');

  readonly badgeCount = computed<number | undefined>(() => {
    const raw = this.badgeCountInput().trim();
    if (!/^\d+$/.test(raw)) return undefined;

    const parsed = Number(raw);
    return Number.isSafeInteger(parsed) ? parsed : undefined;
  });

  readonly badgeLabelError = computed(() =>
    this.badgeLabel().trim() ? '' : 'Informe o texto do badge.',
  );

  readonly badgeCountError = computed(() => {
    if (!this.badgeCountInput().trim()) {
      return 'Informe uma contagem.';
    }
    return this.badgeCount() === undefined
      ? 'Informe um número inteiro igual ou maior que zero.'
      : '';
  });

  // --- Controles: InfoBadge ---
  readonly infoMode = createChipField<'legend' | 'legacy'>(
    [
      { label: 'Novo', value: 'legend' },
      { label: 'Antigo', value: 'legacy' },
    ],
    'legend',
  );

  readonly infoType = createChipField<InfoBadgeType>(BADGE_TYPES, 'primary');

  readonly infoStatus = createChipField<InfoBadgeStatus>(
    [
      { label: 'Primary', value: 'primary' },
      { label: 'Success', value: 'success' },
      { label: 'Info', value: 'info' },
      { label: 'Warning', value: 'warning' },
      { label: 'Negative', value: 'negative' },
    ],
    'primary',
  );

  readonly infoHasIcon = createChipField<boolean>(
    [
      { label: 'Dot / texto', value: false },
      { label: 'Ícone', value: true },
    ],
    false,
  );

  readonly infoIcon = signal<IconType>('check');
  readonly infoIconOptions = INFO_ICON_OPTIONS;

  readonly infoSize = createChipField<InfoBadgeSize>(
    [
      { label: 'Small', value: 'sm' },
      { label: 'Medium', value: 'md' },
    ],
    'md',
  );

  readonly infoLegendInput = signal('');

  readonly infoText = computed(() => {
    const custom = this.infoLegendInput().trim();
    if (custom) return custom;

    return this.infoMode.value() === 'legend'
      ? INFO_LEGEND_DEFAULT_TEXT[this.infoType.value()]
      : INFO_STATUS_DEFAULT_TEXT[this.infoStatus.value()];
  });
}