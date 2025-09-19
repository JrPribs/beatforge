import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, catchError, of } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import * as _ from 'lodash';

export interface DrumSample {
  name: string;
  path: string;
  url: string;
}

export interface DrumKit {
  id: string;
  name: string;
  description: string;
  style: string;
  category: string;
  path: string;
  samples: DrumSample[];
}

export interface KitCategory {
  name: string;
  description: string;
  kits: Record<string, KitInfo>;
}

export interface KitInfo {
  name: string;
  description: string;
  style: string;
  path: string;
}

export interface KitIndex {
  name: string;
  description: string;
  version: string;
  categories: Record<string, KitCategory>;
  stats: {
    totalKits: number;
    totalCategories: number;
    acousticKits: number;
    electronicKits: number;
    vinylKits: number;
    kurzweilKits: number;
  };
  usage: {
    basePath: string;
    format: string;
    sampleRate: string;
    bitDepth: string;
  };
}

const DRUM_SAMPLE_NAMES = [
  'kick.wav',
  'snare.wav',
  'hihat-closed.wav',
  'hihat-open.wav',
  'crash.wav',
  'ride.wav',
  'tom-high.wav',
  'tom-mid.wav',
  'tom-low.wav',
  'clap.wav',
  'cowbell.wav',
  'rim.wav'
];

@Injectable({
  providedIn: 'root'
})
export class KitService {
  private readonly http = inject(HttpClient);

  // Load kit index from assets
  private readonly kitIndexResponse$ = this.http.get<KitIndex>('/assets/kits/index.json').pipe(
    catchError((error) => {
      console.error('Failed to load kit index:', error);
      return of(null);
    })
  );

  // Convert to signal
  private readonly kitIndex = toSignal(this.kitIndexResponse$, { initialValue: null });

  // Current selected kit
  private readonly _selectedKitId = signal<string | null>(null);

  // Computed properties
  readonly isLoaded = computed(() => this.kitIndex() !== null);
  readonly categories = computed(() => this.kitIndex()?.categories || {});
  readonly allKits = computed(() => this.getAllKitsFromIndex());
  readonly selectedKitId = this._selectedKitId.asReadonly();
  readonly selectedKit = computed(() => this.getKitById(this.selectedKitId()));

  /**
   * Get all kits flattened from the index
   */
  private getAllKitsFromIndex(): DrumKit[] {
    const index = this.kitIndex();
    if (!index) return [];

    const kits: DrumKit[] = [];

    _.forEach(index.categories, (category, categoryKey) => {
      _.forEach(category.kits, (kitInfo, kitId) => {
        const kit: DrumKit = {
          id: kitId,
          name: kitInfo.name,
          description: kitInfo.description,
          style: kitInfo.style,
          category: categoryKey,
          path: kitInfo.path,
          samples: this.generateSamplesForKit(kitInfo.path, index.usage.basePath)
        };
        kits.push(kit);
      });
    });

    return kits;
  }

  /**
   * Generate sample objects for a kit
   */
  private generateSamplesForKit(kitPath: string, basePath: string): DrumSample[] {
    return DRUM_SAMPLE_NAMES.map(sampleName => ({
      name: sampleName.replace('.wav', ''),
      path: `${kitPath}/${sampleName}`,
      url: `${basePath}${kitPath}/${sampleName}`
    }));
  }

  /**
   * Get kit by ID
   */
  getKitById(kitId: string | null): DrumKit | null {
    if (!kitId) return null;
    return this.allKits().find(kit => kit.id === kitId) || null;
  }

  /**
   * Get kits by category
   */
  getKitsByCategory(categoryKey: string): DrumKit[] {
    return this.allKits().filter(kit => kit.category === categoryKey);
  }

  /**
   * Search kits by name, description, or style
   */
  searchKits(query: string): DrumKit[] {
    if (!query.trim()) return this.allKits();

    const searchTerm = query.toLowerCase();
    return this.allKits().filter(kit =>
      kit.name.toLowerCase().includes(searchTerm) ||
      kit.description.toLowerCase().includes(searchTerm) ||
      kit.style.toLowerCase().includes(searchTerm)
    );
  }

  /**
   * Select a kit
   */
  selectKit(kitId: string): void {
    const kit = this.getKitById(kitId);
    if (kit) {
      this._selectedKitId.set(kitId);
    } else {
      console.warn(`Kit with id '${kitId}' not found`);
    }
  }

  /**
   * Clear selected kit
   */
  clearSelection(): void {
    this._selectedKitId.set(null);
  }

  /**
   * Get sample URL by name from selected kit
   */
  getSampleUrl(sampleName: string): string | null {
    const kit = this.selectedKit();
    if (!kit) return null;

    const sample = kit.samples.find(s => s.name === sampleName);
    return sample?.url || null;
  }

  /**
   * Get all sample URLs from selected kit
   */
  getSelectedKitSampleUrls(): Record<string, string> {
    const kit = this.selectedKit();
    if (!kit) return {};

    return _.keyBy(kit.samples.map(sample => ({
      [sample.name]: sample.url
    })).reduce((acc, curr) => ({ ...acc, ...curr }), {}));
  }

  /**
   * Check if a sample exists in the selected kit
   */
  hasSample(sampleName: string): boolean {
    const kit = this.selectedKit();
    if (!kit) return false;

    return kit.samples.some(sample => sample.name === sampleName);
  }

  /**
   * Get kit statistics
   */
  getStats() {
    return computed(() => {
      const index = this.kitIndex();
      return index?.stats || {
        totalKits: 0,
        totalCategories: 0,
        acousticKits: 0,
        electronicKits: 0,
        vinylKits: 0,
        kurzweilKits: 0
      };
    });
  }
}