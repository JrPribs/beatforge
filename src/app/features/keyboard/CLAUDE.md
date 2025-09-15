# Keyboard Feature - Development Guide

## Overview
The keyboard feature provides a piano-style interface for melodic input, supporting both chromatic playing and scale-based modes with music theory integration via Tonal.js.

## Feature Responsibilities

### Core Functionality
- **Piano Interface**: Visual keyboard with multiple octave support
- **Scale Highlighting**: Visual indication of scale degrees and root notes
- **Octave Navigation**: Scrollable/zoomable keyboard interface
- **Note Triggering**: Mouse, touch, and MIDI input support
- **Chord Mode**: Single-finger chord triggering based on selected scale

### UI Components
- **KeyboardGrid**: Main piano keyboard interface
- **OctaveControls**: Octave up/down navigation
- **ScaleSelector**: Scale type and root note selection
- **ChordModeToggle**: Switch between note and chord modes
- **VelocityControls**: Velocity sensitivity settings

## State Management

### KeyboardStore Structure
```typescript
interface KeyboardState {
  currentOctave: number;
  visibleRange: KeyRange;
  selectedScale: ScaleConfig;
  chordMode: boolean;
  sustainEnabled: boolean;
  velocitySensitive: boolean;
}

interface ScaleConfig {
  root: string;        // 'C', 'D', etc.
  type: ScaleType;     // 'major', 'minor', 'pentatonic', 'chromatic'
  notes: string[];     // Calculated scale notes
  chroma: number[];    // Scale chroma pattern
}

interface KeyRange {
  startNote: string;   // 'C3'
  endNote: string;     // 'B5'
  totalKeys: number;   // 88 for full piano
}

interface NoteEvent {
  note: string;        // 'C4'
  midiNumber: number;  // 60
  velocity: number;    // 0-1
  frequency: number;   // 261.63 Hz
  timestamp: number;
}
```

### Tonal.js Integration
```typescript
// Scale calculation and highlighting
readonly scaleNotes = computed(() => {
  const { root, type } = this.selectedScale();
  return Scale.get(`${root} ${type}`).notes;
});

readonly highlightedKeys = computed(() => {
  const scaleNotes = this.scaleNotes();
  const visibleKeys = this.generateVisibleKeys();

  return visibleKeys.map(key => ({
    ...key,
    isInScale: scaleNotes.some(note =>
      Note.chroma(note) === Note.chroma(key.note)
    ),
    isRoot: Note.pc(key.note) === this.selectedScale().root,
    degree: this.getScaleDegree(key.note)
  }));
});

private getScaleDegree(note: string): number {
  const scaleNotes = this.scaleNotes();
  const noteChroma = Note.chroma(note);
  return scaleNotes.findIndex(scaleNote =>
    Note.chroma(scaleNote) === noteChroma
  ) + 1;
}
```

## Audio Integration

### Note Triggering
```typescript
async triggerNote(noteEvent: NoteEvent): Promise<void> {
  try {
    if (this.chordMode()) {
      await this.triggerChord(noteEvent);
    } else {
      await this.triggerSingleNote(noteEvent);
    }

    // Visual feedback
    this.highlightKey(noteEvent.note, noteEvent.velocity);

  } catch (error) {
    this.handleAudioError(error, noteEvent);
  }
}

private async triggerSingleNote(noteEvent: NoteEvent): Promise<void> {
  const audioTime = this.audioEngine.getCurrentTime();
  const scheduledTime = audioTime + 0.005; // 5ms lookahead

  // Use Tone.js for synthesis
  this.synthesizer.triggerAttackRelease(
    noteEvent.frequency,
    '8n',
    scheduledTime,
    noteEvent.velocity
  );
}

private async triggerChord(noteEvent: NoteEvent): Promise<void> {
  const chord = this.generateChordFromNote(noteEvent.note);
  const audioTime = this.audioEngine.getCurrentTime();

  // Trigger all chord notes simultaneously
  const triggerPromises = chord.notes.map((note, index) =>
    this.synthesizer.triggerAttackRelease(
      Note.freq(note),
      '4n',
      audioTime + 0.005 + (index * 0.001), // Slight stagger
      noteEvent.velocity * 0.8 // Reduce individual note volume
    )
  );

  await Promise.all(triggerPromises);
}
```

### Chord Generation
```typescript
private generateChordFromNote(rootNote: string): Chord {
  const scale = this.selectedScale();
  const scaleDegree = this.getScaleDegree(rootNote);

  if (scaleDegree === 0) {
    // Note not in scale, use default chord
    return this.buildTriad(rootNote, 'major');
  }

  // Generate diatonic chord based on scale degree
  const chordType = this.getChordTypeForDegree(scaleDegree, scale.type);
  return this.buildTriad(rootNote, chordType);
}

private buildTriad(root: string, quality: 'major' | 'minor' | 'diminished'): Chord {
  const chordSymbol = `${root}${quality === 'major' ? '' : 'm'}`;
  return Chord.get(chordSymbol);
}

private getChordTypeForDegree(degree: number, scaleType: ScaleType): ChordQuality {
  const majorChordTypes = ['major', 'minor', 'minor', 'major', 'major', 'minor', 'diminished'];
  const minorChordTypes = ['minor', 'diminished', 'major', 'minor', 'minor', 'major', 'major'];

  const chordTypes = scaleType === 'major' ? majorChordTypes : minorChordTypes;
  return chordTypes[degree - 1] as ChordQuality;
}
```

## Component Architecture

### KeyboardComponent
```typescript
@Component({
  selector: 'bf-keyboard',
  template: `
    <div class="keyboard-container">
      <div class="keyboard-controls">
        <bf-octave-controls
          [currentOctave]="currentOctave()"
          (octaveChange)="onOctaveChange($event)"
        />
        <bf-scale-selector
          [selectedScale]="selectedScale()"
          (scaleChange)="onScaleChange($event)"
        />
        <bf-chord-mode-toggle
          [enabled]="chordMode()"
          (toggle)="onChordModeToggle()"
        />
      </div>

      <div class="keyboard-wrapper" #keyboardWrapper>
        <div
          class="keyboard"
          [style.transform]="keyboardTransform()"
          (wheel)="onWheel($event)"
        >
          @for (key of visibleKeys(); track key.midiNumber) {
            <bf-piano-key
              [config]="key"
              [highlighted]="key.isInScale"
              [isRoot]="key.isRoot"
              [degree]="key.degree"
              (noteOn)="onNoteOn($event)"
              (noteOff)="onNoteOff($event)"
            />
          }
        </div>
      </div>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class KeyboardComponent {
  private readonly keyboardStore = inject(KeyboardStore);
  private readonly audioEngine = inject(AudioEngineService);

  readonly currentOctave = this.keyboardStore.currentOctave;
  readonly selectedScale = this.keyboardStore.selectedScale;
  readonly chordMode = this.keyboardStore.chordMode;
  readonly visibleKeys = this.keyboardStore.visibleKeys;

  readonly keyboardTransform = computed(() => {
    const offset = this.keyboardStore.scrollOffset();
    return `translateX(${offset}px)`;
  });

  onNoteOn(noteEvent: NoteEvent): void {
    this.keyboardStore.triggerNote(noteEvent);
  }

  onNoteOff(noteEvent: NoteEvent): void {
    this.keyboardStore.releaseNote(noteEvent.note);
  }

  onOctaveChange(delta: number): void {
    this.keyboardStore.changeOctave(delta);
  }

  onScaleChange(scale: ScaleConfig): void {
    this.keyboardStore.setScale(scale);
  }

  onChordModeToggle(): void {
    this.keyboardStore.toggleChordMode();
  }

  @HostListener('wheel', ['$event'])
  onWheel(event: WheelEvent): void {
    if (event.deltaY !== 0) {
      event.preventDefault();
      const scrollDelta = event.deltaY * -0.5;
      this.keyboardStore.scrollKeyboard(scrollDelta);
    }
  }
}
```

### PianoKeyComponent
```typescript
@Component({
  selector: 'bf-piano-key',
  template: `
    <button
      class="piano-key"
      [class.white-key]="!config().isBlack"
      [class.black-key]="config().isBlack"
      [class.highlighted]="highlighted()"
      [class.root-note]="isRoot()"
      [class.pressed]="isPressed()"
      [style.background-color]="keyColor()"
      (pointerdown)="onPointerDown($event)"
      (pointerup)="onPointerUp($event)"
      (pointerenter)="onPointerEnter($event)"
      (pointerleave)="onPointerLeave($event)"
      [attr.aria-label]="ariaLabel()"
    >
      @if (showLabel()) {
        <span class="key-label">{{ keyLabel() }}</span>
      }
      @if (degree() > 0) {
        <span class="scale-degree">{{ degree() }}</span>
      }
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.width]': 'keyWidth()',
    '[style.height]': 'keyHeight()',
    '[style.left]': 'keyPosition()',
  }
})
export class PianoKeyComponent {
  readonly config = input.required<KeyConfig>();
  readonly highlighted = input<boolean>(false);
  readonly isRoot = input<boolean>(false);
  readonly degree = input<number>(0);

  readonly noteOn = output<NoteEvent>();
  readonly noteOff = output<NoteEvent>();

  private readonly _isPressed = signal(false);
  readonly isPressed = this._isPressed.asReadonly();

  readonly keyColor = computed(() => {
    if (this.isRoot()) return '#ff6b35'; // Orange for root
    if (this.highlighted()) return '#00d4ff'; // Blue for scale notes
    if (this.config().isBlack) return '#1a1a1d';
    return '#ffffff';
  });

  readonly ariaLabel = computed(() => {
    const note = this.config().note;
    const degreeText = this.degree() > 0 ? `, scale degree ${this.degree()}` : '';
    const rootText = this.isRoot() ? ', root note' : '';
    return `${note}${degreeText}${rootText}`;
  });

  onPointerDown(event: PointerEvent): void {
    event.preventDefault();
    this._isPressed.set(true);

    const velocity = this.calculateVelocity(event);
    const noteEvent: NoteEvent = {
      note: this.config().note,
      midiNumber: this.config().midiNumber,
      velocity,
      frequency: this.config().frequency,
      timestamp: performance.now()
    };

    this.noteOn.emit(noteEvent);
  }

  onPointerUp(event: PointerEvent): void {
    this._isPressed.set(false);

    const noteEvent: NoteEvent = {
      note: this.config().note,
      midiNumber: this.config().midiNumber,
      velocity: 0,
      frequency: this.config().frequency,
      timestamp: performance.now()
    };

    this.noteOff.emit(noteEvent);
  }

  private calculateVelocity(event: PointerEvent): number {
    // For keyboard, use consistent velocity
    if (event.pointerType === 'mouse') {
      return 0.8;
    }

    // For touch, use force if available
    const touch = (event as any).force;
    return touch ? Math.min(touch * 1.2, 1) : 0.7;
  }
}
```

## Performance Optimization

### Virtual Keyboard
```typescript
// Only render visible keys for performance
readonly visibleKeys = computed(() => {
  const range = this.visibleRange();
  const startMidi = Note.midi(range.startNote) ?? 21;
  const endMidi = Note.midi(range.endNote) ?? 108;

  const keys: KeyConfig[] = [];
  for (let midi = startMidi; midi <= endMidi; midi++) {
    keys.push({
      note: Note.fromMidi(midi),
      midiNumber: midi,
      frequency: Note.freq(Note.fromMidi(midi)) ?? 440,
      isBlack: this.isBlackKey(midi),
      position: this.calculateKeyPosition(midi)
    });
  }

  return keys;
});
```

### Efficient Scale Calculation
```typescript
// Cache scale calculations
private readonly scaleCache = new Map<string, Scale>();

private getScaleFromCache(root: string, type: ScaleType): Scale {
  const key = `${root}_${type}`;
  if (!this.scaleCache.has(key)) {
    this.scaleCache.set(key, Scale.get(`${root} ${type}`));
  }
  return this.scaleCache.get(key)!;
}
```

## Testing Strategy

### Unit Tests
```typescript
describe('KeyboardStore', () => {
  it('should calculate scale notes correctly', () => {
    const store = new KeyboardStore();
    store.setScale({ root: 'C', type: 'major' });

    const scaleNotes = store.scaleNotes();
    expect(scaleNotes).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
  });

  it('should generate correct chord for scale degree', () => {
    const store = new KeyboardStore();
    store.setScale({ root: 'C', type: 'major' });

    const chord = store.generateChordFromNote('E'); // Third degree
    expect(chord.symbol).toBe('Em'); // Minor chord on third degree
  });
});
```

### Integration Tests
```typescript
test('keyboard responds to mouse and touch input', async ({ page }) => {
  await page.goto('/keyboard');

  // Test mouse input
  await page.locator('[data-note="C4"]').click();
  await expect(page.locator('.pressed')).toBeVisible();

  // Test touch input (if supported)
  await page.locator('[data-note="D4"]').tap();
  await expect(page.locator('[data-note="D4"].pressed')).toBeVisible();
});
```

## Accessibility Features

### Keyboard Navigation
```typescript
@HostListener('keydown', ['$event'])
onKeyDown(event: KeyboardEvent): void {
  const noteMap: Record<string, string> = {
    'KeyA': 'C4', 'KeyW': 'C#4', 'KeyS': 'D4',
    'KeyE': 'D#4', 'KeyD': 'E4', 'KeyF': 'F4',
    'KeyT': 'F#4', 'KeyG': 'G4', 'KeyY': 'G#4',
    'KeyH': 'A4', 'KeyU': 'A#4', 'KeyJ': 'B4'
  };

  const note = noteMap[event.code];
  if (note) {
    event.preventDefault();
    this.triggerNote(note, 0.8);
  }
}
```

## MIDI Integration (Future)
```typescript
// MIDI input support for external keyboards
async connectMIDI(): Promise<void> {
  if (!navigator.requestMIDIAccess) return;

  try {
    const midiAccess = await navigator.requestMIDIAccess();

    midiAccess.inputs.forEach(input => {
      input.addEventListener('midimessage', this.handleMIDIMessage.bind(this));
    });

  } catch (error) {
    this.logger.warn('MIDI not available', error);
  }
}

private handleMIDIMessage(event: WebMidi.MIDIMessageEvent): void {
  const [command, note, velocity] = event.data;

  if (command === 144 && velocity > 0) { // Note on
    this.triggerNote(Note.fromMidi(note), velocity / 127);
  } else if (command === 128 || (command === 144 && velocity === 0)) { // Note off
    this.releaseNote(Note.fromMidi(note));
  }
}
```