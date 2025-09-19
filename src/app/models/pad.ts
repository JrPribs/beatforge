export interface Pad {
  id: string;
  position: {
    row: number;
    column: number;
  };
  label: string;
  sampleId: string; // Reference to Sample
  settings: {
    gain: number; // 0.0 - 2.0 (200% max)
    pitch: number; // -24 to +24 semitones
    startOffset: number; // 0.0 - 1.0 (percentage of sample)
    endOffset: number; // 0.0 - 1.0 (percentage of sample)
    reverse: boolean;
    chokeGroup?: number; // Optional choke group for hi-hats etc.
  };
  keyMapping?: string; // Keyboard key (e.g., 'q', 'w', 'e', 'r')
  midiNote?: number; // MIDI note number for hardware controllers
  color: {
    primary: string; // Hex color
    accent?: string; // Optional accent color for states
  };
  metadata: {
    instrumentType: 'kick' | 'snare' | 'hat' | 'crash' | 'perc' | 'melodic' | 'fx' | 'vocal' | 'other';
    description?: string;
    tags?: string[];
  };
}