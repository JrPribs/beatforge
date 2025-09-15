# Sampler Feature - Development Guide

## Overview
The sampler manages the comprehensive audio sample library, providing loading, organization, editing, and playback capabilities for all audio content in BeatForge.

## Feature Responsibilities

### Core Functionality
- **Sample Loading**: Multi-format audio file loading with progress tracking
- **Library Organization**: Categorized sample management with metadata
- **Sample Editor**: Basic waveform editing and trimming capabilities
- **Format Conversion**: Automatic format detection and conversion
- **Memory Management**: Efficient caching and cleanup strategies

### UI Components
- **SampleBrowser**: Searchable/filterable sample library
- **SampleEditor**: Waveform visualization and editing tools
- **CategoryManager**: Sample organization and tagging
- **ImportDialog**: File upload and batch import interface
- **SamplePreview**: Audio preview with waveform display

## State Management

### SamplerStore Structure
```typescript
interface SamplerState {
  library: SampleLibrary;
  currentSample: AudioSample | null;
  selectedCategory: CategoryFilter;
  searchQuery: string;
  loadingStates: Record<string, LoadingState>;
  editorState: EditorState;
}

interface SampleLibrary {
  samples: Record<string, AudioSample>;
  categories: Record<string, Category>;
  playlists: Record<string, Playlist>;
  metadata: LibraryMetadata;
}

interface AudioSample {
  id: string;
  name: string;
  displayName: string;
  url: string;
  buffer?: AudioBuffer;
  category: Category;
  metadata: SampleMetadata;
  waveformData?: Float32Array;
  tags: string[];
  favorite: boolean;
  dateAdded: Date;
  lastUsed: Date;
}

interface SampleMetadata {
  duration: number;
  sampleRate: number;
  channels: number;
  fileSize: number;
  format: AudioFormat;
  bpm?: number;
  key?: string;
  loudness?: number; // LUFS
}
```

### Reactive Sample Management
```typescript
// Filtered and sorted sample list
readonly filteredSamples = computed(() => {
  const samples = Object.values(this.library().samples);
  const category = this.selectedCategory();
  const query = this.searchQuery().toLowerCase();

  return samples
    .filter(sample => this.matchesCategory(sample, category))
    .filter(sample => this.matchesSearch(sample, query))
    .sort(this.getSortComparator());
});

// Loading progress for sample imports
readonly loadingProgress = computed(() => {
  const states = this.loadingStates();
  const totalSamples = Object.keys(states).length;
  const loadedSamples = Object.values(states)
    .filter(state => state === 'loaded').length;

  return totalSamples > 0 ? loadedSamples / totalSamples : 1;
});
```

## Audio Processing

### Sample Loading Pipeline
```typescript
@Injectable({ providedIn: 'root' })
export class SampleLoaderService {
  private readonly loadQueue = new Map<string, Promise<AudioBuffer>>();
  private readonly cache = new Map<string, AudioBuffer>();
  private readonly maxCacheSize = 100 * 1024 * 1024; // 100MB

  async loadSample(sample: AudioSample): Promise<AudioBuffer> {
    // Check cache first
    if (this.cache.has(sample.id)) {
      return this.cache.get(sample.id)!;
    }

    // Check if already loading
    if (this.loadQueue.has(sample.id)) {
      return this.loadQueue.get(sample.id)!;
    }

    // Start loading
    const loadPromise = this.performSampleLoad(sample);
    this.loadQueue.set(sample.id, loadPromise);

    try {
      const buffer = await loadPromise;
      this.cacheSample(sample.id, buffer);
      return buffer;

    } catch (error) {
      this.loadQueue.delete(sample.id);
      throw new SampleLoadError(sample.url, error as Error);

    } finally {
      this.loadQueue.delete(sample.id);
    }
  }

  private async performSampleLoad(sample: AudioSample): Promise<AudioBuffer> {
    const response = await fetch(sample.url);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const audioContext = await this.audioEngine.getContext();

    // Decode with error handling
    try {
      return await audioContext.decodeAudioData(arrayBuffer);
    } catch (decodeError) {
      // Try alternative decoding strategies
      return this.tryAlternativeDecoding(arrayBuffer, audioContext);
    }
  }

  private async tryAlternativeDecoding(
    arrayBuffer: ArrayBuffer,
    context: AudioContext
  ): Promise<AudioBuffer> {
    // Try different approaches for problematic files
    const strategies = [
      () => this.decodeWithWorker(arrayBuffer, context),
      () => this.decodeWithFallback(arrayBuffer, context),
      () => this.decodeAsRAW(arrayBuffer, context)
    ];

    for (const strategy of strategies) {
      try {
        return await strategy();
      } catch (error) {
        this.logger.debug('Decoding strategy failed', error);
        continue;
      }
    }

    throw new Error('All decoding strategies failed');
  }

  private cacheSample(id: string, buffer: AudioBuffer): void {
    // Estimate buffer size
    const bufferSize = buffer.length * buffer.numberOfChannels * 4; // 32-bit float

    // Check cache size limit
    while (this.getCurrentCacheSize() + bufferSize > this.maxCacheSize) {
      this.evictOldestSample();
    }

    this.cache.set(id, buffer);
  }
}
```

### Waveform Generation
```typescript
export class WaveformGenerator {
  async generateWaveform(buffer: AudioBuffer, width: number = 1000): Promise<Float32Array> {
    const channelData = buffer.getChannelData(0); // Use first channel
    const samplesPerPixel = Math.floor(channelData.length / width);
    const waveform = new Float32Array(width);

    for (let i = 0; i < width; i++) {
      const start = i * samplesPerPixel;
      const end = Math.min(start + samplesPerPixel, channelData.length);

      let peak = 0;
      for (let j = start; j < end; j++) {
        peak = Math.max(peak, Math.abs(channelData[j]));
      }

      waveform[i] = peak;
    }

    return waveform;
  }

  async generateWaveformWithWorker(buffer: AudioBuffer, width: number): Promise<Float32Array> {
    return new Promise((resolve, reject) => {
      const worker = new Worker(new URL('./waveform.worker.ts', import.meta.url));

      worker.postMessage({
        channelData: buffer.getChannelData(0),
        width
      });

      worker.onmessage = (event) => {
        resolve(event.data.waveform);
        worker.terminate();
      };

      worker.onerror = (error) => {
        reject(error);
        worker.terminate();
      };
    });
  }
}

// waveform.worker.ts
self.onmessage = function(event) {
  const { channelData, width } = event.data;
  const samplesPerPixel = Math.floor(channelData.length / width);
  const waveform = new Float32Array(width);

  for (let i = 0; i < width; i++) {
    const start = i * samplesPerPixel;
    const end = Math.min(start + samplesPerPixel, channelData.length);

    let peak = 0;
    for (let j = start; j < end; j++) {
      peak = Math.max(peak, Math.abs(channelData[j]));
    }

    waveform[i] = peak;
  }

  self.postMessage({ waveform });
};
```

## Sample Editing

### Basic Sample Editor
```typescript
@Component({
  selector: 'bf-sample-editor',
  template: `
    <div class="sample-editor">
      <div class="editor-controls">
        <bf-playback-controls
          [isPlaying]="isPlaying()"
          [currentTime]="currentTime()"
          [duration]="duration()"
          (play)="play()"
          (pause)="pause()"
          (seek)="seek($event)"
        />

        <bf-selection-controls
          [selection]="selection()"
          [duration]="duration()"
          (selectionChange)="onSelectionChange($event)"
          (trimToSelection)="trimToSelection()"
          (crop)="cropToSelection()"
        />
      </div>

      <div class="waveform-container" #waveformContainer>
        <canvas
          #waveformCanvas
          class="waveform-canvas"
          (mousedown)="onWaveformMouseDown($event)"
          (mousemove)="onWaveformMouseMove($event)"
          (mouseup)="onWaveformMouseUp($event)"
        ></canvas>

        <div class="playhead" [style.left.%]="playheadPosition()"></div>

        @if (selection(); as sel) {
          <div
            class="selection-overlay"
            [style.left.%]="sel.start / duration() * 100"
            [style.width.%]="(sel.end - sel.start) / duration() * 100"
          ></div>
        }
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SampleEditorComponent implements OnInit, OnDestroy {
  @ViewChild('waveformCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  readonly sample = input.required<AudioSample>();

  private readonly _isPlaying = signal(false);
  private readonly _currentTime = signal(0);
  private readonly _selection = signal<TimeRange | null>(null);

  readonly isPlaying = this._isPlaying.asReadonly();
  readonly currentTime = this._currentTime.asReadonly();
  readonly selection = this._selection.asReadonly();

  readonly duration = computed(() => this.sample().metadata.duration);
  readonly playheadPosition = computed(() =>
    this.currentTime() / this.duration() * 100
  );

  private animationId?: number;
  private audioSource?: AudioBufferSourceNode;
  private startTime = 0;

  async ngOnInit(): Promise<void> {
    await this.loadAndRenderWaveform();
  }

  private async loadAndRenderWaveform(): Promise<void> {
    const sample = this.sample();

    if (!sample.buffer) {
      sample.buffer = await this.sampleLoader.loadSample(sample);
    }

    if (!sample.waveformData) {
      sample.waveformData = await this.waveformGenerator.generateWaveform(
        sample.buffer,
        this.canvasRef.nativeElement.width
      );
    }

    this.renderWaveform();
  }

  private renderWaveform(): void {
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d')!;
    const waveform = this.sample().waveformData!;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw waveform
    ctx.strokeStyle = '#00d4ff';
    ctx.lineWidth = 1;
    ctx.beginPath();

    const centerY = canvas.height / 2;
    const scaleY = centerY * 0.8;

    for (let i = 0; i < waveform.length; i++) {
      const x = (i / waveform.length) * canvas.width;
      const y = centerY - (waveform[i] * scaleY);

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }

    ctx.stroke();

    // Draw selection if present
    const selection = this.selection();
    if (selection) {
      ctx.fillStyle = 'rgba(255, 107, 53, 0.3)';
      const startX = (selection.start / this.duration()) * canvas.width;
      const width = ((selection.end - selection.start) / this.duration()) * canvas.width;
      ctx.fillRect(startX, 0, width, canvas.height);
    }
  }

  async play(): Promise<void> {
    if (this._isPlaying()) {
      this.pause();
      return;
    }

    const context = await this.audioEngine.getContext();
    const buffer = this.sample().buffer!;

    this.audioSource = context.createBufferSource();
    this.audioSource.buffer = buffer;
    this.audioSource.connect(context.destination);

    const selection = this.selection();
    const startTime = selection?.start ?? 0;
    const duration = selection ? (selection.end - selection.start) : undefined;

    this.audioSource.start(context.currentTime, startTime, duration);
    this.audioSource.onended = () => this.onPlaybackEnded();

    this._isPlaying.set(true);
    this.startTime = context.currentTime - startTime;
    this.updatePlayhead();
  }

  pause(): void {
    if (this.audioSource) {
      this.audioSource.stop();
      this.audioSource = undefined;
    }

    this._isPlaying.set(false);

    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = undefined;
    }
  }

  private updatePlayhead(): void {
    if (!this._isPlaying()) return;

    const context = this.audioEngine.context();
    if (context) {
      const elapsed = context.currentTime - this.startTime;
      this._currentTime.set(Math.min(elapsed, this.duration()));
    }

    this.animationId = requestAnimationFrame(() => this.updatePlayhead());
  }

  onWaveformMouseDown(event: MouseEvent): void {
    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const time = (x / canvas.width) * this.duration();

    if (event.shiftKey && this.selection()) {
      // Extend selection
      const selection = this.selection()!;
      this._selection.set({
        start: Math.min(selection.start, time),
        end: Math.max(selection.end, time)
      });
    } else {
      // Start new selection
      this._selection.set({ start: time, end: time });
    }

    this.renderWaveform();
  }

  trimToSelection(): void {
    const selection = this.selection();
    if (!selection || !this.sample().buffer) return;

    // Create trimmed buffer
    const originalBuffer = this.sample().buffer!;
    const context = this.audioEngine.context()!;

    const startSample = Math.floor(selection.start * originalBuffer.sampleRate);
    const endSample = Math.floor(selection.end * originalBuffer.sampleRate);
    const trimmedLength = endSample - startSample;

    const trimmedBuffer = context.createBuffer(
      originalBuffer.numberOfChannels,
      trimmedLength,
      originalBuffer.sampleRate
    );

    for (let channel = 0; channel < originalBuffer.numberOfChannels; channel++) {
      const originalData = originalBuffer.getChannelData(channel);
      const trimmedData = trimmedBuffer.getChannelData(channel);

      for (let i = 0; i < trimmedLength; i++) {
        trimmedData[i] = originalData[startSample + i];
      }
    }

    // Update sample
    const sample = this.sample();
    sample.buffer = trimmedBuffer;
    sample.metadata.duration = trimmedLength / originalBuffer.sampleRate;

    // Clear selection and regenerate waveform
    this._selection.set(null);
    this.loadAndRenderWaveform();
  }
}
```

## Component Architecture

### SampleBrowserComponent
```typescript
@Component({
  selector: 'bf-sample-browser',
  template: `
    <div class="sample-browser">
      <div class="browser-header">
        <bf-search-input
          [value]="searchQuery()"
          (valueChange)="onSearchChange($event)"
          placeholder="Search samples..."
        />

        <bf-category-filter
          [categories]="categories()"
          [selected]="selectedCategory()"
          (selectionChange)="onCategoryChange($event)"
        />
      </div>

      <div class="sample-list">
        @for (sample of filteredSamples(); track sample.id) {
          <bf-sample-card
            [sample]="sample"
            [selected]="sample.id === selectedSampleId()"
            [loading]="loadingStates()[sample.id] === 'loading'"
            (click)="onSampleSelect(sample)"
            (preview)="onSamplePreview(sample)"
            (favorite)="onToggleFavorite(sample)"
          />
        }

        @if (filteredSamples().length === 0) {
          <div class="empty-state">
            <p>No samples found matching your criteria.</p>
            <button (click)="onImportSamples()">Import Samples</button>
          </div>
        }
      </div>

      <div class="browser-footer">
        <bf-pagination
          [currentPage]="currentPage()"
          [totalPages]="totalPages()"
          [pageSize]="pageSize()"
          (pageChange)="onPageChange($event)"
        />
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SampleBrowserComponent {
  private readonly samplerStore = inject(SamplerStore);

  readonly searchQuery = this.samplerStore.searchQuery;
  readonly selectedCategory = this.samplerStore.selectedCategory;
  readonly filteredSamples = this.samplerStore.filteredSamples;
  readonly loadingStates = this.samplerStore.loadingStates;
  readonly categories = this.samplerStore.categories;

  readonly selectedSampleId = signal<string | null>(null);
  readonly currentPage = signal(1);
  readonly pageSize = signal(50);

  readonly totalPages = computed(() =>
    Math.ceil(this.filteredSamples().length / this.pageSize())
  );

  onSampleSelect(sample: AudioSample): void {
    this.selectedSampleId.set(sample.id);
    this.samplerStore.setCurrentSample(sample);
  }

  onSamplePreview(sample: AudioSample): void {
    // Quick preview without full loading
    this.samplerStore.previewSample(sample);
  }

  onToggleFavorite(sample: AudioSample): void {
    this.samplerStore.toggleFavorite(sample.id);
  }

  onSearchChange(query: string): void {
    this.samplerStore.setSearchQuery(query);
    this.currentPage.set(1); // Reset to first page
  }

  onCategoryChange(category: CategoryFilter): void {
    this.samplerStore.setSelectedCategory(category);
    this.currentPage.set(1); // Reset to first page
  }
}
```

## Performance Optimization

### Lazy Loading & Virtualization
```typescript
// Virtual scrolling for large sample libraries
@Component({
  selector: 'bf-virtual-sample-list',
  template: `
    <cdk-virtual-scroll-viewport
      itemSize="80"
      class="sample-viewport"
      (scrolledIndexChange)="onScrolledIndexChange($event)"
    >
      <div
        *cdkVirtualFor="let sample of filteredSamples(); trackBy: trackBySampleId"
        class="sample-item"
      >
        <bf-sample-card [sample]="sample" />
      </div>
    </cdk-virtual-scroll-viewport>
  `
})
export class VirtualSampleListComponent {
  trackBySampleId(index: number, sample: AudioSample): string {
    return sample.id;
  }
}
```

### Background Sample Processing
```typescript
// Use Web Workers for heavy sample operations
export class SampleProcessingService {
  private worker?: Worker;

  constructor() {
    this.worker = new Worker(new URL('./sample-processing.worker.ts', import.meta.url));
  }

  async analyzeSample(buffer: AudioBuffer): Promise<SampleAnalysis> {
    return new Promise((resolve, reject) => {
      if (!this.worker) {
        reject(new Error('Worker not available'));
        return;
      }

      const messageId = Math.random().toString();

      const handler = (event: MessageEvent) => {
        if (event.data.messageId === messageId) {
          this.worker?.removeEventListener('message', handler);
          resolve(event.data.analysis);
        }
      };

      this.worker.addEventListener('message', handler);
      this.worker.postMessage({
        messageId,
        type: 'ANALYZE_SAMPLE',
        buffer: this.transferableBuffer(buffer)
      });
    });
  }

  private transferableBuffer(buffer: AudioBuffer): Float32Array[] {
    const channels: Float32Array[] = [];
    for (let i = 0; i < buffer.numberOfChannels; i++) {
      channels.push(buffer.getChannelData(i));
    }
    return channels;
  }
}
```

## Testing Strategy

### Sample Loading Tests
```typescript
describe('SampleLoaderService', () => {
  it('should load sample successfully', async () => {
    const mockSample = createMockSample();
    spyOn(window, 'fetch').and.returnValue(
      Promise.resolve(new Response(new ArrayBuffer(1024)))
    );

    const buffer = await service.loadSample(mockSample);

    expect(buffer).toBeInstanceOf(AudioBuffer);
    expect(window.fetch).toHaveBeenCalledWith(mockSample.url);
  });

  it('should handle loading failures gracefully', async () => {
    const mockSample = createMockSample();
    spyOn(window, 'fetch').and.throwError('Network error');

    await expectAsync(service.loadSample(mockSample))
      .toBeRejectedWithError(SampleLoadError);
  });
});
```

## Sample Import & Export
```typescript
// File import with drag & drop support
@Component({
  selector: 'bf-sample-import',
  template: `
    <div
      class="drop-zone"
      [class.dragover]="isDragover()"
      (dragover)="onDragOver($event)"
      (dragleave)="onDragLeave($event)"
      (drop)="onDrop($event)"
    >
      <input
        #fileInput
        type="file"
        multiple
        accept="audio/*"
        (change)="onFilesSelected($event)"
        style="display: none;"
      />

      <button (click)="fileInput.click()">
        Choose Audio Files
      </button>

      <p>Or drag and drop audio files here</p>
    </div>

    @if (importProgress(); as progress) {
      <div class="import-progress">
        <bf-progress-bar [value]="progress.completed / progress.total" />
        <p>Importing {{ progress.completed }} of {{ progress.total }} files...</p>
      </div>
    }
  `
})
export class SampleImportComponent {
  readonly isDragover = signal(false);
  readonly importProgress = signal<ImportProgress | null>(null);

  async onFilesSelected(event: Event): Promise<void> {
    const files = Array.from((event.target as HTMLInputElement).files || []);
    await this.importFiles(files);
  }

  async onDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    this.isDragover.set(false);

    const files = Array.from(event.dataTransfer?.files || [])
      .filter(file => file.type.startsWith('audio/'));

    if (files.length > 0) {
      await this.importFiles(files);
    }
  }

  private async importFiles(files: File[]): Promise<void> {
    this.importProgress.set({ completed: 0, total: files.length });

    const importPromises = files.map(async (file, index) => {
      try {
        await this.samplerStore.importSample(file);
        this.importProgress.update(progress =>
          progress ? { ...progress, completed: progress.completed + 1 } : null
        );
      } catch (error) {
        this.logger.error('Failed to import sample', { file: file.name, error });
      }
    });

    await Promise.all(importPromises);
    this.importProgress.set(null);
  }
}
```