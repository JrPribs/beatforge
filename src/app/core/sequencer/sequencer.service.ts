import { Injectable, signal, computed, effect } from '@angular/core';
import * as _ from 'lodash';

export interface SequencerStep {
  id: string;
  position: number;
  active: boolean;
  velocity: number; // 0-127
  probability: number; // 0-100
}

export interface SequencerPattern {
  id: string;
  name: string;
  length: number; // Number of steps (1-64)
  steps: SequencerStep[];
  trackId: string;
}

export interface SequencerTrack {
  id: string;
  name: string;
  sampleName: string;
  pattern: SequencerPattern;
  muted: boolean;
  soloed: boolean;
}

export interface QuantizeSettings {
  enabled: boolean;
  subdivision: number; // 1, 2, 4, 8, 16, 32
}

export interface SwingSettings {
  enabled: boolean;
  amount: number; // 0-100 (percentage)
  subdivision: number; // 8 or 16
}

export interface SequencerState {
  isPlaying: boolean;
  currentStep: number;
  bpm: number;
  tracks: SequencerTrack[];
  quantize: QuantizeSettings;
  swing: SwingSettings;
  masterLength: number; // Global pattern length
}

const DEFAULT_PATTERN_LENGTH = 16;
const DEFAULT_BPM = 120;
const MAX_TRACKS = 16;

@Injectable({
  providedIn: 'root'
})
export class SequencerService {
  // Core state
  private readonly _isPlaying = signal(false);
  private readonly _currentStep = signal(0);
  private readonly _bpm = signal(DEFAULT_BPM);
  private readonly _tracks = signal<SequencerTrack[]>([]);
  private readonly _masterLength = signal(DEFAULT_PATTERN_LENGTH);

  // Timing settings
  private readonly _quantize = signal<QuantizeSettings>({
    enabled: false,
    subdivision: 16
  });

  private readonly _swing = signal<SwingSettings>({
    enabled: false,
    amount: 50,
    subdivision: 16
  });

  // Computed state
  readonly isPlaying = this._isPlaying.asReadonly();
  readonly currentStep = this._currentStep.asReadonly();
  readonly bpm = this._bpm.asReadonly();
  readonly tracks = this._tracks.asReadonly();
  readonly masterLength = this._masterLength.asReadonly();
  readonly quantize = this._quantize.asReadonly();
  readonly swing = this._swing.asReadonly();

  // Computed derived values
  readonly stepInterval = computed(() => (60 / this.bpm()) / 4 * 1000); // milliseconds per 16th note
  readonly activeTracks = computed(() => this.tracks().filter(track => !track.muted));
  readonly soloedTracks = computed(() => this.tracks().filter(track => track.soloed));
  readonly playableTracks = computed(() => {
    const soloed = this.soloedTracks();
    return soloed.length > 0 ? soloed : this.activeTracks();
  });

  readonly currentStepTriggers = computed(() => {
    const currentPos = this.currentStep();
    return this.playableTracks()
      .map(track => {
        const step = track.pattern.steps.find(s =>
          s.position === currentPos &&
          s.active &&
          this.shouldTriggerStep(s)
        );
        return step ? { track, step } : null;
      })
      .filter(Boolean) as Array<{ track: SequencerTrack; step: SequencerStep }>;
  });

  // Playback timer
  private playbackTimer: number | null = null;

  constructor() {
    // Initialize with default tracks
    this.initializeDefaultTracks();

    // Auto-stop when reaching pattern end
    effect(() => {
      if (this.currentStep() >= this.masterLength() && this.isPlaying()) {
        this.stop();
      }
    });
  }

  /**
   * Initialize default drum tracks
   */
  private initializeDefaultTracks(): void {
    const defaultSamples = [
      'kick', 'snare', 'hihat-closed', 'hihat-open',
      'crash', 'ride', 'tom-high', 'tom-mid'
    ];

    const tracks = defaultSamples.map((sampleName, index) =>
      this.createTrack(`track-${index}`, sampleName.charAt(0).toUpperCase() + sampleName.slice(1), sampleName)
    );

    this._tracks.set(tracks);
  }

  /**
   * Create a new track
   */
  private createTrack(id: string, name: string, sampleName: string): SequencerTrack {
    return {
      id,
      name,
      sampleName,
      pattern: this.createEmptyPattern(id, name, this.masterLength()),
      muted: false,
      soloed: false
    };
  }

  /**
   * Create an empty pattern
   */
  private createEmptyPattern(trackId: string, name: string, length: number): SequencerPattern {
    const steps = _.range(length).map(position => ({
      id: `${trackId}-step-${position}`,
      position,
      active: false,
      velocity: 100,
      probability: 100
    }));

    return {
      id: `${trackId}-pattern`,
      name: `${name} Pattern`,
      length,
      steps,
      trackId
    };
  }

  /**
   * Check if a step should trigger based on probability
   */
  private shouldTriggerStep(step: SequencerStep): boolean {
    return Math.random() * 100 < step.probability;
  }

  /**
   * Start playback
   */
  play(): void {
    if (this._isPlaying()) return;

    this._isPlaying.set(true);
    this._currentStep.set(0);
    this.scheduleNextStep();
  }

  /**
   * Stop playback
   */
  stop(): void {
    this._isPlaying.set(false);
    this._currentStep.set(0);

    if (this.playbackTimer) {
      clearTimeout(this.playbackTimer);
      this.playbackTimer = null;
    }
  }

  /**
   * Pause playback
   */
  pause(): void {
    this._isPlaying.set(false);

    if (this.playbackTimer) {
      clearTimeout(this.playbackTimer);
      this.playbackTimer = null;
    }
  }

  /**
   * Resume playback
   */
  resume(): void {
    if (this._isPlaying()) return;

    this._isPlaying.set(true);
    this.scheduleNextStep();
  }

  /**
   * Schedule the next step
   */
  private scheduleNextStep(): void {
    if (!this._isPlaying()) return;

    const interval = this.getStepIntervalWithSwing();

    this.playbackTimer = window.setTimeout(() => {
      const nextStep = (this._currentStep() + 1) % this.masterLength();
      this._currentStep.set(nextStep);

      if (nextStep === 0 || this._isPlaying()) {
        this.scheduleNextStep();
      }
    }, interval);
  }

  /**
   * Get step interval adjusted for swing
   */
  private getStepIntervalWithSwing(): number {
    const baseInterval = this.stepInterval();

    if (!this.swing().enabled) return baseInterval;

    const swingAmount = this.swing().amount / 100;
    const currentPos = this._currentStep();
    const swingSubdivision = this.swing().subdivision;

    // Apply swing to off-beat steps
    const isOffBeat = swingSubdivision === 8
      ? currentPos % 2 === 1
      : currentPos % 4 === 2;

    if (isOffBeat) {
      return baseInterval * (1 + (swingAmount * 0.3)); // Max 30% delay
    }

    return baseInterval;
  }

  /**
   * Set BPM
   */
  setBpm(bpm: number): void {
    const clampedBpm = Math.max(60, Math.min(200, bpm));
    this._bpm.set(clampedBpm);
  }

  /**
   * Set master pattern length
   */
  setMasterLength(length: number): void {
    const clampedLength = Math.max(1, Math.min(64, length));
    this._masterLength.set(clampedLength);

    // Update all track patterns
    const updatedTracks = this.tracks().map(track => ({
      ...track,
      pattern: {
        ...track.pattern,
        length: clampedLength,
        steps: this.resizeSteps(track.pattern.steps, clampedLength, track.id)
      }
    }));

    this._tracks.set(updatedTracks);
  }

  /**
   * Resize steps array
   */
  private resizeSteps(currentSteps: SequencerStep[], newLength: number, trackId: string): SequencerStep[] {
    if (newLength === currentSteps.length) return currentSteps;

    if (newLength > currentSteps.length) {
      // Add new steps
      const additionalSteps = _.range(currentSteps.length, newLength).map(position => ({
        id: `${trackId}-step-${position}`,
        position,
        active: false,
        velocity: 100,
        probability: 100
      }));
      return [...currentSteps, ...additionalSteps];
    } else {
      // Remove excess steps
      return currentSteps.slice(0, newLength);
    }
  }

  /**
   * Toggle step
   */
  toggleStep(trackId: string, stepPosition: number): void {
    const tracks = this._tracks();
    const trackIndex = tracks.findIndex(t => t.id === trackId);

    if (trackIndex === -1) return;

    const track = tracks[trackIndex];
    const stepIndex = track.pattern.steps.findIndex(s => s.position === stepPosition);

    if (stepIndex === -1) return;

    const updatedSteps = [...track.pattern.steps];
    updatedSteps[stepIndex] = {
      ...updatedSteps[stepIndex],
      active: !updatedSteps[stepIndex].active
    };

    const updatedTracks = [...tracks];
    updatedTracks[trackIndex] = {
      ...track,
      pattern: {
        ...track.pattern,
        steps: updatedSteps
      }
    };

    this._tracks.set(updatedTracks);
  }

  /**
   * Set step velocity
   */
  setStepVelocity(trackId: string, stepPosition: number, velocity: number): void {
    const clampedVelocity = Math.max(0, Math.min(127, velocity));

    const tracks = this._tracks();
    const trackIndex = tracks.findIndex(t => t.id === trackId);

    if (trackIndex === -1) return;

    const track = tracks[trackIndex];
    const stepIndex = track.pattern.steps.findIndex(s => s.position === stepPosition);

    if (stepIndex === -1) return;

    const updatedSteps = [...track.pattern.steps];
    updatedSteps[stepIndex] = {
      ...updatedSteps[stepIndex],
      velocity: clampedVelocity
    };

    const updatedTracks = [...tracks];
    updatedTracks[trackIndex] = {
      ...track,
      pattern: {
        ...track.pattern,
        steps: updatedSteps
      }
    };

    this._tracks.set(updatedTracks);
  }

  /**
   * Set step probability
   */
  setStepProbability(trackId: string, stepPosition: number, probability: number): void {
    const clampedProbability = Math.max(0, Math.min(100, probability));

    const tracks = this._tracks();
    const trackIndex = tracks.findIndex(t => t.id === trackId);

    if (trackIndex === -1) return;

    const track = tracks[trackIndex];
    const stepIndex = track.pattern.steps.findIndex(s => s.position === stepPosition);

    if (stepIndex === -1) return;

    const updatedSteps = [...track.pattern.steps];
    updatedSteps[stepIndex] = {
      ...updatedSteps[stepIndex],
      probability: clampedProbability
    };

    const updatedTracks = [...tracks];
    updatedTracks[trackIndex] = {
      ...track,
      pattern: {
        ...track.pattern,
        steps: updatedSteps
      }
    };

    this._tracks.set(updatedTracks);
  }

  /**
   * Clear pattern for track
   */
  clearPattern(trackId: string): void {
    const tracks = this._tracks();
    const trackIndex = tracks.findIndex(t => t.id === trackId);

    if (trackIndex === -1) return;

    const track = tracks[trackIndex];
    const clearedSteps = track.pattern.steps.map(step => ({
      ...step,
      active: false
    }));

    const updatedTracks = [...tracks];
    updatedTracks[trackIndex] = {
      ...track,
      pattern: {
        ...track.pattern,
        steps: clearedSteps
      }
    };

    this._tracks.set(updatedTracks);
  }

  /**
   * Toggle track mute
   */
  toggleTrackMute(trackId: string): void {
    const tracks = this._tracks();
    const trackIndex = tracks.findIndex(t => t.id === trackId);

    if (trackIndex === -1) return;

    const updatedTracks = [...tracks];
    updatedTracks[trackIndex] = {
      ...updatedTracks[trackIndex],
      muted: !updatedTracks[trackIndex].muted
    };

    this._tracks.set(updatedTracks);
  }

  /**
   * Toggle track solo
   */
  toggleTrackSolo(trackId: string): void {
    const tracks = this._tracks();
    const trackIndex = tracks.findIndex(t => t.id === trackId);

    if (trackIndex === -1) return;

    const updatedTracks = [...tracks];
    updatedTracks[trackIndex] = {
      ...updatedTracks[trackIndex],
      soloed: !updatedTracks[trackIndex].soloed
    };

    this._tracks.set(updatedTracks);
  }

  /**
   * Set quantize settings
   */
  setQuantize(settings: Partial<QuantizeSettings>): void {
    this._quantize.update(current => ({ ...current, ...settings }));
  }

  /**
   * Set swing settings
   */
  setSwing(settings: Partial<SwingSettings>): void {
    this._swing.update(current => ({ ...current, ...settings }));
  }

  /**
   * Add new track
   */
  addTrack(name: string, sampleName: string): string | null {
    if (this.tracks().length >= MAX_TRACKS) {
      return null;
    }

    const trackId = `track-${Date.now()}`;
    const newTrack = this.createTrack(trackId, name, sampleName);

    this._tracks.update(tracks => [...tracks, newTrack]);

    return trackId;
  }

  /**
   * Remove track
   */
  removeTrack(trackId: string): void {
    this._tracks.update(tracks => tracks.filter(t => t.id !== trackId));
  }

  /**
   * Get current state snapshot
   */
  getState(): SequencerState {
    return {
      isPlaying: this.isPlaying(),
      currentStep: this.currentStep(),
      bpm: this.bpm(),
      tracks: this.tracks(),
      quantize: this.quantize(),
      swing: this.swing(),
      masterLength: this.masterLength()
    };
  }

  /**
   * Load state
   */
  loadState(state: Partial<SequencerState>): void {
    if (state.bpm !== undefined) this._bpm.set(state.bpm);
    if (state.tracks !== undefined) this._tracks.set(state.tracks);
    if (state.quantize !== undefined) this._quantize.set(state.quantize);
    if (state.swing !== undefined) this._swing.set(state.swing);
    if (state.masterLength !== undefined) this._masterLength.set(state.masterLength);

    // Always stop playback when loading state
    this.stop();
  }
}