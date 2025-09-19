import { Injectable, signal } from '@angular/core';
import { AudioError, AudioCapabilities, AudioDevice, AudioFormat } from './types';

/**
 * Audio error recovery strategies
 */
export interface ErrorRecoveryStrategy {
  /** Strategy name */
  name: string;
  /** Recovery action */
  action: () => Promise<void>;
  /** Success message */
  successMessage: string;
  /** Failure message */
  failureMessage: string;
}

/**
 * Service for handling audio-related errors, permissions, and capability detection.
 * Provides comprehensive error recovery and user guidance for audio issues.
 *
 * Features:
 * - Audio permission management
 * - Browser capability detection
 * - Error recovery strategies
 * - User-friendly error messages
 * - Audio device enumeration
 */
@Injectable({
  providedIn: 'root'
})
export class AudioErrorHandlerService {
  // Signals for reactive state
  private readonly _hasAudioPermission = signal<boolean | null>(null);
  private readonly _audioCapabilities = signal<AudioCapabilities | null>(null);
  private readonly _lastError = signal<AudioError | null>(null);
  private readonly _availableDevices = signal<AudioDevice[]>([]);
  private readonly _isCheckingPermissions = signal(false);

  // Public readonly signals
  readonly hasAudioPermission = this._hasAudioPermission.asReadonly();
  readonly audioCapabilities = this._audioCapabilities.asReadonly();
  readonly lastError = this._lastError.asReadonly();
  readonly availableDevices = this._availableDevices.asReadonly();
  readonly isCheckingPermissions = this._isCheckingPermissions.asReadonly();

  constructor() {
    this.detectAudioCapabilities();
  }

  /**
   * Check and request audio permissions
   */
  async checkAudioPermissions(): Promise<boolean> {
    this._isCheckingPermissions.set(true);

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        this.setError({
          type: 'permission',
          message: 'Media devices API not supported in this browser',
          timestamp: new Date()
        });
        return false;
      }

      // Check existing permission
      const permission = await navigator.permissions?.query({ name: 'microphone' as PermissionName });

      if (permission?.state === 'granted') {
        this._hasAudioPermission.set(true);
        await this.enumerateDevices();
        return true;
      }

      if (permission?.state === 'denied') {
        this._hasAudioPermission.set(false);
        this.setError({
          type: 'permission',
          message: 'Microphone permission denied. Please enable microphone access in browser settings.',
          timestamp: new Date()
        });
        return false;
      }

      // Request permission
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(track => track.stop()); // Clean up immediately
        this._hasAudioPermission.set(true);
        await this.enumerateDevices();
        return true;
      } catch (error) {
        this._hasAudioPermission.set(false);
        this.handlePermissionError(error as Error);
        return false;
      }
    } catch (error) {
      this.setError({
        type: 'permission',
        message: 'Failed to check audio permissions',
        cause: error as Error,
        timestamp: new Date()
      });
      return false;
    } finally {
      this._isCheckingPermissions.set(false);
    }
  }

  /**
   * Handle audio context errors
   */
  handleAudioContextError(error: Error, context?: AudioContext): ErrorRecoveryStrategy[] {
    const strategies: ErrorRecoveryStrategy[] = [];

    if (error.name === 'NotAllowedError') {
      strategies.push({
        name: 'user-activation',
        action: async () => {
          if (context?.state === 'suspended') {
            await context.resume();
          }
        },
        successMessage: 'Audio context activated successfully',
        failureMessage: 'Failed to activate audio context. Please try clicking to enable audio.'
      });

      this.setError({
        type: 'permission',
        message: 'Audio context requires user interaction to start. Please click anywhere to enable audio.',
        cause: error,
        timestamp: new Date()
      });
    } else if (error.name === 'NotSupportedError') {
      this.setError({
        type: 'initialization',
        message: 'Web Audio API not supported in this browser',
        cause: error,
        timestamp: new Date()
      });
    } else if (context?.state === 'suspended') {
      strategies.push({
        name: 'resume-context',
        action: async () => {
          await context.resume();
        },
        successMessage: 'Audio context resumed successfully',
        failureMessage: 'Failed to resume audio context'
      });

      this.setError({
        type: 'initialization',
        message: 'Audio context is suspended. Click to resume audio.',
        cause: error,
        timestamp: new Date()
      });
    } else {
      this.setError({
        type: 'initialization',
        message: `Audio context error: ${error.message}`,
        cause: error,
        timestamp: new Date()
      });
    }

    return strategies;
  }

  /**
   * Handle sample loading errors
   */
  handleSampleLoadError(url: string, error: Error): ErrorRecoveryStrategy[] {
    const strategies: ErrorRecoveryStrategy[] = [];

    if (error.message.includes('NetworkError') || error.message.includes('fetch')) {
      strategies.push({
        name: 'retry-load',
        action: async () => {
          // This would be implemented by the calling service
          throw new Error('Retry loading sample');
        },
        successMessage: 'Sample loaded successfully',
        failureMessage: 'Failed to load sample after retry'
      });

      this.setError({
        type: 'network',
        message: `Failed to load audio sample from ${url}. Check network connection.`,
        cause: error,
        timestamp: new Date(),
        context: { url }
      });
    } else if (error.message.includes('decode')) {
      this.setError({
        type: 'format',
        message: `Unsupported audio format or corrupted file: ${url}`,
        cause: error,
        timestamp: new Date(),
        context: { url }
      });
    } else {
      this.setError({
        type: 'loading',
        message: `Failed to load audio sample: ${error.message}`,
        cause: error,
        timestamp: new Date(),
        context: { url }
      });
    }

    return strategies;
  }

  /**
   * Handle playback errors
   */
  handlePlaybackError(error: Error, padId?: string): ErrorRecoveryStrategy[] {
    const strategies: ErrorRecoveryStrategy[] = [];

    if (error.message.includes('suspended')) {
      strategies.push({
        name: 'resume-and-retry',
        action: async () => {
          // This would be implemented by the calling service
          throw new Error('Resume context and retry playback');
        },
        successMessage: 'Playback resumed successfully',
        failureMessage: 'Failed to resume playback'
      });
    }

    this.setError({
      type: 'playback',
      message: `Playback error: ${error.message}`,
      cause: error,
      timestamp: new Date(),
      context: { padId }
    });

    return strategies;
  }

  /**
   * Get user-friendly error message
   */
  getUserFriendlyMessage(error: AudioError): string {
    switch (error.type) {
      case 'permission':
        return 'Please allow microphone access to use audio features. Check your browser settings and refresh the page.';

      case 'initialization':
        return 'Audio system could not start. Try refreshing the page or check if your browser supports Web Audio.';

      case 'loading':
        return 'Failed to load audio files. Check your internet connection and try again.';

      case 'playback':
        return 'Audio playback failed. Try clicking anywhere on the page to enable audio.';

      case 'format':
        return 'Unsupported audio file format. Please use WAV, MP3, or OGG files.';

      case 'network':
        return 'Network error while loading audio. Check your internet connection.';

      default:
        return 'An audio error occurred. Please try refreshing the page.';
    }
  }

  /**
   * Get recovery suggestions for an error
   */
  getRecoverySuggestions(error: AudioError): string[] {
    const suggestions: string[] = [];

    switch (error.type) {
      case 'permission':
        suggestions.push(
          'Click the microphone icon in your browser\'s address bar',
          'Go to browser settings and allow microphone access for this site',
          'Refresh the page after changing permissions'
        );
        break;

      case 'initialization':
        suggestions.push(
          'Click anywhere on the page to enable audio',
          'Try refreshing the page',
          'Update your browser to the latest version',
          'Try using Chrome, Firefox, or Safari'
        );
        break;

      case 'loading':
        suggestions.push(
          'Check your internet connection',
          'Try refreshing the page',
          'Clear your browser cache'
        );
        break;

      case 'playback':
        suggestions.push(
          'Click anywhere on the page to resume audio',
          'Check your computer\'s volume settings',
          'Make sure your audio device is connected'
        );
        break;

      case 'format':
        suggestions.push(
          'Use supported audio formats: WAV, MP3, OGG',
          'Make sure the file is not corrupted',
          'Try converting the file to a different format'
        );
        break;

      case 'network':
        suggestions.push(
          'Check your internet connection',
          'Try again in a few moments',
          'Disable any ad blockers that might block audio'
        );
        break;
    }

    return suggestions;
  }

  /**
   * Clear the last error
   */
  clearError(): void {
    this._lastError.set(null);
  }

  /**
   * Detect browser audio capabilities
   */
  private async detectAudioCapabilities(): Promise<void> {
    const capabilities: AudioCapabilities = {
      webAudio: typeof AudioContext !== 'undefined' || typeof (window as any).webkitAudioContext !== 'undefined',
      mediaDevices: typeof navigator.mediaDevices?.getUserMedia === 'function',
      supportedFormats: this.detectSupportedFormats(),
      maxSampleRate: 48000, // Safe default
      minBufferSize: 256,
      maxBufferSize: 16384,
      offlineAudio: typeof OfflineAudioContext !== 'undefined',
      audioWorklets: typeof AudioWorkletNode !== 'undefined',
      devices: []
    };

    // Test actual audio context if available
    if (capabilities.webAudio) {
      try {
        const testContext = new (AudioContext || (window as any).webkitAudioContext)();
        capabilities.maxSampleRate = testContext.sampleRate;
        testContext.close();
      } catch (error) {
        console.warn('Could not test audio context capabilities:', error);
      }
    }

    await this.enumerateDevices();
    capabilities.devices = this.availableDevices();

    this._audioCapabilities.set(capabilities);
  }

  /**
   * Detect supported audio formats
   */
  private detectSupportedFormats(): AudioFormat[] {
    const audio = new Audio();
    const formats: AudioFormat[] = [];

    const tests = [
      { format: 'wav' as AudioFormat, mime: 'audio/wav' },
      { format: 'mp3' as AudioFormat, mime: 'audio/mpeg' },
      { format: 'ogg' as AudioFormat, mime: 'audio/ogg' },
      { format: 'aiff' as AudioFormat, mime: 'audio/aiff' },
      { format: 'm4a' as AudioFormat, mime: 'audio/mp4' }
    ];

    tests.forEach(test => {
      if (audio.canPlayType(test.mime)) {
        formats.push(test.format);
      }
    });

    return formats;
  }

  /**
   * Enumerate available audio devices
   */
  private async enumerateDevices(): Promise<void> {
    if (!navigator.mediaDevices?.enumerateDevices) {
      return;
    }

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioDevices: AudioDevice[] = devices
        .filter(device => device.kind === 'audioinput' || device.kind === 'audiooutput')
        .map(device => ({
          deviceId: device.deviceId,
          label: device.label || `${device.kind} ${device.deviceId.slice(0, 8)}`,
          kind: device.kind as 'audioinput' | 'audiooutput',
          groupId: device.groupId,
          isDefault: device.deviceId === 'default'
        }));

      this._availableDevices.set(audioDevices);
    } catch (error) {
      console.warn('Could not enumerate audio devices:', error);
    }
  }

  /**
   * Handle permission request errors
   */
  private handlePermissionError(error: Error): void {
    if (error.name === 'NotAllowedError') {
      this.setError({
        type: 'permission',
        message: 'Microphone access denied. Please allow microphone access and refresh the page.',
        cause: error,
        timestamp: new Date()
      });
    } else if (error.name === 'NotFoundError') {
      this.setError({
        type: 'permission',
        message: 'No microphone found. Please connect an audio input device.',
        cause: error,
        timestamp: new Date()
      });
    } else {
      this.setError({
        type: 'permission',
        message: `Audio permission error: ${error.message}`,
        cause: error,
        timestamp: new Date()
      });
    }
  }

  /**
   * Set error state
   */
  private setError(error: AudioError): void {
    this._lastError.set(error);
    console.error(`Audio Error [${error.type}]:`, error.message, error.cause);
  }
}