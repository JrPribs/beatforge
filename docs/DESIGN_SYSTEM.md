# BeatForge Design System

## Design Philosophy

BeatForge follows Dieter Rams' principles of good design, emphasizing clarity, functionality, and purposeful minimalism. The interface balances professional audio software aesthetics with modern web standards, creating an environment conducive to creative music production.

### Core Principles

1. **Unobtrusive**: Dark interface reduces eye strain during extended sessions
2. **Understandable**: Clear visual hierarchy and consistent patterns
3. **Functional**: Every element serves a musical purpose
4. **Minimal**: As little design as possible, as much as necessary
5. **Accessible**: Inclusive design for all users and input methods

## Color System

### Base Color Palette

```scss
$colors: (
  // Background Colors
  'bg-primary': #0a0a0b,      // Deep black - main background
  'bg-secondary': #1a1a1d,    // Dark gray - elevated surfaces
  'bg-tertiary': #2d2d30,     // Medium gray - panel backgrounds
  'bg-elevated': #3a3a3d,     // Light gray - overlays and modals

  // Accent Colors
  'electric-blue': #00d4ff,   // Primary actions, selected states
  'jade': #00ff88,            // Recording/active states
  'orange': #ff6b35,          // Emphasis and warnings
  'violet': #b19cd9,          // Secondary actions
  'pale-red': #ff5e5e,        // Destructive actions

  // Text Colors
  'text-primary': #ffffff,     // Primary text and labels
  'text-secondary': #b3b3b3,   // Secondary text
  'text-muted': #666666,       // Disabled/muted text
  'text-accent': #00d4ff,      // Highlighted text

  // Utility Colors
  'border': #404040,           // Subtle borders
  'shadow': rgba(0, 0, 0, 0.5), // Drop shadows
  'overlay': rgba(0, 0, 0, 0.8), // Modal overlays
);
```

### Semantic Color Usage

```scss
// Track Type Colors
$track-colors: (
  'drums': #ff6b35,     // Orange - percussion elements
  'bass': #8b5a3c,      // Brown - low frequency content
  'melody': #00d4ff,    // Blue - melodic elements
  'pads': #b19cd9,      // Violet - atmospheric sounds
  'fx': #00ff88,        // Jade - sound effects
  'vocals': #ff9f43,    // Amber - vocal elements
);

// State Colors
$state-colors: (
  'playing': #00ff88,   // Green - currently playing
  'recording': #ff5e5e, // Red - recording state
  'muted': #666666,     // Gray - muted state
  'solo': #feca57,      // Yellow - solo state
  'loading': #00d4ff,   // Blue - loading state
);
```

## Typography System

### Font Stack
```scss
$fonts: (
  'primary': 'Inter, system-ui, -apple-system, sans-serif',
  'mono': 'JetBrains Mono, Consolas, Monaco, monospace',
);

// Font Sizes (Modular Scale - 1.25 ratio)
$font-sizes: (
  'xs': 0.75rem,    // 12px
  'sm': 0.875rem,   // 14px
  'base': 1rem,     // 16px
  'lg': 1.125rem,   // 18px
  'xl': 1.25rem,    // 20px
  '2xl': 1.5rem,    // 24px
  '3xl': 1.875rem,  // 30px
  '4xl': 2.25rem,   // 36px
);
```

### Typography Usage
```scss
// Primary Interface Labels
.label-primary {
  font-family: Inter, sans-serif;
  font-size: 0.875rem;
  font-weight: 500;
  color: #ffffff;
  letter-spacing: 0.025em;
}

// Secondary Labels
.label-secondary {
  font-family: Inter, sans-serif;
  font-size: 0.75rem;
  font-weight: 400;
  color: #b3b3b3;
  letter-spacing: 0.05em;
}

// Numeric Displays (BPM, measures, etc.)
.text-numeric {
  font-family: 'JetBrains Mono', monospace;
  font-size: 1rem;
  font-weight: 600;
  color: #00d4ff;
  letter-spacing: 0.1em;
}
```

## Component Library

### Audio Controls

#### Knob Component
```scss
.bf-knob {
  position: relative;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, #2d2d30 0%, #1a1a1d 100%);
  border: 1px solid rgba(255, 255, 255, 0.1);
  cursor: grab;

  // Subtle depth
  box-shadow:
    inset 0 2px 4px rgba(0, 0, 0, 0.3),
    0 1px 2px rgba(255, 255, 255, 0.05);

  // Indicator line
  &::before {
    content: '';
    position: absolute;
    top: 4px;
    left: 50%;
    width: 2px;
    height: 12px;
    background: #00d4ff;
    transform: translateX(-50%);
    border-radius: 1px;
    transition: transform 0.2s ease;
  }

  &:hover {
    transform: scale(1.05);
    box-shadow:
      inset 0 2px 4px rgba(0, 0, 0, 0.3),
      0 4px 8px rgba(0, 212, 255, 0.2);
  }

  &:active {
    cursor: grabbing;
    transform: scale(0.95);
  }
}
```

#### Beat Pad Component
```scss
.bf-beat-pad {
  width: 80px;
  height: 80px;
  border-radius: 8px;
  background: linear-gradient(145deg, #2d2d30 0%, #1a1a1d 100%);
  border: 2px solid transparent;
  cursor: pointer;
  transition: all 0.15s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;

  // Velocity-sensitive glow
  &::after {
    content: '';
    position: absolute;
    inset: -2px;
    border-radius: inherit;
    opacity: 0;
    transition: opacity 0.15s ease;
  }

  &.active {
    border-color: #00ff88;
    background: linear-gradient(145deg, #00ff88 0%, #00d4aa 100%);
    box-shadow: 0 0 20px rgba(0, 255, 136, 0.4);
  }

  &.triggered {
    animation: pad-trigger 0.15s ease-out;
  }
}

@keyframes pad-trigger {
  0% { transform: scale(1); }
  50% {
    transform: scale(0.95);
    box-shadow: 0 0 30px rgba(0, 255, 136, 0.6);
  }
  100% { transform: scale(1); }
}
```

#### Fader Component
```scss
.bf-fader {
  width: 40px;
  height: 200px;
  position: relative;

  &__track {
    position: absolute;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    width: 4px;
    height: calc(100% - 20px);
    background: linear-gradient(to bottom, #404040 0%, #2d2d30 100%);
    border-radius: 2px;

    &::before {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: var(--fader-value, 50%);
      background: linear-gradient(to top, #00d4ff 0%, #0099cc 100%);
      border-radius: 2px;
      transition: height 0.1s ease;
    }
  }

  &__handle {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    bottom: var(--fader-value, 50%);
    width: 20px;
    height: 20px;
    background: linear-gradient(135deg, #ffffff 0%, #e0e0e0 100%);
    border-radius: 4px;
    border: 1px solid #404040;
    cursor: grab;
    transition: all 0.2s ease;

    &:hover {
      transform: translateX(-50%) scale(1.1);
      box-shadow: 0 2px 8px rgba(0, 212, 255, 0.3);
    }

    &:active {
      cursor: grabbing;
    }
  }
}
```

### Layout Components

#### Panel Component
```scss
.bf-panel {
  background: #1a1a1d;
  border: 1px solid #404040;
  border-radius: 8px;
  padding: 16px;

  &__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 12px;
    padding-bottom: 8px;
    border-bottom: 1px solid #404040;
  }

  &__title {
    font-size: 0.875rem;
    font-weight: 600;
    color: #ffffff;
    letter-spacing: 0.025em;
  }

  &__content {
    // Panel content styling
  }
}
```

#### Grid System
```scss
// Main Application Layout
.bf-app-grid {
  height: 100vh;
  display: grid;
  grid-template-areas:
    "header header header"
    "sidebar main inspector"
    "sidebar timeline inspector";
  grid-template-columns: 240px 1fr 280px;
  grid-template-rows: 60px 1fr 200px;
  gap: 1px;
  background: #0a0a0b;
}

// Sequencer Grid
.bf-sequencer-grid {
  display: grid;
  grid-template-columns: repeat(16, minmax(60px, 1fr));
  grid-auto-rows: 80px;
  gap: 2px;
  padding: 8px;
  background: #0a0a0b;
}
```

## Responsive Design

### Breakpoints
```scss
$breakpoints: (
  'mobile': 480px,
  'tablet': 768px,
  'desktop': 1024px,
  'large': 1440px,
  'xl': 1920px
);

@mixin respond-to($breakpoint) {
  @media (min-width: map-get($breakpoints, $breakpoint)) {
    @content;
  }
}
```

### Mobile Adaptations
```scss
@media (max-width: 768px) {
  .bf-app-grid {
    grid-template-areas:
      "header"
      "main"
      "timeline";
    grid-template-columns: 1fr;
    grid-template-rows: 60px 1fr 200px;
  }

  .bf-beat-pad {
    width: 60px;
    height: 60px;
  }

  .bf-knob {
    width: 40px;
    height: 40px;
  }
}
```

## Animation & Interactions

### Transitions
```scss
// Standard easing curves
$ease-out-cubic: cubic-bezier(0.33, 1, 0.68, 1);
$ease-in-out-cubic: cubic-bezier(0.65, 0, 0.35, 1);

// Common transition durations
$transition-fast: 0.15s;
$transition-normal: 0.25s;
$transition-slow: 0.35s;
```

### Micro-interactions
```scss
// Button press feedback
.bf-button {
  transition: all $transition-fast $ease-out-cubic;

  &:active {
    transform: scale(0.96);
  }
}

// Loading states
.bf-loading {
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(
      90deg,
      transparent,
      rgba(0, 212, 255, 0.2),
      transparent
    );
    animation: loading-shimmer 1.5s ease-in-out infinite;
  }
}

@keyframes loading-shimmer {
  0% { left: -100%; }
  100% { left: 100%; }
}
```

## Accessibility

### Focus Management
```scss
// Focus ring for keyboard navigation
.bf-focus-ring {
  &:focus-visible {
    outline: 2px solid #00d4ff;
    outline-offset: 2px;
    border-radius: 4px;
  }
}

// High contrast mode support
@media (prefers-contrast: high) {
  .bf-knob {
    border-width: 2px;
    border-color: #ffffff;
  }

  .bf-beat-pad {
    border-width: 3px;
  }
}

// Reduced motion support
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

### Screen Reader Support
```scss
.bf-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
```

## Tailwind CSS Integration

### Custom Configuration
```javascript
// tailwind.config.js
module.exports = {
  content: ["./src/**/*.{html,ts}"],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'bf': {
          'bg-primary': '#0a0a0b',
          'bg-secondary': '#1a1a1d',
          'bg-tertiary': '#2d2d30',
          'electric-blue': '#00d4ff',
          'jade': '#00ff88',
          'orange': '#ff6b35',
          'violet': '#b19cd9',
          'pale-red': '#ff5e5e',
        }
      },
      fontFamily: {
        'sans': ['Inter', 'system-ui', 'sans-serif'],
        'mono': ['JetBrains Mono', 'monospace'],
      },
      animation: {
        'pad-trigger': 'pad-trigger 0.15s ease-out',
        'loading-shimmer': 'loading-shimmer 1.5s ease-in-out infinite',
      },
    }
  },
  plugins: [
    require('@tailwindcss/forms'),
  ]
}
```

### Utility Classes
```scss
@layer components {
  .bf-knob-base {
    @apply relative w-12 h-12 rounded-full cursor-grab;
    @apply bg-gradient-to-br from-bf-bg-tertiary to-bf-bg-secondary;
    @apply border border-white/10 transition-all duration-200;
  }

  .bf-pad-base {
    @apply w-20 h-20 rounded-lg cursor-pointer;
    @apply bg-gradient-to-br from-bf-bg-tertiary to-bf-bg-secondary;
    @apply border-2 border-transparent transition-all duration-150;
  }

  .bf-panel-base {
    @apply bg-bf-bg-secondary border border-white/25 rounded-lg p-4;
  }
}
```

## Implementation Guidelines

### Component Development
1. **Start with semantic HTML** - Use appropriate HTML elements
2. **Layer on styling** - Apply base styles, then variations
3. **Add interactions** - Implement hover, focus, and active states
4. **Test accessibility** - Verify keyboard navigation and screen reader support
5. **Optimize performance** - Use CSS containment and will-change sparingly

### Design Token Usage
1. **Use design tokens** - Reference color and spacing variables consistently
2. **Maintain consistency** - Follow established patterns for similar components
3. **Document variations** - Create clear guidelines for component variations
4. **Test across devices** - Verify responsive behavior on various screen sizes

### Quality Assurance
1. **Cross-browser testing** - Test on Chrome, Firefox, Safari, and Edge
2. **Performance validation** - Ensure smooth 60fps animations
3. **Accessibility compliance** - Meet WCAG 2.1 AA standards
4. **Mobile optimization** - Touch-friendly targets and gestures

---

This design system provides a comprehensive foundation for building consistent, accessible, and performant user interfaces that support the creative music production workflow of BeatForge.