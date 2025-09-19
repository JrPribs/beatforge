export interface NoteEvent {
  id: string;
  trackId: string; // Reference to Track
  padId?: string; // Reference to Pad (for drum patterns)
  step: number; // Step position in the pattern (0-based)
  subStep?: number; // Sub-step for higher resolution (e.g., swing)
  velocity: number; // 0-127 MIDI velocity
  length: number; // Note length in steps
  pitch?: number; // MIDI note number for melodic content
  probability?: number; // 0-100 for humanization
  microTiming?: number; // Fine timing adjustment in milliseconds
}

export interface Pattern {
  id: string;
  name: string;
  length: number; // Pattern length in steps
  resolution: '1/4' | '1/8' | '1/16' | '1/32'; // Step resolution
  timeSignature: {
    numerator: number;
    denominator: number;
  };
  swing: number; // 0-100 swing percentage
  notes: NoteEvent[];
  tracks: string[]; // Track IDs used in this pattern
  metadata: {
    tempo?: number; // Suggested tempo
    key?: string; // Musical key for melodic patterns
    scale?: string; // Scale for melodic patterns
    genre?: string;
    description?: string;
    tags: string[];
  };
  quantization: {
    enabled: boolean;
    strength: number; // 0-100 quantization strength
    humanize: boolean; // Add subtle timing variations
  };
  createdAt: Date;
  updatedAt: Date;
  version: number; // For pattern versioning/history
}