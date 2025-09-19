import {
  Component,
  ChangeDetectionStrategy,
  computed,
  signal,
  input,
  output,
  inject,
  OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgOptimizedImage } from '@angular/common';
import { FormsModule } from '@angular/forms';

// Import the KitService and related interfaces from the backup
import { KitService, DrumKit, KitCategory } from '../../core/kits/kit.service';

export interface KitBrowserConfig {
  allowPreview: boolean;
  showCategories: boolean;
  maxPreviewDuration: number;
}

@Component({
  selector: 'app-kit-browser',
  template: `
    <div class="kit-browser"
         role="region"
         aria-label="Kit Browser"
         (keydown)="onKeyDown($event)">

      <!-- Header with search -->
      <div class="kit-browser__header">
        <h2 class="kit-browser__title">Drum Kits</h2>
        <div class="kit-browser__search">
          <input
            type="text"
            class="kit-browser__search-input"
            placeholder="Search kits..."
            [(ngModel)]="searchQuery"
            (input)="onSearchChange()"
            aria-label="Search drum kits"
            #searchInput>
          <button
            class="kit-browser__search-clear"
            *ngIf="searchQuery()"
            (click)="clearSearch()"
            aria-label="Clear search">
            ×
          </button>
        </div>
      </div>

      <!-- Loading state -->
      <div *ngIf="!kitService.isLoaded()" class="kit-browser__loading">
        <div class="loading-spinner" aria-label="Loading drum kits"></div>
        <p>Loading drum kits...</p>
      </div>

      <!-- Category filters -->
      <div *ngIf="kitService.isLoaded() && config().showCategories"
           class="kit-browser__categories">
        <button
          *ngFor="let category of categoryKeys(); trackBy: trackByCategory"
          class="kit-browser__category-filter"
          [class.active]="selectedCategory() === category"
          (click)="selectCategory(category)"
          [attr.aria-pressed]="selectedCategory() === category">
          {{ categoryDisplayName(category) }}
          <span class="kit-count">({{ getKitCountForCategory(category) }})</span>
        </button>
        <button
          class="kit-browser__category-filter"
          [class.active]="selectedCategory() === null"
          (click)="selectCategory(null)"
          [attr.aria-pressed]="selectedCategory() === null">
          All Kits
          <span class="kit-count">({{ filteredKits().length }})</span>
        </button>
      </div>

      <!-- Kit grid -->
      <div *ngIf="kitService.isLoaded()"
           class="kit-browser__grid"
           role="grid"
           aria-label="Available drum kits">

        <div *ngFor="let kit of filteredKits(); trackBy: trackByKit; let i = index"
             class="kit-card"
             role="gridcell"
             [tabindex]="focusedKitIndex() === i ? 0 : -1"
             [class.selected]="selectedKitId() === kit.id"
             [class.focused]="focusedKitIndex() === i"
             (click)="selectKit(kit)"
             (keydown)="onKitKeyDown($event, kit, i)"
             [attr.aria-selected]="selectedKitId() === kit.id"
             [attr.aria-label]="getKitAriaLabel(kit)">

          <!-- Kit artwork placeholder -->
          <div class="kit-card__artwork"
               [style.background-color]="getKitColor(kit)">
            <img *ngIf="kit.artworkUrl; else placeholderArtwork"
                 [ngSrc]="kit.artworkUrl"
                 [alt]="kit.name + ' artwork'"
                 width="120"
                 height="120"
                 class="kit-card__image">
            <ng-template #placeholderArtwork>
              <div class="kit-card__placeholder">
                <span class="kit-card__icon">🥁</span>
              </div>
            </ng-template>
          </div>

          <!-- Kit info -->
          <div class="kit-card__info">
            <h3 class="kit-card__name">{{ kit.name }}</h3>
            <p class="kit-card__description">{{ kit.description }}</p>
            <div class="kit-card__meta">
              <span class="kit-card__category">{{ kit.category }}</span>
              <span class="kit-card__style">{{ kit.style }}</span>
            </div>
          </div>

          <!-- Kit actions -->
          <div class="kit-card__actions">
            <button
              *ngIf="config().allowPreview"
              class="kit-card__preview-btn"
              (click)="previewKit(kit, $event)"
              [disabled]="isPreviewingKit() === kit.id"
              [attr.aria-label]="'Preview ' + kit.name">
              {{ isPreviewingKit() === kit.id ? 'Playing...' : 'Preview' }}
            </button>
            <button
              class="kit-card__select-btn"
              (click)="confirmKitSelection(kit, $event)"
              [attr.aria-label]="'Select ' + kit.name">
              Select
            </button>
          </div>
        </div>

        <!-- Empty state -->
        <div *ngIf="filteredKits().length === 0" class="kit-browser__empty">
          <p>No kits found matching your search.</p>
          <button (click)="clearSearch()" *ngIf="searchQuery()">
            Clear search
          </button>
        </div>
      </div>

      <!-- Kit preview info -->
      <div *ngIf="selectedKitDetails()" class="kit-browser__preview">
        <h3>{{ selectedKitDetails()?.name }}</h3>
        <p>{{ selectedKitDetails()?.description }}</p>
        <div class="kit-preview__samples">
          <div *ngFor="let sample of selectedKitDetails()?.samples"
               class="kit-preview__sample">
            <span class="sample-name">{{ sample.name }}</span>
            <button
              class="sample-preview-btn"
              (click)="previewSample(sample)"
              [attr.aria-label]="'Preview ' + sample.name">
              ▶
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .kit-browser {
      display: flex;
      flex-direction: column;
      height: 100%;
      background: var(--background-primary);
      color: var(--text-primary);
      padding: 1rem;
    }

    .kit-browser__header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
      padding-bottom: 1rem;
      border-bottom: 1px solid var(--border-primary);
    }

    .kit-browser__title {
      font-size: 1.5rem;
      font-weight: 600;
      margin: 0;
      color: var(--text-primary);
    }

    .kit-browser__search {
      position: relative;
      width: 300px;
    }

    .kit-browser__search-input {
      width: 100%;
      padding: 0.5rem 1rem;
      padding-right: 2.5rem;
      border: 1px solid var(--border-primary);
      border-radius: 6px;
      background: var(--background-secondary);
      color: var(--text-primary);
      font-size: 0.9rem;
    }

    .kit-browser__search-input:focus {
      outline: 2px solid var(--accent-primary);
      border-color: var(--accent-primary);
    }

    .kit-browser__search-clear {
      position: absolute;
      right: 0.5rem;
      top: 50%;
      transform: translateY(-50%);
      background: none;
      border: none;
      color: var(--text-secondary);
      cursor: pointer;
      font-size: 1.2rem;
      padding: 0.25rem;
      border-radius: 3px;
    }

    .kit-browser__search-clear:hover {
      background: var(--background-hover);
    }

    .kit-browser__loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      flex: 1;
      gap: 1rem;
    }

    .loading-spinner {
      width: 2rem;
      height: 2rem;
      border: 2px solid var(--border-primary);
      border-top: 2px solid var(--accent-primary);
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .kit-browser__categories {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      margin-bottom: 1.5rem;
    }

    .kit-browser__category-filter {
      padding: 0.5rem 1rem;
      border: 1px solid var(--border-primary);
      border-radius: 6px;
      background: var(--background-secondary);
      color: var(--text-primary);
      cursor: pointer;
      font-size: 0.9rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      transition: all 0.2s ease;
    }

    .kit-browser__category-filter:hover {
      background: var(--background-hover);
    }

    .kit-browser__category-filter.active {
      background: var(--accent-primary);
      color: var(--accent-text);
      border-color: var(--accent-primary);
    }

    .kit-count {
      font-size: 0.8rem;
      opacity: 0.7;
    }

    .kit-browser__grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 1rem;
      flex: 1;
      overflow-y: auto;
    }

    .kit-card {
      background: var(--background-secondary);
      border: 1px solid var(--border-primary);
      border-radius: 8px;
      padding: 1rem;
      cursor: pointer;
      transition: all 0.2s ease;
      position: relative;
    }

    .kit-card:hover {
      background: var(--background-hover);
      transform: translateY(-2px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }

    .kit-card:focus {
      outline: 2px solid var(--accent-primary);
      outline-offset: 2px;
    }

    .kit-card.selected {
      border-color: var(--accent-primary);
      background: var(--accent-primary-fade);
    }

    .kit-card.focused {
      outline: 2px solid var(--accent-secondary);
    }

    .kit-card__artwork {
      width: 100%;
      height: 120px;
      border-radius: 6px;
      margin-bottom: 1rem;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .kit-card__image {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .kit-card__placeholder {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      background: var(--background-tertiary);
    }

    .kit-card__icon {
      font-size: 2rem;
    }

    .kit-card__info {
      margin-bottom: 1rem;
    }

    .kit-card__name {
      font-size: 1.1rem;
      font-weight: 600;
      margin: 0 0 0.5rem 0;
      color: var(--text-primary);
    }

    .kit-card__description {
      font-size: 0.9rem;
      color: var(--text-secondary);
      margin: 0 0 0.5rem 0;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .kit-card__meta {
      display: flex;
      gap: 0.5rem;
      font-size: 0.8rem;
    }

    .kit-card__category,
    .kit-card__style {
      padding: 0.25rem 0.5rem;
      background: var(--background-tertiary);
      border-radius: 4px;
      color: var(--text-secondary);
    }

    .kit-card__actions {
      display: flex;
      gap: 0.5rem;
    }

    .kit-card__preview-btn,
    .kit-card__select-btn {
      padding: 0.5rem 1rem;
      border: 1px solid var(--border-primary);
      border-radius: 4px;
      background: var(--background-primary);
      color: var(--text-primary);
      cursor: pointer;
      font-size: 0.9rem;
      transition: all 0.2s ease;
    }

    .kit-card__preview-btn:hover,
    .kit-card__select-btn:hover {
      background: var(--background-hover);
    }

    .kit-card__select-btn {
      background: var(--accent-primary);
      color: var(--accent-text);
      border-color: var(--accent-primary);
      flex: 1;
    }

    .kit-card__select-btn:hover {
      background: var(--accent-primary-hover);
    }

    .kit-browser__empty {
      grid-column: 1 / -1;
      text-align: center;
      padding: 2rem;
      color: var(--text-secondary);
    }

    .kit-browser__preview {
      margin-top: 1.5rem;
      padding: 1rem;
      background: var(--background-secondary);
      border-radius: 8px;
      border: 1px solid var(--border-primary);
    }

    .kit-preview__samples {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 0.5rem;
      margin-top: 1rem;
    }

    .kit-preview__sample {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.5rem;
      background: var(--background-primary);
      border-radius: 4px;
    }

    .sample-name {
      font-size: 0.9rem;
      color: var(--text-primary);
    }

    .sample-preview-btn {
      padding: 0.25rem 0.5rem;
      border: 1px solid var(--border-primary);
      border-radius: 3px;
      background: var(--accent-primary);
      color: var(--accent-text);
      cursor: pointer;
      font-size: 0.8rem;
    }

    .sample-preview-btn:hover {
      background: var(--accent-primary-hover);
    }

    /* Responsive design */
    @media (max-width: 768px) {
      .kit-browser__header {
        flex-direction: column;
        gap: 1rem;
        align-items: stretch;
      }

      .kit-browser__search {
        width: 100%;
      }

      .kit-browser__grid {
        grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
      }
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, NgOptimizedImage, FormsModule]
})
export class KitBrowserComponent implements OnInit {
  // Injected services
  readonly kitService = inject(KitService);

  // Input/Output properties
  readonly config = input<KitBrowserConfig>({
    allowPreview: true,
    showCategories: true,
    maxPreviewDuration: 5000
  });
  readonly kitSelected = output<DrumKit>();
  readonly kitPreviewed = output<DrumKit>();

  // Component state
  readonly searchQuery = signal<string>('');
  readonly selectedCategory = signal<string | null>(null);
  readonly selectedKitId = signal<string | null>(null);
  readonly focusedKitIndex = signal<number>(0);
  readonly isPreviewingKit = signal<string | null>(null);

  // Computed properties
  readonly categoryKeys = computed(() =>
    Object.keys(this.kitService.categories())
  );

  readonly filteredKits = computed(() => {
    const query = this.searchQuery().toLowerCase().trim();
    const category = this.selectedCategory();
    let kits = this.kitService.allKits();

    // Filter by category
    if (category) {
      kits = this.kitService.getKitsByCategory(category);
    }

    // Filter by search query
    if (query) {
      kits = this.kitService.searchKits(query);
    }

    return kits;
  });

  readonly selectedKitDetails = computed(() => {
    const kitId = this.selectedKitId();
    return kitId ? this.kitService.getKitById(kitId) : null;
  });

  ngOnInit() {
    // Initialize with first kit if available
    const kits = this.kitService.allKits();
    if (kits.length > 0) {
      this.selectedKitId.set(kits[0].id);
    }
  }

  onSearchChange(): void {
    // Reset category filter when searching
    if (this.searchQuery().trim()) {
      this.selectedCategory.set(null);
    }
    this.focusedKitIndex.set(0);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.focusedKitIndex.set(0);
  }

  selectCategory(category: string | null): void {
    this.selectedCategory.set(category);
    this.searchQuery.set('');
    this.focusedKitIndex.set(0);
  }

  selectKit(kit: DrumKit): void {
    this.selectedKitId.set(kit.id);
  }

  confirmKitSelection(kit: DrumKit, event: Event): void {
    event.stopPropagation();
    this.kitService.selectKit(kit.id);
    this.kitSelected.emit(kit);
  }

  previewKit(kit: DrumKit, event: Event): void {
    event.stopPropagation();

    if (this.isPreviewingKit() === kit.id) {
      return;
    }

    this.isPreviewingKit.set(kit.id);
    this.kitPreviewed.emit(kit);

    // Auto-stop preview after configured duration
    setTimeout(() => {
      if (this.isPreviewingKit() === kit.id) {
        this.isPreviewingKit.set(null);
      }
    }, this.config().maxPreviewDuration);
  }

  previewSample(sample: any): void {
    // TODO: Implement sample preview functionality
    console.log('Preview sample:', sample);
  }

  getKitCountForCategory(category: string): number {
    return this.kitService.getKitsByCategory(category).length;
  }

  categoryDisplayName(category: string): string {
    return category.charAt(0).toUpperCase() + category.slice(1);
  }

  getKitColor(kit: DrumKit): string {
    // Generate a consistent color based on kit category
    const colors = {
      'acoustic': '#8B4513',
      'electronic': '#4169E1',
      'vinyl': '#2F4F4F',
      'kurzweil': '#8A2BE2'
    };
    return colors[kit.category as keyof typeof colors] || '#666666';
  }

  getKitAriaLabel(kit: DrumKit): string {
    return `${kit.name}, ${kit.category} kit, ${kit.description}`;
  }

  // Keyboard navigation
  onKeyDown(event: KeyboardEvent): void {
    const kits = this.filteredKits();
    if (kits.length === 0) return;

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowRight':
        event.preventDefault();
        this.focusedKitIndex.set(
          Math.min(this.focusedKitIndex() + 1, kits.length - 1)
        );
        break;
      case 'ArrowUp':
      case 'ArrowLeft':
        event.preventDefault();
        this.focusedKitIndex.set(
          Math.max(this.focusedKitIndex() - 1, 0)
        );
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        const focusedKit = kits[this.focusedKitIndex()];
        if (focusedKit) {
          this.confirmKitSelection(focusedKit, event);
        }
        break;
      case 'Escape':
        this.clearSearch();
        break;
    }
  }

  onKitKeyDown(event: KeyboardEvent, kit: DrumKit, index: number): void {
    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.confirmKitSelection(kit, event);
        break;
      case 'p':
      case 'P':
        if (this.config().allowPreview) {
          event.preventDefault();
          this.previewKit(kit, event);
        }
        break;
    }
  }

  // Track by functions for performance
  trackByKit(index: number, kit: DrumKit): string {
    return kit.id;
  }

  trackByCategory(index: number, category: string): string {
    return category;
  }
}