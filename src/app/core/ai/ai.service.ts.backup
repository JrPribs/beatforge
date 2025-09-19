import { Injectable, inject, signal, computed, InjectionToken } from '@angular/core';
import { ErrorService } from '../../shared/services/error.service';
import * as _ from 'lodash';

// AI Provider interface
export interface AIProvider {
  name: string;
  isAvailable(): Promise<boolean>;
  generatePattern(prompt: PatternGenerationPrompt): Promise<PatternGenerationResult>;
  generateKit(prompt: KitGenerationPrompt): Promise<KitGenerationResult>;
  analyzePattern(pattern: PatternAnalysisInput): Promise<PatternAnalysisResult>;
  generateSuggestions(context: SuggestionContext): Promise<SuggestionResult>;
}

// Pattern generation types
export interface PatternGenerationPrompt {
  style: string; // e.g., "hip-hop", "rock", "electronic"
  bpm: number;
  patternLength: number; // number of steps
  instruments: string[]; // e.g., ["kick", "snare", "hihat"]
  complexity: 'simple' | 'medium' | 'complex';
  groove?: string; // e.g., "straight", "swing", "shuffle"
  description?: string; // natural language description
}

export interface PatternGenerationResult {
  success: boolean;
  pattern: GeneratedPattern | null;
  error?: string;
  confidence: number; // 0-1
  suggestions?: string[];
}

export interface GeneratedPattern {
  tracks: Array<{
    instrument: string;
    steps: Array<{
      position: number;
      active: boolean;
      velocity: number;
      probability?: number;
    }>;
  }>;
  metadata: {
    style: string;
    bpm: number;
    confidence: number;
    description?: string;
  };
}

// Kit generation types
export interface KitGenerationPrompt {
  style: string;
  mood: string; // e.g., "dark", "bright", "aggressive", "mellow"
  instruments: string[];
  description?: string;
}

export interface KitGenerationResult {
  success: boolean;
  kit: GeneratedKit | null;
  error?: string;
  confidence: number;
}

export interface GeneratedKit {
  name: string;
  description: string;
  style: string;
  samples: Array<{
    instrument: string;
    url: string;
    characteristics: string[];
  }>;
}

// Pattern analysis types
export interface PatternAnalysisInput {
  tracks: Array<{
    instrument: string;
    steps: boolean[];
  }>;
  bpm: number;
  style?: string;
}

export interface PatternAnalysisResult {
  success: boolean;
  analysis: PatternAnalysis | null;
  error?: string;
}

export interface PatternAnalysis {
  detectedStyle: string;
  complexity: 'simple' | 'medium' | 'complex';
  groove: string;
  recommendations: string[];
  density: number; // 0-1
  polyrhythm: boolean;
  characteristics: string[];
}

// Suggestion types
export interface SuggestionContext {
  currentPattern: PatternAnalysisInput;
  style: string;
  userGoal?: string; // e.g., "make it more interesting", "add fills"
}

export interface SuggestionResult {
  success: boolean;
  suggestions: PatternSuggestion[];
  error?: string;
}

export interface PatternSuggestion {
  type: 'variation' | 'fill' | 'breakdown' | 'buildup' | 'effect';
  description: string;
  pattern: GeneratedPattern;
  confidence: number;
}

// Service configuration
export interface AIServiceConfig {
  defaultProvider: string;
  fallbackProvider?: string;
  enableAnalytics: boolean;
  cacheResults: boolean;
  cacheDuration: number; // milliseconds
}

// Injection token for AI providers
export const AI_PROVIDERS = new InjectionToken<AIProvider[]>('AI_PROVIDERS');

const DEFAULT_CONFIG: AIServiceConfig = {
  defaultProvider: 'stub',
  fallbackProvider: 'pattern-generator',
  enableAnalytics: false,
  cacheResults: true,
  cacheDuration: 5 * 60 * 1000 // 5 minutes
};

@Injectable({
  providedIn: 'root'
})
export class AIService {
  private readonly errorService = inject(ErrorService);
  private readonly providers = inject(AI_PROVIDERS, { optional: true }) || [];

  // Service state
  private readonly _config = signal<AIServiceConfig>(DEFAULT_CONFIG);
  private readonly _isProcessing = signal(false);
  private readonly _lastResult = signal<any>(null);
  private readonly _availableProviders = signal<string[]>([]);

  // Result cache
  private readonly resultCache = new Map<string, { result: any; timestamp: number }>();

  // Read-only accessors
  readonly config = this._config.asReadonly();
  readonly isProcessing = this._isProcessing.asReadonly();
  readonly lastResult = this._lastResult.asReadonly();
  readonly availableProviders = this._availableProviders.asReadonly();

  // Computed values
  readonly canGeneratePattern = computed(() =>
    this.availableProviders().length > 0 && !this.isProcessing()
  );

  readonly hasAvailableProviders = computed(() =>
    this.availableProviders().length > 0
  );

  constructor() {
    this.initializeProviders();
  }

  /**
   * Initialize and check available providers
   */
  private async initializeProviders(): Promise<void> {
    const available: string[] = [];

    for (const provider of this.providers) {
      try {
        if (await provider.isAvailable()) {
          available.push(provider.name);
        }
      } catch (error) {
        console.warn(`Provider ${provider.name} initialization failed:`, error);
      }
    }

    this._availableProviders.set(available);
  }

  /**
   * Get provider by name
   */
  private getProvider(name: string): AIProvider | null {
    return this.providers.find(p => p.name === name) || null;
  }

  /**
   * Get default provider
   */
  private getDefaultProvider(): AIProvider | null {
    const config = this.config();
    const provider = this.getProvider(config.defaultProvider);

    if (provider) return provider;

    // Try fallback
    if (config.fallbackProvider) {
      return this.getProvider(config.fallbackProvider);
    }

    // Return first available provider
    return this.providers[0] || null;
  }

  /**
   * Generate cache key
   */
  private generateCacheKey(type: string, input: any): string {
    return `${type}_${JSON.stringify(input)}`;
  }

  /**
   * Get cached result
   */
  private getCachedResult<T>(key: string): T | null {
    if (!this.config().cacheResults) return null;

    const cached = this.resultCache.get(key);
    if (!cached) return null;

    const isExpired = Date.now() - cached.timestamp > this.config().cacheDuration;
    if (isExpired) {
      this.resultCache.delete(key);
      return null;
    }

    return cached.result;
  }

  /**
   * Cache result
   */
  private cacheResult(key: string, result: any): void {
    if (!this.config().cacheResults) return;

    this.resultCache.set(key, {
      result,
      timestamp: Date.now()
    });

    // Clean up old cache entries
    this.cleanupCache();
  }

  /**
   * Clean up expired cache entries
   */
  private cleanupCache(): void {
    const now = Date.now();
    const maxAge = this.config().cacheDuration;

    for (const [key, value] of this.resultCache.entries()) {
      if (now - value.timestamp > maxAge) {
        this.resultCache.delete(key);
      }
    }
  }

  /**
   * Generate drum pattern using AI
   */
  async generatePattern(prompt: PatternGenerationPrompt): Promise<PatternGenerationResult> {
    if (this.isProcessing()) {
      throw new Error('AI service is already processing a request');
    }

    // Check cache
    const cacheKey = this.generateCacheKey('pattern', prompt);
    const cached = this.getCachedResult<PatternGenerationResult>(cacheKey);
    if (cached) {
      this._lastResult.set(cached);
      return cached;
    }

    this._isProcessing.set(true);

    try {
      const provider = this.getDefaultProvider();
      if (!provider) {
        throw new Error('No AI provider available');
      }

      const result = await provider.generatePattern(prompt);

      this._lastResult.set(result);
      this.cacheResult(cacheKey, result);

      return result;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Pattern generation failed';
      this.errorService.showError(`AI Pattern Generation: ${errorMessage}`);

      const failureResult: PatternGenerationResult = {
        success: false,
        pattern: null,
        error: errorMessage,
        confidence: 0
      };

      this._lastResult.set(failureResult);
      return failureResult;

    } finally {
      this._isProcessing.set(false);
    }
  }

  /**
   * Generate drum kit using AI
   */
  async generateKit(prompt: KitGenerationPrompt): Promise<KitGenerationResult> {
    if (this.isProcessing()) {
      throw new Error('AI service is already processing a request');
    }

    const cacheKey = this.generateCacheKey('kit', prompt);
    const cached = this.getCachedResult<KitGenerationResult>(cacheKey);
    if (cached) {
      this._lastResult.set(cached);
      return cached;
    }

    this._isProcessing.set(true);

    try {
      const provider = this.getDefaultProvider();
      if (!provider) {
        throw new Error('No AI provider available');
      }

      const result = await provider.generateKit(prompt);

      this._lastResult.set(result);
      this.cacheResult(cacheKey, result);

      return result;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Kit generation failed';
      this.errorService.showError(`AI Kit Generation: ${errorMessage}`);

      const failureResult: KitGenerationResult = {
        success: false,
        kit: null,
        error: errorMessage,
        confidence: 0
      };

      this._lastResult.set(failureResult);
      return failureResult;

    } finally {
      this._isProcessing.set(false);
    }
  }

  /**
   * Analyze existing pattern
   */
  async analyzePattern(pattern: PatternAnalysisInput): Promise<PatternAnalysisResult> {
    if (this.isProcessing()) {
      throw new Error('AI service is already processing a request');
    }

    const cacheKey = this.generateCacheKey('analysis', pattern);
    const cached = this.getCachedResult<PatternAnalysisResult>(cacheKey);
    if (cached) {
      this._lastResult.set(cached);
      return cached;
    }

    this._isProcessing.set(true);

    try {
      const provider = this.getDefaultProvider();
      if (!provider) {
        throw new Error('No AI provider available');
      }

      const result = await provider.analyzePattern(pattern);

      this._lastResult.set(result);
      this.cacheResult(cacheKey, result);

      return result;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Pattern analysis failed';
      this.errorService.showError(`AI Pattern Analysis: ${errorMessage}`);

      const failureResult: PatternAnalysisResult = {
        success: false,
        analysis: null,
        error: errorMessage
      };

      this._lastResult.set(failureResult);
      return failureResult;

    } finally {
      this._isProcessing.set(false);
    }
  }

  /**
   * Generate suggestions for improving a pattern
   */
  async generateSuggestions(context: SuggestionContext): Promise<SuggestionResult> {
    if (this.isProcessing()) {
      throw new Error('AI service is already processing a request');
    }

    const cacheKey = this.generateCacheKey('suggestions', context);
    const cached = this.getCachedResult<SuggestionResult>(cacheKey);
    if (cached) {
      this._lastResult.set(cached);
      return cached;
    }

    this._isProcessing.set(true);

    try {
      const provider = this.getDefaultProvider();
      if (!provider) {
        throw new Error('No AI provider available');
      }

      const result = await provider.generateSuggestions(context);

      this._lastResult.set(result);
      this.cacheResult(cacheKey, result);

      return result;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Suggestion generation failed';
      this.errorService.showError(`AI Suggestions: ${errorMessage}`);

      const failureResult: SuggestionResult = {
        success: false,
        suggestions: [],
        error: errorMessage
      };

      this._lastResult.set(failureResult);
      return failureResult;

    } finally {
      this._isProcessing.set(false);
    }
  }

  /**
   * Update service configuration
   */
  updateConfig(updates: Partial<AIServiceConfig>): void {
    this._config.update(current => ({ ...current, ...updates }));

    // Clear cache if caching was disabled
    if (updates.cacheResults === false) {
      this.resultCache.clear();
    }
  }

  /**
   * Clear result cache
   */
  clearCache(): void {
    this.resultCache.clear();
  }

  /**
   * Get service statistics
   */
  getStatistics() {
    return computed(() => ({
      availableProviders: this.availableProviders().length,
      isProcessing: this.isProcessing(),
      cacheSize: this.resultCache.size,
      lastProcessingTime: this.lastResult() ? Date.now() : null
    }));
  }

  /**
   * Check if a specific provider is available
   */
  isProviderAvailable(providerName: string): boolean {
    return this.availableProviders().includes(providerName);
  }

  /**
   * Refresh provider availability
   */
  async refreshProviders(): Promise<void> {
    await this.initializeProviders();
  }
}