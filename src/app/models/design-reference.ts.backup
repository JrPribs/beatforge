export interface DesignElement {
  id: string;
  name: string; // e.g., "Pad grid", "Transport grouping", "LED display"
  description: string; // What this element represents
  category: 'layout' | 'component' | 'interaction' | 'visual' | 'typography';
  implementation: {
    component?: string; // Angular component that implements this
    cssClass?: string; // CSS class that styles this
    designTokens?: string[]; // Design tokens used
  };
  inspiration: {
    source: string; // Which reference image this comes from
    coordinates?: {
      x: number; // X coordinate in reference image
      y: number; // Y coordinate in reference image
      width: number; // Width of the element
      height: number; // Height of the element
    };
  };
}

export interface ReferenceImage {
  filename: string; // e.g., "akai-mpc-one-plus.png"
  path: string; // Full path from prompt-images/
  device: {
    brand: 'Akai' | 'Native Instruments' | 'Generic';
    model: string; // e.g., "MPC One Plus", "Maschine"
    type: 'hardware' | 'software' | 'hybrid';
  };
  description: string; // Description of what's shown
  resolution: {
    width: number;
    height: number;
  };
  analysis: {
    dominantColors: string[]; // Hex colors extracted from image
    layoutStyle: 'grid-based' | 'flowing' | 'modular' | 'compact';
    complexity: 'simple' | 'moderate' | 'complex';
  };
  usageNotes: string[]; // Notes about how to use this reference
  restrictions: string[]; // What to avoid copying (trademarks, etc.)
}

export interface DesignReference {
  id: string;
  version: string; // Version of the design reference system
  images: ReferenceImage[];
  mappedElements: DesignElement[];
  guidelines: {
    inspiration: string[]; // General inspiration guidelines
    adaptation: string[]; // How to adapt elements for web
    accessibility: string[]; // Accessibility considerations
    branding: string[]; // Branding and IP guidelines
  };
  implementation: {
    priorities: string[]; // Which elements to implement first
    dependencies: Record<string, string[]>; // Element dependencies
    alternatives: Record<string, string[]>; // Alternative approaches
  };
  updates: Array<{
    version: string;
    date: Date;
    changes: string[];
    reasoning: string;
  }>;
  usage: {
    designSystem: boolean; // Use for design system creation
    componentLibrary: boolean; // Use for component library
    userTesting: boolean; // Use for user testing validation
    documentation: boolean; // Include in documentation
  };
  metadata: {
    createdAt: Date;
    updatedAt: Date;
    contributors: string[];
    reviewStatus: 'draft' | 'reviewed' | 'approved' | 'deprecated';
    tags: string[];
  };
}