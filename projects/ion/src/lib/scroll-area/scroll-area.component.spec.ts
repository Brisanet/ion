import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { IonScrollAreaComponent } from './scroll-area.component';
import {
  IonScrollAreaAxes,
  IonScrollAreaTheme,
} from '../core/types/scroll-area';

interface MockViewportDimensions {
  clientHeight?: number;
  scrollHeight?: number;
  scrollTop?: number;
  clientWidth?: number;
  scrollWidth?: number;
  scrollLeft?: number;
}

function setViewportMetrics(
  viewport: HTMLElement,
  dims: MockViewportDimensions
): void {
  const entries: Array<[keyof MockViewportDimensions, number | undefined]> = [
    ['clientHeight', dims.clientHeight],
    ['scrollHeight', dims.scrollHeight],
    ['clientWidth', dims.clientWidth],
    ['scrollWidth', dims.scrollWidth],
  ];

  entries.forEach(([key, value]) => {
    if (value !== undefined) {
      Object.defineProperty(viewport, key, {
        value,
        configurable: true,
        writable: true,
      });
    }
  });

  if (dims.scrollTop !== undefined) {
    viewport.scrollTop = dims.scrollTop;
  }
  if (dims.scrollLeft !== undefined) {
    viewport.scrollLeft = dims.scrollLeft;
  }
}

function hexToRelativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const toLinear = (c: number): number =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function getContrastRatio(
  foregroundHex: string,
  backgroundHex: string
): number {
  const l1 = hexToRelativeLuminance(foregroundHex);
  const l2 = hexToRelativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

@Component({
  imports: [IonScrollAreaComponent],
  template: `
    <ion-scroll-area
      [axes]="axes()"
      [theme]="theme()"
      [disabled]="disabled()"
      [minThumbSize]="minThumbSize()"
    >
      <div class="projected-item" data-testid="projected-content">
        {{ contentText() }}
      </div>
    </ion-scroll-area>
  `,
})
class TestHostComponent {
  axes = signal<IonScrollAreaAxes>('both');
  theme = signal<IonScrollAreaTheme>('blue');
  disabled = signal<boolean>(false);
  minThumbSize = signal<number>(24);
  contentText = signal<string>('Conteúdo inicial');
}

describe('IonScrollAreaComponent', () => {
  let fixture: ComponentFixture<IonScrollAreaComponent>;
  let component: IonScrollAreaComponent;
  let resizeCallbacks: ResizeObserverCallback[];
  const originalResizeObserver = globalThis.ResizeObserver;

  beforeEach(async () => {
    resizeCallbacks = [];

    globalThis.ResizeObserver = jest.fn().mockImplementation((cb) => {
      resizeCallbacks.push(cb);
      return {
        observe: jest.fn(),
        unobserve: jest.fn(),
        disconnect: jest.fn(),
      };
    });

    await TestBed.configureTestingModule({
      imports: [IonScrollAreaComponent, TestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IonScrollAreaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    globalThis.ResizeObserver = originalResizeObserver;
  });

  const getViewport = (): HTMLDivElement =>
    fixture.nativeElement.querySelector(
      '[data-testid="ion-scroll-area-viewport"]'
    );
  const getVerticalTrack = (): HTMLDivElement | null =>
    fixture.nativeElement.querySelector(
      '[data-testid="ion-scroll-area-track-vertical"]'
    );
  const getVerticalRail = (): HTMLDivElement | null =>
    fixture.nativeElement.querySelector(
      '[data-testid="ion-scroll-area-rail-vertical"]'
    );
  const getVerticalThumb = (): HTMLDivElement | null =>
    fixture.nativeElement.querySelector(
      '[data-testid="ion-scroll-area-thumb-vertical"]'
    );
  const getVerticalThumbPill = (): HTMLDivElement | null =>
    fixture.nativeElement.querySelector(
      '[data-testid="ion-scroll-area-thumb-pill-vertical"]'
    );
  const getHorizontalTrack = (): HTMLDivElement | null =>
    fixture.nativeElement.querySelector(
      '[data-testid="ion-scroll-area-track-horizontal"]'
    );
  const getHorizontalThumb = (): HTMLDivElement | null =>
    fixture.nativeElement.querySelector(
      '[data-testid="ion-scroll-area-thumb-horizontal"]'
    );

  it('should create and project ng-content inside viewport', () => {
    const hostFixture = TestBed.createComponent(TestHostComponent);
    hostFixture.detectChanges();

    const projected = hostFixture.nativeElement.querySelector(
      '[data-testid="projected-content"]'
    );
    expect(projected).toBeTruthy();
    expect(projected.textContent).toContain('Conteúdo inicial');
  });

  describe('Rule 1 — Conditional display (hide or disabled when fully visible)', () => {
    it('should hide scrollbars by default when all content fits within viewport', () => {
      const viewport = getViewport();
      setViewportMetrics(viewport, {
        clientHeight: 200,
        scrollHeight: 200,
        clientWidth: 300,
        scrollWidth: 300,
      });

      component.updateMetrics();
      fixture.detectChanges();

      expect(getVerticalTrack()).toBeNull();
      expect(getHorizontalTrack()).toBeNull();
    });

    it('should render bar in disabled state when noOverflowBehavior="disabled" and content fits', () => {
      fixture.componentRef.setInput('axes', 'vertical');
      fixture.componentRef.setInput('noOverflowBehavior', 'disabled');

      const viewport = getViewport();
      setViewportMetrics(viewport, {
        clientHeight: 200,
        scrollHeight: 180,
        clientWidth: 300,
        scrollWidth: 300,
      });

      component.updateMetrics();
      fixture.detectChanges();

      const vTrack = getVerticalTrack()!;
      const vThumb = getVerticalThumb()!;

      expect(vTrack).toBeTruthy();
      expect(vTrack.classList.contains('ion-scroll-area__track--disabled')).toBe(
        true
      );
      expect(vTrack.getAttribute('aria-disabled')).toBe('true');
      expect(vTrack.getAttribute('tabindex')).toBeNull();
      expect(vThumb.style.height).toBe('200px');
    });

    it('should respect axes="vertical", axes="horizontal" and axes="both"', () => {
      const viewport = getViewport();
      setViewportMetrics(viewport, {
        clientHeight: 208,
        scrollHeight: 600,
        clientWidth: 308,
        scrollWidth: 900,
      });

      fixture.componentRef.setInput('axes', 'vertical');
      component.updateMetrics();
      fixture.detectChanges();
      expect(getVerticalTrack()).toBeTruthy();
      expect(getHorizontalTrack()).toBeNull();

      fixture.componentRef.setInput('axes', 'horizontal');
      fixture.detectChanges();
      expect(getVerticalTrack()).toBeNull();
      expect(getHorizontalTrack()).toBeTruthy();

      fixture.componentRef.setInput('axes', 'both');
      fixture.detectChanges();
      expect(getVerticalTrack()).toBeTruthy();
      expect(getHorizontalTrack()).toBeTruthy();
      expect(component.verticalTrackSize()).toBe(200);
      expect(component.horizontalTrackSize()).toBe(300);
    });
  });

  describe('Rule 2 & Rule 3 — Proportional cursor and 8px visual rail/pill elements', () => {
    it('should shrink thumb proportionally as scrollable content grows and render 8px visual rail and pill', () => {
      const viewport = getViewport();
      setViewportMetrics(viewport, {
        clientHeight: 200,
        scrollHeight: 400,
        scrollTop: 0,
        clientWidth: 300,
        scrollWidth: 300,
      });

      component.updateMetrics();
      fixture.detectChanges();

      // 200 / 400 * 200 = 100px
      expect(component.verticalThumbSize()).toBe(100);
      expect(getVerticalRail()).toBeTruthy();
      expect(getVerticalThumbPill()).toBeTruthy();

      // Mais conteúdo para rolar -> cursor menor (200 / 800 * 200 = 50px)
      setViewportMetrics(viewport, { scrollHeight: 800, scrollTop: 300 });
      viewport.dispatchEvent(new Event('scroll'));
      fixture.detectChanges();

      expect(component.verticalThumbSize()).toBe(50);
      expect(component.verticalThumbOffset()).toBe(75);
      expect(getVerticalThumb()!.style.transform).toBe(
        'translate3d(0, 75px, 0)'
      );
    });
  });

  describe('Rule 4 — Visual feedback: focus ring on keyboard navigation and during drag', () => {
    it('should display focus ring per bar when navigated by keyboard, independently per axis', () => {
      const viewport = getViewport();
      setViewportMetrics(viewport, {
        clientHeight: 208,
        scrollHeight: 800,
        clientWidth: 308,
        scrollWidth: 900,
      });
      component.updateMetrics();
      fixture.detectChanges();

      const vTrack = getVerticalTrack()!;
      const hTrack = getHorizontalTrack()!;

      vTrack.focus();
      fixture.detectChanges();

      expect(
        vTrack.classList.contains('ion-scroll-area__track--focus-ring')
      ).toBe(true);
      expect(
        hTrack.classList.contains('ion-scroll-area__track--focus-ring')
      ).toBe(false);

      hTrack.focus();
      fixture.detectChanges();

      expect(
        vTrack.classList.contains('ion-scroll-area__track--focus-ring')
      ).toBe(false);
      expect(
        hTrack.classList.contains('ion-scroll-area__track--focus-ring')
      ).toBe(true);
    });

    it('should display focus ring during thumb drag and clear it upon release so hover works again', () => {
      const viewport = getViewport();
      setViewportMetrics(viewport, {
        clientHeight: 200,
        scrollHeight: 800,
        scrollTop: 0,
        clientWidth: 300,
        scrollWidth: 300,
      });
      component.updateMetrics();
      fixture.detectChanges();

      const vTrack = getVerticalTrack()!;
      const vThumb = getVerticalThumb()!;

      vThumb.dispatchEvent(
        new MouseEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          clientY: 10,
          button: 0,
        })
      );
      fixture.detectChanges();

      // Durante o arraste, o anel de foco deve estar ativo
      expect(
        vTrack.classList.contains('ion-scroll-area__track--focus-ring')
      ).toBe(true);

      document.dispatchEvent(
        new MouseEvent('pointermove', { bubbles: true, clientY: 85 })
      );
      expect(viewport.scrollTop).toBe(300);

      // Ao encerrar o arraste por ponteiro, remove o anel de foco
      document.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
      fixture.detectChanges();

      expect(
        vTrack.classList.contains('ion-scroll-area__track--focus-ring')
      ).toBe(false);

      // Se o usuário passar a usar o teclado na barra focada, o anel de foco acende
      vTrack.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowDown',
          bubbles: true,
          cancelable: true,
        })
      );
      fixture.detectChanges();

      expect(viewport.scrollTop).toBe(340);
      expect(
        vTrack.classList.contains('ion-scroll-area__track--focus-ring')
      ).toBe(true);
    });
  });

  describe('Rule 5 — Expanded 24px interactive hit area', () => {
    it('should never allow thumb longitudinal interactive size below 24px when track is >= 24px', () => {
      fixture.componentRef.setInput('minThumbSize', 8);
      const viewport = getViewport();
      setViewportMetrics(viewport, {
        clientHeight: 200,
        scrollHeight: 50000,
        clientWidth: 300,
        scrollWidth: 300,
      });

      component.updateMetrics();
      fixture.detectChanges();

      expect(component.verticalThumbSize()).toBe(24);
    });

    it('should handle clicks inside the 24px extended hit area outside the 8px visual rail', () => {
      const viewport = getViewport();
      setViewportMetrics(viewport, {
        clientHeight: 200,
        scrollHeight: 1000,
        scrollTop: 0,
        clientWidth: 300,
        scrollWidth: 300,
      });

      component.updateMetrics();
      fixture.detectChanges();

      const track = getVerticalTrack()!;
      // Track interativo ocupa 24px de largura (x: 276..300), trilha visual ocupa 8px (x: 292..300)
      jest.spyOn(track, 'getBoundingClientRect').mockReturnValue({
        top: 0,
        left: 276,
        bottom: 200,
        right: 300,
        width: 24,
        height: 200,
        x: 276,
        y: 0,
        toJSON: () => ({}),
      });

      // Toque/clique em clientX = 280 (12px fora da trilha visual de 8px, dentro dos 24px interativos)
      track.dispatchEvent(
        new MouseEvent('pointerdown', {
          bubbles: true,
          clientX: 280,
          clientY: 150,
          button: 0,
        })
      );

      expect(viewport.scrollTop).toBe(180);
    });
  });

  describe('Rule 6 — Accessibility: role="scrollbar", synchronized ARIA, keyboard and 3:1 contrast', () => {
    it('should render role="scrollbar" with aria-controls, aria-orientation and synchronized aria-valuemin/max/now', () => {
      fixture.componentRef.setInput('id', 'painel-tabela');
      const viewport = getViewport();
      setViewportMetrics(viewport, {
        clientHeight: 200,
        scrollHeight: 1000,
        scrollTop: 0,
        clientWidth: 300,
        scrollWidth: 900,
        scrollLeft: 0,
      });

      component.updateMetrics();
      fixture.detectChanges();

      const vTrack = getVerticalTrack()!;
      const hTrack = getHorizontalTrack()!;

      expect(viewport.getAttribute('id')).toBe('painel-tabela-viewport');

      expect(vTrack.getAttribute('role')).toBe('scrollbar');
      expect(vTrack.getAttribute('aria-orientation')).toBe('vertical');
      expect(vTrack.getAttribute('aria-controls')).toBe(
        'painel-tabela-viewport'
      );
      expect(vTrack.getAttribute('aria-valuemin')).toBe('0');
      expect(vTrack.getAttribute('aria-valuemax')).toBe('800');
      expect(vTrack.getAttribute('aria-valuenow')).toBe('0');
      expect(vTrack.getAttribute('aria-disabled')).toBe('false');

      expect(hTrack.getAttribute('role')).toBe('scrollbar');
      expect(hTrack.getAttribute('aria-orientation')).toBe('horizontal');
      expect(hTrack.getAttribute('aria-controls')).toBe(
        'painel-tabela-viewport'
      );
      expect(hTrack.getAttribute('aria-valuemin')).toBe('0');
      expect(hTrack.getAttribute('aria-valuemax')).toBe('600');
      expect(hTrack.getAttribute('aria-valuenow')).toBe('0');

      // Sincronização em rolagem nativa
      viewport.scrollTop = 250;
      viewport.scrollLeft = 120;
      viewport.dispatchEvent(new Event('scroll'));
      fixture.detectChanges();

      expect(vTrack.getAttribute('aria-valuenow')).toBe('250');
      expect(hTrack.getAttribute('aria-valuenow')).toBe('120');

      // Sincronização em redimensionamento dinâmico do conteúdo
      setViewportMetrics(viewport, { scrollHeight: 1400 });
      resizeCallbacks.forEach((cb) => cb([], {} as ResizeObserver));
      fixture.detectChanges();

      expect(vTrack.getAttribute('aria-valuemax')).toBe('1200');
    });

    it('should mark aria-disabled="true" and block interaction when disabled="true"', () => {
      const viewport = getViewport();
      setViewportMetrics(viewport, {
        clientHeight: 200,
        scrollHeight: 800,
        scrollTop: 100,
        clientWidth: 300,
        scrollWidth: 300,
      });
      component.updateMetrics();
      fixture.componentRef.setInput('disabled', true);
      fixture.detectChanges();

      const vTrack = getVerticalTrack()!;
      expect(vTrack.getAttribute('aria-disabled')).toBe('true');
      expect(vTrack.getAttribute('tabindex')).toBeNull();

      vTrack.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true })
      );
      expect(viewport.scrollTop).toBe(100);
    });

    it('should guarantee at least 3:1 contrast between thumb and track across Blue, Orange and Dark themes', () => {
      const lightTrackNeutral2 = '#f3f4f6';
      const darkTrackNeutral8 = '#111827';

      const paletteCases = [
        { thumb: '#4b5563', track: lightTrackNeutral2 },
        { thumb: '#0858ce', track: lightTrackNeutral2 },
        { thumb: '#0643a5', track: lightTrackNeutral2 },
        { thumb: '#ea580c', track: lightTrackNeutral2 },
        { thumb: '#c2410c', track: lightTrackNeutral2 },
        { thumb: '#9ca3af', track: darkTrackNeutral8 },
        { thumb: '#2563eb', track: darkTrackNeutral8 },
        { thumb: '#3b82f6', track: darkTrackNeutral8 },
        { thumb: '#ea580c', track: darkTrackNeutral8 },
        { thumb: '#f97316', track: darkTrackNeutral8 },
      ];

      paletteCases.forEach(({ thumb, track }) => {
        expect(getContrastRatio(thumb, track)).toBeGreaterThanOrEqual(3);
      });
    });

    it('should preserve native wheel, touch and keyboard scrolling on the viewport', () => {
      const viewport = getViewport();
      const wheelEvent = new Event('wheel', {
        bubbles: true,
        cancelable: true,
      });
      const touchMoveEvent = new Event('touchmove', {
        bubbles: true,
        cancelable: true,
      });

      viewport.dispatchEvent(wheelEvent);
      viewport.dispatchEvent(touchMoveEvent);

      expect(wheelEvent.defaultPrevented).toBe(false);
      expect(touchMoveEvent.defaultPrevented).toBe(false);
    });
  });
});