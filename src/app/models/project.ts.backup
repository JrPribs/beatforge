export interface Project {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  tempo: number;
  timeSignature: {
    numerator: number;
    denominator: number;
  };
  swing: number;
  quantizeSettings: {
    enabled: boolean;
    resolution: '1/4' | '1/8' | '1/16' | '1/32';
    strength: number; // 0-100 percentage
  };
  kits: string[]; // Kit IDs
  patterns: string[]; // Pattern IDs
  arrangements: string[]; // Arrangement IDs
  mixerSettings: {
    masterVolume: number;
    channels: Record<string, string>; // Track ID -> MixerChannel ID
  };
  preferences: {
    metronomeEnabled: boolean;
    recordingMode: 'replace' | 'overdub';
    autoQuantize: boolean;
  };
  metadata: {
    version: string;
    tags: string[];
    description?: string;
    genre?: string;
  };
}