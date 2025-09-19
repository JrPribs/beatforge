import { NoteEvent } from './pattern';

export interface GeneratedPattern {
  notes: NoteEvent[];
  length: number; // Pattern length in steps
  resolution: '1/4' | '1/8' | '1/16' | '1/32';
  metadata: {
    tempo: number;
    timeSignature: {
      numerator: number;
      denominator: number;
    };
    swing: number;
    key?: string;
    scale?: string;
    style: string;
  };
}

export interface AIResult {
  id: string;
  requestId: string; // Reference to AIRequest
  type: 'drum-pattern' | 'melody-generation' | 'bass-line' | 'chord-progression' | 'arrangement';
  status: 'generated' | 'previewed' | 'accepted' | 'rejected' | 'expired';
  content: {
    pattern?: GeneratedPattern;
    samples?: Array<{
      id: string;
      name: string;
      data: ArrayBuffer;
      metadata: Record<string, unknown>;
    }>;
    arrangement?: {
      sections: Array<{
        patternId: string;
        name: string;
        startBar: number;
        length: number;
      }>;
    };
    alternativeVersions?: GeneratedPattern[]; // Multiple variations
  };
  quality: {
    confidence: number; // 0-100 AI confidence score
    musicality: number; // 0-100 musical quality score
    coherence: number; // 0-100 coherence with context
    novelty: number; // 0-100 creativity/uniqueness score
  };
  preview: {
    isAvailable: boolean;
    previewUrl?: string; // URL for audio preview
    waveformData?: number[]; // Waveform visualization data
    duration?: number; // Preview duration in seconds
  };
  user: {
    rating?: number; // 1-5 user rating
    feedback?: string; // User feedback text
    accepted: boolean;
    acceptedAt?: Date;
    modifications?: Array<{
      parameter: string;
      oldValue: unknown;
      newValue: unknown;
      timestamp: Date;
    }>;
  };
  provenance: {
    generatedAt: Date;
    expiresAt?: Date; // When the result expires
    provider: string; // AI service provider
    modelVersion: string;
    parameters: Record<string, unknown>; // Original generation parameters
    seed?: number; // Random seed for reproducibility
  };
  integration: {
    patternId?: string; // ID of created pattern if accepted
    trackIds?: string[]; // IDs of created tracks if accepted
    projectModifications?: Array<{
      type: 'pattern-created' | 'track-created' | 'arrangement-updated';
      entityId: string;
      timestamp: Date;
    }>;
  };
  analytics: {
    previewCount: number;
    regenerationCount: number;
    sharingEnabled: boolean;
    usageMetrics?: Record<string, unknown>;
  };
}