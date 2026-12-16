import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
} from '@angular/core';
import {
  ChipInGroup,
  DropdownItem,
  IconType,
  IonButtonComponent,
  IonCardComponent,
  IonChipGroupComponent,
  IonDividerComponent,
  IonHeadingComponent,
  IonInputComponent,
  IonSelectComponent,
  IonTagComponent,
  IonButtonProps,
  TagSize,
  TagStatus,
} from 'ion';
import { iconsPaths } from '../../../../../../ion/src/lib/icon/svgs/icons';

type IconOption = DropdownItem & { key: IconType };

@Component({
  selector: 'app-tag-gallery',
  imports: [
    IonButtonComponent,
    IonCardComponent,
    IonChipGroupComponent,
    IonDividerComponent,
    IonHeadingComponent,
    IonInputComponent,
    IonSelectComponent,
    IonTagComponent,
  ],
  templateUrl: './tag-gallery.component.html',
  styleUrl: './tag-gallery.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TagGalleryComponent {
  readonly maxLabelLength = 30;

  private readonly allIconOptions: IconOption[] = Object.keys(iconsPaths)
    .sort((a, b) => a.localeCompare(b))
    .map((icon) => ({ label: icon, key: icon, icon }));

  readonly iconCount = this.allIconOptions.length;
  readonly iconSearch = signal('');
  readonly iconOptions = computed(() =>
    this.filterIconOptions(this.iconSearch()),
  );

  readonly label = signal('Tag');
  readonly isLabelEmpty = computed(() => this.label().trim().length === 0);
  readonly status = signal<TagStatus | undefined>(undefined);
  readonly size = signal<TagSize | undefined>(undefined);
  readonly outline = signal(true);
  readonly closable = signal(false);
  readonly colorDraft = signal('');
  readonly backgroundColorDraft = signal('');
  readonly color = signal('');
  readonly backgroundColor = signal('');
  readonly icon = signal<IconType | undefined>(undefined);
  readonly previewVisible = signal(true);
  readonly customColorsEnabled = computed(() => this.status() === undefined);
  readonly applyColorButton = computed<IonButtonProps>(() => ({
    label: 'Aplicar',
    type: 'primary',
    size: 'sm',
    iconType: 'check',
    disabled: !this.customColorsEnabled(),
  }));

  readonly statusChips = signal<ChipInGroup[]>([
    { label: 'Padrão', selected: true },
    { label: 'Success', selected: false },
    { label: 'Warning', selected: false },
    { label: 'Info', selected: false },
    { label: 'Negative', selected: false },
    { label: 'Neutral', selected: false },
  ]);

  readonly sizeChips = signal<ChipInGroup[]>([
    { label: 'Padrão', selected: true },
    { label: 'sm', selected: false },
    { label: 'md', selected: false },
    { label: 'lg', selected: false },
  ]);

  readonly outlineChips = signal<ChipInGroup[]>([
    { label: 'Com contorno', selected: true },
    { label: 'Sem contorno', selected: false },
  ]);

  readonly closableChips = signal<ChipInGroup[]>([
    { label: 'Fechável', selected: false },
  ]);

  onStatusSelect(chip: ChipInGroup): void {
    if (!chip.selected) {
      return;
    }

    const statusByLabel: Record<string, TagStatus | undefined> = {
      Padrão: undefined,
      Success: 'success',
      Warning: 'warning',
      Info: 'info',
      Negative: 'negative',
      Neutral: 'neutral',
    };
    this.status.set(statusByLabel[chip.label]);
  }

  onSizeSelect(chip: ChipInGroup): void {
    if (!chip.selected) {
      return;
    }

    const sizeByLabel: Record<string, TagSize | undefined> = {
      Padrão: undefined,
      sm: 'sm',
      md: 'md',
      lg: 'lg',
    };
    this.size.set(sizeByLabel[chip.label]);
  }

  onOutlineSelect(chip: ChipInGroup): void {
    if (chip.selected) {
      this.outline.set(chip.label === 'Com contorno');
    }
  }

  onClosableToggle(chip: ChipInGroup): void {
    this.closable.set(!!chip.selected);
  }

  onIconSearch(value: string): void {
    this.iconSearch.set(value);
  }

  onIconChange(value: unknown): void {
    const selectedIcon =
      typeof value === 'string'
        ? this.allIconOptions.find((option) => option.key === value)?.key
        : undefined;
    this.icon.set(selectedIcon);
    this.iconSearch.set('');
  }

  onTagClose(): void {
    this.previewVisible.set(false);
  }

  applyTextColor(): void {
    this.color.set(this.colorDraft().trim());
  }

  applyBackgroundColor(): void {
    this.backgroundColor.set(this.backgroundColorDraft().trim());
  }

  resetToDefault(): void {
    this.label.set('Tag');
    this.status.set(undefined);
    this.size.set(undefined);
    this.outline.set(true);
    this.closable.set(false);
    this.colorDraft.set('');
    this.backgroundColorDraft.set('');
    this.color.set('');
    this.backgroundColor.set('');
    this.icon.set(undefined);
    this.iconSearch.set('');
    this.previewVisible.set(true);

    this.statusChips.update((chips) =>
      chips.map((chip) => ({ ...chip, selected: chip.label === 'Padrão' })),
    );
    this.sizeChips.update((chips) =>
      chips.map((chip) => ({ ...chip, selected: chip.label === 'Padrão' })),
    );
    this.outlineChips.update((chips) =>
      chips.map((chip) => ({
        ...chip,
        selected: chip.label === 'Com contorno',
      })),
    );
    this.closableChips.update((chips) =>
      chips.map((chip) => ({ ...chip, selected: false })),
    );
  }

  restorePreview(): void {
    this.previewVisible.set(true);
  }

  private filterIconOptions(search: string): IconOption[] {
    const query = search.trim().toLocaleLowerCase();
    const options = query
      ? this.allIconOptions.filter((option) =>
          option.label.toLocaleLowerCase().includes(query),
        )
      : this.allIconOptions;

    return options.map((option) => ({ ...option }));
  }
}