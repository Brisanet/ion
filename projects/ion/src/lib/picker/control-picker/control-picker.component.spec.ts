import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IonControlPickerComponent } from './control-picker.component';
import {
  buildYearRange,
  canGoToNextMonth,
  canGoToPreviousMonth,
  canGoToPreviousYear,
} from './utils/control-picker-dates.utils';

describe('control-picker utils', () => {
  it('should paginate years in blocks of 15 starting at year 1 and clamping at 9999', () => {
    expect(buildYearRange(2026)).toEqual(
      Array.from({ length: 15 }, (_, i) => 2026 + i),
    );
    expect(buildYearRange(1)[0]).toBe(1);
    expect(buildYearRange(9999).at(-1)).toBe(9999);
    expect(buildYearRange(9999).length).toBeLessThan(15);
  });

  it('should block navigation at year boundaries', () => {
    expect(canGoToPreviousYear('1')).toBe(false);
    expect(canGoToPreviousMonth('1', 'janeiro')).toBe(false);
    expect(canGoToNextMonth('9999', 'dezembro')).toBe(false);
    expect(canGoToNextMonth('9999', 'novembro')).toBe(true);
  });
});

describe('IonControlPickerComponent', () => {
  let component: IonControlPickerComponent;
  let fixture: ComponentFixture<IonControlPickerComponent>;

  const clickByTestId = (testId: string): void => {
    const target = fixture.nativeElement.querySelector(
      `[data-testid="${testId}"]`,
    ) as HTMLElement;
    (target.querySelector('button') ?? target).click();
    fixture.detectChanges();
  };

  const isVisible = (testId: string): boolean =>
    Boolean(fixture.nativeElement.querySelector(`[data-testid="${testId}"]`));
  const waitForNextFrame = () =>
    new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IonControlPickerComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IonControlPickerComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('month', 'março');
    fixture.componentRef.setInput('year', '2026');
    fixture.detectChanges();
  });

  it('should emit navigation events when header buttons are clicked', () => {
    const controlSpy = jest.fn();
    component.controlPickerEvent.subscribe(controlSpy);

    clickByTestId('btn-previous-month');
    expect(controlSpy).toHaveBeenLastCalledWith({
      event: { type: 'previousMonth' },
    });

    clickByTestId('btn-next-year');
    expect(controlSpy).toHaveBeenLastCalledWith({
      event: { type: 'nextYear' },
    });
  });

  it('should open only one selector at a time and close when a month is chosen', () => {
    const controlSpy = jest.fn();
    component.controlPickerEvent.subscribe(controlSpy);

    clickByTestId('label-month');
    expect(isVisible('btn-month-0')).toBe(true);

    clickByTestId('label-year');
    expect(isVisible('btn-month-0')).toBe(false);
    expect(isVisible('btn-year-2026')).toBe(true);

    clickByTestId('label-month');
    clickByTestId('btn-month-5');
    expect(controlSpy).toHaveBeenLastCalledWith({
      event: { type: 'changeMonth', value: '5' },
    });
    expect(component.isSelectingMonthOrYear()).toBe(false);
  });

  it('should display the current year page, paginate ranges and emit changeYear', () => {
    const controlSpy = jest.fn();
    component.controlPickerEvent.subscribe(controlSpy);

    clickByTestId('label-year');
    expect(
      fixture.nativeElement
        .querySelector('.container-choose-year .header span')
        ?.textContent?.trim(),
    ).toBe('2026 - 2040');

    clickByTestId('btn-show-next-years');
    expect(isVisible('btn-year-2041')).toBe(true);

    clickByTestId('btn-year-2041');
    expect(controlSpy).toHaveBeenLastCalledWith({
      event: { type: 'changeYear', value: '2041' },
    });
    expect(isVisible('btn-year-2041')).toBe(false);
  });

  it('should close the active selector when closeActiveSelector is called', () => {
    clickByTestId('label-year');
    expect(component.isSelectingMonthOrYear()).toBe(true);

    component.closeActiveSelector();
    fixture.detectChanges();

    expect(component.isSelectingMonthOrYear()).toBe(false);
  });

  it('should trap Tab and return focus to the month label on Escape', async () => {
    clickByTestId('label-month');
    await waitForNextFrame();
    fixture.detectChanges();

    const panel = fixture.nativeElement.querySelector(
      '#month-options[role="application"]',
    ) as HTMLElement;
    const monthButtons = Array.from(
      panel.querySelectorAll('ion-button button'),
    ) as HTMLButtonElement[];
    const activeButton = document.activeElement as HTMLButtonElement;
    expect(monthButtons).toContain(activeButton);

    const tabEvent = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true,
    });
    activeButton.dispatchEvent(tabEvent);
    expect(tabEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(activeButton);

    const escapeEvent = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    activeButton.dispatchEvent(escapeEvent);
    await waitForNextFrame();
    fixture.detectChanges();

    expect(component.isSelectingMonthOrYear()).toBe(false);
    expect(document.activeElement).toBe(
      fixture.nativeElement.querySelector('[data-testid="label-month"]'),
    );
  });

  it('should use roving focus for the year grid and keep the panel accessible', async () => {
    clickByTestId('label-year');
    await waitForNextFrame();
    fixture.detectChanges();

    const panel = fixture.nativeElement.querySelector(
      '#year-options[role="application"][aria-label="Seletor de ano"]',
    ) as HTMLElement;
    const yearButtons = Array.from(
      panel.querySelectorAll('.content ion-button button'),
    ) as HTMLButtonElement[];
    expect(yearButtons).toContain(document.activeElement);
    expect(yearButtons.filter((button) => button.tabIndex === 0)).toHaveLength(
      1,
    );

    yearButtons[0].dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(document.activeElement).toBe(yearButtons[1]);
    expect(yearButtons[0].tabIndex).toBe(-1);
    expect(yearButtons[1].tabIndex).toBe(0);

    yearButtons[1].dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(document.activeElement).toBe(yearButtons[4]);
  });
});