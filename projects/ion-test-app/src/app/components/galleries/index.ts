import { Type } from '@angular/core';
import { ColorGalleryComponent } from './color-gallery/color-gallery-component';
import { IconGalleryComponent } from './icon-gallery/icon-gallery.component';
import { TypographyGalleryComponent } from './typography-gallery/typography-gallery';
import { SelectGalleryComponent } from './select-gallery/select-gallery.component';
import { BnFormGalleryComponent } from './bn-form-gallery/bn-form-gallery-component';
import { SmartTableGalleryComponent } from './tables-galleries/smart-table-gallery/smart-table-gallery-component';
import { TableGalleryComponent } from './tables-galleries/table-gallery/table-gallery-component';
import { TextInputGalleryComponent } from './text-galleries/text-input-gallery/text-input-gallery-component';
import { TextInputRangeGalleryComponent } from './text-galleries/text-input-range-gallery/text-input-range-gallery-component';
import { CheckboxGalleryComponent } from './checkbox-gallery/checkbox-gallery.component';
import { RadioGalleryComponent } from './radio-gallery/radio-gallery.component';

export type GalleryEntry = {
  key: string;
  label: string;
  component: Type<unknown>;
};

// All galleries in ion-test-app must be imported here, ordered by key alphabetically
export const GALLERIES: readonly GalleryEntry[] = [
  { key: 'checkbox', label: 'Checkbox', component: CheckboxGalleryComponent },
  { key: 'colors', label: 'Cores', component: ColorGalleryComponent },
  { key: 'icons', label: 'Ícones', component: IconGalleryComponent },
  { key: 'radio', label: 'Radio', component: RadioGalleryComponent },
  { key: 'select', label: 'Select', component: SelectGalleryComponent },
  { key: 'typography', label: 'Tipografia', component: TypographyGalleryComponent },
  { key: 'bn-form', label: 'Formulario', component: BnFormGalleryComponent },
  { key: 'smart-table', label: 'Smart Table', component: SmartTableGalleryComponent },
  { key: 'table', label: 'Table', component: TableGalleryComponent },
  { key: 'text-input', label: 'Input', component: TextInputGalleryComponent },
  { key: 'text-input-range', label: 'Input Range', component: TextInputRangeGalleryComponent }
];
