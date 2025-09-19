import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { filter, map } from 'rxjs/operators';
import { toSignal } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';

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
  imports: [CommonModule, RouterModule, MatButtonModule, MatIconModule, MatTooltipModule, MatMenuModule, MatDividerModule],
  template: `
    <nav
      class="section-nav bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 border-b border-gray-600 shadow-2xl"
      role="navigation"
      aria-label="Main navigation"
    >
      <div class="flex items-center justify-between px-6 h-16">
        <!-- Logo and App Title -->
        <div class="flex items-center space-x-4">
          <div class="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center shadow-lg ring-2 ring-orange-400/30">
            <span class="text-white font-bold text-lg">BF</span>
          </div>
          <div class="flex flex-col">
            <h1 class="text-white font-bold text-xl tracking-tight">BeatForge</h1>
            <span class="text-orange-400 text-xs font-medium tracking-wider uppercase">Pro MPC Studio</span>
          </div>
        </div>

        <!-- Navigation Tabs -->
        <div
          class="flex items-center space-x-2"
          role="tablist"
          aria-label="Application sections"
        >
          @for (section of sections; track section.id) {
            <button
              mat-button
              type="button"
              role="tab"
              class="nav-tab group relative min-w-0"
              [class.active]="isActiveSection(section.route)"
              [class.inactive]="!isActiveSection(section.route)"
              [attr.aria-selected]="isActiveSection(section.route)"
              [attr.aria-controls]="section.id + '-panel'"
              [attr.aria-label]="section.ariaLabel"
              [routerLink]="section.route"
              [matTooltip]="section.ariaLabel + ' (Key: ' + section.shortcut + ')'"
              matTooltipPosition="below"
              (click)="navigateToSection(section)"
            >
              <!-- Tab Content -->
              <div class="flex flex-col items-center space-y-1 px-3 py-2">
                <span
                  class="tab-icon text-lg transition-all duration-200"
                  [innerHTML]="section.icon"
                  aria-hidden="true"
                ></span>
                <span class="tab-label font-medium text-xs tracking-wide">{{ section.label }}</span>
                <span
                  class="tab-shortcut text-xs opacity-60 font-mono"
                  aria-hidden="true"
                >{{ section.shortcut }}</span>
              </div>

              <!-- Active indicator -->
              <div
                class="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-8 h-1 bg-gradient-to-r from-orange-400 to-orange-500 rounded-full transition-all duration-300 shadow-lg"
                [class.opacity-100]="isActiveSection(section.route)"
                [class.scale-100]="isActiveSection(section.route)"
                [class.opacity-0]="!isActiveSection(section.route)"
                [class.scale-0]="!isActiveSection(section.route)"
                aria-hidden="true"
              ></div>
            </button>
          }
        </div>

        <!-- Settings/Menu Button -->
        <button
          mat-icon-button
          [matMenuTriggerFor]="settingsMenu"
          class="settings-btn"
          aria-label="Open settings menu"
          matTooltip="Settings & Options"
          matTooltipPosition="below"
        >
          <mat-icon>settings</mat-icon>
        </button>

        <!-- Settings Menu -->
        <mat-menu #settingsMenu="matMenu" class="settings-menu">
          <button mat-menu-item>
            <mat-icon>save</mat-icon>
            <span>Save Project</span>
          </button>
          <button mat-menu-item>
            <mat-icon>folder_open</mat-icon>
            <span>Open Project</span>
          </button>
          <button mat-menu-item>
            <mat-icon>add</mat-icon>
            <span>New Project</span>
          </button>
          <mat-divider></mat-divider>
          <button mat-menu-item>
            <mat-icon>settings</mat-icon>
            <span>Preferences</span>
          </button>
          <button mat-menu-item>
            <mat-icon>help</mat-icon>
            <span>Help & Shortcuts</span>
          </button>
        </mat-menu>
      </div>
    </nav>
  `,
  styles: [`
    .section-nav {
      backdrop-filter: blur(10px);
      background: linear-gradient(135deg,
        var(--mpc-dark) 0%,
        var(--mpc-medium) 50%,
        var(--mpc-dark) 100%);
      box-shadow:
        0 4px 20px rgba(0, 0, 0, 0.3),
        inset 0 1px 0 rgba(255, 255, 255, 0.1);
    }

    .nav-tab {
      @apply text-gray-300 relative overflow-hidden;
      @apply transition-all duration-300 ease-out;
      @apply border border-transparent rounded-lg;
      background: rgba(45, 45, 45, 0.3);
      backdrop-filter: blur(5px);

      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: linear-gradient(135deg,
          rgba(255, 107, 53, 0.1) 0%,
          rgba(255, 107, 53, 0.05) 100%);
        opacity: 0;
        transition: opacity 0.3s ease;
      }

      &:hover::before {
        opacity: 1;
      }
    }

    .nav-tab.active {
      @apply text-white border-orange-400/50;
      background: linear-gradient(135deg,
        rgba(255, 107, 53, 0.2) 0%,
        rgba(255, 107, 53, 0.1) 100%);
      box-shadow:
        0 4px 15px rgba(255, 107, 53, 0.3),
        inset 0 1px 0 rgba(255, 255, 255, 0.2);

      .tab-icon {
        filter: drop-shadow(0 0 8px rgba(255, 107, 53, 0.6));
        transform: scale(1.1);
      }

      .tab-label {
        @apply text-orange-100 font-semibold;
      }

      .tab-shortcut {
        @apply text-orange-300 opacity-100;
      }
    }

    .nav-tab.inactive:hover {
      @apply text-white border-gray-500/50;
      background: rgba(64, 64, 64, 0.6);
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);

      .tab-icon {
        transform: scale(1.05);
      }

      .tab-label {
        @apply text-gray-100;
      }
    }

    .tab-icon {
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.3));
    }

    .tab-label {
      transition: all 0.3s ease;
      text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
    }

    .tab-shortcut {
      @apply bg-gray-700/50 px-1.5 py-0.5 rounded text-center min-w-[20px];
      transition: all 0.3s ease;
      backdrop-filter: blur(2px);
      border: 1px solid rgba(255, 255, 255, 0.1);
    }

    .settings-btn {
      @apply text-gray-400 transition-all duration-300;
      @apply hover:text-orange-400 hover:bg-orange-400/10;
      @apply focus:text-orange-400 focus:bg-orange-400/10;

      &:hover {
        box-shadow: 0 0 15px rgba(255, 107, 53, 0.3);
      }
    }

    ::ng-deep .settings-menu {
      .mat-mdc-menu-panel {
        @apply bg-gray-800 border border-gray-600;
        backdrop-filter: blur(10px);
        box-shadow:
          0 10px 25px rgba(0, 0, 0, 0.4),
          0 0 0 1px rgba(255, 255, 255, 0.1);
      }

      .mat-mdc-menu-item {
        @apply text-gray-200 hover:bg-orange-400/10 hover:text-orange-300;

        .mat-icon {
          @apply text-gray-400 mr-3;
        }

        &:hover .mat-icon {
          @apply text-orange-400;
        }
      }
    }

    /* Responsive Design */
    @media (max-width: 768px) {
      .section-nav > div {
        @apply px-4 h-14;
      }

      .nav-tab {
        .tab-label {
          @apply text-xs;
        }

        .tab-shortcut {
          @apply hidden;
        }
      }

      .flex.flex-col h1 {
        @apply text-lg;
      }

      .flex.flex-col span {
        @apply text-xs;
      }
    }

    @media (max-width: 640px) {
      .nav-tab {
        @apply px-2;

        .tab-icon {
          @apply text-base;
        }

        .tab-label {
          @apply text-xs;
        }
      }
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
    },
    {
      id: 'kits',
      label: 'Kits',
      route: '/kits',
      icon: '📦',
      ariaLabel: 'Kit browser section - manage drum kits and samples',
      shortcut: 'K'
    },
    {
      id: 'export',
      label: 'Export',
      route: '/export',
      icon: '💾',
      ariaLabel: 'Export section - save and export projects',
      shortcut: 'E'
    },
    {
      id: 'design',
      label: 'Design',
      route: '/design',
      icon: '🎨',
      ariaLabel: 'Design references section - view design specifications',
      shortcut: 'D'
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