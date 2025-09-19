export interface TransportButton {
  id: string;
  type: 'play' | 'stop' | 'record' | 'pause' | 'loop';
  state: 'enabled' | 'disabled' | 'active' | 'recording';
  keyboardShortcut?: string; // e.g., 'Space', 'R'
  tooltip: string;
  icon: string; // Icon identifier
  accessibility: {
    label: string;
    description: string;
    ariaPressed?: boolean;
  };
}

export interface TempoControl {
  bpm: number; // Current tempo
  min: number; // Minimum BPM (typically 60)
  max: number; // Maximum BPM (typically 200)
  step: number; // BPM increment step (typically 1)
  tapTempo: {
    enabled: boolean;
    taps: Date[]; // Recent tap timestamps
    averageBpm?: number; // Calculated from taps
    maxTaps: number; // Max taps to consider (typically 4)
  };
  sync: {
    external: boolean; // Sync to external clock
    source?: 'midi' | 'audio' | 'network';
    drift: number; // Clock drift in milliseconds
  };
}

export interface SwingControl {
  swing: number; // 0-100 swing percentage
  type: '16th' | '8th' | '32nd'; // Swing resolution
  enabled: boolean;
  presets: Array<{
    name: string;
    value: number;
    type: '16th' | '8th' | '32nd';
  }>;
}

export interface MetronomeSettings {
  enabled: boolean;
  volume: number; // 0-100 metronome volume
  accentBeats: boolean; // Accent first beat of bar
  countIn: number; // Count-in bars (0-4)
  sound: 'click' | 'beep' | 'stick' | 'custom';
  visualization: {
    enabled: boolean;
    type: 'blink' | 'bounce' | 'pulse';
  };
}

export interface TimeSignature {
  numerator: number; // Beats per bar
  denominator: number; // Note value for beat
  compound: boolean; // Compound time signature
  display: string; // Display format (e.g., "4/4")
}

export interface PositionDisplay {
  bars: number; // Current bar position (1-based)
  beats: number; // Current beat position (1-based)
  ticks: number; // Current tick position
  totalBars: number; // Total bars in arrangement
  timeFormat: 'bars-beats' | 'minutes-seconds' | 'samples';
  showTotal: boolean; // Show total time/length
}

export interface TransportBar {
  id: string; // Always "main-transport"
  layout: 'horizontal' | 'vertical' | 'compact';
  position: 'top' | 'bottom' | 'floating';
  buttons: {
    play: TransportButton;
    stop: TransportButton;
    record: TransportButton;
    pause?: TransportButton;
    loop?: TransportButton;
  };
  tempo: TempoControl;
  swing: SwingControl;
  timeSignature: TimeSignature;
  metronome: MetronomeSettings;
  position: PositionDisplay;
  playback: {
    isPlaying: boolean;
    isRecording: boolean;
    isPaused: boolean;
    isLooping: boolean;
    startTime?: Date; // When playback started
    recordingStartTime?: Date; // When recording started
  };
  ui: {
    grouping: 'all-together' | 'logical-groups' | 'separate-sections';
    spacing: 'compact' | 'normal' | 'relaxed';
    showLabels: boolean;
    showValues: boolean;
    responsiveBreakpoints: {
      mobile: string; // CSS breakpoint for mobile layout
      tablet: string; // CSS breakpoint for tablet layout
    };
  };
  accessibility: {
    keyboardNavigation: boolean;
    focusManagement: 'auto' | 'manual';
    announcements: boolean; // Screen reader announcements
    highContrast: boolean;
  };
  mpc: {
    // MPC-inspired visual elements
    ledDisplay: {
      enabled: boolean;
      format: 'numeric' | 'dot-matrix';
      brightness: number; // 0-100
      color: string;
    };
    hardwareStyle: {
      enabled: boolean;
      buttonStyle: 'flat' | 'raised' | 'mechanical';
      panelTexture: boolean;
    };
  };
}