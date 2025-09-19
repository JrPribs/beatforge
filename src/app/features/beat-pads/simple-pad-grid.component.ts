import { Component, ChangeDetectionStrategy, signal, inject, computed, OnInit, OnDestroy, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AudioEngineService } from '../../core/audio/audio-engine.service';
import { PadPlayerService } from '../../core/audio/pad-player.service';
import { KitMapperService } from '../../core/kits/kit-mapper.service';

@Component({
  selector: 'bf-simple-pad-grid',
  template: `
    <div class="pad-grid-container" (keydown)="onKeyDown($event)" tabindex="0">
      <h2>BeatForge Pro - Beat Pads</h2>

      @if (isInitializing()) {
        <div class="loading-state">
          <p>Initializing audio system...</p>
          <div class="loading-spinner"></div>
        </div>
      }

      <div class="pad-grid">
        @for (pad of pads(); track pad.id) {
          <button
            class="pad"
            [class.active]="activePads().has(pad.id)"
            [class.enabled]="pad.enabled"
            [style.background-color]="pad.enabled ? pad.color : '#2d2d2d'"
            (click)="triggerPad(pad.id)"
            [attr.aria-label]="pad.label"
            [disabled]="!pad.enabled"
          >
            <span class="pad-label">{{ pad.label }}</span>
            @if (!pad.enabled) {
              <span class="no-sample">•</span>
            }
          </button>
        }
      </div>

      <div class="status-bar">
        <div class="status-item">
          <span class="status-label">Audio:</span>
          <span class="status-value"
                [class.ready]="isReady()"
                [class.loading]="isInitializing()">
            {{ isReady() ? 'Ready' : isInitializing() ? 'Loading...' : 'Not Ready' }}
          </span>
        </div>
        <div class="status-item">
          <span class="status-label">Kit:</span>
          <span class="status-value">{{ currentKit()?.name || 'None' }}</span>
        </div>
      </div>

      <div class="instructions">
        <p>Click the pads to trigger drum sounds</p>
        <p>Use keyboard keys: Q-R, A-F, Z-V, 1-4</p>
        @if (!isReady()) {
          <p class="warning">Click anywhere to enable audio</p>
        }
      </div>
    </div>
  `,
  styles: [`
    .pad-grid-container {
      padding: 2rem;
      color: #fff;
      text-align: center;
      outline: none;
    }

    .pad-grid-container:focus {
      outline: 2px solid #ff6b35;
      outline-offset: 4px;
    }

    h2 {
      color: #ff6b35;
      margin-bottom: 2rem;
    }

    .loading-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 1rem;
      padding: 2rem;
      color: #ccc;
    }

    .loading-spinner {
      width: 24px;
      height: 24px;
      border: 2px solid #404040;
      border-top: 2px solid #ff6b35;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .pad-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      max-width: 400px;
      margin: 0 auto 2rem;
    }

    .pad {
      aspect-ratio: 1;
      border: 2px solid #404040;
      background: #2d2d2d;
      border-radius: 8px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.12s ease;
      color: #fff;
      font-weight: bold;
      min-height: 48px;
      position: relative;
      opacity: 0.5;
    }

    .pad.enabled {
      opacity: 1;
      cursor: pointer;
    }

    .pad:disabled {
      cursor: not-allowed;
      opacity: 0.3;
    }

    .pad.enabled:hover {
      border-color: #ff6b35;
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    }

    .pad.active {
      transform: scale(0.95);
      box-shadow: 0 0 20px rgba(255, 107, 53, 0.4);
      border-color: #fff;
    }

    .pad-label {
      font-size: 0.8rem;
      text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.8);
    }

    .no-sample {
      position: absolute;
      top: 4px;
      right: 4px;
      font-size: 0.6rem;
      color: #666;
    }

    .status-bar {
      display: flex;
      justify-content: center;
      gap: 2rem;
      margin: 2rem 0;
      padding: 1rem;
      background: rgba(0, 0, 0, 0.3);
      border-radius: 8px;
      max-width: 400px;
      margin-left: auto;
      margin-right: auto;
    }

    .status-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.25rem;
    }

    .status-label {
      font-size: 0.7rem;
      color: #888;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .status-value {
      font-weight: bold;
      font-size: 0.8rem;
      color: #ccc;
    }

    .status-value.ready {
      color: #4ade80;
    }

    .status-value.loading {
      color: #fbbf24;
    }

    .instructions {
      color: #ccc;
      font-size: 0.85rem;
    }

    .instructions p {
      margin: 0.5rem 0;
    }

    .instructions .warning {
      color: #fbbf24;
      font-weight: bold;
      animation: pulse 2s infinite;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.6; }
    }
  `],
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SimplePadGridComponent implements OnInit, OnDestroy {
  private readonly audioEngine = inject(AudioEngineService);
  private readonly padPlayer = inject(PadPlayerService);
  private readonly kitMapper = inject(KitMapperService);

  // Output events
  readonly padTriggered = output<{ padId: string; velocity: number }>();

  readonly activePads = signal<Set<string>>(new Set());
  private readonly _isInitializing = signal(false);
  readonly currentKit = signal<any>(null);

  // Computed signals
  readonly isInitializing = this._isInitializing.asReadonly();
  readonly isReady = computed(() =>
    this.audioEngine.isInitialized() &&
    this.padPlayer.isReady() &&
    !this.isInitializing()
  );

  readonly pads = computed(() => {
    const kit = this.currentKit();
    if (kit && kit.pads) {
      return kit.pads.map((pad: any) => ({
        id: pad.id,
        label: pad.name,
        enabled: pad.enabled,
        color: pad.color
      }));
    }

    // Fallback to default pad layout
    return [
      { id: 'pad-0', label: 'Kick', enabled: false },
      { id: 'pad-1', label: 'Snare', enabled: false },
      { id: 'pad-2', label: 'HiHat', enabled: false },
      { id: 'pad-3', label: 'OpenHat', enabled: false },
      { id: 'pad-4', label: 'Clap', enabled: false },
      { id: 'pad-5', label: 'Crash', enabled: false },
      { id: 'pad-6', label: 'Tom1', enabled: false },
      { id: 'pad-7', label: 'Tom2', enabled: false },
      { id: 'pad-8', label: 'Perc1', enabled: false },
      { id: 'pad-9', label: 'Perc2', enabled: false },
      { id: 'pad-10', label: 'Ride', enabled: false },
      { id: 'pad-11', label: 'Shaker', enabled: false },
      { id: 'pad-12', label: 'Cowbell', enabled: false },
      { id: 'pad-13', label: 'Conga', enabled: false },
      { id: 'pad-14', label: 'Bongo', enabled: false },
      { id: 'pad-15', label: 'Misc', enabled: false }
    ];
  });

  async ngOnInit(): Promise<void> {
    await this.initializeAudio();
    await this.loadDefaultKit();
  }

  ngOnDestroy(): void {
    // Cleanup if needed
  }

  /**
   * Initialize audio system
   */
  async initializeAudio(): Promise<void> {
    this._isInitializing.set(true);

    try {
      console.log('Initializing audio system...');

      // Initialize audio engine first
      if (!this.audioEngine.isInitialized()) {
        await this.audioEngine.initialize();
      }

      console.log('Audio system initialized');
    } catch (error) {
      console.error('Failed to initialize audio system:', error);
    } finally {
      this._isInitializing.set(false);
    }
  }

  /**
   * Load a default drum kit
   */
  async loadDefaultKit(): Promise<void> {
    try {
      console.log('Loading default kit...');
      // Load the acoustic minimal kit as default
      const kit = await this.kitMapper.loadKitById('06-acoustic-minimal');

      if (kit) {
        this.currentKit.set(kit);
        await this.padPlayer.loadKit(kit);
        console.log('Default kit loaded:', kit.name);
      } else {
        console.warn('Failed to load default kit');
      }
    } catch (error) {
      console.error('Failed to load default kit:', error);
    }
  }

  /**
   * Trigger a pad with audio and visual feedback
   */
  async triggerPad(padId: string, velocity: number = 0.8): Promise<void> {
    // Add visual feedback immediately
    this.activePads.update(pads => new Set([...pads, padId]));

    // Remove visual feedback after animation
    setTimeout(() => {
      this.activePads.update(pads => {
        const newPads = new Set(pads);
        newPads.delete(padId);
        return newPads;
      });
    }, 150);

    // Initialize audio on first interaction if needed
    if (!this.audioEngine.canPlay()) {
      try {
        await this.audioEngine.start();
      } catch (error) {
        console.error('Failed to start audio:', error);
        return;
      }
    }

    // Trigger the audio
    try {
      this.padPlayer.triggerPad(padId, velocity);
      console.log(`Pad triggered: ${padId} with velocity ${velocity}`);

      // Emit pad trigger event for external listeners (like sequencer recording)
      this.padTriggered.emit({ padId, velocity });
    } catch (error) {
      console.error(`Failed to trigger pad ${padId}:`, error);
    }
  }

  /**
   * Handle keyboard events for pad triggering
   */
  onKeyDown(event: KeyboardEvent): void {
    // Map keyboard keys to pads
    const keyMap: Record<string, string> = {
      'q': 'pad-0', 'w': 'pad-1', 'e': 'pad-2', 'r': 'pad-3',
      'a': 'pad-4', 's': 'pad-5', 'd': 'pad-6', 'f': 'pad-7',
      'z': 'pad-8', 'x': 'pad-9', 'c': 'pad-10', 'v': 'pad-11',
      '1': 'pad-12', '2': 'pad-13', '3': 'pad-14', '4': 'pad-15'
    };

    const padId = keyMap[event.key.toLowerCase()];
    if (padId) {
      event.preventDefault();
      this.triggerPad(padId, 0.8);
    }
  }
}