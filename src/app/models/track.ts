export interface Track {
  id: string;
  name: string;
  type: 'drum' | 'melodic' | 'bass' | 'chord' | 'fx' | 'vocal' | 'other';
  padId?: string; // Reference to Pad for drum tracks
  mixerChannelId: string; // Reference to MixerChannel
  patterns: string[]; // Pattern IDs that use this track
  settings: {
    enabled: boolean; // Track on/off
    color: string; // Visual color for track
    icon?: string; // Optional icon identifier
  };
  routing: {
    inputSource?: 'pad' | 'external' | 'generated';
    outputBus: 'master' | 'group' | string; // Output routing
  };
  automation: {
    volume: Array<{
      step: number;
      value: number;
    }>;
    pan: Array<{
      step: number;
      value: number;
    }>;
    // Additional automation lanes can be added
  };
  metadata: {
    description?: string;
    instrumentName?: string;
    midiChannel?: number; // For MIDI routing
    tags: string[];
  };
  createdAt: Date;
  updatedAt: Date;
}