import {
  Component,
  input,
  output,
  signal,
  computed,
  inject,
  effect,
  untracked,
  viewChild,
  afterNextRender,
  DestroyRef,
  ChangeDetectionStrategy,
  ElementRef,
  Injector,
} from '@angular/core';

import { IonIconComponent } from '../icon/icon.component';
import { IonDropdownComponent } from '../dropdown/dropdown.component';
import { DropdownItem, DropdownParams } from '../core/types/dropdown';
import { IonSelectSize, IonSelectStatus } from '../core/types/select';
import { IonChipComponent } from '../chip/chip.component';
import {
  getAccessibilityAnnouncement,
  getActiveDescendantId,
  syncChipAccessibility,
  syncDropdownAccessibility,
} from './utils/select-a11y.utils';
import {
  handleChipClick as handleChipClickUtil,
  handleChipKeydown as handleChipKeydownUtil,
  handleOverlayFocusIn as handleOverlayFocusInUtil,
  handleOverlayKeydown as handleOverlayKeydownUtil,
  handleTriggerKeydown as handleTriggerKeydownUtil,
} from './utils/select-keyboard.utils';
import type { SelectKeyboardContext } from './utils/select-keyboard.utils';
import {
  setupResizeObserver,
  syncDropdownWidth,
  updateVisibleCount,
} from './utils/select-layout.utils';

const getProp = (target: unknown, key: string): unknown =>
  target !== null && typeof target === 'object'
    ? (target as Record<string, unknown>)[key]
    : undefined;

@Component({
  selector: 'ion-select',
  imports: [IonIconComponent, IonDropdownComponent, IonChipComponent],
  templateUrl: './select.component.html',
  styleUrls: ['./select.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown)': 'handleOverlayKeydown($event)',
    '(document:focusin)': 'handleOverlayFocusIn($event)',
  },
})
export class IonSelectComponent {
  private static nextInstanceId = 0;

  readonly instanceId = `ion-select-${IonSelectComponent.nextInstanceId++}`;
  readonly labelId = `${this.instanceId}-label`;
  readonly listboxId = `${this.instanceId}-listbox`;

  // Inputs
  placeholder = input<string>('Selecione');
  options = input<DropdownItem[]>([]);
  multiple = input<boolean>(false);
  size = input<IonSelectSize>('base');
  label = input<string>('');
  supportingText = input<string>('');
  required = input<boolean>(false);
  disabled = input<boolean>(false);
  invalid = input<boolean>(false);
  status = input<IonSelectStatus>('default');
  enableSearch = input<boolean>(false);
  localFilter = input<boolean>(false);
  searchOptions = input<DropdownParams['searchOptions']>();
  propLabel = input<string>('label');
  propValue = input<string>('key');
  loading = input<boolean>(false);
  value = input<any>(undefined);
  returnFullObject = input<boolean>(false);

  // Outputs
  selected = output<DropdownItem[]>();
  search = output<string>();
  valueChange = output<any>();

  // Signals
  showDropdown = signal(false);
  activeOptionIndex = signal<number | null>(null);
  dropdownSelectedItems = signal<DropdownItem[]>([]);
  searchTerm = signal('');
  visibleCount = signal<number | null>(null);

  selectTrigger = viewChild<ElementRef<HTMLElement>>('selectTrigger');
  measurementContainer = viewChild<ElementRef<HTMLElement>>('measurementContainer');
  isError = computed(() => Boolean(this.invalid()) || this.status() === 'error');
  isSuccess = computed(() => !this.isError() && this.status() === 'success');
  hasNoOptions = computed(() => !this.loading() && this.dropdownOptions().length === 0);

  activeDescendantId = computed(() => {
    return getActiveDescendantId(
      this.showDropdown(),
      this.loading(),
      this.activeOptionIndex(),
      this.dropdownOptions(),
      this.listboxId
    );
  });

  accessibilityAnnouncement = computed(() => {
    return getAccessibilityAnnouncement(
      this.showDropdown(),
      this.loading(),
      this.dropdownOptions(),
      this.multiple(),
      this.getSelectedLabel()
    );
  });

  visibleItems = computed(() => {
    const items = this.dropdownSelectedItems();
    const count = this.visibleCount();

    if (!this.multiple() || count === null || count >= items.length) {
      return items;
    }

    return items.slice(0, count);
  });

  overflowCount = computed(() => {
    if (!this.multiple()) {
      return 0;
    }

    const items = this.dropdownSelectedItems();
    return Math.max(0, items.length - this.visibleItems().length);
  });

  dropdownOptions = computed(() => {
    const selectedItems = this.dropdownSelectedItems();
    const term =
      this.enableSearch() && this.localFilter()
        ? this.searchTerm().trim().toLowerCase()
        : '';

    return this.options()
      .map((option) => ({
        ...option,
        selected: selectedItems.some((s) => this.sameOption(s, option)),
      }))
      .filter(
        (option) =>
          !term || this.getOptionLabel(option).toLowerCase().includes(term)
      );
  });

  private destroyRef = inject(DestroyRef);
  private injector = inject(Injector);
  private resizeObserver: ResizeObserver | null = null;
  private dropdownPanel: HTMLElement | null = null;
  private clearButtonActivated = false;
  private readonly keyboardContext: SelectKeyboardContext = {
    isDisabled: () => this.disabled(),
    isOpen: () => this.showDropdown(),
    setOpen: (isOpen) => this.showDropdown.set(isOpen),
    enableSearch: () => this.enableSearch(),
    options: () => this.dropdownOptions(),
    activeIndex: () => this.activeOptionIndex(),
    setActiveIndex: (index) => this.activeOptionIndex.set(index),
    isMultiple: () => this.multiple(),
    selectedItems: () => this.dropdownSelectedItems(),
    isRequired: () => this.required(),
    dropdownPanel: () => this.dropdownPanel,
    selectTrigger: () => this.selectTrigger()?.nativeElement ?? null,
    listboxId: this.listboxId,
    closeDropdown: () => this.closeDropdown(),
    selectOption: (option) => this.selectOption(option),
    handleChipEvents: (item) => this.handleChipEvents(item),
    scheduleAfterRender: (callback) =>
      afterNextRender(callback, { injector: this.injector }),
  };

  constructor() {
    const refreshVisibleCount = () =>
      updateVisibleCount(
        this.multiple(),
        this.dropdownSelectedItems(),
        this.selectTrigger()?.nativeElement ?? null,
        this.measurementContainer()?.nativeElement ?? null,
        (count) => this.visibleCount.set(count)
      );

    effect(
      () => {
        const options = this.options();
        const value = this.value();

        if (value !== undefined) {
          let selected: DropdownItem[] = [];
          if (value !== null && value !== '') {
            const valueArray = Array.isArray(value) ? value : [value];
            const matches = (item: DropdownItem) =>
              valueArray.some((val) => this.optionMatchesValue(item, val));

            const presentSelected = options.filter(matches);
            const currentSelected = untracked(() =>
              this.dropdownSelectedItems()
            );
            const preservedSelected = currentSelected.filter(
              (item: DropdownItem) =>
                !options.some((opt) => this.sameOption(opt, item)) &&
                matches(item)
            );

            selected = [...presentSelected, ...preservedSelected];
          }
          this.dropdownSelectedItems.set(selected);
        } else {
          const selected = options.filter((option) => option.selected);
          const currentSelected = untracked(() =>
            this.dropdownSelectedItems()
          );

          if (
            selected.length !== currentSelected.length ||
            !selected.every((s) =>
              currentSelected.some((cs: DropdownItem) => this.sameOption(cs, s))
            )
          ) {
            this.dropdownSelectedItems.set(
              this.multiple() ? selected : selected.slice(0, 1)
            );
          }
        }
      },
    );

    effect(() => {
      this.dropdownSelectedItems();
      this.multiple();
      this.visibleItems();
      this.disabled();
      this.required();
      untracked(() => {
        queueMicrotask(() => {
          refreshVisibleCount();
          syncChipAccessibility(
            this.selectTrigger()?.nativeElement ?? null,
            this.visibleItems(),
            this.disabled(),
            !this.disabled() &&
              !(this.required() && this.dropdownSelectedItems().length <= 1),
            (item) => this.getOptionLabel(item)
          );
        });
      });
    });

    effect(
      () => {
        if (this.disabled()) {
          this.closeDropdown();
        }
      },
    );

    effect(() => {
      this.dropdownOptions();
      this.activeOptionIndex();
      this.loading();
      if (this.showDropdown()) {
        untracked(() =>
          afterNextRender(
            () => {
              const trigger = this.selectTrigger()?.nativeElement ?? null;
              this.dropdownPanel = syncDropdownAccessibility(
                this.showDropdown(),
                trigger,
                this.dropdownOptions(),
                this.activeOptionIndex(),
                this.multiple(),
                this.instanceId,
                this.listboxId
              );
              syncDropdownWidth(trigger, this.dropdownPanel);
            },
            { injector: this.injector }
          )
        );
      }
    });

    afterNextRender(() => {
      this.resizeObserver = setupResizeObserver(
        this.selectTrigger()?.nativeElement ?? null,
        refreshVisibleCount,
        (callback) => this.destroyRef.onDestroy(callback)
      );
      refreshVisibleCount();
    });
  }

  toggleDropdown(): void {
    if (this.disabled()) {
      return;
    }
    if (this.showDropdown()) {
      this.closeDropdown();
      return;
    }
    this.showDropdown.set(true);
  }

  handleTriggerKeydown(event: KeyboardEvent): void {
    handleTriggerKeydownUtil(event, this.keyboardContext);
  }

  handleOverlayKeydown(event: KeyboardEvent): void {
    handleOverlayKeydownUtil(event, this.keyboardContext);
  }

  handleOverlayFocusIn(event: FocusEvent): void {
    handleOverlayFocusInUtil(event, this.keyboardContext);
  }

  handleSelect(selectedItems: DropdownItem[]): void {
    const options = this.options();
    const currentSelected = this.dropdownSelectedItems();
    let finalSelected = selectedItems.map(
      (item) => options.find((opt) => this.sameOption(opt, item)) ?? item
    );

    if (this.multiple()) {
      const itemsNotInOptions = currentSelected.filter(
        (item) =>
          !options.some((opt) => this.sameOption(opt, item)) &&
          !finalSelected.some((selected) => this.sameOption(selected, item))
      );
      finalSelected = [...itemsNotInOptions, ...finalSelected];
    }

    this.emitSelection(finalSelected);

    if (!this.multiple()) {
      this.closeDropdown();
    }
  }

  handleDropdownSelection(selectedItems: DropdownItem[]): void {
    if (this.multiple() && selectedItems.length === 0) {
      queueMicrotask(() => {
        if (!this.clearButtonActivated) {
          const visibleOptions = this.dropdownOptions();
          const hiddenSelectedItems = this.dropdownSelectedItems().filter(
            (item) =>
              !visibleOptions.some((option) => this.sameOption(item, option))
          );
          this.handleSelect(hiddenSelectedItems);
          this.selectTrigger()?.nativeElement.focus();
        }
        this.clearButtonActivated = false;
      });
      return;
    }
    if (this.multiple()) {
      const visibleOptions = this.dropdownOptions();
      const hiddenSelectedItems = this.dropdownSelectedItems().filter(
        (item) => !visibleOptions.some((option) => this.sameOption(item, option))
      );
      this.handleSelect([...hiddenSelectedItems, ...selectedItems]);
      this.selectTrigger()?.nativeElement.focus();
      return;
    }
    this.handleSelect(selectedItems);
  }

  handleClearButton(): void {
    this.clearButtonActivated = true;
    if (!this.disabled() && !this.required()) {
      this.emitSelection([]);
      this.selectTrigger()?.nativeElement.focus();
    }
    queueMicrotask(() => (this.clearButtonActivated = false));
  }

  selectOption(option: DropdownItem): void {
    if (option.disabled || this.disabled()) return;

    const current = this.dropdownSelectedItems();
    const isSelected = current.some((item) => this.sameOption(item, option));

    if (this.multiple()) {
      if (isSelected && this.required() && current.length === 1) return;
      this.handleSelect(
        isSelected
          ? current.filter((item) => !this.sameOption(item, option))
          : [...current, option]
      );
      return;
    }

    if (isSelected) {
      if (!this.required()) this.handleSelect([]);
      return;
    }
    this.handleSelect([option]);
  }

  closeDropdown(): void {
    this.showDropdown.set(false);
    this.activeOptionIndex.set(null);
    this.searchTerm.set('');
    this.dropdownPanel = null;
  }

  getSelectedLabel(): string {
    const selected = this.dropdownSelectedItems();
    if (selected.length === 0) {
      return '';
    }

    if (this.multiple()) {
      return selected.map((item) => this.getOptionLabel(item)).join(', ');
    }

    return this.getOptionLabel(selected[0]);
  }

  getOptionLabel(item: DropdownItem): string {
    return String(getProp(item, this.propLabel()) || item?.label || '');
  }

  onChipClick(event: MouseEvent, item: DropdownItem): void {
    handleChipClickUtil(event, item, this.keyboardContext);
  }

  onChipKeydown(event: KeyboardEvent, item: DropdownItem): void {
    handleChipKeydownUtil(event, item, this.keyboardContext);
  }

  handleChipEvents(item: DropdownItem): void {
    const currentItems = this.dropdownSelectedItems();
    if (this.disabled() || (this.required() && currentItems.length <= 1)) {
      return;
    }

    const updatedItems = currentItems.filter((i) => !this.sameOption(i, item));
    if (updatedItems.length !== currentItems.length) {
      this.emitSelection(updatedItems);
    }
  }

  handleSearch(value: string): void {
    this.searchTerm.set(value);
    this.activeOptionIndex.set(null);
    this.search.emit(value);
  }

  private emitSelection(finalSelected: DropdownItem[]): void {
    const prop = this.propValue();
    this.dropdownSelectedItems.set(finalSelected);
    this.selected.emit(finalSelected);

    const emitValue = this.returnFullObject()
      ? this.multiple()
        ? finalSelected
        : finalSelected[0] || null
      : this.multiple()
        ? finalSelected.map((item) => getProp(item, prop))
        : finalSelected.length > 0
          ? getProp(finalSelected[0], prop)
          : null;

    this.valueChange.emit(emitValue);
  }

  private sameOption(first: DropdownItem, second: DropdownItem): boolean {
    const prop = this.propValue();
    const firstVal = getProp(first, prop);
    const secondVal = getProp(second, prop);
    return firstVal === undefined && secondVal === undefined
      ? this.getOptionLabel(first) === this.getOptionLabel(second)
      : firstVal === secondVal;
  }

  private optionMatchesValue(option: DropdownItem, val: unknown): boolean {
    const prop = this.propValue();
    const valToCompare =
      val !== null && typeof val === 'object' ? getProp(val, prop) : val;
    return valToCompare !== undefined && getProp(option, prop) === valToCompare;
  }
}