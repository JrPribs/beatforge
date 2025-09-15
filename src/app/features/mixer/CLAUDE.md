# Mixer Feature - Development Guide

## Overview
The mixer provides professional-grade audio mixing capabilities with per-track controls, effects processing, and master section management, serving as the central audio routing hub for BeatForge.

## Feature Responsibilities

### Core Functionality
- **Channel Strips**: Per-track volume, pan, EQ, and effects
- **Audio Routing**: Flexible signal flow and bus management
- **Effects Processing**: Built-in EQ, compression, reverb, and delay
- **Master Section**: Final output processing and metering
- **Level Metering**: Real-time visual feedback of audio levels

### UI Components
- **MixerConsole**: Main mixing interface with channel strips
- **ChannelStrip**: Individual track controls and routing
- **MasterSection**: Final output controls and metering
- **EffectsRack**: Insertable effects with parameter controls
- **LevelMeter**: Real-time audio level visualization

## State Management

### MixerStore Structure
```typescript
interface MixerState {
  channels: Record<string, ChannelConfig>;
  masterSection: MasterConfig;
  effectsRack: EffectConfig[];
  routingMatrix: RoutingConfig;
  meterData: MeterData;
}

interface ChannelConfig {
  id: string;
  name: string;
  volume: number;        // 0-1 (linear)
  pan: number;           // -1 to 1
  muted: boolean;
  soloed: boolean;
  eq: EQConfig;
  sends: SendConfig[];
  inserts: string[];     // Effect IDs
  inputGain: number;
  enabled: boolean;
}

interface EQConfig {
  enabled: boolean;
  lowGain: number;       // -24 to 24 dB
  midGain: number;
  highGain: number;
  lowFreq: number;       // 20-500 Hz
  midFreq: number;       // 200-5000 Hz
  highFreq: number;      // 1000-20000 Hz
}

interface MasterConfig {
  volume: number;
  limiter: LimiterConfig;
  compressor: CompressorConfig;
  eq: EQConfig;
  enabled: boolean;
}
```

### Audio Graph Management
```typescript
// Reactive audio routing based on mixer state
effect(() => {
  const channels = this.mixerStore.channels();
  const masterConfig = this.mixerStore.masterSection();

  this.updateAudioRouting(channels, masterConfig);
});

private updateAudioRouting(channels: Record<string, ChannelConfig>, master: MasterConfig): void {
  // Disconnect existing routing
  this.audioNodes.forEach(node => node.disconnect());
  this.audioNodes.clear();

  // Rebuild audio graph
  Object.values(channels).forEach(channel => {
    if (channel.enabled) {
      this.createChannelStrip(channel);
    }
  });

  this.createMasterChain(master);
}
```

## Audio Processing Implementation

### Channel Strip Creation
```typescript
private createChannelStrip(config: ChannelConfig): ChannelStripNode {
  const context = this.audioEngine.context();
  if (!context) throw new Error('Audio context not available');

  // Create audio nodes
  const input = context.createGain();
  const eq = this.createEQNode(context, config.eq);
  const compressor = context.createDynamicsCompressor();
  const pan = context.createStereoPanner();
  const volume = context.createGain();
  const output = context.createGain();

  // Configure nodes
  this.configureEQ(eq, config.eq);
  pan.pan.value = config.pan;
  volume.gain.value = this.linearToDecibel(config.volume);
  output.gain.value = config.muted ? 0 : 1;

  // Connect audio graph
  input
    .connect(eq.lowBand)
    .connect(eq.midBand)
    .connect(eq.highBand)
    .connect(compressor)
    .connect(pan)
    .connect(volume)
    .connect(output);

  // Create send chains
  const sends = config.sends.map(send => this.createSendChain(context, send));

  const channelStrip: ChannelStripNode = {
    id: config.id,
    input,
    output,
    eq,
    compressor,
    pan,
    volume,
    sends,
    meter: this.createMeterNode(context, output)
  };

  this.audioNodes.set(config.id, channelStrip);
  return channelStrip;
}

private createEQNode(context: AudioContext, config: EQConfig): EQNode {
  const lowShelf = context.createBiquadFilter();
  const midPeaking = context.createBiquadFilter();
  const highShelf = context.createBiquadFilter();

  lowShelf.type = 'lowshelf';
  lowShelf.frequency.value = config.lowFreq;
  lowShelf.gain.value = config.lowGain;

  midPeaking.type = 'peaking';
  midPeaking.frequency.value = config.midFreq;
  midPeaking.gain.value = config.midGain;
  midPeaking.Q.value = 1.4;

  highShelf.type = 'highshelf';
  highShelf.frequency.value = config.highFreq;
  highShelf.gain.value = config.highGain;

  return {
    lowBand: lowShelf,
    midBand: midPeaking,
    highBand: highShelf,
    enabled: config.enabled
  };
}
```

### Master Section Processing
```typescript
private createMasterChain(config: MasterConfig): MasterNode {
  const context = this.audioEngine.context();
  if (!context) throw new Error('Audio context not available');

  // Create master processing chain
  const input = context.createGain();
  const eq = this.createEQNode(context, config.eq);
  const compressor = this.createMasterCompressor(context, config.compressor);
  const limiter = this.createLimiter(context, config.limiter);
  const volume = context.createGain();
  const analyser = context.createAnalyser();

  // Configure master volume
  volume.gain.value = this.linearToDecibel(config.volume);

  // Connect master chain
  input
    .connect(eq.lowBand)
    .connect(eq.midBand)
    .connect(eq.highBand)
    .connect(compressor)
    .connect(limiter)
    .connect(volume)
    .connect(analyser)
    .connect(context.destination);

  // Set up spectrum analyzer
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.8;

  const masterNode: MasterNode = {
    input,
    eq,
    compressor,
    limiter,
    volume,
    analyser,
    meter: this.createMeterNode(context, volume)
  };

  this.masterNode = masterNode;
  return masterNode;
}
```

### Effects Processing
```typescript
private createSendChain(context: AudioContext, config: SendConfig): SendNode {
  const send = context.createGain();
  const effect = this.createEffect(context, config.effectType, config.parameters);
  const return_ = context.createGain();

  // Configure send level
  send.gain.value = config.level;

  // Parallel processing (wet/dry mix)
  const wetGain = context.createGain();
  const dryGain = context.createGain();

  wetGain.gain.value = config.wetLevel;
  dryGain.gain.value = 1 - config.wetLevel;

  // Connect send chain
  send.connect(effect.input);
  effect.output.connect(wetGain);
  send.connect(dryGain);

  wetGain.connect(return_);
  dryGain.connect(return_);

  return {
    send,
    effect,
    return: return_,
    wetLevel: config.wetLevel
  };
}

private createEffect(context: AudioContext, type: EffectType, params: EffectParameters): EffectNode {
  switch (type) {
    case 'reverb':
      return this.createReverbEffect(context, params as ReverbParameters);
    case 'delay':
      return this.createDelayEffect(context, params as DelayParameters);
    case 'chorus':
      return this.createChorusEffect(context, params as ChorusParameters);
    default:
      throw new Error(`Unknown effect type: ${type}`);
  }
}

private createReverbEffect(context: AudioContext, params: ReverbParameters): ReverbNode {
  const input = context.createGain();
  const convolver = context.createConvolver();
  const output = context.createGain();

  // Load impulse response
  this.loadImpulseResponse(params.roomSize, params.roomType)
    .then(buffer => {
      convolver.buffer = buffer;
    });

  input.connect(convolver).connect(output);

  return {
    input,
    output,
    convolver,
    parameters: params
  };
}
```

## Level Metering

### Real-time Level Analysis
```typescript
@Injectable({ providedIn: 'root' })
export class MeterService {
  private readonly meterNodes = new Map<string, MeterNode>();
  private animationId?: number;

  startMetering(): void {
    this.animationId = requestAnimationFrame(this.updateMeters.bind(this));
  }

  stopMetering(): void {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = undefined;
    }
  }

  private updateMeters(): void {
    this.meterNodes.forEach((meter, channelId) => {
      const levels = this.calculateLevels(meter);
      this.mixerStore.updateMeterData(channelId, levels);
    });

    this.animationId = requestAnimationFrame(this.updateMeters.bind(this));
  }

  private calculateLevels(meter: MeterNode): MeterLevels {
    const dataArray = new Float32Array(meter.analyser.fftSize);
    meter.analyser.getFloatTimeDomainData(dataArray);

    // Calculate RMS level
    let sum = 0;
    let peak = 0;

    for (let i = 0; i < dataArray.length; i++) {
      const sample = Math.abs(dataArray[i]);
      sum += sample * sample;
      peak = Math.max(peak, sample);
    }

    const rms = Math.sqrt(sum / dataArray.length);
    const rmsDb = this.linearToDecibel(rms);
    const peakDb = this.linearToDecibel(peak);

    return {
      rms: rmsDb,
      peak: peakDb,
      peakHold: Math.max(peakDb, meter.peakHold - 0.5), // Decay peak hold
      clipping: peakDb > -0.1
    };
  }

  createMeterNode(context: AudioContext, source: AudioNode): MeterNode {
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.3;

    source.connect(analyser);

    const meter: MeterNode = {
      analyser,
      peakHold: -60,
      lastUpdate: performance.now()
    };

    return meter;
  }

  private linearToDecibel(linear: number): number {
    return linear > 0 ? 20 * Math.log10(linear) : -60;
  }
}
```

## Component Architecture

### MixerConsoleComponent
```typescript
@Component({
  selector: 'bf-mixer-console',
  template: `
    <div class="mixer-console">
      <div class="channel-strips">
        @for (channel of channels(); track channel.id) {
          <bf-channel-strip
            [config]="channel"
            [meterData]="getMeterData(channel.id)"
            (configChange)="onChannelConfigChange(channel.id, $event)"
            (soloToggle)="onSoloToggle(channel.id)"
            (muteToggle)="onMuteToggle(channel.id)"
          />
        }
      </div>

      <div class="master-section">
        <bf-master-section
          [config]="masterConfig()"
          [meterData]="masterMeterData()"
          (configChange)="onMasterConfigChange($event)"
        />
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MixerConsoleComponent implements OnInit, OnDestroy {
  private readonly mixerStore = inject(MixerStore);
  private readonly meterService = inject(MeterService);

  readonly channels = this.mixerStore.channels;
  readonly masterConfig = this.mixerStore.masterSection;
  readonly meterData = this.mixerStore.meterData;

  readonly masterMeterData = computed(() =>
    this.meterData().master
  );

  ngOnInit(): void {
    this.meterService.startMetering();
  }

  ngOnDestroy(): void {
    this.meterService.stopMetering();
  }

  onChannelConfigChange(channelId: string, config: Partial<ChannelConfig>): void {
    this.mixerStore.updateChannel(channelId, config);
  }

  onSoloToggle(channelId: string): void {
    this.mixerStore.toggleSolo(channelId);
  }

  onMuteToggle(channelId: string): void {
    this.mixerStore.toggleMute(channelId);
  }

  getMeterData(channelId: string): MeterLevels | undefined {
    return this.meterData().channels[channelId];
  }
}
```

### ChannelStripComponent
```typescript
@Component({
  selector: 'bf-channel-strip',
  template: `
    <div class="channel-strip" [class.muted]="config().muted" [class.soloed]="config().soloed">
      <!-- Channel Header -->
      <div class="channel-header">
        <input
          class="channel-name"
          [value]="config().name"
          (blur)="onNameChange($event)"
        />
        <button
          class="solo-button"
          [class.active]="config().soloed"
          (click)="soloToggle.emit()"
          aria-label="Solo channel"
        >
          S
        </button>
        <button
          class="mute-button"
          [class.active]="config().muted"
          (click)="muteToggle.emit()"
          aria-label="Mute channel"
        >
          M
        </button>
      </div>

      <!-- EQ Section -->
      <div class="eq-section">
        <bf-eq-controls
          [config]="config().eq"
          (configChange)="onEQChange($event)"
        />
      </div>

      <!-- Pan Control -->
      <div class="pan-section">
        <bf-pan-knob
          [value]="config().pan"
          (valueChange)="onPanChange($event)"
        />
        <label>PAN</label>
      </div>

      <!-- Volume Fader -->
      <div class="volume-section">
        <bf-level-meter
          [levels]="meterData()"
          class="channel-meter"
        />
        <bf-volume-fader
          [value]="config().volume"
          [dbScale]="true"
          (valueChange)="onVolumeChange($event)"
        />
        <label>{{ formatVolumeDb(config().volume) }}</label>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ChannelStripComponent {
  readonly config = input.required<ChannelConfig>();
  readonly meterData = input<MeterLevels>();

  readonly configChange = output<Partial<ChannelConfig>>();
  readonly soloToggle = output<void>();
  readonly muteToggle = output<void>();

  onVolumeChange(volume: number): void {
    this.configChange.emit({ volume });
  }

  onPanChange(pan: number): void {
    this.configChange.emit({ pan });
  }

  onEQChange(eq: EQConfig): void {
    this.configChange.emit({ eq });
  }

  onNameChange(event: Event): void {
    const name = (event.target as HTMLInputElement).value;
    this.configChange.emit({ name });
  }

  formatVolumeDb(linear: number): string {
    const db = linear > 0 ? 20 * Math.log10(linear) : -60;
    return db > -60 ? `${db.toFixed(1)}dB` : '-∞';
  }
}
```

## Performance Optimization

### Efficient Audio Graph Updates
```typescript
// Only update changed parameters to avoid unnecessary reconnections
private updateChannelParameters(channelId: string, changes: Partial<ChannelConfig>): void {
  const channel = this.audioNodes.get(channelId);
  if (!channel) return;

  const context = this.audioEngine.context();
  const currentTime = context.currentTime;

  // Smooth parameter changes to avoid clicks/pops
  if ('volume' in changes) {
    channel.volume.gain.cancelScheduledValues(currentTime);
    channel.volume.gain.setTargetAtTime(
      this.linearToDecibel(changes.volume!),
      currentTime,
      0.01 // 10ms time constant
    );
  }

  if ('pan' in changes) {
    channel.pan.pan.cancelScheduledValues(currentTime);
    channel.pan.pan.setTargetAtTime(changes.pan!, currentTime, 0.01);
  }

  // Update EQ parameters
  if ('eq' in changes) {
    this.updateEQParameters(channel.eq, changes.eq!, currentTime);
  }
}
```

### Memory Management
```typescript
// Cleanup audio nodes when channels are removed
private cleanupChannel(channelId: string): void {
  const channel = this.audioNodes.get(channelId);
  if (!channel) return;

  // Disconnect all nodes
  Object.values(channel).forEach(node => {
    if (node && typeof node.disconnect === 'function') {
      node.disconnect();
    }
  });

  this.audioNodes.delete(channelId);
}
```

## Testing Strategy

### Audio Processing Tests
```typescript
describe('MixerService', () => {
  let service: MixerService;
  let mockAudioContext: jasmine.SpyObj<AudioContext>;

  beforeEach(() => {
    mockAudioContext = createMockAudioContext();
    service = new MixerService(mockAudioContext);
  });

  it('should create channel strip with correct routing', () => {
    const config: ChannelConfig = createTestChannelConfig();
    const strip = service.createChannelStrip(config);

    expect(strip.input).toBeDefined();
    expect(strip.output).toBeDefined();
    expect(strip.eq).toBeDefined();
    expect(mockAudioContext.createGain).toHaveBeenCalled();
  });

  it('should update volume without clicks', fakeAsync(() => {
    const config = createTestChannelConfig();
    const strip = service.createChannelStrip(config);

    service.updateChannelVolume(config.id, 0.5);
    tick(20);

    expect(strip.volume.gain.setTargetAtTime).toHaveBeenCalledWith(
      jasmine.any(Number),
      jasmine.any(Number),
      0.01
    );
  }));
});
```

## Solo/Mute Logic
```typescript
// Handle solo/mute interactions correctly
private updateSoloMuteState(): void {
  const channels = this.mixerStore.channels();
  const hasSoloedChannels = Object.values(channels).some(ch => ch.soloed);

  Object.entries(channels).forEach(([id, config]) => {
    const strip = this.audioNodes.get(id);
    if (!strip) return;

    let shouldMute = config.muted;

    // If any channel is soloed, mute all non-soloed channels
    if (hasSoloedChannels && !config.soloed) {
      shouldMute = true;
    }

    const targetGain = shouldMute ? 0 : 1;
    const currentTime = this.audioEngine.getCurrentTime();

    strip.output.gain.cancelScheduledValues(currentTime);
    strip.output.gain.setTargetAtTime(targetGain, currentTime, 0.01);
  });
}
```