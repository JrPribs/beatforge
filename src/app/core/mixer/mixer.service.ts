import { Injectable, signal, computed } from '@angular/core';
import * as _ from 'lodash';

export interface MixerChannel {
  id: string;
  name: string;
  volume: number; // 0-100
  pan: number; // -100 to 100 (left to right)
  muted: boolean;
  soloed: boolean;
  gain: number; // Additional gain in dB (-20 to +20)
  lowEq: number; // Low frequency EQ (-12 to +12 dB)
  midEq: number; // Mid frequency EQ (-12 to +12 dB)
  highEq: number; // High frequency EQ (-12 to +12 dB)
}

export interface MasterChannel {
  volume: number; // 0-100
  limiterEnabled: boolean;
  limiterThreshold: number; // dB
  compressorEnabled: boolean;
  compressorRatio: number; // 1:1 to 10:1
  compressorThreshold: number; // dB
}

export interface MixerSnapshot {
  channels: MixerChannel[];
  master: MasterChannel;
  timestamp: number;
}

const DEFAULT_CHANNEL: Omit<MixerChannel, 'id' | 'name'> = {
  volume: 75,
  pan: 0,
  muted: false,
  soloed: false,
  gain: 0,
  lowEq: 0,
  midEq: 0,
  highEq: 0
};

const DEFAULT_MASTER: MasterChannel = {
  volume: 80,
  limiterEnabled: true,
  limiterThreshold: -1,
  compressorEnabled: false,
  compressorRatio: 4,
  compressorThreshold: -6
};

@Injectable({
  providedIn: 'root'
})
export class MixerService {
  // Core state
  private readonly _channels = signal<MixerChannel[]>([]);
  private readonly _master = signal<MasterChannel>(DEFAULT_MASTER);

  // Read-only accessors
  readonly channels = this._channels.asReadonly();
  readonly master = this._master.asReadonly();

  // Computed values
  readonly mutedChannels = computed(() =>
    this.channels().filter(channel => channel.muted)
  );

  readonly soloedChannels = computed(() =>
    this.channels().filter(channel => channel.soloed)
  );

  readonly activeChannels = computed(() => {
    const soloed = this.soloedChannels();
    return soloed.length > 0
      ? soloed
      : this.channels().filter(channel => !channel.muted);
  });

  readonly hasSoloedChannels = computed(() => this.soloedChannels().length > 0);

  readonly masterVolumeDb = computed(() => this.volumeToDb(this.master().volume));

  readonly channelVolumesDb = computed(() =>
    this.channels().reduce((acc, channel) => {
      acc[channel.id] = this.volumeToDb(channel.volume);
      return acc;
    }, {} as Record<string, number>)
  );

  /**
   * Initialize mixer with default channels
   */
  initializeChannels(channelConfigs: Array<{ id: string; name: string }>): void {
    const channels = channelConfigs.map(config => ({
      ...DEFAULT_CHANNEL,
      id: config.id,
      name: config.name
    }));

    this._channels.set(channels);
  }

  /**
   * Add a new channel
   */
  addChannel(id: string, name: string): void {
    const existingChannel = this.getChannelById(id);
    if (existingChannel) {
      console.warn(`Channel with id '${id}' already exists`);
      return;
    }

    const newChannel: MixerChannel = {
      ...DEFAULT_CHANNEL,
      id,
      name
    };

    this._channels.update(channels => [...channels, newChannel]);
  }

  /**
   * Remove a channel
   */
  removeChannel(channelId: string): void {
    this._channels.update(channels =>
      channels.filter(channel => channel.id !== channelId)
    );
  }

  /**
   * Get channel by ID
   */
  getChannelById(channelId: string): MixerChannel | undefined {
    return this.channels().find(channel => channel.id === channelId);
  }

  /**
   * Set channel volume (0-100)
   */
  setChannelVolume(channelId: string, volume: number): void {
    const clampedVolume = Math.max(0, Math.min(100, volume));

    this._channels.update(channels =>
      channels.map(channel =>
        channel.id === channelId
          ? { ...channel, volume: clampedVolume }
          : channel
      )
    );
  }

  /**
   * Set channel pan (-100 to 100)
   */
  setChannelPan(channelId: string, pan: number): void {
    const clampedPan = Math.max(-100, Math.min(100, pan));

    this._channels.update(channels =>
      channels.map(channel =>
        channel.id === channelId
          ? { ...channel, pan: clampedPan }
          : channel
      )
    );
  }

  /**
   * Set channel gain (-20 to +20 dB)
   */
  setChannelGain(channelId: string, gain: number): void {
    const clampedGain = Math.max(-20, Math.min(20, gain));

    this._channels.update(channels =>
      channels.map(channel =>
        channel.id === channelId
          ? { ...channel, gain: clampedGain }
          : channel
      )
    );
  }

  /**
   * Set channel EQ
   */
  setChannelEq(channelId: string, band: 'low' | 'mid' | 'high', value: number): void {
    const clampedValue = Math.max(-12, Math.min(12, value));
    const eqProperty = `${band}Eq` as keyof Pick<MixerChannel, 'lowEq' | 'midEq' | 'highEq'>;

    this._channels.update(channels =>
      channels.map(channel =>
        channel.id === channelId
          ? { ...channel, [eqProperty]: clampedValue }
          : channel
      )
    );
  }

  /**
   * Toggle channel mute
   */
  toggleChannelMute(channelId: string): void {
    this._channels.update(channels =>
      channels.map(channel =>
        channel.id === channelId
          ? { ...channel, muted: !channel.muted }
          : channel
      )
    );
  }

  /**
   * Toggle channel solo
   */
  toggleChannelSolo(channelId: string): void {
    this._channels.update(channels =>
      channels.map(channel =>
        channel.id === channelId
          ? { ...channel, soloed: !channel.soloed }
          : channel
      )
    );
  }

  /**
   * Clear all solos
   */
  clearAllSolos(): void {
    this._channels.update(channels =>
      channels.map(channel => ({ ...channel, soloed: false }))
    );
  }

  /**
   * Mute all channels
   */
  muteAllChannels(): void {
    this._channels.update(channels =>
      channels.map(channel => ({ ...channel, muted: true }))
    );
  }

  /**
   * Unmute all channels
   */
  unmuteAllChannels(): void {
    this._channels.update(channels =>
      channels.map(channel => ({ ...channel, muted: false }))
    );
  }

  /**
   * Reset channel to defaults
   */
  resetChannel(channelId: string): void {
    this._channels.update(channels =>
      channels.map(channel =>
        channel.id === channelId
          ? { ...DEFAULT_CHANNEL, id: channel.id, name: channel.name }
          : channel
      )
    );
  }

  /**
   * Reset all channels to defaults
   */
  resetAllChannels(): void {
    this._channels.update(channels =>
      channels.map(channel => ({
        ...DEFAULT_CHANNEL,
        id: channel.id,
        name: channel.name
      }))
    );
  }

  /**
   * Set master volume (0-100)
   */
  setMasterVolume(volume: number): void {
    const clampedVolume = Math.max(0, Math.min(100, volume));

    this._master.update(master => ({
      ...master,
      volume: clampedVolume
    }));
  }

  /**
   * Toggle master limiter
   */
  toggleMasterLimiter(): void {
    this._master.update(master => ({
      ...master,
      limiterEnabled: !master.limiterEnabled
    }));
  }

  /**
   * Set master limiter threshold
   */
  setMasterLimiterThreshold(threshold: number): void {
    const clampedThreshold = Math.max(-10, Math.min(0, threshold));

    this._master.update(master => ({
      ...master,
      limiterThreshold: clampedThreshold
    }));
  }

  /**
   * Toggle master compressor
   */
  toggleMasterCompressor(): void {
    this._master.update(master => ({
      ...master,
      compressorEnabled: !master.compressorEnabled
    }));
  }

  /**
   * Set master compressor settings
   */
  setMasterCompressor(settings: Partial<Pick<MasterChannel, 'compressorRatio' | 'compressorThreshold'>>): void {
    this._master.update(master => ({
      ...master,
      ...settings
    }));
  }

  /**
   * Convert volume percentage to dB
   */
  private volumeToDb(volume: number): number {
    if (volume === 0) return -Infinity;
    return 20 * Math.log10(volume / 100);
  }

  /**
   * Convert dB to volume percentage
   */
  private dbToVolume(db: number): number {
    if (db === -Infinity) return 0;
    return Math.max(0, Math.min(100, 100 * Math.pow(10, db / 20)));
  }

  /**
   * Get channel output level (for VU meters)
   */
  getChannelLevel(channelId: string): number {
    const channel = this.getChannelById(channelId);
    if (!channel || channel.muted) return 0;

    // Check if channel is audible (not muted by solo)
    const hasSolo = this.hasSoloedChannels();
    if (hasSolo && !channel.soloed) return 0;

    // Calculate effective volume including gain
    const effectiveVolume = Math.min(100, channel.volume * Math.pow(10, channel.gain / 20));
    return effectiveVolume;
  }

  /**
   * Get master output level
   */
  getMasterLevel(): number {
    const activeChannels = this.activeChannels();
    if (activeChannels.length === 0) return 0;

    // Sum active channel levels
    const summedLevel = activeChannels.reduce((sum, channel) => {
      return sum + this.getChannelLevel(channel.id);
    }, 0);

    // Apply master volume
    return Math.min(100, (summedLevel / activeChannels.length) * (this.master().volume / 100));
  }

  /**
   * Create a snapshot of the current mixer state
   */
  createSnapshot(): MixerSnapshot {
    return {
      channels: _.cloneDeep(this.channels()),
      master: _.cloneDeep(this.master()),
      timestamp: Date.now()
    };
  }

  /**
   * Load a mixer snapshot
   */
  loadSnapshot(snapshot: MixerSnapshot): void {
    this._channels.set(_.cloneDeep(snapshot.channels));
    this._master.set(_.cloneDeep(snapshot.master));
  }

  /**
   * Get mix settings for export
   */
  getExportSettings() {
    return computed(() => ({
      masterVolume: this.master().volume,
      channels: this.channels().map(channel => ({
        id: channel.id,
        volume: channel.volume,
        pan: channel.pan,
        muted: channel.muted,
        effectiveLevel: this.getChannelLevel(channel.id)
      })),
      limiterEnabled: this.master().limiterEnabled,
      compressorEnabled: this.master().compressorEnabled
    }));
  }
}