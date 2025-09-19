import { Injectable, signal, computed, inject, effect } from '@angular/core';
import * as _ from 'lodash';
import * as Tone from 'tone';
import { AudioEngineService } from '../audio/audio-engine.service';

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
  level: number; // Current level for VU meter (0-100)
}

export interface MasterChannel {
  volume: number; // 0-100
  limiterEnabled: boolean;
  limiterThreshold: number; // dB
  compressorEnabled: boolean;
  compressorRatio: number; // 1:1 to 10:1
  compressorThreshold: number; // dB
  level: number; // Current level for VU meter (0-100)
}

export interface ChannelAudioNodes {
  input: Tone.Gain;
  output: Tone.Gain;
  volume: Tone.Gain;
  pan: Tone.Panner;
  lowEq: Tone.Filter;
  midEq: Tone.Filter;
  highEq: Tone.Filter;
  analyzer: Tone.Analyser;
}

export interface MasterAudioNodes {
  input: Tone.Gain;
  output: Tone.Gain;
  volume: Tone.Gain;
  limiter: Tone.Limiter;
  compressor: Tone.Compressor;
  analyzer: Tone.Analyser;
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
  highEq: 0,
  level: 0
};

const DEFAULT_MASTER: MasterChannel = {
  volume: 80,
  limiterEnabled: true,
  limiterThreshold: -1,
  compressorEnabled: false,
  compressorRatio: 4,
  compressorThreshold: -6,
  level: 0
};

@Injectable({
  providedIn: 'root'
})
export class MixerService {
  private readonly audioEngine = inject(AudioEngineService);

  // Core state
  private readonly _channels = signal<MixerChannel[]>([]);
  private readonly _master = signal<MasterChannel>(DEFAULT_MASTER);

  // Audio nodes
  private readonly channelNodes = new Map<string, ChannelAudioNodes>();
  private masterNodes?: MasterAudioNodes;
  private mixerBus?: Tone.Gain;
  private isAudioSetup = false;

  // VU meter update interval
  private meterUpdateInterval?: number;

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

  constructor() {
    this.setupAudioEffects();
    this.startMeterUpdates();
  }

  /**
   * Initialize mixer with default channels
   */
  async initializeChannels(channelConfigs: Array<{ id: string; name: string }>): Promise<void> {
    const channels = channelConfigs.map(config => ({
      ...DEFAULT_CHANNEL,
      id: config.id,
      name: config.name
    }));

    this._channels.set(channels);
    await this.setupAudioRouting();
  }

  /**
   * Add a new channel
   */
  async addChannel(id: string, name: string): Promise<void> {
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
    await this.createChannelAudio(newChannel);
  }

  /**
   * Remove a channel
   */
  removeChannel(channelId: string): void {
    this.cleanupChannelAudio(channelId);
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
  volumeToDb(volume: number): number {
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

  /**
   * Get channel input node for connecting audio sources
   */
  getChannelInput(channelId: string): Tone.Gain | undefined {
    return this.channelNodes.get(channelId)?.input;
  }

  /**
   * Get mixer output bus for final output routing
   */
  getMixerOutput(): Tone.Gain | undefined {
    return this.mixerBus;
  }

  /**
   * Setup audio routing and effects
   */
  private async setupAudioRouting(): Promise<void> {
    if (!this.audioEngine.isInitialized()) {
      console.warn('Audio engine not initialized, skipping mixer audio setup');
      return;
    }

    try {
      // Create mixer bus
      this.mixerBus = new Tone.Gain(1);

      // Setup master chain
      await this.setupMasterChain();

      // Setup channel audio for existing channels
      for (const channel of this.channels()) {
        await this.createChannelAudio(channel);
      }

      this.isAudioSetup = true;
      console.log('Mixer audio routing setup complete');
    } catch (error) {
      console.error('Failed to setup mixer audio routing:', error);
    }
  }

  /**
   * Setup master audio chain
   */
  private async setupMasterChain(): Promise<void> {
    if (!this.mixerBus) return;

    const input = new Tone.Gain(1);
    const volume = new Tone.Gain(this.volumeToLinear(this.master().volume));
    const compressor = new Tone.Compressor({
      threshold: this.master().compressorThreshold,
      ratio: this.master().compressorRatio,
      attack: 0.003,
      release: 0.1
    });
    const limiter = new Tone.Limiter(this.master().limiterThreshold);
    const analyzer = new Tone.Analyser('waveform', 512);
    const output = new Tone.Gain(1);

    // Connect master chain
    input.connect(volume);
    volume.connect(compressor);
    compressor.connect(limiter);
    limiter.connect(analyzer);
    analyzer.connect(output);

    // Connect to audio engine master
    const masterGain = this.audioEngine.getMasterGain();
    if (masterGain) {
      output.connect(masterGain);
    }

    // Connect mixer bus to master input
    this.mixerBus.connect(input);

    this.masterNodes = {
      input,
      output,
      volume,
      limiter,
      compressor,
      analyzer
    };
  }

  /**
   * Create audio nodes for a channel
   */
  private async createChannelAudio(channel: MixerChannel): Promise<void> {
    if (!this.mixerBus || this.channelNodes.has(channel.id)) return;

    try {
      const input = new Tone.Gain(1);
      const volume = new Tone.Gain(this.volumeToLinear(channel.volume));
      const pan = new Tone.Panner(channel.pan / 100);

      // Create EQ filters
      const lowEq = new Tone.Filter({
        frequency: 200,
        type: 'lowshelf',
        gain: channel.lowEq
      });

      const midEq = new Tone.Filter({
        frequency: 1000,
        type: 'peaking',
        gain: channel.midEq,
        Q: 1
      });

      const highEq = new Tone.Filter({
        frequency: 5000,
        type: 'highshelf',
        gain: channel.highEq
      });

      const analyzer = new Tone.Analyser('waveform', 256);
      const output = new Tone.Gain(channel.muted ? 0 : 1);

      // Connect channel chain
      input.connect(lowEq);
      lowEq.connect(midEq);
      midEq.connect(highEq);
      highEq.connect(volume);
      volume.connect(pan);
      pan.connect(analyzer);
      analyzer.connect(output);

      // Connect to mixer bus
      output.connect(this.mixerBus);

      const nodes: ChannelAudioNodes = {
        input,
        output,
        volume,
        pan,
        lowEq,
        midEq,
        highEq,
        analyzer
      };

      this.channelNodes.set(channel.id, nodes);
      console.log(`Created audio nodes for channel: ${channel.name}`);
    } catch (error) {
      console.error(`Failed to create audio nodes for channel ${channel.id}:`, error);
    }
  }

  /**
   * Cleanup audio nodes for a channel
   */
  private cleanupChannelAudio(channelId: string): void {
    const nodes = this.channelNodes.get(channelId);
    if (!nodes) return;

    try {
      Object.values(nodes).forEach(node => {
        if (node && typeof node.dispose === 'function') {
          node.dispose();
        }
      });
      this.channelNodes.delete(channelId);
      console.log(`Cleaned up audio nodes for channel: ${channelId}`);
    } catch (error) {
      console.error(`Failed to cleanup audio nodes for channel ${channelId}:`, error);
    }
  }

  /**
   * Update audio parameters based on channel changes
   */
  private updateChannelAudio(channel: MixerChannel): void {
    const nodes = this.channelNodes.get(channel.id);
    if (!nodes) return;

    try {
      const now = Tone.now();

      // Update volume
      nodes.volume.gain.setValueAtTime(this.volumeToLinear(channel.volume), now);

      // Update pan
      nodes.pan.pan.setValueAtTime(channel.pan / 100, now);

      // Update EQ
      nodes.lowEq.gain.setValueAtTime(channel.lowEq, now);
      nodes.midEq.gain.setValueAtTime(channel.midEq, now);
      nodes.highEq.gain.setValueAtTime(channel.highEq, now);

      // Update mute/solo state
      const shouldMute = this.shouldChannelBeMuted(channel);
      nodes.output.gain.setValueAtTime(shouldMute ? 0 : 1, now);
    } catch (error) {
      console.error(`Failed to update audio for channel ${channel.id}:`, error);
    }
  }

  /**
   * Update master audio parameters
   */
  private updateMasterAudio(): void {
    if (!this.masterNodes) return;

    try {
      const now = Tone.now();
      const master = this.master();

      // Update master volume
      this.masterNodes.volume.gain.setValueAtTime(this.volumeToLinear(master.volume), now);

      // Update compressor
      this.masterNodes.compressor.threshold.setValueAtTime(master.compressorThreshold, now);
      this.masterNodes.compressor.ratio.setValueAtTime(master.compressorRatio, now);

      // Update limiter
      this.masterNodes.limiter.threshold.setValueAtTime(master.limiterThreshold, now);
    } catch (error) {
      console.error('Failed to update master audio:', error);
    }
  }

  /**
   * Determine if a channel should be muted (due to mute or solo logic)
   */
  private shouldChannelBeMuted(channel: MixerChannel): boolean {
    if (channel.muted) return true;

    const hasSolo = this.hasSoloedChannels();
    if (hasSolo && !channel.soloed) return true;

    return false;
  }

  /**
   * Setup reactive effects for audio parameter updates
   */
  private setupAudioEffects(): void {
    // React to channel changes
    effect(() => {
      const channels = this.channels();
      channels.forEach(channel => this.updateChannelAudio(channel));
    });

    // React to master changes
    effect(() => {
      const master = this.master();
      this.updateMasterAudio();
    });

    // Setup audio routing when audio engine is ready
    effect(() => {
      if (this.audioEngine.isInitialized() && !this.isAudioSetup) {
        this.setupAudioRouting();
      }
    });
  }

  /**
   * Convert volume percentage to linear gain
   */
  private volumeToLinear(volume: number): number {
    return Math.pow(volume / 100, 2); // Quadratic curve for more natural feel
  }

  /**
   * Start meter level updates
   */
  private startMeterUpdates(): void {
    this.meterUpdateInterval = window.setInterval(() => {
      this.updateMeterLevels();
    }, 50); // Update meters at 20fps
  }

  /**
   * Update VU meter levels
   */
  private updateMeterLevels(): void {
    try {
      // Update channel levels
      this._channels.update(channels =>
        channels.map(channel => {
          const nodes = this.channelNodes.get(channel.id);
          if (!nodes?.analyzer) return channel;

          const level = this.calculateAudioLevel(nodes.analyzer);
          return { ...channel, level };
        })
      );

      // Update master level
      if (this.masterNodes?.analyzer) {
        const level = this.calculateAudioLevel(this.masterNodes.analyzer);
        this._master.update(master => ({ ...master, level }));
      }
    } catch (error) {
      console.error('Failed to update meter levels:', error);
    }
  }

  /**
   * Calculate audio level from analyzer
   */
  private calculateAudioLevel(analyzer: Tone.Analyser): number {
    const values = analyzer.getValue() as Float32Array;
    let sum = 0;
    let peak = 0;

    for (let i = 0; i < values.length; i++) {
      const abs = Math.abs(values[i]);
      sum += abs * abs;
      peak = Math.max(peak, abs);
    }

    const rms = Math.sqrt(sum / values.length);
    return Math.min(100, rms * 100 * 5); // Scale and limit to 0-100
  }

  /**
   * Cleanup on destroy
   */
  dispose(): void {
    if (this.meterUpdateInterval) {
      clearInterval(this.meterUpdateInterval);
    }

    // Cleanup all audio nodes
    this.channelNodes.forEach((nodes, channelId) => {
      this.cleanupChannelAudio(channelId);
    });

    if (this.masterNodes) {
      Object.values(this.masterNodes).forEach(node => {
        if (node && typeof node.dispose === 'function') {
          node.dispose();
        }
      });
    }

    if (this.mixerBus) {
      this.mixerBus.dispose();
    }
  }
}