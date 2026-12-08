import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Calendar, Day } from '../../core';
import { IonDatePickerCalendarComponent } from './date-picker-calendar.component';
import {
  applyCalendarNavigation,
  buildCalendarWeeks,
  getMonthDaysGrid,
  getNextSelection,
} from './utils';

const iso = (day: Day): string => day.format('YYYY-MM-DD');

describe('date-picker-calendar utils', () => {
  it('should build 7-day weeks from the month grid', () => {
    const days = getMonthDaysGrid(new Calendar(2026, 3, 'pt-BR'));
    const weeks = buildCalendarWeeks(days);

    expect(days.length % 7).toBe(0);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks.flat().map((cell) => cell.index)).toEqual(
      days.map((_, i) => i),
    );
  });

  it('should start range on first click and complete range on second click', () => {
    const start = new Day(new Date(2026, 2, 10));
    const end = new Day(new Date(2026, 2, 20));

    const first = getNextSelection([], start, true);
    expect(first.rangeStarted).toBe(true);

    const second = getNextSelection(first.selection, end, true);
    expect(second.rangeStarted).toBe(false);
    expect(second.selection.map(iso)).toEqual(['2026-03-10', '2026-03-20']);
  });

  it('should navigate by month and year preserving the current month when changing year', () => {
    const calendar = new Calendar(2026, 3, 'pt-BR');
    applyCalendarNavigation(calendar, 'nextYear');
    expect([calendar.year, calendar.month.number]).toEqual([2027, 3]);

    applyCalendarNavigation(calendar, 'previousMonth');
    expect([calendar.year, calendar.month.number]).toEqual([2027, 2]);

    expect(() => applyCalendarNavigation(null, 'nextMonth')).not.toThrow();
  });
});

describe('IonDatePickerCalendarComponent', () => {
  let component: IonDatePickerCalendarComponent;
  let fixture: ComponentFixture<IonDatePickerCalendarComponent>;

  const getDayButton = (id: string): HTMLButtonElement =>
    fixture.nativeElement.querySelector(
      `button[data-testid="${id}"]`,
    ) as HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IonDatePickerCalendarComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IonDatePickerCalendarComponent);
    component = fixture.componentInstance;
  });

  it('should emit selected date on click and ignore disabled days', () => {
    fixture.componentRef.setInput('currentDate', ['2026-03-10']);
    fixture.componentRef.setInput(
      'disabledDate',
      (date: Date) => date.getDate() === 12,
    );
    fixture.detectChanges();

    const eventsSpy = jest.fn();
    component.events.subscribe(eventsSpy);

    getDayButton('2026-03-12').click();
    expect(eventsSpy).not.toHaveBeenCalled();

    getDayButton('2026-03-15').click();
    fixture.detectChanges();

    const emittedDays = eventsSpy.mock.calls[0][0] as Day[];
    expect(emittedDays.map(iso)).toEqual(['2026-03-15']);
    expect(getDayButton('2026-03-15').classList).toContain('selected');
  });

  it('should start range on first click and emit complete range on second click', () => {
    fixture.componentRef.setInput('currentDate', ['2026-03-10', '2026-03-12']);
    fixture.componentRef.setInput('rangePicker', true);
    fixture.detectChanges();

    const eventsSpy = jest.fn();
    component.events.subscribe(eventsSpy);

    getDayButton('2026-03-20').click();
    expect(eventsSpy).not.toHaveBeenCalled();

    getDayButton('2026-03-05').click();
    const emittedDays = eventsSpy.mock.calls[0][0] as Day[];
    expect(emittedDays.map(iso)).toEqual(['2026-03-05', '2026-03-20']);
  });

  it('should navigate month via calendarControlAction and emit updated calendar label', () => {
    fixture.componentRef.setInput('currentDate', ['2026-03-10']);
    fixture.detectChanges();

    const labelSpy = jest.fn();
    component.updateLabelCalendar.subscribe(labelSpy);

    fixture.componentRef.setInput('calendarControlAction', {
      action: 'nextMonth',
    });
    fixture.detectChanges();

    expect(getDayButton('2026-04-10')).toBeTruthy();
    expect(labelSpy).toHaveBeenCalledWith({
      month: 'abril',
      year: '2026',
    });
  });

  it('should page by month and year while keeping the focused day', () => {
    fixture.componentRef.setInput('currentDate', ['2026-03-10']);
    fixture.detectChanges();

    const pageDown = new KeyboardEvent('keydown', {
      key: 'PageDown',
      bubbles: true,
      cancelable: true,
    });
    getDayButton('2026-03-10').dispatchEvent(pageDown);
    fixture.detectChanges();

    expect(pageDown.defaultPrevented).toBe(true);
    expect([component.calendar()?.year, component.calendar()?.month.number]).toEqual([
      2026,
      4,
    ]);
    expect(document.activeElement).toBe(getDayButton('2026-04-10'));

    const shiftPageUp = new KeyboardEvent('keydown', {
      key: 'PageUp',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    getDayButton('2026-04-10').dispatchEvent(shiftPageUp);
    fixture.detectChanges();

    expect([component.calendar()?.year, component.calendar()?.month.number]).toEqual([
      2025,
      4,
    ]);
    expect(document.activeElement).toBe(getDayButton('2025-04-10'));
  });

  it('should exit to the control picker on Shift+Tab and ArrowUp from the first row', () => {
    fixture.componentRef.setInput('currentDate', ['2026-03-10']);
    fixture.detectChanges();
    const focusControlSpy = jest.fn();
    component.focusControl.subscribe(focusControlSpy);

    const shiftTab = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    getDayButton('2026-03-10').dispatchEvent(shiftTab);
    expect(shiftTab.defaultPrevented).toBe(true);
    expect(focusControlSpy).toHaveBeenCalledTimes(1);

    focusControlSpy.mockClear();
    const arrowUp = new KeyboardEvent('keydown', {
      key: 'ArrowUp',
      bubbles: true,
      cancelable: true,
    });
    getDayButton('2026-03-01').dispatchEvent(arrowUp);

    expect(arrowUp.defaultPrevented).toBe(true);
    expect(focusControlSpy).toHaveBeenCalledTimes(1);
  });
});