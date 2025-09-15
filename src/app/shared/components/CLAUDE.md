# Shared Components - Development Guide

## Overview
This directory contains reusable UI components that are used across multiple features in BeatForge. These components implement the design system and provide consistent interactions throughout the application.

## Component Categories

### Audio Control Components
- **AudioKnob**: Rotary control for audio parameters
- **AudioFader**: Linear slider with dB scaling
- **LevelMeter**: Real-time audio level visualization
- **PanControl**: Stereo panning control
- **EQControls**: Multi-band equalizer interface

### Interaction Components
- **BeatPad**: Velocity-sensitive trigger pad
- **PianoKey**: Individual piano key with visual feedback
- **StepButton**: Sequencer step activation button
- **TransportButton**: Play/pause/stop controls
- **TempoControl**: BPM adjustment with tap tempo

### Layout Components
- **Panel**: Container with header and collapsible content
- **Toolbar**: Horizontal button grouping
- **Grid**: Responsive grid layout system
- **Splitter**: Resizable panel divider
- **Modal**: Overlay dialog container

## Design Principles

### Consistent API Patterns
```typescript
// All audio controls follow this pattern:
interface AudioControlAPI {
  readonly value: InputSignal<number>;
  readonly min?: InputSignal<number>;
  readonly max?: InputSignal<number>;
  readonly disabled?: InputSignal<boolean>;
  readonly label?: InputSignal<string>;

  readonly valueChange: OutputEmitter<number>;
}

// Example implementation:
@Component({
  selector: 'bf-audio-knob',
  // ... template and styles
})
export class AudioKnobComponent implements AudioControlAPI {
  readonly value = input.required<number>();
  readonly min = input<number>(0);
  readonly max = input<number>(1);
  readonly disabled = input<boolean>(false);
  readonly label = input<string>('');

  readonly valueChange = output<number>();
}
```

### Accessibility Standards
```typescript
// All interactive components implement ARIA standards
@Component({
  selector: 'bf-audio-knob',
  template: `
    <div
      class="audio-knob"
      role="slider"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-valuenow]="value()"
      [attr.aria-valuemin]="min()"
      [attr.aria-valuemax]="max()"
      [attr.aria-disabled]="disabled()"
      [tabindex]="disabled() ? -1 : 0"
      (keydown)="onKeyDown($event)"
    >
      <!-- knob content -->
    </div>
  `,
  host: {
    '[class.disabled]': 'disabled()',
    '[class.focused]': 'isFocused()',
  }
})
export class AudioKnobComponent {
  readonly ariaLabel = computed(() =>
    this.label() || `${this.constructor.name} control`
  );

  onKeyDown(event: KeyboardEvent): void {
    if (this.disabled()) return;

    let delta = 0;
    const step = (this.max() - this.min()) / 100;

    switch (event.code) {
      case 'ArrowUp':
      case 'ArrowRight':
        delta = step;
        break;
      case 'ArrowDown':
      case 'ArrowLeft':
        delta = -step;
        break;
      case 'Home':
        this.valueChange.emit(this.min());
        return;
      case 'End':
        this.valueChange.emit(this.max());
        return;
      default:
        return;
    }

    event.preventDefault();
    const newValue = Math.max(this.min(), Math.min(this.max(), this.value() + delta));
    this.valueChange.emit(newValue);
  }
}
```

### Performance Optimization
```typescript
// Use OnPush change detection for all shared components
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  // ... other config
})
export class SharedComponent {
  // Use computed signals for expensive calculations
  readonly displayValue = computed(() => {
    const value = this.value();
    return this.formatValue(value);
  });

  // Use effect sparingly, prefer computed when possible
  constructor() {
    // Only use effect for side effects, not derived values
    effect(() => {
      const value = this.value();
      this.updateDOMDirectly(value);
    });
  }
}
```

## Component Documentation Template

### AudioKnobComponent
```typescript
/**
 * Rotary control knob for audio parameters with visual feedback and precise input handling.
 *
 * Features:
 * - Mouse drag and wheel input
 * - Touch gesture support with velocity
 * - Keyboard navigation (arrow keys, home/end)
 * - Visual rotation indicator
 * - Optional value display
 * - dB scaling support
 *
 * @example
 * ```html
 * <bf-audio-knob
 *   [value]="volume"
 *   [min]="0"
 *   [max]="1"
 *   label="Volume"
 *   (valueChange)="onVolumeChange($event)"
 * />
 * ```
 */
@Component({
  selector: 'bf-audio-knob',
  template: `
    <div class="knob-container">
      <div
        class="knob"
        [style.transform]="knobTransform()"
        (pointerdown)="onPointerDown($event)"
        (wheel)="onWheel($event)"
      >
        <div class="knob-indicator"></div>
      </div>

      @if (showValue()) {
        <div class="knob-value">{{ displayValue() }}</div>
      }

      @if (label()) {
        <label class="knob-label">{{ label() }}</label>
      }
    </div>
  `,
  styleUrls: ['./audio-knob.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'class': 'bf-audio-knob',
    '[class.disabled]': 'disabled()',
    '[class.focused]': 'isFocused()',
  }
})
export class AudioKnobComponent implements OnInit, OnDestroy {
  // Required inputs
  readonly value = input.required<number>();

  // Optional inputs with defaults
  readonly min = input<number>(0);
  readonly max = input<number>(1);
  readonly step = input<number>(0.01);
  readonly disabled = input<boolean>(false);
  readonly label = input<string>('');
  readonly showValue = input<boolean>(true);
  readonly dbScale = input<boolean>(false);
  readonly precision = input<number>(2);

  // Outputs
  readonly valueChange = output<number>();
  readonly dragStart = output<void>();
  readonly dragEnd = output<void>();

  // Internal state
  private readonly _isDragging = signal(false);
  private readonly _isFocused = signal(false);

  // Computed properties
  readonly isDragging = this._isDragging.asReadonly();
  readonly isFocused = this._isFocused.asReadonly();

  readonly knobTransform = computed(() => {
    const value = this.value();
    const min = this.min();
    const max = this.max();
    const percentage = (value - min) / (max - min);
    const degrees = percentage * 270 - 135; // -135 to +135 degrees
    return `rotate(${degrees}deg)`;
  });

  readonly displayValue = computed(() => {
    const value = this.value();
    if (this.dbScale()) {
      const db = value > 0 ? 20 * Math.log10(value) : -60;
      return db > -60 ? `${db.toFixed(1)}dB` : '-∞';
    }
    return value.toFixed(this.precision());
  });

  // Implementation details...
  private dragStartY = 0;
  private dragStartValue = 0;
  private readonly DRAG_SENSITIVITY = 0.5;

  onPointerDown(event: PointerEvent): void {
    if (this.disabled()) return;

    event.preventDefault();
    (event.target as Element).setPointerCapture(event.pointerId);

    this.dragStartY = event.clientY;
    this.dragStartValue = this.value();
    this._isDragging.set(true);

    this.dragStart.emit();

    // Add global listeners
    document.addEventListener('pointermove', this.onPointerMove);
    document.addEventListener('pointerup', this.onPointerUp);
  }

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.isDragging()) return;

    const deltaY = this.dragStartY - event.clientY;
    const valueRange = this.max() - this.min();
    const deltaValue = (deltaY * this.DRAG_SENSITIVITY * valueRange) / 100;

    const newValue = Math.max(this.min(), Math.min(this.max(),
      this.dragStartValue + deltaValue
    ));

    this.valueChange.emit(newValue);
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    this._isDragging.set(false);
    this.dragEnd.emit();

    // Remove global listeners
    document.removeEventListener('pointermove', this.onPointerMove);
    document.removeEventListener('pointerup', this.onPointerUp);
  };

  onWheel(event: WheelEvent): void {
    if (this.disabled()) return;

    event.preventDefault();
    const delta = -event.deltaY / 1000;
    const step = this.step();
    const newValue = Math.max(this.min(), Math.min(this.max(),
      this.value() + (delta * step)
    ));

    this.valueChange.emit(newValue);
  }

  ngOnDestroy(): void {
    // Cleanup global listeners
    document.removeEventListener('pointermove', this.onPointerMove);
    document.removeEventListener('pointerup', this.onPointerUp);
  }
}
```

## Testing Patterns for Shared Components

### Unit Testing Template
```typescript
describe('AudioKnobComponent', () => {
  let component: AudioKnobComponent;
  let fixture: ComponentFixture<AudioKnobComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AudioKnobComponent]
    });

    fixture = TestBed.createComponent(AudioKnobComponent);
    component = fixture.componentInstance;

    // Set required inputs
    fixture.componentRef.setInput('value', 0.5);
  });

  describe('Value Display', () => {
    it('should display linear value correctly', () => {
      fixture.componentRef.setInput('value', 0.75);
      fixture.componentRef.setInput('precision', 2);
      fixture.detectChanges();

      expect(component.displayValue()).toBe('0.75');
    });

    it('should display dB value correctly', () => {
      fixture.componentRef.setInput('value', 0.5);
      fixture.componentRef.setInput('dbScale', true);
      fixture.detectChanges();

      expect(component.displayValue()).toBe('-6.0dB');
    });

    it('should display -∞ for zero value in dB mode', () => {
      fixture.componentRef.setInput('value', 0);
      fixture.componentRef.setInput('dbScale', true);
      fixture.detectChanges();

      expect(component.displayValue()).toBe('-∞');
    });
  });

  describe('User Interactions', () => {
    it('should emit valueChange on pointer drag', () => {
      spyOn(component.valueChange, 'emit');

      const knobElement = fixture.debugElement.query(By.css('.knob')).nativeElement;

      // Simulate drag down (increase value)
      const pointerDown = new PointerEvent('pointerdown', {
        clientY: 100,
        pointerId: 1
      });
      knobElement.dispatchEvent(pointerDown);

      const pointerMove = new PointerEvent('pointermove', {
        clientY: 50, // Move up 50px
        pointerId: 1
      });
      document.dispatchEvent(pointerMove);

      expect(component.valueChange.emit).toHaveBeenCalled();
    });

    it('should handle keyboard navigation', () => {
      spyOn(component.valueChange, 'emit');

      const keyEvent = new KeyboardEvent('keydown', { code: 'ArrowUp' });
      component.onKeyDown(keyEvent);

      expect(component.valueChange.emit).toHaveBeenCalledWith(
        jasmine.any(Number)
      );
    });

    it('should not respond when disabled', () => {
      fixture.componentRef.setInput('disabled', true);
      fixture.detectChanges();

      spyOn(component.valueChange, 'emit');

      const keyEvent = new KeyboardEvent('keydown', { code: 'ArrowUp' });
      component.onKeyDown(keyEvent);

      expect(component.valueChange.emit).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', () => {
      fixture.componentRef.setInput('label', 'Volume');
      fixture.detectChanges();

      const knobElement = fixture.debugElement.query(By.css('.knob')).nativeElement;

      expect(knobElement.getAttribute('role')).toBe('slider');
      expect(knobElement.getAttribute('aria-label')).toBe('Volume');
      expect(knobElement.getAttribute('aria-valuenow')).toBe('0.5');
    });

    it('should be focusable when not disabled', () => {
      fixture.detectChanges();

      const knobElement = fixture.debugElement.query(By.css('.knob')).nativeElement;
      expect(knobElement.tabIndex).toBe(0);
    });

    it('should not be focusable when disabled', () => {
      fixture.componentRef.setInput('disabled', true);
      fixture.detectChanges();

      const knobElement = fixture.debugElement.query(By.css('.knob')).nativeElement;
      expect(knobElement.tabIndex).toBe(-1);
    });
  });
});
```

## Component Development Checklist

### Before Creating a New Component
- [ ] Check if similar component already exists
- [ ] Define clear API contract with inputs/outputs
- [ ] Consider accessibility requirements
- [ ] Plan for mobile/touch interactions
- [ ] Design for performance (OnPush, computed signals)

### Component Implementation
- [ ] Implement proper ARIA attributes
- [ ] Add keyboard navigation support
- [ ] Handle disabled/loading states
- [ ] Support both mouse and touch input
- [ ] Use consistent naming conventions
- [ ] Add proper TypeScript types

### Testing Requirements
- [ ] Unit tests for all public APIs
- [ ] Accessibility testing (a11y)
- [ ] Touch/mobile interaction testing
- [ ] Performance testing for complex components
- [ ] Visual regression testing

### Documentation
- [ ] TSDoc comments for public API
- [ ] Usage examples in component comment
- [ ] Add to Storybook if applicable
- [ ] Update shared components README

## Common Patterns and Utilities

### Value Formatting
```typescript
// Shared utility for consistent value formatting
export class ValueFormatter {
  static formatDecibels(value: number, precision: number = 1): string {
    if (value <= 0) return '-∞';
    const db = 20 * Math.log10(value);
    return `${db.toFixed(precision)}dB`;
  }

  static formatPercentage(value: number, precision: number = 0): string {
    return `${(value * 100).toFixed(precision)}%`;
  }

  static formatFrequency(value: number): string {
    if (value >= 1000) {
      return `${(value / 1000).toFixed(1)}kHz`;
    }
    return `${value.toFixed(0)}Hz`;
  }

  static formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toFixed(2).padStart(5, '0')}`;
  }
}
```

### Input Validation
```typescript
// Shared input validation utilities
export class InputValidator {
  static clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  static quantize(value: number, step: number): number {
    return Math.round(value / step) * step;
  }

  static isValidAudioValue(value: number): boolean {
    return !isNaN(value) && isFinite(value);
  }

  static normalizeRange(value: number, fromMin: number, fromMax: number, toMin: number, toMax: number): number {
    const fromRange = fromMax - fromMin;
    const toRange = toMax - toMin;
    const normalized = (value - fromMin) / fromRange;
    return toMin + (normalized * toRange);
  }
}
```

These shared components form the foundation of BeatForge's consistent and accessible user interface, ensuring a cohesive experience across all features while maintaining high performance and usability standards.