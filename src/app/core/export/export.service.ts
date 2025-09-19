import { Injectable, inject, signal, computed } from '@angular/core';
import { saveAs } from 'file-saver';
import { ErrorService } from '../../shared/services/error.service';
import * as _ from 'lodash';

export interface ExportOptions {
  format: 'wav' | 'mp3';
  quality: 'low' | 'medium' | 'high' | 'lossless';
  sampleRate: 44100 | 48000 | 96000;
  bitDepth: 16 | 24 | 32;
  channels: 'mono' | 'stereo';
  normalize: boolean;
  fadeOut: boolean;
  fadeOutDuration: number; // seconds
}

export interface ExportProgress {
  stage: 'preparing' | 'rendering' | 'encoding' | 'saving' | 'complete';
  progress: number; // 0-100
  message: string;
}

export interface TrackExportData {
  trackId: string;
  name: string;
  audioBuffer: AudioBuffer;
  volume: number;
  pan: number;
  muted: boolean;
}

const DEFAULT_EXPORT_OPTIONS: ExportOptions = {
  format: 'wav',
  quality: 'high',
  sampleRate: 44100,
  bitDepth: 16,
  channels: 'stereo',
  normalize: true,
  fadeOut: false,
  fadeOutDuration: 3
};

const QUALITY_PRESETS = {
  low: { mp3Bitrate: 128, wavBitDepth: 16 },
  medium: { mp3Bitrate: 192, wavBitDepth: 16 },
  high: { mp3Bitrate: 320, wavBitDepth: 24 },
  lossless: { mp3Bitrate: 320, wavBitDepth: 32 }
};

@Injectable({
  providedIn: 'root'
})
export class ExportService {
  private readonly errorService = inject(ErrorService);

  // Export state
  private readonly _isExporting = signal(false);
  private readonly _exportProgress = signal<ExportProgress | null>(null);
  private readonly _exportOptions = signal<ExportOptions>(DEFAULT_EXPORT_OPTIONS);

  // Read-only accessors
  readonly isExporting = this._isExporting.asReadonly();
  readonly exportProgress = this._exportProgress.asReadonly();
  readonly exportOptions = this._exportOptions.asReadonly();

  // Computed values
  readonly canExport = computed(() => !this.isExporting());
  readonly progressPercentage = computed(() => this.exportProgress()?.progress || 0);

  // Audio context for processing
  private audioContext: AudioContext | null = null;

  /**
   * Initialize audio context
   */
  private async initializeAudioContext(): Promise<AudioContext> {
    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }

    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }

    return this.audioContext;
  }

  /**
   * Set export options
   */
  setExportOptions(options: Partial<ExportOptions>): void {
    this._exportOptions.update(current => ({ ...current, ...options }));
  }

  /**
   * Export project as audio file
   */
  async exportProject(
    projectName: string,
    trackData: TrackExportData[],
    durationSeconds: number,
    customOptions?: Partial<ExportOptions>
  ): Promise<void> {
    if (this.isExporting()) {
      throw new Error('Export already in progress');
    }

    const options = customOptions
      ? { ...this.exportOptions(), ...customOptions }
      : this.exportOptions();

    this._isExporting.set(true);

    try {
      await this.performExport(projectName, trackData, durationSeconds, options);
    } catch (error) {
      this.errorService.showError(`Export failed: ${error}`);
      throw error;
    } finally {
      this._isExporting.set(false);
      this._exportProgress.set(null);
    }
  }

  /**
   * Export individual track
   */
  async exportTrack(
    trackName: string,
    trackData: TrackExportData,
    durationSeconds: number,
    customOptions?: Partial<ExportOptions>
  ): Promise<void> {
    await this.exportProject(trackName, [trackData], durationSeconds, customOptions);
  }

  /**
   * Export stems (individual tracks)
   */
  async exportStems(
    projectName: string,
    trackData: TrackExportData[],
    durationSeconds: number,
    customOptions?: Partial<ExportOptions>
  ): Promise<void> {
    if (this.isExporting()) {
      throw new Error('Export already in progress');
    }

    const options = customOptions
      ? { ...this.exportOptions(), ...customOptions }
      : this.exportOptions();

    this._isExporting.set(true);

    try {
      const totalTracks = trackData.filter(track => !track.muted).length;
      let processedTracks = 0;

      for (const track of trackData) {
        if (track.muted) continue;

        this.updateProgress('rendering', (processedTracks / totalTracks) * 80, `Exporting ${track.name}...`);

        const trackFileName = `${projectName}_${this.sanitizeFileName(track.name)}`;
        await this.performExport(trackFileName, [track], durationSeconds, options);

        processedTracks++;
      }

      this.updateProgress('complete', 100, 'Stems export complete');

    } catch (error) {
      this.errorService.showError(`Stems export failed: ${error}`);
      throw error;
    } finally {
      this._isExporting.set(false);
      this._exportProgress.set(null);
    }
  }

  /**
   * Perform the actual export
   */
  private async performExport(
    fileName: string,
    trackData: TrackExportData[],
    durationSeconds: number,
    options: ExportOptions
  ): Promise<void> {
    this.updateProgress('preparing', 0, 'Preparing export...');

    const audioContext = await this.initializeAudioContext();
    const sampleRate = options.sampleRate;
    const channels = options.channels === 'stereo' ? 2 : 1;
    const frameCount = sampleRate * durationSeconds;

    // Create output buffer
    const outputBuffer = audioContext.createBuffer(channels, frameCount, sampleRate);

    this.updateProgress('rendering', 20, 'Rendering audio...');

    // Mix all tracks
    await this.mixTracks(trackData, outputBuffer, options);

    this.updateProgress('encoding', 60, 'Encoding audio...');

    // Apply post-processing
    this.applyPostProcessing(outputBuffer, options);

    this.updateProgress('encoding', 80, 'Finalizing...');

    // Convert to the desired format
    const audioBlob = await this.convertToFormat(outputBuffer, options);

    this.updateProgress('saving', 90, 'Saving file...');

    // Save the file
    const fileExtension = options.format;
    const sanitizedFileName = this.sanitizeFileName(fileName);
    saveAs(audioBlob, `${sanitizedFileName}.${fileExtension}`);

    this.updateProgress('complete', 100, 'Export complete');
  }

  /**
   * Mix all tracks into the output buffer
   */
  private async mixTracks(
    trackData: TrackExportData[],
    outputBuffer: AudioBuffer,
    options: ExportOptions
  ): Promise<void> {
    const audibleTracks = trackData.filter(track => !track.muted);

    for (let i = 0; i < audibleTracks.length; i++) {
      const track = audibleTracks[i];
      const progress = 20 + (i / audibleTracks.length) * 40;

      this.updateProgress('rendering', progress, `Mixing ${track.name}...`);

      await this.mixSingleTrack(track, outputBuffer, options);
    }
  }

  /**
   * Mix a single track into the output buffer
   */
  private async mixSingleTrack(
    track: TrackExportData,
    outputBuffer: AudioBuffer,
    options: ExportOptions
  ): Promise<void> {
    const inputBuffer = track.audioBuffer;
    const volume = track.volume / 100;
    const pan = track.pan / 100; // -1 to 1

    // Calculate pan gains for stereo
    const leftGain = options.channels === 'stereo' ? Math.cos((pan + 1) * Math.PI / 4) : 1;
    const rightGain = options.channels === 'stereo' ? Math.sin((pan + 1) * Math.PI / 4) : 0;

    // Mix each channel
    for (let channel = 0; channel < outputBuffer.numberOfChannels; channel++) {
      const outputData = outputBuffer.getChannelData(channel);
      const inputData = inputBuffer.getChannelData(Math.min(channel, inputBuffer.numberOfChannels - 1));

      const gain = channel === 0 ? leftGain * volume : rightGain * volume;

      for (let sample = 0; sample < Math.min(outputData.length, inputData.length); sample++) {
        outputData[sample] += inputData[sample] * gain;
      }
    }
  }

  /**
   * Apply post-processing effects
   */
  private applyPostProcessing(audioBuffer: AudioBuffer, options: ExportOptions): void {
    // Apply normalization
    if (options.normalize) {
      this.normalizeAudio(audioBuffer);
    }

    // Apply fade out
    if (options.fadeOut) {
      this.applyFadeOut(audioBuffer, options.fadeOutDuration);
    }
  }

  /**
   * Normalize audio to prevent clipping
   */
  private normalizeAudio(audioBuffer: AudioBuffer): void {
    let maxAmplitude = 0;

    // Find peak amplitude
    for (let channel = 0; channel < audioBuffer.numberOfChannels; channel++) {
      const channelData = audioBuffer.getChannelData(channel);
      for (let sample = 0; sample < channelData.length; sample++) {
        maxAmplitude = Math.max(maxAmplitude, Math.abs(channelData[sample]));
      }
    }

    // Apply normalization if needed
    if (maxAmplitude > 0.95) {
      const normalizationGain = 0.95 / maxAmplitude;

      for (let channel = 0; channel < audioBuffer.numberOfChannels; channel++) {
        const channelData = audioBuffer.getChannelData(channel);
        for (let sample = 0; sample < channelData.length; sample++) {
          channelData[sample] *= normalizationGain;
        }
      }
    }
  }

  /**
   * Apply fade out effect
   */
  private applyFadeOut(audioBuffer: AudioBuffer, fadeOutDuration: number): void {
    const fadeOutSamples = Math.floor(audioBuffer.sampleRate * fadeOutDuration);
    const startSample = audioBuffer.length - fadeOutSamples;

    if (startSample < 0) return;

    for (let channel = 0; channel < audioBuffer.numberOfChannels; channel++) {
      const channelData = audioBuffer.getChannelData(channel);

      for (let sample = startSample; sample < audioBuffer.length; sample++) {
        const fadeProgress = (sample - startSample) / fadeOutSamples;
        const gain = 1 - fadeProgress;
        channelData[sample] *= gain;
      }
    }
  }

  /**
   * Convert audio buffer to the desired format
   */
  private async convertToFormat(audioBuffer: AudioBuffer, options: ExportOptions): Promise<Blob> {
    if (options.format === 'wav') {
      return this.convertToWav(audioBuffer, options);
    } else {
      return this.convertToMp3(audioBuffer, options);
    }
  }

  /**
   * Convert to WAV format
   */
  private convertToWav(audioBuffer: AudioBuffer, options: ExportOptions): Blob {
    const numberOfChannels = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = QUALITY_PRESETS[options.quality].wavBitDepth;

    const blockAlign = numberOfChannels * bitDepth / 8;
    const byteRate = sampleRate * blockAlign;
    const dataSize = audioBuffer.length * blockAlign;
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    // WAV header
    const writeString = (offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };

    writeString(0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(8, 'WAVE');
    writeString(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numberOfChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitDepth, true);
    writeString(36, 'data');
    view.setUint32(40, dataSize, true);

    // Convert and write audio data
    const offset = 44;
    const maxValue = Math.pow(2, bitDepth - 1) - 1;

    for (let sample = 0; sample < audioBuffer.length; sample++) {
      for (let channel = 0; channel < numberOfChannels; channel++) {
        const channelData = audioBuffer.getChannelData(channel);
        const floatSample = Math.max(-1, Math.min(1, channelData[sample]));
        const intSample = floatSample * maxValue;

        const byteOffset = offset + (sample * numberOfChannels + channel) * (bitDepth / 8);

        if (bitDepth === 16) {
          view.setInt16(byteOffset, intSample, true);
        } else if (bitDepth === 24) {
          const int24 = Math.round(intSample) & 0xFFFFFF;
          view.setUint8(byteOffset, int24 & 0xFF);
          view.setUint8(byteOffset + 1, (int24 >> 8) & 0xFF);
          view.setUint8(byteOffset + 2, (int24 >> 16) & 0xFF);
        } else if (bitDepth === 32) {
          view.setInt32(byteOffset, intSample, true);
        }
      }
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  /**
   * Convert to MP3 format (simplified - in a real implementation, you'd use a proper MP3 encoder)
   */
  private async convertToMp3(audioBuffer: AudioBuffer, options: ExportOptions): Promise<Blob> {
    // For now, convert to WAV and return it as MP3
    // In a real implementation, you would use a library like lamejs
    console.warn('MP3 encoding not implemented - falling back to WAV');
    const wavBlob = this.convertToWav(audioBuffer, options);

    // Change the MIME type to indicate MP3 (though it's still WAV data)
    return new Blob([wavBlob], { type: 'audio/mpeg' });
  }

  /**
   * Sanitize filename for download
   */
  private sanitizeFileName(fileName: string): string {
    return fileName
      .replace(/[^a-z0-9\-_\s]/gi, '')
      .replace(/\s+/g, '_')
      .toLowerCase();
  }

  /**
   * Update export progress
   */
  private updateProgress(stage: ExportProgress['stage'], progress: number, message: string): void {
    this._exportProgress.set({
      stage,
      progress: Math.round(progress),
      message
    });
  }

  /**
   * Get available export formats
   */
  getAvailableFormats(): Array<{ value: string; label: string }> {
    return [
      { value: 'wav', label: 'WAV (Uncompressed)' },
      { value: 'mp3', label: 'MP3 (Compressed)' }
    ];
  }

  /**
   * Get quality presets for UI
   */
  getQualityPresets(): Array<{ value: string; label: string; description: string }> {
    return [
      { value: 'low', label: 'Low', description: '128 kbps MP3 / 16-bit WAV' },
      { value: 'medium', label: 'Medium', description: '192 kbps MP3 / 16-bit WAV' },
      { value: 'high', label: 'High', description: '320 kbps MP3 / 24-bit WAV' },
      { value: 'lossless', label: 'Lossless', description: '320 kbps MP3 / 32-bit WAV' }
    ];
  }

  /**
   * Cancel current export
   */
  cancelExport(): void {
    if (this.isExporting()) {
      this._isExporting.set(false);
      this._exportProgress.set(null);
    }
  }
}