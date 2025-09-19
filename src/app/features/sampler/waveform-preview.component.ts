import {
  Component,
  ChangeDetectionStrategy,
  computed,
  input,
  output,
  signal,
  ViewChild,
  ElementRef,
  OnInit,
  OnDestroy,
  AfterViewInit
} from '@angular/core';
import { CommonModule } from '@angular/common';

export interface WaveformData {
  peaks: number[];
  length: number;
}

export interface WaveformDisplayOptions {
  waveColor: string;
  backgroundColor: string;
  progressColor: string;
  height: number;
  barWidth: number;
  barGap: number;
  showProgress: boolean;
}

@Component({
  selector: 'app-waveform-preview',
  template: `
    <div class="waveform-container"
         [style.height.px]="options().height"
         (click)="onWaveformClick($event)"
         (keydown)="onKeyDown($event)"
         tabindex="0"
         role="slider"
         [attr.aria-label]="ariaLabel()"
         [attr.aria-valuemin]="0"
         [attr.aria-valuemax]="100"
         [attr.aria-valuenow]="Math.round(playbackProgress() * 100)">

      <canvas
        #waveformCanvas
        class="waveform-canvas"
        [width]="canvasWidth()"
        [height]="options().height"
        [attr.aria-hidden]="true">
      </canvas>

      <!-- Progress indicator -->
      <div *ngIf="options().showProgress && isPlaying()"
           class="progress-indicator"
           [style.left.%]="playbackProgress() * 100"
           [style.height.px]="options().height">
      </div>

      <!-- Loading overlay -->
      <div *ngIf="isLoading()" class="loading-overlay">
        <div class="loading-spinner"></div>
        <span>Analyzing audio...</span>
      </div>

      <!-- Empty state -->
      <div *ngIf="!waveformData() && !isLoading()" class="empty-state">
        <span>No waveform data</span>
      </div>
    </div>
  `,
  styles: [`
    .waveform-container {
      position: relative;
      width: 100%;
      background: var(--background-tertiary);
      border-radius: 4px;
      overflow: hidden;
      cursor: pointer;
      border: 1px solid var(--border-primary);
      transition: border-color 0.2s ease;
    }

    .waveform-container:hover {
      border-color: var(--accent-primary);
    }

    .waveform-container:focus {
      outline: 2px solid var(--accent-primary);
      outline-offset: 2px;
    }

    .waveform-canvas {
      display: block;
      width: 100%;
      height: 100%;
    }

    .progress-indicator {
      position: absolute;
      top: 0;
      width: 2px;
      background: var(--accent-primary);
      z-index: 2;
      transition: left 0.1s ease;
    }

    .progress-indicator::before {
      content: '';
      position: absolute;
      top: -4px;
      left: -4px;
      width: 10px;
      height: 10px;
      background: var(--accent-primary);
      border-radius: 50%;
      border: 2px solid var(--background-primary);
    }

    .loading-overlay {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: var(--text-primary);
      font-size: 0.9rem;
      gap: 0.5rem;
    }

    .loading-spinner {
      width: 1.5rem;
      height: 1.5rem;
      border: 2px solid var(--border-primary);
      border-top: 2px solid var(--accent-primary);
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .empty-state {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-secondary);
      font-size: 0.9rem;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule]
})
export class WaveformPreviewComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('waveformCanvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  // Input properties
  readonly waveformData = input<WaveformData | null>(null);
  readonly options = input<WaveformDisplayOptions>({
    waveColor: '#4A90E2',
    backgroundColor: '#2A2A2A',
    progressColor: '#FFD700',
    height: 60,
    barWidth: 2,
    barGap: 1,
    showProgress: true
  });
  readonly isPlaying = input<boolean>(false);
  readonly playbackProgress = input<number>(0); // 0 to 1
  readonly ariaLabel = input<string>('Audio waveform');

  // Output events
  readonly seekRequested = output<number>(); // Emits position from 0 to 1
  readonly playRequested = output<void>();
  readonly pauseRequested = output<void>();

  // Internal state
  readonly isLoading = signal<boolean>(false);
  readonly canvasWidth = signal<number>(300);

  // Animation frame for updates
  private animationFrame?: number;
  private resizeObserver?: ResizeObserver;

  // Computed properties
  readonly normalizedPeaks = computed(() => {
    const data = this.waveformData();
    if (!data || data.peaks.length === 0) return [];

    // Normalize peaks to [-1, 1] range
    const maxPeak = Math.max(...data.peaks.map(Math.abs));
    if (maxPeak === 0) return data.peaks;

    return data.peaks.map(peak => peak / maxPeak);
  });

  readonly barsCount = computed(() => {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return 0;

    const opts = this.options();
    const availableWidth = canvas.width - opts.barGap;
    return Math.floor(availableWidth / (opts.barWidth + opts.barGap));
  });

  ngOnInit() {
    // Start loading if waveform data is being processed
    if (this.waveformData() === null) {
      this.isLoading.set(true);
    }
  }

  ngAfterViewInit() {
    this.setupCanvas();
    this.setupResizeObserver();
    this.drawWaveform();
  }

  ngOnDestroy() {
    if (this.animationFrame) {
      cancelAnimationFrame(this.animationFrame);
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
  }

  private setupCanvas(): void {
    const canvas = this.canvasRef.nativeElement;
    const container = canvas.parentElement;
    if (!container) return;

    // Set canvas size based on container
    const rect = container.getBoundingClientRect();
    this.canvasWidth.set(rect.width);

    // Set up high DPI rendering
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = this.options().height * dpr;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
    }
  }

  private setupResizeObserver(): void {
    const canvas = this.canvasRef.nativeElement;
    const container = canvas.parentElement;
    if (!container) return;

    this.resizeObserver = new ResizeObserver(() => {
      this.setupCanvas();
      this.drawWaveform();
    });

    this.resizeObserver.observe(container);
  }

  private drawWaveform(): void {
    const canvas = this.canvasRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const opts = this.options();
    const peaks = this.normalizedPeaks();
    const width = this.canvasWidth();
    const height = opts.height;

    // Clear canvas
    ctx.fillStyle = opts.backgroundColor;
    ctx.fillRect(0, 0, width, height);

    if (peaks.length === 0) {
      this.isLoading.set(false);
      return;
    }

    // Calculate bars
    const barsCount = this.barsCount();
    const samplesPerBar = Math.max(1, Math.floor(peaks.length / barsCount));

    // Draw waveform bars
    for (let i = 0; i < barsCount; i++) {
      const startSample = i * samplesPerBar;
      const endSample = Math.min(startSample + samplesPerBar, peaks.length);

      // Calculate bar height (RMS of samples in this bar)
      let sum = 0;
      for (let j = startSample; j < endSample; j++) {
        sum += peaks[j] * peaks[j];
      }
      const rms = Math.sqrt(sum / (endSample - startSample));
      const barHeight = Math.max(1, rms * height * 0.8);

      // Bar position
      const x = i * (opts.barWidth + opts.barGap) + opts.barGap;
      const y = (height - barHeight) / 2;

      // Choose color based on playback progress
      const progress = this.playbackProgress();
      const barProgress = i / barsCount;
      const isPlayed = this.isPlaying() && opts.showProgress && barProgress <= progress;

      ctx.fillStyle = isPlayed ? opts.progressColor : opts.waveColor;
      ctx.fillRect(x, y, opts.barWidth, barHeight);
    }

    this.isLoading.set(false);
  }

  // Event handlers
  onWaveformClick(event: MouseEvent): void {
    if (!this.waveformData()) return;

    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const progress = Math.max(0, Math.min(1, x / rect.width));

    this.seekRequested.emit(progress);
  }

  onKeyDown(event: KeyboardEvent): void {
    switch (event.key) {
      case ' ':
      case 'Enter':
        event.preventDefault();
        if (this.isPlaying()) {
          this.pauseRequested.emit();
        } else {
          this.playRequested.emit();
        }
        break;
      case 'ArrowLeft':
        event.preventDefault();
        this.seekRequested.emit(Math.max(0, this.playbackProgress() - 0.1));
        break;
      case 'ArrowRight':
        event.preventDefault();
        this.seekRequested.emit(Math.min(1, this.playbackProgress() + 0.1));
        break;
      case 'Home':
        event.preventDefault();
        this.seekRequested.emit(0);
        break;
      case 'End':
        event.preventDefault();
        this.seekRequested.emit(1);
        break;
    }
  }

  // Update waveform when data changes
  protected readonly Math = Math;

  // Effect to redraw when inputs change
  ngOnChanges() {
    if (this.canvasRef?.nativeElement) {
      this.drawWaveform();
    }
  }

  /**
   * Generate waveform data from audio buffer
   */
  static async generateWaveformData(
    audioBuffer: AudioBuffer,
    targetLength: number = 1000
  ): Promise<WaveformData> {
    const rawData = audioBuffer.getChannelData(0); // Use first channel
    const blockSize = Math.floor(rawData.length / targetLength);
    const peaks: number[] = [];

    for (let i = 0; i < targetLength; i++) {
      const start = i * blockSize;
      const end = Math.min(start + blockSize, rawData.length);

      let sum = 0;
      for (let j = start; j < end; j++) {
        sum += rawData[j] * rawData[j];
      }

      peaks.push(Math.sqrt(sum / (end - start)));
    }

    return {
      peaks,
      length: peaks.length
    };
  }

  /**
   * Generate waveform data from array buffer (file data)
   */
  static async generateWaveformFromFile(
    arrayBuffer: ArrayBuffer,
    targetLength: number = 1000
  ): Promise<WaveformData> {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer.slice(0));

      const waveformData = await WaveformPreviewComponent.generateWaveformData(
        audioBuffer,
        targetLength
      );

      audioContext.close();
      return waveformData;
    } catch (error) {
      console.warn('Failed to generate waveform:', error);

      // Return placeholder waveform data
      const peaks = Array.from({ length: targetLength }, () => Math.random() * 0.5);
      return { peaks, length: peaks.length };
    }
  }
}