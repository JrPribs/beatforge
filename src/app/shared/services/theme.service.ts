import { Injectable, signal, computed, effect, DOCUMENT, inject } from '@angular/core';

export type ThemeMode = 'light' | 'dark' | 'auto';
export type ColorScheme = 'default' | 'high-contrast' | 'colorblind-friendly';
export type ReducedMotion = 'auto' | 'reduce' | 'no-preference';

export interface ThemeConfig {
  mode: ThemeMode;
  colorScheme: ColorScheme;
  reducedMotion: ReducedMotion;
  fontSize: number; // Scale factor: 0.8 - 1.5
  compactMode: boolean;
}

export interface AccessibilitySettings {
  highContrast: boolean;
  reducedMotion: boolean;
  largeText: boolean;
  screenReaderOptimized: boolean;
  focusIndicators: 'default' | 'enhanced';
  keyboardNavigation: boolean;
}

const DEFAULT_THEME_CONFIG: ThemeConfig = {
  mode: 'dark',
  colorScheme: 'default',
  reducedMotion: 'auto',
  fontSize: 1.0,
  compactMode: false
};

const DEFAULT_ACCESSIBILITY_SETTINGS: AccessibilitySettings = {
  highContrast: false,
  reducedMotion: false,
  largeText: false,
  screenReaderOptimized: false,
  focusIndicators: 'default',
  keyboardNavigation: true
};

/**
 * Theme service for managing application appearance and accessibility settings
 *
 * Features:
 * - Dark/light mode with system preference detection
 * - High contrast and colorblind-friendly themes
 * - Reduced motion preferences
 * - Font size scaling
 * - Compact mode for smaller screens
 * - WCAG AA accessibility compliance
 * - Persistent settings storage
 */
@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly STORAGE_KEY = 'beatforge-theme-config';
  private readonly ACCESSIBILITY_STORAGE_KEY = 'beatforge-accessibility-settings';

  // Core theme state
  private readonly _themeConfig = signal<ThemeConfig>(this.loadThemeConfig());
  private readonly _accessibilitySettings = signal<AccessibilitySettings>(this.loadAccessibilitySettings());

  // System preferences
  private readonly _systemPrefersDark = signal(this.detectSystemDarkMode());
  private readonly _systemPrefersReducedMotion = signal(this.detectSystemReducedMotion());

  // Public readonly signals
  readonly themeConfig = this._themeConfig.asReadonly();
  readonly accessibilitySettings = this._accessibilitySettings.asReadonly();
  readonly systemPrefersDark = this._systemPrefersDark.asReadonly();
  readonly systemPrefersReducedMotion = this._systemPrefersReducedMotion.asReadonly();

  // Computed theme state
  readonly isDarkMode = computed(() => {
    const config = this.themeConfig();
    return config.mode === 'dark' || (config.mode === 'auto' && this.systemPrefersDark());
  });

  readonly isHighContrast = computed(() =>
    this.accessibilitySettings().highContrast || this.themeConfig().colorScheme === 'high-contrast'
  );

  readonly shouldReduceMotion = computed(() => {
    const config = this.themeConfig();
    const accessibility = this.accessibilitySettings();

    return accessibility.reducedMotion ||
           config.reducedMotion === 'reduce' ||
           (config.reducedMotion === 'auto' && this.systemPrefersReducedMotion());
  });

  readonly currentFontSize = computed(() => this.themeConfig().fontSize);

  readonly isCompactMode = computed(() => this.themeConfig().compactMode);

  // CSS custom property values
  readonly cssVariables = computed(() => {
    const isDark = this.isDarkMode();
    const isHighContrast = this.isHighContrast();
    const fontSize = this.currentFontSize();
    const compactMode = this.isCompactMode();

    return {
      // Color scheme
      '--color-background': isDark ? '#0f172a' : '#ffffff',
      '--color-surface': isDark ? '#1e293b' : '#f8fafc',
      '--color-surface-elevated': isDark ? '#334155' : '#e2e8f0',
      '--color-text-primary': isDark ? '#f1f5f9' : '#0f172a',
      '--color-text-secondary': isDark ? '#94a3b8' : '#475569',
      '--color-text-muted': isDark ? '#64748b' : '#64748b',
      '--color-border': isDark ? '#374151' : '#d1d5db',
      '--color-accent': '#f97316', // Orange accent
      '--color-accent-hover': '#ea580c',
      '--color-accent-active': '#c2410c',

      // High contrast overrides
      ...(isHighContrast && {
        '--color-background': isDark ? '#000000' : '#ffffff',
        '--color-text-primary': isDark ? '#ffffff' : '#000000',
        '--color-border': isDark ? '#ffffff' : '#000000',
        '--color-accent': '#ffff00', // Yellow for high contrast
        '--color-accent-hover': '#ffff88',
      }),

      // Audio-specific colors
      '--color-audio-active': '#10b981', // Green for active audio
      '--color-audio-recording': '#ef4444', // Red for recording
      '--color-audio-muted': '#6b7280', // Gray for muted
      '--color-audio-solo': '#fbbf24', // Yellow for solo

      // Spacing and sizing
      '--spacing-unit': compactMode ? '0.75rem' : '1rem',
      '--border-radius': compactMode ? '0.25rem' : '0.5rem',
      '--font-size-scale': fontSize.toString(),

      // Animation controls
      '--animation-duration': this.shouldReduceMotion() ? '0ms' : '200ms',
      '--transition-duration': this.shouldReduceMotion() ? '0ms' : '150ms',

      // Focus indicators
      '--focus-ring-width': this.accessibilitySettings().focusIndicators === 'enhanced' ? '3px' : '2px',
      '--focus-ring-color': this.isHighContrast() ? 'currentColor' : 'var(--color-accent)',
    };
  });

  constructor() {
    this.setupSystemListeners();
    this.applyThemeToDocument();
  }

  /**
   * Update theme configuration
   */
  updateThemeConfig(updates: Partial<ThemeConfig>): void {
    this._themeConfig.update(config => ({ ...config, ...updates }));
    this.saveThemeConfig();
  }

  /**
   * Update accessibility settings
   */
  updateAccessibilitySettings(updates: Partial<AccessibilitySettings>): void {
    this._accessibilitySettings.update(settings => ({ ...settings, ...updates }));
    this.saveAccessibilitySettings();
  }

  /**
   * Toggle dark mode
   */
  toggleDarkMode(): void {
    const current = this.themeConfig().mode;
    const newMode: ThemeMode = current === 'dark' ? 'light' : 'dark';
    this.updateThemeConfig({ mode: newMode });
  }

  /**
   * Toggle high contrast mode
   */
  toggleHighContrast(): void {
    this.updateAccessibilitySettings({
      highContrast: !this.accessibilitySettings().highContrast
    });
  }

  /**
   * Toggle reduced motion
   */
  toggleReducedMotion(): void {
    this.updateAccessibilitySettings({
      reducedMotion: !this.accessibilitySettings().reducedMotion
    });
  }

  /**
   * Set font size scale
   */
  setFontScale(scale: number): void {
    const clampedScale = Math.max(0.8, Math.min(1.5, scale));
    this.updateThemeConfig({ fontSize: clampedScale });
  }

  /**
   * Toggle compact mode
   */
  toggleCompactMode(): void {
    this.updateThemeConfig({ compactMode: !this.themeConfig().compactMode });
  }

  /**
   * Reset to default settings
   */
  resetToDefaults(): void {
    this._themeConfig.set(DEFAULT_THEME_CONFIG);
    this._accessibilitySettings.set(DEFAULT_ACCESSIBILITY_SETTINGS);
    this.saveThemeConfig();
    this.saveAccessibilitySettings();
  }

  /**
   * Get presets for different use cases
   */
  getAccessibilityPresets() {
    return {
      default: DEFAULT_ACCESSIBILITY_SETTINGS,
      highContrast: {
        ...DEFAULT_ACCESSIBILITY_SETTINGS,
        highContrast: true,
        focusIndicators: 'enhanced' as const
      },
      reducedMotion: {
        ...DEFAULT_ACCESSIBILITY_SETTINGS,
        reducedMotion: true
      },
      screenReader: {
        ...DEFAULT_ACCESSIBILITY_SETTINGS,
        screenReaderOptimized: true,
        focusIndicators: 'enhanced' as const,
        keyboardNavigation: true
      },
      lowVision: {
        ...DEFAULT_ACCESSIBILITY_SETTINGS,
        highContrast: true,
        largeText: true,
        focusIndicators: 'enhanced' as const
      }
    };
  }

  /**
   * Apply accessibility preset
   */
  applyAccessibilityPreset(preset: keyof ReturnType<typeof this.getAccessibilityPresets>): void {
    const presets = this.getAccessibilityPresets();
    this._accessibilitySettings.set(presets[preset]);
    this.saveAccessibilitySettings();
  }

  /**
   * Setup system preference listeners
   */
  private setupSystemListeners(): void {
    if (typeof window === 'undefined') return;

    // Dark mode preference listener
    const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    darkModeQuery.addEventListener('change', (e) => {
      this._systemPrefersDark.set(e.matches);
    });

    // Reduced motion preference listener
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionQuery.addEventListener('change', (e) => {
      this._systemPrefersReducedMotion.set(e.matches);
    });

    // Apply theme changes to document
    effect(() => {
      this.applyThemeToDocument();
    });
  }

  /**
   * Apply theme to document
   */
  private applyThemeToDocument(): void {
    if (!this.document?.documentElement) return;

    const root = this.document.documentElement;
    const variables = this.cssVariables();

    // Apply CSS custom properties
    Object.entries(variables).forEach(([property, value]) => {
      root.style.setProperty(property, value);
    });

    // Apply theme classes
    root.classList.toggle('dark', this.isDarkMode());
    root.classList.toggle('high-contrast', this.isHighContrast());
    root.classList.toggle('reduced-motion', this.shouldReduceMotion());
    root.classList.toggle('compact', this.isCompactMode());
    root.classList.toggle('large-text', this.accessibilitySettings().largeText);

    // Set data attributes for CSS targeting
    root.setAttribute('data-theme', this.isDarkMode() ? 'dark' : 'light');
    root.setAttribute('data-contrast', this.isHighContrast() ? 'high' : 'normal');
    root.setAttribute('data-motion', this.shouldReduceMotion() ? 'reduced' : 'normal');
  }

  /**
   * Detect system dark mode preference
   */
  private detectSystemDarkMode(): boolean {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  /**
   * Detect system reduced motion preference
   */
  private detectSystemReducedMotion(): boolean {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /**
   * Load theme configuration from storage
   */
  private loadThemeConfig(): ThemeConfig {
    if (typeof window === 'undefined') return DEFAULT_THEME_CONFIG;

    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        return { ...DEFAULT_THEME_CONFIG, ...parsed };
      }
    } catch (error) {
      console.warn('Failed to load theme config from storage:', error);
    }

    return DEFAULT_THEME_CONFIG;
  }

  /**
   * Save theme configuration to storage
   */
  private saveThemeConfig(): void {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.themeConfig()));
    } catch (error) {
      console.warn('Failed to save theme config to storage:', error);
    }
  }

  /**
   * Load accessibility settings from storage
   */
  private loadAccessibilitySettings(): AccessibilitySettings {
    if (typeof window === 'undefined') return DEFAULT_ACCESSIBILITY_SETTINGS;

    try {
      const stored = localStorage.getItem(this.ACCESSIBILITY_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        return { ...DEFAULT_ACCESSIBILITY_SETTINGS, ...parsed };
      }
    } catch (error) {
      console.warn('Failed to load accessibility settings from storage:', error);
    }

    return DEFAULT_ACCESSIBILITY_SETTINGS;
  }

  /**
   * Save accessibility settings to storage
   */
  private saveAccessibilitySettings(): void {
    if (typeof window === 'undefined') return;

    try {
      localStorage.setItem(this.ACCESSIBILITY_STORAGE_KEY, JSON.stringify(this.accessibilitySettings()));
    } catch (error) {
      console.warn('Failed to save accessibility settings to storage:', error);
    }
  }
}