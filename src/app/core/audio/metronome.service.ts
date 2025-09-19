import { Injectable, signal, computed, effect, inject } from '@angular/core';
import * as Tone from 'tone';
import { AudioEngineService } from './audio-engine.service';

/**
 * Metronome service for providing audible click track with Tone.js
 * Provides sample-accurate timing synchronized with the audio transport
 */
@Injectable({
  providedIn: 'root'
})
export class MetronomeService {
  private readonly audioEngine = inject(AudioEngineService);

  // Signals for reactive state management
  private readonly _enabled = signal(false);
  private readonly _volume = signal(0.7);
  private readonly _highFreq = signal(1200); // Hz for downbeat
  private readonly _lowFreq = signal(800);   // Hz for other beats

  // Read-only computed signals
  readonly enabled = this._enabled.asReadonly();
  readonly volume = this._volume.asReadonly();

  // Audio components
  private oscillator?: Tone.Oscillator;
  private envelope?: Tone.AmplitudeEnvelope;
  private gain?: Tone.Gain;
  private scheduledEvents: number[] = [];

  constructor() {
    this.setupMetronome();
    this.setupEffects();
  }

  /**
   * Enable/disable the metronome
   */
  setEnabled(enabled: boolean): void {
    this._enabled.set(enabled);
  }

  /**
   * Set metronome volume (0.0 to 1.0)
   */
  setVolume(volume: number): void {
    const clampedVolume = Math.max(0, Math.min(1, volume));
    this._volume.set(clampedVolume);
  }

  /**
   * Toggle metronome on/off
   */
  toggle(): void {
    this.setEnabled(!this.enabled());
  }

  /**
   * Schedule metronome clicks for the next bar
   * Called by the transport system
   */
  scheduleNextBar(startTime: string, bpm: number, timeSignature: number = 4): void {
    if (!this.enabled() || !this.audioEngine.isInitialized()) return;

    this.clearScheduledEvents();

    const quarterNoteInterval = 60 / bpm; // seconds per quarter note

    for (let beat = 0; beat < timeSignature; beat++) {
      const clickTime = `${startTime} + ${beat * quarterNoteInterval}`;
      const isDownbeat = beat === 0;

      this.scheduleClick(clickTime, isDownbeat);
    }
  }

  /**
   * Schedule a single metronome click
   */
  private scheduleClick(time: string, isDownbeat: boolean = false): void {
    if (!this.oscillator || !this.envelope) return;

    const frequency = isDownbeat ? this._highFreq() : this._lowFreq();

    // Schedule frequency change
    this.oscillator.frequency.setValueAtTime(frequency, time);

    // Trigger envelope
    this.envelope.triggerAttackRelease('32n', time);
  }

  /**
   * Clear all scheduled metronome events
   */
  clearScheduledEvents(): void {
    // Cancel any scheduled events
    this.scheduledEvents.forEach(id => clearTimeout(id));
    this.scheduledEvents = [];
  }

  /**
   * Set up the metronome audio chain
   */
  private setupMetronome(): void {
    try {
      // Create oscillator for the click sound
      this.oscillator = new Tone.Oscillator({
        type: 'sine',
        frequency: this._highFreq()
      }).start();

      // Create envelope for shaping the click
      this.envelope = new Tone.AmplitudeEnvelope({
        attack: 0.001,
        decay: 0.1,
        sustain: 0,
        release: 0.1
      });

      // Create gain control
      this.gain = new Tone.Gain(this.volume());

      // Connect the audio chain
      this.oscillator.connect(this.envelope);
      this.envelope.connect(this.gain);

      // Connect to master gain if available
      const masterGain = this.audioEngine.getMasterGain();
      if (masterGain) {
        this.gain.connect(masterGain);
      } else {
        this.gain.toDestination();
      }
    } catch (error) {
      console.error('Failed to setup metronome:', error);
    }
  }

  /**
   * Set up reactive effects
   */
  private setupEffects(): void {
    // React to volume changes
    effect(() => {
      const volume = this.volume();
      if (this.gain) {
        this.gain.gain.setValueAtTime(volume, this.audioEngine.getCurrentTime());
      }
    });

    // React to enabled state changes
    effect(() => {
      const enabled = this.enabled();
      if (!enabled) {
        this.clearScheduledEvents();
      }
    });
  }

  /**
   * Dispose of metronome resources
   */
  dispose(): void {
    try {
      this.clearScheduledEvents();
      this.oscillator?.dispose();
      this.envelope?.dispose();
      this.gain?.dispose();
    } catch (error) {
      console.error('Error disposing metronome:', error);
    }
  }
}