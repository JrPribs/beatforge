export interface ColorPalette {
  primary: string;
  secondary: string;
  surface: string;
  background: string;
  error: string;
  warning: string;
  success: string;
  info: string;
  onPrimary: string; // Text color on primary background
  onSecondary: string; // Text color on secondary background
  onSurface: string; // Text color on surface background
  onBackground: string; // Text color on background
  onError: string; // Text color on error background
}

export interface Typography {
  fontFamily: string;
  sizes: {
    xs: string; // Extra small text
    sm: string; // Small text
    md: string; // Medium/base text
    lg: string; // Large text
    xl: string; // Extra large text
    xxl: string; // Display text
  };
  weights: {
    light: number;
    normal: number;
    medium: number;
    semibold: number;
    bold: number;
  };
  lineHeights: {
    tight: number;
    normal: number;
    relaxed: number;
  };
}

export interface Elevation {
  levels: {
    0: string; // No shadow
    1: string; // Minimal shadow
    2: string; // Small shadow
    3: string; // Medium shadow
    4: string; // Large shadow
    5: string; // Extra large shadow
  };
}

export interface Spacing {
  scale: {
    0: string; // No spacing
    1: string; // Extra small
    2: string; // Small
    3: string; // Medium
    4: string; // Large
    5: string; // Extra large
    6: string; // XXL
    7: string; // XXXL
    8: string; // Maximum
  };
}

export interface UITheme {
  id: string; // Always "default" for now
  name: string;
  contrastMode: 'light' | 'dark';
  palette: ColorPalette;
  typography: Typography;
  elevation: Elevation;
  spacing: Spacing;
  borderRadius: {
    none: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
    full: string;
  };
  transitions: {
    duration: {
      fast: string; // 150ms
      normal: string; // 250ms
      slow: string; // 350ms
    };
    easing: {
      linear: string;
      easeIn: string;
      easeOut: string;
      easeInOut: string;
    };
  };
  mpc: {
    // MPC-specific design tokens
    padColors: {
      kick: string;
      snare: string;
      hat: string;
      perc: string;
      other: string;
    };
    padStates: {
      idle: {
        background: string;
        border: string;
        text: string;
      };
      pressed: {
        background: string;
        border: string;
        text: string;
      };
      recording: {
        background: string;
        border: string;
        text: string;
      };
    };
    transport: {
      background: string;
      border: string;
      buttonSize: string;
      spacing: string;
    };
  };
  accessibility: {
    focusRing: string;
    highContrast: boolean;
    reducedMotion: boolean;
    minTouchTarget: string; // 48px minimum
    minSpacing: string; // 8px minimum between touch targets
  };
}