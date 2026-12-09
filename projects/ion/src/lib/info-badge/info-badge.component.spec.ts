import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IonInfoBadgeComponent } from './info-badge.component';
import { InfoBadgeStatus, InfoBadgeType } from '../core/types/info-badge';

describe('IonInfoBadgeComponent', () => {
  let component: IonInfoBadgeComponent;
  let fixture: ComponentFixture<IonInfoBadgeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IonInfoBadgeComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IonInfoBadgeComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render an empty info badge', () => {
    fixture.componentRef.setInput('variant', 'primary');
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector(
      '[data-testid="info-badge"]',
    );
    expect(badge).toBeTruthy();
  });

  it('should use the primary variant by default', () => {
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector(
      '[data-testid="info-badge"]',
    );
    expect(badge).toHaveClass('primary');
  });

  it('should render an info badge with icon', () => {
    const icon = 'check';
    fixture.componentRef.setInput('icon', icon);
    fixture.componentRef.setInput('variant', 'primary');
    fixture.detectChanges();

    const badgeIcon = fixture.nativeElement.querySelector(
      '[data-testid="info-badge-icon"]',
    );
    expect(badgeIcon).toBeTruthy();
  });

  it('should render an info badge with text', () => {
    const text = 'Lorem ipsum';
    fixture.componentRef.setInput('text', text);
    fixture.componentRef.setInput('variant', 'primary');
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector(
      '[data-testid="info-badge"]',
    );
    expect(badge.textContent?.trim()).toBe(text);
  });

  const variants: InfoBadgeStatus[] = [
    'primary',
    'success',
    'info',
    'warning',
    'negative',
  ];
  variants.forEach((variant) => {
    it(`should render an info badge with ${variant} variant`, () => {
      const icon = 'check';
      fixture.componentRef.setInput('icon', icon);
      fixture.componentRef.setInput('variant', variant);
      fixture.detectChanges();

      const badge = fixture.nativeElement.querySelector(
        '[data-testid="info-badge"]',
      );
      expect(badge.classList.contains(variant)).toBe(true);
    });
  });

  const types: InfoBadgeType[] = [
    'primary',
    'secondary',
    'neutral',
    'positive',
    'negative',
    'warning',
  ];

  types.forEach((type) => {
    it(`should render a legend badge with ${type} type`, () => {
      fixture.componentRef.setInput('type', type);
      fixture.componentRef.setInput('text', 'Status');
      fixture.detectChanges();

      const badge = fixture.nativeElement.querySelector(
        '[data-testid="info-badge"]',
      );
      expect(badge).toHaveClass('info-badge-legend', `info-badge-type-${type}`);
      expect(badge.querySelector('.info-badge-dot')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
      expect(badge.textContent?.trim()).toBe('Status');
    });
  });

  it('should render an icon instead of the dot in legend mode', () => {
    fixture.componentRef.setInput('type', 'positive');
    fixture.componentRef.setInput('icon', 'check');
    fixture.componentRef.setInput('text', 'Online');
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector(
      '[data-testid="info-badge"]',
    );
    const icon = badge.querySelector('[data-testid="info-badge-icon"]');

    expect(icon).toBeTruthy();
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(badge.querySelector('.info-badge-dot')).toBeNull();
    expect(badge.textContent?.trim()).toBe('Online');
  });

  it('should expose an accessible label for the legend dot', () => {
    fixture.componentRef.setInput('type', 'positive');
    fixture.componentRef.setInput('text', 'Online');
    fixture.componentRef.setInput('aria-label', 'Status: online');
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector(
      '[data-testid="info-badge"]',
    );
    expect(badge).toHaveAttribute('role', 'img');
    expect(badge).toHaveAttribute('aria-label', 'Status: online');
  });
});
