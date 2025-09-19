/**
 * Core Audio Engine Module
 *
 * This module provides the core audio engine services for BeatForge,
 * including low-latency audio playback, drum pad triggering, and
 * comprehensive error handling.
 *
 * Main Services:
 * - AudioEngineService: Main audio engine with Tone.js integration
 * - PadPlayerService: Drum pad triggering with velocity support
 * - AudioErrorHandlerService: Error handling and recovery
 *
 * Key Features:
 * - Target latency ≤20ms (desktop) / ≤35ms (tablet)
 * - Sample-accurate timing with Tone.js Transport
 * - Comprehensive error recovery
 * - Angular signals for reactive state management
 */

// Core Services
export { AudioEngineService, AudioEngineError } from './audio-engine.service';
export { PadPlayerService } from './pad-player.service';
export { AudioErrorHandlerService, type ErrorRecoveryStrategy } from './audio-error-handler.service';
export { MetronomeService } from './metronome.service';

// Type Definitions
export type {
  AudioFormat,
  AudioContextState,
  TransportState,
  AudioQuality,
  AudioEffectType,
  NoteValue,
  AudioEngineConfig,
  AudioPerformanceMetrics,
  AudioSampleMetadata,
  PadConfig,
  PadTriggerEvent,
  DrumKit,
  AudioEffect,
  AudioRouting,
  MixerChannel,
  TransportInfo,
  RecordingConfig,
  AudioError,
  AudioDevice,
  AudioCapabilities
} from './types';

// Re-export commonly used types for convenience
export type { AudioEngineConfig as EngineConfig } from './types';
export type { PadConfig as Pad } from './types';
export type { DrumKit as Kit } from './types';
export type { PadTriggerEvent as TriggerEvent } from './types';