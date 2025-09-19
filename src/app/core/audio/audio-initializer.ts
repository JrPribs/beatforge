import { inject } from '@angular/core';
import { AudioEngineService } from './audio-engine.service';

/**
 * Application initializer function for setting up audio services
 * This runs during application bootstrap to prepare the audio system
 */
export function initializeAudio(): () => Promise<void> {
  return async (): Promise<void> => {
    const audioEngine = inject(AudioEngineService);

    try {
      console.log('Initializing audio engine...');

      // Initialize the audio engine
      // Note: This creates the audio context but doesn't start it yet
      // User interaction is required to actually start the audio context
      await audioEngine.initialize();

      console.log('Audio engine initialized successfully');
    } catch (error) {
      console.warn('Audio engine initialization failed:', error);
      console.warn('Audio will be initialized on first user interaction');

      // Don't throw here - we want the app to still load even if audio fails
      // Audio will be re-initialized when the user first interacts with audio controls
    }
  };
}

/**
 * Alternative lightweight audio check function
 * This just checks browser compatibility without initializing
 */
export function checkAudioCapabilities(): () => Promise<void> {
  return async (): Promise<void> => {
    try {
      // Check for Web Audio API support
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) {
        console.warn('Web Audio API not supported in this browser');
        return;
      }

      // Check for basic audio features
      const audioElement = document.createElement('audio');
      const canPlayWav = audioElement.canPlayType('audio/wav');
      const canPlayMp3 = audioElement.canPlayType('audio/mpeg');

      console.log('Audio capabilities:', {
        webAudio: !!AudioContext,
        canPlayWav: canPlayWav !== '',
        canPlayMp3: canPlayMp3 !== '',
        userAgent: navigator.userAgent
      });

    } catch (error) {
      console.warn('Audio capability check failed:', error);
    }
  };
}