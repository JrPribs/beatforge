import {
  Component,
  ChangeDetectionStrategy,
  computed,
  signal,
  input,
  output,
  inject,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgOptimizedImage } from '@angular/common';

// Import the related models and services
import { KitService, DrumKit, DrumSample } from '../../core/kits/kit.service';
import { WaveformPreviewComponent, type WaveformData } from './waveform-preview.component';

export interface UserSample {
  id: string;
  name: string;
  filename: string;
  data: ArrayBuffer;
  format: 'wav' | 'aiff' | 'mp3';
  metadata: {
    duration: number;
    sampleRate: number;
    bitDepth?: number;
    channels: number;
    fileSize: number;
  };
  waveformData?: {
    peaks: number[];
    length: number;
  };
  uploadedAt: Date;
}

export interface PadAssignment {
  padId: string;
  sampleId: string;
  sampleType: 'kit-sample' | 'user-sample';
  label: string;
}

export interface ValidationError {
  type: 'file-size' | 'duration' | 'format' | 'corrupted';
  message: string;
  details?: string;
}

@Component({
  selector: 'app-pad-assign-dialog',
  template: `
    <div class="pad-assign-dialog"
         role="dialog"
         aria-labelledby="dialog-title"
         aria-modal="true"
         (keydown)="onDialogKeyDown($event)">

      <div class="dialog-overlay" (click)="closeDialog()"></div>

      <div class="dialog-content">
        <!-- Header -->
        <div class="dialog-header">
          <h2 id="dialog-title" class="dialog-title">
            Assign Sample to Pad {{ selectedPadId() }}
          </h2>
          <button
            class="dialog-close-btn"
            (click)="closeDialog()"
            aria-label="Close dialog">
            ×
          </button>
        </div>

        <!-- Current pad info -->
        <div class="dialog-section">
          <h3>Current Assignment</h3>
          <div class="current-pad" *ngIf="currentPadAssignment()">
            <div class="pad-info">
              <span class="pad-label">{{ currentPadAssignment()?.label || 'Unnamed' }}</span>
              <span class="pad-type">{{ currentPadAssignment()?.sampleType === 'kit-sample' ? 'Kit Sample' : 'User Sample' }}</span>
            </div>
            <div class="pad-actions">
              <button
                class="preview-btn"
                (click)="previewCurrentSample()"
                [disabled]="isPreviewingCurrent()"
                aria-label="Preview current sample">
                {{ isPreviewingCurrent() ? 'Playing...' : 'Preview' }}
              </button>
              <button
                class="clear-btn"
                (click)="clearPadAssignment()"
                aria-label="Clear pad assignment">
                Clear
              </button>
            </div>
          </div>
          <div *ngIf="!currentPadAssignment()" class="empty-pad">
            <p>No sample assigned to this pad</p>
          </div>
        </div>

        <!-- Source selector -->
        <div class="dialog-section">
          <div class="source-tabs">
            <button
              class="source-tab"
              [class.active]="activeTab() === 'kit-samples'"
              (click)="setActiveTab('kit-samples')"
              [attr.aria-pressed]="activeTab() === 'kit-samples'">
              Kit Samples
            </button>
            <button
              class="source-tab"
              [class.active]="activeTab() === 'user-samples'"
              (click)="setActiveTab('user-samples')"
              [attr.aria-pressed]="activeTab() === 'user-samples'">
              My Samples ({{ userSamples().length }})
            </button>
            <button
              class="source-tab"
              [class.active]="activeTab() === 'upload'"
              (click)="setActiveTab('upload')"
              [attr.aria-pressed]="activeTab() === 'upload'">
              Upload New
            </button>
          </div>
        </div>

        <!-- Tab content -->
        <div class="dialog-body">

          <!-- Kit Samples Tab -->
          <div *ngIf="activeTab() === 'kit-samples'" class="tab-content">
            <div class="kit-selector" *ngIf="availableKits().length > 1">
              <label for="kit-select">Choose Kit:</label>
              <select
                id="kit-select"
                [(ngModel)]="selectedKitId"
                (change)="onKitChange()"
                class="kit-select">
                <option *ngFor="let kit of availableKits()" [value]="kit.id">
                  {{ kit.name }} ({{ kit.category }})
                </option>
              </select>
            </div>

            <div class="samples-grid" role="grid" aria-label="Kit samples">
              <div *ngFor="let sample of currentKitSamples(); trackBy: trackBySample"
                   class="sample-card"
                   role="gridcell"
                   tabindex="0"
                   [class.selected]="selectedSampleId() === sample.name"
                   (click)="selectSample(sample, 'kit-sample')"
                   (keydown)="onSampleKeyDown($event, sample, 'kit-sample')"
                   [attr.aria-label]="getSampleAriaLabel(sample)">

                <div class="sample-info">
                  <span class="sample-name">{{ formatSampleName(sample.name) }}</span>
                  <span class="sample-path">{{ sample.path }}</span>
                </div>

                <!-- Waveform disabled until type issues are resolved -->
                <!-- <div class="sample-waveform" *ngIf="(sample as any).waveformData">
                  <app-waveform-preview
                    [waveformData]="convertToWaveformData((sample as any).waveformData)"
                    [options]="{
                      waveColor: '#4A90E2',
                      backgroundColor: 'transparent',
                      progressColor: '#FFD700',
                      height: 40,
                      barWidth: 2,
                      barGap: 1,
                      showProgress: false
                    }"
                    [ariaLabel]="'Waveform for ' + sample.name">
                  </app-waveform-preview>
                </div>

                <div class="sample-actions">
                  <button
                    class="preview-btn"
                    (click)="previewSample(sample, $event)"
                    [disabled]="isPreviewingSample() === sample.name"
                    [attr.aria-label]="'Preview ' + sample.name">
                    {{ isPreviewingSample() === sample.name ? '⏸' : '▶' }}
                  </button>
                  <button
                    class="assign-btn"
                    (click)="assignSample(sample, 'kit-sample', $event)"
                    [attr.aria-label]="'Assign ' + sample.name + ' to pad'">
                    Assign
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- User Samples Tab -->
          <div *ngIf="activeTab() === 'user-samples'" class="tab-content">
            <div *ngIf="userSamples().length === 0" class="empty-state">
              <p>No user samples uploaded yet.</p>
              <button (click)="setActiveTab('upload')" class="upload-btn">
                Upload Your First Sample
              </button>
            </div>

            <div *ngIf="userSamples().length > 0" class="samples-grid">
              <div *ngFor="let sample of userSamples(); trackBy: trackByUserSample"
                   class="sample-card user-sample"
                   role="gridcell"
                   tabindex="0"
                   [class.selected]="selectedSampleId() === sample.id"
                   (click)="selectUserSample(sample)"
                   (keydown)="onUserSampleKeyDown($event, sample)"
                   [attr.aria-label]="getUserSampleAriaLabel(sample)">

                <div class="sample-info">
                  <span class="sample-name">{{ sample.name }}</span>
                  <span class="sample-meta">
                    {{ formatDuration(sample.metadata.duration) }} •
                    {{ formatFileSize(sample.metadata.fileSize) }}
                  </span>
                </div>

                <div class="sample-waveform" *ngIf="sample.waveformData">
                  <app-waveform-preview
                    [waveformData]="sample.waveformData"
                    [options]="{
                      waveColor: '#9B59B6',
                      backgroundColor: 'transparent',
                      progressColor: '#FFD700',
                      height: 40,
                      barWidth: 2,
                      barGap: 1,
                      showProgress: false
                    }"
                    [ariaLabel]="'Waveform for ' + sample.name">
                  </app-waveform-preview>
                </div>

                <div class="sample-actions">
                  <button
                    class="preview-btn"
                    (click)="previewUserSample(sample, $event)"
                    [disabled]="isPreviewingSample() === sample.id"
                    [attr.aria-label]="'Preview ' + sample.name">
                    {{ isPreviewingSample() === sample.id ? '⏸' : '▶' }}
                  </button>
                  <button
                    class="assign-btn"
                    (click)="assignUserSample(sample, $event)"
                    [attr.aria-label]="'Assign ' + sample.name + ' to pad'">
                    Assign
                  </button>
                  <button
                    class="delete-btn"
                    (click)="deleteUserSample(sample, $event)"
                    [attr.aria-label]="'Delete ' + sample.name">
                    🗑
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Upload Tab -->
          <div *ngIf="activeTab() === 'upload'" class="tab-content">
            <div class="upload-area"
                 [class.drag-over]="isDragOver()"
                 (dragover)="onDragOver($event)"
                 (dragleave)="onDragLeave($event)"
                 (drop)="onDrop($event)">

              <input
                #fileInput
                type="file"
                accept=".wav,.aiff,.aif"
                multiple
                (change)="onFileSelect($event)"
                class="file-input"
                aria-label="Select audio files">

              <div class="upload-content">
                <div class="upload-icon">📁</div>
                <h3>Upload Audio Samples</h3>
                <p>Drop WAV or AIFF files here, or click to browse</p>
                <button
                  type="button"
                  (click)="fileInput.click()"
                  class="browse-btn">
                  Choose Files
                </button>
              </div>

              <div class="upload-constraints">
                <ul>
                  <li>Supported formats: WAV, AIFF</li>
                  <li>Maximum file size: 20MB</li>
                  <li>Maximum duration: 60 seconds</li>
                </ul>
              </div>
            </div>

            <!-- Upload progress -->
            <div *ngIf="uploadProgress().length > 0" class="upload-progress">
              <h4>Upload Progress</h4>
              <div *ngFor="let progress of uploadProgress()" class="progress-item">
                <span class="progress-filename">{{ progress.filename }}</span>
                <div class="progress-bar">
                  <div class="progress-fill" [style.width.%]="progress.percentage"></div>
                </div>
                <span class="progress-percentage">{{ progress.percentage }}%</span>
              </div>
            </div>

            <!-- Validation errors -->
            <div *ngIf="validationErrors().length > 0" class="validation-errors">
              <h4>Upload Errors</h4>
              <div *ngFor="let error of validationErrors()" class="error-item">
                <span class="error-type">{{ error.type }}:</span>
                <span class="error-message">{{ error.message }}</span>
                <small *ngIf="error.details" class="error-details">{{ error.details }}</small>
              </div>
            </div>
          </div>
        </div>

        <!-- Dialog actions -->
        <div class="dialog-actions">
          <button
            class="cancel-btn"
            (click)="closeDialog()"
            aria-label="Cancel and close dialog">
            Cancel
          </button>
          <button
            class="apply-btn"
            [disabled]="!canApplyAssignment()"
            (click)="applyAssignment()"
            aria-label="Apply sample assignment to pad">
            Apply Assignment
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .pad-assign-dialog {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .dialog-overlay {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.6);
      backdrop-filter: blur(4px);
    }

    .dialog-content {
      position: relative;
      background: var(--background-primary);
      border: 1px solid var(--border-primary);
      border-radius: 12px;
      width: 90vw;
      max-width: 800px;
      max-height: 90vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
    }

    .dialog-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.5rem;
      border-bottom: 1px solid var(--border-primary);
    }

    .dialog-title {
      font-size: 1.25rem;
      font-weight: 600;
      margin: 0;
      color: var(--text-primary);
    }

    .dialog-close-btn {
      background: none;
      border: none;
      font-size: 1.5rem;
      color: var(--text-secondary);
      cursor: pointer;
      padding: 0.5rem;
      border-radius: 4px;
      transition: background-color 0.2s ease;
    }

    .dialog-close-btn:hover {
      background: var(--background-hover);
      color: var(--text-primary);
    }

    .dialog-section {
      padding: 1rem 1.5rem;
      border-bottom: 1px solid var(--border-secondary);
    }

    .dialog-section h3 {
      margin: 0 0 1rem 0;
      font-size: 1rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .current-pad {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1rem;
      background: var(--background-secondary);
      border-radius: 6px;
    }

    .pad-info {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .pad-label {
      font-weight: 600;
      color: var(--text-primary);
    }

    .pad-type {
      font-size: 0.9rem;
      color: var(--text-secondary);
    }

    .pad-actions {
      display: flex;
      gap: 0.5rem;
    }

    .empty-pad {
      padding: 1rem;
      text-align: center;
      color: var(--text-secondary);
      background: var(--background-secondary);
      border-radius: 6px;
    }

    .source-tabs {
      display: flex;
      gap: 1px;
      background: var(--border-primary);
      border-radius: 6px;
      overflow: hidden;
    }

    .source-tab {
      flex: 1;
      padding: 0.75rem 1rem;
      background: var(--background-secondary);
      border: none;
      color: var(--text-secondary);
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .source-tab:hover {
      background: var(--background-hover);
      color: var(--text-primary);
    }

    .source-tab.active {
      background: var(--accent-primary);
      color: var(--accent-text);
    }

    .dialog-body {
      flex: 1;
      overflow-y: auto;
      padding: 1.5rem;
    }

    .tab-content {
      min-height: 300px;
    }

    .kit-selector {
      margin-bottom: 1.5rem;
    }

    .kit-selector label {
      display: block;
      margin-bottom: 0.5rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .kit-select {
      width: 100%;
      padding: 0.5rem;
      border: 1px solid var(--border-primary);
      border-radius: 4px;
      background: var(--background-secondary);
      color: var(--text-primary);
    }

    .samples-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 1rem;
    }

    .sample-card {
      background: var(--background-secondary);
      border: 1px solid var(--border-primary);
      border-radius: 8px;
      padding: 1rem;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .sample-card:hover {
      background: var(--background-hover);
      transform: translateY(-1px);
    }

    .sample-card:focus {
      outline: 2px solid var(--accent-primary);
      outline-offset: 2px;
    }

    .sample-card.selected {
      border-color: var(--accent-primary);
      background: var(--accent-primary-fade);
    }

    .sample-card.user-sample {
      border-left: 3px solid var(--accent-secondary);
    }

    .sample-info {
      margin-bottom: 0.75rem;
    }

    .sample-name {
      display: block;
      font-weight: 600;
      color: var(--text-primary);
      margin-bottom: 0.25rem;
    }

    .sample-path,
    .sample-meta {
      font-size: 0.85rem;
      color: var(--text-secondary);
    }

    .sample-waveform {
      height: 40px;
      margin-bottom: 0.75rem;
      background: var(--background-tertiary);
      border-radius: 4px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .waveform-canvas {
      width: 100%;
      height: 30px;
    }

    .sample-actions {
      display: flex;
      gap: 0.5rem;
    }

    .preview-btn,
    .assign-btn,
    .delete-btn,
    .clear-btn {
      padding: 0.5rem 1rem;
      border: 1px solid var(--border-primary);
      border-radius: 4px;
      background: var(--background-primary);
      color: var(--text-primary);
      cursor: pointer;
      font-size: 0.9rem;
      transition: all 0.2s ease;
    }

    .preview-btn {
      min-width: 70px;
    }

    .assign-btn {
      background: var(--accent-primary);
      color: var(--accent-text);
      border-color: var(--accent-primary);
      flex: 1;
    }

    .assign-btn:hover {
      background: var(--accent-primary-hover);
    }

    .delete-btn {
      background: var(--error-primary);
      color: var(--error-text);
      border-color: var(--error-primary);
      min-width: auto;
      padding: 0.5rem;
    }

    .delete-btn:hover {
      background: var(--error-primary-hover);
    }

    .empty-state {
      text-align: center;
      padding: 2rem;
      color: var(--text-secondary);
    }

    .upload-btn,
    .browse-btn {
      padding: 0.75rem 1.5rem;
      background: var(--accent-primary);
      color: var(--accent-text);
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-weight: 600;
      transition: background-color 0.2s ease;
    }

    .upload-btn:hover,
    .browse-btn:hover {
      background: var(--accent-primary-hover);
    }

    .upload-area {
      border: 2px dashed var(--border-primary);
      border-radius: 8px;
      padding: 2rem;
      text-align: center;
      transition: all 0.2s ease;
      cursor: pointer;
    }

    .upload-area:hover {
      border-color: var(--accent-primary);
      background: var(--accent-primary-fade);
    }

    .upload-area.drag-over {
      border-color: var(--accent-primary);
      background: var(--accent-primary-fade);
      transform: scale(1.02);
    }

    .file-input {
      display: none;
    }

    .upload-content {
      margin-bottom: 1rem;
    }

    .upload-icon {
      font-size: 3rem;
      margin-bottom: 1rem;
    }

    .upload-content h3 {
      margin: 0 0 0.5rem 0;
      color: var(--text-primary);
    }

    .upload-content p {
      margin: 0 0 1rem 0;
      color: var(--text-secondary);
    }

    .upload-constraints {
      text-align: left;
      background: var(--background-secondary);
      padding: 1rem;
      border-radius: 6px;
      margin-top: 1rem;
    }

    .upload-constraints ul {
      margin: 0;
      padding-left: 1.5rem;
      color: var(--text-secondary);
      font-size: 0.9rem;
    }

    .upload-progress,
    .validation-errors {
      margin-top: 1rem;
      padding: 1rem;
      background: var(--background-secondary);
      border-radius: 6px;
    }

    .upload-progress h4,
    .validation-errors h4 {
      margin: 0 0 1rem 0;
      color: var(--text-primary);
    }

    .progress-item {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-bottom: 0.5rem;
    }

    .progress-filename {
      flex: 1;
      font-size: 0.9rem;
      color: var(--text-primary);
    }

    .progress-bar {
      flex: 2;
      height: 6px;
      background: var(--background-tertiary);
      border-radius: 3px;
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      background: var(--accent-primary);
      transition: width 0.3s ease;
    }

    .progress-percentage {
      font-size: 0.85rem;
      color: var(--text-secondary);
      min-width: 40px;
      text-align: right;
    }

    .error-item {
      margin-bottom: 0.5rem;
      padding: 0.5rem;
      background: var(--error-primary-fade);
      border-radius: 4px;
    }

    .error-type {
      font-weight: 600;
      color: var(--error-primary);
    }

    .error-message {
      color: var(--text-primary);
      margin-left: 0.5rem;
    }

    .error-details {
      display: block;
      color: var(--text-secondary);
      margin-top: 0.25rem;
    }

    .dialog-actions {
      display: flex;
      justify-content: flex-end;
      gap: 1rem;
      padding: 1.5rem;
      border-top: 1px solid var(--border-primary);
    }

    .cancel-btn,
    .apply-btn {
      padding: 0.75rem 1.5rem;
      border: 1px solid var(--border-primary);
      border-radius: 6px;
      cursor: pointer;
      font-weight: 600;
      transition: all 0.2s ease;
    }

    .cancel-btn {
      background: var(--background-secondary);
      color: var(--text-primary);
    }

    .cancel-btn:hover {
      background: var(--background-hover);
    }

    .apply-btn {
      background: var(--accent-primary);
      color: var(--accent-text);
      border-color: var(--accent-primary);
    }

    .apply-btn:hover:not(:disabled) {
      background: var(--accent-primary-hover);
    }

    .apply-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    /* Responsive design */
    @media (max-width: 768px) {
      .dialog-content {
        width: 95vw;
        max-height: 95vh;
      }

      .samples-grid {
        grid-template-columns: 1fr;
      }

      .dialog-actions {
        flex-direction: column;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, NgOptimizedImage, WaveformPreviewComponent]
})
export class PadAssignDialogComponent implements OnInit, OnDestroy {
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  // Injected services
  readonly kitService = inject(KitService);

  // Input/Output properties
  readonly selectedPadId = input.required<string>();
  readonly currentAssignment = input<PadAssignment | null>(null);
  readonly isOpen = input<boolean>(false);

  readonly assignmentChanged = output<PadAssignment>();
  readonly assignmentCleared = output<string>();
  readonly dialogClosed = output<void>();

  // Component state
  readonly activeTab = signal<'kit-samples' | 'user-samples' | 'upload'>('kit-samples');
  readonly selectedKitId = signal<string>('');
  readonly selectedSampleId = signal<string | null>(null);
  readonly selectedSampleType = signal<'kit-sample' | 'user-sample' | null>(null);
  readonly userSamples = signal<UserSample[]>([]);
  readonly isPreviewingCurrent = signal<boolean>(false);
  readonly isPreviewingSample = signal<string | null>(null);
  readonly isDragOver = signal<boolean>(false);
  readonly uploadProgress = signal<Array<{filename: string; percentage: number}>>([]);
  readonly validationErrors = signal<ValidationError[]>([]);

  // Computed properties
  readonly availableKits = computed(() => this.kitService.allKits());
  readonly currentKitSamples = computed(() => {
    const kitId = this.selectedKitId();
    const kit = this.kitService.getKitById(kitId);
    return kit?.samples || [];
  });

  readonly currentPadAssignment = computed(() => this.currentAssignment());

  readonly canApplyAssignment = computed(() => {
    return this.selectedSampleId() !== null && this.selectedSampleType() !== null;
  });

  // File validation constants
  private readonly MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
  private readonly MAX_DURATION = 60; // 60 seconds
  private readonly SUPPORTED_FORMATS = ['wav', 'aiff', 'aif'];

  ngOnInit() {
    // Initialize with current kit if available
    const currentKit = this.kitService.selectedKit();
    if (currentKit) {
      this.selectedKitId.set(currentKit.id);
    } else if (this.availableKits().length > 0) {
      this.selectedKitId.set(this.availableKits()[0].id);
    }

    // Load user samples from localStorage
    this.loadUserSamples();
  }

  ngOnDestroy() {
    // Clean up any ongoing previews
    this.stopAllPreviews();
  }

  // Tab management
  setActiveTab(tab: 'kit-samples' | 'user-samples' | 'upload'): void {
    this.activeTab.set(tab);
    this.clearSelection();
  }

  // Kit and sample selection
  onKitChange(): void {
    this.clearSelection();
  }

  selectSample(sample: DrumSample, type: 'kit-sample'): void {
    this.selectedSampleId.set(sample.name);
    this.selectedSampleType.set(type);
  }

  selectUserSample(sample: UserSample): void {
    this.selectedSampleId.set(sample.id);
    this.selectedSampleType.set('user-sample');
  }

  clearSelection(): void {
    this.selectedSampleId.set(null);
    this.selectedSampleType.set(null);
  }

  // Sample preview functionality
  previewCurrentSample(): void {
    if (this.isPreviewingCurrent()) return;

    const assignment = this.currentPadAssignment();
    if (!assignment) return;

    this.isPreviewingCurrent.set(true);

    // TODO: Implement actual audio preview
    console.log('Preview current sample:', assignment);

    // Auto-stop after 3 seconds
    setTimeout(() => {
      this.isPreviewingCurrent.set(false);
    }, 3000);
  }

  previewSample(sample: DrumSample, event: Event): void {
    event.stopPropagation();

    if (this.isPreviewingSample() === sample.name) {
      this.stopSamplePreview();
      return;
    }

    this.isPreviewingSample.set(sample.name);

    // TODO: Implement actual audio preview
    console.log('Preview kit sample:', sample);

    // Auto-stop after 3 seconds
    setTimeout(() => {
      if (this.isPreviewingSample() === sample.name) {
        this.isPreviewingSample.set(null);
      }
    }, 3000);
  }

  previewUserSample(sample: UserSample, event: Event): void {
    event.stopPropagation();

    if (this.isPreviewingSample() === sample.id) {
      this.stopSamplePreview();
      return;
    }

    this.isPreviewingSample.set(sample.id);

    // TODO: Implement actual audio preview
    console.log('Preview user sample:', sample);

    // Auto-stop after 3 seconds
    setTimeout(() => {
      if (this.isPreviewingSample() === sample.id) {
        this.isPreviewingSample.set(null);
      }
    }, 3000);
  }

  stopSamplePreview(): void {
    this.isPreviewingSample.set(null);
  }

  stopAllPreviews(): void {
    this.isPreviewingCurrent.set(false);
    this.isPreviewingSample.set(null);
  }

  // Sample assignment
  assignSample(sample: DrumSample, type: 'kit-sample', event: Event): void {
    event.stopPropagation();

    const assignment: PadAssignment = {
      padId: this.selectedPadId(),
      sampleId: sample.name,
      sampleType: type,
      label: this.formatSampleName(sample.name)
    };

    this.assignmentChanged.emit(assignment);
    this.closeDialog();
  }

  assignUserSample(sample: UserSample, event: Event): void {
    event.stopPropagation();

    const assignment: PadAssignment = {
      padId: this.selectedPadId(),
      sampleId: sample.id,
      sampleType: 'user-sample',
      label: sample.name
    };

    this.assignmentChanged.emit(assignment);
    this.closeDialog();
  }

  applyAssignment(): void {
    const sampleId = this.selectedSampleId();
    const sampleType = this.selectedSampleType();

    if (!sampleId || !sampleType) return;

    let label = '';

    if (sampleType === 'kit-sample') {
      label = this.formatSampleName(sampleId);
    } else {
      const userSample = this.userSamples().find(s => s.id === sampleId);
      label = userSample?.name || 'User Sample';
    }

    const assignment: PadAssignment = {
      padId: this.selectedPadId(),
      sampleId,
      sampleType,
      label
    };

    this.assignmentChanged.emit(assignment);
    this.closeDialog();
  }

  clearPadAssignment(): void {
    this.assignmentCleared.emit(this.selectedPadId());
    this.closeDialog();
  }

  // File upload functionality
  onFileSelect(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.processFiles(Array.from(input.files));
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(true);
  }

  onDragLeave(event: DragEvent): void {
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragOver.set(false);

    if (event.dataTransfer?.files) {
      this.processFiles(Array.from(event.dataTransfer.files));
    }
  }

  private async processFiles(files: File[]): Promise<void> {
    this.clearValidationErrors();

    for (const file of files) {
      const validation = this.validateFile(file);
      if (validation.length > 0) {
        this.addValidationErrors(validation);
        continue;
      }

      await this.uploadFile(file);
    }
  }

  private validateFile(file: File): ValidationError[] {
    const errors: ValidationError[] = [];

    // Check file format
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!extension || !this.SUPPORTED_FORMATS.includes(extension)) {
      errors.push({
        type: 'format',
        message: `Unsupported format: ${extension}`,
        details: `Supported formats: ${this.SUPPORTED_FORMATS.join(', ')}`
      });
    }

    // Check file size
    if (file.size > this.MAX_FILE_SIZE) {
      errors.push({
        type: 'file-size',
        message: `File too large: ${this.formatFileSize(file.size)}`,
        details: `Maximum size: ${this.formatFileSize(this.MAX_FILE_SIZE)}`
      });
    }

    return errors;
  }

  private async uploadFile(file: File): Promise<void> {
    const progressItem = { filename: file.name, percentage: 0 };
    this.uploadProgress.update(items => [...items, progressItem]);

    try {
      // Simulate upload progress
      for (let i = 0; i <= 100; i += 20) {
        progressItem.percentage = i;
        this.uploadProgress.update(items => [...items]);
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      // Process the file
      const arrayBuffer = await file.arrayBuffer();
      const metadata = await this.extractAudioMetadata(file, arrayBuffer);

      // Check duration
      if (metadata.duration > this.MAX_DURATION) {
        this.addValidationErrors([{
          type: 'duration',
          message: `Audio too long: ${this.formatDuration(metadata.duration)}`,
          details: `Maximum duration: ${this.MAX_DURATION}s`
        }]);
        return;
      }

      // Create user sample
      const userSample: UserSample = {
        id: crypto.randomUUID(),
        name: file.name.replace(/\.[^/.]+$/, ''),
        filename: file.name,
        data: arrayBuffer,
        format: this.getFileFormat(file.name),
        metadata,
        uploadedAt: new Date()
      };

      // Generate waveform
      userSample.waveformData = await this.generateWaveformData(arrayBuffer);

      // Add to user samples
      this.userSamples.update(samples => [...samples, userSample]);
      this.saveUserSamples();

      // Switch to user samples tab
      this.setActiveTab('user-samples');

    } catch (error) {
      this.addValidationErrors([{
        type: 'corrupted',
        message: `Failed to process ${file.name}`,
        details: error instanceof Error ? error.message : 'Unknown error'
      }]);
    } finally {
      // Remove progress item
      this.uploadProgress.update(items =>
        items.filter(item => item.filename !== file.name)
      );
    }
  }

  private async extractAudioMetadata(file: File, arrayBuffer: ArrayBuffer): Promise<UserSample['metadata']> {
    // Placeholder implementation - in a real app, you'd use Web Audio API
    return {
      duration: 2.5, // placeholder
      sampleRate: 44100,
      bitDepth: 16,
      channels: 2,
      fileSize: file.size
    };
  }

  private async generateWaveformData(arrayBuffer: ArrayBuffer): Promise<UserSample['waveformData']> {
    try {
      // Use the WaveformPreviewComponent's static method to generate waveform data
      return await WaveformPreviewComponent.generateWaveformFromFile(arrayBuffer, 200);
    } catch (error) {
      console.warn('Failed to generate waveform, using placeholder:', error);
      // Fallback to placeholder data
      const peaks = Array.from({ length: 100 }, () => Math.random() * 0.5);
      return { peaks, length: peaks.length };
    }
  }

  private getFileFormat(filename: string): 'wav' | 'aiff' | 'mp3' {
    const extension = filename.split('.').pop()?.toLowerCase();
    switch (extension) {
      case 'wav': return 'wav';
      case 'aiff':
      case 'aif': return 'aiff';
      default: return 'wav';
    }
  }

  // User sample management
  deleteUserSample(sample: UserSample, event: Event): void {
    event.stopPropagation();

    if (confirm(`Delete "${sample.name}"?`)) {
      this.userSamples.update(samples =>
        samples.filter(s => s.id !== sample.id)
      );
      this.saveUserSamples();

      // Clear selection if this sample was selected
      if (this.selectedSampleId() === sample.id) {
        this.clearSelection();
      }
    }
  }

  private loadUserSamples(): void {
    try {
      const stored = localStorage.getItem('beatforge-user-samples');
      if (stored) {
        const samples = JSON.parse(stored) as UserSample[];
        this.userSamples.set(samples);
      }
    } catch (error) {
      console.warn('Failed to load user samples from localStorage:', error);
    }
  }

  private saveUserSamples(): void {
    try {
      localStorage.setItem('beatforge-user-samples', JSON.stringify(this.userSamples()));
    } catch (error) {
      console.warn('Failed to save user samples to localStorage:', error);
    }
  }

  // Validation error management
  private addValidationErrors(errors: ValidationError[]): void {
    this.validationErrors.update(existing => [...existing, ...errors]);
  }

  private clearValidationErrors(): void {
    this.validationErrors.set([]);
  }

  // Dialog management
  closeDialog(): void {
    this.stopAllPreviews();
    this.clearSelection();
    this.clearValidationErrors();
    this.dialogClosed.emit();
  }

  onDialogKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.closeDialog();
    }
  }

  // Keyboard navigation
  onSampleKeyDown(event: KeyboardEvent, sample: DrumSample, type: 'kit-sample'): void {
    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.assignSample(sample, type, event);
        break;
      case 'p':
      case 'P':
        event.preventDefault();
        this.previewSample(sample, event);
        break;
    }
  }

  onUserSampleKeyDown(event: KeyboardEvent, sample: UserSample): void {
    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.assignUserSample(sample, event);
        break;
      case 'p':
      case 'P':
        event.preventDefault();
        this.previewUserSample(sample, event);
        break;
      case 'Delete':
      case 'Backspace':
        event.preventDefault();
        this.deleteUserSample(sample, event);
        break;
    }
  }

  // Utility functions
  convertToWaveformData(data: any): WaveformData | null {
    if (!data || !data.peaks || !Array.isArray(data.peaks)) {
      return null;
    }
    return {
      peaks: data.peaks,
      length: data.length || data.peaks.length
    };
  }

  formatSampleName(name: string): string {
    return name
      .replace(/[-_]/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase());
  }

  formatDuration(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  formatFileSize(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(1)} ${units[unitIndex]}`;
  }

  getSampleAriaLabel(sample: DrumSample): string {
    return `${this.formatSampleName(sample.name)} sample`;
  }

  getUserSampleAriaLabel(sample: UserSample): string {
    return `${sample.name}, duration ${this.formatDuration(sample.metadata.duration)}, size ${this.formatFileSize(sample.metadata.fileSize)}`;
  }

  // Track by functions for performance
  trackBySample(index: number, sample: DrumSample): string {
    return sample.name;
  }

  trackByUserSample(index: number, sample: UserSample): string {
    return sample.id;
  }
}