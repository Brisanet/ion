
import { Component, computed, input, output } from '@angular/core';
import { IonIconComponent } from '../icon/icon.component';
import { TagSize, TagStatus } from '../core/types';
import { IconType } from '../core/types/icon';
import { validateHexColor } from '../utils';

@Component({
  selector: 'ion-tag',
  standalone: true,
  imports: [IonIconComponent],
  templateUrl: './ion-tag.component.html',
  styleUrls: ['./ion-tag.component.scss'],
})
export class IonTagComponent {
  outline = input<boolean>(true);
  label = input.required<string>();
  status = input<TagStatus>();
  size = input<TagSize>();
  color = input<string>();
  backgroundColor = input<string>();
  icon = input<IconType>();
  closable = input<boolean>(false);

  ionOnClose = output<void>();

  tagType = computed(() => {
    return `ion-tag ${this.outline() ? 'outline' : ''} ${
      this.status() ? this.status() : ''
    } ${this.size() ? `size-${this.size()}` : ''}`;
  });

  tagStyle = computed(() => {
    if (this.status()) {
      return '';
    }

    const color = this.color();
    return color && validateHexColor(color) ? color : '';
  });

  closeTag(): void {
    this.ionOnClose.emit();
  }

  tagBackgroundColor = computed(() => {
    if (this.status()) {
      return '';
    }

    const bgColor = this.backgroundColor();
    if (bgColor && validateHexColor(bgColor)) {
      return bgColor;
    }

    const styleColor = this.tagStyle();
    return styleColor ? styleColor + '1A' : '';
  });
}
