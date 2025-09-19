import { Injectable, signal, computed } from '@angular/core';
import * as _ from 'lodash';

export interface HistoryAction<T = any> {
  id: string;
  type: string;
  description: string;
  timestamp: number;
  undoData: T;
  redoData: T;
  metadata?: Record<string, any>;
}

export interface HistoryState {
  actions: HistoryAction[];
  currentIndex: number;
  maxSize: number;
}

const DEFAULT_MAX_HISTORY_SIZE = 50;
const HISTORY_CLEANUP_THRESHOLD = 100; // Clean up when we exceed this

@Injectable({
  providedIn: 'root'
})
export class UndoRedoService {
  // Core state
  private readonly _actions = signal<HistoryAction[]>([]);
  private readonly _currentIndex = signal(-1);
  private readonly _maxSize = signal(DEFAULT_MAX_HISTORY_SIZE);
  private readonly _isPerformingAction = signal(false);

  // Read-only accessors
  readonly actions = this._actions.asReadonly();
  readonly currentIndex = this._currentIndex.asReadonly();
  readonly maxSize = this._maxSize.asReadonly();
  readonly isPerformingAction = this._isPerformingAction.asReadonly();

  // Computed values
  readonly canUndo = computed(() =>
    this.currentIndex() >= 0 && !this.isPerformingAction()
  );

  readonly canRedo = computed(() =>
    this.currentIndex() < this.actions().length - 1 && !this.isPerformingAction()
  );

  readonly undoAction = computed(() => {
    const index = this.currentIndex();
    return index >= 0 ? this.actions()[index] : null;
  });

  readonly redoAction = computed(() => {
    const index = this.currentIndex() + 1;
    const actions = this.actions();
    return index < actions.length ? actions[index] : null;
  });

  readonly historySize = computed(() => this.actions().length);

  readonly currentState = computed(() => ({
    actions: this.actions(),
    currentIndex: this.currentIndex(),
    maxSize: this.maxSize()
  }));

  /**
   * Add a new action to the history
   */
  addAction<T>(
    type: string,
    description: string,
    undoData: T,
    redoData: T,
    metadata?: Record<string, any>
  ): string {
    if (this.isPerformingAction()) {
      console.warn('Cannot add action while performing undo/redo');
      return '';
    }

    const actionId = this.generateActionId();
    const action: HistoryAction<T> = {
      id: actionId,
      type,
      description,
      timestamp: Date.now(),
      undoData: _.cloneDeep(undoData),
      redoData: _.cloneDeep(redoData),
      metadata: metadata ? _.cloneDeep(metadata) : undefined
    };

    this._actions.update(actions => {
      // Remove any actions after current index (they become invalid)
      const currentIndex = this._currentIndex();
      const newActions = actions.slice(0, currentIndex + 1);

      // Add the new action
      newActions.push(action);

      // Enforce max size
      const maxSize = this._maxSize();
      if (newActions.length > maxSize) {
        const removeCount = newActions.length - maxSize;
        newActions.splice(0, removeCount);
        this._currentIndex.update(index => Math.max(-1, index - removeCount));
      }

      return newActions;
    });

    // Update current index to point to the new action
    this._currentIndex.set(this.actions().length - 1);

    // Clean up if we're getting too large
    this.cleanupIfNeeded();

    return actionId;
  }

  /**
   * Perform undo operation
   */
  async undo(): Promise<HistoryAction | null> {
    if (!this.canUndo()) {
      return null;
    }

    const action = this.undoAction();
    if (!action) {
      return null;
    }

    this._isPerformingAction.set(true);

    try {
      // Move index back
      this._currentIndex.update(index => index - 1);

      return action;
    } finally {
      this._isPerformingAction.set(false);
    }
  }

  /**
   * Perform redo operation
   */
  async redo(): Promise<HistoryAction | null> {
    if (!this.canRedo()) {
      return null;
    }

    const action = this.redoAction();
    if (!action) {
      return null;
    }

    this._isPerformingAction.set(true);

    try {
      // Move index forward
      this._currentIndex.update(index => index + 1);

      return action;
    } finally {
      this._isPerformingAction.set(false);
    }
  }

  /**
   * Clear all history
   */
  clear(): void {
    this._actions.set([]);
    this._currentIndex.set(-1);
  }

  /**
   * Set maximum history size
   */
  setMaxSize(maxSize: number): void {
    const clampedSize = Math.max(1, Math.min(200, maxSize));
    this._maxSize.set(clampedSize);

    // Trim existing history if needed
    this.trimHistory();
  }

  /**
   * Get action by ID
   */
  getActionById(actionId: string): HistoryAction | null {
    return this.actions().find(action => action.id === actionId) || null;
  }

  /**
   * Get actions by type
   */
  getActionsByType(type: string): HistoryAction[] {
    return this.actions().filter(action => action.type === type);
  }

  /**
   * Get recent actions
   */
  getRecentActions(count: number = 10): HistoryAction[] {
    const actions = this.actions();
    const currentIndex = this.currentIndex();

    if (currentIndex < 0) return [];

    const start = Math.max(0, currentIndex - count + 1);
    const end = currentIndex + 1;

    return actions.slice(start, end);
  }

  /**
   * Get history statistics
   */
  getStatistics() {
    return computed(() => {
      const actions = this.actions();
      const typeCount = _.countBy(actions, 'type');
      const totalSize = this.estimateMemoryUsage();

      return {
        totalActions: actions.length,
        currentIndex: this.currentIndex(),
        typeBreakdown: typeCount,
        memoryUsageKB: Math.round(totalSize / 1024),
        canUndo: this.canUndo(),
        canRedo: this.canRedo()
      };
    });
  }

  /**
   * Create a checkpoint (useful for complex operations)
   */
  createCheckpoint(description: string, data: any): string {
    return this.addAction(
      'checkpoint',
      description,
      data,
      data,
      { isCheckpoint: true }
    );
  }

  /**
   * Batch multiple actions (useful for complex operations that should be undone together)
   */
  startBatch(description: string): string {
    const batchId = this.generateActionId();

    return this.addAction(
      'batch_start',
      `Start: ${description}`,
      null,
      null,
      { batchId, batchDescription: description }
    );
  }

  /**
   * End a batch of actions
   */
  endBatch(batchId: string, finalData: any): string {
    const startAction = this.getActionById(batchId);
    const description = startAction?.metadata?.batchDescription || 'Batch operation';

    return this.addAction(
      'batch_end',
      `End: ${description}`,
      null,
      finalData,
      { batchId, batchDescription: description }
    );
  }

  /**
   * Find actions in a batch
   */
  getBatchActions(batchId: string): HistoryAction[] {
    return this.actions().filter(action =>
      action.metadata?.batchId === batchId
    );
  }

  /**
   * Merge consecutive actions of the same type (useful for drag operations)
   */
  mergeLastActions(type: string, maxCount: number = 5): void {
    const actions = this._actions();
    const currentIndex = this._currentIndex();

    if (currentIndex < 1) return;

    // Find consecutive actions of the same type
    const consecutiveActions: HistoryAction[] = [];
    for (let i = currentIndex; i >= 0 && consecutiveActions.length < maxCount; i--) {
      const action = actions[i];
      if (action.type === type) {
        consecutiveActions.unshift(action);
      } else {
        break;
      }
    }

    if (consecutiveActions.length <= 1) return;

    // Create merged action
    const firstAction = consecutiveActions[0];
    const lastAction = consecutiveActions[consecutiveActions.length - 1];

    const mergedAction: HistoryAction = {
      id: this.generateActionId(),
      type,
      description: `${firstAction.description} (${consecutiveActions.length} steps)`,
      timestamp: lastAction.timestamp,
      undoData: firstAction.undoData,
      redoData: lastAction.redoData,
      metadata: {
        ...lastAction.metadata,
        mergedCount: consecutiveActions.length,
        originalActions: consecutiveActions.map(a => a.id)
      }
    };

    // Replace the consecutive actions with the merged one
    const startIndex = currentIndex - consecutiveActions.length + 1;
    const newActions = [...actions];
    newActions.splice(startIndex, consecutiveActions.length, mergedAction);

    this._actions.set(newActions);
    this._currentIndex.set(startIndex);
  }

  /**
   * Export history for debugging or analysis
   */
  exportHistory(): string {
    const state = this.currentState();
    return JSON.stringify(state, null, 2);
  }

  /**
   * Import history (careful - this overwrites current history)
   */
  importHistory(historyJson: string): void {
    try {
      const state: HistoryState = JSON.parse(historyJson);

      if (!this.validateHistoryState(state)) {
        throw new Error('Invalid history format');
      }

      this._actions.set(state.actions);
      this._currentIndex.set(state.currentIndex);
      this._maxSize.set(state.maxSize);

    } catch (error) {
      console.error('Failed to import history:', error);
      throw new Error('Failed to import history: Invalid format');
    }
  }

  /**
   * Generate unique action ID
   */
  private generateActionId(): string {
    return `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Trim history to max size
   */
  private trimHistory(): void {
    const maxSize = this._maxSize();
    const actions = this._actions();

    if (actions.length <= maxSize) return;

    const removeCount = actions.length - maxSize;
    const newActions = actions.slice(removeCount);

    this._actions.set(newActions);
    this._currentIndex.update(index => Math.max(-1, index - removeCount));
  }

  /**
   * Clean up history if it's getting too large
   */
  private cleanupIfNeeded(): void {
    if (this.actions().length > HISTORY_CLEANUP_THRESHOLD) {
      console.log('Cleaning up history due to size threshold');
      this.trimHistory();
    }
  }

  /**
   * Estimate memory usage of current history
   */
  private estimateMemoryUsage(): number {
    try {
      return JSON.stringify(this.actions()).length * 2; // Rough estimate (UTF-16)
    } catch {
      return 0;
    }
  }

  /**
   * Validate history state structure
   */
  private validateHistoryState(state: any): state is HistoryState {
    return (
      state &&
      Array.isArray(state.actions) &&
      typeof state.currentIndex === 'number' &&
      typeof state.maxSize === 'number' &&
      state.actions.every((action: any) =>
        action.id &&
        action.type &&
        action.description &&
        typeof action.timestamp === 'number'
      )
    );
  }
}