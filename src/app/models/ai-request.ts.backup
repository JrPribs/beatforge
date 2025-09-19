export interface DrumPatternRequest {
  style: 'boom-bap' | 'trap' | 'house' | 'techno' | 'funk' | 'jazz' | 'rock' | 'latin' | 'afrobeat' | 'custom';
  tempo: number;
  timeSignature: {
    numerator: number;
    denominator: number;
  };
  swing: number; // 0-100
  complexity: 'simple' | 'medium' | 'complex'; // Pattern complexity
  density: 'sparse' | 'medium' | 'dense'; // Note density
  length: number; // Pattern length in bars
  emphasis: {
    kick: 'minimal' | 'normal' | 'heavy';
    snare: 'minimal' | 'normal' | 'heavy';
    hihat: 'minimal' | 'normal' | 'heavy';
    percussion: 'minimal' | 'normal' | 'heavy';
  };
  humanization: {
    timing: number; // 0-100 timing variation
    velocity: number; // 0-100 velocity variation
  };
  constraints?: {
    kitId: string; // Must use specific kit
    excludedPads?: string[]; // Pads to avoid
    requiredPads?: string[]; // Pads that must be used
  };
}

export interface MelodyGenerationRequest {
  key: string; // Musical key (e.g., 'C', 'F#', 'Bb')
  scale: 'major' | 'minor' | 'dorian' | 'mixolydian' | 'pentatonic' | 'blues' | 'chromatic';
  octaveRange: {
    min: number; // MIDI octave number
    max: number; // MIDI octave number
  };
  tempo: number;
  timeSignature: {
    numerator: number;
    denominator: number;
  };
  length: number; // Length in bars
  density: 'sparse' | 'medium' | 'dense'; // Note density
  rhythmicComplexity: 'simple' | 'medium' | 'complex';
  melodicDirection: 'ascending' | 'descending' | 'mixed' | 'static';
  chordProgression?: string[]; // Optional chord progression to follow
  style: 'classical' | 'jazz' | 'pop' | 'electronic' | 'ambient' | 'experimental';
}

export interface AIRequest {
  id: string;
  type: 'drum-pattern' | 'melody-generation' | 'bass-line' | 'chord-progression' | 'arrangement';
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  parameters: DrumPatternRequest | MelodyGenerationRequest | Record<string, unknown>;
  context: {
    projectId: string;
    currentPatternId?: string; // Pattern to base generation on
    referenceTrackIds?: string[]; // Tracks to consider for context
    userIntent?: string; // Free-form user description
  };
  processing: {
    submittedAt: Date;
    startedAt?: Date;
    completedAt?: Date;
    estimatedDuration?: number; // Estimated processing time in seconds
    progress?: number; // 0-100 completion percentage
  };
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    retryable: boolean;
  };
  metadata: {
    provider?: string; // AI service provider
    modelVersion?: string;
    cost?: number; // Processing cost if applicable
    credits?: number; // Credits consumed
  };
  privacy: {
    dataUsage: 'training-allowed' | 'training-prohibited' | 'anonymous';
    retention: 'session' | 'project' | 'permanent';
  };
}