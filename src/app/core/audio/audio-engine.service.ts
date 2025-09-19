import { Injectable, inject, signal, computed, effect } from '@angular/core';
import * as Tone from 'tone';
import {
  AudioEngineConfig,
  AudioPerformanceMetrics,
  AudioContextState,
  TransportState
} from './types';
import { AudioErrorHandlerService } from './audio-error-handler.service';

/**
 * Audio engine error class for specific audio-related errors
 */
export class AudioEngineError extends Error {
  constructor(message: string, public override readonly cause?: Error) {
    super(message);
    this.name = 'AudioEngineError';
  }
}

/**
 * Main audio engine service using Tone.js for audio processing and transport.
 * Manages the global audio context, master routing, and performance monitoring.
 *
 * Features:
 * - Low-latency audio setup (target ≤20ms desktop, ≤35ms tablet)
 * - Tone.js Transport integration for sample-accurate timing
 * - Master gain and routing control
 * - Audio performance monitoring
 * - Error recovery and context management
 */
@Injectable({
  providedIn: 'root'
})
export class AudioEngineService {
  private readonly errorHandler = inject(AudioErrorHandlerService);

  // Signals for reactive state management
  private readonly _isInitialized = signal(false);
  private readonly _isPlaying = signal(false);
  private readonly _masterVolume = signal(0.8);
  private readonly _bpm = signal(120);
  private readonly _isRecording = signal(false);
  private readonly _audioContextState = signal<AudioContextState>('suspended');

  // Computed signals
  readonly isInitialized = this._isInitialized.asReadonly();
  readonly isPlaying = this._isPlaying.asReadonly();
  readonly masterVolume = this._masterVolume.asReadonly();
  readonly bpm = this._bpm.asReadonly();
  readonly isRecording = this._isRecording.asReadonly();
  readonly audioContextState = this._audioContextState.asReadonly();
  readonly canPlay = computed(() =>
    this.isInitialized() && this.audioContextState() === 'running'
  );

  // Audio nodes and components
  private masterGain?: Tone.Gain;
  private limiter?: Tone.Limiter;
  private analyzer?: Tone.Analyser;

  // Performance monitoring
  private performanceMetrics = signal<AudioPerformanceMetrics>({
    latency: 0,
    bufferUnderruns: 0,
    cpuUsage: 0,
    memoryUsage: 0
  });

  // Configuration
  private readonly config: AudioEngineConfig = {
    sampleRate: 44100,
    bufferSize: 128, // Small buffer for low latency
    lookAhead: 0.02, // 20ms lookahead
    updateInterval: 0.01 // 10ms update interval
  };

  constructor() {
    this.setupEffects();
  }

  /**
   * Initialize the audio engine and Tone.js
   */
  async initialize(): Promise<void> {
    try {
      // Check audio permissions first
      await this.errorHandler.checkAudioPermissions();

      // Configure Tone.js for low latency
      await this.configureToneJs();

      // Set up master audio routing
      this.setupMasterRouting();

      // Start performance monitoring
      this.startPerformanceMonitoring();

      this._isInitialized.set(true);

      console.log('Audio Engine initialized successfully');
    } catch (error) {
      const strategies = this.errorHandler.handleAudioContextError(error as Error, Tone.getContext() as any);
      console.error('Failed to initialize audio engine:', error);
      throw new AudioEngineError('Failed to initialize audio engine', error as Error);
    }
  }

  /**
   * Start audio transport and playback
   */
  async start(): Promise<void> {
    try {
      await this.ensureAudioContext();

      if (!Tone.getTransport().state || Tone.getTransport().state === 'stopped') {
        Tone.getTransport().start();
      }

      this._isPlaying.set(true);
    } catch (error) {
      console.error('Failed to start audio transport:', error);
      throw new AudioEngineError('Failed to start audio transport', error as Error);
    }
  }

  /**
   * Stop audio transport and playback
   */
  stop(): void {
    try {
      Tone.getTransport().stop();
      this._isPlaying.set(false);
    } catch (error) {
      console.error('Failed to stop audio transport:', error);
    }
  }

  /**
   * Pause audio transport
   */
  pause(): void {
    try {
      Tone.getTransport().pause();
      this._isPlaying.set(false);
    } catch (error) {
      console.error('Failed to pause audio transport:', error);
    }
  }

  /**
   * Set master volume (0.0 to 1.0)
   */
  setMasterVolume(volume: number): void {
    const clampedVolume = Math.max(0, Math.min(1, volume));
    this._masterVolume.set(clampedVolume);
  }

  /**
   * Set BPM (beats per minute)
   */
  setBpm(bpm: number): void {
    const clampedBpm = Math.max(60, Math.min(200, bpm));
    this._bpm.set(clampedBpm);
    Tone.getTransport().bpm.value = clampedBpm;
  }

  /**
   * Get current audio time from Tone.js
   */
  getCurrentTime(): number {
    return Tone.now();
  }

  /**
   * Get current transport time
   */
  getTransportTime(): string {
    return Tone.getTransport().position.toString();
  }

  /**
   * Schedule a callback at a specific time
   */
  scheduleCallback(callback: () => void, time: number): void {
    Tone.getTransport().schedule(callback, time);
  }

  /**
   * Cancel all scheduled events
   */
  cancelAllScheduled(): void {
    Tone.getTransport().cancel();
  }

  /**
   * Get performance metrics
   */
  getPerformanceMetrics(): AudioPerformanceMetrics {
    return this.performanceMetrics();
  }

  /**
   * Dispose of audio resources
   */
  dispose(): void {
    try {
      this.stop();
      this.masterGain?.dispose();
      this.limiter?.dispose();
      this.analyzer?.dispose();
      Tone.getTransport().dispose();
      this._isInitialized.set(false);
    } catch (error) {
      console.error('Error disposing audio engine:', error);
    }
  }

  /**
   * Configure Tone.js for optimal performance
   */
  private async configureToneJs(): Promise<void> {
    // Set up Tone.js context with low latency settings
    const context = Tone.getContext();

    // Configure for low latency
    context.lookAhead = this.config.lookAhead;
    // Note: updateInterval not available on BaseContext, using workaround
    (context as any).updateInterval = this.config.updateInterval;

    // Set up transport
    Tone.getTransport().bpm.value = this.bpm();
    Tone.getTransport().swing = 0;
    Tone.getTransport().swingSubdivision = '8n';

    // Start Tone.js context
    await Tone.start();

    this._audioContextState.set(context.state as AudioContextState);
  }

  /**
   * Set up master audio routing chain
   */
  private setupMasterRouting(): void {
    // Create master gain node
    this.masterGain = new Tone.Gain(this.masterVolume());

    // Create limiter for protection
    this.limiter = new Tone.Limiter(-1);

    // Create analyzer for monitoring
    this.analyzer = new Tone.Analyser('waveform', 512);

    // Connect the chain: masterGain -> limiter -> analyzer -> destination
    this.masterGain.connect(this.limiter);
    this.limiter.connect(this.analyzer);
    this.analyzer.toDestination();
  }

  /**
   * Set up reactive effects for state management
   */
  private setupEffects(): void {
    // React to master volume changes
    effect(() => {
      const volume = this.masterVolume();
      if (this.masterGain) {
        this.masterGain.gain.setValueAtTime(volume, this.getCurrentTime());
      }
    });

    // React to BPM changes
    effect(() => {
      const bpm = this.bpm();
      Tone.getTransport().bpm.value = bpm;
    });

    // Monitor audio context state
    effect(() => {
      const context = Tone.getContext();
      if (context) {
        // Note: addEventListener not available on BaseContext, using workaround
        (context as any).addEventListener?.('statechange', () => {
          this._audioContextState.set(context.state as AudioContextState);
        });
      }
    });
  }

  /**
   * Ensure audio context is running
   */
  private async ensureAudioContext(): Promise<void> {
    const context = Tone.getContext();

    if (!context) {
      throw new AudioEngineError('Audio context not available');
    }

    if (context.state === 'suspended') {
      try {
        await Tone.start();
        this._audioContextState.set('running');
      } catch (error) {
        const strategies = this.errorHandler.handleAudioContextError(error as Error, context as any);

        // Try the first recovery strategy if available
        if (strategies.length > 0) {
          try {
            await strategies[0].action();
            this._audioContextState.set('running');
            return;
          } catch (recoveryError) {
            console.warn('Recovery strategy failed:', recoveryError);
          }
        }

        throw new AudioEngineError('Failed to resume audio context', error as Error);
      }
    }
  }

  /**
   * Start monitoring audio performance
   */
  private startPerformanceMonitoring(): void {
    // Monitor performance every second
    setInterval(() => {
      this.updatePerformanceMetrics();
    }, 1000);
  }

  /**
   * Update performance metrics
   */
  private updatePerformanceMetrics(): void {
    const context = Tone.getContext();

    if (!context) return;

    const metrics: AudioPerformanceMetrics = {
      latency: ((context as any).baseLatency || 0 + (context as any).outputLatency || 0) * 1000, // Convert to ms
      bufferUnderruns: 0, // Would need additional monitoring
      cpuUsage: 0, // Would need Web Audio API monitoring
      memoryUsage: 0 // Would need additional monitoring
    };

    this.performanceMetrics.set(metrics);
  }

  /**
   * Get the master gain node for connecting audio sources
   */
  getMasterGain(): Tone.Gain | undefined {
    return this.masterGain;
  }

  /**
   * Get the analyzer for audio visualization
   */
  getAnalyzer(): Tone.Analyser | undefined {
    return this.analyzer;
  }
}