import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: '/pads', pathMatch: 'full' },
  {
    path: 'pads',
    loadComponent: () => import('./features/beat-pads/simple-pad-grid.component').then(m => m.SimplePadGridComponent)
  },
  {
    path: 'sequencer',
    loadComponent: () => import('./shared/components/placeholder.component').then(m => m.PlaceholderComponent)
  },
  {
    path: 'mixer',
    loadComponent: () => import('./features/mixer/mixer-panel.component').then(m => m.MixerPanelComponent)
  },
  {
    path: 'kits',
    loadComponent: () => import('./shared/components/placeholder.component').then(m => m.PlaceholderComponent)
  },
  {
    path: 'export',
    loadComponent: () => import('./shared/components/placeholder.component').then(m => m.PlaceholderComponent)
  },
  {
    path: 'design',
    loadComponent: () => import('./shared/components/placeholder.component').then(m => m.PlaceholderComponent)
  },
  { path: '**', redirectTo: '/pads' }
];