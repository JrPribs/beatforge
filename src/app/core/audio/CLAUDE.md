# Core Audio Engine - Development Guide

## Overview
This directory contains the core audio engine services that power BeatForge's real-time audio processing capabilities. All audio-related functionality flows through these services.

## Architecture Principles

### Audio Context Management
- **Single AudioContext**: One shared AudioContext for the entire application
- **Lifecycle Management**: Proper initialization, suspension, and cleanup
- **Error Recovery**: Graceful handling of audio context failures
- **Performance Monitoring**: Track latency and buffer underruns

### Service Responsibilities

#### AudioEngineService
- Primary audio context management
- Master audio routing and gain control
- Browser compatibility handling
- Audio performance monitoring

#### ToneEngineService
- Tone.js integration and abstraction
- High-level audio synthesis and effects
- Transport and timing management
- Sample-accurate event scheduling

#### SampleManagerService
- Audio sample loading and caching
- Format detection and conversion
- Memory management and cleanup
- Progressive loading for large libraries

## Implementation Guidelines

### Error Handling
```typescript
// Always wrap audio operations in try-catch
try {
  await audioContext.resume();
} catch (error) {
  if (error.name === 'NotAllowedError') {
    // Handle user interaction requirement
    this.showUserActivationPrompt();
  } else {
    throw new AudioEngineError('Failed to resume context', error);
  }
}
```

### Performance Considerations
- Use Web Workers for heavy audio processing
- Implement audio buffer pooling
- Avoid allocations in audio callbacks
- Monitor memory usage and cleanup unused resources
- Use sample-accurate timing for all audio events

### Browser Compatibility
- Feature detection for Web Audio API capabilities
- Fallbacks for unsupported audio formats
- Handle autoplay policy restrictions
- Test across Chrome, Firefox, Safari, and Edge

### Memory Management
```typescript
// Always cleanup audio resources
ngOnDestroy(): void {
  this.activeNodes.forEach(node => node.disconnect());
  this.audioBuffers.clear();
  this.audioContext?.close();
}
```

## Testing Strategy
- Mock Web Audio API for unit tests
- Test error scenarios (suspended context, failed loads)
- Performance benchmarks for latency and memory
- Cross-browser compatibility validation

## Common Patterns

### Reactive Audio State
```typescript
readonly isPlaying = signal(false);
readonly masterVolume = signal(0.8);

// React to volume changes
effect(() => {
  const volume = this.masterVolume();
  this.masterGain?.gain.setValueAtTime(volume, this.getCurrentTime());
});
```

### Safe Audio Operations
```typescript
private async ensureAudioContext(): Promise<AudioContext> {
  if (!this.audioContext || this.audioContext.state === 'closed') {
    await this.initialize();
  }

  if (this.audioContext.state === 'suspended') {
    await this.audioContext.resume();
  }

  return this.audioContext;
}
```

## Debug Tools
- Use Chrome DevTools > Application > Web Audio
- Monitor audio latency with performance.now()
- Track memory usage for audio buffers
- Log audio context state changes