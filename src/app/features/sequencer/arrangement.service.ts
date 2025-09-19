import { Injectable, signal, computed } from '@angular/core';
import { SequencerPattern } from '../../core/sequencer/sequencer.service';

export interface ArrangementSection {
  id: string;
  name: string;
  patternId: string;
  duration: number; // Number of pattern repetitions
  color?: string; // Visual color for the section
}

export interface ArrangementSequence {
  id: string;
  name: string;
  sections: ArrangementSection[];
  totalDuration: number; // Total bars in the arrangement
}

export interface ArrangementState {
  currentSequence: ArrangementSequence | null;
  currentSectionIndex: number;
  currentBar: number; // Current bar within the arrangement
  isPlaying: boolean;
  availablePatterns: SequencerPattern[];
}

const DEFAULT_SECTION_COLORS = [
  '#ef4444', '#f97316', '#eab308', '#22c55e',
  '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'
];

@Injectable({
  providedIn: 'root'
})
export class ArrangementService {
  // Core state signals
  private readonly _currentSequence = signal<ArrangementSequence | null>(null);
  private readonly _currentSectionIndex = signal(0);
  private readonly _currentBar = signal(0);
  private readonly _isPlaying = signal(false);
  private readonly _availablePatterns = signal<SequencerPattern[]>([]);

  // Readonly accessors
  readonly currentSequence = this._currentSequence.asReadonly();
  readonly currentSectionIndex = this._currentSectionIndex.asReadonly();
  readonly currentBar = this._currentBar.asReadonly();
  readonly isPlaying = this._isPlaying.asReadonly();
  readonly availablePatterns = this._availablePatterns.asReadonly();

  // Computed properties
  readonly currentSection = computed(() => {
    const sequence = this.currentSequence();
    const index = this.currentSectionIndex();
    return sequence?.sections[index] || null;
  });

  readonly currentPattern = computed(() => {
    const section = this.currentSection();
    if (!section) return null;

    return this.availablePatterns().find(pattern => pattern.id === section.patternId) || null;
  });

  readonly arrangementProgress = computed(() => {
    const sequence = this.currentSequence();
    if (!sequence || sequence.totalDuration === 0) return 0;

    return (this.currentBar() / sequence.totalDuration) * 100;
  });

  readonly sectionProgress = computed(() => {
    const section = this.currentSection();
    if (!section) return 0;

    const sectionStartBar = this.getSectionStartBar(this.currentSectionIndex());
    const barInSection = this.currentBar() - sectionStartBar;
    const pattern = this.currentPattern();
    const barsPerPattern = pattern ? Math.ceil(pattern.length / 16) : 1; // Assuming 16 steps per bar
    const totalSectionBars = section.duration * barsPerPattern;

    return totalSectionBars > 0 ? (barInSection / totalSectionBars) * 100 : 0;
  });

  constructor() {
    // Initialize with default empty sequence
    this.createEmptySequence();
  }

  /**
   * Create a new empty arrangement sequence
   */
  createEmptySequence(name: string = 'New Arrangement'): ArrangementSequence {
    const newSequence: ArrangementSequence = {
      id: `arrangement-${Date.now()}`,
      name,
      sections: [],
      totalDuration: 0
    };

    this._currentSequence.set(newSequence);
    this._currentSectionIndex.set(0);
    this._currentBar.set(0);

    return newSequence;
  }

  /**
   * Add a section to the current sequence
   */
  addSection(
    patternId: string,
    duration: number = 1,
    name?: string
  ): ArrangementSection | null {
    const sequence = this._currentSequence();
    if (!sequence) return null;

    const pattern = this.availablePatterns().find(p => p.id === patternId);
    if (!pattern) return null;

    const sectionNumber = sequence.sections.length + 1;
    const colorIndex = (sequence.sections.length) % DEFAULT_SECTION_COLORS.length;

    const newSection: ArrangementSection = {
      id: `section-${Date.now()}`,
      name: name || `Section ${sectionNumber}`,
      patternId,
      duration,
      color: DEFAULT_SECTION_COLORS[colorIndex]
    };

    const updatedSequence = {
      ...sequence,
      sections: [...sequence.sections, newSection],
      totalDuration: this.calculateTotalDuration([...sequence.sections, newSection])
    };

    this._currentSequence.set(updatedSequence);
    return newSection;
  }

  /**
   * Remove a section from the current sequence
   */
  removeSection(sectionId: string): boolean {
    const sequence = this._currentSequence();
    if (!sequence) return false;

    const sectionIndex = sequence.sections.findIndex(s => s.id === sectionId);
    if (sectionIndex === -1) return false;

    const updatedSections = sequence.sections.filter(s => s.id !== sectionId);
    const updatedSequence = {
      ...sequence,
      sections: updatedSections,
      totalDuration: this.calculateTotalDuration(updatedSections)
    };

    this._currentSequence.set(updatedSequence);

    // Adjust current section index if necessary
    if (this.currentSectionIndex() >= updatedSections.length) {
      this._currentSectionIndex.set(Math.max(0, updatedSections.length - 1));
    }

    return true;
  }

  /**
   * Update section properties
   */
  updateSection(
    sectionId: string,
    updates: Partial<Omit<ArrangementSection, 'id'>>
  ): boolean {
    const sequence = this._currentSequence();
    if (!sequence) return false;

    const sectionIndex = sequence.sections.findIndex(s => s.id === sectionId);
    if (sectionIndex === -1) return false;

    const updatedSections = [...sequence.sections];
    updatedSections[sectionIndex] = {
      ...updatedSections[sectionIndex],
      ...updates
    };

    const updatedSequence = {
      ...sequence,
      sections: updatedSections,
      totalDuration: this.calculateTotalDuration(updatedSections)
    };

    this._currentSequence.set(updatedSequence);
    return true;
  }

  /**
   * Reorder sections in the arrangement
   */
  reorderSections(fromIndex: number, toIndex: number): boolean {
    const sequence = this._currentSequence();
    if (!sequence) return false;

    const sections = [...sequence.sections];
    if (fromIndex < 0 || fromIndex >= sections.length ||
        toIndex < 0 || toIndex >= sections.length) {
      return false;
    }

    // Move the section
    const [movedSection] = sections.splice(fromIndex, 1);
    sections.splice(toIndex, 0, movedSection);

    const updatedSequence = {
      ...sequence,
      sections
    };

    this._currentSequence.set(updatedSequence);

    // Update current section index if it was affected
    if (this.currentSectionIndex() === fromIndex) {
      this._currentSectionIndex.set(toIndex);
    } else if (fromIndex < this.currentSectionIndex() && toIndex >= this.currentSectionIndex()) {
      this._currentSectionIndex.set(this.currentSectionIndex() - 1);
    } else if (fromIndex > this.currentSectionIndex() && toIndex <= this.currentSectionIndex()) {
      this._currentSectionIndex.set(this.currentSectionIndex() + 1);
    }

    return true;
  }

  /**
   * Duplicate a section
   */
  duplicateSection(sectionId: string): ArrangementSection | null {
    const sequence = this._currentSequence();
    if (!sequence) return null;

    const originalSection = sequence.sections.find(s => s.id === sectionId);
    if (!originalSection) return null;

    const duplicatedSection: ArrangementSection = {
      ...originalSection,
      id: `section-${Date.now()}`,
      name: `${originalSection.name} (Copy)`
    };

    const sectionIndex = sequence.sections.findIndex(s => s.id === sectionId);
    const updatedSections = [...sequence.sections];
    updatedSections.splice(sectionIndex + 1, 0, duplicatedSection);

    const updatedSequence = {
      ...sequence,
      sections: updatedSections,
      totalDuration: this.calculateTotalDuration(updatedSections)
    };

    this._currentSequence.set(updatedSequence);
    return duplicatedSection;
  }

  /**
   * Navigate to a specific section
   */
  goToSection(sectionIndex: number): boolean {
    const sequence = this._currentSequence();
    if (!sequence || sectionIndex < 0 || sectionIndex >= sequence.sections.length) {
      return false;
    }

    this._currentSectionIndex.set(sectionIndex);
    const sectionStartBar = this.getSectionStartBar(sectionIndex);
    this._currentBar.set(sectionStartBar);

    return true;
  }

  /**
   * Set the current playback position in bars
   */
  setCurrentBar(bar: number): boolean {
    const sequence = this._currentSequence();
    if (!sequence || bar < 0 || bar >= sequence.totalDuration) {
      return false;
    }

    this._currentBar.set(bar);

    // Update current section based on bar position
    const sectionIndex = this.getSectionIndexAtBar(bar);
    if (sectionIndex !== -1) {
      this._currentSectionIndex.set(sectionIndex);
    }

    return true;
  }

  /**
   * Advance to the next bar
   */
  nextBar(): boolean {
    const sequence = this._currentSequence();
    if (!sequence) return false;

    const nextBar = this.currentBar() + 1;
    if (nextBar >= sequence.totalDuration) {
      // End of arrangement - loop back to start or stop
      this._currentBar.set(0);
      this._currentSectionIndex.set(0);
      return true;
    }

    return this.setCurrentBar(nextBar);
  }

  /**
   * Set playback state
   */
  setPlaying(playing: boolean): void {
    this._isPlaying.set(playing);
  }

  /**
   * Update available patterns
   */
  setAvailablePatterns(patterns: SequencerPattern[]): void {
    this._availablePatterns.set(patterns);
  }

  /**
   * Get the starting bar for a section
   */
  private getSectionStartBar(sectionIndex: number): number {
    const sequence = this._currentSequence();
    if (!sequence || sectionIndex < 0) return 0;

    let startBar = 0;
    for (let i = 0; i < sectionIndex; i++) {
      const section = sequence.sections[i];
      if (section) {
        const pattern = this.availablePatterns().find(p => p.id === section.patternId);
        const barsPerPattern = pattern ? Math.ceil(pattern.length / 16) : 1;
        startBar += section.duration * barsPerPattern;
      }
    }

    return startBar;
  }

  /**
   * Get the section index at a specific bar
   */
  private getSectionIndexAtBar(bar: number): number {
    const sequence = this._currentSequence();
    if (!sequence) return -1;

    let currentBar = 0;
    for (let i = 0; i < sequence.sections.length; i++) {
      const section = sequence.sections[i];
      const pattern = this.availablePatterns().find(p => p.id === section.patternId);
      const barsPerPattern = pattern ? Math.ceil(pattern.length / 16) : 1;
      const sectionBars = section.duration * barsPerPattern;

      if (bar >= currentBar && bar < currentBar + sectionBars) {
        return i;
      }

      currentBar += sectionBars;
    }

    return -1;
  }

  /**
   * Calculate total duration of sections
   */
  private calculateTotalDuration(sections: ArrangementSection[]): number {
    return sections.reduce((total, section) => {
      const pattern = this.availablePatterns().find(p => p.id === section.patternId);
      const barsPerPattern = pattern ? Math.ceil(pattern.length / 16) : 1;
      return total + (section.duration * barsPerPattern);
    }, 0);
  }

  /**
   * Export arrangement as JSON
   */
  exportArrangement(): string | null {
    const sequence = this._currentSequence();
    if (!sequence) return null;

    return JSON.stringify({
      ...sequence,
      exportedAt: new Date().toISOString(),
      version: '1.0'
    }, null, 2);
  }

  /**
   * Import arrangement from JSON
   */
  importArrangement(json: string): boolean {
    try {
      const data = JSON.parse(json);

      if (!data.id || !data.name || !Array.isArray(data.sections)) {
        return false;
      }

      const importedSequence: ArrangementSequence = {
        id: data.id,
        name: data.name,
        sections: data.sections,
        totalDuration: this.calculateTotalDuration(data.sections)
      };

      this._currentSequence.set(importedSequence);
      this._currentSectionIndex.set(0);
      this._currentBar.set(0);

      return true;
    } catch (error) {
      console.error('Failed to import arrangement:', error);
      return false;
    }
  }

  /**
   * Create arrangement templates
   */
  createTemplate(templateName: string): ArrangementSequence | null {
    const templates = {
      'verse-chorus': () => {
        this.createEmptySequence('Verse-Chorus');
        // These would need actual pattern IDs from available patterns
        // This is a placeholder structure
        return this.currentSequence();
      },
      'intro-verse-chorus-bridge': () => {
        this.createEmptySequence('Song Structure');
        return this.currentSequence();
      },
      'loop-x4': () => {
        this.createEmptySequence('4-Bar Loop');
        return this.currentSequence();
      }
    };

    const templateFunction = templates[templateName as keyof typeof templates];
    return templateFunction ? templateFunction() : null;
  }

  /**
   * Get arrangement state snapshot
   */
  getState(): ArrangementState {
    return {
      currentSequence: this.currentSequence(),
      currentSectionIndex: this.currentSectionIndex(),
      currentBar: this.currentBar(),
      isPlaying: this.isPlaying(),
      availablePatterns: this.availablePatterns()
    };
  }
}