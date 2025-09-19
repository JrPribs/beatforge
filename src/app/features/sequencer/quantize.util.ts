/**
 * Quantize utilities for BeatForge sequencer
 * Provides quantize-after-record functionality with adjustable strength
 */

export interface QuantizeOptions {
  subdivision: number; // 1, 2, 4, 8, 16, 32 (note divisions)
  strength: number; // 0-100 (percentage of quantization applied)
  swing: number; // 0-100 (swing amount for off-beat timing)
}

export interface TimingEvent {
  timestamp: number; // Original timestamp in milliseconds
  velocity: number; // 0-127
  trackId: string;
}

export interface QuantizedEvent extends TimingEvent {
  originalTimestamp: number; // Store original for comparison
  quantizedTimestamp: number; // New quantized timestamp
}

/**
 * Default quantize settings
 */
export const DEFAULT_QUANTIZE_OPTIONS: QuantizeOptions = {
  subdivision: 16, // 16th notes
  strength: 100, // Full quantization
  swing: 0 // No swing
};

/**
 * Calculate the nearest quantized time for a given timestamp
 */
export function calculateQuantizedTime(
  timestamp: number,
  bpm: number,
  options: QuantizeOptions = DEFAULT_QUANTIZE_OPTIONS
): number {
  // Calculate beat duration in milliseconds
  const beatDuration = (60 / bpm) * 1000; // One quarter note
  const subdivisionDuration = beatDuration / (options.subdivision / 4);

  // Find the nearest grid position
  const gridPosition = Math.round(timestamp / subdivisionDuration);
  let quantizedTime = gridPosition * subdivisionDuration;

  // Apply swing to off-beat positions
  if (options.swing > 0) {
    quantizedTime = applySwingToTime(quantizedTime, subdivisionDuration, options.swing, options.subdivision);
  }

  // Apply quantization strength (0% = original, 100% = fully quantized)
  const strengthRatio = options.strength / 100;
  return timestamp + (quantizedTime - timestamp) * strengthRatio;
}

/**
 * Apply swing timing to quantized time
 */
function applySwingToTime(
  quantizedTime: number,
  subdivisionDuration: number,
  swingAmount: number,
  subdivision: number
): number {
  // Determine if this is an off-beat position
  const position = Math.round(quantizedTime / subdivisionDuration);

  let isOffBeat: boolean;
  if (subdivision === 8) {
    // 8th note swing: every other beat
    isOffBeat = position % 2 === 1;
  } else {
    // 16th note swing: 2nd and 4th of each group of 4
    isOffBeat = position % 4 === 1 || position % 4 === 3;
  }

  if (isOffBeat) {
    // Delay off-beat by swing amount (max 30% of subdivision)
    const maxSwingDelay = subdivisionDuration * 0.3;
    const swingDelay = (swingAmount / 100) * maxSwingDelay;
    return quantizedTime + swingDelay;
  }

  return quantizedTime;
}

/**
 * Quantize a single timing event
 */
export function quantizeEvent(
  event: TimingEvent,
  bpm: number,
  options: QuantizeOptions = DEFAULT_QUANTIZE_OPTIONS
): QuantizedEvent {
  const quantizedTimestamp = calculateQuantizedTime(event.timestamp, bpm, options);

  return {
    ...event,
    originalTimestamp: event.timestamp,
    quantizedTimestamp,
    timestamp: quantizedTimestamp
  };
}

/**
 * Quantize multiple timing events
 */
export function quantizeEvents(
  events: TimingEvent[],
  bpm: number,
  options: QuantizeOptions = DEFAULT_QUANTIZE_OPTIONS
): QuantizedEvent[] {
  return events.map(event => quantizeEvent(event, bpm, options));
}

/**
 * Convert real-time recorded events to sequencer steps
 */
export function eventsToSteps(
  events: QuantizedEvent[],
  bpm: number,
  patternLength: number = 16,
  startTime: number = 0
): Array<{ position: number; velocity: number; trackId: string }> {
  const beatDuration = (60 / bpm) * 1000; // Quarter note in ms
  const stepDuration = beatDuration / 4; // 16th note in ms
  const patternDuration = stepDuration * patternLength;

  return events
    .map(event => {
      // Calculate relative position within the pattern
      const relativeTime = (event.quantizedTimestamp - startTime) % patternDuration;
      const position = Math.floor(relativeTime / stepDuration);

      // Ensure position is within pattern bounds
      if (position < 0 || position >= patternLength) {
        return null;
      }

      return {
        position,
        velocity: event.velocity,
        trackId: event.trackId
      };
    })
    .filter((step): step is NonNullable<typeof step> => step !== null);
}

/**
 * Analyze timing accuracy of recorded events
 */
export function analyzeTimingAccuracy(events: QuantizedEvent[]): {
  averageOffset: number;
  maxOffset: number;
  accuracy: number; // 0-100 percentage
} {
  if (events.length === 0) {
    return { averageOffset: 0, maxOffset: 0, accuracy: 100 };
  }

  const offsets = events.map(event =>
    Math.abs(event.quantizedTimestamp - event.originalTimestamp)
  );

  const averageOffset = offsets.reduce((sum, offset) => sum + offset, 0) / offsets.length;
  const maxOffset = Math.max(...offsets);

  // Calculate accuracy as inverse of average offset (normalized to reasonable range)
  const accuracy = Math.max(0, 100 - (averageOffset / 50)); // 50ms = 0% accuracy

  return {
    averageOffset,
    maxOffset,
    accuracy: Math.min(100, accuracy)
  };
}

/**
 * Suggest optimal quantize settings based on recorded events
 */
export function suggestQuantizeSettings(
  events: TimingEvent[],
  bpm: number
): QuantizeOptions {
  if (events.length < 2) {
    return DEFAULT_QUANTIZE_OPTIONS;
  }

  // Analyze intervals between events
  const intervals = [];
  for (let i = 1; i < events.length; i++) {
    intervals.push(events[i].timestamp - events[i - 1].timestamp);
  }

  const averageInterval = intervals.reduce((sum, interval) => sum + interval, 0) / intervals.length;
  const beatDuration = (60 / bpm) * 1000;

  // Determine most likely subdivision based on average interval
  const subdivisions = [4, 8, 16, 32];
  let bestSubdivision = 16;
  let smallestDifference = Infinity;

  for (const subdivision of subdivisions) {
    const expectedInterval = beatDuration / (subdivision / 4);
    const difference = Math.abs(averageInterval - expectedInterval);

    if (difference < smallestDifference) {
      smallestDifference = difference;
      bestSubdivision = subdivision;
    }
  }

  // Calculate timing variance to suggest strength
  const variance = intervals.reduce((sum, interval) => {
    const diff = interval - averageInterval;
    return sum + (diff * diff);
  }, 0) / intervals.length;

  const standardDeviation = Math.sqrt(variance);
  const strength = Math.max(50, 100 - (standardDeviation / 10)); // More variance = less strength

  return {
    subdivision: bestSubdivision,
    strength: Math.round(Math.min(100, strength)),
    swing: 0 // Let user decide on swing
  };
}

/**
 * Apply humanization before quantization (pre-quantize processing)
 */
export function preQuantizeHumanize(
  events: TimingEvent[],
  humanizeAmount: number = 0
): TimingEvent[] {
  if (humanizeAmount === 0) return events;

  return events.map(event => ({
    ...event,
    timestamp: event.timestamp + (Math.random() - 0.5) * humanizeAmount * 20 // ±10ms per point
  }));
}

/**
 * Create quantize strength curve for musical feel
 * Returns strength values that vary based on position in the pattern
 */
export function createMusicalQuantizeCurve(
  patternLength: number = 16,
  downbeatStrength: number = 100,
  offbeatStrength: number = 80
): number[] {
  const curve = new Array(patternLength);

  for (let i = 0; i < patternLength; i++) {
    if (i % 4 === 0) {
      // Downbeats (1, 5, 9, 13) - strongest quantization
      curve[i] = downbeatStrength;
    } else if (i % 2 === 0) {
      // Backbeats (3, 7, 11, 15) - medium quantization
      curve[i] = (downbeatStrength + offbeatStrength) / 2;
    } else {
      // Off-beats - lightest quantization for groove
      curve[i] = offbeatStrength;
    }
  }

  return curve;
}