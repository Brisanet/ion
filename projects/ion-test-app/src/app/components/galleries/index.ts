import { Type } from '@angular/core';
import { BnFormGalleryComponent } from './bn-form-gallery/bn-form-gallery-component';
import { ColorGalleryComponent } from './color-gallery/color-gallery-component';
import { IconGalleryComponent } from './icon-gallery/icon-gallery.component';
import { ScrollAreaGalleryComponent } from './scroll-area-gallery/scroll-area-gallery.component';
import { SelectGalleryComponent } from './select-gallery/select-gallery.component';
import { SmartTableGalleryComponent } from './tables-galleries/smart-table-gallery/smart-table-gallery-component';
import { TableGalleryComponent } from './tables-galleries/table-gallery/table-gallery-component';
import { TextInputGalleryComponent } from './text-galleries/text-input-gallery/text-input-gallery-component';
import { TextInputRangeGalleryComponent } from './text-galleries/text-input-range-gallery/text-input-range-gallery-component';
import { TypographyGalleryComponent } from './typography-gallery/typography-gallery';
import { ButtonsGalleryComponent} from './buttons-gallery/buttons-gallery.component';

export type GalleryEntry = {
  key: string;
  label: string;
  component: Type<unknown>;
};

// All galleries in ion-test-app must be imported here, ordered by key alphabetically
export const GALLERIES: readonly GalleryEntry[] = [
  {key: 'buttons', label:'Buttons', component: ButtonsGalleryComponent },
  { key: 'bn-form', label: 'Formulario', component: BnFormGalleryComponent },
  { key: 'colors', label: 'Cores', component: ColorGalleryComponent },
  { key: 'icons', label: 'Ícones', component: IconGalleryComponent },
  { key: 'scroll-area', label: 'Scroll Area', component: ScrollAreaGalleryComponent },
  { key: 'select', label: 'Select', component: SelectGalleryComponent },
  { key: 'smart-table', label: 'Smart Table', component: SmartTableGalleryComponent },
  { key: 'table', label: 'Table', component: TableGalleryComponent },
  { key: 'text-input', label: 'Input', component: TextInputGalleryComponent },
  { key: 'text-input-range', label: 'Input Range', component: TextInputRangeGalleryComponent },
  { key: 'typography', label: 'Tipografia', component: TypographyGalleryComponent },       
];