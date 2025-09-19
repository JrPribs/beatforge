import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'bf-placeholder',
  template: `
    <div class="placeholder-container">
      <h2>Coming Soon</h2>
      <p>This feature is under development</p>
    </div>
  `,
  styles: [`
    .placeholder-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      min-height: 400px;
      color: #fff;
      text-align: center;
    }

    h2 {
      color: #ff6b35;
      margin-bottom: 1rem;
    }

    p {
      color: #ccc;
    }
  `],
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PlaceholderComponent {
}