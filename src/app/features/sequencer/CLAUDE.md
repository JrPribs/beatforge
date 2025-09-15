# Sequencer Feature - Development Guide

## Overview
The sequencer is the heart of BeatForge, providing a 16-step pattern-based sequencing interface that drives the rhythm and timing of the entire application.

## Feature Responsibilities

### Core Functionality
- **Step Programming**: 16-step grid with per-step activation
- **Multi-track Support**: Up to 16 simultaneous tracks
- **Pattern Playback**: Synchronized playback with visual feedback
- **BPM Control**: Tempo adjustment from 60-200 BPM
- **Pattern Management**: Save, load, copy, and clear patterns

### UI Components
- **SequencerGrid**: Main 16x16 step programming interface
- **TransportControls**: Play, stop, pause, and BPM controls
- **StepIndicator**: Visual playback position indicator
- **PatternControls**: Pattern length, swing, and quantization

## State Management

### SequencerStore Structure
```typescript
interface SequencerState {
  pattern: Pattern;
  currentStep: number;
  isPlaying: boolean;
  bpm: number;
  swing: number;
  patternLength: 16 | 32 | 64;
}

interface Pattern {
  id: string;
  name: string;
  tracks: Record<string, Step[]>;
  trackOrder: string[];
  length: number;
}

interface Step {
  active: boolean;
  velocity: number;  // 0-1
  timing: number;    // -0.5 to 0.5 (swing offset)
  probability: number; // 0-1 (future feature)
}
```

### Reactive Updates
```typescript
// Current step drives visual feedback
readonly currentStepHighlight = computed(() => {
  const step = this.currentStep();
  return this.pattern().tracks.map((track, trackIndex) => ({
    trackIndex,
    isActive: track[step]?.active ?? false,
    isCurrent: true
  }));
});

// BPM changes update Tone.js transport
effect(() => {
  const bpm = this.bpm();
  Tone.getTransport().bpm.value = bpm;
});
```

## Integration Points

### Audio Engine Integration
```typescript
// Schedule pattern events with sample-accurate timing
private schedulePattern(): void {
  const pattern = this.sequencerStore.pattern();
  const currentStep = this.sequencerStore.currentStep();

  Object.entries(pattern.tracks).forEach(([trackId, steps]) => {
    const step = steps[currentStep];
    if (step?.active) {
      const when = this.calculateStepTime(currentStep);
      this.audioEngine.triggerSample(trackId, step.velocity, when);
    }
  });
}

private calculateStepTime(stepIndex: number): number {
  const bpm = this.sequencerStore.bpm();
  const stepDuration = 60 / bpm / 4; // 16th notes
  return this.audioEngine.getCurrentTime() + stepDuration;
}
```

### Transport Synchronization
```typescript
// Use Tone.js Transport for precise timing
Tone.getTransport().scheduleRepeat((time) => {
  this.onTransportStep(time);
}, '16n');

private onTransportStep(time: number): void {
  const nextStep = (this.currentStep() + 1) % this.patternLength();
  this.sequencerStore.updateCurrentStep(nextStep);
  this.schedulePattern();
}
```

## Component Architecture

### Smart Components
- **SequencerContainerComponent**: Manages state and audio integration
- **TransportContainerComponent**: Handles playback controls

### Dumb Components
- **SequencerGridComponent**: Pure presentation of step grid
- **StepComponent**: Individual step cell with visual feedback
- **TransportButtonsComponent**: Play/stop button presentation

## Performance Considerations

### Efficient Rendering
```typescript
// Use trackBy for step rendering
trackByStepIndex(index: number, step: Step): number {
  return index;
}

// Minimize change detection with OnPush
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush
})
```

### Audio Performance
- Schedule audio events ahead of time (100ms lookahead)
- Batch audio operations to avoid context switching
- Use requestAnimationFrame for visual updates
- Avoid blocking operations in audio callbacks

## Testing Strategy

### Unit Tests
```typescript
describe('SequencerStore', () => {
  it('should toggle step activation correctly', () => {
    const store = new SequencerStore();
    store.toggleStep(0, 4);

    const pattern = store.pattern();
    expect(pattern.tracks['track-0'][4].active).toBe(true);
  });

  it('should handle invalid step indices gracefully', () => {
    const store = new SequencerStore();
    expect(() => store.toggleStep(0, 16)).toThrow();
  });
});
```

### Integration Tests
- Test transport synchronization with audio engine
- Verify pattern playback timing accuracy
- Validate BPM changes affect playback speed
- Test pattern save/load functionality

## Common Patterns

### Step Programming
```typescript
onStepClick(trackIndex: number, stepIndex: number): void {
  // Toggle step with visual feedback
  this.sequencerStore.toggleStep(trackIndex, stepIndex);

  // Provide immediate audio feedback
  if (this.shouldPlayPreview(trackIndex, stepIndex)) {
    this.previewStep(trackIndex);
  }
}
```

### Pattern Validation
```typescript
private validatePattern(pattern: Pattern): boolean {
  // Ensure pattern has required structure
  return pattern.tracks &&
         pattern.trackOrder &&
         pattern.trackOrder.every(id => pattern.tracks[id]);
}
```

## Keyboard Shortcuts
- **Spacebar**: Play/pause toggle
- **Enter**: Start/stop (return to beginning)
- **1-16**: Toggle steps on selected track
- **Shift + 1-16**: Select track
- **Ctrl + C/V**: Copy/paste patterns

## Accessibility
- ARIA labels for step states
- Keyboard navigation support
- Screen reader announcements for playback state
- High contrast mode support for step visibility