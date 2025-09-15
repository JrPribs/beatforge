# Beat Pads Feature - Development Guide

## Overview
The beat pads provide an intuitive 4x4 grid interface for triggering drum samples with velocity sensitivity, serving as the primary performance interface for rhythm creation.

## Feature Responsibilities

### Core Functionality
- **Velocity-Sensitive Triggering**: Calculate velocity from touch/mouse input
- **Visual Feedback**: Immediate visual response to pad activation
- **Sample Assignment**: Map audio samples to individual pads
- **Performance Optimization**: Low-latency audio triggering
- **Multi-touch Support**: Simultaneous pad triggering on touch devices

### UI Components
- **BeatPadsGrid**: 4x4 grid layout with responsive sizing
- **BeatPad**: Individual pad with velocity visualization
- **PadAssignment**: Sample assignment and configuration
- **VelocityIndicator**: Real-time velocity feedback

## State Management

### BeatPadsStore Structure
```typescript
interface BeatPadsState {
  pads: PadConfiguration[];
  selectedPad: number | null;
  velocitySensitivity: number;
  previewVolume: number;
}

interface PadConfiguration {
  id: string;
  sample: AudioSample;
  color: string;
  label: string;
  volume: number;
  pitch: number;
  enabled: boolean;
}

interface TriggerEvent {
  padId: string;
  velocity: number;
  timestamp: number;
  inputType: 'touch' | 'mouse' | 'keyboard';
}
```

### Reactive Pad Updates
```typescript
// Visual feedback for pad triggers
readonly activePads = signal<Set<string>>(new Set());

// Trigger visual feedback
private triggerPadFeedback(padId: string): void {
  this.activePads.update(pads => new Set([...pads, padId]));

  // Auto-remove after animation duration
  setTimeout(() => {
    this.activePads.update(pads => {
      const newPads = new Set(pads);
      newPads.delete(padId);
      return newPads;
    });
  }, 150);
}
```

## Audio Integration

### Low-Latency Triggering
```typescript
async onPadTrigger(event: TriggerEvent): Promise<void> {
  try {
    // Calculate audio-accurate timing
    const audioTime = this.audioEngine.getCurrentTime();
    const scheduledTime = audioTime + 0.005; // 5ms lookahead

    // Trigger sample with velocity
    await this.sampleManager.triggerSample({
      sampleId: event.padId,
      velocity: event.velocity,
      when: scheduledTime
    });

    // Visual feedback
    this.triggerPadFeedback(event.padId);

    // Analytics
    this.analytics.trackPadTrigger(event);

  } catch (error) {
    this.logger.error('Failed to trigger pad', { event, error });
    this.errorHandler.handleAudioError(error);
  }
}
```

### Velocity Calculation
```typescript
private calculateVelocity(event: TouchEvent | MouseEvent): number {
  if (event instanceof TouchEvent) {
    return this.calculateTouchVelocity(event);
  } else {
    return this.calculateMouseVelocity(event);
  }
}

private calculateTouchVelocity(event: TouchEvent): number {
  const touch = event.touches[0];
  if (!touch) return 0.7;

  // Use touch force if available (3D Touch/Force Touch)
  if (touch.force && touch.force > 0) {
    // Force is typically 0-1 but can exceed 1
    return Math.min(touch.force * 1.2, 1);
  }

  // Fallback: Use touch radius as velocity indicator
  const radiusX = (touch as any).radiusX || 20;
  const normalizedRadius = Math.min(radiusX / 40, 1);
  return Math.max(normalizedRadius, 0.3);
}

private calculateMouseVelocity(event: MouseEvent): number {
  // For mouse events, use click timing or default
  const clickDuration = performance.now() - this.mouseDownTime;

  if (clickDuration < 50) {
    return 0.9; // Fast click = high velocity
  } else if (clickDuration < 100) {
    return 0.7; // Medium click
  } else {
    return 0.5; // Slow click = low velocity
  }
}
```

## Component Implementation

### BeatPadComponent
```typescript
@Component({
  selector: 'bf-beat-pad',
  template: `
    <button
      class="beat-pad"
      [class.active]="isActive()"
      [class.triggered]="isTriggered()"
      [style.background-color]="padColor()"
      [style.border-color]="borderColor()"
      (pointerdown)="onPointerDown($event)"
      (pointerup)="onPointerUp($event)"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-pressed]="isTriggered()"
    >
      <div class="pad-content">
        <span class="pad-label">{{ label() }}</span>
        <div class="velocity-indicator" [style.opacity]="velocityOpacity()"></div>
      </div>
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.velocity-sensitive]': 'velocitySensitive()',
    '[class.disabled]': 'disabled()',
  }
})
export class BeatPadComponent {
  readonly config = input.required<PadConfiguration>();
  readonly velocitySensitive = input<boolean>(true);
  readonly disabled = input<boolean>(false);

  readonly triggered = output<TriggerEvent>();

  private readonly _isTriggered = signal(false);
  private readonly _lastVelocity = signal(0);

  readonly isTriggered = this._isTriggered.asReadonly();
  readonly isActive = computed(() => !this.disabled() && this.config().enabled);

  readonly padColor = computed(() => this.config().color);
  readonly label = computed(() => this.config().label);
  readonly velocityOpacity = computed(() => this._lastVelocity() * 0.8 + 0.2);

  onPointerDown(event: PointerEvent): void {
    if (!this.isActive()) return;

    event.preventDefault();
    this.mouseDownTime = performance.now();

    // Capture pointer for reliable up events
    (event.target as Element).setPointerCapture(event.pointerId);
  }

  onPointerUp(event: PointerEvent): void {
    if (!this.isActive()) return;

    const velocity = this.calculateVelocity(event);
    this._lastVelocity.set(velocity);

    const triggerEvent: TriggerEvent = {
      padId: this.config().id,
      velocity,
      timestamp: performance.now(),
      inputType: event.pointerType as 'touch' | 'mouse'
    };

    this.playFeedback();
    this.triggered.emit(triggerEvent);
  }

  private playFeedback(): void {
    this._isTriggered.set(true);
    setTimeout(() => this._isTriggered.set(false), 150);
  }
}
```

## Performance Optimization

### Touch Event Handling
```typescript
// Prevent default touch behaviors
@HostListener('touchstart', ['$event'])
onTouchStart(event: TouchEvent): void {
  // Prevent scrolling and context menus
  event.preventDefault();
}

@HostListener('touchmove', ['$event'])
onTouchMove(event: TouchEvent): void {
  // Allow touch move for gesture recognition
  if (this.shouldAllowTouchMove(event)) {
    event.preventDefault();
  }
}
```

### Audio Performance
```typescript
// Pre-warm audio samples for immediate playback
async preloadSamples(): Promise<void> {
  const preloadPromises = this.pads().map(pad =>
    this.sampleManager.preloadSample(pad.sample.url)
  );

  await Promise.all(preloadPromises);
  this.isReady.set(true);
}

// Use audio buffer pooling for efficiency
private readonly audioBufferPool = new Map<string, AudioBuffer[]>();
```

## Testing Strategy

### Unit Tests
```typescript
describe('BeatPadComponent', () => {
  it('should calculate velocity from touch force', () => {
    const component = new BeatPadComponent();
    const mockTouchEvent = new TouchEvent('touchstart', {
      touches: [{ force: 0.8 } as Touch]
    });

    const velocity = component.calculateVelocity(mockTouchEvent);
    expect(velocity).toBeCloseTo(0.96, 2);
  });

  it('should emit trigger event with correct timing', fakeAsync(() => {
    const component = new BeatPadComponent();
    spyOn(component.triggered, 'emit');

    component.onPointerUp(new PointerEvent('pointerup'));
    tick();

    expect(component.triggered.emit).toHaveBeenCalledWith(
      jasmine.objectContaining({
        timestamp: jasmine.any(Number),
        velocity: jasmine.any(Number)
      })
    );
  }));
});
```

### E2E Tests
```typescript
test('should trigger samples with velocity on pad press', async ({ page }) => {
  await page.goto('/');

  // Monitor audio events
  const audioEvents: any[] = [];
  await page.exposeFunction('recordAudioEvent', (event: any) => {
    audioEvents.push(event);
  });

  // Trigger pad with force
  await page.locator('[data-testid="beat-pad-0"]').click({ force: true });

  // Verify audio was triggered
  await expect(audioEvents).toHaveLength(1);
  expect(audioEvents[0].velocity).toBeGreaterThan(0);
});
```

## Accessibility Features

### Keyboard Support
```typescript
@HostListener('keydown', ['$event'])
onKeyDown(event: KeyboardEvent): void {
  if (event.code === 'Enter' || event.code === 'Space') {
    event.preventDefault();
    this.triggerPad(0.8); // Standard velocity for keyboard
  }
}
```

### Screen Reader Support
```typescript
private announceToScreenReader(message: string): void {
  this.liveAnnouncer.announce(message, 'polite');
}

onPadTrigger(event: TriggerEvent): void {
  // Announce pad trigger for screen readers
  this.announceToScreenReader(
    `${this.config().label} triggered with ${Math.round(event.velocity * 100)}% velocity`
  );
}
```

## Common Patterns

### Sample Assignment
```typescript
assignSampleToPad(padIndex: number, sample: AudioSample): void {
  this.beatPadsStore.updatePad(padIndex, {
    sample,
    color: sample.category.color,
    label: sample.name.substring(0, 8) // Truncate for display
  });
}
```

### Batch Pad Updates
```typescript
loadDrumKit(kitConfig: DrumKitConfig): void {
  const padUpdates = kitConfig.samples.map((sample, index) => ({
    index,
    config: {
      id: `pad-${index}`,
      sample,
      color: sample.category.color,
      label: sample.displayName,
      volume: 1.0,
      pitch: 0,
      enabled: true
    }
  }));

  this.beatPadsStore.updateMultiplePads(padUpdates);
}
```

## Error Handling
```typescript
private handleTriggerError(error: Error, padId: string): void {
  this.logger.error('Pad trigger failed', { padId, error });

  // Show user feedback
  this.notificationService.showError(
    `Failed to play ${this.getPadLabel(padId)}. Check audio settings.`
  );

  // Attempt recovery
  this.attemptAudioRecovery();
}
```