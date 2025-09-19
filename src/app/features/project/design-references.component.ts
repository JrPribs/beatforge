import { Component, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';

interface DesignReference {
  id: string;
  name: string;
  filename: string;
  description: string;
  category: 'hardware' | 'interface' | 'workflow';
  inspiration: string[];
  features: string[];
  year?: number;
  manufacturer?: string;
}

@Component({
  selector: 'app-design-references',
  imports: [CommonModule, NgOptimizedImage],
  template: `
    <div class="references-container">
      <header class="references-header">
        <h2>Design References</h2>
        <p>Hardware inspiration and design philosophy behind BeatForge's interface</p>
      </header>

      <div class="references-content">
        <!-- Filter Controls -->
        <section class="filters">
          <div class="filter-group">
            <label for="category-filter" class="filter-label">Filter by Category:</label>
            <select
              id="category-filter"
              [value]="selectedCategory()"
              (change)="updateCategory($event)"
              class="filter-select"
            >
              <option value="all">All Categories</option>
              <option value="hardware">Hardware</option>
              <option value="interface">Interface</option>
              <option value="workflow">Workflow</option>
            </select>
          </div>

          <div class="results-count">
            {{ filteredReferences().length }} of {{ allReferences().length }} references
          </div>
        </section>

        <!-- References Grid -->
        <section class="references-grid">
          @for (reference of filteredReferences(); track reference.id) {
            <article class="reference-card">
              <div class="image-container">
                <img
                  [ngSrc]="getImagePath(reference.filename)"
                  [alt]="reference.name + ' - ' + reference.description"
                  width="400"
                  height="300"
                  priority="false"
                  class="reference-image"
                  (click)="openImageModal(reference)"
                  [attr.aria-describedby]="'desc-' + reference.id"
                />
                <div class="image-overlay">
                  <button
                    class="expand-btn"
                    (click)="openImageModal(reference)"
                    [attr.aria-label]="'View full size image of ' + reference.name"
                    type="button"
                  >
                    🔍 View Full Size
                  </button>
                </div>
              </div>

              <div class="reference-content">
                <header class="reference-header">
                  <h3>{{ reference.name }}</h3>
                  <div class="reference-meta">
                    <span class="category-badge" [class]="reference.category">
                      {{ formatCategory(reference.category) }}
                    </span>
                    @if (reference.year) {
                      <span class="year">{{ reference.year }}</span>
                    }
                    @if (reference.manufacturer) {
                      <span class="manufacturer">{{ reference.manufacturer }}</span>
                    }
                  </div>
                </header>

                <p [id]="'desc-' + reference.id" class="reference-description">
                  {{ reference.description }}
                </p>

                @if (reference.inspiration.length > 0) {
                  <div class="inspiration-section">
                    <h4>Design Inspiration</h4>
                    <ul class="inspiration-list">
                      @for (item of reference.inspiration; track item) {
                        <li>{{ item }}</li>
                      }
                    </ul>
                  </div>
                }

                @if (reference.features.length > 0) {
                  <div class="features-section">
                    <h4>Key Features</h4>
                    <ul class="features-list">
                      @for (feature of reference.features; track feature) {
                        <li>{{ feature }}</li>
                      }
                    </ul>
                  </div>
                }
              </div>
            </article>
          }
        </section>

        @if (filteredReferences().length === 0) {
          <div class="no-results">
            <div class="no-results-icon">🔍</div>
            <h3>No references found</h3>
            <p>Try selecting a different category or clearing your filters.</p>
            <button
              class="reset-filters-btn"
              (click)="resetFilters()"
              type="button"
            >
              Show All References
            </button>
          </div>
        }

        <!-- Design Philosophy -->
        <section class="design-philosophy">
          <h3>Design Philosophy</h3>
          <div class="philosophy-content">
            <div class="philosophy-card">
              <div class="philosophy-icon">🎯</div>
              <h4>Intuitive Workflow</h4>
              <p>
                Inspired by classic hardware samplers and drum machines, BeatForge prioritizes
                an intuitive, hands-on workflow that doesn't get in the way of creativity.
              </p>
            </div>

            <div class="philosophy-card">
              <div class="philosophy-icon">⚡</div>
              <h4>Immediate Response</h4>
              <p>
                Every interaction should feel immediate and responsive, just like hitting
                physical pads or turning hardware knobs.
              </p>
            </div>

            <div class="philosophy-card">
              <div class="philosophy-icon">🎨</div>
              <h4>Visual Clarity</h4>
              <p>
                Clean, focused interfaces that highlight what's important and minimize
                visual clutter, inspired by professional music hardware.
              </p>
            </div>

            <div class="philosophy-card">
              <div class="philosophy-icon">🔧</div>
              <h4>Professional Tools</h4>
              <p>
                Provide professional-grade features in an accessible format, making
                advanced music production techniques available to everyone.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>

    <!-- Image Modal -->
    @if (selectedImage()) {
      <div class="modal-overlay" (click)="closeImageModal()" role="dialog" aria-modal="true">
        <div class="modal-content" (click)="$event.stopPropagation()">
          <header class="modal-header">
            <h3>{{ selectedImage()!.name }}</h3>
            <button
              class="close-btn"
              (click)="closeImageModal()"
              aria-label="Close image modal"
              type="button"
            >
              ✕
            </button>
          </header>

          <div class="modal-image-container">
            <img
              [ngSrc]="getImagePath(selectedImage()!.filename)"
              [alt]="selectedImage()!.name + ' - ' + selectedImage()!.description"
              width="800"
              height="600"
              priority="false"
              class="modal-image"
            />
          </div>

          <div class="modal-details">
            <p class="modal-description">{{ selectedImage()!.description }}</p>
            @if (selectedImage()!.manufacturer) {
              <p class="modal-manufacturer">
                <strong>Manufacturer:</strong> {{ selectedImage()!.manufacturer }}
              </p>
            }
            @if (selectedImage()!.year) {
              <p class="modal-year">
                <strong>Year:</strong> {{ selectedImage()!.year }}
              </p>
            }
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .references-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 2rem;
    }

    .references-header {
      text-align: center;
      margin-bottom: 3rem;
      padding-bottom: 1.5rem;
      border-bottom: 2px solid var(--border-color);
    }

    .references-header h2 {
      color: var(--text-primary);
      margin: 0 0 0.75rem 0;
      font-size: 2rem;
      font-weight: 600;
    }

    .references-header p {
      color: var(--text-secondary);
      font-size: 1.1rem;
      margin: 0;
      line-height: 1.5;
    }

    /* Filters */
    .filters {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2rem;
      padding: 1rem;
      background: var(--bg-secondary);
      border-radius: 8px;
      border: 1px solid var(--border-color);
    }

    .filter-group {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }

    .filter-label {
      color: var(--text-primary);
      font-weight: 500;
      white-space: nowrap;
    }

    .filter-select {
      padding: 0.5rem 1rem;
      border: 1px solid var(--border-color);
      border-radius: 6px;
      background: var(--bg-primary);
      color: var(--text-primary);
      font-size: 0.9rem;
      cursor: pointer;
    }

    .filter-select:focus {
      outline: none;
      border-color: var(--accent-color);
      box-shadow: 0 0 0 2px rgba(var(--accent-color-rgb), 0.2);
    }

    .results-count {
      color: var(--text-secondary);
      font-size: 0.9rem;
    }

    /* References Grid */
    .references-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
      gap: 2rem;
      margin-bottom: 3rem;
    }

    .reference-card {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      overflow: hidden;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }

    .reference-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.15);
    }

    /* Image Container */
    .image-container {
      position: relative;
      overflow: hidden;
    }

    .reference-image {
      width: 100%;
      height: 250px;
      object-fit: cover;
      cursor: pointer;
      transition: transform 0.3s ease;
    }

    .reference-image:hover {
      transform: scale(1.05);
    }

    .image-overlay {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.7);
      display: flex;
      align-items: center;
      justify-content: center;
      opacity: 0;
      transition: opacity 0.3s ease;
    }

    .image-container:hover .image-overlay {
      opacity: 1;
    }

    .expand-btn {
      padding: 0.75rem 1.5rem;
      background: var(--accent-color);
      color: white;
      border: none;
      border-radius: 6px;
      font-size: 0.9rem;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.2s ease;
    }

    .expand-btn:hover {
      background: var(--accent-color-dark);
    }

    /* Reference Content */
    .reference-content {
      padding: 1.5rem;
    }

    .reference-header {
      margin-bottom: 1rem;
    }

    .reference-header h3 {
      color: var(--text-primary);
      margin: 0 0 0.75rem 0;
      font-size: 1.3rem;
      font-weight: 600;
      line-height: 1.3;
    }

    .reference-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      align-items: center;
    }

    .category-badge {
      padding: 0.25rem 0.75rem;
      border-radius: 20px;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .category-badge.hardware {
      background: rgba(239, 68, 68, 0.2);
      color: #dc2626;
    }

    .category-badge.interface {
      background: rgba(59, 130, 246, 0.2);
      color: #2563eb;
    }

    .category-badge.workflow {
      background: rgba(34, 197, 94, 0.2);
      color: #059669;
    }

    .year,
    .manufacturer {
      color: var(--text-secondary);
      font-size: 0.8rem;
      background: var(--bg-primary);
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
    }

    .reference-description {
      color: var(--text-secondary);
      line-height: 1.6;
      margin: 0 0 1.5rem 0;
    }

    .inspiration-section,
    .features-section {
      margin-bottom: 1.5rem;
    }

    .inspiration-section h4,
    .features-section h4 {
      color: var(--text-primary);
      font-size: 0.9rem;
      font-weight: 600;
      margin: 0 0 0.5rem 0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .inspiration-list,
    .features-list {
      margin: 0;
      padding-left: 1.25rem;
      list-style: none;
    }

    .inspiration-list li,
    .features-list li {
      position: relative;
      color: var(--text-secondary);
      font-size: 0.85rem;
      line-height: 1.5;
      margin-bottom: 0.25rem;
      padding-left: 0.5rem;
    }

    .inspiration-list li::before {
      content: '💡';
      position: absolute;
      left: -1rem;
    }

    .features-list li::before {
      content: '⚙️';
      position: absolute;
      left: -1rem;
    }

    /* No Results */
    .no-results {
      text-align: center;
      padding: 4rem 2rem;
      color: var(--text-secondary);
    }

    .no-results-icon {
      font-size: 4rem;
      margin-bottom: 1rem;
    }

    .no-results h3 {
      color: var(--text-primary);
      margin: 0 0 0.5rem 0;
    }

    .no-results p {
      margin: 0 0 1.5rem 0;
    }

    .reset-filters-btn {
      padding: 0.75rem 1.5rem;
      background: var(--accent-color);
      color: white;
      border: none;
      border-radius: 6px;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.2s ease;
    }

    .reset-filters-btn:hover {
      background: var(--accent-color-dark);
    }

    /* Design Philosophy */
    .design-philosophy {
      margin-top: 4rem;
      padding-top: 2rem;
      border-top: 2px solid var(--border-color);
    }

    .design-philosophy h3 {
      color: var(--text-primary);
      text-align: center;
      margin: 0 0 2rem 0;
      font-size: 1.5rem;
      font-weight: 600;
    }

    .philosophy-content {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 1.5rem;
    }

    .philosophy-card {
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: 12px;
      padding: 2rem;
      text-align: center;
      transition: transform 0.2s ease;
    }

    .philosophy-card:hover {
      transform: translateY(-2px);
    }

    .philosophy-icon {
      font-size: 3rem;
      margin-bottom: 1rem;
    }

    .philosophy-card h4 {
      color: var(--text-primary);
      margin: 0 0 1rem 0;
      font-size: 1.1rem;
      font-weight: 600;
    }

    .philosophy-card p {
      color: var(--text-secondary);
      line-height: 1.6;
      margin: 0;
    }

    /* Modal */
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.8);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      padding: 2rem;
    }

    .modal-content {
      background: var(--bg-primary);
      border-radius: 12px;
      max-width: 90vw;
      max-height: 90vh;
      overflow: auto;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    }

    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.5rem 2rem;
      border-bottom: 1px solid var(--border-color);
    }

    .modal-header h3 {
      color: var(--text-primary);
      margin: 0;
      font-size: 1.3rem;
      font-weight: 600;
    }

    .close-btn {
      width: 2.5rem;
      height: 2.5rem;
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: 50%;
      color: var(--text-primary);
      font-size: 1.2rem;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: background 0.2s ease;
    }

    .close-btn:hover {
      background: var(--bg-tertiary);
    }

    .modal-image-container {
      padding: 1rem;
      text-align: center;
    }

    .modal-image {
      max-width: 100%;
      height: auto;
      border-radius: 8px;
    }

    .modal-details {
      padding: 1.5rem 2rem;
      border-top: 1px solid var(--border-color);
    }

    .modal-description {
      color: var(--text-secondary);
      line-height: 1.6;
      margin: 0 0 1rem 0;
    }

    .modal-manufacturer,
    .modal-year {
      color: var(--text-secondary);
      margin: 0 0 0.5rem 0;
    }

    .modal-manufacturer strong,
    .modal-year strong {
      color: var(--text-primary);
    }

    @media (max-width: 768px) {
      .references-container {
        padding: 1rem;
      }

      .references-header h2 {
        font-size: 1.5rem;
      }

      .filters {
        flex-direction: column;
        gap: 1rem;
        align-items: stretch;
      }

      .filter-group {
        flex-direction: column;
        align-items: stretch;
        gap: 0.5rem;
      }

      .references-grid {
        grid-template-columns: 1fr;
        gap: 1.5rem;
      }

      .philosophy-content {
        grid-template-columns: 1fr;
      }

      .modal-overlay {
        padding: 1rem;
      }

      .modal-header {
        padding: 1rem;
      }

      .modal-details {
        padding: 1rem;
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DesignReferencesComponent {
  private readonly _selectedCategory = signal<string>('all');
  private readonly _selectedImage = signal<DesignReference | null>(null);

  private readonly _allReferences = signal<DesignReference[]>([
    {
      id: 'akai-mpc-one-plus',
      name: 'Akai MPC One+',
      filename: 'akai-mpc-one-plus.png',
      description: 'Modern standalone MPC with touch screen interface and comprehensive sampling capabilities.',
      category: 'hardware',
      year: 2021,
      manufacturer: 'Akai Professional',
      inspiration: [
        'Touch-first interface design',
        'Immediate visual feedback',
        'Professional sampling workflow',
        'Integrated sequencing capabilities'
      ],
      features: [
        '7-inch multi-touch display',
        '16 velocity-sensitive RGB pads',
        'Real-time pad preview',
        'Visual waveform editing',
        'Touch-based parameter control'
      ]
    },
    {
      id: 'akai-mpcone',
      name: 'Akai MPC One',
      filename: 'akai-mpcone.png',
      description: 'Standalone MPC with classic workflow and modern conveniences.',
      category: 'hardware',
      year: 2020,
      manufacturer: 'Akai Professional',
      inspiration: [
        'Classic MPC workflow',
        'Hardware-first approach',
        'Tactile control interface',
        'Professional build quality'
      ],
      features: [
        'Standalone operation',
        '16 velocity-sensitive pads',
        'Built-in effects and mixing',
        'Sample chopping and editing',
        'Pattern-based sequencing'
      ]
    },
    {
      id: 'akai-mpd218-angle',
      name: 'Akai MPD218 (Angled View)',
      filename: 'akai-mpd218-angle.png',
      description: 'Compact USB pad controller with essential controls for beat making.',
      category: 'hardware',
      year: 2014,
      manufacturer: 'Akai Professional',
      inspiration: [
        'Compact form factor',
        'Essential controls only',
        'Affordable accessibility',
        'USB-powered convenience'
      ],
      features: [
        '16 thick fat pads',
        '6 assignable knobs',
        '6 buttons',
        'Note repeat function',
        'USB bus powered'
      ]
    },
    {
      id: 'akai-mpd218',
      name: 'Akai MPD218',
      filename: 'akai-mpd218.png',
      description: 'Front view of the popular USB pad controller showing the classic 4x4 grid layout.',
      category: 'interface',
      year: 2014,
      manufacturer: 'Akai Professional',
      inspiration: [
        '4x4 pad grid standard',
        'Visual pad organization',
        'Color-coded sections',
        'Intuitive layout design'
      ],
      features: [
        'Iconic 4x4 pad layout',
        'Visual pad numbering',
        'Dedicated transport controls',
        'Bank selection system',
        'Clear visual hierarchy'
      ]
    },
    {
      id: 'akai-mpk-mini-side',
      name: 'Akai MPK Mini (Side Profile)',
      filename: 'akai-mpk-mini-side.png',
      description: 'Compact keyboard controller with pads, showing the integration of keys and pads.',
      category: 'hardware',
      year: 2012,
      manufacturer: 'Akai Professional',
      inspiration: [
        'Hybrid interface design',
        'Space-efficient layout',
        'Multi-mode operation',
        'Portable form factor'
      ],
      features: [
        '25 mini keys',
        '8 backlit MPC-style pads',
        '8 assignable knobs',
        'Arpeggiator and sustain',
        'Ultra-compact design'
      ]
    },
    {
      id: 'akai-mpk-mini',
      name: 'Akai MPK Mini',
      filename: 'akai-mpk-mini.png',
      description: 'Top view of the compact keyboard controller showing the integration of pads and keys.',
      category: 'interface',
      year: 2012,
      manufacturer: 'Akai Professional',
      inspiration: [
        'Dual-purpose interface',
        'Efficient space usage',
        'Clear mode separation',
        'Beginner-friendly design'
      ],
      features: [
        'Combined keys and pads',
        'Clear visual separation',
        'Dedicated control areas',
        'Backlit pad feedback',
        'Intuitive control mapping'
      ]
    },
    {
      id: 'maschine-screen',
      name: 'Native Instruments Maschine Studio Screen',
      filename: 'maschine-screen.png',
      description: 'High-resolution color displays showing pattern and sample information in real-time.',
      category: 'interface',
      year: 2013,
      manufacturer: 'Native Instruments',
      inspiration: [
        'Hardware-integrated displays',
        'Real-time visual feedback',
        'Context-aware information',
        'Professional workflow optimization'
      ],
      features: [
        'Dual color displays',
        'Real-time waveform display',
        'Pattern step visualization',
        'Parameter value feedback',
        'Context-sensitive information'
      ]
    }
  ]);

  protected readonly selectedCategory = this._selectedCategory.asReadonly();
  protected readonly selectedImage = this._selectedImage.asReadonly();
  protected readonly allReferences = this._allReferences.asReadonly();

  protected readonly filteredReferences = computed(() => {
    const category = this.selectedCategory();
    const references = this.allReferences();

    if (category === 'all') {
      return references;
    }

    return references.filter(ref => ref.category === category);
  });

  protected updateCategory(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this._selectedCategory.set(target.value);
  }

  protected resetFilters(): void {
    this._selectedCategory.set('all');
  }

  protected formatCategory(category: string): string {
    switch (category) {
      case 'hardware':
        return 'Hardware';
      case 'interface':
        return 'Interface';
      case 'workflow':
        return 'Workflow';
      default:
        return category;
    }
  }

  protected getImagePath(filename: string): string {
    return `/Users/john/ai-apps/beatforge/prompt-images/${filename}`;
  }

  protected openImageModal(reference: DesignReference): void {
    this._selectedImage.set(reference);
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';
  }

  protected closeImageModal(): void {
    this._selectedImage.set(null);
    // Restore body scroll
    document.body.style.overflow = '';
  }
}