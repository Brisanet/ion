import { Component } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';

import { CheckboxGroupOption } from '../core/types/checkbox-group';
import { IonCheckboxGroupComponent } from './checkbox-group.component';

const options: CheckboxGroupOption[] = [
  { label: 'Email', value: 'email' },
  { label: 'SMS', value: 'sms' },
];

@Component({
  standalone: true,
  imports: [IonCheckboxGroupComponent],
  template: `
    <ion-checkbox-group
      id="notifications"
      label="Notification channels"
      [options]="options"
      [(value)]="selected"
      [disabled]="disabled"
    ></ion-checkbox-group>
  `,
})
class CheckboxGroupTestHost {
  options = options;
  selected: string[] = [];
  disabled = false;
}

describe('IonCheckboxGroupComponent', () => {
  it('renders a labeled group of checkbox options', async () => {
    await render(CheckboxGroupTestHost);

    expect(
      screen.getByRole('group', { name: 'Notification channels' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('checkbox')).toHaveLength(options.length);
    expect(screen.getByRole('checkbox', { name: 'Email' })).toHaveAttribute(
      'id',
      'notifications-checkbox-0',
    );
  });

  it('updates the selected values when options are toggled', async () => {
    const { fixture } = await render(CheckboxGroupTestHost);
    const email = screen.getByRole('checkbox', { name: 'Email' });
    const sms = screen.getByRole('checkbox', { name: 'SMS' });

    fireEvent.click(email);
    fireEvent.click(sms);

    expect(fixture.componentInstance.selected).toEqual(['email', 'sms']);

    fireEvent.click(email);

    expect(fixture.componentInstance.selected).toEqual(['sms']);
  });

  it('does not change the selection when the group is disabled', async () => {
    const { fixture } = await render(CheckboxGroupTestHost, {
      componentProperties: { disabled: true },
    });
    const email = screen.getByRole('checkbox', { name: 'Email' });

    expect(email).toBeDisabled();
    fireEvent.click(email);

    expect(fixture.componentInstance.selected).toEqual([]);
  });
});
