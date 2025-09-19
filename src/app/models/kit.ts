export interface Kit {
  id: string;
  name: string;
  category: string;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
  pads: Record<string, string>; // Pad position (e.g., "0,0") -> Pad ID
  metadata: {
    description?: string;
    author?: string;
    genre?: string;
    bpmRange?: {
      min: number;
      max: number;
    };
  };
  licensing: {
    type: 'royalty-free' | 'licensed' | 'user-created';
    attribution?: string;
    restrictions?: string[];
  };
  isBuiltIn: boolean;
  thumbnail?: string; // Base64 or URL
}