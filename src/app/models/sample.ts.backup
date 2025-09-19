export interface Sample {
  id: string;
  name: string;
  filename: string;
  url?: string; // For remote samples
  data?: ArrayBuffer; // For local/uploaded samples
  format: 'wav' | 'mp3' | 'aiff' | 'ogg';
  metadata: {
    duration: number; // Duration in seconds
    sampleRate: number; // Sample rate in Hz
    bitDepth?: number; // Bit depth (16, 24, 32)
    channels: number; // 1 = mono, 2 = stereo
    fileSize: number; // File size in bytes
    originalKey?: string; // Musical key if applicable
    originalTempo?: number; // Original BPM if applicable
  };
  source: {
    type: 'built-in' | 'user-upload' | 'generated' | 'imported';
    author?: string;
    attribution?: string;
    license?: string;
    uploadedAt?: Date;
  };
  waveformData?: {
    peaks: number[]; // Waveform peak data for visualization
    length: number; // Number of data points
  };
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}