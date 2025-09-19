export interface Send {
  id: string;
  effectId: string; // Reference to Effect
  amount: number; // 0.0 - 1.0 send level
  preFader: boolean; // Pre or post fader send
  enabled: boolean;
}

export interface Insert {
  id: string;
  effectId: string; // Reference to Effect
  position: number; // Insert position in chain
  enabled: boolean;
  wetDryMix: number; // 0.0 - 1.0 wet/dry balance
}

export interface EQ {
  enabled: boolean;
  highShelf: {
    frequency: number; // Hz
    gain: number; // dB
    q: number;
    enabled: boolean;
  };
  midPeaking: {
    frequency: number; // Hz
    gain: number; // dB
    q: number;
    enabled: boolean;
  };
  lowShelf: {
    frequency: number; // Hz
    gain: number; // dB
    q: number;
    enabled: boolean;
  };
}

export interface MixerChannel {
  id: string;
  name: string;
  trackId: string; // Reference to Track
  fader: {
    volume: number; // 0.0 - 1.0 linear volume
    volumeDb: number; // Volume in dB (-60 to +12)
    pan: number; // -1.0 (left) to 1.0 (right)
    mute: boolean;
    solo: boolean;
    phase: boolean; // Phase invert
  };
  eq: EQ;
  dynamics: {
    compressor: {
      enabled: boolean;
      threshold: number; // dB
      ratio: number; // 1.0 - 20.0
      attack: number; // ms
      release: number; // ms
      makeupGain: number; // dB
    };
    gate: {
      enabled: boolean;
      threshold: number; // dB
      ratio: number;
      attack: number; // ms
      hold: number; // ms
      release: number; // ms
    };
  };
  sends: Send[];
  inserts: Insert[];
  routing: {
    input: 'direct' | 'bus' | string;
    output: 'master' | 'bus' | string;
    group?: string; // Optional group assignment
  };
  automation: {
    volume: Array<{ time: number; value: number }>;
    pan: Array<{ time: number; value: number }>;
    // Additional automation can be added
  };
  metering: {
    peak: number; // Current peak level
    rms: number; // Current RMS level
    clipCount: number; // Number of clips detected
  };
  metadata: {
    color?: string;
    icon?: string;
    description?: string;
  };
}