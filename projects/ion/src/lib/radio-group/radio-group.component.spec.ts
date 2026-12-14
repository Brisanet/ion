import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { RadioOptions } from '../core/types/radio-group';
import { SafeAny } from '../utils/safe-any';
import { IonRadioGroupComponent } from './radio-group.component';

const radioGroupName = 'group';
const options: RadioOptions[] = [
  { label: 'Option 1', value: 1 },
  { label: 'Option 2', value: 2 },
  { label: 'Option 3', value: '3' },
];

@Component({
  standalone: true,
  imports: [IonRadioGroupComponent],
  template: `
    <button type="button">Before</button>
    <ion-radio-group
      [name]="name"
      [label]="label"
      [options]="options"
      [(value)]="value"
      [disabled]="disabled"
      (valueChange)="valueChange($event)"
    ></ion-radio-group>
    <button type="button">After</button>
  `,
})
class RadioGroupTestComponent {
  name = radioGroupName;
  label = 'Choose an option';
  options = options;
  value: SafeAny = '';
  disabled = false;
  valueChange = jest.fn();
}

describe('IonRadioGroup', () => {
  it('renders a labeled radio group', async () => {
    await render(RadioGroupTestComponent, {
      imports: [CommonModule, IonRadioGroupComponent],
    });

    expect(
      screen.getByRole('radiogroup', { name: 'Choose an option' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Choose an option')).toBeVisible();
  });

  it('renders each option with the group name and its own value', async () => {
    await render(RadioGroupTestComponent, {
      imports: [CommonModule, IonRadioGroupComponent],
    });

    for (const [index, option] of options.entries()) {
      const radio = screen.getByRole('radio', { name: option.label });

      expect(radio).toHaveAttribute('id', `${radioGroupName}-radio-${index}`);
      expect(radio).toHaveAttribute('name', radioGroupName);
      expect(radio).toHaveAttribute('value', option.value.toString());
    }
  });

  it('keeps only the selected option checked', async () => {
    const { fixture } = await render(RadioGroupTestComponent, {
      imports: [CommonModule, IonRadioGroupComponent],
    });
    const first = screen.getByRole('radio', { name: 'Option 1' });
    const second = screen.getByRole('radio', { name: 'Option 2' });

    fireEvent.click(first);
    fireEvent.click(second);

    expect(fixture.componentInstance.value).toBe(options[1].value);
    expect(fixture.componentInstance.valueChange).toHaveBeenLastCalledWith(
      options[1].value,
    );
    expect(first).not.toBeChecked();
    expect(second).toBeChecked();
  });

  it('uses one tab stop and moves focus and selection with arrows', async () => {
    const navigationOptions: RadioOptions[] = [
      { label: 'First', value: 'first' },
      { label: 'Disabled', value: 'disabled', disabled: true },
      { label: 'Last', value: 'last' },
    ];
    await render(RadioGroupTestComponent, {
      componentProperties: { options: navigationOptions },
      imports: [CommonModule, IonRadioGroupComponent],
    });

    const first = screen.getByRole('radio', { name: 'First' });
    const disabled = screen.getByRole('radio', { name: 'Disabled' });
    const last = screen.getByRole('radio', { name: 'Last' });

    expect(first).toHaveAttribute('tabindex', '0');
    expect(disabled).toHaveAttribute('tabindex', '-1');
    expect(last).toHaveAttribute('tabindex', '-1');

    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });

    expect(last).toBeChecked();
    expect(last).toHaveFocus();
    expect(last).toHaveAttribute('tabindex', '0');

    fireEvent.keyDown(last, { key: 'ArrowDown' });

    expect(first).toBeChecked();
    expect(first).toHaveFocus();
  });

  it('enters and leaves the group with a single Tab stop', async () => {
    await render(RadioGroupTestComponent, {
      imports: [CommonModule, IonRadioGroupComponent],
    });
    const user = userEvent.setup();
    const before = screen.getByRole('button', { name: 'Before' });
    const first = screen.getByRole('radio', { name: 'Option 1' });
    const after = screen.getByRole('button', { name: 'After' });

    await user.tab();
    expect(before).toHaveFocus();

    await user.tab();
    expect(first).toHaveFocus();

    await user.tab();
    expect(after).toHaveFocus();
  });

  it('removes all options from the tab order when the group is disabled', async () => {
    await render(RadioGroupTestComponent, {
      componentProperties: { disabled: true },
      imports: [CommonModule, IonRadioGroupComponent],
    });

    for (const radio of screen.getAllByRole('radio')) {
      expect(radio).toBeDisabled();
      expect(radio).toHaveAttribute('tabindex', '-1');
    }
  });
});
