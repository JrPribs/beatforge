export interface PadInteraction {
  animationMs: number; // Animation duration in milliseconds
  soundPreview: boolean; // Whether to play sound on hover/touch
  hapticFeedback: boolean; // Haptic feedback for touch devices
  pressThreshold: number; // Pressure threshold for velocity sensitivity
}

export interface PadVisualState {
  backgroundColor: string;
  borderColor: string;
  textColor: string;
  shadowLevel: number; // 0-5 elevation level
  brightness: number; // 0-100 brightness multiplier
  scale: number; // 0.8-1.2 scale factor for animations
}

export interface PadAccessibility {
  label: string; // Screen reader label
  description?: string; // Extended description
  keyboardShortcut?: string; // Keyboard shortcut
  role: 'button' | 'gridcell'; // ARIA role
  ariaPressed?: boolean; // ARIA pressed state
}

export interface PadComponent {
  id: string; // e.g., "pad-1", "pad-0-0"
  padId: string; // Reference to Pad entity
  position: {
    row: number; // 0-3 for 4x4 grid
    column: number; // 0-3 for 4x4 grid
    gridIndex: number; // 0-15 linear index
  };
  label: string; // Display label (e.g., "Kick", "Snare")
  state: 'idle' | 'pressed' | 'recording' | 'disabled';
  colorRole: 'kick' | 'snare' | 'hat' | 'perc' | 'melodic' | 'fx' | 'other';
  visual: {
    idle: PadVisualState;
    pressed: PadVisualState;
    recording: PadVisualState;
    disabled: PadVisualState;
  };
  interaction: PadInteraction;
  accessibility: PadAccessibility;
  timing: {
    lastPressed?: Date; // Last interaction timestamp
    pressCount: number; // Total press count for analytics
    averageVelocity: number; // Running average velocity
  };
  performance: {
    velocity: number; // 0-127 last velocity
    microTiming: number; // Milliseconds from quantized position
    pressureSensitivity: boolean; // Whether pressure affects velocity
  };
  ui: {
    size: 'small' | 'medium' | 'large'; // Pad size variant
    showLabel: boolean; // Whether to show text label
    showIcon: boolean; // Whether to show instrument icon
    showWaveform: boolean; // Whether to show mini waveform
    customIcon?: string; // Custom icon identifier
  };
  responsive: {
    breakpoint: 'mobile' | 'tablet' | 'desktop';
    touchTargetSize: number; // Touch target size in pixels
    spacing: number; // Spacing between pads in pixels
    adaptiveLayout: boolean; // Whether to adapt to screen size
  };
}