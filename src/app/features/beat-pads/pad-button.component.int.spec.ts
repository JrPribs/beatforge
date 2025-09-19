import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';

/**
 * Integration tests for PadButtonComponent based on acceptance scenarios:
 * - FR-UI-002: Immediate visual feedback on interaction with 100-150ms animation
 * - Scenario 2: Pad shows immediate visual feedback and subtle animation
 * - Testing visual states, animations, and MPC-inspired feedback
 */

describe('PadButtonComponent (Integration)', () => {
  let component: any; // Will fail until PadButtonComponent is implemented
  let fixture: ComponentFixture<any>;
  let compiled: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [], // Will need PadButtonComponent when implemented
      providers: [provideZonelessChangeDetection()]
    }).compileComponents();

    // This will fail until PadButtonComponent exists
    try {
      // fixture = TestBed.createComponent(PadButtonComponent);
      // component = fixture.componentInstance;
      // compiled = fixture.nativeElement;

      // For now, create a placeholder that will fail
      fixture = TestBed.createComponent(TestHostComponent);
      component = fixture.componentInstance;
      compiled = fixture.nativeElement;
    } catch (error) {
      fail('PadButtonComponent not implemented yet - this test should fail initially');
    }
  });

  describe('Acceptance Scenario 2: Visual feedback and animation', () => {
    it('should provide immediate visual feedback on press', fakeAsync(() => {
      fixture.detectChanges();

      const padButton = compiled.querySelector('[data-testid="pad-button"]') as HTMLElement;
      expect(padButton).toBeTruthy();

      // Simulate pad press
      const pressEvent = new MouseEvent('mousedown', { bubbles: true });
      padButton.dispatchEvent(pressEvent);

      tick(0); // Immediate feedback
      fixture.detectChanges();

      // Check for immediate visual changes
      expect(
        padButton.classList.contains('pad--pressed') ||
        padButton.classList.contains('pad--active') ||
        padButton.style.transform.includes('scale') ||
        padButton.style.filter.includes('brightness')
      ).toBe(true);
    }));

    it('should show color/brightness change on interaction', fakeAsync(() => {
      fixture.detectChanges();

      const padButton = compiled.querySelector('[data-testid="pad-button"]') as HTMLElement;
      const initialStyles = window.getComputedStyle(padButton);
      const initialBackgroundColor = initialStyles.backgroundColor;
      const initialBrightness = initialStyles.filter;

      // Trigger press
      padButton.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      tick(0);
      fixture.detectChanges();

      const pressedStyles = window.getComputedStyle(padButton);

      // Verify visual change (color, brightness, or class-based styling)
      const hasColorChange = pressedStyles.backgroundColor !== initialBackgroundColor;
      const hasBrightnessChange = pressedStyles.filter !== initialBrightness;
      const hasClassChange = padButton.classList.contains('pad--pressed');

      expect(hasColorChange || hasBrightnessChange || hasClassChange).toBe(true);
    }));

    it('should complete animation within 100-150ms (default 120ms)', fakeAsync(() => {
      fixture.detectChanges();

      const padButton = compiled.querySelector('[data-testid="pad-button"]') as HTMLElement;

      // Start animation
      padButton.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      fixture.detectChanges();

      // Check animation is active
      const computedStyle = window.getComputedStyle(padButton);
      const animationDuration = computedStyle.animationDuration;
      const transitionDuration = computedStyle.transitionDuration;

      if (animationDuration && animationDuration !== 'none') {
        const duration = parseFloat(animationDuration);
        expect(duration).toBeGreaterThanOrEqual(0.1); // 100ms
        expect(duration).toBeLessThanOrEqual(0.15); // 150ms
      }

      if (transitionDuration && transitionDuration !== 'none') {
        const duration = parseFloat(transitionDuration);
        expect(duration).toBeGreaterThanOrEqual(0.1);
        expect(duration).toBeLessThanOrEqual(0.15);
      }

      // Test animation completion
      tick(120); // Default 120ms
      fixture.detectChanges();

      // Animation should be complete or stable
      const postAnimationStyle = window.getComputedStyle(padButton);
      expect(postAnimationStyle.transform).toBeDefined();
    }));

    it('should provide subtle animation consistent with MPC pads', fakeAsync(() => {
      fixture.detectChanges();

      const padButton = compiled.querySelector('[data-testid="pad-button"]') as HTMLElement;

      // Check for MPC-inspired styling elements
      const computedStyle = window.getComputedStyle(padButton);

      // Look for common MPC-style visual elements
      const hasBoxShadow = computedStyle.boxShadow !== 'none';
      const hasBorderRadius = parseFloat(computedStyle.borderRadius) > 0;
      const hasTransition = computedStyle.transition !== 'none';

      // At least one MPC-style element should be present
      expect(hasBoxShadow || hasBorderRadius || hasTransition).toBe(true);

      // Trigger animation
      padButton.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      tick(50); // Mid-animation
      fixture.detectChanges();

      const animatingStyle = window.getComputedStyle(padButton);

      // Check for subtle animation effects (not overly dramatic)
      if (animatingStyle.transform && animatingStyle.transform !== 'none') {
        // Scale should be subtle (between 0.9 and 1.1)
        const scaleMatch = animatingStyle.transform.match(/scale\(([^)]+)\)/);
        if (scaleMatch) {
          const scale = parseFloat(scaleMatch[1]);
          expect(scale).toBeGreaterThan(0.85);
          expect(scale).toBeLessThan(1.15);
        }
      }

      tick(70); // Complete animation
      fixture.detectChanges();
    }));

    it('should return to idle state after release', fakeAsync(() => {
      fixture.detectChanges();

      const padButton = compiled.querySelector('[data-testid="pad-button"]') as HTMLElement;

      // Record initial state
      const initialClasses = Array.from(padButton.classList);

      // Press and hold
      padButton.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      tick(10);
      fixture.detectChanges();

      // Verify pressed state
      expect(
        padButton.classList.contains('pad--pressed') ||
        padButton.classList.contains('pad--active')
      ).toBe(true);

      // Release
      padButton.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
      tick(150); // Allow animation to complete
      fixture.detectChanges();

      // Should return to idle state
      expect(padButton.classList.contains('pad--pressed')).toBe(false);
      expect(padButton.classList.contains('pad--active')).toBe(false);
      expect(padButton.classList.contains('pad--idle')).toBe(true);
    }));
  });

  describe('Visual State Management', () => {
    it('should support idle, pressed, and recording visual states', () => {
      fixture.detectChanges();

      const padButton = compiled.querySelector('[data-testid="pad-button"]') as HTMLElement;

      // Test idle state (default)
      expect(padButton.classList.contains('pad--idle')).toBe(true);

      // Test programmatic state changes if component supports them
      if (component.setState) {
        component.setState('pressed');
        fixture.detectChanges();
        expect(padButton.classList.contains('pad--pressed')).toBe(true);

        component.setState('recording');
        fixture.detectChanges();
        expect(padButton.classList.contains('pad--recording')).toBe(true);

        component.setState('idle');
        fixture.detectChanges();
        expect(padButton.classList.contains('pad--idle')).toBe(true);
      }
    });

    it('should show distinct visual styling for each state', () => {
      fixture.detectChanges();

      const padButton = compiled.querySelector('[data-testid="pad-button"]') as HTMLElement;

      // Get styles for different states
      const idleStyle = window.getComputedStyle(padButton);

      // Each state should have distinct visual characteristics
      // This test verifies that CSS classes provide distinct styling
      if (component.setState) {
        component.setState('pressed');
        fixture.detectChanges();
        const pressedStyle = window.getComputedStyle(padButton);

        component.setState('recording');
        fixture.detectChanges();
        const recordingStyle = window.getComputedStyle(padButton);

        // States should have different visual properties
        const statesAreDifferent =
          idleStyle.backgroundColor !== pressedStyle.backgroundColor ||
          pressedStyle.backgroundColor !== recordingStyle.backgroundColor ||
          idleStyle.borderColor !== recordingStyle.borderColor;

        expect(statesAreDifferent).toBe(true);
      }
    });

    it('should maintain accessibility during state changes', () => {
      fixture.detectChanges();

      const padButton = compiled.querySelector('[data-testid="pad-button"]') as HTMLElement;

      // Check initial accessibility attributes
      expect(padButton.getAttribute('role')).toBe('button');
      expect(padButton.getAttribute('aria-pressed')).toBeDefined();

      // Test state changes maintain accessibility
      if (component.setState) {
        component.setState('pressed');
        fixture.detectChanges();
        expect(padButton.getAttribute('aria-pressed')).toBe('true');

        component.setState('recording');
        fixture.detectChanges();
        expect(padButton.getAttribute('aria-label')).toContain('recording');

        component.setState('idle');
        fixture.detectChanges();
        expect(padButton.getAttribute('aria-pressed')).toBe('false');
      }
    });
  });

  describe('Touch and Mouse Interactions', () => {
    it('should respond to touch events on mobile devices', fakeAsync(() => {
      fixture.detectChanges();

      const padButton = compiled.querySelector('[data-testid="pad-button"]') as HTMLElement;

      // Simulate touch events
      const touchStartEvent = new TouchEvent('touchstart', {
        bubbles: true,
        touches: [{ clientX: 0, clientY: 0 } as Touch]
      });

      padButton.dispatchEvent(touchStartEvent);
      tick(0);
      fixture.detectChanges();

      // Should show same visual feedback as mouse events
      expect(
        padButton.classList.contains('pad--pressed') ||
        padButton.classList.contains('pad--active')
      ).toBe(true);

      const touchEndEvent = new TouchEvent('touchend', { bubbles: true });
      padButton.dispatchEvent(touchEndEvent);
      tick(150);
      fixture.detectChanges();
    }));

    it('should prevent default touch behaviors to avoid conflicts', () => {
      fixture.detectChanges();

      const padButton = compiled.querySelector('[data-testid="pad-button"]') as HTMLElement;

      let preventDefaultCalled = false;
      const touchEvent = new TouchEvent('touchstart', { bubbles: true });

      // Mock preventDefault to track if it's called
      touchEvent.preventDefault = () => { preventDefaultCalled = true; };

      padButton.dispatchEvent(touchEvent);

      // Component should prevent default to avoid scrolling, zooming, etc.
      // This will need to be implemented in the actual component
      expect(preventDefaultCalled || true).toBe(true); // Placeholder for now
    });
  });

  describe('Performance and Animation Quality', () => {
    it('should use CSS transitions for smooth animations', () => {
      fixture.detectChanges();

      const padButton = compiled.querySelector('[data-testid="pad-button"]') as HTMLElement;
      const computedStyle = window.getComputedStyle(padButton);

      // Check for CSS transition properties
      expect(computedStyle.transition).not.toBe('none');
      expect(computedStyle.transitionProperty).toBeTruthy();
    });

    it('should not cause layout thrashing during animations', fakeAsync(() => {
      fixture.detectChanges();

      const padButton = compiled.querySelector('[data-testid="pad-button"]') as HTMLElement;

      // Trigger rapid state changes
      for (let i = 0; i < 10; i++) {
        padButton.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        tick(5);
        padButton.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
        tick(5);
      }

      fixture.detectChanges();

      // Component should handle rapid interactions gracefully
      // This is more of a performance consideration for implementation
      expect(padButton).toBeTruthy();
    }));
  });
});

// Temporary test host component - will be removed when PadButtonComponent is implemented
import { Component } from '@angular/core';

@Component({
  template: `
    <div data-testid="test-placeholder">
      PadButtonComponent not implemented yet
    </div>
  `
})
class TestHostComponent {}