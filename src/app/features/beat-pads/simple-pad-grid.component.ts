import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'bf-simple-pad-grid',
  template: `
    <div class="pad-grid-container">
      <h2>BeatForge Pro - Beat Pads</h2>
      <div class="pad-grid">
        @for (pad of pads; track pad.id) {
          <button
            class="pad"
            [class.active]="activePads().has(pad.id)"
            (click)="triggerPad(pad.id)"
            [attr.aria-label]="pad.label"
          >
            <span class="pad-label">{{ pad.label }}</span>
          </button>
        }
      </div>
      <div class="instructions">
        <p>Click the pads above to trigger drum sounds</p>
        <p>Audio engine integration coming soon</p>
      </div>
    </div>
  `,
  styles: [`
    .pad-grid-container {
      padding: 2rem;
      color: #fff;
      text-align: center;
    }

    h2 {
      color: #ff6b35;
      margin-bottom: 2rem;
    }

    .pad-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      max-width: 400px;
      margin: 0 auto 2rem;
    }

    .pad {
      aspect-ratio: 1;
      border: 2px solid #404040;
      background: #2d2d2d;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 0.12s ease;
      color: #fff;
      font-weight: bold;
      min-height: 48px;
    }

    .pad:hover {
      border-color: #ff6b35;
      background: #404040;
    }

    .pad.active {
      background: #ff6b35;
      border-color: #ff6b35;
      transform: scale(0.95);
      box-shadow: 0 0 20px rgba(255, 107, 53, 0.4);
    }

    .pad-label {
      font-size: 0.8rem;
    }

    .instructions {
      color: #ccc;
    }

    .instructions p {
      margin: 0.5rem 0;
    }
  `],
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SimplePadGridComponent {
  readonly activePads = signal<Set<string>>(new Set());

  readonly pads = [
    { id: 'pad-0', label: 'Kick' },
    { id: 'pad-1', label: 'Snare' },
    { id: 'pad-2', label: 'HiHat' },
    { id: 'pad-3', label: 'OpenHat' },
    { id: 'pad-4', label: 'Clap' },
    { id: 'pad-5', label: 'Crash' },
    { id: 'pad-6', label: 'Tom1' },
    { id: 'pad-7', label: 'Tom2' },
    { id: 'pad-8', label: 'Perc1' },
    { id: 'pad-9', label: 'Perc2' },
    { id: 'pad-10', label: 'Ride' },
    { id: 'pad-11', label: 'Shaker' },
    { id: 'pad-12', label: 'Cowbell' },
    { id: 'pad-13', label: 'Conga' },
    { id: 'pad-14', label: 'Bongo' },
    { id: 'pad-15', label: 'Timpani' }
  ];

  triggerPad(padId: string): void {
    // Add visual feedback
    this.activePads.update(pads => new Set([...pads, padId]));

    // Remove feedback after animation
    setTimeout(() => {
      this.activePads.update(pads => {
        const newPads = new Set(pads);
        newPads.delete(padId);
        return newPads;
      });
    }, 120);

    console.log(`Pad triggered: ${padId}`);
  }
}