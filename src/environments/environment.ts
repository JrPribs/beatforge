// Development environment configuration
export const environment = {
  production: false,

  // Audio Engine Configuration
  audio: {
    // Web Audio API settings
    sampleRate: 44100,
    bufferSize: 512, // Low latency for development
    enableLatencyOptimization: true,

    // Audio processing settings
    masterVolume: 0.8,
    enableCompressor: true,
    enableLimiter: true,

    // Sample loading settings
    enablePreloading: true,
    maxCacheSize: 100 * 1024 * 1024, // 100MB cache
    preloadCriticalSamples: true,

    // Debug settings for development
    enableAudioDebugging: true,
    logAudioEvents: true,
    showLatencyMetrics: true
  },

  // Firebase Configuration (placeholder - to be configured when implementing Firebase)
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: '',
    measurementId: ''
  },

  // API Configuration
  api: {
    baseUrl: 'http://localhost:4200',
    assetsPath: '/assets',
    kitsPath: '/assets/kits',
    samplesPath: '/assets/kits',
    enableCors: true
  },

  // Feature Flags
  features: {
    enableAdvancedMixer: true,
    enableSequencer: true,
    enableExport: true,
    enableCloudSync: false, // Disabled until Firebase is configured
    enableCollaboration: false,
    enablePlugins: false
  },

  // Performance Settings
  performance: {
    enableServiceWorker: false, // Disabled in development
    enableAudioWorklets: true,
    enableWebAssembly: false, // For future audio processing
    maxPolyphony: 16,
    enableGpuAcceleration: false
  },

  // Debug Settings
  debug: {
    enableConsoleLogging: true,
    enablePerformanceMonitoring: true,
    enableErrorReporting: false, // Only in production
    enableAnalytics: false,
    showDebugPanel: true
  },

  // Theme Configuration
  theme: {
    defaultTheme: 'dark',
    enableThemeSwitch: true,
    enableCustomColors: true,
    enableAnimations: true,
    reducedMotionRespect: true
  }
};