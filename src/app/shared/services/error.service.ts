import { Injectable, signal, computed } from '@angular/core';
import * as _ from 'lodash';

export interface ErrorMessage {
  id: string;
  type: 'error' | 'warning' | 'info' | 'success';
  title: string;
  message: string;
  timestamp: number;
  duration?: number; // Auto-dismiss after this many milliseconds
  dismissible: boolean;
  action?: {
    label: string;
    handler: () => void;
  };
  metadata?: Record<string, any>;
}

export interface ErrorServiceConfig {
  maxMessages: number;
  defaultDuration: number;
  enableConsoleLogging: boolean;
  enableAnalytics: boolean;
}

const DEFAULT_CONFIG: ErrorServiceConfig = {
  maxMessages: 10,
  defaultDuration: 5000, // 5 seconds
  enableConsoleLogging: true,
  enableAnalytics: false
};

const ERROR_TYPES = {
  AUDIO_CONTEXT: 'audio_context',
  FILE_LOAD: 'file_load',
  EXPORT: 'export',
  STORAGE: 'storage',
  NETWORK: 'network',
  VALIDATION: 'validation',
  PERMISSION: 'permission',
  BROWSER_SUPPORT: 'browser_support'
} as const;

@Injectable({
  providedIn: 'root'
})
export class ErrorService {
  // Service configuration
  private readonly _config = signal<ErrorServiceConfig>(DEFAULT_CONFIG);

  // Error state
  private readonly _messages = signal<ErrorMessage[]>([]);
  private readonly _isVisible = signal(false);

  // Read-only accessors
  readonly config = this._config.asReadonly();
  readonly messages = this._messages.asReadonly();
  readonly isVisible = this._isVisible.asReadonly();

  // Computed values
  readonly hasMessages = computed(() => this.messages().length > 0);
  readonly errorCount = computed(() => this.messages().filter(m => m.type === 'error').length);
  readonly warningCount = computed(() => this.messages().filter(m => m.type === 'warning').length);
  readonly latestMessage = computed(() => {
    const messages = this.messages();
    return messages.length > 0 ? messages[messages.length - 1] : null;
  });

  // Auto-dismiss timers
  private dismissTimers = new Map<string, number>();

  constructor() {
    // Auto-show when new errors arrive
    this._messages.subscribe((messages) => {
      if (messages.length > 0 && !this.isVisible()) {
        this.show();
      }
    });
  }

  /**
   * Show an error message
   */
  showError(message: string, title?: string, action?: ErrorMessage['action']): string {
    return this.addMessage({
      type: 'error',
      title: title || 'Error',
      message,
      dismissible: true,
      action
    });
  }

  /**
   * Show a warning message
   */
  showWarning(message: string, title?: string, action?: ErrorMessage['action']): string {
    return this.addMessage({
      type: 'warning',
      title: title || 'Warning',
      message,
      dismissible: true,
      action
    });
  }

  /**
   * Show an info message
   */
  showInfo(message: string, title?: string, duration?: number): string {
    return this.addMessage({
      type: 'info',
      title: title || 'Information',
      message,
      dismissible: true,
      duration
    });
  }

  /**
   * Show a success message
   */
  showSuccess(message: string, title?: string, duration?: number): string {
    return this.addMessage({
      type: 'success',
      title: title || 'Success',
      message,
      dismissible: true,
      duration: duration || 3000
    });
  }

  /**
   * Handle audio context errors
   */
  handleAudioContextError(error: Error, context?: string): string {
    const message = this.formatAudioContextError(error);
    const action = this.createRetryAction(() => {
      // Attempt to resume audio context
      if ('AudioContext' in window) {
        const audioContext = new AudioContext();
        audioContext.resume();
      }
    });

    return this.addMessage({
      type: 'error',
      title: 'Audio System Error',
      message,
      dismissible: true,
      action,
      metadata: { errorType: ERROR_TYPES.AUDIO_CONTEXT, context }
    });
  }

  /**
   * Handle file loading errors
   */
  handleFileLoadError(fileName: string, error: Error): string {
    const message = `Failed to load file "${fileName}": ${error.message}`;

    return this.addMessage({
      type: 'error',
      title: 'File Load Error',
      message,
      dismissible: true,
      metadata: { errorType: ERROR_TYPES.FILE_LOAD, fileName }
    });
  }

  /**
   * Handle export errors
   */
  handleExportError(format: string, error: Error): string {
    const message = `Failed to export as ${format.toUpperCase()}: ${error.message}`;
    const action = this.createRetryAction(() => {
      // Could trigger retry logic here
      console.log('Retry export requested');
    });

    return this.addMessage({
      type: 'error',
      title: 'Export Failed',
      message,
      dismissible: true,
      action,
      metadata: { errorType: ERROR_TYPES.EXPORT, format }
    });
  }

  /**
   * Handle storage errors
   */
  handleStorageError(operation: string, error: Error): string {
    const message = this.formatStorageError(operation, error);

    return this.addMessage({
      type: 'error',
      title: 'Storage Error',
      message,
      dismissible: true,
      metadata: { errorType: ERROR_TYPES.STORAGE, operation }
    });
  }

  /**
   * Handle network errors
   */
  handleNetworkError(url: string, error: Error): string {
    const message = `Network request failed: ${error.message}`;

    return this.addMessage({
      type: 'error',
      title: 'Network Error',
      message,
      dismissible: true,
      metadata: { errorType: ERROR_TYPES.NETWORK, url }
    });
  }

  /**
   * Handle validation errors
   */
  handleValidationError(field: string, message: string): string {
    return this.addMessage({
      type: 'warning',
      title: 'Validation Error',
      message: `${field}: ${message}`,
      dismissible: true,
      duration: 4000,
      metadata: { errorType: ERROR_TYPES.VALIDATION, field }
    });
  }

  /**
   * Handle permission errors
   */
  handlePermissionError(permission: string, action: string): string {
    const message = `Permission denied: Cannot ${action}. Please grant ${permission} permission.`;

    return this.addMessage({
      type: 'warning',
      title: 'Permission Required',
      message,
      dismissible: true,
      metadata: { errorType: ERROR_TYPES.PERMISSION, permission, action }
    });
  }

  /**
   * Handle browser support errors
   */
  handleBrowserSupportError(feature: string, requirement: string): string {
    const message = `Your browser doesn't support ${feature}. ${requirement}`;

    return this.addMessage({
      type: 'error',
      title: 'Browser Compatibility',
      message,
      dismissible: true,
      metadata: { errorType: ERROR_TYPES.BROWSER_SUPPORT, feature }
    });
  }

  /**
   * Add a generic message
   */
  private addMessage(messageData: Omit<ErrorMessage, 'id' | 'timestamp'>): string {
    const messageId = this.generateMessageId();
    const duration = messageData.duration ?? this.config().defaultDuration;

    const message: ErrorMessage = {
      id: messageId,
      timestamp: Date.now(),
      duration,
      ...messageData
    };

    // Add to messages array
    this._messages.update(messages => {
      const newMessages = [...messages, message];

      // Enforce max messages limit
      const maxMessages = this.config().maxMessages;
      if (newMessages.length > maxMessages) {
        const removeCount = newMessages.length - maxMessages;
        const removed = newMessages.splice(0, removeCount);

        // Clear timers for removed messages
        removed.forEach(msg => this.clearDismissTimer(msg.id));
      }

      return newMessages;
    });

    // Log to console if enabled
    if (this.config().enableConsoleLogging) {
      this.logToConsole(message);
    }

    // Set auto-dismiss timer if duration is specified
    if (duration && duration > 0) {
      this.setDismissTimer(messageId, duration);
    }

    return messageId;
  }

  /**
   * Dismiss a specific message
   */
  dismissMessage(messageId: string): void {
    this._messages.update(messages =>
      messages.filter(message => message.id !== messageId)
    );

    this.clearDismissTimer(messageId);
  }

  /**
   * Dismiss all messages
   */
  dismissAllMessages(): void {
    this._messages.set([]);
    this.clearAllDismissTimers();
  }

  /**
   * Dismiss messages by type
   */
  dismissMessagesByType(type: ErrorMessage['type']): void {
    const messagesToRemove = this.messages().filter(msg => msg.type === type);

    this._messages.update(messages =>
      messages.filter(message => message.type !== type)
    );

    messagesToRemove.forEach(msg => this.clearDismissTimer(msg.id));
  }

  /**
   * Show the error panel
   */
  show(): void {
    this._isVisible.set(true);
  }

  /**
   * Hide the error panel
   */
  hide(): void {
    this._isVisible.set(false);
  }

  /**
   * Toggle the error panel visibility
   */
  toggle(): void {
    this._isVisible.update(visible => !visible);
  }

  /**
   * Update service configuration
   */
  updateConfig(updates: Partial<ErrorServiceConfig>): void {
    this._config.update(current => ({ ...current, ...updates }));
  }

  /**
   * Get error statistics
   */
  getStatistics() {
    return computed(() => {
      const messages = this.messages();
      const typeCount = _.countBy(messages, 'type');

      return {
        total: messages.length,
        errors: typeCount.error || 0,
        warnings: typeCount.warning || 0,
        info: typeCount.info || 0,
        success: typeCount.success || 0,
        oldest: messages.length > 0 ? messages[0].timestamp : null,
        newest: messages.length > 0 ? messages[messages.length - 1].timestamp : null
      };
    });
  }

  /**
   * Generate unique message ID
   */
  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Set auto-dismiss timer
   */
  private setDismissTimer(messageId: string, duration: number): void {
    const timerId = window.setTimeout(() => {
      this.dismissMessage(messageId);
    }, duration);

    this.dismissTimers.set(messageId, timerId);
  }

  /**
   * Clear dismiss timer
   */
  private clearDismissTimer(messageId: string): void {
    const timerId = this.dismissTimers.get(messageId);
    if (timerId) {
      clearTimeout(timerId);
      this.dismissTimers.delete(messageId);
    }
  }

  /**
   * Clear all dismiss timers
   */
  private clearAllDismissTimers(): void {
    this.dismissTimers.forEach(timerId => clearTimeout(timerId));
    this.dismissTimers.clear();
  }

  /**
   * Create a retry action
   */
  private createRetryAction(handler: () => void): ErrorMessage['action'] {
    return {
      label: 'Retry',
      handler
    };
  }

  /**
   * Format audio context error messages
   */
  private formatAudioContextError(error: Error): string {
    if (error.name === 'NotAllowedError') {
      return 'Audio playback blocked by browser. Please click to enable audio.';
    }

    if (error.name === 'NotSupportedError') {
      return 'Your browser doesn\'t support the required audio features.';
    }

    return `Audio system error: ${error.message}`;
  }

  /**
   * Format storage error messages
   */
  private formatStorageError(operation: string, error: Error): string {
    if (error.name === 'QuotaExceededError') {
      return `Storage quota exceeded. Cannot ${operation}. Please free up space.`;
    }

    if (error.name === 'SecurityError') {
      return `Storage access denied. Cannot ${operation} in private browsing mode.`;
    }

    return `Storage error during ${operation}: ${error.message}`;
  }

  /**
   * Log message to console
   */
  private logToConsole(message: ErrorMessage): void {
    const logData = {
      type: message.type,
      title: message.title,
      message: message.message,
      timestamp: new Date(message.timestamp).toISOString(),
      metadata: message.metadata
    };

    switch (message.type) {
      case 'error':
        console.error('[BeatForge Error]', logData);
        break;
      case 'warning':
        console.warn('[BeatForge Warning]', logData);
        break;
      case 'info':
        console.info('[BeatForge Info]', logData);
        break;
      case 'success':
        console.log('[BeatForge Success]', logData);
        break;
    }
  }
}