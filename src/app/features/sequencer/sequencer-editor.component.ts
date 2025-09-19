import { Component, ChangeDetectionStrategy, computed, signal, inject, effect, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SequencerService, SequencerTrack, SequencerStep } from '../../core/sequencer/sequencer.service';
import { ArrangementService } from './arrangement.service';
import { quantizeEvents, DEFAULT_QUANTIZE_OPTIONS, QuantizeOptions, TimingEvent } from './quantize.util';
import { humanizePattern, HumanizePresets, HumanizeOptions, DEFAULT_HUMANIZE_OPTIONS } from './humanize.util';
import { PadPlayerService } from '../../core/audio/pad-player.service';
import { AudioEngineService } from '../../core/audio/audio-engine.service';

interface StepGridCell {
  trackId: string;
  stepPosition: number;
  isActive: boolean;
  velocity: number;
  isCurrent: boolean;
  isAccent: boolean;
}

interface RecordedEvent {
  trackId: string;
  timestamp: number;
  velocity: number;
}

@Component({
  selector: 'app-sequencer-editor',
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sequencer-editor bg-gray-900 text-white p-4 rounded-lg">
      <!-- Transport Controls -->
      <div class="transport-controls mb-6 bg-gray-800 rounded-lg p-4">
        <div class="flex items-center gap-4 mb-4">
          <button
            (click)="togglePlayback()"
            [class]="playButtonClass()"
            class="px-6 py-2 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            [attr.aria-label]="sequencerService.isPlaying() ? 'Pause sequencer' : 'Play sequencer'"
          >
            {{ sequencerService.isPlaying() ? 'Pause' : 'Play' }}
          </button>

          <button
            (click)="stop()"
            class="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
            aria-label="Stop sequencer"
          >
            Stop
          </button>

          <button
            (click)="toggleRecording()"
            [class]="recordButtonClass()"
            class="px-4 py-2 rounded-lg transition-colors focus:outline-none focus:ring-2"
            [attr.aria-label]="isRecording() ? 'Stop recording' : 'Start recording'"
          >
            {{ isRecording() ? 'Stop Rec' : 'Record' }}
          </button>
        </div>

        <div class="flex items-center gap-6">
          <div class="flex items-center gap-2">
            <label for="bpm" class="text-sm font-medium text-gray-300">BPM:</label>
            <input
              id="bpm"
              type="number"
              [value]="sequencerService.bpm()"
              (input)="updateBpm($event)"
              min="60"
              max="200"
              class="w-16 px-2 py-1 bg-gray-700 rounded text-white text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div class="flex items-center gap-2">
            <label for="pattern-length" class="text-sm font-medium text-gray-300">Length:</label>
            <select
              id="pattern-length"
              [value]="sequencerService.masterLength()"
              (change)="updatePatternLength($event)"
              class="px-2 py-1 bg-gray-700 rounded text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="16">16 Steps</option>
              <option value="32">32 Steps</option>
              <option value="64">64 Steps</option>
            </select>
          </div>

          <div class="flex items-center gap-2">
            <label class="text-sm font-medium text-gray-300">Swing:</label>
            <input
              type="range"
              min="0"
              max="100"
              [value]="sequencerService.swing().amount"
              (input)="updateSwing($event)"
              class="w-20"
              aria-label="Swing amount"
            />
            <span class="text-sm text-gray-400 w-8">{{ sequencerService.swing().amount }}%</span>
          </div>
        </div>
      </div>

      <!-- Step Position Indicator -->
      <div class="step-indicator mb-4">
        <div class="flex gap-1">
          @for (step of stepIndicators(); track step.position) {
            <div
              [class]="stepIndicatorClass(step)"
              class="h-2 rounded-sm transition-colors"
              [attr.aria-label]="'Step ' + (step.position + 1) + (step.isCurrent ? ' (current)' : '')"
            ></div>
          }
        </div>
      </div>

      <!-- Pattern Grid -->
      <div class="pattern-grid mb-6">
        <div class="grid-header flex mb-2">
          <div class="track-label w-32"></div>
          <div class="steps-header flex gap-1 flex-1">
            @for (stepNum of stepNumbers(); track stepNum) {
              <div class="step-number text-xs text-gray-400 w-8 text-center">
                {{ stepNum }}
              </div>
            }
          </div>
          <div class="track-controls w-24"></div>
        </div>

        @for (track of sequencerService.tracks(); track track.id) {
          <div class="track-row flex items-center mb-1 group hover:bg-gray-800 rounded p-1">
            <!-- Track Label -->
            <div class="track-label w-32 flex items-center">
              <span class="text-sm font-medium truncate">{{ track.name }}</span>
            </div>

            <!-- Step Buttons -->
            <div class="steps flex gap-1 flex-1">
              @for (stepPosition of stepPositions(); track stepPosition) {
                <button
                  (click)="toggleStep(track.id, stepPosition)"
                  [class]="stepButtonClass(track.id, stepPosition)"
                  class="step-button w-8 h-8 rounded border transition-all focus:outline-none focus:ring-2 focus:ring-blue-500"
                  [attr.aria-label]="'Track ' + track.name + ', step ' + (stepPosition + 1) + ': ' + (isStepActive(track.id, stepPosition) ? 'active' : 'inactive')"
                  [attr.aria-pressed]="isStepActive(track.id, stepPosition)"
                >
                  <span class="sr-only">
                    {{ isStepActive(track.id, stepPosition) ? 'Active' : 'Inactive' }}
                  </span>
                </button>
              }
            </div>

            <!-- Track Controls -->
            <div class="track-controls w-24 flex gap-1 ml-2">
              <button
                (click)="toggleMute(track.id)"
                [class]="muteButtonClass(track)"
                class="px-2 py-1 text-xs rounded transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-500"
                [attr.aria-label]="track.muted ? 'Unmute ' + track.name : 'Mute ' + track.name"
              >
                M
              </button>
              <button
                (click)="toggleSolo(track.id)"
                [class]="soloButtonClass(track)"
                class="px-2 py-1 text-xs rounded transition-colors focus:outline-none focus:ring-2 focus:ring-green-500"
                [attr.aria-label]="track.soloed ? 'Unsolo ' + track.name : 'Solo ' + track.name"
              >
                S
              </button>
              <button
                (click)="clearTrack(track.id)"
                class="px-2 py-1 text-xs bg-red-600 hover:bg-red-700 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
                [attr.aria-label]="'Clear pattern for ' + track.name"
              >
                C
              </button>
            </div>
          </div>
        }
      </div>

      <!-- Humanize Controls -->
      <div class="humanize-controls mb-6 bg-gray-800 rounded-lg p-4">
        <h3 class="text-lg font-medium mb-3">Humanize</h3>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-300 mb-1">Timing</label>
            <input
              type="range"
              min="0"
              max="100"
              [value]="humanizeOptions().timing"
              (input)="updateHumanizeTiming($event)"
              class="w-full"
              aria-label="Humanize timing amount"
            />
            <span class="text-xs text-gray-400">{{ humanizeOptions().timing }}%</span>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-300 mb-1">Velocity</label>
            <input
              type="range"
              min="0"
              max="100"
              [value]="humanizeOptions().velocity"
              (input)="updateHumanizeVelocity($event)"
              class="w-full"
              aria-label="Humanize velocity amount"
            />
            <span class="text-xs text-gray-400">{{ humanizeOptions().velocity }}%</span>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-300 mb-1">Preset</label>
            <select
              [value]="selectedHumanizePreset()"
              (change)="applyHumanizePreset($event)"
              class="w-full px-2 py-1 bg-gray-700 rounded text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="robot">Robot</option>
              <option value="subtle">Subtle</option>
              <option value="natural">Natural</option>
              <option value="loose">Loose</option>
              <option value="jazz">Jazz</option>
              <option value="hiphop">Hip-Hop</option>
            </select>
          </div>

          <div class="flex items-end">
            <button
              (click)="applyHumanizeToPattern()"
              class="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              Apply
            </button>
          </div>
        </div>
      </div>

      <!-- Quantize Controls -->
      <div class="quantize-controls bg-gray-800 rounded-lg p-4">
        <h3 class="text-lg font-medium mb-3">Quantize</h3>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-300 mb-1">Subdivision</label>
            <select
              [value]="quantizeOptions().subdivision"
              (change)="updateQuantizeSubdivision($event)"
              class="w-full px-2 py-1 bg-gray-700 rounded text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="4">Quarter Notes</option>
              <option value="8">8th Notes</option>
              <option value="16">16th Notes</option>
              <option value="32">32nd Notes</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-300 mb-1">Strength</label>
            <input
              type="range"
              min="0"
              max="100"
              [value]="quantizeOptions().strength"
              (input)="updateQuantizeStrength($event)"
              class="w-full"
              aria-label="Quantize strength"
            />
            <span class="text-xs text-gray-400">{{ quantizeOptions().strength }}%</span>
          </div>

          <div class="flex items-center">
            <label class="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                [checked]="isAutoQuantizeEnabled()"
                (change)="toggleAutoQuantize()"
                class="rounded focus:ring-blue-500"
              />
              Auto Quantize
            </label>
          </div>

          <div class="flex items-end gap-2">
            <button
              (click)="quantizeRecordedEvents()"
              [disabled]="recordedEvents().length === 0"
              class="px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Quantize
            </button>
          </div>
        </div>
      </div>

      <!-- Pattern Management -->
      <div class="pattern-management bg-gray-800 rounded-lg p-4 mt-6">
        <h3 class="text-lg font-medium mb-3">Pattern Management</h3>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label class="block text-sm font-medium text-gray-300 mb-1">Current Pattern</label>
            <input
              type="text"
              [value]="currentPatternName()"
              (input)="onPatternNameChange($event)"
              class="w-full px-3 py-2 bg-gray-700 rounded text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Pattern name"
            />
          </div>

          <div class="flex items-end gap-2">
            <button
              (click)="saveCurrentPattern()"
              class="px-4 py-2 bg-green-600 hover:bg-green-700 rounded text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              Save Pattern
            </button>
            <button
              (click)="createNewPattern()"
              class="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              New Pattern
            </button>
          </div>

          <div>
            <label class="block text-sm font-medium text-gray-300 mb-1">Load Pattern</label>
            <select
              (change)="onPatternSelect($event)"
              class="w-full px-2 py-2 bg-gray-700 rounded text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select pattern...</option>
              @for (pattern of Object.keys(savedPatterns()); track pattern) {
                <option [value]="pattern">{{ pattern }}</option>
              }
            </select>
          </div>
        </div>

        @if (Object.keys(savedPatterns()).length > 0) {
          <div class="saved-patterns mt-4">
            <h4 class="text-sm font-medium text-gray-300 mb-2">Saved Patterns</h4>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-2">
              @for (patternName of Object.keys(savedPatterns()); track patternName) {
                <div class="pattern-item bg-gray-700 rounded p-2 flex justify-between items-center">
                  <button
                    (click)="loadPattern(patternName)"
                    class="text-sm text-white hover:text-blue-400 transition-colors flex-1 text-left"
                    [class.text-blue-400]="currentPatternName() === patternName"
                  >
                    {{ patternName }}
                  </button>
                  <button
                    (click)="deletePattern(patternName)"
                    class="text-red-400 hover:text-red-300 text-xs ml-2"
                    title="Delete pattern"
                  >
                    ×
                  </button>
                </div>
              }
            </div>
          </div>
        }
      </div>

    </div>
  `,
  host: {
    '(keydown)': 'onKeyDown($event)',
    '[attr.tabindex]': '0',
    '[attr.role]': '"application"',
    '[attr.aria-label]': '"Sequencer editor with step grid"'
  }
})
export class SequencerEditorComponent implements OnInit, OnDestroy {
  // Make Object available to template
  readonly Object = Object;

  // Inject services
  readonly sequencerService = inject(SequencerService);
  readonly arrangementService = inject(ArrangementService);
  readonly padPlayerService = inject(PadPlayerService);
  readonly audioEngine = inject(AudioEngineService);

  // Local state
  readonly isRecording = signal(false);
  readonly recordedEvents = signal<RecordedEvent[]>([]);
  readonly recordingStartTime = signal(0);
  readonly humanizeOptions = signal<HumanizeOptions>(DEFAULT_HUMANIZE_OPTIONS);
  readonly quantizeOptions = signal<QuantizeOptions>(DEFAULT_QUANTIZE_OPTIONS);
  readonly selectedHumanizePreset = signal<keyof typeof HumanizePresets>('natural');
  readonly isAutoQuantizeEnabled = signal(false);

  // Computed properties
  readonly stepPositions = computed(() => {
    return Array.from({ length: this.sequencerService.masterLength() }, (_, i) => i);
  });

  readonly stepNumbers = computed(() => {
    return Array.from({ length: this.sequencerService.masterLength() }, (_, i) => i + 1);
  });

  readonly stepIndicators = computed(() => {
    const currentStep = this.sequencerService.currentStep();
    return this.stepPositions().map(position => ({
      position,
      isCurrent: position === currentStep,
      isAccent: position % 4 === 0
    }));
  });

  readonly playButtonClass = computed(() => {
    return this.sequencerService.isPlaying()
      ? 'bg-yellow-600 hover:bg-yellow-700 text-white'
      : 'bg-green-600 hover:bg-green-700 text-white';
  });

  readonly recordButtonClass = computed(() => {
    return this.isRecording()
      ? 'bg-red-600 hover:bg-red-700 text-white focus:ring-red-500'
      : 'bg-gray-600 hover:bg-gray-700 text-white focus:ring-gray-500';
  });

  // Pattern save/load state
  readonly savedPatterns = signal<Record<string, any>>({});
  readonly currentPatternName = signal('Pattern 1');

  constructor() {
    // Auto-quantize recorded events when recording stops
    effect(() => {
      if (!this.isRecording() && this.recordedEvents().length > 0 && this.isAutoQuantizeEnabled()) {
        this.quantizeRecordedEvents();
      }
    });

    // Load saved patterns from localStorage
    this.loadSavedPatterns();
  }

  ngOnInit(): void {
    // Initialize if needed
  }

  ngOnDestroy(): void {
    this.stop();
  }

  // Transport controls
  async togglePlayback(): Promise<void> {
    if (this.sequencerService.isPlaying()) {
      this.sequencerService.pause();
    } else {
      await this.sequencerService.play();
    }
  }

  stop(): void {
    this.sequencerService.stop();
    this.stopRecording();
  }

  // Recording
  toggleRecording(): void {
    if (this.isRecording()) {
      this.stopRecording();
    } else {
      this.startRecording();
    }
  }

  private startRecording(): void {
    this.isRecording.set(true);
    this.recordedEvents.set([]);
    this.recordingStartTime.set(Date.now());
  }

  private stopRecording(): void {
    this.isRecording.set(false);
  }

  // Step manipulation
  toggleStep(trackId: string, stepPosition: number): void {
    this.sequencerService.toggleStep(trackId, stepPosition);

    // Record the event if recording
    if (this.isRecording()) {
      const timestamp = Date.now() - this.recordingStartTime();
      const velocity = 100; // Default velocity, could be dynamic
      this.recordedEvents.update(events => [
        ...events,
        { trackId, timestamp, velocity }
      ]);
    }
  }

  isStepActive(trackId: string, stepPosition: number): boolean {
    const track = this.sequencerService.tracks().find(t => t.id === trackId);
    if (!track) return false;

    const step = track.pattern.steps.find(s => s.position === stepPosition);
    return step?.active ?? false;
  }

  stepButtonClass(trackId: string, stepPosition: number): string {
    const isActive = this.isStepActive(trackId, stepPosition);
    const isCurrent = this.sequencerService.currentStep() === stepPosition;
    const isAccent = stepPosition % 4 === 0;

    let classes = '';

    if (isActive) {
      if (isCurrent) {
        classes = 'bg-yellow-400 border-yellow-300 text-black';
      } else if (isAccent) {
        classes = 'bg-red-500 border-red-400 text-white';
      } else {
        classes = 'bg-blue-500 border-blue-400 text-white';
      }
    } else {
      if (isCurrent) {
        classes = 'bg-gray-500 border-gray-400 text-white';
      } else if (isAccent) {
        classes = 'bg-gray-700 border-gray-600 text-gray-300';
      } else {
        classes = 'bg-gray-800 border-gray-700 text-gray-400';
      }
    }

    return classes + ' hover:scale-105 active:scale-95';
  }

  stepIndicatorClass(step: { position: number; isCurrent: boolean; isAccent: boolean }): string {
    if (step.isCurrent) {
      return 'bg-yellow-400 w-8';
    } else if (step.isAccent) {
      return 'bg-red-500 w-8';
    } else {
      return 'bg-gray-600 w-8';
    }
  }

  // Track controls
  toggleMute(trackId: string): void {
    this.sequencerService.toggleTrackMute(trackId);
  }

  toggleSolo(trackId: string): void {
    this.sequencerService.toggleTrackSolo(trackId);
  }

  clearTrack(trackId: string): void {
    this.sequencerService.clearPattern(trackId);
  }

  muteButtonClass(track: SequencerTrack): string {
    return track.muted
      ? 'bg-yellow-600 text-white'
      : 'bg-gray-600 hover:bg-gray-700 text-gray-300';
  }

  soloButtonClass(track: SequencerTrack): string {
    return track.soloed
      ? 'bg-green-600 text-white'
      : 'bg-gray-600 hover:bg-gray-700 text-gray-300';
  }

  // Parameter updates
  updateBpm(event: Event): void {
    const target = event.target as HTMLInputElement;
    const bpm = parseInt(target.value, 10);
    if (!isNaN(bpm)) {
      this.sequencerService.setBpm(bpm);
    }
  }

  updatePatternLength(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const length = parseInt(target.value, 10);
    if (!isNaN(length)) {
      this.sequencerService.setMasterLength(length);
    }
  }

  updateSwing(event: Event): void {
    const target = event.target as HTMLInputElement;
    const amount = parseInt(target.value, 10);
    if (!isNaN(amount)) {
      this.sequencerService.setSwing({ amount });
    }
  }

  // Humanize controls
  updateHumanizeTiming(event: Event): void {
    const target = event.target as HTMLInputElement;
    const timing = parseInt(target.value, 10);
    if (!isNaN(timing)) {
      this.humanizeOptions.update(options => ({ ...options, timing }));
    }
  }

  updateHumanizeVelocity(event: Event): void {
    const target = event.target as HTMLInputElement;
    const velocity = parseInt(target.value, 10);
    if (!isNaN(velocity)) {
      this.humanizeOptions.update(options => ({ ...options, velocity }));
    }
  }

  applyHumanizePreset(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const presetName = target.value as keyof typeof HumanizePresets;
    this.selectedHumanizePreset.set(presetName);
    this.humanizeOptions.set({ ...HumanizePresets[presetName] });
  }

  applyHumanizeToPattern(): void {
    const tracks = this.sequencerService.tracks();
    const options = this.humanizeOptions();
    const bpm = this.sequencerService.bpm();

    tracks.forEach(track => {
      const activeSteps = track.pattern.steps
        .filter(step => step.active)
        .map(step => ({
          position: step.position,
          velocity: step.velocity,
          active: step.active
        }));

      const humanizedSteps = humanizePattern(activeSteps, bpm, options);

      // Apply humanized velocities back to the pattern
      humanizedSteps.forEach(humanizedStep => {
        this.sequencerService.setStepVelocity(
          track.id,
          humanizedStep.position,
          humanizedStep.velocity
        );
      });
    });
  }

  // Quantize controls
  updateQuantizeSubdivision(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const subdivision = parseInt(target.value, 10);
    if (!isNaN(subdivision)) {
      this.quantizeOptions.update(options => ({ ...options, subdivision }));
    }
  }

  updateQuantizeStrength(event: Event): void {
    const target = event.target as HTMLInputElement;
    const strength = parseInt(target.value, 10);
    if (!isNaN(strength)) {
      this.quantizeOptions.update(options => ({ ...options, strength }));
    }
  }

  toggleAutoQuantize(): void {
    this.isAutoQuantizeEnabled.update(enabled => !enabled);
  }

  quantizeRecordedEvents(): void {
    const events = this.recordedEvents();
    if (events.length === 0) return;

    const timingEvents: TimingEvent[] = events.map(event => ({
      timestamp: event.timestamp,
      velocity: event.velocity,
      trackId: event.trackId
    }));

    const quantizedEvents = quantizeEvents(
      timingEvents,
      this.sequencerService.bpm(),
      this.quantizeOptions()
    );

    // Apply quantized events to the sequencer pattern
    quantizedEvents.forEach(event => {
      const track = this.sequencerService.tracks().find(t => t.id === event.trackId);
      if (track) {
        // Calculate step position from timestamp
        const beatDuration = (60 / this.sequencerService.bpm()) * 1000;
        const stepDuration = beatDuration / 4;
        const stepPosition = Math.floor(event.quantizedTimestamp / stepDuration) % this.sequencerService.masterLength();

        // Activate the step and set velocity
        const currentStep = track.pattern.steps.find(s => s.position === stepPosition);
        if (currentStep && !currentStep.active) {
          this.sequencerService.toggleStep(track.id, stepPosition);
        }
        this.sequencerService.setStepVelocity(track.id, stepPosition, event.velocity);
      }
    });

    // Clear recorded events after quantization
    this.recordedEvents.set([]);
  }

  // Event handlers
  onPatternNameChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.currentPatternName.set(target.value);
  }

  onPatternSelect(event: Event): void {
    const target = event.target as HTMLSelectElement;
    const value = target.value;
    if (value) {
      this.loadPattern(value);
    }
  }

  // Pattern save/load functionality
  saveCurrentPattern(): void {
    const state = this.sequencerService.getState();
    const patternData = {
      tracks: state.tracks,
      bpm: state.bpm,
      masterLength: state.masterLength,
      swing: state.swing,
      savedAt: new Date().toISOString()
    };

    const patterns = this.savedPatterns();
    patterns[this.currentPatternName()] = patternData;
    this.savedPatterns.set({ ...patterns });

    // Save to localStorage
    localStorage.setItem('beatforge-patterns', JSON.stringify(patterns));
  }

  loadPattern(patternName: string): void {
    const patterns = this.savedPatterns();
    const patternData = patterns[patternName];

    if (patternData) {
      this.sequencerService.loadState(patternData);
      this.currentPatternName.set(patternName);
    }
  }

  deletePattern(patternName: string): void {
    const patterns = this.savedPatterns();
    delete patterns[patternName];
    this.savedPatterns.set({ ...patterns });

    // Update localStorage
    localStorage.setItem('beatforge-patterns', JSON.stringify(patterns));
  }

  createNewPattern(): void {
    const newName = `Pattern ${Object.keys(this.savedPatterns()).length + 1}`;
    this.currentPatternName.set(newName);

    // Clear current pattern
    this.sequencerService.tracks().forEach(track => {
      this.sequencerService.clearPattern(track.id);
    });
  }

  private loadSavedPatterns(): void {
    try {
      const saved = localStorage.getItem('beatforge-patterns');
      if (saved) {
        this.savedPatterns.set(JSON.parse(saved));
      }
    } catch (error) {
      console.warn('Failed to load saved patterns:', error);
    }
  }

  // Pattern recording from pad grid
  onPadTrigger(padId: string, velocity: number): void {
    if (this.isRecording()) {
      // Find the track for this pad
      const track = this.sequencerService.getTrackBySampleName(padId);
      if (track) {
        this.sequencerService.recordPadTrigger(track.id, Math.round(velocity * 127));
      }
    }

    // Always trigger the audio
    this.padPlayerService.triggerPad(padId, velocity);
  }

  // Keyboard shortcuts
  onKeyDown(event: KeyboardEvent): void {
    if (event.code === 'Space') {
      event.preventDefault();
      this.togglePlayback();
    } else if (event.code === 'KeyR') {
      event.preventDefault();
      this.toggleRecording();
    } else if (event.code === 'Escape') {
      event.preventDefault();
      this.stop();
    } else if (event.ctrlKey && event.code === 'KeyS') {
      event.preventDefault();
      this.saveCurrentPattern();
    }
  }
}