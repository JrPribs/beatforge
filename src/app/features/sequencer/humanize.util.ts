/**
 * Humanize utilities for BeatForge sequencer
 * Provides velocity and timing randomization for natural-sounding patterns
 */

export interface HumanizeOptions {
  timing: number; // 0-100 (timing randomization amount)
  velocity: number; // 0-100 (velocity randomization amount)
  preserveAccents: boolean; // Keep strong beats more consistent
  microTiming: number; // 0-100 (subtle timing variations)
}

export interface HumanizedStep {
  position: number;
  velocity: number;
  timingOffset: number; // in milliseconds
  originalVelocity: number;
  originalTiming: number;
}

/**
 * Default humanize settings
 */
export const DEFAULT_HUMANIZE_OPTIONS: HumanizeOptions = {
  timing: 20,
  velocity: 15,
  preserveAccents: true,
  microTiming: 10
};

/**
 * Humanize velocity values with musical intelligence
 */
export function humanizeVelocity(
  velocity: number,
  position: number,
  options: HumanizeOptions = DEFAULT_HUMANIZE_OPTIONS
): number {
  const randomAmount = options.velocity / 100;

  // Determine if this is an accent position (downbeats and backbeats)
  const isAccent = position % 4 === 0 || position % 4 === 2;
  const isDownbeat = position % 4 === 0;

  // Apply less randomization to accented beats if preserveAccents is true
  let effectiveRandomization = randomAmount;
  if (options.preserveAccents) {
    if (isDownbeat) {
      effectiveRandomization *= 0.3; // Very little randomization on downbeats
    } else if (isAccent) {
      effectiveRandomization *= 0.5; // Less randomization on accents
    }
  }

  // Generate random variation (-1 to 1)
  const variation = (Math.random() - 0.5) * 2;

  // Apply variation to velocity
  const maxVariation = 127 * effectiveRandomization;
  const newVelocity = velocity + (variation * maxVariation);

  // Clamp to valid velocity range
  return Math.max(1, Math.min(127, Math.round(newVelocity)));
}

/**
 * Humanize timing with groove-aware variations
 */
export function humanizeTiming(
  position: number,
  bpm: number,
  options: HumanizeOptions = DEFAULT_HUMANIZE_OPTIONS
): number {
  const timingAmount = options.timing / 100;
  const microAmount = options.microTiming / 100;

  // Calculate base timing variations
  const beatDuration = (60 / bpm) * 1000; // Quarter note in ms
  const sixteenthDuration = beatDuration / 4;

  // Determine groove position
  const isDownbeat = position % 4 === 0;
  const isBackbeat = position % 4 === 2;
  const isOffbeat = position % 2 === 1;

  let effectiveTimingAmount = timingAmount;

  // Apply groove-aware timing
  if (options.preserveAccents) {
    if (isDownbeat) {
      // Downbeats: very tight timing
      effectiveTimingAmount *= 0.2;
    } else if (isBackbeat) {
      // Backbeats: slightly loose but not too much
      effectiveTimingAmount *= 0.4;
    } else if (isOffbeat) {
      // Off-beats: can be more loose for groove
      effectiveTimingAmount *= 1.2;
    }
  }

  // Generate timing offset
  const maxOffset = sixteenthDuration * 0.3; // Max 30% of sixteenth note
  const timingVariation = (Math.random() - 0.5) * 2;
  const timingOffset = timingVariation * maxOffset * effectiveTimingAmount;

  // Add micro-timing for subtle natural variations
  const microVariation = (Math.random() - 0.5) * 2;
  const microOffset = microVariation * 5 * microAmount; // Max ±5ms

  return timingOffset + microOffset;
}

/**
 * Apply humanization to a pattern step
 */
export function humanizeStep(
  step: { position: number; velocity: number; active: boolean },
  bpm: number,
  options: HumanizeOptions = DEFAULT_HUMANIZE_OPTIONS
): HumanizedStep | null {
  if (!step.active) return null;

  const humanizedVelocity = humanizeVelocity(step.velocity, step.position, options);
  const timingOffset = humanizeTiming(step.position, bpm, options);

  return {
    position: step.position,
    velocity: humanizedVelocity,
    timingOffset,
    originalVelocity: step.velocity,
    originalTiming: 0
  };
}

/**
 * Apply humanization to an entire pattern
 */
export function humanizePattern(
  steps: Array<{ position: number; velocity: number; active: boolean }>,
  bpm: number,
  options: HumanizeOptions = DEFAULT_HUMANIZE_OPTIONS
): HumanizedStep[] {
  return steps
    .map(step => humanizeStep(step, bpm, options))
    .filter((step): step is HumanizedStep => step !== null);
}

/**
 * Create velocity curves for different humanization styles
 */
export const HumanizePresets = {
  // Tight, mechanical feel with minimal variation
  robot: {
    timing: 0,
    velocity: 5,
    preserveAccents: true,
    microTiming: 0
  } as HumanizeOptions,

  // Subtle humanization for clean but natural feel
  subtle: {
    timing: 8,
    velocity: 10,
    preserveAccents: true,
    microTiming: 5
  } as HumanizeOptions,

  // Moderate humanization for realistic playing
  natural: {
    timing: 15,
    velocity: 20,
    preserveAccents: true,
    microTiming: 8
  } as HumanizeOptions,

  // Heavy humanization for drunk/loose feel
  loose: {
    timing: 35,
    velocity: 30,
    preserveAccents: false,
    microTiming: 15
  } as HumanizeOptions,

  // Jazz-inspired with swing feel considerations
  jazz: {
    timing: 25,
    velocity: 25,
    preserveAccents: true,
    microTiming: 12
  } as HumanizeOptions,

  // Hip-hop style with strong downbeats
  hiphop: {
    timing: 12,
    velocity: 18,
    preserveAccents: true,
    microTiming: 6
  } as HumanizeOptions
};

/**
 * Apply different humanization to different velocity ranges
 */
export function velocityAwareHumanize(
  velocity: number,
  position: number,
  options: HumanizeOptions
): number {
  // Soft hits get more velocity variation
  // Hard hits get more timing variation but less velocity change
  let adjustedOptions = { ...options };

  if (velocity < 40) {
    // Soft hits: more velocity variation, less timing
    adjustedOptions.velocity *= 1.5;
    adjustedOptions.timing *= 0.7;
  } else if (velocity > 100) {
    // Hard hits: less velocity variation, more timing
    adjustedOptions.velocity *= 0.6;
    adjustedOptions.timing *= 1.3;
  }

  return humanizeVelocity(velocity, position, adjustedOptions);
}

/**
 * Generate realistic velocity curves for drum patterns
 */
export function generateVelocityCurve(
  patternLength: number,
  style: 'linear' | 'exponential' | 'sine' | 'random' = 'sine',
  baseVelocity: number = 100,
  variation: number = 30
): number[] {
  const curve = new Array(patternLength);

  for (let i = 0; i < patternLength; i++) {
    const position = i / patternLength;
    let multiplier = 1;

    switch (style) {
      case 'linear':
        multiplier = 1 - (position * 0.3); // Gradual decrease
        break;
      case 'exponential':
        multiplier = Math.pow(1 - position, 2);
        break;
      case 'sine':
        multiplier = (Math.sin(position * Math.PI * 2) * 0.2) + 0.8;
        break;
      case 'random':
        multiplier = 0.7 + (Math.random() * 0.6);
        break;
    }

    const velocity = baseVelocity * multiplier;
    const randomVariation = (Math.random() - 0.5) * variation;
    curve[i] = Math.max(1, Math.min(127, Math.round(velocity + randomVariation)));
  }

  return curve;
}

/**
 * Analyze pattern for humanization suggestions
 */
export function analyzePatternForHumanization(
  steps: Array<{ position: number; velocity: number; active: boolean }>
): {
  suggestion: keyof typeof HumanizePresets;
  reasoning: string;
  confidence: number;
} {
  const activeSteps = steps.filter(step => step.active);

  if (activeSteps.length === 0) {
    return {
      suggestion: 'natural',
      reasoning: 'No active steps to analyze',
      confidence: 0
    };
  }

  // Analyze velocity variance
  const velocities = activeSteps.map(step => step.velocity);
  const avgVelocity = velocities.reduce((sum, v) => sum + v, 0) / velocities.length;
  const velocityVariance = velocities.reduce((sum, v) => sum + Math.pow(v - avgVelocity, 2), 0) / velocities.length;

  // Analyze pattern density
  const density = activeSteps.length / steps.length;

  // Analyze accent patterns
  const downbeats = activeSteps.filter(step => step.position % 4 === 0);
  const hasStrongDownbeats = downbeats.length > 0 &&
    downbeats.every(step => step.velocity > avgVelocity);

  // Make suggestions based on analysis
  if (velocityVariance < 100 && density < 0.3) {
    return {
      suggestion: 'subtle',
      reasoning: 'Low velocity variance and sparse pattern suggest subtle humanization',
      confidence: 0.8
    };
  }

  if (hasStrongDownbeats && density > 0.5) {
    return {
      suggestion: 'hiphop',
      reasoning: 'Strong downbeats and dense pattern suggest hip-hop style',
      confidence: 0.75
    };
  }

  if (velocityVariance > 400) {
    return {
      suggestion: 'loose',
      reasoning: 'High velocity variance suggests loose playing style',
      confidence: 0.7
    };
  }

  return {
    suggestion: 'natural',
    reasoning: 'Balanced pattern characteristics suggest natural humanization',
    confidence: 0.6
  };
}

/**
 * Create groove templates with pre-defined humanization
 */
export function createGrooveTemplate(
  name: string,
  patternLength: number = 16
): { steps: number[]; humanizeOptions: HumanizeOptions } {
  const templates = {
    'four-on-floor': {
      steps: [0, 4, 8, 12], // Every beat
      humanizeOptions: HumanizePresets.subtle
    },
    'backbeat': {
      steps: [0, 2, 4, 6, 8, 10, 12, 14], // On the 2 and 4
      humanizeOptions: HumanizePresets.natural
    },
    'breakbeat': {
      steps: [0, 3, 6, 10, 12, 15], // Syncopated
      humanizeOptions: HumanizePresets.loose
    },
    'trap': {
      steps: [0, 6, 8, 14], // Trap-style hi-hats
      humanizeOptions: HumanizePresets.hiphop
    }
  };

  return templates[name as keyof typeof templates] || templates['four-on-floor'];
}