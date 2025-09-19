import { Component, ChangeDetectionStrategy, computed, input, output, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatSliderModule } from '@angular/material/slider';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MixerService, MixerChannel, MasterChannel } from '../../core/mixer/mixer.service';

@Component({
  selector: 'bf-mixer-panel',
  imports: [
    CommonModule,
    FormsModule,
    MatSliderModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatCheckboxModule
  ],
  template: `
    <div class="mixer-panel bg-gray-900 text-white p-4 rounded-lg shadow-2xl">
      <!-- Channel Strips -->
      <div class="channel-strips grid grid-cols-auto gap-4 mb-6">
        @for (channel of channels(); track channel.id; let index = $index) {
          <div class="channel-strip bg-gray-800 p-3 rounded-lg border border-gray-700 min-w-[120px]">
            <!-- Channel Header -->
            <div class="channel-header mb-4">
              <label class="channel-label text-xs text-gray-300 mb-1 block text-center">{{ channel.name }}</label>
              <input
                type="text"
                [value]="channel.name"
                (blur)="onChannelNameChange(channel.id, $event)"
                class="channel-name bg-gray-700 text-white text-xs px-2 py-1 rounded w-full text-center border-none focus:bg-orange-600 focus:outline-none"
                [attr.aria-label]="'Channel ' + channel.name + ' name'"
              />

              <!-- Solo/Mute Buttons -->
              <div class="control-buttons flex gap-1 mt-2">
                <button
                  type="button"
                  (click)="onToggleSolo(channel.id)"
                  [class.active]="channel.soloed"
                  class="solo-btn bg-yellow-600 hover:bg-yellow-500 disabled:bg-gray-600 text-white text-xs px-2 py-1 rounded font-bold transition-colors"
                  [class.bg-yellow-400]="channel.soloed"
                  [class.text-black]="channel.soloed"
                  [attr.aria-label]="'Solo channel ' + channel.name"
                  [attr.aria-pressed]="channel.soloed"
                >
                  S
                </button>
                <button
                  type="button"
                  (click)="onToggleMute(channel.id)"
                  [class.active]="channel.muted"
                  class="mute-btn bg-red-600 hover:bg-red-500 disabled:bg-gray-600 text-white text-xs px-2 py-1 rounded font-bold transition-colors"
                  [class.bg-red-400]="channel.muted"
                  [class.text-black]="channel.muted"
                  [attr.aria-label]="'Mute channel ' + channel.name"
                  [attr.aria-pressed]="channel.muted"
                >
                  M
                </button>
              </div>
            </div>

            <!-- EQ Section -->
            <div class="eq-section mb-4 p-2 bg-gray-750 rounded border border-gray-600">
              <h4 class="text-xs font-semibold text-gray-300 mb-2 text-center">EQ</h4>

              <!-- High EQ -->
              <div class="eq-control mb-2">
                <label class="block text-xs text-gray-400 mb-1 text-center">HI</label>
                <mat-slider
                  [min]="-12"
                  [max]="12"
                  [step]="0.5"
                  [showTickMarks]="false"
                  [discrete]="true"
                  class="eq-slider"
                  [attr.aria-label]="'High EQ for channel ' + channel.name"
                >
                  <input
                    matSliderThumb
                    [ngModel]="channel.highEq"
                    (ngModelChange)="onEqChange(channel.id, 'high', $event)"
                  />
                </mat-slider>
                <div class="text-xs text-center text-gray-400">{{ formatDb(channel.highEq) }}</div>
              </div>

              <!-- Mid EQ -->
              <div class="eq-control mb-2">
                <label class="block text-xs text-gray-400 mb-1 text-center">MID</label>
                <mat-slider
                  [min]="-12"
                  [max]="12"
                  [step]="0.5"
                  [showTickMarks]="false"
                  [discrete]="true"
                  class="eq-slider"
                  [attr.aria-label]="'Mid EQ for channel ' + channel.name"
                >
                  <input
                    matSliderThumb
                    [ngModel]="channel.midEq"
                    (ngModelChange)="onEqChange(channel.id, 'mid', $event)"
                  />
                </mat-slider>
                <div class="text-xs text-center text-gray-400">{{ formatDb(channel.midEq) }}</div>
              </div>

              <!-- Low EQ -->
              <div class="eq-control mb-2">
                <label class="block text-xs text-gray-400 mb-1 text-center">LO</label>
                <mat-slider
                  [min]="-12"
                  [max]="12"
                  [step]="0.5"
                  [showTickMarks]="false"
                  [discrete]="true"
                  class="eq-slider"
                  [attr.aria-label]="'Low EQ for channel ' + channel.name"
                >
                  <input
                    matSliderThumb
                    [ngModel]="channel.lowEq"
                    (ngModelChange)="onEqChange(channel.id, 'low', $event)"
                  />
                </mat-slider>
                <div class="text-xs text-center text-gray-400">{{ formatDb(channel.lowEq) }}</div>
              </div>
            </div>

            <!-- Pan Control -->
            <div class="pan-section mb-4">
              <label class="block text-xs text-gray-400 mb-1 text-center">PAN</label>
              <mat-slider
                [min]="-100"
                [max]="100"
                [step]="1"
                [showTickMarks]="false"
                class="pan-slider"
                [attr.aria-label]="'Pan for channel ' + channel.name"
              >
                <input
                  matSliderThumb
                  [ngModel]="channel.pan"
                  (ngModelChange)="onPanChange(channel.id, $event)"
                />
              </mat-slider>
              <div class="text-xs text-center text-gray-400">{{ formatPan(channel.pan) }}</div>
            </div>

            <!-- VU Meter -->
            <div class="vu-meter mb-4">
              <div class="meter-container bg-black rounded p-1 h-20 flex flex-col justify-end">
                <div class="meter-bar relative h-full w-full">
                  <!-- Level Bars -->
                  @for (level of vuLevels; track $index; let i = $index) {
                    <div
                      class="level-segment absolute w-full"
                      [style.height.%]="6"
                      [style.bottom.%]="i * 7"
                      [class]="getLevelBarClass(i, getChannelLevel(channel.id))"
                    ></div>
                  }
                </div>
              </div>
              <div class="text-xs text-center text-gray-400 mt-1">{{ formatDb(getChannelLevel(channel.id)) }}</div>
            </div>

            <!-- Volume Fader -->
            <div class="volume-section">
              <label class="block text-xs text-gray-400 mb-1 text-center">VOL</label>
              <mat-slider
                [min]="0"
                [max]="100"
                [step]="1"
                [showTickMarks]="false"
                class="volume-slider"
                [attr.aria-label]="'Volume for channel ' + channel.name"
              >
                <input
                  matSliderThumb
                  [ngModel]="channel.volume"
                  (ngModelChange)="onVolumeChange(channel.id, $event)"
                />
              </mat-slider>
              <div class="text-xs text-center text-gray-400">{{ formatVolumeDb(channel.volume) }}</div>
            </div>
          </div>
        }
      </div>

      <!-- Master Section -->
      <div class="master-section bg-gray-800 p-4 rounded-lg border border-gray-700">
        <h3 class="text-lg font-semibold text-orange-400 mb-4 text-center">MASTER</h3>

        <div class="master-controls grid grid-cols-1 md:grid-cols-3 gap-6">
          <!-- Master Volume -->
          <div class="master-volume">
            <h4 class="text-sm font-semibold text-gray-300 mb-2 text-center">MASTER VOLUME</h4>

            <!-- Master VU Meter -->
            <div class="master-vu-meter mb-4">
              <div class="meter-container bg-black rounded p-2 h-24 flex flex-col justify-end">
                <div class="meter-bar relative h-full w-full">
                  @for (level of vuLevels; track $index; let i = $index) {
                    <div
                      class="level-segment absolute w-full"
                      [style.height.%]="6"
                      [style.bottom.%]="i * 7"
                      [class]="getLevelBarClass(i, getMasterLevel())"
                    ></div>
                  }
                </div>
              </div>
              <div class="text-xs text-center text-gray-400 mt-1">{{ formatDb(getMasterLevel()) }}</div>
            </div>

            <mat-slider
              [min]="0"
              [max]="100"
              [step]="1"
              [showTickMarks]="false"
              class="master-volume-slider"
              aria-label="Master volume"
            >
              <input
                matSliderThumb
                [ngModel]="master().volume"
                (ngModelChange)="onMasterVolumeChange($event)"
              />
            </mat-slider>
            <div class="text-xs text-center text-gray-400 mt-1">{{ formatVolumeDb(master().volume) }}</div>
          </div>

          <!-- Limiter Section -->
          <div class="limiter-section">
            <h4 class="text-sm font-semibold text-gray-300 mb-2 text-center">LIMITER</h4>

            <div class="limiter-controls space-y-3">
              <mat-checkbox
                [checked]="master().limiterEnabled"
                (change)="onToggleLimiter()"
                class="limiter-enable"
              >
                <span class="text-sm text-gray-300">Enable</span>
              </mat-checkbox>

              <div class="limiter-threshold">
                <label class="block text-xs text-gray-400 mb-1">Threshold</label>
                <mat-slider
                  [min]="-10"
                  [max]="0"
                  [step]="0.1"
                  [disabled]="!master().limiterEnabled"
                  [showTickMarks]="false"
                  class="limiter-threshold-slider"
                  aria-label="Limiter threshold"
                >
                  <input
                    matSliderThumb
                    [ngModel]="master().limiterThreshold"
                    (ngModelChange)="onLimiterThresholdChange($event)"
                  />
                </mat-slider>
                <div class="text-xs text-center text-gray-400">{{ formatDb(master().limiterThreshold) }}</div>
              </div>
            </div>
          </div>

          <!-- Compressor Section -->
          <div class="compressor-section">
            <h4 class="text-sm font-semibold text-gray-300 mb-2 text-center">COMPRESSOR</h4>

            <div class="compressor-controls space-y-3">
              <mat-checkbox
                [checked]="master().compressorEnabled"
                (change)="onToggleCompressor()"
                class="compressor-enable"
              >
                <span class="text-sm text-gray-300">Enable</span>
              </mat-checkbox>

              <div class="compressor-ratio">
                <label class="block text-xs text-gray-400 mb-1">Ratio</label>
                <mat-slider
                  [min]="1"
                  [max]="10"
                  [step]="0.1"
                  [disabled]="!master().compressorEnabled"
                  [showTickMarks]="false"
                  class="compressor-ratio-slider"
                  aria-label="Compressor ratio"
                >
                  <input
                    matSliderThumb
                    [ngModel]="master().compressorRatio"
                    (ngModelChange)="onCompressorRatioChange($event)"
                  />
                </mat-slider>
                <div class="text-xs text-center text-gray-400">{{ master().compressorRatio.toFixed(1) }}:1</div>
              </div>

              <div class="compressor-threshold">
                <label class="block text-xs text-gray-400 mb-1">Threshold</label>
                <mat-slider
                  [min]="-20"
                  [max]="0"
                  [step]="0.1"
                  [disabled]="!master().compressorEnabled"
                  [showTickMarks]="false"
                  class="compressor-threshold-slider"
                  aria-label="Compressor threshold"
                >
                  <input
                    matSliderThumb
                    [ngModel]="master().compressorThreshold"
                    (ngModelChange)="onCompressorThresholdChange($event)"
                  />
                </mat-slider>
                <div class="text-xs text-center text-gray-400">{{ formatDb(master().compressorThreshold) }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Master Controls -->
        <div class="master-controls-bottom flex justify-center gap-4 mt-6">
          <button
            type="button"
            (click)="onClearAllSolos()"
            class="clear-solos bg-yellow-600 hover:bg-yellow-500 text-white px-4 py-2 rounded font-semibold transition-colors"
            [disabled]="!hasSoloedChannels()"
          >
            Clear All Solos
          </button>

          <button
            type="button"
            (click)="onMuteAll()"
            class="mute-all bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded font-semibold transition-colors"
          >
            Mute All
          </button>

          <button
            type="button"
            (click)="onUnmuteAll()"
            class="unmute-all bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded font-semibold transition-colors"
          >
            Unmute All
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .mixer-panel {
      font-family: 'Inter', sans-serif;
    }

    .channel-strips {
      grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
    }

    .channel-strip {
      backdrop-filter: blur(10px);
      transition: all 0.3s ease;
    }

    .channel-strip:hover {
      border-color: #f97316;
      box-shadow: 0 0 20px rgba(249, 115, 22, 0.3);
    }

    .eq-slider, .pan-slider, .volume-slider {
      --mdc-slider-handle-color: #f97316;
      --mdc-slider-focus-ring-color: rgba(249, 115, 22, 0.3);
      --mdc-slider-hover-handle-color: #ea580c;
      --mdc-slider-active-track-color: #f97316;
      --mdc-slider-inactive-track-color: #374151;
    }

    .master-volume-slider, .limiter-threshold-slider, .compressor-ratio-slider, .compressor-threshold-slider {
      --mdc-slider-handle-color: #f97316;
      --mdc-slider-focus-ring-color: rgba(249, 115, 22, 0.3);
      --mdc-slider-hover-handle-color: #ea580c;
      --mdc-slider-active-track-color: #f97316;
      --mdc-slider-inactive-track-color: #374151;
    }

    .level-segment {
      border-radius: 1px;
      margin-bottom: 1px;
    }

    .level-green {
      background-color: #10b981;
    }

    .level-yellow {
      background-color: #f59e0b;
    }

    .level-red {
      background-color: #ef4444;
    }

    .level-off {
      background-color: #1f2937;
    }

    .solo-btn.active, .mute-btn.active {
      box-shadow: 0 0 10px currentColor;
    }

    .eq-slider .mdc-slider {
      height: 32px;
    }

    .volume-slider .mdc-slider {
      height: 100px;
      writing-mode: bt-lr;
    }

    .master-volume-slider .mdc-slider {
      height: 80px;
    }

    mat-checkbox {
      --mdc-checkbox-selected-checkmark-color: #111827;
      --mdc-checkbox-selected-focus-icon-color: #f97316;
      --mdc-checkbox-selected-hover-icon-color: #f97316;
      --mdc-checkbox-selected-icon-color: #f97316;
      --mdc-checkbox-selected-pressed-icon-color: #ea580c;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MixerPanelComponent {
  private readonly mixerService = inject(MixerService);

  // Input signals
  readonly channels = this.mixerService.channels;
  readonly master = this.mixerService.master;

  // VU meter levels (0-14 representing dB ranges)
  readonly vuLevels = Array.from({ length: 15 }, (_, i) => i);

  // Initialize some default channels for demonstration
  constructor() {
    effect(() => {
      if (this.channels().length === 0) {
        this.initializeDefaultChannels();
      }
    });
  }

  private async initializeDefaultChannels(): Promise<void> {
    try {
      await this.mixerService.initializeChannels([
        { id: 'kick', name: 'Kick' },
        { id: 'snare', name: 'Snare' },
        { id: 'hihat', name: 'Hi-Hat' },
        { id: 'perc', name: 'Perc' }
      ]);
    } catch (error) {
      console.error('Failed to initialize mixer channels:', error);
    }
  }

  // Channel Events
  onChannelNameChange(channelId: string, event: Event): void {
    const target = event.target as HTMLInputElement;
    const channel = this.mixerService.getChannelById(channelId);
    if (channel) {
      // Update via service - in a real app this would update the channel name
      console.log(`Rename channel ${channelId} to ${target.value}`);
    }
  }

  onVolumeChange(channelId: string, volume: number): void {
    this.mixerService.setChannelVolume(channelId, volume);
  }

  onPanChange(channelId: string, pan: number): void {
    this.mixerService.setChannelPan(channelId, pan);
  }

  onEqChange(channelId: string, band: 'low' | 'mid' | 'high', value: number): void {
    this.mixerService.setChannelEq(channelId, band, value);
  }

  onToggleMute(channelId: string): void {
    this.mixerService.toggleChannelMute(channelId);
  }

  onToggleSolo(channelId: string): void {
    this.mixerService.toggleChannelSolo(channelId);
  }

  // Master Events
  onMasterVolumeChange(volume: number): void {
    this.mixerService.setMasterVolume(volume);
  }

  onToggleLimiter(): void {
    this.mixerService.toggleMasterLimiter();
  }

  onLimiterThresholdChange(threshold: number): void {
    this.mixerService.setMasterLimiterThreshold(threshold);
  }

  onToggleCompressor(): void {
    this.mixerService.toggleMasterCompressor();
  }

  onCompressorRatioChange(ratio: number): void {
    this.mixerService.setMasterCompressor({ compressorRatio: ratio });
  }

  onCompressorThresholdChange(threshold: number): void {
    this.mixerService.setMasterCompressor({ compressorThreshold: threshold });
  }

  // Global Controls
  onClearAllSolos(): void {
    this.mixerService.clearAllSolos();
  }

  onMuteAll(): void {
    this.mixerService.muteAllChannels();
  }

  onUnmuteAll(): void {
    this.mixerService.unmuteAllChannels();
  }

  // Helper methods
  hasSoloedChannels(): boolean {
    return this.mixerService.hasSoloedChannels();
  }

  getChannelLevel(channelId: string): number {
    // Get the actual level from the channel data (updated by meter service)
    const channel = this.mixerService.getChannelById(channelId);
    return channel?.level || 0;
  }

  getMasterLevel(): number {
    // Get the actual level from the master data (updated by meter service)
    return this.master().level || 0;
  }

  formatDb(value: number): string {
    if (value === 0) return '0dB';
    if (value === -Infinity) return '-∞';
    return `${value > 0 ? '+' : ''}${value.toFixed(1)}dB`;
  }

  formatVolumeDb(volume: number): string {
    const db = this.mixerService.volumeToDb(volume);
    return this.formatDb(db);
  }

  formatPan(pan: number): string {
    if (pan === 0) return 'C';
    if (pan < 0) return `L${Math.abs(pan)}`;
    return `R${pan}`;
  }

  getLevelBarClass(barIndex: number, currentLevel: number): string {
    // Normalize level to 0-14 range for VU meter display
    const normalizedLevel = Math.floor((currentLevel / 100) * 14);

    if (barIndex > normalizedLevel) {
      return 'level-off';
    }

    // Color coding: green (0-9), yellow (10-12), red (13-14)
    if (barIndex <= 9) {
      return 'level-green';
    } else if (barIndex <= 12) {
      return 'level-yellow';
    } else {
      return 'level-red';
    }
  }
}