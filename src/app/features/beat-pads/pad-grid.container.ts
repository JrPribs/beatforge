import { Component, ChangeDetectionStrategy, inject, computed, signal, effect } from '@angular/core';
import { PadGridComponent } from './pad-grid.component';
import { PadPlayerService } from '../../core/audio/pad-player.service';
import { AudioEngineService } from '../../core/audio/audio-engine.service';
import { KitService } from '../../core/kits/kit.service';
import { PadConfiguration, TriggerEvent } from './types';
import { DrumKit, PadConfig } from '../../core/audio/types';

/**
 * Container component that connects PadGridComponent to audio services
 * Handles the business logic and state management for the beat pads
 */
@Component({
  selector: 'bf-pad-grid-container',
  template: `
    <div class="pad-grid-container">
      @if (errorMessage()) {
        <div class="error-message bg-red-900 border border-red-700 text-red-200 p-4 rounded-lg mb-4">
          <div class="font-semibold">Audio Error</div>
          <div class="text-sm">{{ errorMessage() }}</div>
          <button
            class="mt-2 px-3 py-1 bg-red-700 hover:bg-red-600 rounded text-sm"
            (click)="clearError()"
          >
            Dismiss
          </button>
        </div>
      }

      @if (isLoading()) {
        <div class="loading-overlay flex items-center justify-center p-8">
          <div class="text-center">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-400 mx-auto mb-2"></div>
            <div class="text-sm text-gray-400">Loading kit samples...</div>
            @if (loadingProgress() > 0) {
              <div class="mt-2 text-xs text-gray-500">{{ loadingProgress() }}%</div>
            }
          </div>
        </div>
      }

      <bf-pad-grid
        [pads]="padConfigurations()"
        [velocitySensitive]="true"
        [disabled]="!isReady()"
        [showKeyboardHints]="showKeyboardHints()"
        (padTriggered)="onPadTriggered($event)"
      />

      <!-- Audio Engine Status -->
      <div class="audio-status mt-4 flex items-center gap-2 text-xs text-gray-500">
        <div
          class="w-2 h-2 rounded-full"
          [class.bg-green-400]="audioEngine.isInitialized()"
          [class.bg-red-400]="!audioEngine.isInitialized()"
        ></div>
        <span>
          {{ audioEngine.isInitialized() ? 'Audio Ready' : 'Audio Not Ready' }}
        </span>

        @if (audioEngine.isInitialized()) {
          <span class="ml-2">
            BPM: {{ audioEngine.bpm() }}
          </span>
        }
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PadGridComponent]
})
export class PadGridContainerComponent {
  // Inject services
  readonly padPlayer = inject(PadPlayerService);
  readonly audioEngine = inject(AudioEngineService);
  readonly kitService = inject(KitService);

  // Internal state
  private readonly _errorMessage = signal<string | null>(null);
  private readonly _showKeyboardHints = signal(false);

  // Computed properties
  readonly isLoading = computed(() => this.padPlayer.isLoading());
  readonly loadingProgress = computed(() => this.padPlayer.loadingProgress());
  readonly isReady = computed(() =>
    this.audioEngine.isInitialized() && this.padPlayer.isReady()
  );
  readonly errorMessage = this._errorMessage.asReadonly();
  readonly showKeyboardHints = this._showKeyboardHints.asReadonly();

  // Convert from PadConfig (audio service) to PadConfiguration (component)
  readonly padConfigurations = computed<PadConfiguration[]>(() => {
    const kit = this.padPlayer.currentKit();
    if (!kit) {
      return this.createEmptyPadConfigurations();
    }

    return kit.pads.map((pad, index) => this.convertPadConfig(pad, index));
  });

  constructor() {
    this.initializeAudioEngine();
    this.setupKitWatcher();
    this.setupErrorHandling();
  }

  /**
   * Initialize audio engine on startup
   */
  private async initializeAudioEngine(): Promise<void> {
    try {
      if (!this.audioEngine.isInitialized()) {
        await this.audioEngine.initialize();
      }
    } catch (error) {
      console.error('Failed to initialize audio engine:', error);
      this._errorMessage.set('Failed to initialize audio system. Please check your audio settings.');
    }
  }

  /**
   * Watch for kit selection changes
   */
  private setupKitWatcher(): void {
    effect(async () => {
      const selectedKit = this.kitService.selectedKit();
      if (selectedKit && this.audioEngine.isInitialized()) {
        try {
          await this.loadSelectedKit(selectedKit);
        } catch (error) {
          console.error('Failed to load kit:', error);
          this._errorMessage.set(`Failed to load kit: ${selectedKit.name}`);
        }
      }
    });
  }

  /**
   * Setup error handling
   */
  private setupErrorHandling(): void {
    // Watch for audio engine errors
    effect(() => {
      const audioContextState = this.audioEngine.audioContextState();
      if (audioContextState === 'suspended') {
        this._errorMessage.set('Audio is suspended. Click anywhere to activate audio.');
      }
    });
  }

  /**
   * Load selected kit into pad player
   */
  private async loadSelectedKit(kit: any): Promise<void> {
    try {
      // Convert kit format if necessary
      const drumKit: DrumKit = this.convertToAudioKit(kit);
      await this.padPlayer.loadKit(drumKit);
      this._errorMessage.set(null); // Clear any previous errors
    } catch (error) {
      throw error; // Re-throw for handling in effect
    }
  }

  /**
   * Convert kit service kit to audio service kit format
   */
  private convertToAudioKit(kit: any): DrumKit {
    const padConfigs: PadConfig[] = kit.samples.slice(0, 16).map((sample: any, index: number) => ({
      id: `pad-${index}`,
      name: sample.name,
      audioUrl: sample.url,
      volume: 1.0,
      pitch: 1.0,
      start: 0.0,
      end: 1.0,
      enabled: true,
      color: this.getPadColor(sample.name),
      category: this.getSampleCategory(sample.name)
    }));

    // Fill remaining slots with empty pads
    while (padConfigs.length < 16) {
      padConfigs.push({
        id: `pad-${padConfigs.length}`,
        name: `Pad ${padConfigs.length + 1}`,
        volume: 1.0,
        pitch: 1.0,
        start: 0.0,
        end: 1.0,
        enabled: false
      });
    }

    return {
      id: kit.id,
      name: kit.name,
      pads: padConfigs,
      description: kit.description,
      category: kit.category
    };
  }

  /**
   * Convert PadConfig to PadConfiguration for component
   */
  private convertPadConfig(pad: PadConfig, index: number): PadConfiguration {
    const config: PadConfiguration = {
      id: pad.id,
      color: pad.color || this.getDefaultPadColor(index),
      label: this.formatPadLabel(pad.name),
      volume: pad.volume,
      pitch: this.convertPitchToSemitones(pad.pitch),
      enabled: pad.enabled !== false
    };

    // Add sample info if available
    if (pad.audioUrl) {
      config.sample = {
        id: pad.id,
        name: pad.name,
        url: pad.audioUrl,
        displayName: pad.name,
        category: {
          name: pad.category || 'misc',
          color: pad.color || this.getDefaultPadColor(index)
        }
      };
    }

    return config;
  }

  /**
   * Create empty pad configurations
   */
  private createEmptyPadConfigurations(): PadConfiguration[] {
    return Array.from({ length: 16 }, (_, index) => ({
      id: `pad-${index}`,
      color: this.getDefaultPadColor(index),
      label: `P${index + 1}`,
      volume: 1.0,
      pitch: 0,
      enabled: false
    }));
  }

  /**
   * Handle pad trigger events
   */
  async onPadTriggered(event: { event: TriggerEvent; padIndex: number }): Promise<void> {
    try {
      // Ensure audio context is running
      if (this.audioEngine.audioContextState() === 'suspended') {
        await this.audioEngine.start();
      }

      // Trigger the pad through the pad player service
      await this.padPlayer.triggerPad(
        event.event.padId,
        event.event.velocity
      );

    } catch (error) {
      console.error('Failed to trigger pad:', error);
      this._errorMessage.set('Failed to play sound. Please check your audio settings.');
    }
  }

  /**
   * Clear error message
   */
  clearError(): void {
    this._errorMessage.set(null);
  }

  /**
   * Toggle keyboard hints
   */
  toggleKeyboardHints(): void {
    this._showKeyboardHints.update(show => !show);
  }

  /**
   * Get pad color based on sample type
   */
  private getPadColor(sampleName: string): string {
    const lowerName = sampleName.toLowerCase();

    if (lowerName.includes('kick')) return '#FF6B6B';
    if (lowerName.includes('snare')) return '#4ECDC4';
    if (lowerName.includes('hihat') || lowerName.includes('hat')) return '#45B7D1';
    if (lowerName.includes('crash')) return '#F9CA24';
    if (lowerName.includes('ride')) return '#F0932B';
    if (lowerName.includes('tom')) return '#EB4D4B';
    if (lowerName.includes('clap')) return '#6AB04C';
    if (lowerName.includes('perc')) return '#FD79A8';

    return '#9C88FF'; // default
  }

  /**
   * Get sample category
   */
  private getSampleCategory(sampleName: string): string {
    const lowerName = sampleName.toLowerCase();

    if (lowerName.includes('kick')) return 'kick';
    if (lowerName.includes('snare')) return 'snare';
    if (lowerName.includes('hihat') || lowerName.includes('hat')) return 'hihat';
    if (lowerName.includes('crash')) return 'crash';
    if (lowerName.includes('ride')) return 'ride';
    if (lowerName.includes('tom')) return 'tom';
    if (lowerName.includes('clap')) return 'clap';
    if (lowerName.includes('perc')) return 'percussion';

    return 'misc';
  }

  /**
   * Get default pad color by index
   */
  private getDefaultPadColor(index: number): string {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#F9CA24',
      '#F0932B', '#EB4D4B', '#6AB04C', '#9C88FF',
      '#BE2EDD', '#FD79A8', '#FDCB6E', '#E17055',
      '#74B9FF', '#00B894', '#E84393', '#A29BFE'
    ];
    return colors[index % colors.length];
  }

  /**
   * Format pad label for display
   */
  private formatPadLabel(name: string): string {
    return name
      .replace(/[-_]/g, ' ')
      .replace(/\.(wav|mp3|ogg|aiff|m4a)$/i, '')
      .replace(/\b\w/g, l => l.toUpperCase())
      .substring(0, 8);
  }

  /**
   * Convert pitch ratio to semitones
   */
  private convertPitchToSemitones(pitchRatio: number): number {
    // Convert from ratio (0.25 - 4.0) to semitones (-24 to +24)
    return Math.round(Math.log2(pitchRatio) * 12);
  }
}