BeatForge Pro - Angular-Based Web MPC

### Project Overview
Create **BeatForge Pro**, a professional web-based MPC (Music Production Center) and beat-making application using Angular 20+, TypeScript, Tailwind CSS, and Web Audio API. The application should provide a complete music production environment directly in the browser, combining the tactile feel of hardware MPCs with modern web capabilities.

### Core Technology Stack
- **Frontend Framework**: Angular 20+ (standalone components, signals, new control flow)
- **Styling**: Tailwind CSS + Angular Material (custom themed)
- **State Management**: NgRx Signal Stores for audio state
- **Audio Engine**: Web Audio API with custom TypeScript wrappers
- **Storage**: IndexedDB for samples/projects via Firebase SDK
- **Deployment**: Firebase Hosting with PWA capabilities
- **Build**: Vite-based Angular build system

### Feature Requirements

#### 1. **Sequencer Grid (Heart of the Application)**
- **16-track sequencer** with adjustable pattern lengths (8, 16, 32, 64 steps)
- **Visual grid interface** showing active steps with LED-style indicators
- **Velocity-sensitive programming** with color-coded velocity levels
- **Pattern chaining** for creating full arrangements
- **Swing/groove templates** with adjustable timing
- **Real-time pattern recording** with quantization options

#### 2. **Dual-Mode Performance Interface**
- **Beat Pad Mode**: 
  - 4x4 velocity-sensitive pad grid (16 pads total)
  - RGB color coding for different sound categories
  - Visual feedback on pad press (glow/pulse animations)
  - Pad link/choke groups for hi-hat cutting
- **Keyboard Mode**:
  - Full 88-key piano interface (scrollable/zoomable)
  - Octave switching with visual indicators
  - Scale highlighting (major, minor, pentatonic, chromatic)
  - Chord mode for single-finger chord triggering
- **Smart switching** between modes with smooth transitions

#### 3. **Sound Library Architecture**
- **Pre-loaded sample categories**:
  - Kicks (808, 909, acoustic, trap, boom bap)
  - Snares (crisp, vintage, claps, rimshots)
  - Hi-hats (closed, open, pedal, shakers)
  - Percussion (congas, bongos, tambourines, cowbells)
  - Bass (sub, reese, stabs, 808 slides)
  - Melodic (pianos, strings, brass, synth leads)
  - FX (risers, impacts, sweeps, vinyl scratches)
  - Vocals (chops, ad-libs, chants)

#### 4. **Advanced Sampling System**
- **Multi-source recording**:
  - Microphone input with gain control
  - System audio capture (where supported)
  - Import from files (WAV, MP3, FLAC, OGG)
- **Sample Editor**:
  - Waveform visualization with zoom/pan
  - Precise trim points with snap-to-zero-crossing
  - Fade in/out curves (linear, exponential, logarithmic)
  - Normalize, reverse, pitch shift functions
  - Time-stretch without pitch change
  - Chop mode for auto-slicing to pads
- **Sample Management**:
  - Categorized library with search/filter
  - Favorites and recent samples
  - Cloud sync via Firebase Storage
  - Metadata tagging (BPM, key, genre)

#### 5. **Professional Mixer**
- **Per-track channel strips**:
  - Volume faders with dB markings
  - Pan knobs with center detent
  - 3-band EQ (low, mid, high)
  - Send effects (reverb, delay)
  - Solo/mute buttons
  - Track routing options
- **Master section**:
  - Master limiter/compressor
  - Master EQ
  - Output level meters with peak indicators

#### 6. **Project Management**
- **Auto-save** every 30 seconds to IndexedDB
- **Version history** with restore points
- **Export options**:
  - Full project as WAV/MP3
  - Individual stems
  - MIDI export for DAW integration
- **Collaboration features**:
  - Share projects via unique links
  - Real-time collaborative editing (Firebase Realtime DB)

### Design System (Dieter Rams-Inspired MPC Aesthetic)

#### Visual Principles
- **Minimalist brutalism**: Clean geometry with purposeful color accents
- **Hardware realism**: Subtle skeuomorphic elements that reference physical MPCs
- **Functional beauty**: Every visual element serves a purpose
- **Information hierarchy**: Clear visual flow from primary to secondary controls

#### Color Schemes

**Dark Theme (Default)**:
```scss
$surface-primary: #1a1a1a;    // Main background
$surface-raised: #2a2a2a;     // Card/panel backgrounds
$surface-overlay: #3a3a3a;    // Elevated elements
$accent-primary: #ff6b35;     // Orange-red for active states
$accent-secondary: #4ecdc4;   // Teal for secondary actions
$accent-tertiary: #ffe66d;    // Yellow for highlights
$text-primary: #f0f0f0;       // Main text
$text-secondary: #a0a0a0;     // Muted text
$pad-gradient: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
```

**Light Theme**:
```scss
$surface-primary: #f5f5f5;    // Main background
$surface-raised: #ffffff;     // Card/panel backgrounds
$surface-overlay: #fafafa;    // Elevated elements
$accent-primary: #ff5722;     // Deep orange for active states
$accent-secondary: #00bcd4;   // Cyan for secondary actions
$accent-tertiary: #ffc107;    // Amber for highlights
$text-primary: #212121;       // Main text
$text-secondary: #757575;     // Muted text
```

#### Component Design Patterns
- **Pads**: 3D beveled edges with LED glow on activation
- **Knobs**: Radial gradients with tick marks and value displays
- **Faders**: Vertical sliders with groove tracks and LED meters
- **Buttons**: Chunky, tactile appearance with press animations
- **Displays**: LCD-style screens with pixel grid overlays
- **Waveforms**: High-contrast with gradient fills

### Performance Requirements
- **Latency**: < 10ms audio latency using Web Audio API
- **Frame rate**: 60fps UI animations
- **Load time**: < 3 seconds initial load
- **Offline capable**: Full PWA with service workers
- **Mobile responsive**: Touch-optimized for tablets

### Angular Architecture

```typescript
// Component structure
src/
├── app/
│   ├── core/
│   │   ├── audio-engine/
│   │   ├── services/
│   │   └── models/
│   ├── features/
│   │   ├── sequencer/
│   │   ├── beat-pads/
│   │   ├── keyboard/
│   │   ├── sampler/
│   │   ├── mixer/
│   │   └── project-manager/
│   ├── shared/
│   │   ├── components/
│   │   ├── directives/
│   │   └── pipes/
│   └── store/
│       ├── audio-state/
│       ├── project-state/
│       └── ui-state/
```

### Key Technical Implementation Details
- Use Angular signals for reactive audio state management
- Implement Web Workers for audio processing to prevent UI blocking
- Use Canvas API for waveform visualization with WebGL acceleration
- Implement virtual scrolling for large sample libraries
- Use Web MIDI API for external controller support
- Implement touch gesture recognition for velocity-sensitive pad playing
- Use Firebase Functions for collaborative features and cloud processing

### Deliverables
1. Single-page Angular application with routing
2. Progressive Web App manifest for installability
3. Comprehensive gesture/keyboard shortcuts
4. Built-in tutorial/onboarding flow
5. Extensive sound library (500+ samples)
6. Documentation and tooltips throughout

**The goal**: Create a professional-grade beat-making tool that rivals desktop DAWs while maintaining the simplicity and immediate satisfaction of classic MPC hardware. Think Ableton Push meets FL Studio Mobile meets classic MPC, all running smoothly in a web browser with the design sensibility of Braun audio equipment.
