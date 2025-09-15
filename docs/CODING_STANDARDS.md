# BeatForge Coding Standards

## Overview

This document establishes comprehensive coding standards for BeatForge Pro, ensuring consistent, maintainable, and high-performance code across all team members. These standards are specifically tailored for Angular 20+, audio processing applications, and modern TypeScript development.

## General Principles

### Code Philosophy
1. **Simplicity First**: Write the simplest solution that solves the current problem
2. **Performance Conscious**: Optimize for real-time audio processing requirements
3. **Type Safety**: Leverage TypeScript's strict type system throughout
4. **Testability**: Write code that is easy to test and debug
5. **Maintainability**: Code should be self-documenting and easy to modify

### SOLID Principles Application
- **Single Responsibility**: Each class/function has one reason to change
- **Open/Closed**: Open for extension, closed for modification
- **Liskov Substitution**: Subtypes must be substitutable for their base types
- **Interface Segregation**: Clients shouldn't depend on interfaces they don't use
- **Dependency Inversion**: Depend on abstractions, not concretions

## TypeScript Standards

### Type Definitions
```typescript
// ✅ Good: Explicit interface definitions
interface AudioPattern {
  readonly id: string;
  readonly steps: readonly Step[];
  readonly trackId: string;
  readonly length: 16 | 32 | 64;
}

interface Step {
  readonly active: boolean;
  readonly velocity: number; // 0-1
  readonly timing: number;   // 0-1 (swing/timing offset)
}

// ✅ Good: Union types for controlled values
type TrackType = 'drums' | 'bass' | 'melody' | 'pads' | 'fx' | 'vocals';
type PlaybackState = 'stopped' | 'playing' | 'paused' | 'recording';

// ❌ Avoid: any type
let audioData: any; // DON'T

// ✅ Good: Use unknown when type is uncertain
let audioData: unknown;
if (isAudioBuffer(audioData)) {
  // Type narrowing through type guards
  processAudioBuffer(audioData);
}
```

### Type Guards and Narrowing
```typescript
// ✅ Good: Type guard functions
function isAudioBuffer(value: unknown): value is AudioBuffer {
  return value instanceof AudioBuffer;
}

function isValidBPM(value: number): value is number {
  return value >= 60 && value <= 200 && Number.isInteger(value);
}

// ✅ Good: Use type guards for runtime validation
function processBPMChange(newBPM: unknown): void {
  if (typeof newBPM === 'number' && isValidBPM(newBPM)) {
    this.setBPM(newBPM);
  } else {
    throw new Error(`Invalid BPM value: ${newBPM}`);
  }
}
```

### Generics Usage
```typescript
// ✅ Good: Generic interfaces for reusable patterns
interface AudioNode<T extends AudioParam = AudioParam> {
  readonly id: string;
  readonly type: string;
  readonly parameters: Record<string, T>;
  connect<U extends AudioNode>(destination: U): U;
  disconnect(): void;
}

// ✅ Good: Constrained generics
interface EffectConfig<T extends Record<string, number>> {
  readonly type: string;
  readonly parameters: T;
}

type ReverbConfig = EffectConfig<{
  roomSize: number;
  damping: number;
  wetLevel: number;
}>;
```

## Angular Standards

### Component Architecture

#### Component Structure
```typescript
// ✅ Good: Standalone component with proper structure
@Component({
  selector: 'bf-beat-pad',
  template: `
    <button
      class="beat-pad"
      [class.active]="isActive()"
      [class.triggered]="isTriggered()"
      [style.background-color]="padColor()"
      (mousedown)="onTrigger($event)"
      (touchstart)="onTrigger($event)"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-pressed]="isActive()"
    >
      <span class="pad-label">{{ label() }}</span>
      <span class="sr-only">{{ description() }}</span>
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.velocity-sensitive]': 'velocitySensitive()',
    '[tabindex]': 'tabIndex()',
  }
})
export class BeatPadComponent {
  // ✅ Good: Use input() function instead of decorator
  readonly sample = input.required<AudioSample>();
  readonly label = input<string>('');
  readonly velocitySensitive = input<boolean>(true);
  readonly disabled = input<boolean>(false);

  // ✅ Good: Use output() function instead of decorator
  readonly triggered = output<TriggerEvent>();

  // ✅ Good: Private services with inject()
  private readonly audioEngine = inject(AudioEngineService);
  private readonly logger = inject(LoggerService);

  // ✅ Good: Computed values for derived state
  readonly isActive = computed(() =>
    !this.disabled() && this.sample().loaded
  );

  readonly padColor = computed(() =>
    this.sample().category.color
  );

  readonly ariaLabel = computed(() =>
    `${this.label()} pad, ${this.sample().name}`
  );

  // ✅ Good: Signal for component state
  private readonly _isTriggered = signal(false);
  readonly isTriggered = this._isTriggered.asReadonly();

  onTrigger(event: MouseEvent | TouchEvent): void {
    if (!this.isActive()) return;

    const velocity = this.calculateVelocity(event);
    const triggerEvent: TriggerEvent = {
      sample: this.sample(),
      velocity,
      timestamp: performance.now()
    };

    this.playFeedback();
    this.triggered.emit(triggerEvent);

    this.logger.debug('Pad triggered', {
      sample: this.sample().id,
      velocity
    });
  }

  private calculateVelocity(event: MouseEvent | TouchEvent): number {
    if (!this.velocitySensitive()) return 0.8;

    // Touch event velocity calculation
    if (event instanceof TouchEvent && event.touches[0]?.force) {
      return Math.min(event.touches[0].force * 2, 1);
    }

    // Mouse event velocity (simplified)
    return 0.8;
  }

  private playFeedback(): void {
    this._isTriggered.set(true);
    setTimeout(() => this._isTriggered.set(false), 150);
  }
}
```

#### Smart vs Dumb Components
```typescript
// ✅ Good: Smart component - manages state and business logic
@Component({
  selector: 'bf-sequencer-container',
  template: `
    <bf-sequencer
      [pattern]="pattern()"
      [currentStep]="currentStep()"
      [isPlaying]="isPlaying()"
      [tracks]="tracks()"
      (stepToggle)="onStepToggle($event)"
      (playToggle)="onPlayToggle()"
      (bpmChange)="onBPMChange($event)"
    />
  `
})
export class SequencerContainerComponent {
  private readonly sequencerStore = inject(SequencerStore);

  readonly pattern = this.sequencerStore.pattern;
  readonly currentStep = this.sequencerStore.currentStep;
  readonly isPlaying = this.sequencerStore.isPlaying;
  readonly tracks = this.sequencerStore.tracks;

  onStepToggle(event: StepToggleEvent): void {
    this.sequencerStore.toggleStep(event.track, event.step);
  }

  onPlayToggle(): void {
    this.sequencerStore.togglePlayback();
  }

  onBPMChange(bpm: number): void {
    this.sequencerStore.setBPM(bpm);
  }
}

// ✅ Good: Dumb component - pure presentation
@Component({
  selector: 'bf-sequencer',
  template: `
    <div class="sequencer-grid">
      @for (track of tracks(); track track.id) {
        <bf-track-row
          [track]="track"
          [pattern]="getTrackPattern(track.id)"
          [currentStep]="currentStep()"
          (stepToggle)="stepToggle.emit($event)"
        />
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SequencerComponent {
  readonly pattern = input.required<Pattern>();
  readonly currentStep = input.required<number>();
  readonly isPlaying = input.required<boolean>();
  readonly tracks = input.required<readonly Track[]>();

  readonly stepToggle = output<StepToggleEvent>();

  getTrackPattern(trackId: string): readonly Step[] {
    return this.pattern().tracks[trackId] ?? [];
  }
}
```

### Service Architecture

#### Audio Services
```typescript
// ✅ Good: Service with proper error handling and lifecycle
@Injectable({ providedIn: 'root' })
export class AudioEngineService implements OnDestroy {
  private readonly logger = inject(LoggerService);
  private readonly destroyer = inject(DestroyRef);

  // ✅ Good: Private implementation, public readonly interface
  private readonly _context = signal<AudioContext | null>(null);
  private readonly _isInitialized = signal(false);
  private readonly _masterGain = signal<GainNode | null>(null);

  readonly context = this._context.asReadonly();
  readonly isInitialized = this._isInitialized.asReadonly();
  readonly masterVolume = signal(0.8);

  // ✅ Good: Computed values for derived state
  readonly isReady = computed(() =>
    this._isInitialized() && this._context() !== null
  );

  constructor() {
    // ✅ Good: Effect for reactive updates
    effect(() => {
      const gain = this._masterGain();
      const volume = this.masterVolume();

      if (gain) {
        gain.gain.setValueAtTime(volume, this.getCurrentTime());
      }
    });

    // ✅ Good: Cleanup on destroy
    this.destroyer.onDestroy(() => {
      this.cleanup();
    });
  }

  async initialize(): Promise<void> {
    try {
      if (this._isInitialized()) {
        this.logger.warn('Audio engine already initialized');
        return;
      }

      const audioContext = new AudioContext({
        latencyHint: 'interactive',
        sampleRate: 44100
      });

      await this.resumeContextIfNeeded(audioContext);

      const masterGain = audioContext.createGain();
      masterGain.connect(audioContext.destination);
      masterGain.gain.value = this.masterVolume();

      this._context.set(audioContext);
      this._masterGain.set(masterGain);
      this._isInitialized.set(true);

      this.logger.info('Audio engine initialized', {
        sampleRate: audioContext.sampleRate,
        latency: audioContext.baseLatency
      });

    } catch (error) {
      this.logger.error('Failed to initialize audio engine', error);
      throw new AudioEngineError('Initialization failed', { cause: error });
    }
  }

  getCurrentTime(): number {
    const context = this._context();
    if (!context) {
      throw new AudioEngineError('Audio context not initialized');
    }
    return context.currentTime;
  }

  private async resumeContextIfNeeded(context: AudioContext): Promise<void> {
    if (context.state === 'suspended') {
      await context.resume();
      this.logger.debug('Audio context resumed');
    }
  }

  private cleanup(): void {
    const context = this._context();
    if (context && context.state !== 'closed') {
      context.close().catch(error => {
        this.logger.error('Error closing audio context', error);
      });
    }

    this._context.set(null);
    this._masterGain.set(null);
    this._isInitialized.set(false);
  }

  ngOnDestroy(): void {
    this.cleanup();
  }
}
```

#### State Management with Signals
```typescript
// ✅ Good: Feature store with signals
@Injectable()
export class SequencerStore {
  // Private state
  private readonly _pattern = signal<Pattern>(createEmptyPattern());
  private readonly _currentStep = signal(0);
  private readonly _isPlaying = signal(false);
  private readonly _bpm = signal(120);

  // Public readonly access
  readonly pattern = this._pattern.asReadonly();
  readonly currentStep = this._currentStep.asReadonly();
  readonly isPlaying = this._isPlaying.asReadonly();
  readonly bpm = this._bpm.asReadonly();

  // ✅ Good: Computed values for complex derivations
  readonly activeSteps = computed(() => {
    const pattern = this._pattern();
    return Object.entries(pattern.tracks).map(([trackId, steps]) => ({
      trackId,
      activeSteps: steps.map((step, index) => ({ index, active: step.active }))
        .filter(step => step.active)
    }));
  });

  readonly patternLength = computed(() => this._pattern().length);

  readonly playbackInfo = computed(() => ({
    isPlaying: this._isPlaying(),
    currentStep: this._currentStep(),
    bpm: this._bpm(),
    progress: this._currentStep() / this.patternLength()
  }));

  // ✅ Good: Action methods with validation
  toggleStep(trackIndex: number, stepIndex: number): void {
    const currentPattern = this._pattern();
    const trackId = currentPattern.trackOrder[trackIndex];

    if (!trackId || !currentPattern.tracks[trackId]) {
      throw new Error(`Invalid track index: ${trackIndex}`);
    }

    if (stepIndex < 0 || stepIndex >= currentPattern.length) {
      throw new Error(`Invalid step index: ${stepIndex}`);
    }

    this._pattern.update(pattern => ({
      ...pattern,
      tracks: {
        ...pattern.tracks,
        [trackId]: pattern.tracks[trackId].map((step, index) =>
          index === stepIndex ? { ...step, active: !step.active } : step
        )
      }
    }));
  }

  setBPM(bpm: number): void {
    if (!isValidBPM(bpm)) {
      throw new Error(`Invalid BPM: ${bpm}. Must be between 60-200.`);
    }

    this._bpm.set(bpm);
  }

  togglePlayback(): void {
    this._isPlaying.update(playing => !playing);

    if (!this._isPlaying()) {
      this._currentStep.set(0);
    }
  }

  updateCurrentStep(step: number): void {
    if (step < 0 || step >= this.patternLength()) {
      throw new Error(`Invalid step: ${step}`);
    }

    this._currentStep.set(step);
  }
}
```

## Audio-Specific Standards

### Web Audio API Integration
```typescript
// ✅ Good: Proper audio node lifecycle management
export class AudioNodeManager {
  private readonly activeNodes = new Set<AudioNode>();
  private readonly nodePool = new Map<string, AudioNode[]>();

  createGainNode(context: AudioContext): GainNode {
    const node = context.createGain();
    this.trackNode(node);
    return node;
  }

  createOscillator(context: AudioContext): OscillatorNode {
    const oscillator = context.createOscillator();

    // ✅ Good: Auto-cleanup on end
    oscillator.addEventListener('ended', () => {
      this.untrackNode(oscillator);
    });

    this.trackNode(oscillator);
    return oscillator;
  }

  private trackNode(node: AudioNode): void {
    this.activeNodes.add(node);
  }

  private untrackNode(node: AudioNode): void {
    this.activeNodes.delete(node);
  }

  cleanup(): void {
    this.activeNodes.forEach(node => {
      try {
        node.disconnect();
      } catch (error) {
        console.warn('Error disconnecting audio node:', error);
      }
    });

    this.activeNodes.clear();
    this.nodePool.clear();
  }
}
```

### Tone.js Integration Patterns
```typescript
// ✅ Good: Service wrapper for Tone.js
@Injectable({ providedIn: 'root' })
export class ToneEngineService {
  private readonly samplers = new Map<string, Tone.Sampler>();
  private readonly effects = new Map<string, Tone.Effect>();

  async createDrumSampler(samples: Record<string, string>): Promise<Tone.Sampler> {
    return new Promise((resolve, reject) => {
      const sampler = new Tone.Sampler({
        urls: samples,
        onload: () => resolve(sampler),
        onerror: (error) => reject(new Error(`Failed to load samples: ${error}`))
      }).toDestination();

      this.samplers.set('drums', sampler);
    });
  }

  triggerSample(
    samplerName: string,
    note: string,
    velocity: number = 0.8,
    time?: number
  ): void {
    const sampler = this.samplers.get(samplerName);
    if (!sampler) {
      throw new Error(`Sampler not found: ${samplerName}`);
    }

    const when = time ?? Tone.now();
    sampler.triggerAttackRelease(note, '8n', when, velocity);
  }

  dispose(): void {
    this.samplers.forEach(sampler => sampler.dispose());
    this.effects.forEach(effect => effect.dispose());
    this.samplers.clear();
    this.effects.clear();
  }
}
```

## Error Handling

### Audio-Specific Error Classes
```typescript
// ✅ Good: Custom error classes for different error types
export class AudioEngineError extends Error {
  constructor(message: string, public readonly context?: Record<string, unknown>) {
    super(message);
    this.name = 'AudioEngineError';
  }
}

export class SampleLoadError extends AudioEngineError {
  constructor(sampleUrl: string, cause?: Error) {
    super(`Failed to load sample: ${sampleUrl}`, { sampleUrl, cause });
    this.name = 'SampleLoadError';
  }
}

export class AudioContextError extends AudioEngineError {
  constructor(message: string, public readonly contextState?: AudioContextState) {
    super(message);
    this.name = 'AudioContextError';
  }
}
```

### Error Handling Patterns
```typescript
// ✅ Good: Comprehensive error handling in services
async loadSample(url: string): Promise<AudioBuffer> {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new SampleLoadError(url,
        new Error(`HTTP ${response.status}: ${response.statusText}`)
      );
    }

    const arrayBuffer = await response.arrayBuffer();
    const audioContext = this.getAudioContext();

    return await audioContext.decodeAudioData(arrayBuffer);

  } catch (error) {
    if (error instanceof SampleLoadError) {
      throw error;
    }

    // ✅ Good: Log error with context before re-throwing
    this.logger.error('Unexpected error loading sample', { url, error });
    throw new SampleLoadError(url, error as Error);
  }
}

// ✅ Good: Component error boundary pattern
@Component({
  template: `
    @if (errorState(); as error) {
      <bf-error-display [error]="error" (retry)="retry()" />
    } @else {
      <ng-content />
    }
  `
})
export class AudioErrorBoundaryComponent {
  readonly errorState = signal<Error | null>(null);

  constructor() {
    // ✅ Good: Global error handler registration
    inject(ErrorHandler).handleError = (error: Error) => {
      if (this.isAudioError(error)) {
        this.errorState.set(error);
      }
    };
  }

  retry(): void {
    this.errorState.set(null);
  }

  private isAudioError(error: Error): boolean {
    return error instanceof AudioEngineError ||
           error.message.toLowerCase().includes('audio');
  }
}
```

## Testing Standards

### Unit Testing Patterns
```typescript
// ✅ Good: Audio service testing with mocks
describe('AudioEngineService', () => {
  let service: AudioEngineService;
  let mockAudioContext: jasmine.SpyObj<AudioContext>;

  beforeEach(() => {
    // ✅ Good: Mock Web Audio API
    mockAudioContext = jasmine.createSpyObj('AudioContext', [
      'createGain',
      'createOscillator',
      'resume',
      'close'
    ]);

    mockAudioContext.sampleRate = 44100;
    mockAudioContext.currentTime = 0;
    mockAudioContext.state = 'running';

    // Mock global AudioContext constructor
    spyOn(window, 'AudioContext').and.returnValue(mockAudioContext);

    TestBed.configureTestingModule({
      providers: [AudioEngineService]
    });

    service = TestBed.inject(AudioEngineService);
  });

  describe('initialize', () => {
    it('should create audio context with correct settings', async () => {
      await service.initialize();

      expect(window.AudioContext).toHaveBeenCalledWith({
        latencyHint: 'interactive',
        sampleRate: 44100
      });

      expect(service.isInitialized()).toBe(true);
    });

    it('should handle initialization errors gracefully', async () => {
      mockAudioContext.resume.and.throwError(new Error('Context error'));

      await expectAsync(service.initialize())
        .toBeRejectedWithError(AudioEngineError);
    });
  });
});

// ✅ Good: Component testing with signals
describe('BeatPadComponent', () => {
  let component: BeatPadComponent;
  let fixture: ComponentFixture<BeatPadComponent>;
  let mockAudioEngine: jasmine.SpyObj<AudioEngineService>;

  beforeEach(() => {
    mockAudioEngine = jasmine.createSpyObj('AudioEngineService', ['playSample']);

    TestBed.configureTestingModule({
      imports: [BeatPadComponent],
      providers: [
        { provide: AudioEngineService, useValue: mockAudioEngine }
      ]
    });

    fixture = TestBed.createComponent(BeatPadComponent);
    component = fixture.componentInstance;

    // ✅ Good: Set required inputs for testing
    fixture.componentRef.setInput('sample', createMockSample());
  });

  it('should emit triggered event when pad is pressed', () => {
    spyOn(component.triggered, 'emit');

    const mockEvent = new MouseEvent('mousedown', { button: 0 });
    component.onTrigger(mockEvent);

    expect(component.triggered.emit).toHaveBeenCalledWith(
      jasmine.objectContaining({
        sample: jasmine.any(Object),
        velocity: jasmine.any(Number),
        timestamp: jasmine.any(Number)
      })
    );
  });
});
```

## Performance Guidelines

### Audio Performance
```typescript
// ✅ Good: Audio buffer pooling
export class AudioBufferPool {
  private readonly pools = new Map<string, AudioBuffer[]>();
  private readonly maxPoolSize = 10;

  getBuffer(sampleRate: number, length: number, channels: number = 2): AudioBuffer {
    const key = `${sampleRate}_${length}_${channels}`;
    const pool = this.pools.get(key) ?? [];

    if (pool.length > 0) {
      const buffer = pool.pop()!;
      // Clear buffer data
      for (let i = 0; i < channels; i++) {
        buffer.getChannelData(i).fill(0);
      }
      return buffer;
    }

    // Create new buffer if pool is empty
    return new AudioBuffer({ sampleRate, length, numberOfChannels: channels });
  }

  releaseBuffer(buffer: AudioBuffer): void {
    const key = `${buffer.sampleRate}_${buffer.length}_${buffer.numberOfChannels}`;
    const pool = this.pools.get(key) ?? [];

    if (pool.length < this.maxPoolSize) {
      pool.push(buffer);
      this.pools.set(key, pool);
    }
  }
}

// ✅ Good: Avoid memory allocations in audio callback
class PerformantAudioProcessor {
  private readonly workingBuffer = new Float32Array(1024);
  private bufferIndex = 0;

  processAudioBlock(inputBuffer: Float32Array): Float32Array {
    // ✅ Good: Reuse existing buffer
    if (this.workingBuffer.length !== inputBuffer.length) {
      throw new Error('Buffer size mismatch');
    }

    // ✅ Good: Process without creating new objects
    for (let i = 0; i < inputBuffer.length; i++) {
      this.workingBuffer[i] = this.processSample(inputBuffer[i]);
    }

    return this.workingBuffer;
  }

  private processSample(sample: number): number {
    // Process sample without allocations
    return sample * 0.8; // Simple gain
  }
}
```

### UI Performance
```typescript
// ✅ Good: OnPush components with signals
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (item of items(); track item.id) {
      <div>{{ item.name }}</div>
    }
  `
})
export class PerformantListComponent {
  readonly items = input.required<readonly ListItem[]>();

  // ✅ Good: Computed for expensive operations
  readonly processedItems = computed(() =>
    this.items().map(item => this.processItem(item))
  );

  private processItem(item: ListItem): ProcessedItem {
    // Expensive processing here
    return { ...item, processed: true };
  }
}
```

## Code Organization

### File Naming
```
// ✅ Good: Consistent naming patterns
beat-pad.component.ts
beat-pad.component.html
beat-pad.component.scss
beat-pad.component.spec.ts

audio-engine.service.ts
audio-engine.service.spec.ts

sequencer.store.ts
sequencer.store.spec.ts

audio.types.ts
audio.interfaces.ts
audio.models.ts
```

### Import Organization
```typescript
// ✅ Good: Import order
// 1. Angular core imports
import { Component, inject, signal, computed, input, output } from '@angular/core';
import { ChangeDetectionStrategy } from '@angular/core';

// 2. Angular feature imports
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

// 3. Third-party library imports
import * as Tone from 'tone';
import { fromEvent, map, filter } from 'rxjs';

// 4. Application imports (absolute paths)
import { AudioEngineService } from '@/core/audio/audio-engine.service';
import { BeatPad } from '@/shared/models/beat-pad.model';
import { AudioSample } from '@/shared/interfaces/audio.interface';

// 5. Relative imports
import { BeatPadStore } from './beat-pad.store';
import { PadTriggerEvent } from './beat-pad.types';
```

## Documentation Standards

### Code Comments
```typescript
// ✅ Good: Document complex audio algorithms
/**
 * Calculates velocity from touch/mouse input using pressure and position data.
 *
 * @param event - The touch or mouse event containing pressure information
 * @returns Normalized velocity value between 0 and 1
 *
 * @example
 * ```typescript
 * const velocity = calculateVelocity(touchEvent);
 * sampler.triggerSample('kick', velocity);
 * ```
 */
private calculateVelocity(event: TouchEvent | MouseEvent): number {
  // For touch events, use force if available
  if (event instanceof TouchEvent && event.touches[0]?.force) {
    // TouchEvent.force is typically 0-1, but can exceed 1 on some devices
    return Math.min(event.touches[0].force * 1.2, 1);
  }

  // For mouse events, fallback to a default velocity
  // TODO: Implement mouse velocity based on click timing or pressure
  return 0.8;
}

// ✅ Good: Document audio-specific considerations
/**
 * Schedules audio events with sample-accurate timing.
 *
 * IMPORTANT: All scheduling must happen on the main thread before
 * being passed to the audio thread. This prevents timing jitter
 * caused by thread communication delays.
 */
private scheduleAudioEvents(pattern: Pattern, startTime: number): void {
  // Implementation...
}
```

### TSDoc Comments
```typescript
/**
 * Manages audio sample loading, caching, and playback for the beat pad interface.
 *
 * This service handles:
 * - Asynchronous sample loading with progress tracking
 * - Memory-efficient caching with automatic cleanup
 * - Sample format detection and conversion
 * - Error recovery for failed loads
 *
 * @example Basic Usage
 * ```typescript
 * const sampleManager = inject(SampleManagerService);
 *
 * // Load a drum kit
 * const samples = await sampleManager.loadKit('assets/drums/acoustic-kit/');
 *
 * // Play a sample
 * sampleManager.playSample('kick', 0.8);
 * ```
 *
 * @see {@link AudioEngineService} for low-level audio context management
 * @see {@link BeatPadComponent} for UI integration examples
 */
@Injectable({ providedIn: 'root' })
export class SampleManagerService {
  // Implementation...
}
```

---

These coding standards ensure consistency, performance, and maintainability across the BeatForge codebase while addressing the specific requirements of real-time audio processing applications.