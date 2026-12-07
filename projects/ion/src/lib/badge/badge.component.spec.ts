import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IonBadgeComponent } from './badge.component';
import { BadgeType, BadgeVariant } from '../core/types';

describe('BadgeComponent', () => {
  let component: IonBadgeComponent;
  let fixture: ComponentFixture<IonBadgeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IonBadgeComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IonBadgeComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render badge with label', () => {
    const label = 'Projeto';
    fixture.componentRef.setInput('label', label);
    fixture.componentRef.setInput('type', 'primary');
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.ion-badge span');
    expect(badge.textContent).toBe(label);
  });

  it('should expose an accessible label in the legacy mode', () => {
    fixture.componentRef.setInput('type', 'primary');
    fixture.componentRef.setInput('label', 'Concluído');
    fixture.componentRef.setInput('aria-label', 'Status concluído');
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.ion-badge');
    expect(badge).toHaveAttribute('role', 'img');
    expect(badge).toHaveAttribute('aria-label', 'Status concluído');
  });

  it.each([10, 99, 6, 0])(
    'should render badge with value %i',
    (value: number) => {
      fixture.componentRef.setInput('value', value);
      fixture.componentRef.setInput('type', 'primary');
      fixture.detectChanges();

      const badge = fixture.nativeElement.querySelector('.ion-badge span');
      expect(badge.textContent).toBe(value.toString());
    },
  );

  it('should render badge with value when has label and value', () => {
    const value = 10;
    const label = 'label and value';
    fixture.componentRef.setInput('value', value);
    fixture.componentRef.setInput('label', label);
    fixture.componentRef.setInput('type', 'primary');
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.ion-badge span');
    expect(badge.textContent).toBe(value.toString());
    expect(badge.textContent).not.toBe(label);
  });

  it.each([100, 101, 1000])(
    'should render 99+ when value is %i (bigger than 99)',
    (value: number) => {
      fixture.componentRef.setInput('value', value);
      fixture.componentRef.setInput('type', 'primary');
      fixture.detectChanges();

      const badge = fixture.nativeElement.querySelector('.ion-badge span');
      expect(badge.textContent).toBe('99+');
    },
  );

  const badgeTypes: BadgeType[] = [
    'primary',
    'secondary',
    'neutral',
    'positive',
    'negative',
    'warning',
  ];

  badgeTypes.forEach((type: BadgeType) => {
    it(`should render badge with correct class for type ${type}`, () => {
      fixture.componentRef.setInput('type', type);
      fixture.componentRef.setInput('label', type);
      fixture.detectChanges();

      const badge = fixture.nativeElement.querySelector('.ion-badge span');
      expect(badge.classList.contains(`badge-${type}`)).toBe(true);
      expect(badge.textContent).toBe(type);
    });
  });

  const badgeVariants: BadgeVariant[] = ['label', 'count', 'dot'];

  badgeTypes.forEach((type) => {
    badgeVariants.forEach((variant) => {
      it(`should render ${variant} variant with ${type} type`, () => {
        fixture.componentRef.setInput('type', type);
        fixture.componentRef.setInput('variant', variant);
        fixture.componentRef.setInput('label', 'Status');
        fixture.componentRef.setInput('value', 3);
        fixture.detectChanges();

        const badge = fixture.nativeElement.querySelector(
          '.ion-badge .badge-v2',
        );
        expect(badge).toHaveClass(`badge-v2-${variant}`);
        expect(badge).toHaveClass(`badge-v2-type-${type}`);
        expect(badge.textContent.trim()).toBe(
          variant === 'label' ? 'Status' : variant === 'count' ? '3' : '',
        );
      });
    });
  });

  it('should provide an accessible label for the dot variant', () => {
    fixture.componentRef.setInput('type', 'positive');
    fixture.componentRef.setInput('variant', 'dot');
    fixture.componentRef.setInput('aria-label', 'Status: online');
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.ion-badge');
    expect(badge).toHaveAttribute('role', 'img');
    expect(badge).toHaveAttribute('aria-label', 'Status: online');
    expect(badge.querySelector('.badge-v2-dot')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('should provide a default accessible label for the dot variant', () => {
    fixture.componentRef.setInput('type', 'positive');
    fixture.componentRef.setInput('variant', 'dot');
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.ion-badge');
    expect(badge).toHaveAttribute('role', 'img');
    expect(badge).toHaveAttribute('aria-label', 'Novidade');
  });

  it('should announce the actual count when the visual value is capped', () => {
    fixture.componentRef.setInput('type', 'primary');
    fixture.componentRef.setInput('variant', 'count');
    fixture.componentRef.setInput('value', 100);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.ion-badge');
    const countBadge = fixture.nativeElement.querySelector(
      '.ion-badge .badge-v2-count',
    );
    expect(badge.textContent.trim()).toBe('99+');
    expect(badge).toHaveAttribute('aria-label', '100 notificações');
    expect(countBadge).toHaveClass('badge-v2-count-pill');
  });

  it.each([
    [9, '9'],
    [10, '10'],
    [99, '99'],
    [100, '99+'],
  ])('should show up to two count digits for value %i', (value, expected) => {
    fixture.componentRef.setInput('type', 'primary');
    fixture.componentRef.setInput('variant', 'count');
    fixture.componentRef.setInput('value', value);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.badge-v2-count');
    expect(badge.textContent.trim()).toBe(expected);
    expect(badge.classList.contains('badge-v2-count-pill')).toBe(
      expected.length > 1,
    );
  });

  it('should not use a label as the count when value is missing', () => {
    fixture.componentRef.setInput('type', 'primary');
    fixture.componentRef.setInput('variant', 'count');
    fixture.componentRef.setInput('label', 'Not a count');
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('.ion-badge .badge-v2');
    expect(badge.textContent.trim()).toBe('');
  });
});
