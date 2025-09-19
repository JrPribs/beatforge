import { Component, ChangeDetectionStrategy, input, output, computed, signal, effect } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSliderModule } from '@angular/material/slider';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';

export interface TransportState {
  isPlaying: boolean;
  isRecording: boolean;
  bpm: number;
  swing: number;
  metronomeEnabled: boolean;
  metronomeVolume: number;
}

/**
 * Transport bar component providing audio transport controls with MPC-inspired design.
 *
 * Features:
 * - Play/Stop/Record controls with visual feedback
 * - BPM adjustment with tap tempo capability
 * - Swing parameter control (0-99%)
 * - Metronome toggle with volume control
 * - Responsive design for top/bottom positioning
 * - Full keyboard navigation and accessibility
 * - Material Design components with Tailwind styling
 *
 * @example
 * ```html
 * <bf-transport-bar
 *   [transportState]="currentState"
 *   [position]="'bottom'"
 *   [disabled]="false"
 *   (play)="onPlay()"
 *   (stop)="onStop()"
 *   (record)="onRecord()"
 *   (bpmChange)="onBpmChange($event)"
 *   (swingChange)="onSwingChange($event)"
 *   (metronomeToggle)="onMetronomeToggle()"
 *   (metronomeVolumeChange)="onMetronomeVolumeChange($event)"
 *   (tapTempo)="onTapTempo()"
 * />
 * ```
 */
@Component({
  selector: 'bf-transport-bar',
  template: `
    <div
      class="transport-bar"
      [class.transport-bar--top]="position() === 'top'"
      [class.transport-bar--bottom]="position() === 'bottom'"
      [class.transport-bar--disabled]="disabled()"
      role="toolbar"
      aria-label="Audio transport controls"
    >
      <!-- Main Transport Controls -->
      <div class="transport-controls" role="group" aria-label="Playback controls">
        <!-- Play/Stop Button -->
        <button
          mat-fab
          color="primary"
          class="transport-btn transport-btn--play"
          [disabled]="disabled()"
          [attr.aria-label]="playButtonLabel()"
          [attr.aria-pressed]="transportState().isPlaying"
          (click)="onPlayStopClick()"
        >
          <mat-icon>{{ transportState().isPlaying ? 'stop' : 'play_arrow' }}</mat-icon>
        </button>

        <!-- Record Button -->
        <button
          mat-fab
          color="warn"
          class="transport-btn transport-btn--record"
          [disabled]="disabled()"
          [class.recording]="transportState().isRecording"
          [attr.aria-label]="recordButtonLabel()"
          [attr.aria-pressed]="transportState().isRecording"
          (click)="onRecordClick()"
        >
          <mat-icon>{{ transportState().isRecording ? 'stop' : 'fiber_manual_record' }}</mat-icon>
        </button>
      </div>

      <!-- BPM Control -->
      <div class="bpm-control" role="group" aria-label="Tempo controls">
        <label class="control-label" for="bpm-slider">BPM</label>
        <div class="bpm-display-container">
          <div
            class="bpm-display"
            [attr.aria-label]="'Current tempo: ' + transportState().bpm + ' beats per minute'"
          >
            {{ transportState().bpm }}
          </div>
          <button
            mat-button
            class="tap-tempo-btn"
            [disabled]="disabled()"
            [attr.aria-label]="'Tap tempo. Current: ' + transportState().bpm + ' BPM'"
            (click)="onTapTempoClick()"
            matTooltip="Tap Tempo"
          >
            TAP
          </button>
        </div>
        <mat-slider
          id="bpm-slider"
          class="bpm-slider"
          [disabled]="disabled()"
          [min]="60"
          [max]="200"
          [step]="1"
          [attr.aria-label]="'Tempo control, ' + transportState().bpm + ' BPM'"
        >
          <input
            matSliderThumb
            [value]="transportState().bpm"
            (input)="onBpmSliderChange($event)"
          />
        </mat-slider>
      </div>

      <!-- Swing Control -->
      <div class="swing-control" role="group" aria-label="Swing control">
        <label class="control-label" for="swing-slider">Swing</label>
        <div class="swing-display">{{ swingDisplayValue() }}%</div>
        <mat-slider
          id="swing-slider"
          class="swing-slider"
          [disabled]="disabled()"
          [min]="0"
          [max]="99"
          [step]="1"
          [attr.aria-label]="'Swing amount, ' + swingDisplayValue() + ' percent'"
        >
          <input
            matSliderThumb
            [value]="transportState().swing"
            (input)="onSwingSliderChange($event)"
          />
        </mat-slider>
      </div>

      <!-- Metronome Control -->
      <div class="metronome-control" role="group" aria-label="Metronome controls">
        <mat-button-toggle
          class="metronome-toggle"
          [checked]="transportState().metronomeEnabled"
          [disabled]="disabled()"
          [attr.aria-label]="metronomeToggleLabel()"
          (change)="onMetronomeToggleChange()"
          matTooltip="Toggle Metronome"
        >
          <mat-icon>{{ transportState().metronomeEnabled ? 'volume_up' : 'volume_off' }}</mat-icon>
          <span class="metronome-label">Click</span>
        </mat-button-toggle>

        @if (transportState().metronomeEnabled) {
          <div class="metronome-volume">
            <label class="control-label sr-only" for="metronome-volume">Volume</label>
            <mat-slider
              id="metronome-volume"
              class="metronome-volume-slider"
              [disabled]="disabled()"
              [min]="0"
              [max]="1"
              [step]="0.01"
              [attr.aria-label]="'Metronome volume, ' + (transportState().metronomeVolume * 100) + ' percent'"
            >
              <input
                matSliderThumb
                [value]="transportState().metronomeVolume"
                (input)="onMetronomeVolumeChange($event)"
              />
            </mat-slider>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .transport-bar {
      @apply flex items-center gap-6 p-4 border-gray-600;
      @apply shadow-2xl backdrop-blur-md;
      background: linear-gradient(135deg,
        var(--mpc-medium) 0%,
        var(--mpc-dark) 50%,
        var(--mpc-medium) 100%);
      border-top: 1px solid rgba(255, 255, 255, 0.1);
      box-shadow:
        0 -4px 20px rgba(0, 0, 0, 0.3),
        inset 0 1px 0 rgba(255, 255, 255, 0.1);
      min-height: 80px;
    }

    .transport-bar--top {
      @apply border-b;
    }

    .transport-bar--bottom {
      @apply border-t;
    }

    .transport-bar--disabled {
      @apply opacity-50 pointer-events-none;
    }

    .transport-controls {
      @apply flex items-center gap-3;
    }

    .transport-btn {
      @apply w-14 h-14 transition-all duration-200;

      &:hover:not(:disabled) {
        @apply scale-105;
      }

      &:active:not(:disabled) {
        @apply scale-95;
      }
    }

    .transport-btn--play {
      @apply shadow-lg;

      mat-icon {
        @apply text-2xl;
      }
    }

    .transport-btn--record {
      @apply shadow-lg;

      &.recording {
        @apply animate-pulse;
        box-shadow: 0 0 20px rgba(244, 67, 54, 0.5);
      }

      mat-icon {
        @apply text-2xl;
      }
    }

    .bpm-control,
    .swing-control,
    .metronome-control {
      @apply flex flex-col gap-2 min-w-0;
    }

    .bpm-control {
      @apply min-w-[140px];
    }

    .swing-control {
      @apply min-w-[100px];
    }

    .metronome-control {
      @apply min-w-[120px];
    }

    .control-label {
      @apply text-sm font-medium text-gray-300 uppercase tracking-wide;
    }

    .bpm-display-container {
      @apply flex items-center gap-2;
    }

    .bpm-display,
    .swing-display {
      @apply text-xl font-mono font-bold text-white bg-gray-800 px-3 py-1;
      @apply rounded border border-gray-600 min-w-[3ch] text-center;
    }

    .bpm-display {
      @apply min-w-[4ch];
    }

    .tap-tempo-btn {
      @apply text-xs px-2 py-1 min-w-0 h-8;
      @apply text-white transition-all duration-200;
      background: var(--mpc-accent);
      border: 1px solid var(--mpc-accent-light);
      box-shadow: 0 2px 8px rgba(255, 107, 53, 0.3);

      &:hover {
        background: var(--mpc-accent-light);
        box-shadow: 0 4px 12px rgba(255, 107, 53, 0.4);
        transform: translateY(-1px);
      }

      &:active {
        background: var(--mpc-accent-dark);
        transform: translateY(0);
      }
    }

    .bpm-slider,
    .swing-slider {
      @apply w-full;
    }

    .metronome-toggle {
      @apply flex items-center gap-2 px-3 py-2 rounded;
      @apply transition-all duration-300;
      background: var(--mpc-light);
      border: 1px solid var(--mpc-lighter);
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);

      &:hover {
        background: var(--mpc-lighter);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
      }

      &[aria-pressed="true"] {
        background: var(--mpc-green);
        border: 1px solid #4caf50;
        color: white;
        box-shadow: 0 4px 15px rgba(102, 187, 106, 0.4);
      }

      mat-icon {
        @apply text-lg transition-all duration-200;
      }
    }

    .metronome-label {
      @apply text-sm font-medium;
    }

    .metronome-volume {
      @apply flex flex-col gap-1;
    }

    .metronome-volume-slider {
      @apply w-full;
    }

    .sr-only {
      @apply absolute w-px h-px p-0 -m-px overflow-hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }

    /* Responsive Design */
    @media (max-width: 768px) {
      .transport-bar {
        @apply flex-wrap gap-4 p-3;
        min-height: auto;
      }

      .transport-controls {
        @apply order-1 flex-shrink-0;
      }

      .bpm-control {
        @apply order-2 min-w-[120px];
      }

      .swing-control,
      .metronome-control {
        @apply order-3 min-w-[100px];
      }
    }

    @media (max-width: 480px) {
      .transport-bar {
        @apply gap-3 p-2;
      }

      .transport-btn {
        @apply w-12 h-12;

        mat-icon {
          @apply text-xl;
        }
      }

      .bpm-display,
      .swing-display {
        @apply text-lg px-2;
      }

      .control-label {
        @apply text-xs;
      }
    }
  `],
  imports: [
    MatButtonModule,
    MatIconModule,
    MatSliderModule,
    MatButtonToggleModule,
    MatTooltipModule
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'class': 'bf-transport-bar',
    '[class.position-top]': 'position() === "top"',
    '[class.position-bottom]': 'position() === "bottom"',
    '[class.disabled]': 'disabled()',
  }
})
export class TransportBarComponent {
  // Required inputs
  readonly transportState = input.required<TransportState>();

  // Optional inputs with defaults
  readonly position = input<'top' | 'bottom'>('bottom');
  readonly disabled = input<boolean>(false);

  // Outputs
  readonly play = output<void>();
  readonly stop = output<void>();
  readonly record = output<void>();
  readonly bpmChange = output<number>();
  readonly swingChange = output<number>();
  readonly metronomeToggle = output<void>();
  readonly metronomeVolumeChange = output<number>();
  readonly tapTempo = output<void>();

  // Internal state for tap tempo
  private readonly _tapTimes = signal<number[]>([]);
  private readonly _tapTimeoutId = signal<number | null>(null);

  // Computed properties
  readonly playButtonLabel = computed(() =>
    this.transportState().isPlaying ? 'Stop playback' : 'Start playback'
  );

  readonly recordButtonLabel = computed(() =>
    this.transportState().isRecording ? 'Stop recording' : 'Start recording'
  );

  readonly metronomeToggleLabel = computed(() =>
    this.transportState().metronomeEnabled ? 'Disable metronome' : 'Enable metronome'
  );

  readonly swingDisplayValue = computed(() =>
    Math.round(this.transportState().swing)
  );

  constructor() {
    // Clean up tap tempo timeout when component is destroyed
    effect((onCleanup) => {
      const timeoutId = this._tapTimeoutId();
      onCleanup(() => {
        if (timeoutId) {
          clearTimeout(timeoutId);
        }
      });
    });
  }

  onPlayStopClick(): void {
    if (this.disabled()) return;

    if (this.transportState().isPlaying) {
      this.stop.emit();
    } else {
      this.play.emit();
    }
  }

  onRecordClick(): void {
    if (this.disabled()) return;
    this.record.emit();
  }

  onBpmSliderChange(event: Event): void {
    if (this.disabled()) return;

    const target = event.target as HTMLInputElement;
    const bpm = parseInt(target.value, 10);
    if (!isNaN(bpm)) {
      this.bpmChange.emit(bpm);
    }
  }

  onSwingSliderChange(event: Event): void {
    if (this.disabled()) return;

    const target = event.target as HTMLInputElement;
    const swing = parseInt(target.value, 10);
    if (!isNaN(swing)) {
      this.swingChange.emit(swing);
    }
  }

  onMetronomeToggleChange(): void {
    if (this.disabled()) return;
    this.metronomeToggle.emit();
  }

  onMetronomeVolumeChange(event: Event): void {
    if (this.disabled()) return;

    const target = event.target as HTMLInputElement;
    const volume = parseFloat(target.value);
    if (!isNaN(volume)) {
      this.metronomeVolumeChange.emit(volume);
    }
  }

  onTapTempoClick(): void {
    if (this.disabled()) return;

    const now = performance.now();
    const tapTimes = [...this._tapTimes(), now];

    // Keep only the last 8 taps for tempo calculation
    if (tapTimes.length > 8) {
      tapTimes.shift();
    }

    this._tapTimes.set(tapTimes);

    // Clear timeout if exists
    const currentTimeout = this._tapTimeoutId();
    if (currentTimeout) {
      clearTimeout(currentTimeout);
    }

    // Set new timeout to reset tap times after 3 seconds of inactivity
    const timeoutId = setTimeout(() => {
      this._tapTimes.set([]);
      this._tapTimeoutId.set(null);
    }, 3000);

    this._tapTimeoutId.set(timeoutId);

    // Calculate BPM if we have at least 2 taps
    if (tapTimes.length >= 2) {
      const intervals = [];
      for (let i = 1; i < tapTimes.length; i++) {
        intervals.push(tapTimes[i] - tapTimes[i - 1]);
      }

      // Calculate average interval
      const avgInterval = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;

      // Convert to BPM (60000ms / avgInterval)
      const bpm = Math.round(60000 / avgInterval);

      // Constrain BPM to reasonable range
      const constrainedBpm = Math.max(60, Math.min(200, bpm));

      this.bpmChange.emit(constrainedBpm);
    }

    this.tapTempo.emit();
  }
}