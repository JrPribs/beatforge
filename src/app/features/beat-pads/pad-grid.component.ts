import {
  Component,
  ChangeDetectionStrategy,
  input,
  output,
  signal,
  computed,
  inject,
  effect,
  OnInit,
  OnDestroy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { PadButtonComponent } from './pad-button.component';
import { PadConfiguration, TriggerEvent, PadState, KeyboardMapping } from './types';

@Component({
  selector: 'bf-pad-grid',
  imports: [CommonModule, PadButtonComponent],
  template: `
    <div class="pad-grid-container select-none">
      <!-- Grid header with labels -->
      <div class="flex justify-between items-center mb-4">
        <h2 class="text-lg font-semibold text-white">Beat Pads</h2>
        <div class="text-sm text-gray-400">
          {{ activePadsCount() }}/16 loaded
        </div>
      </div>

      <!-- 4x4 Pad Grid -->
      <div
        class="grid grid-cols-4 gap-2 p-4 bg-gray-900 rounded-lg border border-gray-700
               focus-within:ring-2 focus-within:ring-blue-400 focus-within:ring-opacity-50"
        [attr.aria-label]="'Beat pad grid with ' + pads().length + ' pads'"
        role="grid"
        tabindex="-1"
        (keydown)="onGridKeyDown($event)"
      >
        @for (pad of pads(); track pad.id; let index = $index) {
          <div
            role="gridcell"
            [attr.aria-label]="'Pad ' + (index + 1) + ' of 16'"
            class="relative"
          >
            <bf-pad-button
              [config]="pad"
              [state]="getPadState(index)"
              [velocitySensitive]="velocitySensitive()"
              [disabled]="disabled()"
              [attr.data-pad-index]="index"
              [attr.data-keyboard-key]="getKeyboardKey(index)"
              (triggered)="onPadTriggered($event, index)"
            />

            <!-- Keyboard key indicator -->
            @if (showKeyboardHints()) {
              <div class="absolute -bottom-6 left-1/2 transform -translate-x-1/2
                         text-xs text-gray-500 font-mono uppercase">
                {{ getKeyboardKey(index) }}
              </div>
            }
          </div>
        }
      </div>

      <!-- Keyboard shortcuts help -->
      @if (showKeyboardHints()) {
        <div class="mt-6 text-xs text-gray-500 space-y-1">
          <div class="font-medium">Keyboard Shortcuts:</div>
          <div class="grid grid-cols-4 gap-1 font-mono">
            <div>Row 1: 1, 2, 3, 4</div>
            <div>Row 2: Q, W, E, R</div>
            <div>Row 3: A, S, D, F</div>
            <div>Row 4: Z, X, C, V</div>
          </div>
        </div>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.motion-reduce:transition-none]': 'true',
    '[attr.role]': '"application"',
    '[attr.aria-label]': '"Beat pad interface"',
  }
})
export class PadGridComponent implements OnInit, OnDestroy {
  // Inputs
  readonly pads = input<PadConfiguration[]>([]);
  readonly recordingPadIndex = input<number | null>(null);
  readonly velocitySensitive = input<boolean>(true);
  readonly disabled = input<boolean>(false);
  readonly showKeyboardHints = input<boolean>(false);

  // Outputs
  readonly padTriggered = output<{ event: TriggerEvent; padIndex: number }>();

  // Private state
  private readonly _pressedKeys = signal<Set<string>>(new Set());
  private readonly _keyboardMappings: KeyboardMapping[] = [
    // Row 1: 1, 2, 3, 4
    { key: '1', code: 'Digit1', padIndex: 0 },
    { key: '2', code: 'Digit2', padIndex: 1 },
    { key: '3', code: 'Digit3', padIndex: 2 },
    { key: '4', code: 'Digit4', padIndex: 3 },
    // Row 2: Q, W, E, R
    { key: 'Q', code: 'KeyQ', padIndex: 4 },
    { key: 'W', code: 'KeyW', padIndex: 5 },
    { key: 'E', code: 'KeyE', padIndex: 6 },
    { key: 'R', code: 'KeyR', padIndex: 7 },
    // Row 3: A, S, D, F
    { key: 'A', code: 'KeyA', padIndex: 8 },
    { key: 'S', code: 'KeyS', padIndex: 9 },
    { key: 'D', code: 'KeyD', padIndex: 10 },
    { key: 'F', code: 'KeyF', padIndex: 11 },
    // Row 4: Z, X, C, V
    { key: 'Z', code: 'KeyZ', padIndex: 12 },
    { key: 'X', code: 'KeyX', padIndex: 13 },
    { key: 'C', code: 'KeyC', padIndex: 14 },
    { key: 'V', code: 'KeyV', padIndex: 15 },
  ];

  // Computed properties
  readonly activePadsCount = computed(() =>
    this.pads().filter(pad => pad.sample).length
  );

  readonly normalizedPads = computed(() => {
    const inputPads = this.pads();
    const result: PadConfiguration[] = [];

    // Ensure we always have 16 pads
    for (let i = 0; i < 16; i++) {
      if (inputPads[i]) {
        result.push(inputPads[i]);
      } else {
        // Create empty pad
        result.push({
          id: `pad-${i}`,
          color: '#374151', // gray-700
          label: `P${i + 1}`,
          volume: 1.0,
          pitch: 0,
          enabled: true,
        });
      }
    }

    return result;
  });

  constructor() {
    // Set up keyboard event listeners
    effect(() => {
      if (typeof window !== 'undefined') {
        this.setupKeyboardListeners();
      }
    });
  }

  ngOnInit(): void {
    this.setupKeyboardListeners();
  }

  ngOnDestroy(): void {
    this.removeKeyboardListeners();
  }

  onPadTriggered(event: TriggerEvent, padIndex: number): void {
    this.padTriggered.emit({ event, padIndex });
  }

  onGridKeyDown(event: KeyboardEvent): void {
    // Let individual pad components handle Enter/Space
    if (event.code === 'Enter' || event.code === 'Space') {
      return;
    }

    // Handle grid navigation
    if (this.isArrowKey(event.code)) {
      event.preventDefault();
      this.handleGridNavigation(event);
    }
  }

  getPadState(padIndex: number): PadState {
    if (this.recordingPadIndex() === padIndex) {
      return 'recording';
    }
    return 'idle';
  }

  getKeyboardKey(padIndex: number): string {
    const mapping = this._keyboardMappings.find(m => m.padIndex === padIndex);
    return mapping?.key || '';
  }

  private setupKeyboardListeners(): void {
    if (typeof window === 'undefined') return;

    document.addEventListener('keydown', this.handleKeyDown);
    document.addEventListener('keyup', this.handleKeyUp);
  }

  private removeKeyboardListeners(): void {
    if (typeof window === 'undefined') return;

    document.removeEventListener('keydown', this.handleKeyDown);
    document.removeEventListener('keyup', this.handleKeyUp);
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (this.disabled()) return;

    // Ignore if modifier keys are pressed or if we're in an input
    if (event.ctrlKey || event.metaKey || event.altKey || this.isInputFocused()) {
      return;
    }

    const mapping = this._keyboardMappings.find(m => m.code === event.code);
    if (!mapping) return;

    // Prevent default browser behavior
    event.preventDefault();

    // Check if key is already pressed (for key repeat)
    if (this._pressedKeys().has(event.code)) return;

    // Add to pressed keys
    this._pressedKeys.update(keys => new Set([...keys, event.code]));

    // Find the corresponding pad
    const pad = this.normalizedPads()[mapping.padIndex];
    if (!pad || !pad.enabled) return;

    // Create trigger event
    const triggerEvent: TriggerEvent = {
      padId: pad.id,
      velocity: 0.8, // Standard keyboard velocity
      timestamp: performance.now(),
      inputType: 'keyboard'
    };

    this.onPadTriggered(triggerEvent, mapping.padIndex);
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    // Remove from pressed keys
    this._pressedKeys.update(keys => {
      const newKeys = new Set(keys);
      newKeys.delete(event.code);
      return newKeys;
    });
  };

  private isArrowKey(code: string): boolean {
    return ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code);
  }

  private handleGridNavigation(event: KeyboardEvent): void {
    const focusedElement = document.activeElement as HTMLElement;
    if (!focusedElement) return;

    const currentPadIndex = this.getCurrentPadIndex(focusedElement);
    if (currentPadIndex === -1) return;

    const newIndex = this.getNewIndexFromNavigation(currentPadIndex, event.code);
    if (newIndex !== -1) {
      this.focusPad(newIndex);
    }
  }

  private getCurrentPadIndex(element: HTMLElement): number {
    const padElement = element.closest('[data-pad-index]') as HTMLElement;
    if (!padElement) return -1;

    const index = padElement.getAttribute('data-pad-index');
    return index ? parseInt(index, 10) : -1;
  }

  private getNewIndexFromNavigation(currentIndex: number, keyCode: string): number {
    const row = Math.floor(currentIndex / 4);
    const col = currentIndex % 4;

    switch (keyCode) {
      case 'ArrowUp':
        return row > 0 ? (row - 1) * 4 + col : -1;
      case 'ArrowDown':
        return row < 3 ? (row + 1) * 4 + col : -1;
      case 'ArrowLeft':
        return col > 0 ? row * 4 + (col - 1) : -1;
      case 'ArrowRight':
        return col < 3 ? row * 4 + (col + 1) : -1;
      default:
        return -1;
    }
  }

  private focusPad(index: number): void {
    const padElement = document.querySelector(`[data-pad-index="${index}"] button`) as HTMLElement;
    if (padElement) {
      padElement.focus();
    }
  }

  private isInputFocused(): boolean {
    const activeElement = document.activeElement;
    if (!activeElement) return false;

    const tagName = activeElement.tagName.toLowerCase();
    const type = (activeElement as HTMLInputElement).type?.toLowerCase();

    return !!(
      tagName === 'input' ||
      tagName === 'textarea' ||
      tagName === 'select' ||
      (tagName === 'button' && !!activeElement.closest('.pad-grid-container')) ||
      activeElement.hasAttribute('contenteditable') ||
      type === 'text' ||
      type === 'email' ||
      type === 'password' ||
      type === 'search' ||
      type === 'tel' ||
      type === 'url'
    );
  }
}
