// Production environment configuration
export const environment = {
  production: true,

  // Audio Engine Configuration
  audio: {
    // Web Audio API settings
    sampleRate: 44100,
    bufferSize: 1024, // Higher buffer for stability in production
    enableLatencyOptimization: true,

    // Audio processing settings
    masterVolume: 0.8,
    enableCompressor: true,
    enableLimiter: true,

    // Sample loading settings
    enablePreloading: true,
    maxCacheSize: 200 * 1024 * 1024, // 200MB cache for production
    preloadCriticalSamples: true,

    // Production audio settings
    enableAudioDebugging: false,
    logAudioEvents: false,
    showLatencyMetrics: false
  },

  // Firebase Configuration (to be configured when implementing Firebase)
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
    baseUrl: 'https://beatforge.app', // Production domain
    assetsPath: '/assets',
    kitsPath: '/assets/kits',
    samplesPath: '/assets/kits',
    enableCors: false
  },

  // Feature Flags
  features: {
    enableAdvancedMixer: true,
    enableSequencer: true,
    enableExport: true,
    enableCloudSync: false, // To be enabled with Firebase
    enableCollaboration: false, // Future feature
    enablePlugins: false // Future feature
  },

  // Performance Settings
  performance: {
    enableServiceWorker: true,
    enableAudioWorklets: true,
    enableWebAssembly: false, // For future audio processing
    maxPolyphony: 32, // Higher polyphony in production
    enableGpuAcceleration: false
  },

  // Debug Settings
  debug: {
    enableConsoleLogging: false,
    enablePerformanceMonitoring: true,
    enableErrorReporting: true,
    enableAnalytics: true,
    showDebugPanel: false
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