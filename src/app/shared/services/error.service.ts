import { Injectable, signal } from '@angular/core';

export interface ErrorMessage {
  id: string;
  message: string;
  type: 'error' | 'warning' | 'info';
  timestamp: Date;
  dismissed: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ErrorService {
  private readonly _errors = signal<ErrorMessage[]>([]);
  private errorIdCounter = 0;

  readonly errors = this._errors.asReadonly();

  /**
   * Show an error message
   */
  showError(message: string): void {
    this.addError(message, 'error');
  }

  /**
   * Show a warning message
   */
  showWarning(message: string): void {
    this.addError(message, 'warning');
  }

  /**
   * Show an info message
   */
  showInfo(message: string): void {
    this.addError(message, 'info');
  }

  /**
   * Add an error to the list
   */
  private addError(message: string, type: ErrorMessage['type']): void {
    const error: ErrorMessage = {
      id: `error-${++this.errorIdCounter}`,
      message,
      type,
      timestamp: new Date(),
      dismissed: false
    };

    this._errors.update(errors => [...errors, error]);

    // Auto-dismiss info messages after 5 seconds
    if (type === 'info') {
      setTimeout(() => this.dismissError(error.id), 5000);
    }
  }

  /**
   * Dismiss an error
   */
  dismissError(errorId: string): void {
    this._errors.update(errors =>
      errors.map(error =>
        error.id === errorId
          ? { ...error, dismissed: true }
          : error
      )
    );

    // Remove dismissed errors after animation
    setTimeout(() => {
      this._errors.update(errors =>
        errors.filter(error => error.id !== errorId)
      );
    }, 300);
  }

  /**
   * Clear all errors
   */
  clearAll(): void {
    this._errors.set([]);
  }
}