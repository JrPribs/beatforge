/**
 * Core audio type definitions for BeatForge
 * Provides type safety for audio-related operations and interfaces
 */

/**
 * Audio format types supported by the application
 */
export type AudioFormat = 'wav' | 'mp3' | 'ogg' | 'aiff' | 'm4a';

/**
 * Audio context states
 */
export type AudioContextState = 'suspended' | 'running' | 'closed';

/**
 * Transport states for playback control
 */
export type TransportState = 'stopped' | 'playing' | 'paused' | 'started';

/**
 * Audio quality presets for different performance levels
 */
export type AudioQuality = 'low' | 'medium' | 'high' | 'ultra';

/**
 * Audio effect types available in the system
 */
export type AudioEffectType = 'filter' | 'reverb' | 'delay' | 'distortion' | 'compressor' | 'eq';

/**
 * Musical note values for timing and quantization
 */
export type NoteValue = '1n' | '2n' | '4n' | '8n' | '16n' | '32n' | '64n' | '1m' | '2m' | '4m';

/**
 * Extended audio engine configuration
 */
export interface AudioEngineConfig {
  /** Sample rate in Hz (typically 44100 or 48000) */
  sampleRate: number;
  /** Buffer size in samples (smaller = lower latency) */
  bufferSize: number;
  /** Lookahead time in seconds */
  lookAhead: number;
  /** Update interval in seconds */
  updateInterval: number;
  /** Maximum polyphony (simultaneous voices) */
  maxPolyphony?: number;
  /** Enable/disable Web Workers for audio processing */
  useWebWorkers?: boolean;
  /** Audio quality preset */
  quality?: AudioQuality;
}

/**
 * Comprehensive audio performance metrics
 */
export interface AudioPerformanceMetrics {
  /** Round-trip latency in milliseconds */
  latency: number;
  /** Number of buffer underruns since last reset */
  bufferUnderruns: number;
  /** CPU usage percentage (0-100) */
  cpuUsage: number;
  /** Memory usage in MB */
  memoryUsage: number;
  /** Current active voices/players */
  activeVoices?: number;
  /** Sample rate drift */
  sampleRateDrift?: number;
  /** Last update timestamp */
  timestamp?: number;
}

/**
 * Audio sample metadata
 */
export interface AudioSampleMetadata {
  /** Unique identifier */
  id: string;
  /** Display name */
  name: string;
  /** Duration in seconds */
  duration: number;
  /** File size in bytes */
  fileSize: number;
  /** Audio format */
  format: AudioFormat;
  /** Sample rate in Hz */
  sampleRate: number;
  /** Bit depth */
  bitDepth: number;
  /** Number of channels (1 = mono, 2 = stereo) */
  channels: number;
  /** BPM if rhythmic content */
  bpm?: number;
  /** Musical key if melodic content */
  key?: string;
  /** Tags for categorization */
  tags?: string[];
  /** Source URL or file path */
  source?: string;
  /** License information */
  license?: string;
  /** Created timestamp */
  createdAt?: Date;
  /** Modified timestamp */
  modifiedAt?: Date;
}

/**
 * Drum pad configuration with extended properties
 */
export interface PadConfig {
  /** Unique pad identifier */
  id: string;
  /** Display name */
  name: string;
  /** Audio file URL */
  audioUrl?: string;
  /** Cached audio buffer */
  audioBuffer?: AudioBuffer;
  /** Volume level (0.0 to 1.0) */
  volume: number;
  /** Pitch adjustment (-2.0 to 2.0, where 1.0 = original) */
  pitch: number;
  /** Sample start position (0.0 to 1.0) */
  start: number;
  /** Sample end position (0.0 to 1.0) */
  end: number;
  /** Choke group for mutually exclusive sounds */
  chokeGroup?: string;
  /** Keyboard key mapping */
  keyMapping?: string;
  /** MIDI note mapping */
  midiNote?: number;
  /** Color for UI representation */
  color?: string;
  /** Category/type of sound */
  category?: string;
  /** Sample metadata */
  metadata?: AudioSampleMetadata;
  /** Per-pad effects chain */
  effects?: AudioEffect[];
  /** Attack time for envelope */
  attack?: number;
  /** Release time for envelope */
  release?: number;
  /** Enable/disable pad */
  enabled?: boolean;
}

/**
 * Pad trigger event with extended information
 */
export interface PadTriggerEvent {
  /** Pad identifier */
  padId: string;
  /** Velocity (0.0 to 1.0) */
  velocity: number;
  /** Trigger time (Tone.js time) */
  time?: number;
  /** Duration in seconds */
  duration?: number;
  /** Input source (mouse, keyboard, midi, etc.) */
  source?: 'mouse' | 'keyboard' | 'midi' | 'touch' | 'sequencer';
  /** Original MIDI velocity (0-127) if from MIDI */
  midiVelocity?: number;
  /** Pressure for pressure-sensitive input */
  pressure?: number;
  /** Additional metadata */
  metadata?: Record<string, unknown>;
}

/**
 * Drum kit with comprehensive metadata
 */
export interface DrumKit {
  /** Unique kit identifier */
  id: string;
  /** Display name */
  name: string;
  /** Array of pad configurations */
  pads: PadConfig[];
  /** Kit category */
  category?: string;
  /** Tags for searching/filtering */
  tags?: string[];
  /** Kit description */
  description?: string;
  /** Default BPM for this kit */
  defaultBpm?: number;
  /** Default swing amount */
  defaultSwing?: number;
  /** Author/creator */
  author?: string;
  /** Version number */
  version?: string;
  /** License information */
  license?: string;
  /** Thumbnail image URL */
  thumbnailUrl?: string;
  /** Creation date */
  createdAt?: Date;
  /** Last modified date */
  modifiedAt?: Date;
  /** Kit-level effects */
  effects?: AudioEffect[];
  /** Total file size */
  totalSize?: number;
}

/**
 * Audio effect configuration
 */
export interface AudioEffect {
  /** Effect type */
  type: AudioEffectType;
  /** Effect name/identifier */
  name: string;
  /** Enable/disable effect */
  enabled: boolean;
  /** Effect parameters */
  parameters: Record<string, number | string | boolean>;
  /** Dry/wet mix (0.0 to 1.0) */
  mix?: number;
  /** Effect order in chain */
  order?: number;
}

/**
 * Audio routing configuration
 */
export interface AudioRouting {
  /** Input source */
  input: string;
  /** Output destination */
  output: string;
  /** Gain level */
  gain: number;
  /** Enable/disable routing */
  enabled: boolean;
  /** Pan position (-1.0 to 1.0) */
  pan?: number;
}

/**
 * Mixer channel configuration
 */
export interface MixerChannel {
  /** Channel identifier */
  id: string;
  /** Channel name */
  name: string;
  /** Volume level (0.0 to 1.0) */
  volume: number;
  /** Pan position (-1.0 to 1.0) */
  pan: number;
  /** Mute state */
  muted: boolean;
  /** Solo state */
  soloed: boolean;
  /** Channel effects */
  effects: AudioEffect[];
  /** Send levels to aux channels */
  sends?: Record<string, number>;
  /** Channel color */
  color?: string;
  /** Channel group */
  group?: string;
}

/**
 * Transport timing information
 */
export interface TransportInfo {
  /** Current state */
  state: TransportState;
  /** Current BPM */
  bpm: number;
  /** Current position in bars:beats:sixteenths */
  position: string;
  /** Time signature numerator */
  timeSignatureNumerator: number;
  /** Time signature denominator */
  timeSignatureDenominator: number;
  /** Swing amount (0.0 to 1.0) */
  swing: number;
  /** Swing subdivision */
  swingSubdivision: NoteValue;
  /** Loop enabled */
  loopEnabled: boolean;
  /** Loop start position */
  loopStart?: string;
  /** Loop end position */
  loopEnd?: string;
}

/**
 * Audio recording configuration
 */
export interface RecordingConfig {
  /** Enable/disable recording */
  enabled: boolean;
  /** Input source */
  inputSource?: string;
  /** Recording format */
  format: AudioFormat;
  /** Bit depth */
  bitDepth: 16 | 24 | 32;
  /** Enable/disable input monitoring */
  monitoring: boolean;
  /** Recording level */
  inputGain: number;
  /** Count-in bars before recording */
  countIn: number;
  /** Auto-quantize recorded audio */
  autoQuantize: boolean;
}

/**
 * Error types for audio operations
 */
export interface AudioError {
  /** Error type */
  type: 'initialization' | 'loading' | 'playback' | 'recording' | 'permission' | 'format' | 'network';
  /** Error message */
  message: string;
  /** Error code */
  code?: string;
  /** Underlying error */
  cause?: Error;
  /** Timestamp */
  timestamp: Date;
  /** Additional context */
  context?: Record<string, unknown>;
}

/**
 * Audio device information
 */
export interface AudioDevice {
  /** Device ID */
  deviceId: string;
  /** Device label */
  label: string;
  /** Device type */
  kind: 'audioinput' | 'audiooutput';
  /** Group ID */
  groupId: string;
  /** Default device for its kind */
  isDefault: boolean;
}

/**
 * Browser audio capabilities
 */
export interface AudioCapabilities {
  /** Web Audio API supported */
  webAudio: boolean;
  /** Media Devices API supported */
  mediaDevices: boolean;
  /** Supported audio formats */
  supportedFormats: AudioFormat[];
  /** Maximum sample rate */
  maxSampleRate: number;
  /** Minimum buffer size */
  minBufferSize: number;
  /** Maximum buffer size */
  maxBufferSize: number;
  /** Supports offline audio context */
  offlineAudio: boolean;
  /** Supports audio worklets */
  audioWorklets: boolean;
  /** Available audio devices */
  devices: AudioDevice[];
}