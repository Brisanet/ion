import { fireEvent, render, screen } from '@testing-library/angular';
import { IonRadioComponent } from './radio.component';
import { SafeAny } from '../utils/safe-any';
import userEvent from '@testing-library/user-event';

const sut = async (customProps: SafeAny = {}): Promise<HTMLElement> => {
  await render(IonRadioComponent, {
    componentInputs: customProps,
  });
  return screen.getByRole('radio');
};

describe('IonRadioComponent', () => {
  it('should create an input', async () => {
    expect(await sut()).toBeInTheDocument();
  });

  it('should create input with label', async () => {
    const labelText = 'Teste';
    await sut({ label: labelText });
    expect(screen.getAllByText(labelText)).toHaveLength(1);
  });

  it('should select the radio when its label is clicked', async () => {
    await sut({ label: 'Option' });

    fireEvent.click(screen.getByText('Option'));

    expect(screen.getByRole('radio')).toBeChecked();
  });

  it('should preserve the native form and input identification', async () => {
    await sut({ label: 'Option', value: 'option-value' });
    const radio = screen.getByRole('radio');
    const form = radio.parentElement;

    expect(form).toHaveClass('ion-input-radio');
    expect(form?.children).toHaveLength(2);
    expect(form?.children[1]).toHaveTextContent('Option');
    expect(radio).toHaveAttribute('id', 'Option');
    expect(radio).toHaveAttribute('name', 'Option');
    expect(radio).toHaveAttribute('value', 'option-value');
  });

  describe('Checked/Unchecked', () => {
    it('should create input unchecked by default', async () => {
      expect(await sut()).not.toBeChecked();
    });

    it('should create input checked', async () => {
      const element = await sut({
        checked: true,
      });
      expect(element).toBeChecked();
    });

    it('should be marked when clicked', async () => {
      await sut();
      const element = screen.getByRole('radio');
      fireEvent.click(element);
      expect(element).toBeChecked();
      expect(element).toHaveClass('radio-checked');
    });

    it('should emit checkedChange when clicked', async () => {
      const checkedChange = jest.fn();
      await render(
        '<ion-radio [checked]="checked" (checkedChange)="handleChange($event)"></ion-radio>',
        {
          imports: [IonRadioComponent],
          componentProperties: {
            checked: false,
            handleChange: checkedChange,
          },
        },
      );
      const element = screen.getByRole('radio');
      fireEvent.click(element);
      expect(checkedChange).toHaveBeenCalledWith(true);
    });
  });

  describe('Enabled/Disabled', () => {
    it('should create input enabled by default', async () => {
      expect(await sut()).toBeEnabled();
    });

    it('should create input disabled', async () => {
      const element = await sut({
        disabled: true,
      });
      expect(element).toBeDisabled();
    });

    it('should not change state when disabled and clicked', async () => {
      const element = await sut({
        disabled: true,
        checked: false,
      });
      await userEvent.click(element);
      expect(element).not.toBeChecked();
    });
  });
});
