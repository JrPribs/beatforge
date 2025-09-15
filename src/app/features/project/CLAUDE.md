# Project Management Feature - Development Guide

## Overview
The project management feature handles saving, loading, organizing, and sharing BeatForge projects, providing comprehensive project lifecycle management with version control and collaboration support.

## Feature Responsibilities

### Core Functionality
- **Project Persistence**: Save/load complete project state to IndexedDB
- **Auto-save**: Continuous project backup every 30 seconds
- **Version History**: Track project changes with restore points
- **Export/Import**: Project file exchange and backup
- **Collaboration**: Real-time collaborative editing (future)

### UI Components
- **ProjectManager**: Main project management interface
- **ProjectBrowser**: Grid view of saved projects
- **VersionHistory**: Timeline of project changes
- **ExportDialog**: Project export options and settings
- **ShareDialog**: Project sharing and collaboration tools

## State Management

### ProjectStore Structure
```typescript
interface ProjectState {
  currentProject: BeatForgeProject | null;
  projectList: ProjectMetadata[];
  autoSaveEnabled: boolean;
  lastSaveTime: Date | null;
  isDirty: boolean;
  exportProgress: ExportProgress | null;
}

interface BeatForgeProject {
  id: string;
  name: string;
  description: string;
  version: string;
  created: Date;
  modified: Date;
  author: string;

  // Audio Configuration
  masterVolume: number;
  bpm: number;
  timeSignature: TimeSignature;
  key: string;
  scale: string;

  // Feature Data
  sequencerData: SequencerData;
  mixerData: MixerData;
  samplerData: SamplerData;
  keyboardData: KeyboardData;
  beatPadsData: BeatPadsData;

  // Project Assets
  samples: ProjectSample[];
  patterns: Pattern[];
  arrangements: Arrangement[];

  metadata: ProjectMetadata;
}

interface ProjectMetadata {
  tags: string[];
  genre: string;
  tempo: number;
  duration: number;
  trackCount: number;
  sampleCount: number;
  fileSize: number;
  thumbnail?: string;
}
```

### Auto-save Implementation
```typescript
export class AutoSaveService {
  private saveTimer?: number;
  private readonly SAVE_INTERVAL = 30000; // 30 seconds

  private readonly projectStore = inject(ProjectStore);
  private readonly storageService = inject(ProjectStorageService);

  constructor() {
    // Monitor project changes
    effect(() => {
      const isDirty = this.projectStore.isDirty();
      const autoSaveEnabled = this.projectStore.autoSaveEnabled();

      if (isDirty && autoSaveEnabled) {
        this.scheduleSave();
      }
    });
  }

  private scheduleSave(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
    }

    this.saveTimer = window.setTimeout(() => {
      this.performAutoSave();
    }, this.SAVE_INTERVAL);
  }

  private async performAutoSave(): Promise<void> {
    try {
      const project = this.projectStore.currentProject();
      if (!project) return;

      await this.storageService.saveProject(project, {
        isAutoSave: true,
        createVersion: true
      });

      this.projectStore.markClean();
      this.logger.debug('Auto-save completed', { projectId: project.id });

    } catch (error) {
      this.logger.error('Auto-save failed', error);
      // Show non-intrusive notification
      this.notificationService.showWarning('Auto-save failed. Please save manually.');
    }
  }

  stop(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = undefined;
    }
  }
}
```

## Data Persistence

### IndexedDB Storage Service
```typescript
@Injectable({ providedIn: 'root' })
export class ProjectStorageService {
  private db?: IDBDatabase;

  async initialize(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('BeatForgeDB', 3);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Projects store
        if (!db.objectStoreNames.contains('projects')) {
          const projectStore = db.createObjectStore('projects', { keyPath: 'id' });
          projectStore.createIndex('name', 'name');
          projectStore.createIndex('modified', 'modified');
          projectStore.createIndex('author', 'author');
        }

        // Project versions store
        if (!db.objectStoreNames.contains('project_versions')) {
          const versionStore = db.createObjectStore('project_versions', { keyPath: ['projectId', 'version'] });
          versionStore.createIndex('projectId', 'projectId');
          versionStore.createIndex('timestamp', 'timestamp');
        }

        // Assets store for samples and audio data
        if (!db.objectStoreNames.contains('assets')) {
          const assetStore = db.createObjectStore('assets', { keyPath: 'id' });
          assetStore.createIndex('projectId', 'projectId');
          assetStore.createIndex('type', 'type');
        }
      };
    });
  }

  async saveProject(project: BeatForgeProject, options: SaveOptions = {}): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const transaction = this.db.transaction(['projects', 'project_versions', 'assets'], 'readwrite');

    try {
      // Update project timestamps
      const updatedProject = {
        ...project,
        modified: new Date(),
        version: options.createVersion ? this.generateVersion(project.version) : project.version
      };

      // Save main project
      await this.putObject(transaction.objectStore('projects'), updatedProject);

      // Save version if requested
      if (options.createVersion || options.isAutoSave) {
        const versionData: ProjectVersion = {
          projectId: project.id,
          version: updatedProject.version,
          timestamp: new Date(),
          data: this.compressProject(updatedProject),
          isAutoSave: options.isAutoSave || false,
          changeDescription: options.changeDescription || ''
        };

        await this.putObject(transaction.objectStore('project_versions'), versionData);
      }

      // Save associated assets
      await this.saveProjectAssets(transaction.objectStore('assets'), project);

      await this.commitTransaction(transaction);

    } catch (error) {
      transaction.abort();
      throw new ProjectStorageError('Failed to save project', { projectId: project.id, error });
    }
  }

  async loadProject(projectId: string): Promise<BeatForgeProject> {
    if (!this.db) throw new Error('Database not initialized');

    const transaction = this.db.transaction(['projects', 'assets'], 'readonly');

    try {
      // Load main project data
      const project = await this.getObject<BeatForgeProject>(
        transaction.objectStore('projects'),
        projectId
      );

      if (!project) {
        throw new ProjectStorageError('Project not found', { projectId });
      }

      // Load associated assets
      const assets = await this.loadProjectAssets(transaction.objectStore('assets'), projectId);
      project.samples = assets.samples;

      return project;

    } catch (error) {
      throw new ProjectStorageError('Failed to load project', { projectId, error });
    }
  }

  async getProjectList(): Promise<ProjectMetadata[]> {
    if (!this.db) throw new Error('Database not initialized');

    const transaction = this.db.transaction('projects', 'readonly');
    const store = transaction.objectStore('projects');

    return new Promise((resolve, reject) => {
      const request = store.getAll();

      request.onsuccess = () => {
        const projects = request.result.map(project => ({
          id: project.id,
          name: project.name,
          description: project.description,
          created: project.created,
          modified: project.modified,
          author: project.author,
          metadata: project.metadata
        }));

        resolve(projects.sort((a, b) => b.modified.getTime() - a.modified.getTime()));
      };

      request.onerror = () => reject(request.error);
    });
  }

  private async saveProjectAssets(store: IDBObjectStore, project: BeatForgeProject): Promise<void> {
    // Save audio samples as separate assets
    const assetPromises = project.samples.map(sample => {
      const asset: ProjectAsset = {
        id: sample.id,
        projectId: project.id,
        type: 'audio',
        name: sample.name,
        data: sample.buffer, // AudioBuffer will be serialized
        metadata: {
          format: sample.metadata.format,
          duration: sample.metadata.duration,
          sampleRate: sample.metadata.sampleRate
        }
      };

      return this.putObject(store, asset);
    });

    await Promise.all(assetPromises);
  }

  private compressProject(project: BeatForgeProject): CompressedProjectData {
    // Remove heavy data before compression
    const lightweightProject = {
      ...project,
      samples: project.samples.map(sample => ({
        ...sample,
        buffer: undefined, // Remove AudioBuffer data
        waveformData: undefined // Remove waveform cache
      }))
    };

    // Compress using a simple JSON stringification
    // In production, consider using compression libraries
    return {
      compressed: JSON.stringify(lightweightProject),
      originalSize: JSON.stringify(project).length,
      algorithm: 'none'
    };
  }
}
```

## Export/Import Functionality

### Project Export Service
```typescript
@Injectable({ providedIn: 'root' })
export class ProjectExportService {
  async exportProject(project: BeatForgeProject, format: ExportFormat): Promise<Blob> {
    switch (format) {
      case 'beatforge':
        return this.exportBeatForgeProject(project);
      case 'audio':
        return this.exportAudioProject(project);
      case 'midi':
        return this.exportMidiProject(project);
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }
  }

  private async exportBeatForgeProject(project: BeatForgeProject): Promise<Blob> {
    // Create comprehensive project package
    const exportData: ProjectExportData = {
      project: this.sanitizeProject(project),
      assets: await this.collectProjectAssets(project),
      metadata: {
        exportVersion: '1.0',
        exportDate: new Date(),
        beatForgeVersion: this.getAppVersion(),
        platform: navigator.platform
      }
    };

    const jsonData = JSON.stringify(exportData, null, 2);
    return new Blob([jsonData], { type: 'application/json' });
  }

  private async exportAudioProject(project: BeatForgeProject): Promise<Blob> {
    // Render entire project to audio
    const renderOptions: AudioRenderOptions = {
      format: 'wav',
      sampleRate: 44100,
      bitDepth: 24,
      quality: 'high'
    };

    const audioBuffer = await this.audioRenderer.renderProject(project, renderOptions);
    return this.audioExporter.bufferToBlob(audioBuffer, renderOptions);
  }

  private async exportMidiProject(project: BeatForgeProject): Promise<Blob> {
    // Convert patterns to MIDI format
    const midiData = this.midiConverter.projectToMidi(project);
    return new Blob([midiData], { type: 'audio/midi' });
  }

  private sanitizeProject(project: BeatForgeProject): BeatForgeProject {
    // Remove runtime-only data that shouldn't be exported
    return {
      ...project,
      samples: project.samples.map(sample => ({
        ...sample,
        buffer: undefined, // AudioBuffer not serializable
        waveformData: undefined // Will be regenerated
      }))
    };
  }
}
```

### Project Import Service
```typescript
@Injectable({ providedIn: 'root' })
export class ProjectImportService {
  async importProject(file: File): Promise<BeatForgeProject> {
    const fileType = this.detectFileType(file);

    switch (fileType) {
      case 'beatforge':
        return this.importBeatForgeProject(file);
      case 'midi':
        return this.importMidiFile(file);
      default:
        throw new ProjectImportError('Unsupported file type', { fileName: file.name });
    }
  }

  private async importBeatForgeProject(file: File): Promise<BeatForgeProject> {
    try {
      const text = await file.text();
      const exportData: ProjectExportData = JSON.parse(text);

      // Validate export data
      this.validateExportData(exportData);

      // Restore project
      const project = exportData.project;
      project.id = this.generateNewProjectId(); // Assign new ID
      project.name = `${project.name} (Imported)`;
      project.created = new Date();
      project.modified = new Date();

      // Restore assets
      await this.restoreProjectAssets(project, exportData.assets);

      return project;

    } catch (error) {
      throw new ProjectImportError('Failed to import project', { fileName: file.name, error });
    }
  }

  private async importMidiFile(file: File): Promise<BeatForgeProject> {
    const arrayBuffer = await file.arrayBuffer();
    const midiData = this.midiParser.parse(new Uint8Array(arrayBuffer));

    // Convert MIDI to BeatForge project
    const project: BeatForgeProject = {
      id: this.generateNewProjectId(),
      name: file.name.replace('.mid', '').replace('.midi', ''),
      description: 'Imported from MIDI file',
      version: '1.0.0',
      created: new Date(),
      modified: new Date(),
      author: 'Imported',

      masterVolume: 0.8,
      bpm: midiData.bpm || 120,
      timeSignature: midiData.timeSignature || { numerator: 4, denominator: 4 },
      key: 'C',
      scale: 'major',

      sequencerData: this.midiToSequencerData(midiData),
      mixerData: this.createDefaultMixerData(),
      samplerData: this.createDefaultSamplerData(),
      keyboardData: this.createDefaultKeyboardData(),
      beatPadsData: this.createDefaultBeatPadsData(),

      samples: [],
      patterns: [],
      arrangements: [],

      metadata: {
        tags: ['imported', 'midi'],
        genre: 'unknown',
        tempo: midiData.bpm || 120,
        duration: midiData.duration || 0,
        trackCount: midiData.tracks.length,
        sampleCount: 0,
        fileSize: file.size
      }
    };

    return project;
  }
}
```

## Component Architecture

### ProjectManagerComponent
```typescript
@Component({
  selector: 'bf-project-manager',
  template: `
    <div class="project-manager">
      <div class="project-toolbar">
        <bf-toolbar>
          <bf-toolbar-group>
            <button (click)="createNewProject()" class="primary">
              New Project
            </button>
            <button (click)="openProject()" [disabled]="!canOpen()">
              Open
            </button>
            <button (click)="saveProject()" [disabled]="!canSave()">
              Save
            </button>
            <button (click)="saveProjectAs()">
              Save As...
            </button>
          </bf-toolbar-group>

          <bf-toolbar-group>
            <button (click)="exportProject()">
              Export
            </button>
            <button (click)="importProject()">
              Import
            </button>
          </bf-toolbar-group>

          <bf-toolbar-group>
            <bf-auto-save-toggle
              [enabled]="autoSaveEnabled()"
              (toggle)="toggleAutoSave()"
            />
            <span class="save-status">
              @if (lastSaveTime(); as saveTime) {
                Last saved: {{ formatSaveTime(saveTime) }}
              } @else {
                Never saved
              }
            </span>
          </bf-toolbar-group>
        </bf-toolbar>
      </div>

      <div class="project-content">
        @if (showProjectBrowser()) {
          <bf-project-browser
            [projects]="projectList()"
            (projectSelect)="onProjectSelect($event)"
            (projectDelete)="onProjectDelete($event)"
            (projectDuplicate)="onProjectDuplicate($event)"
          />
        } @else if (currentProject()) {
          <bf-project-details
            [project]="currentProject()!"
            [isDirty]="isDirty()"
            (projectChange)="onProjectChange($event)"
            (showVersionHistory)="showVersionHistory = true"
          />
        }
      </div>

      <!-- Dialogs -->
      @if (showExportDialog) {
        <bf-export-dialog
          [project]="currentProject()!"
          (export)="onExport($event)"
          (close)="showExportDialog = false"
        />
      }

      @if (showImportDialog) {
        <bf-import-dialog
          (import)="onImport($event)"
          (close)="showImportDialog = false"
        />
      }

      @if (showVersionHistory) {
        <bf-version-history-dialog
          [projectId]="currentProject()!.id"
          (restore)="onRestoreVersion($event)"
          (close)="showVersionHistory = false"
        />
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProjectManagerComponent implements OnInit {
  private readonly projectStore = inject(ProjectStore);
  private readonly storageService = inject(ProjectStorageService);
  private readonly exportService = inject(ProjectExportService);
  private readonly importService = inject(ProjectImportService);

  readonly currentProject = this.projectStore.currentProject;
  readonly projectList = this.projectStore.projectList;
  readonly isDirty = this.projectStore.isDirty;
  readonly autoSaveEnabled = this.projectStore.autoSaveEnabled;
  readonly lastSaveTime = this.projectStore.lastSaveTime;

  readonly showProjectBrowser = computed(() => !this.currentProject());
  readonly canSave = computed(() => this.currentProject() && this.isDirty());
  readonly canOpen = computed(() => this.projectList().length > 0);

  showExportDialog = false;
  showImportDialog = false;
  showVersionHistory = false;

  async ngOnInit(): Promise<void> {
    await this.storageService.initialize();
    await this.loadProjectList();
  }

  async createNewProject(): Promise<void> {
    const project = await this.createDefaultProject();
    this.projectStore.setCurrentProject(project);
  }

  async saveProject(): Promise<void> {
    const project = this.currentProject();
    if (!project) return;

    try {
      await this.storageService.saveProject(project, {
        createVersion: true,
        changeDescription: 'Manual save'
      });

      this.projectStore.markClean();
      this.notificationService.showSuccess('Project saved successfully');

    } catch (error) {
      this.logger.error('Failed to save project', error);
      this.notificationService.showError('Failed to save project');
    }
  }

  async onProjectSelect(project: ProjectMetadata): Promise<void> {
    try {
      const fullProject = await this.storageService.loadProject(project.id);
      this.projectStore.setCurrentProject(fullProject);

    } catch (error) {
      this.logger.error('Failed to load project', error);
      this.notificationService.showError('Failed to load project');
    }
  }

  onProjectChange(changes: Partial<BeatForgeProject>): void {
    this.projectStore.updateProject(changes);
  }

  async onExport(options: ExportOptions): Promise<void> {
    const project = this.currentProject();
    if (!project) return;

    try {
      const blob = await this.exportService.exportProject(project, options.format);
      this.downloadBlob(blob, `${project.name}.${options.format}`);

    } catch (error) {
      this.logger.error('Failed to export project', error);
      this.notificationService.showError('Failed to export project');
    }
  }

  private createDefaultProject(): BeatForgeProject {
    return {
      id: this.generateProjectId(),
      name: 'Untitled Project',
      description: '',
      version: '1.0.0',
      created: new Date(),
      modified: new Date(),
      author: 'BeatForge User',

      masterVolume: 0.8,
      bpm: 120,
      timeSignature: { numerator: 4, denominator: 4 },
      key: 'C',
      scale: 'major',

      sequencerData: this.createDefaultSequencerData(),
      mixerData: this.createDefaultMixerData(),
      samplerData: this.createDefaultSamplerData(),
      keyboardData: this.createDefaultKeyboardData(),
      beatPadsData: this.createDefaultBeatPadsData(),

      samples: [],
      patterns: [],
      arrangements: [],

      metadata: {
        tags: [],
        genre: '',
        tempo: 120,
        duration: 0,
        trackCount: 8,
        sampleCount: 0,
        fileSize: 0
      }
    };
  }
}
```

## Version Control

### Version History Management
```typescript
export class VersionHistoryService {
  async getProjectVersions(projectId: string): Promise<ProjectVersion[]> {
    const db = await this.storageService.getDatabase();
    const transaction = db.transaction('project_versions', 'readonly');
    const store = transaction.objectStore('project_versions');
    const index = store.index('projectId');

    return new Promise((resolve, reject) => {
      const request = index.getAll(projectId);

      request.onsuccess = () => {
        const versions = request.result.sort((a, b) =>
          b.timestamp.getTime() - a.timestamp.getTime()
        );
        resolve(versions);
      };

      request.onerror = () => reject(request.error);
    });
  }

  async restoreVersion(projectId: string, version: string): Promise<BeatForgeProject> {
    const versionData = await this.getVersionData(projectId, version);
    if (!versionData) {
      throw new Error(`Version ${version} not found`);
    }

    const project = this.decompressProject(versionData.data);
    project.modified = new Date();
    project.version = this.generateVersion(project.version);

    return project;
  }

  async createSnapshot(project: BeatForgeProject, description: string): Promise<void> {
    await this.storageService.saveProject(project, {
      createVersion: true,
      changeDescription: description
    });
  }
}
```

## Testing Strategy

### Project Persistence Tests
```typescript
describe('ProjectStorageService', () => {
  let service: ProjectStorageService;
  let mockIDB: jasmine.SpyObj<IDBDatabase>;

  beforeEach(async () => {
    mockIDB = createMockIDBDatabase();
    service = new ProjectStorageService();
    await service.initialize();
  });

  it('should save and load project correctly', async () => {
    const project = createTestProject();

    await service.saveProject(project);
    const loadedProject = await service.loadProject(project.id);

    expect(loadedProject).toEqual(jasmine.objectContaining({
      id: project.id,
      name: project.name,
      bpm: project.bpm
    }));
  });

  it('should handle save failures gracefully', async () => {
    mockIDB.transaction.and.throwError('Storage full');

    const project = createTestProject();
    await expectAsync(service.saveProject(project))
      .toBeRejectedWithError(ProjectStorageError);
  });
});
```