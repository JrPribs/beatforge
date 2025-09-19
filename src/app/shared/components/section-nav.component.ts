import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { filter, map } from 'rxjs/operators';
import { toSignal } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';

interface NavigationSection {
  id: string;
  label: string;
  route: string;
  icon: string;
  ariaLabel: string;
  shortcut: string;
}

@Component({
  selector: 'bf-section-nav',
  imports: [CommonModule, RouterModule],
  template: `
    <nav
      class="section-nav bg-gray-900 border-b border-gray-700"
      role="navigation"
      aria-label="Main navigation"
    >
      <div class="flex items-center justify-between px-4 h-14">
        <!-- Logo and App Title -->
        <div class="flex items-center space-x-3">
          <div class="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-md flex items-center justify-center">
            <span class="text-white font-bold text-sm">BF</span>
          </div>
          <h1 class="text-white font-semibold text-lg">BeatForge Pro</h1>
        </div>

        <!-- Navigation Tabs -->
        <div
          class="flex items-center space-x-1"
          role="tablist"
          aria-label="Application sections"
        >
          @for (section of sections; track section.id) {
            <button
              type="button"
              role="tab"
              class="nav-tab group relative px-4 py-2 rounded-md transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-gray-900"
              [class.active]="isActiveSection(section.route)"
              [class.inactive]="!isActiveSection(section.route)"
              [attr.aria-selected]="isActiveSection(section.route)"
              [attr.aria-controls]="section.id + '-panel'"
              [attr.aria-label]="section.ariaLabel"
              [routerLink]="section.route"
              (click)="navigateToSection(section)"
            >
              <!-- Tab Content -->
              <div class="flex items-center space-x-2">
                <span
                  class="tab-icon text-sm transition-colors duration-200"
                  [innerHTML]="section.icon"
                  aria-hidden="true"
                ></span>
                <span class="tab-label font-medium text-sm">{{ section.label }}</span>
                <span
                  class="tab-shortcut text-xs opacity-60 hidden sm:block"
                  aria-hidden="true"
                >{{ section.shortcut }}</span>
              </div>

              <!-- Active indicator -->
              <div
                class="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-blue-500 to-purple-600 transition-opacity duration-200"
                [class.opacity-100]="isActiveSection(section.route)"
                [class.opacity-0]="!isActiveSection(section.route)"
                aria-hidden="true"
              ></div>
            </button>
          }
        </div>

        <!-- Settings/Menu Button -->
        <button
          type="button"
          class="p-2 text-gray-400 hover:text-white transition-colors duration-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-label="Open settings menu"
          (click)="toggleSettingsMenu()"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      </div>
    </nav>
  `,
  styles: [`
    .nav-tab {
      @apply text-gray-300;
    }

    .nav-tab.active {
      @apply text-white bg-gray-800;
    }

    .nav-tab.inactive:hover {
      @apply text-white bg-gray-800/50;
    }

    .nav-tab:focus {
      @apply ring-offset-gray-900;
    }

    .tab-icon {
      transition: transform 0.2s ease;
    }

    .nav-tab:hover .tab-icon {
      transform: scale(1.1);
    }

    .nav-tab.active .tab-shortcut {
      @apply opacity-80;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'class': 'block w-full',
    '[attr.data-testid]': '"section-nav"'
  }
})
export class SectionNavComponent {
  private readonly router = inject(Router);

  // Track current route
  private readonly currentRoute = toSignal(
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      map(event => (event as NavigationEnd).url)
    ),
    { initialValue: this.router.url }
  );

  // Settings menu state
  private readonly _settingsMenuOpen = signal(false);
  readonly settingsMenuOpen = this._settingsMenuOpen.asReadonly();

  readonly sections: NavigationSection[] = [
    {
      id: 'pads',
      label: 'Pads',
      route: '/pads',
      icon: '🥁',
      ariaLabel: 'Beat pads section - trigger drum samples',
      shortcut: '1'
    },
    {
      id: 'sequencer',
      label: 'Sequencer',
      route: '/sequencer',
      icon: '🎵',
      ariaLabel: 'Sequencer section - create and edit patterns',
      shortcut: '2'
    },
    {
      id: 'mixer',
      label: 'Mixer',
      route: '/mixer',
      icon: '🎚️',
      ariaLabel: 'Mixer section - adjust levels and effects',
      shortcut: '3'
    }
  ];

  // Computed active section
  readonly activeSection = computed(() => {
    const route = this.currentRoute();
    return this.sections.find(section =>
      route?.startsWith(section.route)
    )?.id || 'pads';
  });

  isActiveSection(route: string): boolean {
    const currentRoute = this.currentRoute();
    return currentRoute?.startsWith(route) || false;
  }

  navigateToSection(section: NavigationSection): void {
    this.router.navigate([section.route]);

    // Announce navigation for screen readers
    this.announceNavigation(section.label);
  }

  toggleSettingsMenu(): void {
    this._settingsMenuOpen.update(open => !open);
  }

  private announceNavigation(sectionName: string): void {
    // Create a temporary element for screen reader announcement
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    announcement.setAttribute('class', 'sr-only');
    announcement.textContent = `Navigated to ${sectionName} section`;

    document.body.appendChild(announcement);

    // Remove after announcement
    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  }
}