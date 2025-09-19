export interface EffectParameter {
  id: string;
  name: string;
  value: number;
  defaultValue: number;
  min: number;
  max: number;
  step?: number;
  unit?: string; // e.g., 'Hz', 'dB', 'ms', '%'
  type: 'continuous' | 'discrete' | 'boolean';
  displayFormat?: 'linear' | 'logarithmic' | 'frequency';
  automation?: Array<{ time: number; value: number }>;
}

export interface EffectPreset {
  id: string;
  name: string;
  description?: string;
  parameters: Record<string, number>; // Parameter ID -> value
  isBuiltIn: boolean;
  tags: string[];
}

export interface Effect {
  id: string;
  name: string;
  type: 'filter' | 'reverb' | 'delay' | 'chorus' | 'flanger' | 'phaser' | 'distortion' | 'compressor' | 'eq' | 'gate' | 'limiter' | 'bitcrusher' | 'saturation' | 'other';
  category: 'dynamics' | 'time-based' | 'modulation' | 'filter' | 'distortion' | 'utility';
  parameters: EffectParameter[];
  presets: EffectPreset[];
  currentPreset?: string; // Current preset ID
  state: {
    enabled: boolean;
    bypass: boolean;
    wetDryMix: number; // 0.0 - 1.0 (for effects that support it)
  };
  metadata: {
    description?: string;
    manufacturer?: string;
    version?: string;
    tags: string[];
    cpuUsage?: 'low' | 'medium' | 'high'; // Estimated CPU usage
  };
  routing: {
    inputChannels: number; // Number of input channels
    outputChannels: number; // Number of output channels
    latency: number; // Latency in samples
  };
  ui: {
    color?: string;
    icon?: string;
    minimized: boolean;
    position?: { x: number; y: number }; // For rack-style layouts
  };
  isBuiltIn: boolean;
  createdAt: Date;
  updatedAt: Date;
}