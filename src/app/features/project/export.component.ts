import { Component, ChangeDetectionStrategy, signal, computed, inject } from '@angular/core';
import { CommonModule, TitleCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ExportService, ExportOptions, TrackExportData } from '../../core/export/export.service';

@Component({
  selector: 'app-export',
  template: `
    <div class="export-container">
      <header class="export-header">
        <h2>Export Audio</h2>
        <p>Export your beat as a high-quality audio file</p>
      </header>

      <div class="export-content" [class.disabled]="exportService.isExporting()">
        <!-- Export Options -->
        <section class="export-options">
          <h3>Export Settings</h3>

          <!-- Format Selection -->
          <div class="option-group">
            <label for="format">Audio Format</label>
            <select
              id="format"
              [value]="currentOptions().format"
              (change)="updateFormat($event)"
              [disabled]="exportService.isExporting()"
              aria-describedby="format-help"
            >
              @for (format of availableFormats; track format.value) {
                <option [value]="format.value">{{ format.label }}</option>
              }
            </select>
            <small id="format-help" class="help-text">
              WAV provides uncompressed audio, MP3 is smaller but compressed
            </small>
          </div>

          <!-- Quality Selection -->
          <div class="option-group">
            <label for="quality">Quality</label>
            <select
              id="quality"
              [value]="currentOptions().quality"
              (change)="updateQuality($event)"
              [disabled]="exportService.isExporting()"
              aria-describedby="quality-help"
            >
              @for (preset of qualityPresets; track preset.value) {
                <option [value]="preset.value">{{ preset.label }}</option>
              }
            </select>
            <small id="quality-help" class="help-text">
              {{ getQualityDescription() }}
            </small>
          </div>

          <!-- Sample Rate -->
          <div class="option-group">
            <label for="sampleRate">Sample Rate</label>
            <select
              id="sampleRate"
              [value]="currentOptions().sampleRate"
              (change)="updateSampleRate($event)"
              [disabled]="exportService.isExporting()"
              aria-describedby="samplerate-help"
            >
              <option value="44100">44.1 kHz (CD Quality)</option>
              <option value="48000">48 kHz (Professional)</option>
              <option value="96000">96 kHz (High Resolution)</option>
            </select>
            <small id="samplerate-help" class="help-text">
              Higher sample rates produce larger files with potentially better quality
            </small>
          </div>

          <!-- Channels -->
          <div class="option-group">
            <label for="channels">Channels</label>
            <select
              id="channels"
              [value]="currentOptions().channels"
              (change)="updateChannels($event)"
              [disabled]="exportService.isExporting()"
            >
              <option value="mono">Mono</option>
              <option value="stereo">Stereo</option>
            </select>
          </div>

          <!-- Advanced Options -->
          <details class="advanced-options">
            <summary>Advanced Options</summary>

            <div class="checkbox-group">
              <label class="checkbox-label">
                <input
                  type="checkbox"
                  [checked]="currentOptions().normalize"
                  (change)="updateNormalize($event)"
                  [disabled]="exportService.isExporting()"
                >
                <span>Normalize Audio</span>
                <small>Prevents clipping by adjusting peak levels</small>
              </label>
            </div>

            <div class="checkbox-group">
              <label class="checkbox-label">
                <input
                  type="checkbox"
                  [checked]="currentOptions().fadeOut"
                  (change)="updateFadeOut($event)"
                  [disabled]="exportService.isExporting()"
                >
                <span>Add Fade Out</span>
                <small>Gradually reduce volume at the end</small>
              </label>

              @if (currentOptions().fadeOut) {
                <div class="fade-duration">
                  <label for="fadeOutDuration">Fade Duration (seconds)</label>
                  <input
                    type="range"
                    id="fadeOutDuration"
                    min="1"
                    max="10"
                    step="0.5"
                    [value]="currentOptions().fadeOutDuration"
                    (input)="updateFadeOutDuration($event)"
                    [disabled]="exportService.isExporting()"
                  >
                  <span class="duration-display">{{ currentOptions().fadeOutDuration }}s</span>
                </div>
              }
            </div>
          </details>
        </section>

        <!-- Export Actions -->
        <section class="export-actions">
          <h3>Export Options</h3>

          <div class="export-buttons">
            <button
              class="export-btn primary"
              (click)="exportMasterMix()"
              [disabled]="!exportService.canExport()"
              type="button"
              aria-describedby="master-help"
            >
              <span class="btn-icon">🎵</span>
              Export Master Mix
            </button>
            <small id="master-help" class="help-text">
              Export the complete mixed audio
            </small>

            <button
              class="export-btn secondary"
              (click)="exportStems()"
              [disabled]="!exportService.canExport()"
              type="button"
              aria-describedby="stems-help"
            >
              <span class="btn-icon">🎛️</span>
              Export Stems
            </button>
            <small id="stems-help" class="help-text">
              Export individual tracks separately
            </small>
          </div>

          @if (exportService.isExporting()) {
            <div class="export-progress" role="status" aria-live="polite">
              <div class="progress-header">
                <h4>{{ exportService.exportProgress()?.stage | titlecase }}</h4>
                <button
                  class="cancel-btn"
                  (click)="cancelExport()"
                  type="button"
                  aria-label="Cancel export"
                >
                  Cancel
                </button>
              </div>

              <div class="progress-bar">
                <div
                  class="progress-fill"
                  [style.width.%]="exportService.progressPercentage()"
                  [attr.aria-valuenow]="exportService.progressPercentage()"
                  aria-valuemin="0"
                  aria-valuemax="100"
                ></div>
              </div>

              <p class="progress-message">
                {{ exportService.exportProgress()?.message }}
              </p>

              <div class="progress-percentage">
                {{ exportService.progressPercentage() }}%
              </div>
            </div>
          }
        </section>

        <!-- File Size Estimation -->
        <section class="file-info">
          <h3>Estimated File Size</h3>
          <div class="file-size-display">
            <span class="size-value">{{ estimatedFileSize() }}</span>
            <small class="size-details">
              Based on {{ currentOptions().format.toUpperCase() }} format,
              {{ currentOptions().quality }} quality,
              {{ formatDuration(projectDuration()) }} duration
            </small>
          </div>
        </section>
      </div>
    </div>
  `,
  styles: [`
    .export-container {
      max-width: 600px;
      margin: 0 auto;
      padding: 2rem;
      background: var(--bg-secondary);
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    }

    .export-header {
      text-align: center;
      margin-bottom: 2rem;
      padding-bottom: 1rem;
      border-bottom: 1px solid var(--border-color);
    }

    .export-header h2 {
      color: var(--text-primary);
      margin: 0 0 0.5rem 0;
      font-size: 1.5rem;
      font-weight: 600;
    }

    .export-header p {
      color: var(--text-secondary);
      margin: 0;
    }

    .export-content.disabled {
      opacity: 0.7;
      pointer-events: none;
    }

    .export-options,
    .export-actions,
    .file-info {
      margin-bottom: 2rem;
    }

    .export-options h3,
    .export-actions h3,
    .file-info h3 {
      color: var(--text-primary);
      margin: 0 0 1rem 0;
      font-size: 1.1rem;
      font-weight: 500;
    }

    .option-group {
      margin-bottom: 1.5rem;
    }

    .option-group label {
      display: block;
      color: var(--text-primary);
      font-weight: 500;
      margin-bottom: 0.5rem;
    }

    .option-group select,
    .option-group input[type="range"] {
      width: 100%;
      padding: 0.75rem;
      border: 1px solid var(--border-color);
      border-radius: 6px;
      background: var(--bg-primary);
      color: var(--text-primary);
      font-size: 0.9rem;
    }

    .option-group select:focus,
    .option-group input:focus {
      outline: none;
      border-color: var(--accent-color);
      box-shadow: 0 0 0 2px rgba(var(--accent-color-rgb), 0.2);
    }

    .help-text {
      display: block;
      color: var(--text-secondary);
      font-size: 0.8rem;
      margin-top: 0.25rem;
      line-height: 1.3;
    }

    .advanced-options {
      margin-top: 1.5rem;
    }

    .advanced-options summary {
      color: var(--text-primary);
      font-weight: 500;
      cursor: pointer;
      padding: 0.5rem 0;
      border-bottom: 1px solid var(--border-color);
    }

    .advanced-options[open] summary {
      margin-bottom: 1rem;
    }

    .checkbox-group {
      margin: 1rem 0;
    }

    .checkbox-label {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      cursor: pointer;
    }

    .checkbox-label input[type="checkbox"] {
      margin: 0;
      width: auto;
    }

    .checkbox-label span {
      font-weight: 500;
      color: var(--text-primary);
    }

    .checkbox-label small {
      display: block;
      color: var(--text-secondary);
      font-size: 0.8rem;
      margin-top: 0.25rem;
    }

    .fade-duration {
      margin-top: 0.75rem;
      margin-left: 1.75rem;
    }

    .fade-duration label {
      font-size: 0.9rem;
      margin-bottom: 0.5rem;
    }

    .fade-duration input[type="range"] {
      width: 200px;
      margin-right: 0.75rem;
    }

    .duration-display {
      color: var(--text-primary);
      font-weight: 500;
      font-size: 0.9rem;
    }

    .export-buttons {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .export-btn {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 1rem 1.5rem;
      border: none;
      border-radius: 8px;
      font-size: 1rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .export-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .export-btn.primary {
      background: var(--accent-color);
      color: white;
    }

    .export-btn.primary:hover:not(:disabled) {
      background: var(--accent-color-dark);
      transform: translateY(-1px);
    }

    .export-btn.secondary {
      background: var(--bg-tertiary);
      color: var(--text-primary);
      border: 1px solid var(--border-color);
    }

    .export-btn.secondary:hover:not(:disabled) {
      background: var(--bg-primary);
      transform: translateY(-1px);
    }

    .btn-icon {
      font-size: 1.2rem;
    }

    .export-progress {
      background: var(--bg-primary);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      padding: 1.5rem;
      margin-top: 1.5rem;
    }

    .progress-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1rem;
    }

    .progress-header h4 {
      color: var(--text-primary);
      margin: 0;
      font-size: 1rem;
      font-weight: 500;
    }

    .cancel-btn {
      padding: 0.5rem 1rem;
      background: var(--error-color);
      color: white;
      border: none;
      border-radius: 4px;
      font-size: 0.9rem;
      cursor: pointer;
      transition: background 0.2s ease;
    }

    .cancel-btn:hover {
      background: var(--error-color-dark);
    }

    .progress-bar {
      position: relative;
      height: 8px;
      background: var(--bg-tertiary);
      border-radius: 4px;
      overflow: hidden;
      margin-bottom: 0.75rem;
    }

    .progress-fill {
      height: 100%;
      background: var(--accent-color);
      transition: width 0.3s ease;
      border-radius: 4px;
    }

    .progress-message {
      color: var(--text-secondary);
      font-size: 0.9rem;
      margin: 0 0 0.5rem 0;
    }

    .progress-percentage {
      color: var(--text-primary);
      font-weight: 500;
      text-align: right;
    }

    .file-size-display {
      background: var(--bg-primary);
      border: 1px solid var(--border-color);
      border-radius: 6px;
      padding: 1rem;
      text-align: center;
    }

    .size-value {
      display: block;
      font-size: 1.5rem;
      font-weight: 600;
      color: var(--accent-color);
      margin-bottom: 0.5rem;
    }

    .size-details {
      color: var(--text-secondary);
      line-height: 1.4;
    }

    @media (max-width: 768px) {
      .export-container {
        margin: 1rem;
        padding: 1rem;
      }

      .fade-duration input[type="range"] {
        width: 150px;
      }
    }
  `],
  imports: [CommonModule, FormsModule, TitleCasePipe],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ExportComponent {
  protected readonly exportService = inject(ExportService);

  // Mock data - in a real app, this would come from project state
  private readonly _projectDuration = signal(120); // 2 minutes
  private readonly _trackData = signal<TrackExportData[]>([
    {
      trackId: 'track-1',
      name: 'Kick',
      audioBuffer: new AudioBuffer({ numberOfChannels: 2, length: 44100, sampleRate: 44100 }),
      volume: 80,
      pan: 0,
      muted: false
    },
    {
      trackId: 'track-2',
      name: 'Snare',
      audioBuffer: new AudioBuffer({ numberOfChannels: 2, length: 44100, sampleRate: 44100 }),
      volume: 75,
      pan: 0,
      muted: false
    }
  ]);

  protected readonly availableFormats = this.exportService.getAvailableFormats();
  protected readonly qualityPresets = this.exportService.getQualityPresets();
  protected readonly currentOptions = this.exportService.exportOptions;
  protected readonly projectDuration = this._projectDuration.asReadonly();

  protected readonly estimatedFileSize = computed(() => {
    const options = this.currentOptions();
    const duration = this.projectDuration();

    // Calculate approximate file size
    const sampleRate = options.sampleRate;
    const channels = options.channels === 'stereo' ? 2 : 1;
    const bitDepth = options.format === 'wav' ?
      (options.quality === 'low' ? 16 : options.quality === 'medium' ? 16 : options.quality === 'high' ? 24 : 32) :
      16; // For MP3, use 16-bit for calculation

    let sizeBytes: number;

    if (options.format === 'wav') {
      // WAV file size = (sample rate × bit depth × channels × duration) / 8
      sizeBytes = (sampleRate * bitDepth * channels * duration) / 8;
    } else {
      // MP3 file size approximation based on bitrate
      const bitrate = options.quality === 'low' ? 128000 :
                     options.quality === 'medium' ? 192000 : 320000;
      sizeBytes = (bitrate * duration) / 8;
    }

    return this.formatFileSize(sizeBytes);
  });

  protected updateFormat(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.exportService.setExportOptions({ format: target.value as 'wav' | 'mp3' });
  }

  protected updateQuality(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.exportService.setExportOptions({
      quality: target.value as ExportOptions['quality']
    });
  }

  protected updateSampleRate(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.exportService.setExportOptions({
      sampleRate: parseInt(target.value) as ExportOptions['sampleRate']
    });
  }

  protected updateChannels(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.exportService.setExportOptions({
      channels: target.value as 'mono' | 'stereo'
    });
  }

  protected updateNormalize(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.exportService.setExportOptions({ normalize: target.checked });
  }

  protected updateFadeOut(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.exportService.setExportOptions({ fadeOut: target.checked });
  }

  protected updateFadeOutDuration(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.exportService.setExportOptions({
      fadeOutDuration: parseFloat(target.value)
    });
  }

  protected getQualityDescription(): string {
    const quality = this.currentOptions().quality;
    const preset = this.qualityPresets.find(p => p.value === quality);
    return preset?.description || '';
  }

  protected async exportMasterMix(): Promise<void> {
    try {
      await this.exportService.exportProject(
        'my-beat',
        this._trackData(),
        this.projectDuration()
      );
    } catch (error) {
      console.error('Export failed:', error);
    }
  }

  protected async exportStems(): Promise<void> {
    try {
      await this.exportService.exportStems(
        'my-beat',
        this._trackData(),
        this.projectDuration()
      );
    } catch (error) {
      console.error('Stems export failed:', error);
    }
  }

  protected cancelExport(): void {
    this.exportService.cancelExport();
  }

  protected formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  private formatFileSize(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(1)} ${units[unitIndex]}`;
  }
}