import { Component, ChangeDetectionStrategy, input, output, computed, signal, effect, ElementRef, inject } from '@angular/core';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DOCUMENT } from '@angular/common';

export interface OnboardingStep {
  id: string;
  title: string;
  content: string;
  targetSelector?: string;
  position: 'top' | 'bottom' | 'left' | 'right' | 'center';
  showSkip?: boolean;
  action?: {
    label: string;
    callback: () => void;
  };
}

/**
 * Onboarding overlay component providing guided tour functionality for BeatForge.
 *
 * Features:
 * - Interactive step-by-step tour with spotlight highlighting
 * - Flexible positioning system for callouts and overlays
 * - Keyboard navigation support (arrow keys, escape)
 * - Progress tracking with visual indicators
 * - Skip functionality for experienced users
 * - Responsive design adapting to screen sizes
 * - Accessibility features with screen reader support
 * - Custom action buttons for interactive demonstrations
 *
 * @example
 * ```html
 * <bf-onboarding-overlay
 *   [isVisible]="showOnboarding"
 *   [steps]="onboardingSteps"
 *   [currentStep]="currentStepIndex"
 *   [allowSkip]="true"
 *   (stepChange)="onStepChange($event)"
 *   (complete)="onOnboardingComplete()"
 *   (skip)="onOnboardingSkip()"
 *   (close)="onOnboardingClose()"
 * />
 * ```
 */
@Component({
  selector: 'bf-onboarding-overlay',
  template: `
    @if (isVisible()) {
      <div
        class="onboarding-overlay"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="'step-title-' + currentStep()"
        [attr.aria-describedby]="'step-content-' + currentStep()"
        (keydown)="onKeyDown($event)"
        tabindex="-1"
        #overlayElement
      >
        <!-- Background dimmer with spotlight -->
        <div class="overlay-backdrop" [style.mask]="spotlightMask()">
          <div class="backdrop-content"></div>
        </div>

        <!-- Step content card -->
        <div
          class="step-card"
          [class.step-card--center]="currentStepData()?.position === 'center'"
          [class.step-card--top]="currentStepData()?.position === 'top'"
          [class.step-card--bottom]="currentStepData()?.position === 'bottom'"
          [class.step-card--left]="currentStepData()?.position === 'left'"
          [class.step-card--right]="currentStepData()?.position === 'right'"
          [style.transform]="cardTransform()"
        >
          <!-- Header -->
          <div class="step-header">
            <div class="step-info">
              <h2 [id]="'step-title-' + currentStep()" class="step-title">
                {{ currentStepData()?.title }}
              </h2>
              <div class="step-counter" aria-label="Step {{ currentStep() + 1 }} of {{ steps().length }}">
                {{ currentStep() + 1 }} / {{ steps().length }}
              </div>
            </div>

            <button
              mat-icon-button
              class="close-btn"
              aria-label="Close onboarding"
              (click)="onCloseClick()"
              matTooltip="Close tour"
            >
              <mat-icon>close</mat-icon>
            </button>
          </div>

          <!-- Progress bar -->
          <mat-progress-bar
            class="step-progress"
            mode="determinate"
            [value]="progressPercentage()"
            [attr.aria-label]="'Progress: ' + progressPercentage() + ' percent complete'"
          ></mat-progress-bar>

          <!-- Content -->
          <div class="step-content">
            <p [id]="'step-content-' + currentStep()" class="content-text">
              {{ currentStepData()?.content }}
            </p>

            @if (currentStepData()?.action) {
              <button
                mat-stroked-button
                color="primary"
                class="action-btn"
                (click)="onActionClick()"
                [attr.aria-label]="currentStepData()?.action?.label"
              >
                {{ currentStepData()?.action?.label }}
              </button>
            }
          </div>

          <!-- Navigation -->
          <div class="step-navigation">
            <div class="nav-left">
              @if (allowSkip() && currentStepData()?.showSkip !== false) {
                <button
                  mat-button
                  class="skip-btn"
                  (click)="onSkipClick()"
                  aria-label="Skip tour"
                >
                  Skip Tour
                </button>
              }
            </div>

            <div class="nav-right">
              <button
                mat-button
                class="prev-btn"
                [disabled]="currentStep() === 0"
                (click)="onPreviousClick()"
                aria-label="Previous step"
              >
                <mat-icon>chevron_left</mat-icon>
                Previous
              </button>

              <button
                mat-button
                color="primary"
                class="next-btn"
                (click)="onNextClick()"
                [attr.aria-label]="isLastStep() ? 'Finish tour' : 'Next step'"
              >
                {{ isLastStep() ? 'Finish' : 'Next' }}
                @if (!isLastStep()) {
                  <mat-icon>chevron_right</mat-icon>
                }
              </button>
            </div>
          </div>
        </div>

        <!-- Spotlight indicator (optional arrow/pointer) -->
        @if (spotlightElement() && currentStepData()?.position !== 'center') {
          <div
            class="spotlight-pointer"
            [class.pointer--top]="currentStepData()?.position === 'bottom'"
            [class.pointer--bottom]="currentStepData()?.position === 'top'"
            [class.pointer--left]="currentStepData()?.position === 'right'"
            [class.pointer--right]="currentStepData()?.position === 'left'"
            [style.transform]="pointerTransform()"
          >
            <div class="pointer-arrow"></div>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .onboarding-overlay {
      @apply fixed inset-0 z-50 flex items-center justify-center;
      @apply outline-none;
    }

    .overlay-backdrop {
      @apply absolute inset-0 pointer-events-none;
      mask-composite: subtract;
    }

    .backdrop-content {
      @apply w-full h-full bg-black bg-opacity-75;
      @apply transition-all duration-300 ease-in-out;
    }

    .step-card {
      @apply relative z-10 bg-white dark:bg-gray-800 rounded-lg shadow-2xl;
      @apply max-w-md w-full mx-4 p-0 overflow-hidden;
      @apply transform transition-all duration-300 ease-out;
      @apply border border-gray-200 dark:border-gray-700;
      animation: slideIn 0.3s ease-out;
    }

    .step-card--center {
      @apply relative;
    }

    .step-card--top {
      @apply absolute;
      top: calc(var(--target-top) + var(--target-height) + 16px);
      left: var(--target-left);
    }

    .step-card--bottom {
      @apply absolute;
      bottom: calc(100vh - var(--target-top) + 16px);
      left: var(--target-left);
    }

    .step-card--left {
      @apply absolute;
      top: var(--target-top);
      right: calc(100vw - var(--target-left) + 16px);
    }

    .step-card--right {
      @apply absolute;
      top: var(--target-top);
      left: calc(var(--target-left) + var(--target-width) + 16px);
    }

    .step-header {
      @apply flex items-start justify-between p-4 pb-2;
    }

    .step-info {
      @apply flex-1 mr-2;
    }

    .step-title {
      @apply text-xl font-semibold text-gray-900 dark:text-white mb-1;
    }

    .step-counter {
      @apply text-sm text-gray-500 dark:text-gray-400 font-medium;
    }

    .close-btn {
      @apply flex-shrink-0 text-gray-400 hover:text-gray-600;
      @apply dark:text-gray-500 dark:hover:text-gray-300;
    }

    .step-progress {
      @apply mx-4;
    }

    .step-content {
      @apply p-4 pt-3;
    }

    .content-text {
      @apply text-gray-700 dark:text-gray-300 leading-relaxed mb-4;
    }

    .action-btn {
      @apply w-full mb-2;
    }

    .step-navigation {
      @apply flex items-center justify-between p-4 pt-0;
      @apply border-t border-gray-100 dark:border-gray-700;
    }

    .nav-left,
    .nav-right {
      @apply flex items-center gap-2;
    }

    .nav-right {
      @apply ml-auto;
    }

    .skip-btn {
      @apply text-gray-500 hover:text-gray-700;
      @apply dark:text-gray-400 dark:hover:text-gray-200;
    }

    .prev-btn,
    .next-btn {
      @apply flex items-center gap-1;
    }

    .prev-btn[disabled] {
      @apply opacity-50 pointer-events-none;
    }

    .spotlight-pointer {
      @apply absolute z-20 pointer-events-none;
    }

    .pointer-arrow {
      @apply w-4 h-4 bg-white dark:bg-gray-800 rotate-45;
      @apply border border-gray-200 dark:border-gray-700;
    }

    .pointer--top .pointer-arrow {
      @apply border-r-0 border-b-0;
    }

    .pointer--bottom .pointer-arrow {
      @apply border-l-0 border-t-0;
    }

    .pointer--left .pointer-arrow {
      @apply border-t-0 border-r-0;
    }

    .pointer--right .pointer-arrow {
      @apply border-b-0 border-l-0;
    }

    @keyframes slideIn {
      from {
        @apply opacity-0 scale-95 translate-y-4;
      }
      to {
        @apply opacity-100 scale-100 translate-y-0;
      }
    }

    /* Responsive Design */
    @media (max-width: 768px) {
      .step-card {
        @apply max-w-sm mx-2;
      }

      .step-card--top,
      .step-card--bottom,
      .step-card--left,
      .step-card--right {
        @apply relative;
        top: auto !important;
        left: auto !important;
        right: auto !important;
        bottom: auto !important;
      }

      .step-header {
        @apply p-3 pb-2;
      }

      .step-content {
        @apply p-3;
      }

      .step-navigation {
        @apply p-3 pt-0 flex-col gap-3;
      }

      .nav-left,
      .nav-right {
        @apply w-full justify-center;
      }

      .spotlight-pointer {
        @apply hidden;
      }
    }

    /* Dark mode adjustments */
    @media (prefers-color-scheme: dark) {
      .step-card {
        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.8);
      }
    }

    /* High contrast mode support */
    @media (prefers-contrast: high) {
      .step-card {
        @apply border-2 border-gray-900 dark:border-gray-100;
      }

      .content-text {
        @apply text-gray-900 dark:text-gray-100;
      }
    }

    /* Reduced motion support */
    @media (prefers-reduced-motion: reduce) {
      .step-card {
        animation: none;
        transition: none;
      }

      .backdrop-content {
        transition: none;
      }
    }
  `],
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTooltipModule
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'class': 'bf-onboarding-overlay',
    '[style.display]': 'isVisible() ? "block" : "none"',
  }
})
export class OnboardingOverlayComponent {
  private readonly document = inject(DOCUMENT);
  private readonly elementRef = inject(ElementRef);

  // Required inputs
  readonly isVisible = input.required<boolean>();
  readonly steps = input.required<OnboardingStep[]>();

  // Optional inputs with defaults
  readonly currentStep = input<number>(0);
  readonly allowSkip = input<boolean>(true);

  // Outputs
  readonly stepChange = output<number>();
  readonly complete = output<void>();
  readonly skip = output<void>();
  readonly close = output<void>();

  // Internal state
  private readonly _spotlightElement = signal<Element | null>(null);
  private readonly _targetBounds = signal<DOMRect | null>(null);

  // Computed properties
  readonly currentStepData = computed(() => this.steps()[this.currentStep()]);

  readonly isLastStep = computed(() => this.currentStep() === this.steps().length - 1);

  readonly progressPercentage = computed(() =>
    Math.round(((this.currentStep() + 1) / this.steps().length) * 100)
  );

  readonly spotlightElement = this._spotlightElement.asReadonly();

  readonly spotlightMask = computed(() => {
    const bounds = this._targetBounds();
    if (!bounds) return 'none';

    const { left, top, width, height } = bounds;
    const padding = 8;

    return `
      radial-gradient(
        ellipse at ${left + width / 2}px ${top + height / 2}px,
        transparent ${Math.max(width, height) / 2 + padding}px,
        black ${Math.max(width, height) / 2 + padding + 4}px
      )
    `;
  });

  readonly cardTransform = computed(() => {
    const bounds = this._targetBounds();
    const position = this.currentStepData()?.position;

    if (!bounds || position === 'center') {
      return 'none';
    }

    // Use CSS custom properties for positioning
    this.document.documentElement.style.setProperty('--target-top', `${bounds.top}px`);
    this.document.documentElement.style.setProperty('--target-left', `${bounds.left}px`);
    this.document.documentElement.style.setProperty('--target-width', `${bounds.width}px`);
    this.document.documentElement.style.setProperty('--target-height', `${bounds.height}px`);

    return 'none';
  });

  readonly pointerTransform = computed(() => {
    const bounds = this._targetBounds();
    const position = this.currentStepData()?.position;

    if (!bounds || position === 'center') {
      return 'translate(-50%, -50%)';
    }

    const { left, top, width, height } = bounds;
    let x = left + width / 2;
    let y = top + height / 2;

    switch (position) {
      case 'top':
        y = top + height + 8;
        break;
      case 'bottom':
        y = top - 8;
        break;
      case 'left':
        x = left + width + 8;
        break;
      case 'right':
        x = left - 8;
        break;
    }

    return `translate(${x}px, ${y}px) translate(-50%, -50%)`;
  });

  constructor() {
    // Update spotlight when step changes
    effect(() => {
      const stepData = this.currentStepData();
      const isVisible = this.isVisible();

      if (!isVisible || !stepData?.targetSelector) {
        this._spotlightElement.set(null);
        this._targetBounds.set(null);
        return;
      }

      // Wait for next tick to ensure DOM is updated
      setTimeout(() => {
        const element = this.document.querySelector(stepData.targetSelector!);
        this._spotlightElement.set(element);

        if (element) {
          const bounds = element.getBoundingClientRect();
          this._targetBounds.set(bounds);

          // Scroll element into view if needed
          element.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
            inline: 'center'
          });
        }
      });
    });

    // Focus overlay when visible
    effect(() => {
      if (this.isVisible()) {
        setTimeout(() => {
          const overlayElement = this.elementRef.nativeElement.querySelector('.onboarding-overlay');
          overlayElement?.focus();
        });
      }
    });
  }

  onKeyDown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        this.onCloseClick();
        break;
      case 'ArrowRight':
      case 'ArrowDown':
        event.preventDefault();
        if (!this.isLastStep()) {
          this.onNextClick();
        }
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        event.preventDefault();
        if (this.currentStep() > 0) {
          this.onPreviousClick();
        }
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.onNextClick();
        break;
    }
  }

  onPreviousClick(): void {
    if (this.currentStep() > 0) {
      this.stepChange.emit(this.currentStep() - 1);
    }
  }

  onNextClick(): void {
    if (this.isLastStep()) {
      this.complete.emit();
    } else {
      this.stepChange.emit(this.currentStep() + 1);
    }
  }

  onSkipClick(): void {
    this.skip.emit();
  }

  onCloseClick(): void {
    this.close.emit();
  }

  onActionClick(): void {
    const action = this.currentStepData()?.action;
    if (action?.callback) {
      action.callback();
    }
  }
}