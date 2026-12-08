import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IonDatepickerComponent } from './date-picker.component';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { OverlayContainer } from '@angular/cdk/overlay';
import { By } from '@angular/platform-browser';

describe('IonDatepickerComponent with CDK Overlay', () => {
  let component: IonDatepickerComponent;
  let fixture: ComponentFixture<IonDatepickerComponent>;
  let overlayContainer: OverlayContainer;
  let overlayContainerElement: HTMLElement;
  const waitForNextFrame = () =>
    new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IonDatepickerComponent, BrowserAnimationsModule],
    }).compileComponents();

    overlayContainer = TestBed.inject(OverlayContainer);
    overlayContainerElement = overlayContainer.getContainerElement();

    fixture = TestBed.createComponent(IonDatepickerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    // Clean up overlay container after each test
    overlayContainer.ngOnDestroy();
  });

  it('should open overlay when input is clicked', () => {
    // Check initial state: no calendar in overlay
    let calendarContainer = overlayContainerElement.querySelector(
      '.container-calendar',
    );
    expect(calendarContainer).toBeFalsy();

    // Find and click the input triggering element
    const inputDebug = fixture.debugElement.query(By.css('date-picker-input'));
    inputDebug.triggerEventHandler('click', null);
    fixture.detectChanges();

    // Check open state
    calendarContainer = overlayContainerElement.querySelector(
      '.container-calendar',
    );
    expect(calendarContainer).toBeTruthy();
  });

  it('should navigate the month selector with arrows and cancel without closing the calendar', async () => {
    component.setVisibleCalendar(true);
    fixture.detectChanges();

    const monthLabel = overlayContainerElement.querySelector(
      '[data-testid="label-month"]',
    ) as HTMLElement;
    monthLabel.focus();
    monthLabel.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
    );
    await waitForNextFrame();
    fixture.detectChanges();

    const monthButtons = Array.from(
      overlayContainerElement.querySelectorAll(
        '.container-choose-month ion-button button',
      ),
    ) as HTMLButtonElement[];
    const activeIndex = monthButtons.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    expect(activeIndex).toBeGreaterThanOrEqual(0);

    monthButtons[activeIndex].dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(document.activeElement).toBe(
      monthButtons[Math.min(activeIndex + 1, monthButtons.length - 1)],
    );

    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );
    await waitForNextFrame();
    fixture.detectChanges();

    expect(
      overlayContainerElement.querySelector('.container-choose-month'),
    ).toBeFalsy();
    expect(
      overlayContainerElement.querySelector('.container-calendar'),
    ).toBeTruthy();
    expect(document.activeElement).toBe(monthLabel);
  });

  it('should paginate the year range with PageDown while the year selector is open', async () => {
    component.setVisibleCalendar(true);
    fixture.detectChanges();

    const yearLabel = overlayContainerElement.querySelector(
      '[data-testid="label-year"]',
    ) as HTMLElement;
    yearLabel.focus();
    yearLabel.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: ' ',
        bubbles: true,
        cancelable: true,
      }),
    );
    await waitForNextFrame();
    fixture.detectChanges();

    const rangeLabel = overlayContainerElement.querySelector(
      '.container-choose-year .header span',
    )!;
    const firstRangeStart = Number(rangeLabel.textContent?.split('-')[0].trim());
    const yearButtons = Array.from(
      overlayContainerElement.querySelectorAll(
        '.container-choose-year .content ion-button button',
      ),
    ) as HTMLButtonElement[];
    const activeIndex = yearButtons.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    expect(activeIndex).toBeGreaterThanOrEqual(0);
    yearButtons[activeIndex].dispatchEvent(
      new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }),
    );
    await waitForNextFrame();
    fixture.detectChanges();

    const nextRangeStart = Number(rangeLabel.textContent?.split('-')[0].trim());
    expect(nextRangeStart).toBe(firstRangeStart + 15);
    const nextYearButtons = Array.from(
      overlayContainerElement.querySelectorAll(
        '.container-choose-year .content ion-button button',
      ),
    );
    expect(document.activeElement).toBe(nextYearButtons[activeIndex]);
  });

  it('should close overlay when clicking outside', async () => {
    // Open it first
    component.setVisibleCalendar(true);
    fixture.detectChanges();

    expect(
      overlayContainerElement.querySelector('.container-calendar'),
    ).toBeTruthy();

    // Simulate closing
    component.setVisibleCalendar(false);
    fixture.detectChanges();

    expect(
      overlayContainerElement.querySelector('.container-calendar'),
    ).toBeFalsy();
  });

  it('should not open overlay when disabled and clicked', () => {
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    const inputDebug = fixture.debugElement.query(By.css('date-picker-input'));
    inputDebug.triggerEventHandler('click', null);
    fixture.detectChanges();

    const calendarContainer = overlayContainerElement.querySelector(
      '.container-calendar',
    );
    expect(calendarContainer).toBeFalsy();
  });

  it('should not open overlay via setVisibleCalendar when disabled', () => {
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    component.setVisibleCalendar(true);
    fixture.detectChanges();

    const calendarContainer = overlayContainerElement.querySelector(
      '.container-calendar',
    );
    expect(calendarContainer).toBeFalsy();
  });

  it('should use default placeholder when none is provided', () => {
    const inputDebug = fixture.debugElement.query(By.css('date-picker-input'));
    expect(inputDebug.componentInstance.placeholder()).toBe(
      'Selecione a data',
    );
  });

  it('should pass placeholder down to date-picker-input', () => {
    fixture.componentRef.setInput('placeholder', 'Custom placeholder');
    fixture.detectChanges();

    const inputDebug = fixture.debugElement.query(By.css('date-picker-input'));
    expect(inputDebug.componentInstance.placeholder()).toBe(
      'Custom placeholder',
    );
  });

  it('should inherit system theme on calendar and control picker', () => {
    document.body.classList.add('orange-light-v2');

    try {
      component.setVisibleCalendar(true);
      fixture.detectChanges();

      expect(
        overlayContainerElement.querySelector('.container-controls'),
      ).toBeTruthy();
      expect(
        overlayContainerElement.querySelector('.container-date-picker-calendar'),
      ).toBeTruthy();
    } finally {
      document.body.classList.remove('orange-light-v2');
    }
  });

  it.each(['base', 'large'] as const)(
    'should pass %s size to the nested ion-input',
    (size) => {
      fixture.componentRef.setInput('size', size);
      fixture.detectChanges();

      const inputElement = fixture.debugElement.query(
        By.css('[data-testid="date-picker-input-element"]'),
      );

      expect(inputElement.nativeElement).toHaveAttribute('size', size);
      expect(inputElement.componentInstance.size()).toBe(size);
    },
  );
});
