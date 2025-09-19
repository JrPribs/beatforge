import {
  Component,
  ChangeDetectionStrategy,
  input,
  output,
  signal,
  computed,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { PadConfiguration, TriggerEvent, PadState } from './types';

@Component({
  selector: 'bf-pad-button',
  imports: [CommonModule],
  template: `
    <button
      class="relative w-12 h-12 rounded-lg border-2 transition-all duration-[120ms] transform-gpu
             focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2 focus:ring-offset-gray-900
             active:scale-95 select-none touch-manipulation
             disabled:opacity-50 disabled:cursor-not-allowed"
      [class]="buttonClasses()"
      [style.background-color]="backgroundColor()"
      [style.border-color]="borderColor()"
      [style.box-shadow]="boxShadow()"
      [disabled]="!isActive()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-pressed]="isTriggered()"
      [attr.data-pad-id]="config().id"
      (pointerdown)="onPointerDown($event)"
      (pointerup)="onPointerUp($event)"
      (pointercancel)="onPointerCancel($event)"
      (keydown)="onKeyDown($event)"
      (keyup)="onKeyUp($event)"
    >
      <!-- Main pad surface -->
      <div class="absolute inset-0 rounded-md overflow-hidden">
        <!-- Velocity indicator overlay -->
        <div
          class="absolute inset-0 bg-white transition-opacity duration-[120ms]"
          [style.opacity]="velocityOpacity()"
        ></div>

        <!-- Recording indicator -->
        @if (state() === 'recording') {
          <div class="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
        }
      </div>

      <!-- Pad content -->
      <div class="relative z-10 flex flex-col items-center justify-center h-full text-white text-xs font-medium">
        <!-- Label -->
        <span class="truncate max-w-full leading-tight">{{ displayLabel() }}</span>

        <!-- Sample indicator -->
        @if (config().sample) {
          <div class="w-1 h-1 bg-current rounded-full mt-0.5 opacity-70"></div>
        }
      </div>

      <!-- Ripple effect for touch feedback -->
      @if (showRipple()) {
        <div
          class="absolute inset-0 rounded-md bg-white animate-ping opacity-25 pointer-events-none"
          [style.animation-duration]="'120ms'"
        ></div>
      }
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.motion-reduce:transition-none]': 'true',
    '[class.motion-reduce:animate-none]': 'true',
  }
})
export class PadButtonComponent {
  // Inputs
  readonly config = input.required<PadConfiguration>();
  readonly state = input<PadState>('idle');
  readonly velocitySensitive = input<boolean>(true);
  readonly disabled = input<boolean>(false);

  // Outputs
  readonly triggered = output<TriggerEvent>();

  // Private state
  private readonly _isPressed = signal(false);
  private readonly _lastVelocity = signal(0);
  private readonly _showRipple = signal(false);
  private _pointerDownTime = 0;
  private _activePointerId: number | null = null;

  // Computed properties
  readonly isPressed = this._isPressed.asReadonly();
  readonly isActive = computed(() => !this.disabled() && this.config().enabled);
  readonly isTriggered = computed(() => this.state() === 'pressed' || this._isPressed());
  readonly showRipple = this._showRipple.asReadonly();

  readonly displayLabel = computed(() => {
    const label = this.config().label;
    return label.length > 6 ? label.substring(0, 6) : label;
  });

  readonly ariaLabel = computed(() => {
    const config = this.config();
    return `Pad ${config.id}: ${config.label}${config.sample ? ' - ' + config.sample.name : ''}`;
  });

  readonly velocityOpacity = computed(() => {
    if (!this.isTriggered()) return 0;
    return Math.max(this._lastVelocity() * 0.3, 0.1);
  });

  readonly backgroundColor = computed(() => {
    const baseColor = this.config().color || '#374151'; // gray-700 fallback

    if (!this.isActive()) {
      return this.adjustColorBrightness(baseColor, -0.6);
    }

    if (this.isTriggered()) {
      return this.adjustColorBrightness(baseColor, 0.3);
    }

    return baseColor;
  });

  readonly borderColor = computed(() => {
    const baseColor = this.config().color || '#374151';

    if (!this.isActive()) {
      return this.adjustColorBrightness(baseColor, -0.4);
    }

    if (this.isTriggered()) {
      return this.adjustColorBrightness(baseColor, 0.5);
    }

    return this.adjustColorBrightness(baseColor, 0.2);
  });

  readonly boxShadow = computed(() => {
    if (!this.isActive()) {
      return 'inset 0 2px 4px rgba(0, 0, 0, 0.3)';
    }

    if (this.isTriggered()) {
      return 'inset 0 1px 2px rgba(0, 0, 0, 0.2), 0 0 8px rgba(255, 255, 255, 0.2)';
    }

    return '0 2px 4px rgba(0, 0, 0, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1)';
  });

  readonly buttonClasses = computed(() => {
    const classes = [];

    if (this.isTriggered()) {
      classes.push('brightness-110');
    }

    if (this.state() === 'recording') {
      classes.push('ring-2 ring-red-500 ring-opacity-50');
    }

    return classes.join(' ');
  });

  onPointerDown(event: PointerEvent): void {
    if (!this.isActive() || this._activePointerId !== null) return;

    event.preventDefault();
    this._activePointerId = event.pointerId;
    this._pointerDownTime = performance.now();
    this._isPressed.set(true);

    // Capture pointer for reliable up events
    (event.target as Element).setPointerCapture(event.pointerId);
  }

  onPointerUp(event: PointerEvent): void {
    if (!this.isActive() || event.pointerId !== this._activePointerId) return;

    this._activePointerId = null;
    this._isPressed.set(false);

    const velocity = this.calculateVelocity(event);
    this._lastVelocity.set(velocity);

    this.triggerPad(velocity, this.getInputType(event));
    this.playVisualFeedback();
  }

  onPointerCancel(event: PointerEvent): void {
    if (event.pointerId === this._activePointerId) {
      this._activePointerId = null;
      this._isPressed.set(false);
    }
  }

  onKeyDown(event: KeyboardEvent): void {
    if (!this.isActive()) return;

    if ((event.code === 'Enter' || event.code === 'Space') && !this._isPressed()) {
      event.preventDefault();
      this._isPressed.set(true);
      this._pointerDownTime = performance.now();
    }
  }

  onKeyUp(event: KeyboardEvent): void {
    if (!this.isActive() || !this._isPressed()) return;

    if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      this._isPressed.set(false);

      const velocity = 0.8; // Standard velocity for keyboard input
      this._lastVelocity.set(velocity);

      this.triggerPad(velocity, 'keyboard');
      this.playVisualFeedback();
    }
  }

  private triggerPad(velocity: number, inputType: TriggerEvent['inputType']): void {
    const triggerEvent: TriggerEvent = {
      padId: this.config().id,
      velocity,
      timestamp: performance.now(),
      inputType
    };

    this.triggered.emit(triggerEvent);
  }

  private calculateVelocity(event: PointerEvent): number {
    if (!this.velocitySensitive()) {
      return 0.8;
    }

    if (event.pointerType === 'touch') {
      return this.calculateTouchVelocity(event);
    } else {
      return this.calculateMouseVelocity();
    }
  }

  private calculateTouchVelocity(event: PointerEvent): number {
    // For touch events, we can use pressure if available
    if (event.pressure > 0) {
      return Math.min(event.pressure * 1.2, 1);
    }

    // Fallback: Use touch timing
    const touchDuration = performance.now() - this._pointerDownTime;
    if (touchDuration < 50) {
      return 0.9;
    } else if (touchDuration < 100) {
      return 0.7;
    } else {
      return 0.5;
    }
  }

  private calculateMouseVelocity(): number {
    const clickDuration = performance.now() - this._pointerDownTime;

    if (clickDuration < 50) {
      return 0.9; // Fast click = high velocity
    } else if (clickDuration < 100) {
      return 0.7; // Medium click
    } else {
      return 0.5; // Slow click = low velocity
    }
  }

  private getInputType(event: PointerEvent): TriggerEvent['inputType'] {
    return event.pointerType === 'touch' ? 'touch' : 'mouse';
  }

  private playVisualFeedback(): void {
    this._showRipple.set(true);

    // Remove ripple after animation
    setTimeout(() => {
      this._showRipple.set(false);
    }, 120);
  }

  private adjustColorBrightness(hex: string, factor: number): string {
    // Remove # if present
    hex = hex.replace('#', '');

    // Parse RGB values
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);

    // Adjust brightness
    const newR = Math.max(0, Math.min(255, Math.round(r + (255 - r) * factor)));
    const newG = Math.max(0, Math.min(255, Math.round(g + (255 - g) * factor)));
    const newB = Math.max(0, Math.min(255, Math.round(b + (255 - b) * factor)));

    // Convert back to hex
    return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
  }
}
