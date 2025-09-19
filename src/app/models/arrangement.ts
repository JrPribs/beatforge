export interface ArrangementSection {
  id: string;
  name: string;
  patternId: string; // Reference to Pattern
  startBar: number; // Starting bar position (1-based)
  length: number; // Length in bars
  repetitions: number; // Number of times to repeat
  settings: {
    volume: number; // Section volume multiplier (0.0 - 2.0)
    mute: boolean;
    solo: boolean;
  };
  transitions: {
    fadeIn?: {
      enabled: boolean;
      duration: number; // Duration in bars
    };
    fadeOut?: {
      enabled: boolean;
      duration: number; // Duration in bars
    };
  };
}

export interface Arrangement {
  id: string;
  name: string;
  sections: ArrangementSection[];
  totalLength: number; // Total length in bars
  metadata: {
    description?: string;
    genre?: string;
    tags: string[];
    structureType?: 'linear' | 'loop' | 'verse-chorus' | 'custom';
  };
  playback: {
    loopEnabled: boolean;
    loopStart?: number; // Bar position
    loopEnd?: number; // Bar position
    currentPosition: number; // Current playback position in bars
  };
  markers: Array<{
    id: string;
    name: string;
    position: number; // Bar position
    type: 'section' | 'marker' | 'cue';
    color?: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}