import { Injectable } from '@angular/core';
import {
  AIProvider,
  PatternGenerationPrompt,
  PatternGenerationResult,
  KitGenerationPrompt,
  KitGenerationResult,
  PatternAnalysisInput,
  PatternAnalysisResult,
  SuggestionContext,
  SuggestionResult,
  GeneratedPattern,
  PatternAnalysis
} from '../ai.service';
import * as _ from 'lodash';

/**
 * Stub AI provider for development and fallback purposes
 * Generates deterministic patterns based on simple rules
 */
@Injectable({
  providedIn: 'root'
})
export class StubAIProvider implements AIProvider {
  readonly name = 'stub';

  async isAvailable(): Promise<boolean> {
    // Stub provider is always available
    return true;
  }

  async generatePattern(prompt: PatternGenerationPrompt): Promise<PatternGenerationResult> {
    // Simulate AI processing delay
    await this.delay(500 + Math.random() * 1000);

    try {
      const pattern = this.createStubPattern(prompt);

      return {
        success: true,
        pattern,
        confidence: 0.7 + Math.random() * 0.2, // 70-90% confidence
        suggestions: this.generateSuggestionTexts(prompt.style)
      };

    } catch (error) {
      return {
        success: false,
        pattern: null,
        error: 'Stub pattern generation failed',
        confidence: 0
      };
    }
  }

  async generateKit(prompt: KitGenerationPrompt): Promise<KitGenerationResult> {
    await this.delay(800 + Math.random() * 1200);

    return {
      success: true,
      kit: {
        name: `AI Generated ${prompt.style} Kit`,
        description: `A ${prompt.mood} ${prompt.style} drum kit with AI-curated samples`,
        style: prompt.style,
        samples: prompt.instruments.map(instrument => ({
          instrument,
          url: `/assets/kits/ai-generated/${prompt.style}/${instrument}.wav`,
          characteristics: this.getInstrumentCharacteristics(instrument, prompt.mood)
        }))
      },
      confidence: 0.75,
      error: undefined
    };
  }

  async analyzePattern(input: PatternAnalysisInput): Promise<PatternAnalysisResult> {
    await this.delay(300 + Math.random() * 500);

    try {
      const analysis = this.createStubAnalysis(input);

      return {
        success: true,
        analysis,
        error: undefined
      };

    } catch (error) {
      return {
        success: false,
        analysis: null,
        error: 'Stub pattern analysis failed'
      };
    }
  }

  async generateSuggestions(context: SuggestionContext): Promise<SuggestionResult> {
    await this.delay(600 + Math.random() * 800);

    try {
      const suggestions = this.createStubSuggestions(context);

      return {
        success: true,
        suggestions,
        error: undefined
      };

    } catch (error) {
      return {
        success: false,
        suggestions: [],
        error: 'Stub suggestion generation failed'
      };
    }
  }

  /**
   * Create a stub pattern based on style and complexity
   */
  private createStubPattern(prompt: PatternGenerationPrompt): GeneratedPattern {
    const { style, patternLength, instruments, complexity, bpm } = prompt;

    const tracks = instruments.map(instrument => {
      const steps = this.generateStepsForInstrument(instrument, patternLength, style, complexity);
      return { instrument, steps };
    });

    return {
      tracks,
      metadata: {
        style,
        bpm,
        confidence: 0.8,
        description: `AI-generated ${style} pattern with ${complexity} complexity`
      }
    };
  }

  /**
   * Generate steps for a specific instrument
   */
  private generateStepsForInstrument(
    instrument: string,
    length: number,
    style: string,
    complexity: 'simple' | 'medium' | 'complex'
  ) {
    const steps = [];
    const patterns = this.getInstrumentPatterns(instrument, style);
    const selectedPattern = patterns[Math.floor(Math.random() * patterns.length)];

    for (let i = 0; i < length; i++) {
      const isActive = selectedPattern[i % selectedPattern.length];
      const velocity = this.getVelocityForStep(instrument, i, complexity);
      const probability = complexity === 'complex' ? 80 + Math.random() * 20 : 100;

      steps.push({
        position: i,
        active: isActive,
        velocity,
        probability
      });
    }

    return steps;
  }

  /**
   * Get common patterns for different instruments and styles
   */
  private getInstrumentPatterns(instrument: string, style: string): boolean[][] {
    const patterns: Record<string, Record<string, boolean[][]>> = {
      kick: {
        'hip-hop': [
          [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
          [true, false, false, true, false, false, true, false, false, false, true, false, false, false, false, false]
        ],
        rock: [
          [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
          [true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, false]
        ],
        electronic: [
          [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false],
          [true, true, false, false, true, false, true, false, true, false, false, true, false, false, true, false]
        ]
      },
      snare: {
        'hip-hop': [
          [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
          [false, false, false, false, true, false, false, true, false, false, false, false, true, false, false, false]
        ],
        rock: [
          [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
          [false, false, true, false, true, false, false, false, false, false, true, false, true, false, false, false]
        ],
        electronic: [
          [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false],
          [false, false, true, false, true, false, true, false, false, false, true, false, true, false, true, false]
        ]
      },
      'hihat-closed': {
        'hip-hop': [
          [false, false, true, false, false, false, true, false, false, false, true, false, false, false, true, false],
          [true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, false]
        ],
        rock: [
          [true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true],
          [true, false, true, false, true, false, true, false, true, false, true, false, true, false, true, false]
        ],
        electronic: [
          [false, false, true, false, false, false, true, false, false, false, true, false, false, false, true, false],
          [true, false, false, true, false, true, false, true, false, true, false, true, false, true, false, true]
        ]
      }
    };

    const instrumentPatterns = patterns[instrument];
    if (!instrumentPatterns) {
      // Default pattern for unknown instruments
      return [[false, false, true, false, false, false, true, false, false, false, true, false, false, false, true, false]];
    }

    const stylePatterns = instrumentPatterns[style];
    if (!stylePatterns) {
      // Return first available style for this instrument
      return Object.values(instrumentPatterns)[0];
    }

    return stylePatterns;
  }

  /**
   * Calculate velocity for a step
   */
  private getVelocityForStep(instrument: string, position: number, complexity: 'simple' | 'medium' | 'complex'): number {
    const baseVelocity = {
      kick: 110,
      snare: 100,
      'hihat-closed': 80,
      'hihat-open': 90,
      crash: 120,
      ride: 85
    }[instrument] || 90;

    let velocity = baseVelocity;

    // Add complexity-based variation
    if (complexity === 'medium') {
      velocity += (Math.random() - 0.5) * 20;
    } else if (complexity === 'complex') {
      velocity += (Math.random() - 0.5) * 40;
    }

    // Add accent on strong beats
    if (position % 4 === 0) {
      velocity += 10;
    }

    return Math.max(30, Math.min(127, Math.round(velocity)));
  }

  /**
   * Create stub pattern analysis
   */
  private createStubAnalysis(input: PatternAnalysisInput): PatternAnalysis {
    const density = this.calculatePatternDensity(input.tracks);
    const complexity = this.determineComplexity(density, input.tracks);
    const detectedStyle = input.style || this.detectStyle(input.tracks);

    return {
      detectedStyle,
      complexity,
      groove: 'straight', // Simplified for stub
      density,
      polyrhythm: this.detectPolyrhythm(input.tracks),
      characteristics: this.getPatternCharacteristics(input.tracks),
      recommendations: this.generateRecommendations(complexity, density)
    };
  }

  /**
   * Calculate pattern density (percentage of active steps)
   */
  private calculatePatternDensity(tracks: Array<{ instrument: string; steps: boolean[] }>): number {
    const totalSteps = tracks.reduce((sum, track) => sum + track.steps.length, 0);
    const activeSteps = tracks.reduce((sum, track) => sum + track.steps.filter(Boolean).length, 0);

    return totalSteps > 0 ? activeSteps / totalSteps : 0;
  }

  /**
   * Determine pattern complexity
   */
  private determineComplexity(density: number, tracks: Array<{ instrument: string; steps: boolean[] }>): 'simple' | 'medium' | 'complex' {
    if (density < 0.3) return 'simple';
    if (density < 0.6) return 'medium';
    return 'complex';
  }

  /**
   * Simple style detection based on patterns
   */
  private detectStyle(tracks: Array<{ instrument: string; steps: boolean[] }>): string {
    // Simplified style detection
    const kickTrack = tracks.find(t => t.instrument === 'kick');
    if (kickTrack) {
      const activeSteps = kickTrack.steps.filter(Boolean).length;
      if (activeSteps <= 4) return 'hip-hop';
      if (activeSteps >= 8) return 'electronic';
      return 'rock';
    }
    return 'unknown';
  }

  /**
   * Detect polyrhythmic patterns
   */
  private detectPolyrhythm(tracks: Array<{ instrument: string; steps: boolean[] }>): boolean {
    // Simplified polyrhythm detection
    const trackLengths = tracks.map(t => t.steps.length);
    const uniqueLengths = new Set(trackLengths);
    return uniqueLengths.size > 1;
  }

  /**
   * Get pattern characteristics
   */
  private getPatternCharacteristics(tracks: Array<{ instrument: string; steps: boolean[] }>): string[] {
    const characteristics = [];
    const density = this.calculatePatternDensity(tracks);

    if (density < 0.2) characteristics.push('Sparse');
    if (density > 0.7) characteristics.push('Dense');

    const kickTrack = tracks.find(t => t.instrument === 'kick');
    if (kickTrack && kickTrack.steps[0]) {
      characteristics.push('Strong downbeat');
    }

    const snareTrack = tracks.find(t => t.instrument === 'snare');
    if (snareTrack && snareTrack.steps[4]) {
      characteristics.push('Backbeat emphasis');
    }

    return characteristics;
  }

  /**
   * Generate recommendations
   */
  private generateRecommendations(complexity: string, density: number): string[] {
    const recommendations = [];

    if (complexity === 'simple') {
      recommendations.push('Try adding ghost notes for more groove');
      recommendations.push('Consider adding hi-hat variations');
    }

    if (density < 0.3) {
      recommendations.push('Add more percussion elements');
      recommendations.push('Try fill patterns between sections');
    }

    if (density > 0.8) {
      recommendations.push('Consider simplifying for better groove');
      recommendations.push('Try removing some elements for breathing room');
    }

    return recommendations;
  }

  /**
   * Create stub suggestions
   */
  private createStubSuggestions(context: SuggestionContext): any[] {
    return [
      {
        type: 'variation',
        description: 'Add syncopated kick pattern',
        pattern: this.createStubPattern({
          style: context.style,
          bpm: context.currentPattern.bpm,
          patternLength: 16,
          instruments: ['kick', 'snare', 'hihat-closed'],
          complexity: 'medium'
        }),
        confidence: 0.85
      },
      {
        type: 'fill',
        description: 'Tom-based fill pattern',
        pattern: this.createStubPattern({
          style: context.style,
          bpm: context.currentPattern.bpm,
          patternLength: 4,
          instruments: ['tom-high', 'tom-mid', 'tom-low'],
          complexity: 'complex'
        }),
        confidence: 0.75
      }
    ];
  }

  /**
   * Get instrument characteristics based on mood
   */
  private getInstrumentCharacteristics(instrument: string, mood: string): string[] {
    const characteristics: Record<string, string[]> = {
      dark: ['Deep', 'Resonant', 'Atmospheric'],
      bright: ['Crisp', 'Clear', 'Punchy'],
      aggressive: ['Hard-hitting', 'Distorted', 'Compressed'],
      mellow: ['Soft', 'Warm', 'Smooth']
    };

    return characteristics[mood] || ['Balanced', 'Natural', 'Versatile'];
  }

  /**
   * Generate suggestion texts
   */
  private generateSuggestionTexts(style: string): string[] {
    const suggestions: Record<string, string[]> = {
      'hip-hop': [
        'Try adding swing to the hi-hats',
        'Consider ghost snares for more groove',
        'Add some kick variations on off-beats'
      ],
      rock: [
        'Try a more driving hi-hat pattern',
        'Add crash accents on strong beats',
        'Consider tom fills between sections'
      ],
      electronic: [
        'Experiment with different kick patterns',
        'Add some rhythmic delays',
        'Try layering percussion elements'
      ]
    };

    return suggestions[style] || [
      'Experiment with different velocities',
      'Try adding some rhythmic variations',
      'Consider different instrument combinations'
    ];
  }

  /**
   * Simulate async delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}