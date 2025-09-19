import { Component, ChangeDetectionStrategy, inject, signal, computed, effect } from '@angular/core';
import { TransportBarComponent, TransportState } from '../components/transport-bar.component';
import { AudioEngineService } from '../../core/audio/audio-engine.service';
import { SequencerService } from '../../core/sequencer/sequencer.service';
import { MetronomeService } from '../../core/audio/metronome.service';

/**
 * Container component that integrates TransportBarComponent with audio services.
 * Handles the coordination between UI state and audio engine operations.
 *
 * Features:
 * - Real-time transport state synchronization
 * - BPM changes with live audio tempo updates
 * - Metronome integration with audio-synchronized clicks
 * - Swing control for groove adjustment
 * - Recording state management
 * - Tap tempo with actual BPM changes
 */
@Component({
  selector: 'bf-transport-bar-container',
  template: `
    <bf-transport-bar
      [transportState]="transportState()"
      [position]="'bottom'"
      [disabled]="!canOperate()"
      (play)="onPlay()"
      (stop)="onStop()"
      (record)="onRecord()"
      (bpmChange)="onBpmChange($event)"
      (swingChange)="onSwingChange($event)"
      (metronomeToggle)="onMetronomeToggle()"
      (metronomeVolumeChange)="onMetronomeVolumeChange($event)"
      (tapTempo)="onTapTempo()"
    />
  `,
  imports: [TransportBarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TransportBarContainer {
  private readonly audioEngine = inject(AudioEngineService);
  private readonly sequencer = inject(SequencerService);
  private readonly metronome = inject(MetronomeService);

  // Internal state
  private readonly _isRecording = signal(false);

  // Computed transport state that combines all audio service states
  readonly transportState = computed<TransportState>(() => ({
    isPlaying: this.audioEngine.isPlaying() || this.sequencer.isPlaying(),
    isRecording: this._isRecording(),
    bpm: this.audioEngine.bpm(),
    swing: this.sequencer.swing().amount,
    metronomeEnabled: this.metronome.enabled(),
    metronomeVolume: this.metronome.volume()
  }));

  // Can operate when audio engine is initialized and ready
  readonly canOperate = computed(() =>
    this.audioEngine.isInitialized() && this.audioEngine.canPlay()
  );

  constructor() {
    this.setupEffects();
    this.initializeAudioEngine();
  }

  /**
   * Initialize audio engine if not already done
   */
  private async initializeAudioEngine(): Promise<void> {
    if (!this.audioEngine.isInitialized()) {
      try {
        await this.audioEngine.initialize();
      } catch (error) {
        console.error('Failed to initialize audio engine:', error);
      }
    }
  }

  /**
   * Handle play button click
   */
  async onPlay(): Promise<void> {
    if (!this.canOperate()) {
      await this.initializeAudioEngine();
      if (!this.canOperate()) return;
    }

    try {
      // Start both audio engine and sequencer
      await this.audioEngine.start();
      this.sequencer.play();

      // Schedule metronome if enabled
      if (this.metronome.enabled()) {
        this.scheduleMetronome();
      }
    } catch (error) {
      console.error('Failed to start playback:', error);
    }
  }

  /**
   * Handle stop button click
   */
  onStop(): void {
    try {
      this.audioEngine.stop();
      this.sequencer.stop();
      this.metronome.clearScheduledEvents();

      // Stop recording if active
      if (this._isRecording()) {
        this._isRecording.set(false);
      }
    } catch (error) {
      console.error('Failed to stop playback:', error);
    }
  }

  /**
   * Handle record button click
   */
  onRecord(): void {
    const isCurrentlyRecording = this._isRecording();

    if (isCurrentlyRecording) {
      // Stop recording
      this._isRecording.set(false);
      // TODO: Implement actual recording stop logic
      console.log('Recording stopped');
    } else {
      // Start recording
      this._isRecording.set(true);
      // TODO: Implement actual recording start logic
      console.log('Recording started');

      // Start playback if not already playing
      if (!this.transportState().isPlaying) {
        this.onPlay();
      }
    }
  }

  /**
   * Handle BPM change
   */
  onBpmChange(bpm: number): void {
    // Update both audio engine and sequencer
    this.audioEngine.setBpm(bpm);
    this.sequencer.setBpm(bpm);

    // Reschedule metronome if playing
    if (this.transportState().isPlaying && this.metronome.enabled()) {
      this.scheduleMetronome();
    }
  }

  /**
   * Handle swing change
   */
  onSwingChange(swing: number): void {
    this.sequencer.setSwing({
      amount: swing,
      enabled: swing > 0
    });
  }

  /**
   * Handle metronome toggle
   */
  onMetronomeToggle(): void {
    this.metronome.toggle();

    // If enabled and playing, schedule metronome
    if (this.metronome.enabled() && this.transportState().isPlaying) {
      this.scheduleMetronome();
    } else if (!this.metronome.enabled()) {
      this.metronome.clearScheduledEvents();
    }
  }

  /**
   * Handle metronome volume change
   */
  onMetronomeVolumeChange(volume: number): void {
    this.metronome.setVolume(volume);
  }

  /**
   * Handle tap tempo - this is handled by the TransportBarComponent
   * but we can add additional logic here if needed
   */
  onTapTempo(): void {
    // The TransportBarComponent already calculates and emits the BPM
    // This method is called in addition to the bpmChange event
    console.log('Tap tempo triggered');
  }

  /**
   * Schedule metronome clicks for the current bar
   */
  private scheduleMetronome(): void {
    if (!this.metronome.enabled()) return;

    const currentTime = this.audioEngine.getCurrentTime();
    const bpm = this.audioEngine.bpm();

    // Schedule clicks for the next bar
    this.metronome.scheduleNextBar(currentTime.toString(), bpm);
  }

  /**
   * Set up reactive effects
   */
  private setupEffects(): void {
    // Sync sequencer playback with audio engine
    effect(() => {
      const audioPlaying = this.audioEngine.isPlaying();
      const sequencerPlaying = this.sequencer.isPlaying();

      if (audioPlaying && !sequencerPlaying) {
        this.sequencer.play();
      } else if (!audioPlaying && sequencerPlaying) {
        this.sequencer.stop();
      }
    });

    // Sync BPM between services
    effect(() => {
      const audioBpm = this.audioEngine.bpm();
      const sequencerBpm = this.sequencer.bpm();

      if (audioBpm !== sequencerBpm) {
        this.sequencer.setBpm(audioBpm);
      }
    });

    // Schedule metronome when playback starts
    effect(() => {
      const isPlaying = this.transportState().isPlaying;
      const metronomeEnabled = this.metronome.enabled();

      if (isPlaying && metronomeEnabled) {
        // Small delay to ensure audio is fully started
        setTimeout(() => this.scheduleMetronome(), 100);
      }
    });

    // Clear metronome when playback stops
    effect(() => {
      const isPlaying = this.transportState().isPlaying;

      if (!isPlaying) {
        this.metronome.clearScheduledEvents();
      }
    });
  }
}