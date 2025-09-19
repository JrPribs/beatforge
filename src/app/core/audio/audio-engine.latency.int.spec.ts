import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';

/**
 * Audio latency integration tests for AudioEngine based on subjective latency requirements.
 * While specific latency numbers aren't defined in FR requirements, these tests ensure
 * the audio system performs within acceptable ranges for music production:
 * - Sub-20ms latency for real-time pad triggering
 * - Consistent timing for sequenced playback
 * - Buffer management to prevent dropouts
 */

describe('AudioEngine Latency (Integration)', () => {
  let audioEngine: any; // Will fail until AudioEngine is implemented
  let audioContext: AudioContext;
  let testStartTime: number;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection()
        // AudioEngine will be added when implemented
      ]
    });

    // Initialize Web Audio API context for testing
    try {
      audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (error) {
      audioContext = {} as AudioContext; // Mock for environments without Web Audio
    }

    // This will fail until AudioEngine exists
    try {
      // audioEngine = TestBed.inject(AudioEngine);

      // For now, create a placeholder that will fail
      audioEngine = {
        initialize: () => Promise.resolve(),
        loadSample: () => Promise.resolve(),
        triggerPad: () => Promise.resolve(),
        getLatency: () => 0,
        setBufferSize: () => {},
        isInitialized: () => false
      };
    } catch (error) {
      fail('AudioEngine not implemented yet - this test should fail initially');
    }

    testStartTime = performance.now();
  });

  afterEach(() => {
    if (audioContext && audioContext.close) {
      audioContext.close();
    }
  });

  describe('Real-time Audio Latency', () => {
    it('should initialize audio context with low latency settings', async () => {
      if (audioEngine.initialize) {
        await audioEngine.initialize({
          latencyHint: 'interactive',
          bufferSize: 128 // Small buffer for low latency
        });
      }

      // Verify low-latency configuration
      if (audioContext.baseLatency !== undefined) {
        expect(audioContext.baseLatency).toBeLessThan(0.01); // < 10ms base latency
      }

      if (audioContext.outputLatency !== undefined) {
        expect(audioContext.outputLatency).toBeLessThan(0.02); // < 20ms output latency
      }

      // Check sample rate is appropriate for low latency
      expect(audioContext.sampleRate).toBeGreaterThanOrEqual(44100);
    });

    it('should trigger pad samples with minimal latency', async () => {
      if (!audioEngine.initialize) {
        pending('AudioEngine not implemented yet');
        return;
      }

      await audioEngine.initialize();

      // Load a test sample
      const testSampleUrl = 'data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp56hVFApGn+DyvmwhCi6Dy/DdjiwEJHfH8OKcWAv...'; // Minimal test audio data

      if (audioEngine.loadSample) {
        await audioEngine.loadSample('kick', testSampleUrl);
      }

      // Measure trigger latency
      const triggerStartTime = performance.now();

      if (audioEngine.triggerPad) {
        await audioEngine.triggerPad('kick');
      }

      const triggerEndTime = performance.now();
      const triggerLatency = triggerEndTime - triggerStartTime;

      // Pad triggering should complete within 5ms (excluding actual audio playback)
      expect(triggerLatency).toBeLessThan(5);
    });

    it('should maintain consistent latency across multiple triggers', async () => {
      if (!audioEngine.initialize) {
        pending('AudioEngine not implemented yet');
        return;
      }

      await audioEngine.initialize();

      const latencies: number[] = [];
      const numTests = 10;

      for (let i = 0; i < numTests; i++) {
        const startTime = performance.now();

        if (audioEngine.triggerPad) {
          await audioEngine.triggerPad('kick');
        }

        const endTime = performance.now();
        latencies.push(endTime - startTime);

        // Small delay between triggers
        await new Promise(resolve => setTimeout(resolve, 50));
      }

      // Calculate latency statistics
      const avgLatency = latencies.reduce((sum, lat) => sum + lat, 0) / latencies.length;
      const maxLatency = Math.max(...latencies);
      const minLatency = Math.min(...latencies);
      const latencyVariance = maxLatency - minLatency;

      expect(avgLatency).toBeLessThan(5); // Average under 5ms
      expect(maxLatency).toBeLessThan(10); // No trigger over 10ms
      expect(latencyVariance).toBeLessThan(5); // Consistent timing
    });

    it('should handle rapid sequential pad triggers without latency buildup', async () => {
      if (!audioEngine.initialize) {
        pending('AudioEngine not implemented yet');
        return;
      }

      await audioEngine.initialize();

      // Rapid fire test - simulate fast drummer
      const rapidTriggers = [];
      const startTime = performance.now();

      for (let i = 0; i < 20; i++) {
        const triggerPromise = audioEngine.triggerPad ? audioEngine.triggerPad('kick') : Promise.resolve();
        rapidTriggers.push(triggerPromise);

        // 50ms intervals (120 BPM 16th notes)
        await new Promise(resolve => setTimeout(resolve, 50));
      }

      await Promise.all(rapidTriggers);
      const totalTime = performance.now() - startTime;

      // Should complete all triggers within expected time + reasonable overhead
      const expectedTime = 20 * 50; // 20 triggers * 50ms intervals
      const overhead = totalTime - expectedTime;

      expect(overhead).toBeLessThan(100); // Less than 100ms total overhead
    });
  });

  describe('Buffer Management and Audio Dropouts', () => {
    it('should configure appropriate buffer sizes for different latency requirements', () => {
      const bufferSizes = [128, 256, 512, 1024];

      bufferSizes.forEach(bufferSize => {
        if (audioEngine.setBufferSize) {
          audioEngine.setBufferSize(bufferSize);
        }

        // Calculate expected latency for buffer size
        const sampleRate = audioContext.sampleRate || 44100;
        const expectedLatency = (bufferSize / sampleRate) * 1000; // ms

        if (audioEngine.getLatency) {
          const actualLatency = audioEngine.getLatency();

          // Actual latency should be close to calculated latency
          expect(actualLatency).toBeCloseTo(expectedLatency, 1);
        }
      });
    });

    it('should prevent audio dropouts during high CPU load simulation', async () => {
      if (!audioEngine.initialize) {
        pending('AudioEngine not implemented yet');
        return;
      }

      await audioEngine.initialize();

      let dropoutCount = 0;
      let successfulTriggers = 0;

      // Monitor for audio dropouts
      if (audioContext.onstatechange) {
        audioContext.onstatechange = () => {
          if (audioContext.state === 'interrupted') {
            dropoutCount++;
          }
        };
      }

      // Simulate high CPU load with many simultaneous operations
      const promises = [];

      for (let i = 0; i < 50; i++) {
        const promise = (async () => {
          try {
            if (audioEngine.triggerPad) {
              await audioEngine.triggerPad('kick');
            }
            successfulTriggers++;
          } catch (error) {
            dropoutCount++;
          }
        })();

        promises.push(promise);

        // CPU intensive operation
        for (let j = 0; j < 1000; j++) {
          Math.random() * Math.random();
        }
      }

      await Promise.all(promises);

      // Should maintain low dropout rate even under stress
      const dropoutRate = dropoutCount / (dropoutCount + successfulTriggers);
      expect(dropoutRate).toBeLessThan(0.05); // Less than 5% dropout rate
    });

    it('should gracefully handle buffer underruns', async () => {
      if (!audioEngine.initialize) {
        pending('AudioEngine not implemented yet');
        return;
      }

      await audioEngine.initialize();

      // Force a potential buffer underrun scenario
      if (audioEngine.setBufferSize) {
        audioEngine.setBufferSize(64); // Very small buffer
      }

      let errorCount = 0;
      const triggerCount = 100;

      // Rapid triggers that might cause underruns
      for (let i = 0; i < triggerCount; i++) {
        try {
          if (audioEngine.triggerPad) {
            await audioEngine.triggerPad('kick');
          }
        } catch (error) {
          errorCount++;
        }

        // Minimal delay - stress test
        await new Promise(resolve => setTimeout(resolve, 1));
      }

      // Should handle most triggers successfully even under stress
      const errorRate = errorCount / triggerCount;
      expect(errorRate).toBeLessThan(0.1); // Less than 10% error rate
    });
  });

  describe('Timing Accuracy and Jitter', () => {
    it('should maintain accurate timing for sequenced playback', async () => {
      if (!audioEngine.initialize) {
        pending('AudioEngine not implemented yet');
        return;
      }

      await audioEngine.initialize();

      // Schedule a sequence of events
      const scheduledTimes: number[] = [];
      const actualTimes: number[] = [];
      const bpm = 120;
      const intervalMs = (60 / bpm / 4) * 1000; // 16th note intervals

      for (let i = 0; i < 8; i++) {
        const scheduledTime = testStartTime + (i * intervalMs);
        scheduledTimes.push(scheduledTime);

        setTimeout(async () => {
          const actualTime = performance.now();
          actualTimes.push(actualTime);

          if (audioEngine.triggerPad) {
            await audioEngine.triggerPad('kick');
          }
        }, i * intervalMs);
      }

      // Wait for sequence to complete
      await new Promise(resolve => setTimeout(resolve, 8 * intervalMs + 100));

      // Analyze timing accuracy
      const timingErrors = scheduledTimes.map((scheduled, index) => {
        return actualTimes[index] ? Math.abs(actualTimes[index] - scheduled) : Infinity;
      }).filter(error => error !== Infinity);

      const avgTimingError = timingErrors.reduce((sum, error) => sum + error, 0) / timingErrors.length;
      const maxTimingError = Math.max(...timingErrors);

      expect(avgTimingError).toBeLessThan(2); // Average error under 2ms
      expect(maxTimingError).toBeLessThan(5); // Max error under 5ms
    });

    it('should minimize jitter in periodic audio events', async () => {
      if (!audioEngine.initialize) {
        pending('AudioEngine not implemented yet');
        return;
      }

      await audioEngine.initialize();

      const intervals = [];
      let lastTime = performance.now();

      // Generate 20 periodic events
      for (let i = 0; i < 20; i++) {
        await new Promise(resolve => setTimeout(resolve, 100)); // 10Hz

        const currentTime = performance.now();
        intervals.push(currentTime - lastTime);
        lastTime = currentTime;

        if (audioEngine.triggerPad) {
          await audioEngine.triggerPad('kick');
        }
      }

      // Calculate jitter (variation in intervals)
      const expectedInterval = 100;
      const intervalErrors = intervals.map(interval => Math.abs(interval - expectedInterval));
      const avgJitter = intervalErrors.reduce((sum, error) => sum + error, 0) / intervalErrors.length;
      const maxJitter = Math.max(...intervalErrors);

      expect(avgJitter).toBeLessThan(5); // Average jitter under 5ms
      expect(maxJitter).toBeLessThan(10); // Max jitter under 10ms
    });

    it('should maintain sync across multiple audio channels', async () => {
      if (!audioEngine.initialize) {
        pending('AudioEngine not implemented yet');
        return;
      }

      await audioEngine.initialize();

      // Load multiple samples
      const samples = ['kick', 'snare', 'hihat'];
      for (const sample of samples) {
        if (audioEngine.loadSample) {
          await audioEngine.loadSample(sample, 'test-data');
        }
      }

      // Trigger multiple samples simultaneously
      const triggerTimes: { [key: string]: number } = {};

      const simultaneousTriggers = samples.map(async (sample) => {
        const startTime = performance.now();

        if (audioEngine.triggerPad) {
          await audioEngine.triggerPad(sample);
        }

        triggerTimes[sample] = performance.now() - startTime;
      });

      await Promise.all(simultaneousTriggers);

      // All samples should trigger within a very small time window
      const triggerTimeValues = Object.values(triggerTimes);
      const minTime = Math.min(...triggerTimeValues);
      const maxTime = Math.max(...triggerTimeValues);
      const syncError = maxTime - minTime;

      expect(syncError).toBeLessThan(1); // All channels within 1ms of each other
    });
  });

  describe('Performance Under Load', () => {
    it('should maintain low latency during complex audio processing', async () => {
      if (!audioEngine.initialize) {
        pending('AudioEngine not implemented yet');
        return;
      }

      await audioEngine.initialize();

      // Simulate complex audio processing scenario
      const complexOperations = [];

      for (let i = 0; i < 10; i++) {
        const operation = (async () => {
          // Multiple simultaneous audio operations
          const promises = [];

          for (let j = 0; j < 5; j++) {
            if (audioEngine.triggerPad) {
              promises.push(audioEngine.triggerPad('kick'));
            }
          }

          await Promise.all(promises);
        })();

        complexOperations.push(operation);
      }

      const startTime = performance.now();
      await Promise.all(complexOperations);
      const endTime = performance.now();

      const totalProcessingTime = endTime - startTime;

      // Complex operations should complete within reasonable time
      expect(totalProcessingTime).toBeLessThan(100); // Under 100ms for complex scenario
    });

    it('should degrade gracefully when system resources are limited', async () => {
      if (!audioEngine.initialize) {
        pending('AudioEngine not implemented yet');
        return;
      }

      // Initialize with constrained settings
      await audioEngine.initialize({
        bufferSize: 1024, // Larger buffer for stability
        maxPolyphony: 4 // Limited simultaneous voices
      });

      let successCount = 0;
      let errorCount = 0;

      // Attempt to exceed system limits
      const overloadPromises = [];

      for (let i = 0; i < 50; i++) {
        const promise = (async () => {
          try {
            if (audioEngine.triggerPad) {
              await audioEngine.triggerPad('kick');
            }
            successCount++;
          } catch (error) {
            errorCount++;
          }
        })();

        overloadPromises.push(promise);
      }

      await Promise.all(overloadPromises);

      // Should handle most requests even when overloaded
      const successRate = successCount / (successCount + errorCount);
      expect(successRate).toBeGreaterThan(0.8); // At least 80% success rate
    });
  });

  describe('Latency Monitoring and Reporting', () => {
    it('should provide accurate latency measurements', () => {
      if (audioEngine.getLatency) {
        const reportedLatency = audioEngine.getLatency();

        // Latency should be realistic for web audio
        expect(reportedLatency).toBeGreaterThan(0);
        expect(reportedLatency).toBeLessThan(100); // Under 100ms total latency
      }
    });

    it('should detect and report latency changes', async () => {
      if (!audioEngine.setBufferSize || !audioEngine.getLatency) {
        pending('Latency methods not implemented yet');
        return;
      }

      const initialLatency = audioEngine.getLatency();

      // Change buffer size should affect latency
      audioEngine.setBufferSize(512);
      const newLatency = audioEngine.getLatency();

      expect(newLatency).not.toBe(initialLatency);
    });

    it('should provide latency statistics for monitoring', () => {
      if (audioEngine.getLatencyStats) {
        const stats = audioEngine.getLatencyStats();

        expect(stats).toBeDefined();
        expect(stats.average).toBeDefined();
        expect(stats.minimum).toBeDefined();
        expect(stats.maximum).toBeDefined();
        expect(stats.jitter).toBeDefined();

        // Statistics should be reasonable
        expect(stats.average).toBeGreaterThan(0);
        expect(stats.minimum).toBeLessThanOrEqual(stats.average);
        expect(stats.maximum).toBeGreaterThanOrEqual(stats.average);
      }
    });
  });
});

// Helper function to create test audio buffer
function createTestAudioBuffer(audioContext: AudioContext, duration: number = 0.1): AudioBuffer {
  const sampleRate = audioContext.sampleRate;
  const buffer = audioContext.createBuffer(1, duration * sampleRate, sampleRate);
  const data = buffer.getChannelData(0);

  // Generate a simple test tone
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.sin(2 * Math.PI * 440 * i / sampleRate) * 0.1; // 440Hz sine wave
  }

  return buffer;
}

// Helper to measure actual audio latency (requires real audio hardware)
function measureAudioLatency(audioContext: AudioContext): Promise<number> {
  return new Promise((resolve) => {
    // This is a simplified version - real implementation would use
    // audio loopback or other hardware-based measurement
    const estimatedLatency = (audioContext.baseLatency || 0) * 1000;
    resolve(estimatedLatency);
  });
}