export interface NavigationSection {
  id: string; // e.g., 'pads', 'sequencer', 'mixer'
  title: string; // Display title
  order: number; // Display order (0-based)
  icon?: string; // Optional icon identifier
  description?: string; // Tooltip description
  enabled: boolean; // Whether section is available
  badge?: {
    count: number; // Badge count (e.g., number of patterns)
    type: 'info' | 'warning' | 'error' | 'success';
    text?: string; // Badge text instead of count
  };
  keyboardShortcut?: string; // Keyboard shortcut to activate
  accessibility: {
    label: string; // Screen reader label
    description: string; // Extended description
    role: 'tab' | 'button' | 'link';
  };
}

export interface NavigationBreadcrumb {
  section: string; // Section ID
  subsection?: string; // Optional subsection
  title: string; // Breadcrumb title
  url?: string; // Optional URL for deep linking
}

export interface SectionNavigation {
  id: string; // Always "main-navigation"
  active: 'pads' | 'sequencer' | 'mixer' | 'arrangement' | 'effects' | 'settings';
  sections: NavigationSection[];
  layout: {
    type: 'tabs' | 'sidebar' | 'dropdown' | 'pills';
    orientation: 'horizontal' | 'vertical';
    position: 'top' | 'bottom' | 'left' | 'right';
    collapsible: boolean; // Can be collapsed on small screens
    sticky: boolean; // Sticky positioning
  };
  breadcrumbs: NavigationBreadcrumb[];
  history: {
    previous: string[]; // Recently visited sections
    maxHistory: number; // Maximum history items
    backNavigation: boolean; // Enable back button
  };
  ui: {
    showIcons: boolean;
    showText: boolean;
    showBadges: boolean;
    animateTransitions: boolean;
    highlightActive: boolean;
    spacing: 'compact' | 'normal' | 'relaxed';
    style: {
      background: string;
      border: string;
      activeColor: string;
      inactiveColor: string;
      hoverColor: string;
    };
  };
  responsive: {
    mobileLayout: 'bottom-tabs' | 'hamburger' | 'drawer';
    tabletLayout: 'top-tabs' | 'side-tabs' | 'bottom-tabs';
    collapseThreshold: string; // CSS breakpoint
    priorities: string[]; // Section priorities for mobile (most important first)
  };
  accessibility: {
    keyboardNavigation: boolean;
    focusManagement: 'roving' | 'activation' | 'manual';
    announcements: boolean; // Announce section changes
    skipLinks: boolean; // Provide skip to content links
    landmarks: boolean; // Use semantic landmarks
  };
  persistence: {
    rememberActive: boolean; // Remember last active section
    sessionStorage: boolean; // Use session storage
    localStorage: boolean; // Use local storage
  };
  contextual: {
    showSectionContent: boolean; // Show section-specific content
    dynamicSections: boolean; // Sections can be added/removed dynamically
    permissions?: Record<string, boolean>; // Section-based permissions
  };
}