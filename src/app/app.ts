import { Component, inject, signal, ChangeDetectionStrategy, effect } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { SectionNavComponent } from './shared/components/section-nav.component';
import { TransportBarContainer } from './shared/containers/transport-bar.container';

@Component({
  selector: 'app-root',
  imports: [CommonModule, RouterOutlet, SectionNavComponent, TransportBarContainer],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(keydown)': 'onGlobalKeyDown($event)',
    '[attr.data-testid]': '"beatforge-app"',
    'class': 'block w-full h-full'
  }
})
export class App {
  private readonly router = inject(Router);

  readonly title = signal('beatforge');
  private readonly _isMainMenuVisible = signal(false);
  readonly isMainMenuVisible = this._isMainMenuVisible.asReadonly();

  // Keyboard shortcut mappings
  private readonly keyboardShortcuts = new Map([
    ['Digit1', '/pads'],
    ['Digit2', '/sequencer'],
    ['Digit3', '/mixer'],
    ['KeyK', '/kits'],
    ['KeyE', '/export'],
    ['KeyD', '/design']
  ]);

  constructor() {
    // Set initial focus management
    effect(() => {
      this.setupInitialFocus();
    });
  }

  /**
   * Global keyboard event handler for accessibility and shortcuts
   */
  onGlobalKeyDown(event: KeyboardEvent): void {
    // Handle keyboard shortcuts with modifier keys
    if (event.ctrlKey || event.metaKey) {
      this.handleShortcuts(event);
      return;
    }

    // Handle navigation shortcuts (without modifiers)
    if (!event.shiftKey && !event.altKey) {
      this.handleNavigation(event);
    }

    // Handle escape key for closing modals/menus
    if (event.code === 'Escape') {
      this.handleEscape();
    }

    // Handle tab for focus management
    if (event.code === 'Tab') {
      this.handleTabNavigation(event);
    }
  }

  /**
   * Handle keyboard shortcuts with modifier keys
   */
  private handleShortcuts(event: KeyboardEvent): void {
    const shortcuts = new Map([
      ['KeyS', () => this.saveProject()],
      ['KeyO', () => this.openProject()],
      ['KeyN', () => this.newProject()],
      ['Space', () => this.togglePlayback()],
      ['KeyR', () => this.toggleRecording()],
      ['Comma', () => this.openSettings()]
    ]);

    const handler = shortcuts.get(event.code);
    if (handler) {
      event.preventDefault();
      handler();
      this.announceAction(`Executed ${this.getShortcutName(event.code)}`);
    }
  }

  /**
   * Handle section navigation shortcuts
   */
  private handleNavigation(event: KeyboardEvent): void {
    const route = this.keyboardShortcuts.get(event.code);
    if (route) {
      event.preventDefault();
      this.router.navigate([route]);
      this.announceNavigation(route);
    }
  }

  /**
   * Handle escape key for accessibility
   */
  private handleEscape(): void {
    // Close any open modals or menus
    this._isMainMenuVisible.set(false);

    // Return focus to main content if needed
    const mainContent = document.getElementById('main-content');
    if (mainContent && !this.isElementFocused(mainContent)) {
      mainContent.focus();
    }

    this.announceAction('Closed menus and returned focus to main content');
  }

  /**
   * Enhanced tab navigation for better accessibility
   */
  private handleTabNavigation(event: KeyboardEvent): void {
    // Get all focusable elements
    const focusableElements = this.getFocusableElements();

    if (focusableElements.length === 0) return;

    const currentIndex = focusableElements.indexOf(document.activeElement as HTMLElement);

    if (event.shiftKey) {
      // Shift+Tab: Move to previous element
      const prevIndex = currentIndex === 0 ? focusableElements.length - 1 : currentIndex - 1;
      focusableElements[prevIndex]?.focus();
    } else {
      // Tab: Move to next element
      const nextIndex = currentIndex === focusableElements.length - 1 ? 0 : currentIndex + 1;
      focusableElements[nextIndex]?.focus();
    }
  }

  /**
   * Get all focusable elements in the application
   */
  private getFocusableElements(): HTMLElement[] {
    const focusableSelectors = [
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      'a[href]',
      '[tabindex]:not([tabindex="-1"])',
      '[role="button"]:not([disabled])',
      '[role="tab"]:not([disabled])',
      '[role="slider"]:not([disabled])'
    ].join(', ');

    return Array.from(document.querySelectorAll(focusableSelectors)) as HTMLElement[];
  }

  /**
   * Setup initial focus when the app loads
   */
  private setupInitialFocus(): void {
    // Focus the first navigation item or main content
    setTimeout(() => {
      const firstNavItem = document.querySelector('[role="tab"]') as HTMLElement;
      const mainContent = document.getElementById('main-content') as HTMLElement;

      if (firstNavItem) {
        firstNavItem.focus();
      } else if (mainContent) {
        mainContent.focus();
      }
    }, 100);
  }

  /**
   * Check if an element is currently focused
   */
  private isElementFocused(element: Element): boolean {
    return document.activeElement === element || element.contains(document.activeElement);
  }

  /**
   * Announce actions to screen readers
   */
  private announceAction(message: string): void {
    this.createLiveRegion(message, 'polite');
  }

  /**
   * Announce navigation changes to screen readers
   */
  private announceNavigation(route: string): void {
    const sectionName = this.getSectionName(route);
    this.createLiveRegion(`Navigated to ${sectionName} section`, 'polite');
  }

  /**
   * Create a live region for screen reader announcements
   */
  private createLiveRegion(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', priority);
    announcement.setAttribute('aria-atomic', 'true');
    announcement.setAttribute('class', 'sr-only');
    announcement.textContent = message;

    document.body.appendChild(announcement);

    // Remove after announcement
    setTimeout(() => {
      if (announcement.parentNode) {
        document.body.removeChild(announcement);
      }
    }, 1000);
  }

  /**
   * Get human-readable section name from route
   */
  private getSectionName(route: string): string {
    const sectionNames = new Map([
      ['/pads', 'Beat Pads'],
      ['/sequencer', 'Sequencer'],
      ['/mixer', 'Mixer'],
      ['/kits', 'Kit Browser'],
      ['/export', 'Export'],
      ['/design', 'Design References']
    ]);

    return sectionNames.get(route) || route.replace('/', '');
  }

  /**
   * Get human-readable shortcut name
   */
  private getShortcutName(code: string): string {
    const shortcutNames = new Map([
      ['KeyS', 'Save Project'],
      ['KeyO', 'Open Project'],
      ['KeyN', 'New Project'],
      ['Space', 'Play/Pause'],
      ['KeyR', 'Record'],
      ['Comma', 'Settings']
    ]);

    return shortcutNames.get(code) || 'Unknown Action';
  }

  // Placeholder methods for future implementation
  private saveProject(): void {
    console.log('Save project functionality to be implemented');
  }

  private openProject(): void {
    console.log('Open project functionality to be implemented');
  }

  private newProject(): void {
    console.log('New project functionality to be implemented');
  }

  private togglePlayback(): void {
    console.log('Toggle playback functionality to be implemented');
  }

  private toggleRecording(): void {
    console.log('Toggle recording functionality to be implemented');
  }

  private openSettings(): void {
    console.log('Open settings functionality to be implemented');
  }
}