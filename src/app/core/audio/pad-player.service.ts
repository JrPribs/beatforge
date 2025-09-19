import { Injectable, inject, signal, computed } from '@angular/core';
import * as Tone from 'tone';
import { AudioEngineService } from './audio-engine.service';
import { AudioErrorHandlerService } from './audio-error-handler.service';
import { MixerService } from '../mixer/mixer.service';
import {
  PadConfig,
  PadTriggerEvent,
  DrumKit
} from './types';

/**
 * Service for triggering drum pad sounds with velocity support.
 * Handles sample loading, playback, and pad-specific effects.
 *
 * Features:
 * - Low-latency sample triggering
 * - Velocity-sensitive playback
 * - Pad choke groups
 * - Per-pad volume, pitch, and timing controls
 * - Sample caching and memory management
 */
@Injectable({
  providedIn: 'root'
})
export class PadPlayerService {
  private readonly audioEngine = inject(AudioEngineService);
  private readonly errorHandler = inject(AudioErrorHandlerService);
  private readonly mixerService = inject(MixerService);

  // Signals for reactive state
  private readonly _currentKit = signal<DrumKit | null>(null);
  private readonly _loadedSamples = signal<Map<string, Tone.Player>>(new Map());
  private readonly _isLoading = signal(false);
  private readonly _loadingProgress = signal(0);

  // Public readonly signals
  readonly currentKit = this._currentKit.asReadonly();
  readonly loadedSamples = this._loadedSamples.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly loadingProgress = this._loadingProgress.asReadonly();

  // Computed signals
  readonly isReady = computed(() =>
    this.currentKit() !== null &&
    !this.isLoading() &&
    this.audioEngine.isInitialized()
  );

  // Internal state
  private chokeGroups = new Map<string, Tone.Player[]>();
  private padPlayers = new Map<string, Tone.Player>();
  private sampleCache = new Map<string, AudioBuffer>();

  constructor() {
    console.log('PadPlayerService initialized');
  }

  /**
   * Load a drum kit and its samples
   */
  async loadKit(kit: DrumKit): Promise<void> {
    this._isLoading.set(true);
    this._loadingProgress.set(0);

    try {
      // Clear previous kit
      await this.clearCurrentKit();

      const totalPads = kit.pads.length;
      let loadedPads = 0;

      // Load each pad sample
      for (const pad of kit.pads) {
        await this.loadPadSample(pad);
        loadedPads++;
        this._loadingProgress.set((loadedPads / totalPads) * 100);
      }

      // Set up choke groups
      this.setupChokeGroups(kit);

      // Setup mixer channels for each pad
      await this.setupMixerChannels(kit);

      this._currentKit.set(kit);
      this._isLoading.set(false);
      this._loadingProgress.set(100);

      console.log(`Kit "${kit.name}" loaded successfully`);
    } catch (error) {
      this._isLoading.set(false);
      this._loadingProgress.set(0);
      console.error('Failed to load kit:', error);
      throw error;
    }
  }

  /**
   * Trigger a pad with velocity
   */
  triggerPad(padId: string, velocity: number = 1.0, time?: number): void {
    const player = this.padPlayers.get(padId);

    if (!player) {
      console.warn(`Pad "${padId}" not found or not loaded`);
      return;
    }

    if (!this.audioEngine.canPlay()) {
      console.warn('Audio engine not ready for playback');
      return;
    }

    try {
      // Handle choke groups
      const pad = this.currentKit()?.pads.find(p => p.id === padId);
      if (pad?.chokeGroup) {
        this.chokeGroup(pad.chokeGroup);
      }

      // Clamp velocity between 0 and 1
      const clampedVelocity = Math.max(0, Math.min(1, velocity));

      // Set volume based on velocity and pad volume
      const volume = this.velocityToVolume(clampedVelocity) * (pad?.volume ?? 1);
      player.volume.value = Tone.gainToDb(volume);

      // Trigger the sample
      const triggerTime = time ?? this.audioEngine.getCurrentTime();
      player.start(triggerTime);

      console.log(`Triggered pad "${padId}" with velocity ${clampedVelocity}`);
    } catch (error) {
      this.errorHandler.handlePlaybackError(error as Error, padId);
      console.error(`Failed to trigger pad "${padId}":`, error);
    }
  }

  /**
   * Stop a specific pad
   */
  stopPad(padId: string, time?: number): void {
    const player = this.padPlayers.get(padId);

    if (!player) {
      return;
    }

    try {
      const stopTime = time ?? this.audioEngine.getCurrentTime();
      player.stop(stopTime);
    } catch (error) {
      console.error(`Failed to stop pad "${padId}":`, error);
    }
  }

  /**
   * Stop all currently playing pads
   */
  stopAllPads(): void {
    this.padPlayers.forEach((player, padId) => {
      try {
        player.stop();
      } catch (error) {
        console.error(`Failed to stop pad "${padId}":`, error);
      }
    });
  }

  /**
   * Update pad configuration
   */
  updatePadConfig(padId: string, config: Partial<PadConfig>): void {
    const currentKit = this.currentKit();
    if (!currentKit) return;

    const padIndex = currentKit.pads.findIndex(p => p.id === padId);
    if (padIndex === -1) return;

    // Update pad configuration
    const updatedPad = { ...currentKit.pads[padIndex], ...config };
    const updatedPads = [...currentKit.pads];
    updatedPads[padIndex] = updatedPad;

    const updatedKit = { ...currentKit, pads: updatedPads };
    this._currentKit.set(updatedKit);

    // Update player properties
    const player = this.padPlayers.get(padId);
    if (player) {
      this.applyPadConfig(player, updatedPad);
    }
  }

  /**
   * Get pad configuration
   */
  getPadConfig(padId: string): PadConfig | null {
    return this.currentKit()?.pads.find(p => p.id === padId) ?? null;
  }

  /**
   * Load a custom sample for a pad
   */
  async loadCustomSample(padId: string, audioUrl: string): Promise<void> {
    try {
      this._isLoading.set(true);

      // Load the new sample
      const player = new Tone.Player(audioUrl);
      player.connect(this.audioEngine.getMasterGain()!);

      // Wait for the specific player to load
      await player.load(audioUrl);

      // Replace the existing player
      const oldPlayer = this.padPlayers.get(padId);
      if (oldPlayer) {
        oldPlayer.dispose();
      }

      this.padPlayers.set(padId, player);

      // Update pad config
      this.updatePadConfig(padId, { audioUrl });

      this._isLoading.set(false);
      console.log(`Custom sample loaded for pad "${padId}"`);
    } catch (error) {
      this._isLoading.set(false);
      console.error(`Failed to load custom sample for pad "${padId}":`, error);
      throw error;
    }
  }

  /**
   * Dispose of resources
   */
  dispose(): void {
    this.clearCurrentKit();
    this.sampleCache.clear();
    console.log('PadPlayerService disposed');
  }

  /**
   * Load a single pad sample
   */
  private async loadPadSample(pad: PadConfig): Promise<void> {
    if (!pad.audioUrl) {
      console.warn(`No audio URL provided for pad "${pad.id}"`);
      return;
    }

    try {
      // Check cache first
      let audioBuffer = this.sampleCache.get(pad.audioUrl);

      if (!audioBuffer) {
        // Load and cache the sample
        const player = new Tone.Player(pad.audioUrl);
        await player.load(pad.audioUrl);
        audioBuffer = player.buffer.get() as AudioBuffer;
        this.sampleCache.set(pad.audioUrl, audioBuffer);
        player.dispose(); // Dispose temporary player
      }

      // Create the actual player for this pad
      const player = new Tone.Player(pad.audioUrl);

      // Connect to mixer channel instead of directly to master
      const mixerInput = this.mixerService.getChannelInput(pad.id);
      if (mixerInput) {
        player.connect(mixerInput);
      } else {
        // Fallback to direct connection if mixer channel not available
        player.connect(this.audioEngine.getMasterGain()!);
      }

      // Apply pad configuration
      this.applyPadConfig(player, pad);

      // Store the player
      this.padPlayers.set(pad.id, player);

      console.log(`Loaded sample for pad "${pad.id}"`);
    } catch (error) {
      this.errorHandler.handleSampleLoadError(pad.audioUrl!, error as Error);
      console.error(`Failed to load sample for pad "${pad.id}":`, error);
      throw error;
    }
  }

  /**
   * Apply pad configuration to a player
   */
  private applyPadConfig(player: Tone.Player, pad: PadConfig): void {
    // Set volume
    player.volume.value = Tone.gainToDb(pad.volume);

    // Set playback rate (pitch)
    player.playbackRate = pad.pitch;

    // Set start and end points
    if (pad.start > 0) {
      player.loop = false;
      player.loopStart = pad.start;
    }

    if (pad.end > 0 && pad.end < 1) {
      player.loopEnd = pad.end;
    }
  }

  /**
   * Set up choke groups for the kit
   */
  private setupChokeGroups(kit: DrumKit): void {
    this.chokeGroups.clear();

    kit.pads.forEach(pad => {
      if (pad.chokeGroup) {
        if (!this.chokeGroups.has(pad.chokeGroup)) {
          this.chokeGroups.set(pad.chokeGroup, []);
        }

        const player = this.padPlayers.get(pad.id);
        if (player) {
          this.chokeGroups.get(pad.chokeGroup)!.push(player);
        }
      }
    });
  }

  /**
   * Stop all players in a choke group
   */
  private chokeGroup(chokeGroup: string): void {
    const players = this.chokeGroups.get(chokeGroup);
    if (players) {
      players.forEach(player => {
        try {
          player.stop();
        } catch (error) {
          console.error('Error stopping player in choke group:', error);
        }
      });
    }
  }

  /**
   * Convert velocity (0-1) to volume (0-1) with curve
   */
  private velocityToVolume(velocity: number): number {
    // Apply velocity curve for more natural feel
    // Using square root curve for more sensitive response
    return Math.sqrt(velocity);
  }

  /**
   * Setup mixer channels for drum kit pads
   */
  protected async setupMixerChannels(kit: DrumKit): Promise<void> {
    try {
      // Create mixer channels for each pad
      for (const pad of kit.pads) {
        await this.mixerService.addChannel(pad.id, pad.name || pad.id);
      }
      console.log(`Setup mixer channels for kit: ${kit.name}`);
    } catch (error) {
      console.error('Failed to setup mixer channels:', error);
    }
  }

  /**
   * Clear the current kit and dispose of resources
   */
  private async clearCurrentKit(): Promise<void> {
    // Remove mixer channels for the current kit
    const currentKit = this.currentKit();
    if (currentKit) {
      currentKit.pads.forEach(pad => {
        this.mixerService.removeChannel(pad.id);
      });
    }

    // Dispose of all players
    this.padPlayers.forEach(player => {
      try {
        player.dispose();
      } catch (error) {
        console.error('Error disposing player:', error);
      }
    });

    this.padPlayers.clear();
    this.chokeGroups.clear();
    this._currentKit.set(null);
  }
}