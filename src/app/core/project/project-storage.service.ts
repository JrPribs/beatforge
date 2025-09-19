import { Injectable, inject, signal, computed } from '@angular/core';
import { ErrorService } from '../../shared/services/error.service';
import * as _ from 'lodash';

export interface ProjectMetadata {
  id: string;
  name: string;
  description?: string;
  createdAt: number;
  updatedAt: number;
  version: string;
  bpm: number;
  tags: string[];
}

export interface ProjectData {
  metadata: ProjectMetadata;
  sequencer: {
    tracks: any[];
    masterLength: number;
    quantize: any;
    swing: any;
  };
  mixer: {
    channels: any[];
    master: any;
  };
  kit: {
    selectedKitId: string | null;
  };
  customData?: Record<string, any>;
}

export interface ProjectListItem {
  id: string;
  name: string;
  description?: string;
  updatedAt: number;
  bpm: number;
  tags: string[];
  size: number; // in bytes
}

const STORAGE_PREFIX = 'beatforge_project_';
const PROJECT_LIST_KEY = 'beatforge_projects_list';
const CURRENT_PROJECT_KEY = 'beatforge_current_project';
const PROJECT_VERSION = '1.0.0';
const MAX_PROJECTS = 50;
const MAX_PROJECT_SIZE = 5 * 1024 * 1024; // 5MB per project

@Injectable({
  providedIn: 'root'
})
export class ProjectStorageService {
  private readonly errorService = inject(ErrorService);

  // Current project state
  private readonly _currentProject = signal<ProjectData | null>(null);
  private readonly _isLoading = signal(false);
  private readonly _isDirty = signal(false);

  // Project list
  private readonly _projectList = signal<ProjectListItem[]>([]);

  // Read-only accessors
  readonly currentProject = this._currentProject.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly isDirty = this._isDirty.asReadonly();
  readonly projectList = this._projectList.asReadonly();

  // Computed values
  readonly hasCurrentProject = computed(() => this.currentProject() !== null);
  readonly currentProjectId = computed(() => this.currentProject()?.metadata.id || null);
  readonly currentProjectName = computed(() => this.currentProject()?.metadata.name || '');
  readonly storageUsage = computed(() => this.calculateStorageUsage());

  constructor() {
    this.loadProjectList();
    this.loadCurrentProject();
  }

  /**
   * Create a new project
   */
  createProject(name: string, description?: string, bpm: number = 120): string {
    try {
      const projectId = this.generateProjectId();
      const now = Date.now();

      const projectData: ProjectData = {
        metadata: {
          id: projectId,
          name: name.trim(),
          description: description?.trim(),
          createdAt: now,
          updatedAt: now,
          version: PROJECT_VERSION,
          bpm,
          tags: []
        },
        sequencer: {
          tracks: [],
          masterLength: 16,
          quantize: { enabled: false, subdivision: 16 },
          swing: { enabled: false, amount: 50, subdivision: 16 }
        },
        mixer: {
          channels: [],
          master: {
            volume: 80,
            limiterEnabled: true,
            limiterThreshold: -1,
            compressorEnabled: false,
            compressorRatio: 4,
            compressorThreshold: -6
          }
        },
        kit: {
          selectedKitId: null
        }
      };

      this._currentProject.set(projectData);
      this._isDirty.set(true);

      return projectId;
    } catch (error) {
      this.errorService.showError('Failed to create new project');
      throw error;
    }
  }

  /**
   * Save the current project
   */
  async saveProject(): Promise<void> {
    const project = this.currentProject();
    if (!project) {
      throw new Error('No current project to save');
    }

    this._isLoading.set(true);

    try {
      // Update metadata
      project.metadata.updatedAt = Date.now();

      // Check project size
      const projectJson = JSON.stringify(project);
      if (projectJson.length > MAX_PROJECT_SIZE) {
        throw new Error('Project size exceeds maximum limit (5MB)');
      }

      // Save to localStorage
      const projectKey = STORAGE_PREFIX + project.metadata.id;
      localStorage.setItem(projectKey, projectJson);

      // Update project list
      this.updateProjectList(project);

      // Save current project reference
      localStorage.setItem(CURRENT_PROJECT_KEY, project.metadata.id);

      this._isDirty.set(false);

    } catch (error) {
      this.errorService.showError('Failed to save project');
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Load a project
   */
  async loadProject(projectId: string): Promise<void> {
    this._isLoading.set(true);

    try {
      const projectKey = STORAGE_PREFIX + projectId;
      const projectJson = localStorage.getItem(projectKey);

      if (!projectJson) {
        throw new Error(`Project '${projectId}' not found`);
      }

      const projectData: ProjectData = JSON.parse(projectJson);

      // Validate project data
      this.validateProjectData(projectData);

      // Migrate if necessary
      const migratedProject = this.migrateProject(projectData);

      this._currentProject.set(migratedProject);
      this._isDirty.set(false);

      // Save as current project
      localStorage.setItem(CURRENT_PROJECT_KEY, projectId);

    } catch (error) {
      this.errorService.showError(`Failed to load project: ${error}`);
      throw error;
    } finally {
      this._isLoading.set(false);
    }
  }

  /**
   * Delete a project
   */
  async deleteProject(projectId: string): Promise<void> {
    try {
      const projectKey = STORAGE_PREFIX + projectId;

      // Remove from localStorage
      localStorage.removeItem(projectKey);

      // Update project list
      this._projectList.update(list => list.filter(item => item.id !== projectId));
      this.saveProjectList();

      // Clear current project if it's the one being deleted
      if (this.currentProjectId() === projectId) {
        this._currentProject.set(null);
        this._isDirty.set(false);
        localStorage.removeItem(CURRENT_PROJECT_KEY);
      }

    } catch (error) {
      this.errorService.showError('Failed to delete project');
      throw error;
    }
  }

  /**
   * Duplicate a project
   */
  async duplicateProject(projectId: string, newName: string): Promise<string> {
    try {
      const projectKey = STORAGE_PREFIX + projectId;
      const projectJson = localStorage.getItem(projectKey);

      if (!projectJson) {
        throw new Error(`Project '${projectId}' not found`);
      }

      const originalProject: ProjectData = JSON.parse(projectJson);
      const newProjectId = this.generateProjectId();
      const now = Date.now();

      const duplicatedProject: ProjectData = {
        ..._.cloneDeep(originalProject),
        metadata: {
          ...originalProject.metadata,
          id: newProjectId,
          name: newName.trim(),
          createdAt: now,
          updatedAt: now
        }
      };

      const newProjectKey = STORAGE_PREFIX + newProjectId;
      localStorage.setItem(newProjectKey, JSON.stringify(duplicatedProject));

      this.updateProjectList(duplicatedProject);

      return newProjectId;

    } catch (error) {
      this.errorService.showError('Failed to duplicate project');
      throw error;
    }
  }

  /**
   * Export project as JSON
   */
  exportProject(projectId?: string): string {
    try {
      const project = projectId
        ? this.getProjectData(projectId)
        : this.currentProject();

      if (!project) {
        throw new Error('No project to export');
      }

      return JSON.stringify(project, null, 2);

    } catch (error) {
      this.errorService.showError('Failed to export project');
      throw error;
    }
  }

  /**
   * Import project from JSON
   */
  async importProject(projectJson: string, newName?: string): Promise<string> {
    try {
      const projectData: ProjectData = JSON.parse(projectJson);

      // Validate project data
      this.validateProjectData(projectData);

      // Generate new ID and update metadata
      const newProjectId = this.generateProjectId();
      const now = Date.now();

      projectData.metadata = {
        ...projectData.metadata,
        id: newProjectId,
        name: newName || `${projectData.metadata.name} (Imported)`,
        createdAt: now,
        updatedAt: now
      };

      // Migrate if necessary
      const migratedProject = this.migrateProject(projectData);

      // Save project
      const projectKey = STORAGE_PREFIX + newProjectId;
      localStorage.setItem(projectKey, JSON.stringify(migratedProject));

      this.updateProjectList(migratedProject);

      return newProjectId;

    } catch (error) {
      this.errorService.showError('Failed to import project');
      throw error;
    }
  }

  /**
   * Update current project data
   */
  updateCurrentProject(updates: Partial<ProjectData>): void {
    const current = this.currentProject();
    if (!current) return;

    const updated = _.merge({}, current, updates);
    updated.metadata.updatedAt = Date.now();

    this._currentProject.set(updated);
    this._isDirty.set(true);
  }

  /**
   * Update project metadata
   */
  updateProjectMetadata(updates: Partial<ProjectMetadata>): void {
    this.updateCurrentProject({
      metadata: updates
    });
  }

  /**
   * Auto-save current project
   */
  async autoSave(): Promise<void> {
    if (!this.isDirty() || !this.hasCurrentProject()) return;

    try {
      await this.saveProject();
    } catch (error) {
      console.warn('Auto-save failed:', error);
    }
  }

  /**
   * Clear current project
   */
  clearCurrentProject(): void {
    this._currentProject.set(null);
    this._isDirty.set(false);
    localStorage.removeItem(CURRENT_PROJECT_KEY);
  }

  /**
   * Get project data by ID
   */
  private getProjectData(projectId: string): ProjectData | null {
    try {
      const projectKey = STORAGE_PREFIX + projectId;
      const projectJson = localStorage.getItem(projectKey);

      if (!projectJson) return null;

      return JSON.parse(projectJson);
    } catch {
      return null;
    }
  }

  /**
   * Load project list from localStorage
   */
  private loadProjectList(): void {
    try {
      const listJson = localStorage.getItem(PROJECT_LIST_KEY);
      if (listJson) {
        const list: ProjectListItem[] = JSON.parse(listJson);
        this._projectList.set(list);
      }
    } catch (error) {
      console.warn('Failed to load project list:', error);
      this._projectList.set([]);
    }
  }

  /**
   * Save project list to localStorage
   */
  private saveProjectList(): void {
    try {
      const listJson = JSON.stringify(this.projectList());
      localStorage.setItem(PROJECT_LIST_KEY, listJson);
    } catch (error) {
      console.warn('Failed to save project list:', error);
    }
  }

  /**
   * Update project list with project data
   */
  private updateProjectList(project: ProjectData): void {
    const listItem: ProjectListItem = {
      id: project.metadata.id,
      name: project.metadata.name,
      description: project.metadata.description,
      updatedAt: project.metadata.updatedAt,
      bpm: project.metadata.bpm,
      tags: project.metadata.tags,
      size: JSON.stringify(project).length
    };

    this._projectList.update(list => {
      const existingIndex = list.findIndex(item => item.id === project.metadata.id);

      if (existingIndex >= 0) {
        const updated = [...list];
        updated[existingIndex] = listItem;
        return updated;
      } else {
        // Check if we're at the limit
        if (list.length >= MAX_PROJECTS) {
          throw new Error(`Maximum number of projects (${MAX_PROJECTS}) reached`);
        }
        return [...list, listItem];
      }
    });

    this.saveProjectList();
  }

  /**
   * Load current project from localStorage
   */
  private loadCurrentProject(): void {
    try {
      const currentProjectId = localStorage.getItem(CURRENT_PROJECT_KEY);
      if (currentProjectId) {
        this.loadProject(currentProjectId).catch(() => {
          // Clean up invalid reference
          localStorage.removeItem(CURRENT_PROJECT_KEY);
        });
      }
    } catch (error) {
      console.warn('Failed to load current project:', error);
    }
  }

  /**
   * Generate unique project ID
   */
  private generateProjectId(): string {
    return `project_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Validate project data structure
   */
  private validateProjectData(project: any): void {
    if (!project || typeof project !== 'object') {
      throw new Error('Invalid project data');
    }

    if (!project.metadata || !project.metadata.id || !project.metadata.name) {
      throw new Error('Invalid project metadata');
    }

    if (!project.sequencer || !project.mixer || !project.kit) {
      throw new Error('Missing required project sections');
    }
  }

  /**
   * Migrate project to current version
   */
  private migrateProject(project: ProjectData): ProjectData {
    // Add migration logic here as the project format evolves
    // For now, just ensure version is set
    if (!project.metadata.version) {
      project.metadata.version = PROJECT_VERSION;
    }

    return project;
  }

  /**
   * Calculate total storage usage
   */
  private calculateStorageUsage(): { used: number; total: number; percentage: number } {
    const totalBytes = this.projectList().reduce((sum, item) => sum + item.size, 0);
    const totalMB = totalBytes / (1024 * 1024);
    const maxMB = (MAX_PROJECTS * MAX_PROJECT_SIZE) / (1024 * 1024);

    return {
      used: totalMB,
      total: maxMB,
      percentage: (totalMB / maxMB) * 100
    };
  }
}