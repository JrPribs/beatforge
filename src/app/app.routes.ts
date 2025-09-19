import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: '/pads',
    pathMatch: 'full'
  },
  {
    path: 'pads',
    loadComponent: () =>
      import('./features/beat-pads/pad-grid.component').then(m => m.PadGridComponent)
  },
  {
    path: 'sequencer',
    loadComponent: () =>
      import('./features/sequencer/sequencer-editor.component').then(m => m.SequencerEditorComponent)
  },
  {
    path: 'mixer',
    loadComponent: () =>
      import('./features/mixer/mixer-panel.component').then(m => m.MixerPanelComponent)
  },
  {
    path: 'kits',
    loadComponent: () =>
      import('./features/sampler/kit-browser.component').then(m => m.KitBrowserComponent)
  },
  {
    path: 'export',
    loadComponent: () =>
      import('./features/project/export.component').then(m => m.ExportComponent)
  },
  {
    path: 'design',
    loadComponent: () =>
      import('./features/project/design-references.component').then(m => m.DesignReferencesComponent)
  },
  {
    path: '**',
    redirectTo: '/pads'
  }
];