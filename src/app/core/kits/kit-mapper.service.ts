import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, of, map } from 'rxjs';
import { toSignal } from '@angular/core/rxjs-interop';
import { DrumKit, PadConfig } from '../audio/types';

/**
 * Sample file metadata extracted from file names
 */
export interface SampleFileInfo {
  name: string;
  path: string;
  url: string;
  type: 'kick' | 'snare' | 'hihat' | 'openhat' | 'clap' | 'crash' | 'ride' | 'tom' | 'perc' | 'other';
  variant?: number;
}

/**
 * Kit folder structure information
 */
export interface KitFolderInfo {
  id: string;
  name: string;
  description: string;
  style: string;
  category: string;
  path: string;
  samples: SampleFileInfo[];
}

/**
 * Service to map actual audio files to drum pads
 * Analyzes file names and creates appropriate pad mappings
 */
@Injectable({
  providedIn: 'root'
})
export class KitMapperService {
  private readonly http = inject(HttpClient);

  // Load kit index from assets
  private readonly kitIndexResponse$ = this.http.get<any>('/assets/kits/index.json').pipe(
    catchError((error) => {
      console.error('Failed to load kit index:', error);
      return of(null);
    })
  );

  private readonly kitIndex = toSignal(this.kitIndexResponse$, { initialValue: null });

  // Default pad mapping configuration
  private readonly defaultPadMapping = [
    { id: 'pad-0', label: 'Kick', types: ['kick'], color: '#ff4444' },
    { id: 'pad-1', label: 'Snare', types: ['snare'], color: '#44ff44' },
    { id: 'pad-2', label: 'HiHat', types: ['hihat', 'clhat'], color: '#4444ff' },
    { id: 'pad-3', label: 'OpenHat', types: ['openhat', 'ophat'], color: '#44ffff' },
    { id: 'pad-4', label: 'Clap', types: ['clap'], color: '#ff44ff' },
    { id: 'pad-5', label: 'Crash', types: ['crash'], color: '#ffff44' },
    { id: 'pad-6', label: 'Tom1', types: ['tom'], color: '#ff8844' },
    { id: 'pad-7', label: 'Tom2', types: ['tom'], color: '#ff8844' },
    { id: 'pad-8', label: 'Perc1', types: ['perc', 'shaker', 'conga'], color: '#8844ff' },
    { id: 'pad-9', label: 'Perc2', types: ['perc', 'bongo', 'cowbell'], color: '#8844ff' },
    { id: 'pad-10', label: 'Ride', types: ['ride'], color: '#44ff88' },
    { id: 'pad-11', label: 'Shaker', types: ['shaker', 'perc'], color: '#ff4488' },
    { id: 'pad-12', label: 'Cowbell', types: ['cowbell', 'bell'], color: '#88ff44' },
    { id: 'pad-13', label: 'Conga', types: ['conga', 'perc'], color: '#4488ff' },
    { id: 'pad-14', label: 'Bongo', types: ['bongo', 'perc'], color: '#ff8844' },
    { id: 'pad-15', label: 'Misc', types: ['other', 'buzz', 'rim'], color: '#888888' }
  ];

  /**
   * Get all available kits
   */
  readonly availableKits = computed(() => this.getAllKitsFromIndex());

  /**
   * Load and map a specific kit by ID
   */
  async loadKitById(kitId: string): Promise<DrumKit | null> {
    const index = this.kitIndex();
    if (!index) {
      console.error('Kit index not loaded');
      return null;
    }

    // Find kit info
    let kitInfo: any = null;
    let category = '';

    for (const [categoryKey, categoryData] of Object.entries(index.categories)) {
      const kit = (categoryData as any).kits[kitId];
      if (kit) {
        kitInfo = kit;
        category = categoryKey;
        break;
      }
    }

    if (!kitInfo) {
      console.error(`Kit not found: ${kitId}`);
      return null;
    }

    try {
      // Discover actual files in the kit folder
      const samples = await this.discoverKitSamples(kitInfo.path);

      // Map samples to pads
      const pads = this.mapSamplesToPads(samples);

      const drumKit: DrumKit = {
        id: kitId,
        name: kitInfo.name,
        description: kitInfo.description,
        category,
        pads,
        tags: [kitInfo.style, category],
        defaultBpm: 120,
        createdAt: new Date()
      };

      return drumKit;
    } catch (error) {
      console.error(`Failed to load kit ${kitId}:`, error);
      return null;
    }
  }

  /**
   * Discover samples in a kit folder by trying common file names
   */
  private async discoverKitSamples(kitPath: string): Promise<SampleFileInfo[]> {
    const basePath = '/assets/kits/';
    const fullPath = `${basePath}${kitPath}`;

    // Common drum sample patterns to try
    const patterns = [
      // Kicks
      { pattern: /kick|bd|bassdrum/i, type: 'kick' as const },
      { pattern: /snr|snare|sd/i, type: 'snare' as const },
      { pattern: /clhat|closedhat|hh/i, type: 'hihat' as const },
      { pattern: /ophat|openhat|oh/i, type: 'openhat' as const },
      { pattern: /clap|cp/i, type: 'clap' as const },
      { pattern: /crash|cy/i, type: 'crash' as const },
      { pattern: /ride|rd/i, type: 'ride' as const },
      { pattern: /tom|tm/i, type: 'tom' as const },
      { pattern: /perc|percussion|shaker|conga|bongo|cowbell|bell/i, type: 'perc' as const },
      { pattern: /buzz|rim/i, type: 'other' as const }
    ];

    const samples: SampleFileInfo[] = [];

    // Try to find files by common extensions
    const extensions = ['wav', 'mp3', 'ogg'];

    // We'll use a brute force approach to find existing files
    const commonFileNames = [
      'kick', 'kick01', 'kick1', 'bd', 'bassdrum',
      'snare', 'snr', 'snr01', 'snare01', 'sd',
      'hihat', 'hh', 'clhat', 'closedhat', 'hh01',
      'openhat', 'ophat', 'oh', 'oh01', 'openhat01',
      'clap', 'cp', 'handclap',
      'crash', 'cy', 'crash01',
      'ride', 'rd', 'ride01',
      'tom', 'tom01', 'tom1', 'tomhi', 'tomlow',
      'perc', 'percussion', 'shaker', 'conga', 'bongo', 'cowbell'
    ];

    // Also try the actual file discovery from the kit folder we know exists
    try {
      // Since we can't easily list directory contents in browser,
      // we'll use the patterns from the actual files we found earlier
      const kitSamples = await this.tryDiscoverActualFiles(fullPath);
      samples.push(...kitSamples);
    } catch (error) {
      console.warn(`Could not discover files in ${fullPath}, using fallback`, error);
    }

    return samples;
  }

  /**
   * Try to discover actual files by trying common patterns and hardcoded known files
   */
  private async tryDiscoverActualFiles(basePath: string): Promise<SampleFileInfo[]> {
    const samples: SampleFileInfo[] = [];

    // For the 06-acoustic-minimal kit, we know these files exist:
    const knownFilesByKit: Record<string, string[]> = {
      '06-acoustic-minimal': [
        'CYCdh_K6-Kick01.wav',
        'CYCdh_K6-Snr01.wav', 'CYCdh_K6-Snr02.wav', 'CYCdh_K6-Snr03.wav', 'CYCdh_K6-Snr04.wav',
        'CYCdh_K6-SnrBuzz.wav',
        'CYCdh_K6-ClHat.wav',
        'CYCdh_K6-OpHat01.wav', 'CYCdh_K6-OpHat02.wav'
      ]
    };

    // Extract kit ID from the path
    const kitId = basePath.split('/').pop() || '';
    const knownFiles = knownFilesByKit[kitId] || [];

    // Try known files first
    for (const fileName of knownFiles) {
      const url = `${basePath}/${fileName}`;

      // Verify the file exists with a HEAD request
      try {
        const response = await fetch(url, { method: 'HEAD' });
        if (response.ok) {
          const sample = this.createSampleFromFileName(fileName, url);
          samples.push(sample);
        }
      } catch (error) {
        console.warn(`File not found: ${url}`);
      }
    }

    // If no known files found, try common patterns
    if (samples.length === 0) {
      const commonPatterns = [
        'kick.wav', 'kick01.wav', 'bd.wav',
        'snare.wav', 'snr.wav', 'snare01.wav',
        'hihat.wav', 'hh.wav', 'closedhat.wav',
        'openhat.wav', 'oh.wav', 'openhat01.wav'
      ];

      for (const pattern of commonPatterns) {
        const url = `${basePath}/${pattern}`;
        try {
          const response = await fetch(url, { method: 'HEAD' });
          if (response.ok) {
            const sample = this.createSampleFromFileName(pattern, url);
            samples.push(sample);
          }
        } catch (error) {
          // File doesn't exist, continue
        }
      }
    }

    return samples;
  }

  /**
   * Create a sample info object from a filename
   */
  private createSampleFromFileName(fileName: string, url: string): SampleFileInfo {
    // Try to determine type from filename
    let type: SampleFileInfo['type'] = 'other';
    const lowerFileName = fileName.toLowerCase();

    if (/kick|bd|bassdrum/i.test(fileName)) type = 'kick';
    else if (/snr|snare/i.test(fileName)) type = 'snare';
    else if (/clhat|closedhat|hh(?!at)/i.test(fileName)) type = 'hihat';
    else if (/ophat|openhat|oh/i.test(fileName)) type = 'openhat';
    else if (/clap/i.test(fileName)) type = 'clap';
    else if (/crash/i.test(fileName)) type = 'crash';
    else if (/ride/i.test(fileName)) type = 'ride';
    else if (/tom/i.test(fileName)) type = 'tom';
    else if (/perc|conga|bongo|bell|cowbell/i.test(fileName)) type = 'perc';

    return {
      name: fileName.replace(/\.(wav|mp3|ogg)$/i, ''),
      path: url,
      url,
      type
    };
  }

  /**
   * Map discovered samples to the 16 drum pads
   */
  private mapSamplesToPads(samples: SampleFileInfo[]): PadConfig[] {
    const pads: PadConfig[] = [];

    // Create a map of samples by type
    const samplesByType = new Map<string, SampleFileInfo[]>();
    samples.forEach(sample => {
      if (!samplesByType.has(sample.type)) {
        samplesByType.set(sample.type, []);
      }
      samplesByType.get(sample.type)!.push(sample);
    });

    // Map samples to pads based on our default mapping
    this.defaultPadMapping.forEach((padDef, index) => {
      let assignedSample: SampleFileInfo | null = null;

      // Try to find a sample matching the pad types
      for (const type of padDef.types) {
        const samplesOfType = samplesByType.get(type);
        if (samplesOfType && samplesOfType.length > 0) {
          // For multi-samples of same type, distribute them across similar pads
          const sampleIndex = Math.floor(index / padDef.types.length) % samplesOfType.length;
          assignedSample = samplesOfType[sampleIndex];
          break;
        }
      }

      // If no specific sample found, try to use any available sample
      if (!assignedSample && samples.length > 0) {
        const remainingSamples = samples.filter(s =>
          !pads.some(p => p.audioUrl === s.url)
        );
        if (remainingSamples.length > 0) {
          assignedSample = remainingSamples[0];
        }
      }

      const pad: PadConfig = {
        id: padDef.id,
        name: assignedSample ? assignedSample.name : padDef.label,
        audioUrl: assignedSample?.url,
        volume: 1.0,
        pitch: 1.0,
        start: 0,
        end: 1,
        color: padDef.color,
        category: assignedSample?.type || 'other',
        enabled: !!assignedSample
      };

      pads.push(pad);
    });

    return pads;
  }

  /**
   * Get all kits from the index
   */
  private getAllKitsFromIndex(): KitFolderInfo[] {
    const index = this.kitIndex();
    if (!index) return [];

    const kits: KitFolderInfo[] = [];

    Object.entries(index.categories).forEach(([categoryKey, category]) => {
      Object.entries((category as any).kits).forEach(([kitId, kitInfo]) => {
        const kit: KitFolderInfo = {
          id: kitId,
          name: (kitInfo as any).name,
          description: (kitInfo as any).description,
          style: (kitInfo as any).style,
          category: categoryKey,
          path: (kitInfo as any).path,
          samples: [] // Will be populated when kit is loaded
        };
        kits.push(kit);
      });
    });

    return kits;
  }
}