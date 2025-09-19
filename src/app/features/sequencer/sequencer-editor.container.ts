import { Component, ChangeDetectionStrategy, inject, computed, signal, effect } from '@angular/core';
import { SequencerEditorComponent } from './sequencer-editor.component';
import { TransportBarComponent, TransportState } from '../../shared/components/transport-bar.component';
import { SimplePadGridComponent } from '../beat-pads/simple-pad-grid.component';
import { SequencerService } from '../../core/sequencer/sequencer.service';
import { AudioEngineService } from '../../core/audio/audio-engine.service';
import { PadPlayerService } from '../../core/audio/pad-player.service';

/**
 * Container component that integrates the sequencer with transport controls
 * Provides the wiring between SequencerEditorComponent, TransportBarComponent, and services
 */
@Component({
  selector: 'bf-sequencer-editor-container',
  template: `
    <div class="sequencer-container">
      <!-- Transport Bar -->
      <bf-transport-bar
        [transportState]="transportState()"
        [position]="'top'"
        [disabled]="!isAudioReady()"
        (play)="onPlay()"
        (stop)="onStop()"
        (record)="onRecord()"
        (bpmChange)="onBpmChange($event)"
        (swingChange)="onSwingChange($event)"
        (metronomeToggle)="onMetronomeToggle()"
        (metronomeVolumeChange)="onMetronomeVolumeChange($event)"
        (tapTempo)="onTapTempo()"
      />

      <!-- Error Display -->
      @if (errorMessage()) {
        <div class="error-banner bg-red-900 border border-red-700 text-red-200 p-3 mb-4">
          <div class="flex items-center justify-between">
            <div>
              <div class="font-semibold">Sequencer Error</div>
              <div class="text-sm">{{ errorMessage() }}</div>
            </div>
            <button
              class="text-red-200 hover:text-white"
              (click)="clearError()"
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        </div>
      }

      <!-- Audio Status -->
      @if (!isAudioReady()) {
        <div class="audio-status-banner bg-yellow-900 border border-yellow-700 text-yellow-200 p-3 mb-4">
          <div class="flex items-center gap-2">
            <div class="animate-spin rounded-full h-4 w-4 border-b-2 border-yellow-400"></div>
            <span>Initializing audio engine...</span>
          </div>
        </div>
      }

      <!-- Sequencer Editor -->
      <app-sequencer-editor />

      <!-- Recording Pad Grid -->
      @if (isRecording()) {
        <div class="recording-section bg-gray-800 border border-yellow-500 rounded-lg p-4 mt-4">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-lg font-semibold text-yellow-400">Recording Mode Active</h3>
            <div class="recording-indicator flex items-center gap-2">
              <div class="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
              <span class="text-sm text-yellow-300">Playing pads will record to current step</span>
            </div>
          </div>

          <bf-simple-pad-grid
            (padTriggered)="onPadTriggeredForRecording($event)"
            class="recording-pad-grid"
          ></bf-simple-pad-grid>

          <div class="recording-instructions mt-3 text-sm text-gray-400">
            <p>• Trigger pads to record into the current step position</p>
            <p>• Use transport controls above to start/stop playback</p>
            <p>• Recording automatically quantizes to the grid</p>
          </div>
        </div>
      }

      <!-- Status Bar -->
      <div class="status-bar mt-4 p-3 bg-gray-800 rounded-lg">
        <div class="flex items-center justify-between text-sm text-gray-400">
          <div class="flex items-center gap-4">
            <span>
              Current Step: {{ sequencerService.currentStep() + 1 }}/{{ sequencerService.masterLength() }}
            </span>
            <span>
              Active Tracks: {{ activeTracks().length }}
            </span>
            @if (sequencerService.soloedTracks().length > 0) {
              <span class="text-green-400">
                Solo: {{ sequencerService.soloedTracks().length }} tracks
              </span>
            }
          </div>

          <div class="flex items-center gap-4">
            @if (isRecording()) {
              <div class="flex items-center gap-2 text-red-400">
                <div class="w-2 h-2 bg-red-400 rounded-full animate-pulse"></div>
                <span>Recording</span>
              </div>
            }

            <div class="flex items-center gap-2">
              <div
                class="w-2 h-2 rounded-full"
                [class.bg-green-400]="isAudioReady()"
                [class.bg-red-400]="!isAudioReady()"
              ></div>
              <span>{{ isAudioReady() ? 'Audio Ready' : 'Audio Initializing' }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SequencerEditorComponent, TransportBarComponent, SimplePadGridComponent]
})
export class SequencerEditorContainerComponent {
  // Inject services
  readonly sequencerService = inject(SequencerService);
  readonly audioEngine = inject(AudioEngineService);
  readonly padPlayer = inject(PadPlayerService);

  // Internal state
  private readonly _isRecording = signal(false);
  private readonly _metronomeEnabled = signal(false);
  private readonly _metronomeVolume = signal(0.5);
  private readonly _errorMessage = signal<string | null>(null);

  // Computed properties
  readonly isAudioReady = computed(() =>
    this.audioEngine.isInitialized() && this.audioEngine.canPlay()
  );

  readonly isRecording = this._isRecording.asReadonly();
  readonly errorMessage = this._errorMessage.asReadonly();

  readonly activeTracks = computed(() =>
    this.sequencerService.tracks().filter(track => !track.muted)
  );

  readonly transportState = computed<TransportState>(() => ({
    isPlaying: this.sequencerService.isPlaying(),
    isRecording: this.isRecording(),
    bpm: this.sequencerService.bpm(),
    swing: this.sequencerService.swing().amount,
    metronomeEnabled: this._metronomeEnabled(),
    metronomeVolume: this._metronomeVolume()
  }));

  constructor() {
    this.initializeServices();
    this.setupSequencerIntegration();
    this.setupErrorHandling();
  }

  /**
   * Initialize required services
   */
  private async initializeServices(): Promise<void> {
    try {
      // Initialize audio engine if not already done
      if (!this.audioEngine.isInitialized()) {
        await this.audioEngine.initialize();
      }
    } catch (error) {
      console.error('Failed to initialize audio services:', error);
      this._errorMessage.set('Failed to initialize audio system. Please check your audio settings.');
    }
  }

  /**
   * Setup sequencer integration with pad player
   */
  private setupSequencerIntegration(): void {
    // Monitor sequencer step triggers and trigger pad samples
    effect(() => {
      const currentStepTriggers = this.sequencerService.currentStepTriggers();
      const isPlaying = this.sequencerService.isPlaying();

      if (isPlaying && currentStepTriggers.length > 0) {
        this.handleStepTriggers(currentStepTriggers);
      }
    });

    // Sync audio engine BPM with sequencer
    effect(() => {
      const bpm = this.sequencerService.bpm();
      this.audioEngine.setBpm(bpm);
    });
  }

  /**
   * Setup error handling
   */
  private setupErrorHandling(): void {
    // Monitor audio context state changes
    effect(() => {
      const audioContextState = this.audioEngine.audioContextState();
      if (audioContextState === 'suspended') {
        this._errorMessage.set('Audio is suspended. Click play to activate audio.');
      } else if (audioContextState === 'running' && this.errorMessage() === 'Audio is suspended. Click play to activate audio.') {
        this._errorMessage.set(null);
      }
    });
  }

  /**
   * Handle step triggers from sequencer
   */
  private async handleStepTriggers(triggers: Array<{ track: any; step: any }>): Promise<void> {
    for (const { track, step } of triggers) {
      try {
        // Map track to pad based on sample name
        const padId = this.mapTrackToPad(track);
        if (padId) {
          // Calculate velocity (convert from 0-127 to 0-1)
          const velocity = step.velocity / 127;

          // Trigger the pad
          await this.padPlayer.triggerPad(padId, velocity);
        }
      } catch (error) {
        console.warn(`Failed to trigger pad for track ${track.name}:`, error);
      }
    }
  }

  /**
   * Map sequencer track to pad ID
   */
  private mapTrackToPad(track: any): string | null {
    // Direct mapping using sample name as pad ID
    return track.sampleName || null;
  }

  /**
   * Handle pad triggers during recording
   */
  onPadTriggeredForRecording(event: { padId: string; velocity: number }): void {
    if (!this.isRecording() || !this.sequencerService.isPlaying()) {
      return;
    }

    // Find the track that matches this pad sample
    const track = this.sequencerService.getTrackBySampleName(event.padId);
    if (track) {
      // Record the pad hit at the current step
      this.sequencerService.recordPadTrigger(
        track.id,
        Math.round(event.velocity * 127)
      );

      console.log(`Recorded ${event.padId} on track ${track.id} at step ${this.sequencerService.currentStep()}`);
    } else {
      console.warn(`No track found for pad ${event.padId}`);
    }
  }

  // Transport control handlers
  async onPlay(): Promise<void> {
    try {
      // Ensure audio context is running
      if (this.audioEngine.audioContextState() === 'suspended') {
        await this.audioEngine.start();
      }

      // Start sequencer
      if (this.sequencerService.isPlaying()) {
        this.sequencerService.pause();
      } else {
        await this.sequencerService.play();
      }

      this._errorMessage.set(null);
    } catch (error) {
      console.error('Failed to start playback:', error);
      this._errorMessage.set('Failed to start playback. Please check your audio settings.');
    }
  }

  onStop(): void {
    try {
      this.sequencerService.stop();
      this._isRecording.set(false);
    } catch (error) {
      console.error('Failed to stop playback:', error);
    }
  }

  async onRecord(): Promise<void> {
    try {
      if (this._isRecording()) {
        // Stop recording
        this._isRecording.set(false);
      } else {
        // Start recording
        this._isRecording.set(true);
        // If not playing, start playback too
        if (!this.sequencerService.isPlaying()) {
          await this.onPlay();
        }
      }
    } catch (error) {
      console.error('Failed to toggle recording:', error);
      this._errorMessage.set('Failed to toggle recording.');
    }
  }

  onBpmChange(bpm: number): void {
    try {
      this.sequencerService.setBpm(bpm);
    } catch (error) {
      console.error('Failed to change BPM:', error);
    }
  }

  onSwingChange(swing: number): void {
    try {
      this.sequencerService.setSwing({ amount: swing });
    } catch (error) {
      console.error('Failed to change swing:', error);
    }
  }

  onMetronomeToggle(): void {
    this._metronomeEnabled.update(enabled => !enabled);
    // TODO: Implement actual metronome functionality
  }

  onMetronomeVolumeChange(volume: number): void {
    this._metronomeVolume.set(volume);
    // TODO: Update metronome volume
  }

  onTapTempo(): void {
    // The transport bar handles tap tempo calculation and emits the new BPM
    // This handler is just for any additional tap tempo feedback
    console.log('Tap tempo activated');
  }

  /**
   * Clear error message
   */
  clearError(): void {
    this._errorMessage.set(null);
  }
}